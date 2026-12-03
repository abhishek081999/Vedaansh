// ─────────────────────────────────────────────────────────────
//  POST /api/chart/export — print-ready HTML dossier (Gold+)
//  Logic: src/lib/services/chartExport.ts
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { exportChartHtml } from '@/lib/services/chartExport'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'chart/export',
    security: routeSecurityPresets.chartHeavy(),
    plan: 'gold',
    body: z.unknown(),
    serverError: 'Export failed. Please try again.',
  },
  ({ userId, body, req, plan }) => exportChartHtml(userId, body, req, plan!),
)
