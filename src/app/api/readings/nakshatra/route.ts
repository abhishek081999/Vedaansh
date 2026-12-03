// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/nakshatra/route.ts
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
import { handleReadingRequest } from '@/lib/readings/handler'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'

export const runtime = 'nodejs'

const OptionsSchema = z.object({ kind: z.enum(['profession', 'medical', 'dashamsa']) })

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'nakshatra', OptionsSchema, (chart, { plan, lang, options }) =>
    options.kind === 'profession'
      ? buildNakshatraProfessionReading(chart, { plan, lang })
      : options.kind === 'medical'
        ? buildNakshatraMedicalReading(chart, { plan, lang })
        : buildDashamsaNakshatraReading(chart, { plan, lang }),
  )
}
