// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/nadi-triggers/route.ts
//  Bhrigu Nadi gochar triggers (Sa→Su, Ra/Ke→Sa, Sa→Ma, node return)
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { isFreePlan } from '@/lib/security/planAccess'
import { nadiPreview } from '@/lib/services/transitPreview'
import { routeSecurityPresets } from '@/lib/security/presets'
import { NadiTriggersBodySchema, getNadiTriggers } from '@/lib/services/transit'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'transit/nadi-triggers',
    security: routeSecurityPresets.publicEphemeris(),
    body: NadiTriggersBodySchema,
    serverError: 'Failed to compute Nadi transit triggers',
  },
  // Gold: every rule and window. Free: summary and the current window's title (teaser).
  async ({ body, userId }) => {
    const res = getNadiTriggers(body)
    return (await isFreePlan(userId)) ? { data: nadiPreview(res.data) } : res
  },
)
