// src/app/chart/[slug]/page.tsx
// Public chart share page — /chart/<slug>
// Optimized via Server Components (SSR) for instant loading and perfect SEO.
// ─────────────────────────────────────────────────────────────

import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hydrateCharaDashas } from '@/lib/engine/dasha/hydrateChara'
import { shapeChartForPlan } from '@/lib/engine/chartPayload'
import { calculateAndCacheChart, readCachedChart } from '@/lib/chart/chartCache'
import { resolveSavedBirthMoment } from '@/lib/validation/timezone'
import { loadPublicChartPage } from '@/lib/services/publicCharts'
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
    const loaded = await loadPublicChartPage(slug)
    if (!loaded) return notFound()
    const { saved, branding } = loaded

    // Cache hit or calculate from the saved birth details.
    const moment = resolveSavedBirthMoment(saved.birthDate, saved.birthTime, saved.timezone)
    if (!moment) {
      console.warn('[PublicChartPage] Unreadable saved birth date/time, not casting:', slug)
      return notFound()
    }
    if (moment.zoneFallback) {
      // Saved before timezones were validated. Keep the old reading (UTC) rather than fail the page.
      console.warn('[PublicChartPage] Unknown saved timezone, reading birth time as UTC:', slug)
    }
    const cacheInput = {
      name:       saved.name,
      birthDate:  moment.birthDate,
      birthTime:  saved.birthTime,
      utcDate:    moment.utcDate,
      utcTime:    moment.utcTime,
      birthPlace: saved.birthPlace,
      latitude:   saved.latitude,
      longitude:  saved.longitude,
      // The engine reads the zone too (sunrise): an unknown one makes every JD NaN.
      timezone:   moment.zoneFallback ? 'UTC' : saved.timezone,
      gender:     (saved.gender as 'male' | 'female' | undefined) || 'male',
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