// ─────────────────────────────────────────────────────────────
//  DELETE /api/chart/delete?id=<chartId>
//  Deletes a chart owned by the signed-in user, its cached calculation
//  and any default-chart reference. Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { isValidObjectId } from '@/lib/security/sanitize'
import { deleteChart } from '@/lib/services/charts'

export const runtime = 'nodejs'

export const DELETE = defineRoute(
  { tag: 'chart/delete', security: routeSecurityPresets.chartWrite(), query: z.object({ id: z.string().min(1) }) },
  async ({ userId, query: { id } }) => {
    // A malformed id answers like a missing chart.
    if (!isValidObjectId(id)) throw new RouteError(404, 'Chart not found')
    if (!(await deleteChart(userId, id))) throw new RouteError(404, 'Chart not found')
  },
)
