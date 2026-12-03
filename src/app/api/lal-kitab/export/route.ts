import { z } from 'zod'
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { exportLalKitab } from '@/lib/services/lalKitab'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'lal-kitab/export', security: routeSecurityPresets.chartHeavy(),
    plan: 'gold', body: z.unknown(),
    serverError: 'Export failed. Please try again.',
  },
  ({ userId, plan, body, req }) => exportLalKitab(userId, plan!, body, req),
)
