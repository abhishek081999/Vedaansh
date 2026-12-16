// ─────────────────────────────────────────────────────────────
//  POST /api/cron/plan-expiry
//  Daily job (.github/workflows/plan-expiry.yml): emails paid users
//  whose plan ends within 7 days, within 1 day, or ended in the last
//  3 days. Each reminder goes out once per paid period.
//  Auth: Authorization: Bearer <CRON_SECRET>.
//  Logic: src/lib/services/planExpiry.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { checkCronAuth } from '@/lib/security/cronAuth'
import { logSecurityEvent } from '@/lib/security/events'
import { routeSecurityPresets } from '@/lib/security/presets'
import { runPlanExpiryReminders } from '@/lib/services/planExpiry'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const POST = defineRoute(
  {
    tag: 'cron/plan-expiry',
    security: routeSecurityPresets.cron(),
    auth: false,
    skipSession: true,
  },
  async ({ req }) => {
    const access = checkCronAuth(req.headers.get('authorization'))
    if (access === 'not_configured') throw new RouteError(503, 'CRON_SECRET is not configured')
    if (access === 'unauthorized') {
      logSecurityEvent('cron_auth_failed', { path: '/api/cron/plan-expiry' })
      throw new RouteError(401, 'Unauthorized')
    }
    return runPlanExpiryReminders()
  },
)
