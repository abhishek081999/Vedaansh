// ─────────────────────────────────────────────────────────────
//  POST /api/payment/checkout — Razorpay order for Gold/Platinum
//  Logic: src/lib/services/payment.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { CheckoutSchema, createCheckoutOrder } from '@/lib/services/payment'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'payment/checkout',
    security: routeSecurityPresets.paymentCheckout(),
    body: CheckoutSchema,
    serverError: 'Failed to create payment order. Please try again.',
  },
  ({ userId, body }) => createCheckoutOrder(userId, body),
)
