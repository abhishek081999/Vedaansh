// ─────────────────────────────────────────────────────────────
//  GET /api/milan/list
//  Saved Kundali Milan matches for the signed-in user.
//  Logic: src/lib/services/milan.ts
// ─────────────────────────────────────────────────────────────
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { listMilans, MilanListQuerySchema } from '@/lib/services/milan'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  { tag: 'milan/list', security: routeSecurityPresets.chartRead(), query: MilanListQuerySchema },
  ({ userId, query }) => listMilans(userId, query),
)
