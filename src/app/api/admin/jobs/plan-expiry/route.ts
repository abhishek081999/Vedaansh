import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { runPlanExpiryNow } from '@/lib/services/adminJobs'

export const runtime = 'nodejs'

/** Runs the daily plan-expiry reminder job now (same as /api/cron/plan-expiry). */
export const POST = defineAdminRoute(
  {
    tag: 'admin/jobs/plan-expiry',
    security: routeSecurityPresets.adminCleanup(),
    serverError: 'The plan-expiry job failed',
  },
  ({ admin }) => runPlanExpiryNow(admin),
)
