// ─────────────────────────────────────────────────────────────
//  POST /api/payment/verify
//  Called by the Razorpay modal handler after payment.
//  Verifies the HMAC signature and the amount, captures the payment
//  if needed, then activates the plan.
//
//  This is the synchronous activation path. The webhook at
//  /api/webhooks/razorpay covers payments this route never sees.
//  Both use activatePayment(), which is safe to run twice.
//  Logic: src/lib/services/payment.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { VerifySchema, verifyPayment } from '@/lib/services/payment'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'payment/verify',
    security: routeSecurityPresets.paymentVerify(),
    body: VerifySchema,
    serverError: 'Activation failed. Contact support if payment was charged.',
  },
  ({ userId, body }) => verifyPayment(userId, body),
)
