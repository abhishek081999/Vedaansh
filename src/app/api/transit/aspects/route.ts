// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/aspects/route.ts
//  Gochara aspects + double/triple transit windows
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitAspectsQuerySchema, getTransitAspects } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/aspects',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: TransitAspectsQuerySchema,
    serverError: 'Failed to compute transit aspects',
  },
  ({ query }) => getTransitAspects(query),
)
