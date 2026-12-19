// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminJobs.ts
//  Admin "Run now" for scheduled jobs. Runs the same code as the
//  cron route, records the run for the dashboard, and logs who ran it.
//  Safe to repeat: each plan-expiry reminder goes out once per period.
// ─────────────────────────────────────────────────────────────

import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { logAdminAction } from '@/lib/services/adminAudit'
import { recordCronRun } from '@/lib/services/cronRuns'
import { runPlanExpiryReminders, type PlanExpiryRunResult } from '@/lib/services/planExpiry'

export async function runPlanExpiryNow(admin: AdminSessionUser): Promise<PlanExpiryRunResult & { message: string }> {
  const result = await recordCronRun('plan-expiry', () => runPlanExpiryReminders())
  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'job.run',
    targetType: 'system',
    targetId: 'plan-expiry',
    metadata: { ...result },
  })
  const message = !result.emailConfigured
    ? 'Email is not set up (RESEND_API_KEY), so no reminders were sent.'
    : result.checked === 0
      ? 'No paid plans are ending soon, so there was nothing to send.'
      : `Checked ${result.checked} plans: ${result.sent} sent, ${result.skipped} already sent or not due${result.failed ? `, ${result.failed} failed` : ''}.`
  return { ...result, message }
}
