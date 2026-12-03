// ─────────────────────────────────────────────────────────────
//  POST /api/user/subscription/cancel → { success, subscription }
//  Stops renewal at the end of the paid period.
//  Logic: src/lib/services/account.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { cancelRenewal } from '@/lib/services/account'

export const POST = defineRoute(
  { tag: 'user/subscription/cancel', security: routeSecurityPresets.subscriptionCancel() },
  async ({ userId }) => {
    const subscription = await cancelRenewal(userId)
    if (!subscription) throw new RouteError(404, 'No active paid subscription to cancel')
    return { subscription }
  },
)
