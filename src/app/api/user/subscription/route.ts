// ─────────────────────────────────────────────────────────────
//  GET /api/user/subscription → { success, plan, planExpiresAt, subscription }
//  Logic: src/lib/services/account.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getSubscription } from '@/lib/services/account'

export const GET = defineRoute(
  { tag: 'user/subscription', security: routeSecurityPresets.userRead() },
  async ({ userId }) => {
    const result = await getSubscription(userId)
    if (!result) throw new RouteError(404, 'User not found')
    return result
  },
)
