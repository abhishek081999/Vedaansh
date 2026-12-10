// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/chartParams.ts
//  What Muhurta M1 sends from a birth chart: the natal Moon's
//  longitude, the lagna sign and the Ashtakavarga bindus as 84
//  digits (Su … Sa × 12 signs).
// ─────────────────────────────────────────────────────────────

import type { ChartOutput } from '@/types/astrology'

const BAV_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const

export function bavDigits(chart: ChartOutput): string | null {
  const rows = chart.ashtakavarga?.bav
  if (!rows || !BAV_ORDER.every(id => rows[id]?.bindus.length === 12)) return null
  return BAV_ORDER.map(id => rows[id].bindus.map(b => Math.min(8, Math.max(0, b))).join('')).join('')
}

/** One person of a couple, as the marriage rules need it. */
export interface CoupleSide {
  name: string
  moonLon: number
  lagnaSign: number
  bav: string | null
}

export function coupleSide(chart: ChartOutput): CoupleSide | null {
  const moon = chart.grahas.find(g => g.id === 'Mo')
  if (!moon) return null
  return { name: chart.meta.name, moonLon: moon.totalDegree, lagnaSign: chart.lagnas.ascRashi, bav: bavDigits(chart) }
}
