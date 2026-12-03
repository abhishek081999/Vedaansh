// ─────────────────────────────────────────────────────────────
//  POST /api/chart/save
//  Saves a calculated chart for the signed-in user, within the plan's
//  library cap (Free 20, Gold 200, Platinum unlimited).
//  Returns { success, chartId, slug }. Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { saveChart, SaveChartSchema } from '@/lib/services/charts'

export const runtime = 'nodejs'

export const POST = defineRoute(
  { tag: 'chart/save', security: routeSecurityPresets.chartWrite(), body: SaveChartSchema },
  ({ userId, body }) => saveChart(userId, body),
)
