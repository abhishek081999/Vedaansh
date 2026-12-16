// ─────────────────────────────────────────────────────────────
//  GET /api/user/plan-status
//  Whether the signed-in user's paid plan ends within 7 days (or
//  ended in the last 3), for the renewal banner. Logic:
//  src/lib/services/planExpiry.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getPlanStatus } from '@/lib/services/planExpiry'

export const GET = defineRoute(
  { tag: 'user/plan-status', security: routeSecurityPresets.userRead() },
  ({ userId }) => getPlanStatus(userId),
)
