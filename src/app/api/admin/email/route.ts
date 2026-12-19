import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { EmailQuerySchema, getEmailReport } from '@/lib/services/adminEmail'

export const GET = defineAdminRoute(
  {
    tag: 'admin/email',
    security: routeSecurityPresets.adminRead(),
    query: EmailQuerySchema,
    serverError: 'Failed to load the email report',
  },
  ({ query }) => getEmailReport(query),
)
