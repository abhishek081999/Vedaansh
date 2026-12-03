// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/moon/route.ts
//  Moon passages over natal grahas / lagnas / upagrahas
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MoonTransitBodySchema, getMoonTransits } from '@/lib/services/transitMoon'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'transit/moon',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    body: MoonTransitBodySchema,
    serverError: 'Failed to compute Moon passages',
  },
  ({ body }) => getMoonTransits(body),
)
