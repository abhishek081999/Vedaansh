// ─────────────────────────────────────────────────────────────
//  GET /api/chart/search?q=&tag=&gender=&startDate=&endDate=&year=&page=&limit=
//  Search the signed-in user's saved charts (name, place, tags, notes).
//  Logic: src/lib/services/charts.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { chartSearchQuerySchema } from '@/lib/security/validation'
import { searchCharts } from '@/lib/services/charts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  { tag: 'chart/search', security: routeSecurityPresets.chartRead(), query: chartSearchQuerySchema },
  ({ userId, query }) => searchCharts(userId, query),
)
