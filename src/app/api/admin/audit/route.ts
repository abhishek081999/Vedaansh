import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { listAuditLogs } from '@/lib/services/adminOps'

export const GET = defineAdminRoute(
  {
    tag: 'admin/audit',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch audit logs',
  },
  ({ req }) => listAuditLogs(req.nextUrl.searchParams),
)
