// ─────────────────────────────────────────────────────────────
//  Rebuild the Moon-based dasha trees (Vimshottari, Yogini) for charts from the API
//  Pure and small, so pages can import it without the Jaimini engines.
// ─────────────────────────────────────────────────────────────

import { fromZonedTime } from 'date-fns-tz'
import type { ChartOutput } from '@/types/astrology'
import { calcVimshottari } from './vimshottari'
import { calcYoginiDasha } from './yogini'
import { getNakshatra } from '../nakshatra'

export function birthUtcFromMeta(meta: Pick<ChartOutput['meta'], 'birthDate' | 'birthTime' | 'timezone'>): Date {
  const rawTime = meta.birthTime?.trim() || '12:00'
  const time = /^\d{2}:\d{2}:\d{2}$/.test(rawTime)
    ? rawTime
    : /^\d{2}:\d{2}$/.test(rawTime)
      ? `${rawTime}:00`
      : '12:00:00'
  return fromZonedTime(`${meta.birthDate}T${time}`, meta.timezone || 'UTC')
}

/** Depth the calculator builds Vimshottari to (Maha → Deha; below Sukshma only on the running branch). */
const FULL_VIMSHOTTARI_DEPTH = 6
/** Depth the calculator builds Yogini to (Maha → Pratyantar). */
const YOGINI_DEPTH = 3

/**
 * The API sends Vimshottari only to Pratyantar and no Yogini tree. Rebuild both
 * from the Moon's longitude and the birth moment. They match the server's trees,
 * with `isCurrent` taken from now rather than from when the chart was cached.
 */
export function hydrateMoonDashas<T extends Pick<ChartOutput, 'grahas' | 'meta'> & { dashas?: ChartOutput['dashas']; vimshottariDepth?: number }>(
  chart: T,
): T {
  const moon = chart.grahas?.find((g) => g.id === 'Mo')
  if (!moon || !chart.dashas || !chart.meta?.birthDate) return chart
  const birthUtc = birthUtcFromMeta(chart.meta)
  const moonNak = getNakshatra(moon.lonSidereal)
  // Free charts carry `vimshottariDepth` (4) from shapeChartForPlan; paid charts get the full tree.
  const depth = Math.min(FULL_VIMSHOTTARI_DEPTH, Math.max(1, chart.vimshottariDepth ?? FULL_VIMSHOTTARI_DEPTH))
  const vimshottari = calcVimshottari(moon.lonSidereal, birthUtc, depth)
  const yogini = calcYoginiDasha(moonNak.index, moonNak.degreeInNak, birthUtc, YOGINI_DEPTH)
  return { ...chart, dashas: { ...chart.dashas, vimshottari, yogini } }
}
