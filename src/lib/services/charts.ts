// ─────────────────────────────────────────────────────────────
//  src/lib/services/charts.ts
//  Saved chart library: save, open, edit, list, search, share link,
//  default chart, notes, delete.
//  Server only (MongoDB). Every query is scoped to the owner's userId.
//  Routes: /api/chart/{save,[id],notes,list,search,toggle-public,delete},
//  /api/user/default-chart
// ─────────────────────────────────────────────────────────────

import crypto from 'crypto'
import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { Chart, ChartCache } from '@/lib/db/models/Chart'
import { User } from '@/lib/db/models/User'
import { RouteError } from '@/lib/api/errors'
import { chartTagsSchema, normalizeTags } from '@/lib/chart/tags'
import { regexFromSearch } from '@/lib/security/sanitize'
import type { chartNoteDashaTagSchema, chartSearchQuerySchema } from '@/lib/security/validation'
import { getChartSaveLimit, getEffectivePlan } from '@/lib/subscription/entitlements'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'

/** Fields a library card shows (list and search return the same). */
const LIBRARY_FIELDS =
  'name birthDate birthTime birthPlace latitude longitude timezone gender settings isPublic isPersonal slug views lastViewedAt tags createdAt'

export const SaveChartSchema = z.object({
  name:       z.string().min(1).max(100),
  birthDate:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime:  z.string(),
  birthPlace: z.string().min(1),
  latitude:   z.number(),
  longitude:  z.number(),
  timezone:   z.string().refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE),
  gender:     z.enum(['male', 'female', 'other']).default('male'),
  settings:   z.record(z.string(), z.unknown()),
  isPublic:   z.boolean().default(false),
  isPersonal: z.boolean().default(false),
  tags:       chartTagsSchema,
})

export const UpdateChartSchema = z.object({
  name:       z.string().min(1).max(100).optional(),
  birthDate:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  birthTime:  z.string().optional(),
  birthPlace: z.string().min(1).optional(),
  latitude:   z.number().min(-90).max(90).optional(),
  longitude:  z.number().min(-180).max(180).optional(),
  timezone:   z.string().refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE).optional(),
  gender:     z.enum(['male', 'female', 'other']).optional(),
  settings:   z.record(z.string(), z.unknown()).optional(),
  isPersonal: z.boolean().optional(),
  tags:       chartTagsSchema,
})

/** Edits to these fields change the calculation, so the cached one is dropped. */
const CACHE_INVALIDATING_FIELDS = new Set([
  'name', 'birthDate', 'birthTime', 'birthPlace',
  'latitude', 'longitude', 'timezone', 'gender', 'settings',
])

const withSeconds = (time: string) => (time.length === 5 ? `${time}:00` : time)
const withTags = <T extends { tags?: unknown }>(chart: T) => ({ ...chart, tags: Array.isArray(chart.tags) ? chart.tags : [] })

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

/** Saves a chart within the plan's library cap (Free 20, Gold 200, Platinum unlimited). */
export async function saveChart(userId: string, input: z.output<typeof SaveChartSchema>) {
  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean<{ plan?: string | null; planExpiresAt?: Date | string | null }>()
  const limit = getChartSaveLimit(user?.plan, user?.planExpiresAt)
  const limitError = (currentCount: number) => {
    const free = getEffectivePlan(user?.plan, user?.planExpiresAt) === 'free'
    return new RouteError(
      403,
      `Chart limit reached. ${free
        ? 'Free plan allows up to 20 saved charts. Upgrade to Gold for 200.'
        : 'Gold plan allows up to 200 saved charts. Upgrade to Platinum for unlimited.'}`,
      { limitReached: true, currentCount, limit },
    )
  }
  if (Number.isFinite(limit)) {
    const count = await Chart.countDocuments({ userId })
    if (count >= limit) throw limitError(count)
  }

  const chart = await Chart.create({
    ...input,
    userId,
    birthTime: withSeconds(input.birthTime),
    slug: input.isPublic ? crypto.randomBytes(12).toString('hex') : null,
    tags: normalizeTags(input.tags ?? []),
  })

  // Concurrent saves can all pass the count above. Recount the charts up to this one
  // (ObjectIds sort by creation time) and roll back the save that went over the cap.
  if (Number.isFinite(limit)) {
    const upToThis = await Chart.countDocuments({ userId, _id: { $lte: chart._id } })
    if (upToThis > limit) {
      await Chart.deleteOne({ _id: chart._id })
      throw limitError(upToThis - 1)
    }
  }

  // Only one personal chart per user: done after the cap check so a rolled-back save changes nothing.
  if (input.isPersonal) {
    await Chart.updateMany({ userId, isPersonal: true, _id: { $ne: chart._id } }, { isPersonal: false })
  }

  return { chartId: chart._id.toString(), slug: (chart.slug ?? null) as string | null }
}

/** One chart the user owns, as a library card; null when not theirs. */
export async function getChart(userId: string, chartId: string) {
  await connectDB()
  const chart = await Chart.findOne({ _id: chartId, userId }).select(LIBRARY_FIELDS).lean()
  return chart ? withTags(chart) : null
}

/** Edits a chart the user owns. Null when not theirs; RouteError 400 when nothing changes. */
export async function updateChart(userId: string, chartId: string, input: z.output<typeof UpdateChartSchema>) {
  await connectDB()
  const existing = await Chart.findOne({ _id: chartId, userId }).select('cachedDataId').lean<{ cachedDataId?: unknown }>()
  if (!existing) return null

  const update: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue
    update[key] = key === 'birthTime' ? withSeconds(value as string) : key === 'tags' ? normalizeTags(value as string[]) : value
  }
  if (Object.keys(update).length === 0) throw new RouteError(400, 'Nothing to update')

  if (input.isPersonal) {
    await Chart.updateMany({ userId, isPersonal: true, _id: { $ne: chartId } }, { isPersonal: false })
  }
  if (existing.cachedDataId && Object.keys(update).some((key) => CACHE_INVALIDATING_FIELDS.has(key))) {
    await ChartCache.deleteOne({ _id: existing.cachedDataId })
    update.cachedDataId = null
  }

  const chart = await Chart.findOneAndUpdate({ _id: chartId, userId }, { $set: update }, { returnDocument: 'after' }).select(LIBRARY_FIELDS).lean()
  return chart ? withTags(chart) : null
}

// ── Notes ────────────────────────────────────────────────────

type NoteInput = { content: string; dashaTag?: z.output<typeof chartNoteDashaTagSchema> }

async function ownedChart(userId: string, chartId: string) {
  await connectDB()
  const chart = await Chart.findOne({ _id: chartId, userId })
  if (!chart) throw new RouteError(404, 'Chart not found')
  return chart
}

export async function listChartNotes(userId: string, chartId: string) {
  return (await ownedChart(userId, chartId)).notes ?? []
}

export async function addChartNote(userId: string, chartId: string, { content, dashaTag }: NoteInput) {
  const chart = await ownedChart(userId, chartId)
  chart.notes.push({ content, createdAt: new Date(), ...(dashaTag ? { dashaTag } : {}) })
  await chart.save()
  return chart.notes
}

export async function deleteChartNote(userId: string, chartId: string, noteId: string) {
  const chart = await ownedChart(userId, chartId)
  chart.notes = chart.notes.filter((n: { _id?: { toString(): string } }) => n._id?.toString() !== noteId)
  await chart.save()
  return chart.notes
}
