// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/aspects/route.ts
//  Gochara aspects + double/triple transit windows (Gold+)
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { isFreePlan } from '@/lib/security/planAccess'
import { aspectsPreview } from '@/lib/services/transitPreview'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitAspectsQuerySchema, getTransitAspects } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/aspects',
    security: routeSecurityPresets.publicEphemeris(),
    query: TransitAspectsQuerySchema,
    serverError: 'Failed to compute transit aspects',
  },
  // Gold: the full report. Free: summary and two contacts now (teaser), no degree passes.
  async ({ query, userId }) => {
    if (!(await isFreePlan(userId))) return getTransitAspects(query)
    return { data: aspectsPreview(getTransitAspects({ ...query, natalDeg: undefined }).data) }
  },
)
