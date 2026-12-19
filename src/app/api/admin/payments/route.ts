import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { PaymentsQuerySchema, getPayments } from '@/lib/services/adminPayments'

export const GET = defineAdminRoute(
  {
    tag: 'admin/payments',
    security: routeSecurityPresets.adminRead(),
    query: PaymentsQuerySchema,
    serverError: 'Failed to load payments',
  },
  ({ query }) => getPayments(query),
)
