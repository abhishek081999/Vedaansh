// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/nadi-triggers/route.ts
//  Bhrigu Nadi gochar triggers (Sa→Su, Ra/Ke→Sa, Sa→Ma, node return)
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { NadiTriggersBodySchema, getNadiTriggers } from '@/lib/services/transit'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'transit/nadi-triggers',
    plan: 'gold',
    security: routeSecurityPresets.publicEphemeris(),
    body: NadiTriggersBodySchema,
    serverError: 'Failed to compute Nadi transit triggers',
  },
  ({ body }) => getNadiTriggers(body),
)
