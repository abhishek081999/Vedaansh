// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/eclipses/route.ts
//  GET /api/transit/eclipses?lat=…&lng=…&years=1–3
//  Upcoming solar and lunar eclipses with local visibility, contact
//  times, sutak and the exact (Lahiri) eclipse degree. The natal
//  reading is worked out in the browser (pure eclipseImpact engine),
//  so no birth data is sent here. Public, rate-limited, cached daily.
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { EclipseQuerySchema, getEclipses } from '@/lib/services/transit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'transit/eclipses',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: EclipseQuerySchema,
    serverError: 'Failed to find eclipses',
  },
  ({ query }) => getEclipses(query),
)
