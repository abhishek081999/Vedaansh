// ─────────────────────────────────────────────────────────────
//  src/app/api/user/me/route.ts
//  GET   the signed-in user's profile, personal chart and hasPassword
//  PATCH preferences, name, and (Platinum) brand name / logo
//  Logic and the patch schema: src/lib/services/account.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getAccount, updateAccount, UserPatchSchema } from '@/lib/services/account'

export const GET = defineRoute(
  { tag: 'user/me', security: routeSecurityPresets.userRead() },
  async ({ userId }) => {
    const account = await getAccount(userId)
    if (!account) throw new RouteError(404, 'User not found')
    return account
  },
)

export const PATCH = defineRoute(
  { tag: 'user/me', security: routeSecurityPresets.userWrite(), body: UserPatchSchema },
  async ({ userId, body }) => {
    await updateAccount(userId, body)
  },
)
