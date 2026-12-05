// ─────────────────────────────────────────────────────────────
//  POST /api/readings/chakras   options: { date?: 'YYYY-MM-DD' }
//  Seven-chakra reading from the D1 birth chart, transits and the running dasha.
//  Free: birth-chart preview for today (date is ignored). Gold+: full reading
//  for `date` (default today). Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import type { ChakraTransitGraha } from '@/lib/engine/sevenChakras'
import { getCurrentTransitPositions } from '@/lib/engine/transits'
import { buildChakraReading } from '@/lib/readings/chakras'
import { ReadingError, defineReadingRoute } from '@/lib/readings/handler'

export const runtime = 'nodejs'

const DATE = /^(19\d{2}|20\d{2}|2100)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

export const POST = defineReadingRoute(
  'chakras',
  z.object({ date: z.string().regex(DATE).optional() }).default({}),
  (chart, { plan, lang, now, options }) => {
    // Noon UTC on the chosen day; Free always reads today.
    const at = plan !== 'free' && options.date ? new Date(`${options.date}T12:00:00Z`) : now
    if (Number.isNaN(at.getTime())) throw new ReadingError(400, 'Invalid date')
    const ascRashi = chart.lagnas?.ascRashi ?? 1
    const sky: ChakraTransitGraha[] = getCurrentTransitPositions(ascRashi, at)
      .map(p => ({ id: p.planetId, rashi: p.sign, isRetro: p.isRetro }))
    return buildChakraReading(chart, { plan, lang, at, sky })
  },
)
