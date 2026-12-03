// ─────────────────────────────────────────────────────────────
//  POST: a signed-in user asks the Vedaansh team to set up a paid plan
//        by hand (failed checkout, or paying from outside India).
//  GET:  the user's open request, so the pricing page can show its status.
//  The team invoices the user and activates the plan from
//  /admin/payment-requests once paid.
//  Logic: src/lib/services/payment.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { LEGAL_CONTACT } from '@/lib/legal/content'
import { routeSecurityPresets } from '@/lib/security/presets'
import {
  getOpenPaymentRequest,
  PaymentRequestSchema,
  submitPaymentRequest,
} from '@/lib/services/payment'

export const runtime = 'nodejs'

export const GET = defineRoute(
  { tag: 'payment/request', security: routeSecurityPresets.userRead() },
  ({ userId }) => getOpenPaymentRequest(userId),
)

export const POST = defineRoute(
  {
    tag: 'payment/request',
    security: routeSecurityPresets.paymentRequest(),
    body: PaymentRequestSchema,
    serverError: `Could not send your request. Please email ${LEGAL_CONTACT.support}.`,
  },
  ({ userId, body, req }) => submitPaymentRequest(userId, body, req),
)
