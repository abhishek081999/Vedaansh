import { z } from 'zod'
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { exportVastu } from '@/lib/services/vastu'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'vastu/export', security: routeSecurityPresets.chartHeavy(),
    plan: 'gold', body: z.unknown(),
    serverError: 'Export failed. Please try again.',
  },
  ({ userId, plan, body, req }) => exportVastu(userId, plan!, body, req),
)
