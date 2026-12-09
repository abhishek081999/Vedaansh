// ─────────────────────────────────────────────────────────────
//  Public shared-chart reads for SSR pages and the sitemap.
//  Only services talk to Chart / User models.
// ─────────────────────────────────────────────────────────────

import connectDB from '@/lib/db/mongodb'
import { Chart } from '@/lib/db/models/Chart'
import { User } from '@/lib/db/models/User'
import type { ChartSettings } from '@/types/astrology'

export type PublicChartMeta = {
  name: string
  birthDate: string
  birthPlace?: string
}

export type PublicChartSitemapRow = {
  slug: string
  updatedAt?: Date
}

export async function listPublicChartSitemapEntries(limit = 1000): Promise<PublicChartSitemapRow[]> {
  await connectDB()
  const rows = await Chart
    .find({ isPublic: true, slug: { $ne: null } })
    .select('slug updatedAt')
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean()
  return rows
    .filter((c): c is typeof c & { slug: string } => typeof c.slug === 'string' && c.slug.length > 0)
    .map((c) => ({ slug: c.slug, updatedAt: c.updatedAt }))
}

export async function getPublicChartMeta(slug: string): Promise<PublicChartMeta | null> {
  await connectDB()
  const chart = await Chart.findOne({ slug, isPublic: true })
    .select('name birthDate birthPlace')
    .lean() as PublicChartMeta | null
  return chart
}

export type PublicSavedChart = {
  userId: string
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  gender?: string
  settings: ChartSettings
  slug: string
  createdAt: string
}

export type PublicChartPageLoad = {
  saved: PublicSavedChart
  branding: { brandName: string | null; brandLogo: string | null } | null
}

/** Increments views and returns the saved chart + Platinum owner branding. */
export async function loadPublicChartPage(slug: string): Promise<PublicChartPageLoad | null> {
  await connectDB()

  const savedRaw = await Chart.findOneAndUpdate(
    { slug, isPublic: true },
    { $inc: { views: 1 }, $set: { lastViewedAt: new Date() } },
    { returnDocument: 'after' },
  ).lean()

  if (!savedRaw) return null
  const saved = JSON.parse(JSON.stringify(savedRaw)) as PublicSavedChart

  const owner = await User.findById(saved.userId).select('plan brandName brandLogo').lean() as {
    plan?: string
    brandName?: string | null
    brandLogo?: string | null
  } | null

  const branding = owner?.plan === 'platinum'
    ? { brandName: owner.brandName ?? null, brandLogo: owner.brandLogo ?? null }
    : null

  return { saved, branding }
}
