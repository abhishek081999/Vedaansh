// ─────────────────────────────────────────────────────────────
//  POST /api/chart/send-email — email the HTML dossier (Platinum)
//  Logic: src/lib/services/chartExport.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { emailChart, SendEmailBodySchema } from '@/lib/services/chartExport'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'chart/send-email',
    security: routeSecurityPresets.chartSendEmail(),
    plan: 'platinum',
    body: SendEmailBodySchema,
    serverError: 'Internal server error.',
  },
  ({ userId, body, req, plan }) => emailChart(userId, body, req, plan!),
)
