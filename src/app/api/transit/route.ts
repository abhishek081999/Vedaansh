// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/route.ts
//  API Endpoint for personal transit timeline
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { PersonalTransitQuerySchema, getPersonalTransits } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: PersonalTransitQuerySchema,
    serverError: 'Failed to calculate transits',
  },
  ({ query }) => getPersonalTransits(query),
)
