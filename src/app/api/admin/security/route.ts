import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SecurityQuerySchema, getSecurityReport } from '@/lib/services/adminSecurity'

export const GET = defineAdminRoute(
  {
    tag: 'admin/security',
    security: routeSecurityPresets.adminRead(),
    query: SecurityQuerySchema,
    serverError: 'Failed to load security events',
  },
  ({ query }) => getSecurityReport(query),
)
