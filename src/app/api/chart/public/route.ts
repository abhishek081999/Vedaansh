// ─────────────────────────────────────────────────────────────
//  GET /api/chart/public?slug= — public share metadata (+ Platinum branding)
//  Logic: src/lib/services/chartCompute.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getPublicChart, PublicChartQuerySchema } from '@/lib/services/chartCompute'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'chart/public',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: PublicChartQuerySchema,
    serverError: 'Failed to load chart',
  },
  ({ query }) => getPublicChart(query.slug),
)
