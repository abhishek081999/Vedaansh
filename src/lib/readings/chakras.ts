// ─────────────────────────────────────────────────────────────
//  src/lib/readings/chakras.ts
//  Seven-chakra reading, as sent by POST /api/readings/chakras.
//
//  Gold+: birth-chart scores plus transits and the running dasha for the
//  chosen date, every reason, the pattern text and full remedies.
//  Free: the same shape read from the birth chart alone (no transit, no
//  dasha), with reasons emptied, one summary (the weakest chakra), the
//  pattern title without its text, bija mantras only in the remedies, and
//  today's Moon chakra as the daily hook. v2 parts: Free keeps each
//  chakra's dosha and gland and the Mahadasha rows of the dasha map;
//  the D9 check, the "watch" notes and the Antardashas are Gold.
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'
import {
  analyzeSevenChakras,
  type ChakraTransitGraha,
  type SevenChakraReading,
} from '@/lib/engine/sevenChakras'
import { blank } from '@/lib/readings/redact'
import type { ChartOutput, UserPlan } from '@/types/astrology'

export type ChakraReadingResult = SevenChakraReading & { full: boolean }

export function buildChakraReading(
  chart: ChartOutput,
  ctx: { plan: UserPlan; lang: EngineLang; at: Date; sky: readonly ChakraTransitGraha[] },
): ChakraReadingResult {
  const { plan, lang, at, sky } = ctx
  if (plan !== 'free') {
    return { full: true, ...analyzeSevenChakras(chart, { at, lang, transit: sky }) }
  }

  const base = analyzeSevenChakras(chart, { at, lang, dasha: false })
  const moon = sky.find(g => g.id === 'Mo')
  const moonToday = moon
    ? analyzeSevenChakras(chart, { at, lang, dasha: false, transit: [moon] }).moonToday
    : null
  const weakest = base.pattern.weakest

  return {
    ...base,
    full: false,
    hasTransit: false,
    moonToday,
    chakras: base.chakras.map(c => ({
      ...c,
      summary: c.id === weakest ? c.summary : '',
      reasons: [],
      navamsha: null,
      health: { ...c.health, watch: '' },
    })),
    dashaMap: base.dashaMap.map(m => ({ ...m, antars: [] })),
    pattern: { ...base.pattern, text: '' },
    remedies: base.remedies.map(r => ({
      ...blank(r),
      chakraId: r.chakraId,
      priority: r.priority,
      bija: r.bija,
      weekdays: r.weekdays,
      colour: r.colour,
    })),
  }
}
