// src/app/chart/[slug]/page.tsx
// Public chart share page — /chart/<slug>
// Optimized via Server Components (SSR) for instant loading and perfect SEO.
// ─────────────────────────────────────────────────────────────

import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import connectDB from '@/lib/db/mongodb'
import { Chart } from '@/lib/db/models/Chart'
import { User } from '@/lib/db/models/User'
import { hydrateCharaDashas } from '@/lib/engine/dasha/hydrateChara'
import { shapeChartForPlan } from '@/lib/engine/chartPayload'
import { calculateAndCacheChart, localToUTC, readCachedChart } from '@/lib/chart/chartCache'
import { PublicChartClient } from './PublicChartClient'
import { generateChartMetadata } from './metadata'
import { headers } from 'next/headers'
import { LOCALE_HEADER } from '@/i18n/config'
import type { EngineLang } from '@/lib/engine/lang'
// Server component: the reading is built here, never in the browser.
// eslint-disable-next-line no-restricted-imports
import { buildInterpretationReading } from '@/lib/readings/interpretation'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// ── Page ──────────────────────────────────────────────────────

export default async function PublicChartPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  try {
    await connectDB()

    // 1. Fetch saved chart and update views in one atomic operation
    const savedRaw = await Chart.findOneAndUpdate(
      { slug, isPublic: true },
      { $inc: { views: 1 }, $set: { lastViewedAt: new Date() } },
      { new: true }
    ).lean()

    if (!savedRaw) return notFound()
    const saved = JSON.parse(JSON.stringify(savedRaw))

    // 2. Fetch Owner's Branding
    const owner = await User.findById(saved.userId).select('plan brandName brandLogo').lean()
    const branding = ((owner as any)?.plan === 'platinum') ? {
      brandName: (owner as any).brandName,
      brandLogo: (owner as any).brandLogo
    } : null

    // 3. Check Cache or Calculate
    const birthTime = /^\d{2}:\d{2}:\d{2}$/.test(saved.birthTime) ? saved.birthTime : `${saved.birthTime}:00`
    let utc = localToUTC(saved.birthDate, saved.birthTime, saved.timezone)
    if (!utc) {
      // Saved before timezones were validated. Keep the old reading (UTC) rather than fail the page.
      console.warn('[PublicChartPage] Unknown saved timezone, reading birth time as UTC:', slug)
      utc = { utcDate: saved.birthDate, utcTime: birthTime }
    }
    const cacheInput = {
      name:       saved.name,
      birthDate:  saved.birthDate,
      birthTime:  saved.birthTime,
      utcDate:    utc.utcDate,
      utcTime:    utc.utcTime,
      birthPlace: saved.birthPlace,
      latitude:   saved.latitude,
      longitude:  saved.longitude,
      timezone:   saved.timezone,
      gender:     saved.gender || 'male',
      settings:   saved.settings,
    }
    const chartData = (await readCachedChart(cacheInput)) ?? (await calculateAndCacheChart(cacheInput))

    // Public viewers get the Free chart (the full suite stays in Redis for Platinum owners).
    const publicChart = shapeChartForPlan(hydrateCharaDashas(chartData), 'free')

    // Interpretation hub preview, built here so the reading code stays on the server.
    const lang: EngineLang = (await headers()).get(LOCALE_HEADER) === 'hi' ? 'hi' : 'en'
    const hubPreview = buildInterpretationReading(publicChart, { plan: 'free', lang, now: new Date(), transits: [] })

    return (
      <PublicChartClient 
        chart={publicChart} 
        saved={saved} 
        branding={branding} 
        hubPreview={hubPreview}
      />
    )
  } catch (err) {
    console.error('[PublicChartPage] SSR Error:', err)
    throw err // Let Next.js error boundary handle it
  }
}