import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { refreshPlan } from '@/lib/services/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'auth/refresh-plan', security: routeSecurityPresets.userRead(),
    auth: true, unauthorizedError: 'Not authenticated', serverError: 'Failed to refresh plan',
  },
  ({ userId }) => refreshPlan(userId),
)
