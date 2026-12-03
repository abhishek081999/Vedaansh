// ─────────────────────────────────────────────────────────────
//  POST /api/readings/nakshatra   options: { kind: 'profession' | 'medical' | 'dashamsa' }
//  Nakshatra lab Profession / Medical tab, or the nakshatra part of the
//  D10 Synthesis profession card, for a birth moment.
//  Free: the profile preview (dashamsa: nothing). Gold+: the full part. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import {
  buildDashamsaNakshatraReading,
  buildNakshatraMedicalReading,
  buildNakshatraProfessionReading,
} from '@/lib/readings/nakshatra'
import { defineReadingRoute } from '@/lib/readings/handler'

export const runtime = 'nodejs'

export const POST = defineReadingRoute(
  'nakshatra',
  z.object({ kind: z.enum(['profession', 'medical', 'dashamsa']) }),
  (chart, { plan, lang, options }) =>
    options.kind === 'profession'
      ? buildNakshatraProfessionReading(chart, { plan, lang })
      : options.kind === 'medical'
        ? buildNakshatraMedicalReading(chart, { plan, lang })
        : buildDashamsaNakshatraReading(chart, { plan, lang }),
)
