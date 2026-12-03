// ─────────────────────────────────────────────────────────────
//  POST /api/chart/varshaphal — solar return chart for a year
//  Logic: src/lib/services/chartCompute.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { buildVarshaphal, VarshaphalSchema } from '@/lib/services/chartCompute'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'chart/varshaphal',
    auth: false,
    security: routeSecurityPresets.chartHeavy(),
    body: VarshaphalSchema,
    serverError: 'Varshaphal calculation failed',
  },
  ({ body }) => buildVarshaphal(body),
)
