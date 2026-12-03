// ─────────────────────────────────────────────────────────────
//  POST /api/chart/relocate — house cusps / Asc for a new place at the same JD
//  Logic: src/lib/services/chartCompute.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { relocateBodySchema, relocateChart } from '@/lib/services/chartCompute'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'chart/relocate',
    auth: false,
    security: routeSecurityPresets.chartHeavy(),
    body: relocateBodySchema,
    serverError: 'Relocation failed.',
  },
  ({ body }) => relocateChart(body),
)
