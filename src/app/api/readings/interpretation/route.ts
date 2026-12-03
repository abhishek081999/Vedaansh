// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/interpretation/route.ts
//  POST /api/readings/interpretation
//  Interpretation hub for a birth moment.
//  Free: overview preview. Gold+: every section, with today's transits.
//  Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { getCurrentTransitPositions } from '@/lib/engine/transits'
import { buildInterpretationReading } from '@/lib/readings/interpretation'
import { handleReadingRequest } from '@/lib/readings/handler'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'interpretation', z.object({}).default({}), (chart, { plan, lang, now }) => {
    const ascRashi = chart.lagnas?.ascRashi
    const transits = plan !== 'free' && ascRashi ? getCurrentTransitPositions(ascRashi, now) : []
    return buildInterpretationReading(chart, { plan, lang, now, transits })
  })
}
