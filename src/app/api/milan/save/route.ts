// ─────────────────────────────────────────────────────────────
//  POST /api/milan/save
//  Saves a Kundali Milan pair for the signed-in user, within the plan's
//  library cap (Free 20, Gold 200, Platinum unlimited).
//  Logic: src/lib/services/milan.ts
// ─────────────────────────────────────────────────────────────
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { saveMilan, SaveMilanSchema } from '@/lib/services/milan'

export const runtime = 'nodejs'

export const POST = defineRoute(
  { tag: 'milan/save', security: routeSecurityPresets.chartWrite(), body: SaveMilanSchema },
  async ({ userId, body }) => ({ milanId: await saveMilan(userId, body) }),
)
