// ─────────────────────────────────────────────────────────────
//  GET  /api/user/default-chart              → { success, defaultChartId }
//  POST /api/user/default-chart { chartId }  set the signed-in user's default chart
//  Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { defaultChartBodySchema } from '@/lib/security/validation'
import { getDefaultChartId, setDefaultChart } from '@/lib/services/charts'

export const runtime = 'nodejs'

export const GET = defineRoute(
  { tag: 'user/default-chart', security: routeSecurityPresets.userRead() },
  async ({ userId }) => {
    const defaultChartId = await getDefaultChartId(userId)
    if (defaultChartId === undefined) throw new RouteError(404, 'User not found')
    return { defaultChartId }
  },
)

export const POST = defineRoute(
  { tag: 'user/default-chart', security: routeSecurityPresets.userWrite(), body: defaultChartBodySchema },
  async ({ userId, body }) => {
    if (!(await setDefaultChart(userId, body.chartId))) throw new RouteError(404, 'Chart not found or access denied')
    return { message: 'Default chart updated' }
  },
)
