// ─────────────────────────────────────────────────────────────
//  src/lib/milan/pairAshtakoot.ts
//  Directional Ashtakoot (boy first, girl second) for two charts.
//  Shared by the Kundali Milan page and the server-built Milan report.
// ─────────────────────────────────────────────────────────────

import { calculateAshtakoot, type AshtakootResult, type GanaSchool } from '@/lib/engine/ashtakoot'
import type { EngineLang } from '@/lib/engine/lang'
import type { MilanRole } from '@/lib/engine/milanSuite'
import type { ChartOutput } from '@/types/astrology'

function signOf(deg: number): number {
  return Math.floor(((deg % 360) + 360) % 360 / 30) + 1
}

export function pairAshtakoot(
  chartA: ChartOutput,
  chartB: ChartOutput,
  roleA: MilanRole,
  ganaSchool: GanaSchool,
  lang: EngineLang,
): AshtakootResult | null {
  const aMo = chartA.grahas.find(g => g.id === 'Mo')
  const bMo = chartB.grahas.find(g => g.id === 'Mo')
  if (!aMo || !bMo) return null

  const aNak = (aMo.nakshatraIndex >= 0 ? aMo.nakshatraIndex : Math.floor(aMo.totalDegree / (360 / 27))) + 1
  const bNak = (bMo.nakshatraIndex >= 0 ? bMo.nakshatraIndex : Math.floor(bMo.totalDegree / (360 / 27))) + 1
  const aSign = aMo.rashi || signOf(aMo.totalDegree)
  const bSign = bMo.rashi || signOf(bMo.totalDegree)

  const boyFirst = roleA === 'boy'
  const boyMo = boyFirst ? aMo : bMo
  const girlMo = boyFirst ? bMo : aMo
  return calculateAshtakoot(
    boyFirst ? aNak : bNak,
    boyFirst ? aSign : bSign,
    boyFirst ? bNak : aNak,
    boyFirst ? bSign : aSign,
    {
      boyMoonDegree: boyMo.totalDegree,
      girlMoonDegree: girlMo.totalDegree,
      boyPada: boyMo.pada,
      girlPada: girlMo.pada,
      ganaSchool,
    },
    lang,
  )
}
