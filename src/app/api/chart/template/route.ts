// ─────────────────────────────────────────────────────────────
//  GET /api/chart/template — blank XLSX for bulk import
//  Logic: src/lib/services/chartExport.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { chartImportTemplate } from '@/lib/services/chartExport'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'chart/template',
    auth: false,
    security: routeSecurityPresets.chartRead(),
  },
  () => chartImportTemplate(),
)
