// ─────────────────────────────────────────────────────────────
//  POST /api/readings/finance
//  Finance & wealth desk for a birth moment (src/lib/engine/finance).
//  Free: chart data, snapshot bands, yoga names, running period.
//  Gold+: full reading with 24 months of money windows and this year's
//  Varshaphal. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { findEclipses } from '@/lib/engine/eclipses'
import { dateToJD } from '@/lib/engine/ephemeris'
import { sampleMonthlySky, type SkySample } from '@/lib/engine/finance/sky'
import type { EclipseEvent } from '@/lib/engine/finance/windows'
import { findSolarReturnJD } from '@/lib/engine/varshaphal'
import { buildFinanceReading } from '@/lib/readings/finance'
import { defineReadingRoute } from '@/lib/readings/handler'
import { buildVarshaphal } from '@/lib/services/chartCompute'
import { DEFAULT_AYANAMSHA, type ChartOutput, type Rashi } from '@/types/astrology'

export const runtime = 'nodejs'

const MONTHS = 24

/** Slow-planet samples are the same for everyone on a given day and ayanamsha. */
const skyCache = new Map<string, SkySample[]>()
function skyFor(now: Date, ayanamsha: string, nodeMode: 'true' | 'mean'): SkySample[] {
  const key = `${now.toISOString().slice(0, 10)}|${ayanamsha}|${nodeMode}`
  let hit = skyCache.get(key)
  if (!hit) {
    if (skyCache.size > 16) skyCache.clear()
    hit = sampleMonthlySky(now, MONTHS, ayanamsha as Parameters<typeof sampleMonthlySky>[2], nodeMode)
    skyCache.set(key, hit)
  }
  return hit
}

/** Eclipse sign does not depend on the place, so one list per day serves everyone. */
let eclipseCache: { day: string; list: EclipseEvent[] } | null = null
function eclipsesFor(now: Date): EclipseEvent[] {
  const day = now.toISOString().slice(0, 10)
  if (eclipseCache?.day !== day) {
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + MONTHS, 1))
    eclipseCache = {
      day,
      list: findEclipses(from, to, { lat: 0, lng: 0 }).map(e => ({ max: e.max, kind: e.kind, sign: e.sign })),
    }
  }
  return eclipseCache.list
}

/** The Varshaphal chart of the solar year running now. Null when it cannot be cast. */
async function annualChartFor(chart: ChartOutput, now: Date): Promise<ChartOutput | null> {
  const sun = chart.grahas.find(g => g.id === 'Su')
  if (!sun) return null
  const m = chart.meta
  const ayanamsha = m.settings?.ayanamsha ?? DEFAULT_AYANAMSHA
  let year = now.getUTCFullYear()
  if (findSolarReturnJD(sun.lonSidereal, year, ayanamsha) > dateToJD(now)) year -= 1
  try {
    const { chart: annual } = await buildVarshaphal({
      natalSunSidereal: sun.lonSidereal,
      returnYear: year,
      latitude: m.latitude,
      longitude: m.longitude,
      timezone: m.timezone,
      birthPlace: m.birthPlace,
      settings: { ...m.settings } as Record<string, unknown>,
      natalName: m.name,
      gender: m.gender,
      birthDate: m.birthDate,
      natalAscRashi: chart.lagnas.ascRashi as Rashi,
    })
    return annual
  } catch {
    return null
  }
}

export const POST = defineReadingRoute('finance', z.object({}).default({}), async (chart, { plan, lang, now }) => {
  if (plan === 'free') return buildFinanceReading(chart, { plan, lang, now })
  const settings = chart.meta.settings
  const sky = skyFor(now, settings?.ayanamsha ?? DEFAULT_AYANAMSHA, settings?.nodeMode === 'mean' ? 'mean' : 'true')
  const annual = await annualChartFor(chart, now)
  return buildFinanceReading(chart, { plan, lang, now, sky, eclipses: eclipsesFor(now), annual })
})
