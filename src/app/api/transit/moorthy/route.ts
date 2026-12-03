// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/moorthy/route.ts
//  Ju/Sa Moorthy Nirnaya for current sign ingresses
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MoorthyQuerySchema, getMoorthy } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/moorthy',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: MoorthyQuerySchema,
    serverError: 'Failed to compute Moorthy Nirnaya',
  },
  ({ query }) => getMoorthy(query),
)
