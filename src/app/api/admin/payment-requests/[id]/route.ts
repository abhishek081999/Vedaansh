import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import {
  PaymentRequestUpdateSchema,
  updatePaymentRequest,
} from '@/lib/services/adminPaymentRequests'

const params = z.object({ id: objectIdSchema })

export const PATCH = defineAdminRoute(
  {
    tag: 'admin/payment-requests/[id]',
    security: routeSecurityPresets.adminMutate(),
    params,
    paramsError: { status: 404, error: 'Request not found' },
    body: PaymentRequestUpdateSchema,
    serverError: 'Failed to update payment request',
  },
  ({ admin, params, body }) => updatePaymentRequest(admin, params.id, body),
)
