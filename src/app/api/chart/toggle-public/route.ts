// ─────────────────────────────────────────────────────────────
//  POST /api/chart/toggle-public   { chartId }
//  Makes a saved chart public (share slug) or private again.
//  Returns { success, isPublic, slug }. Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { defaultChartBodySchema } from '@/lib/security/validation'
import { toggleChartPublic } from '@/lib/services/charts'

export const runtime = 'nodejs'

export const POST = defineRoute(
  { tag: 'chart/toggle-public', security: routeSecurityPresets.chartWrite(), body: defaultChartBodySchema },
  async ({ userId, body }) => {
    const result = await toggleChartPublic(userId, body.chartId)
    if (!result) throw new RouteError(404, 'Chart not found or access denied')
    return result
  },
)
