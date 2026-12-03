// ─────────────────────────────────────────────────────────────
//  GET /api/chart/acg-transits?natalJd=&lat=&lng=&years=  (Gold+)
//  When slow-planet ACG lines pass over a place.
//  Logic: src/lib/services/chartCompute.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { AcgTransitsQuerySchema, getAcgTransitWindows } from '@/lib/services/chartCompute'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'chart/acg-transits',
    security: routeSecurityPresets.publicEphemeris(),
    plan: 'gold',
    query: AcgTransitsQuerySchema,
    serverError: 'Failed to calculate transit windows.',
  },
  ({ query }) => getAcgTransitWindows(query),
)
