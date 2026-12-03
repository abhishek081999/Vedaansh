// ─────────────────────────────────────────────────────────────
//  POST /api/chart/bulk-import — multipart XLSX/CSV → saved charts
//  Logic: src/lib/services/chartExport.ts (FormData, not JSON body)
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { bulkImportCharts } from '@/lib/services/chartExport'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'chart/bulk-import',
    security: routeSecurityPresets.chartImport(),
  },
  ({ userId, req }) => bulkImportCharts(userId, req),
)
