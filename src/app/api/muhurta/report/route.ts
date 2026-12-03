import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MuhurtaReportSchema, buildMuhurtaReport } from '@/lib/services/muhurta'

export const dynamic = 'force-dynamic'

export const POST = defineRoute(
  {
    tag: 'muhurta/report', security: routeSecurityPresets.muhurtaRead(),
    plan: 'gold',
    body: MuhurtaReportSchema, validationError: { message: 'Invalid body', details: true },
    serverError: 'Failed to build report',
  },
  ({ body }) => buildMuhurtaReport(body),
)
