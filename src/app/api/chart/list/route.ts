// ─────────────────────────────────────────────────────────────
//  GET /api/chart/list?page=1&limit=20
//  The signed-in user's saved charts, newest first (limit capped at 50).
//  Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { ChartListQuerySchema, listCharts } from '@/lib/services/charts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  { tag: 'chart/list', security: routeSecurityPresets.chartRead(), query: ChartListQuerySchema },
  ({ userId, query }) => listCharts(userId, query),
)
