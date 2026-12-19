import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { AuditQuerySchema } from '@/lib/admin/auditLog'
import { listAuditLogs } from '@/lib/services/adminAudit'

export const GET = defineAdminRoute(
  {
    tag: 'admin/audit',
    security: routeSecurityPresets.adminRead(),
    query: AuditQuerySchema,
    serverError: 'Failed to fetch audit logs',
  },
  ({ query }) => listAuditLogs(query),
)
