// ─────────────────────────────────────────────────────────────
//  GET   /api/chart/[id]  — one saved chart owned by the user
//  PATCH /api/chart/[id]  — edit its birth data, settings or tags
//  Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────
import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { objectIdSchema } from '@/lib/security/validation'
import { getChart, updateChart, UpdateChartSchema } from '@/lib/services/charts'

export const runtime = 'nodejs'

const params = z.object({ id: objectIdSchema })
const paramsError = { status: 400, error: 'Invalid chart id' }

export const GET = defineRoute(
  { tag: 'chart/[id]', security: routeSecurityPresets.chartRead(), params, paramsError },
  async ({ userId, params }) => {
    const chart = await getChart(userId, params.id)
    if (!chart) throw new RouteError(404, 'Chart not found')
    return { chart }
  },
)

export const PATCH = defineRoute(
  { tag: 'chart/[id]', security: routeSecurityPresets.chartWrite(), params, paramsError, body: UpdateChartSchema },
  async ({ userId, params, body }) => {
    const chart = await updateChart(userId, params.id, body)
    if (!chart) throw new RouteError(404, 'Chart not found')
    return { chart }
  },
)
