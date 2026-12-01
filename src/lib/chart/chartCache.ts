// ─────────────────────────────────────────────────────────────
//  src/lib/chart/chartCache.ts
//  Redis-backed natal chart cache shared by /api/chart/calculate
//  and the public /chart/[slug] page.
//
//  Cache entries are plan-independent: always the Platinum calculation
//  minus the dasha trees the browser rebuilds. Callers cut the result
//  down per viewer with shapeChartForPlan(). Engine output changes are
//  invalidated by bumping CHART_CACHE_VERSION in src/lib/redis.ts.
// ─────────────────────────────────────────────────────────────

import { calculateChart, type CalculateChartInput } from '@/lib/engine/calculator'
import { hydrateSpecialLagnas } from '@/lib/engine/astroDetailsDerived'
import { stripClientRebuiltDashas } from '@/lib/engine/chartPayload'
import { redis, chartCacheKey } from '@/lib/redis'
import { localToUTC } from '@/lib/validation/timezone'
import { DEFAULT_AYANAMSHA, type ChartOutput, type ChartSettings } from '@/types/astrology'

export { localToUTC }

export type ChartCacheInput = Omit<CalculateChartInput, 'utcDate' | 'utcTime'> & {
  utcDate: string
  utcTime: string
}

function cacheKeyFor(input: ChartCacheInput): string {
  const s: Partial<ChartSettings> = input.settings ?? {}
  return chartCacheKey(
    input.utcDate, input.utcTime,
    input.latitude, input.longitude,
    s.ayanamsha ?? DEFAULT_AYANAMSHA,
    s.nodeMode ?? 'true',
    s.houseSystem ?? 'whole_sign',
    s.karakaScheme ?? 7,
    s.gulikaMode ?? 'phaladipika',
    input.prashnaNumber || 0,
  )
}

function parseCached(raw: unknown): ChartOutput | null {
  let value = raw
  if (typeof value === 'string') {
    try { value = JSON.parse(value) } catch { return null }
  }
  if (!value || typeof value !== 'object') return null
  const chart = value as ChartOutput
  return Array.isArray(chart.grahas) && chart.grahas.length > 0 && !!chart.dashas ? chart : null
}

/** The cached chart for this moment and place, with this request's own birth details in meta. */
export async function readCachedChart(input: ChartCacheInput): Promise<ChartOutput | null> {
  const cached = parseCached(await redis.get(cacheKeyFor(input)))
  if (!cached) return null

  // Other people can share a moment and place: names, places and how the
  // time was written belong to this request, not to whoever filled the cache.
  const meta = {
    ...cached.meta,
    name:         input.name,
    birthDate:    input.birthDate,
    birthTime:    input.birthTime,
    birthPlace:   input.birthPlace,
    timezone:     input.timezone,
    gender:       input.gender,
    calculatedAt: new Date(),
  }
  const lagnas = cached.lagnas && cached.grahas
    ? hydrateSpecialLagnas(cached.lagnas, cached.grahas)
    : cached.lagnas
  return { ...cached, meta, lagnas }
}

/**
 * Calculates the full Platinum chart and stores it in the background.
 * Returns the chart without the client-rebuilt dasha trees, like a cache hit.
 */
export async function calculateAndCacheChart(input: ChartCacheInput): Promise<ChartOutput> {
  const chart = stripClientRebuiltDashas(await calculateChart(input, 'platinum'))
  redis.cacheChart(cacheKeyFor(input), chart)
  return chart
}
