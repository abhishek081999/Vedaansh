// ─────────────────────────────────────────────────────────────
//  GET /api/subscription/pricing — public list prices (INR + USD)
//  Logic: src/lib/services/payment.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getPublicPricing } from '@/lib/services/payment'

export const GET = defineRoute(
  {
    tag: 'subscription/pricing',
    security: routeSecurityPresets.userRead(),
    auth: false,
    serverError: 'Failed to fetch pricing',
  },
  () => getPublicPricing(),
)
