import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getStats } from '@/lib/services/adminStats'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineAdminRoute(
  {
    tag: 'admin/stats',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch admin stats.',
  },
  getStats,
)
