import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { AdminPaymentRequestCreateSchema } from '@/lib/admin/paymentRequestCreate'
import { createPaymentRequestForUser, listPaymentRequests } from '@/lib/services/adminPaymentRequests'

export const GET = defineAdminRoute(
  {
    tag: 'admin/payment-requests',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch payment requests',
  },
  ({ req }) => listPaymentRequests(req.nextUrl.searchParams),
)

/** Admin records a request for a user who paid outside checkout; mark it paid next. */
export const POST = defineAdminRoute(
  {
    tag: 'admin/payment-requests',
    security: routeSecurityPresets.adminMutate(),
    body: AdminPaymentRequestCreateSchema,
    serverError: 'Failed to create payment request',
  },
  ({ admin, body }) => createPaymentRequestForUser(admin, body),
)
