// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/sade-sati/route.ts
//  Saturn–Moon stress tracker (Sade Sati / Kantaka / Ashtama)
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SadeSatiQuerySchema, getSadeSati } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/sade-sati',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: SadeSatiQuerySchema,
    serverError: 'Failed to compute Sade Sati timeline',
  },
  ({ query }) => getSadeSati(query),
)
