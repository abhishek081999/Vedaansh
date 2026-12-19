import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { UsageQuerySchema, getUsage } from '@/lib/services/adminUsage'

export const GET = defineAdminRoute(
  {
    tag: 'admin/usage',
    security: routeSecurityPresets.adminRead(),
    query: UsageQuerySchema,
    serverError: 'Failed to load feature usage',
  },
  ({ query }) => getUsage(query),
)
