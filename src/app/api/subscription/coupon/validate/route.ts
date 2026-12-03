// ─────────────────────────────────────────────────────────────
//  POST /api/subscription/coupon/validate
//  Checks a coupon for Gold and Platinum (signed-in context optional).
//  Logic: src/lib/services/payment.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { ValidateCouponSchema, validateCoupon } from '@/lib/services/payment'

export const POST = defineRoute(
  {
    tag: 'subscription/coupon/validate',
    security: routeSecurityPresets.couponValidate(),
    auth: false,
    body: ValidateCouponSchema,
    serverError: 'Failed to validate coupon',
  },
  ({ userId, body }) => validateCoupon(userId, body),
)
