// ─────────────────────────────────────────────────────────────
//  GET /api/chart/export-xlsx — all saved charts as XLSX (Gold+)
//  Logic: src/lib/services/chartExport.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { exportChartsXlsx } from '@/lib/services/chartExport'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'chart/export-xlsx',
    security: routeSecurityPresets.chartRead(),
    plan: 'gold',
  },
  ({ userId }) => exportChartsXlsx(userId),
)
