// ─────────────────────────────────────────────────────────────
//  POST /api/readings/interpretation
//  Interpretation hub for a birth moment.
//  Free: overview preview. Gold+: every section, with today's transits.
//  Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { getCurrentTransitPositions } from '@/lib/engine/transits'
import { buildInterpretationReading } from '@/lib/readings/interpretation'
import { defineReadingRoute } from '@/lib/readings/handler'

export const runtime = 'nodejs'

export const POST = defineReadingRoute('interpretation', z.object({}).default({}), (chart, { plan, lang, now }) => {
  const ascRashi = chart.lagnas?.ascRashi
  const transits = plan !== 'free' && ascRashi ? getCurrentTransitPositions(ascRashi, now) : []
  return buildInterpretationReading(chart, { plan, lang, now, transits })
})
