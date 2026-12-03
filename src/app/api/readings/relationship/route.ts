// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/relationship/route.ts
//  POST /api/readings/relationship
//  Relationship & Marriage desk for a birth moment.
//  Free: hero + score teaser. Gold+: every section. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { buildRelationshipReading } from '@/lib/readings/relationship'
import { gocharWindowsFor } from '@/lib/readings/gocharWindows'
import { handleReadingRequest } from '@/lib/readings/handler'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import type { Rashi } from '@/types/astrology'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'relationship', z.object({}).default({}), (chart, { plan, lang, now }) => {
    const asc = chart.lagnas?.ascRashi as Rashi | undefined
    const windows = plan !== 'free' ? gocharWindowsFor(asc, now) : []
    return buildRelationshipReading(chart, { plan, lang, windows })
  })
}
