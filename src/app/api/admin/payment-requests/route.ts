import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { listPaymentRequests } from '@/lib/services/adminPaymentRequests'

export const GET = defineAdminRoute(
  {
    tag: 'admin/payment-requests',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch payment requests',
  },
  ({ req }) => listPaymentRequests(req.nextUrl.searchParams),
)
