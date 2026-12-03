// ─────────────────────────────────────────────────────────────
//  src/lib/services/charts.ts
//  Saved chart library: list, search, share link, default chart, delete.
//  Server only (MongoDB). Every query is scoped to the owner's userId.
//  Routes: /api/chart/{list,search,toggle-public,delete}, /api/user/default-chart
// ─────────────────────────────────────────────────────────────

import crypto from 'crypto'
import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { Chart, ChartCache } from '@/lib/db/models/Chart'
import { User } from '@/lib/db/models/User'
import { normalizeTags } from '@/lib/chart/tags'
import { regexFromSearch } from '@/lib/security/sanitize'
import type { chartSearchQuerySchema } from '@/lib/security/validation'

/** Fields a library card shows (list and search return the same). */
const LIBRARY_FIELDS =
  'name birthDate birthTime birthPlace latitude longitude timezone gender settings isPublic isPersonal slug views lastViewedAt tags createdAt'

export const ChartListQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).max(10_000).default(1),
  // Larger requests (e.g. SavedChartSelector asks for 100) are capped, not rejected.
  limit: z.coerce.number().int().min(1).default(20).transform((n) => Math.min(50, n)),
})

export type ChartSearchQuery = z.output<typeof chartSearchQuerySchema>

async function libraryPage(filter: Record<string, unknown>, page: number, limit: number) {
  await connectDB()
  const [charts, total] = await Promise.all([
    Chart.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select(LIBRARY_FIELDS).lean(),
    Chart.countDocuments(filter),
  ])
  return {
    charts: charts.map((c) => ({ ...c, tags: Array.isArray(c.tags) ? c.tags : [] })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  }
}

/** The owner's charts, newest first. */
export function listCharts(userId: string, { page, limit }: { page: number; limit: number }) {
  return libraryPage({ userId }, page, limit)
}

/** Filter by text (name, place, tag, notes; `#tag` also matches the tag), tag, gender and birth date range or year. */
export function searchFilter(userId: string, q: Omit<ChartSearchQuery, 'page' | 'limit'>): Record<string, unknown> {
  const filter: Record<string, unknown> = { userId }

  const textRegex = q.q ? regexFromSearch(q.q) : null
  if (textRegex && q.q) {
    const or: Record<string, unknown>[] = [
      { name: textRegex },
      { birthPlace: textRegex },
      { tags: textRegex },
      { 'notes.content': textRegex },
    ]
    const stripped = q.q.trim().replace(/^#+/, '')
    if (stripped && stripped !== q.q.trim()) {
      const tagRegex = regexFromSearch(stripped)
      if (tagRegex) or.push({ tags: tagRegex })
    }
    filter.$or = or
  }

  if (q.tag) {
    const [normalized] = normalizeTags([q.tag])
    if (normalized) filter.tags = normalized
  }
  if (q.gender && q.gender !== 'all') filter.gender = q.gender

  if (q.startDate || q.endDate) {
    const birthDate: Record<string, string> = {}
    if (q.startDate) birthDate.$gte = q.startDate
    if (q.endDate) birthDate.$lte = q.endDate
    filter.birthDate = birthDate
  } else if (q.year) {
    filter.birthDate = { $gte: `${q.year}-01-01`, $lte: `${q.year}-12-31` }
  }
  return filter
}

export async function searchCharts(userId: string, query: ChartSearchQuery) {
  const { page, limit, ...rest } = query
  const result = await libraryPage(searchFilter(userId, rest), page, limit)
  return { count: result.charts.length, ...result }
}

/** Public ↔ private. A chart made public for the first time gets a random share slug. Null when not the owner's. */
export async function toggleChartPublic(userId: string, chartId: string) {
  await connectDB()
  const chart = await Chart.findOne({ _id: chartId, userId })
  if (!chart) return null
  chart.isPublic = !chart.isPublic
  if (chart.isPublic && !chart.slug) chart.slug = crypto.randomBytes(12).toString('hex')
  await chart.save()
  return { isPublic: chart.isPublic as boolean, slug: (chart.slug ?? null) as string | null }
}

/** Deletes the chart, its cached calculation and any default-chart reference. False when not the owner's. */
export async function deleteChart(userId: string, chartId: string): Promise<boolean> {
  await connectDB()
  const chart = await Chart.findOne({ _id: chartId, userId }).select('cachedDataId')
  if (!chart) return false
  await Promise.all([
    Chart.deleteOne({ _id: chartId, userId }),
    chart.cachedDataId ? ChartCache.deleteOne({ _id: chart.cachedDataId }) : Promise.resolve(),
    User.updateOne({ _id: userId, defaultChartId: chartId }, { $set: { defaultChartId: null } }),
  ])
  return true
}

/** False when the chart is not the owner's. */
export async function setDefaultChart(userId: string, chartId: string): Promise<boolean> {
  await connectDB()
  if (!(await Chart.exists({ _id: chartId, userId }))) return false
  await User.updateOne({ _id: userId }, { $set: { defaultChartId: chartId } })
  return true
}

/** The default chart id; undefined when the user record is gone. */
export async function getDefaultChartId(userId: string): Promise<string | null | undefined> {
  await connectDB()
  const user = await User.findById(userId).select('defaultChartId').lean<{ defaultChartId?: unknown }>()
  if (!user) return undefined
  return user.defaultChartId ? String(user.defaultChartId) : null
}
