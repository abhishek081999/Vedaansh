import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { GrowthQuerySchema, getGrowth } from '@/lib/services/adminGrowth'

export const GET = defineAdminRoute(
  {
    tag: 'admin/growth',
    security: routeSecurityPresets.adminRead(),
    query: GrowthQuerySchema,
    serverError: 'Failed to load growth trends',
  },
  ({ query }) => getGrowth(query),
)
