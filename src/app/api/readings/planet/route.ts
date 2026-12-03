// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/planet/route.ts
//  POST /api/readings/planet   options: { planet: 'sun' | 'sun-houses' | 'moon' | … | 'ketu' }
//  Planet panel reading for a birth moment.
//  Free: the overview fields only. Gold+: the full analysis. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { PLANET_TOPICS, buildPlanetReading } from '@/lib/readings/planets'
import { handleReadingRequest } from '@/lib/readings/handler'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'

export const runtime = 'nodejs'

const OptionsSchema = z.object({ planet: z.enum(PLANET_TOPICS) })

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'planet', OptionsSchema, (chart, { plan, lang, options }) =>
    buildPlanetReading(options.planet, chart, { plan, lang }),
  )
}
