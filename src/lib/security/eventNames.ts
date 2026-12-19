// ─────────────────────────────────────────────────────────────
//  src/lib/security/eventNames.ts
//  Every security event logSecurityEvent() can raise. Pure, so the
//  admin Security page and tests can list them too.
// ─────────────────────────────────────────────────────────────

export const SECURITY_EVENT_NAMES = [
  'login_failed',
  'login_account_locked',
  'auth_signin_rate_limited',
  'rate_limit_exceeded',
  'csrf_blocked',
  'body_too_large',
  'webhook_signature_invalid',
  'cron_auth_failed',
  'payment_verify_failed',
  'chart_calc_shed',
  'webhook_activation_rejected',
  'payment_plan_unchanged',
  'payment_revoke_unmatched',
  'payment_revoke_plan_kept',
] as const

export type SecurityEventName = (typeof SECURITY_EVENT_NAMES)[number]

// Redis keys (src/lib/security/eventStore.ts). Hours and days are UTC.

/** `sec:h:2026121914`: counts per event for one UTC hour. */
export function securityHourKey(date: Date): string {
  return `sec:h:${date.toISOString().slice(0, 13).replace(/[-T]/g, '')}`
}

/** `sec:ip:20261219`: IPs by how many events they raised on one UTC day. */
export function securityIpKey(date: Date): string {
  return `sec:ip:${date.toISOString().slice(0, 10).replace(/-/g, '')}`
}

export const securityRecentKey = (event: SecurityEventName) => `sec:recent:${event}`
