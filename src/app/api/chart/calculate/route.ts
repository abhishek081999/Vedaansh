// ─────────────────────────────────────────────────────────────
//  POST /api/chart/calculate
//  Natal (or KP horary) chart for a birth moment and place.
//  Cached per moment + place + settings in Redis; shaped per plan.
//  Logic: src/lib/services/chartCompute.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { calculateChartForViewer, ChartInputSchema } from '@/lib/services/chartCompute'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'chart/calculate',
    auth: false,
    security: (userId) => routeSecurityPresets.chartCalculate(Boolean(userId)),
    body: ChartInputSchema,
    serverError: 'Calculation failed. Please try again.',
  },
  ({ userId, body }) => calculateChartForViewer(userId, body),
)
