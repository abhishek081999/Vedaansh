// ─────────────────────────────────────────────────────────────
//  POST /api/readings/bharatiya
//  Bharatiya Jyotish: the whole phalit chapter checked against the chart.
//  Free: outline with counts and the body part in full. Gold+: everything.
//  Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { buildBharatiyaReading } from '@/lib/readings/bharatiya'
import { defineReadingRoute } from '@/lib/readings/handler'

export const runtime = 'nodejs'

export const POST = defineReadingRoute('bharatiya', z.object({}).default({}), (chart, { plan, lang, now }) =>
  buildBharatiyaReading(chart, { plan, lang, now }),
)
