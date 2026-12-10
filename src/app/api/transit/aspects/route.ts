// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/aspects/route.ts
//  Gochara aspects + double/triple transit windows (Gold+)
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitAspectsQuerySchema, getTransitAspects } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/aspects',
    plan: 'gold',
    security: routeSecurityPresets.publicEphemeris(),
    query: TransitAspectsQuerySchema,
    serverError: 'Failed to compute transit aspects',
  },
  ({ query }) => getTransitAspects(query),
)
