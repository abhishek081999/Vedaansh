// ─────────────────────────────────────────────────────────────
//  POST /api/chart/bulk-export — ZIP of HTML dossiers (Platinum)
//  Logic: src/lib/services/chartExport.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { BulkExportBodySchema, bulkExportCharts } from '@/lib/services/chartExport'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'chart/bulk-export',
    security: routeSecurityPresets.chartHeavy(),
    plan: 'platinum',
    body: BulkExportBodySchema,
    serverError: 'Internal server error.',
  },
  ({ userId, body, req }) => bulkExportCharts(userId, body.chartIds, req),
)
