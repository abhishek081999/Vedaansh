// ─────────────────────────────────────────────────────────────
//  src/lib/admin/securityEvents.ts
//  Labels, groups and plain hints for each security event, the
//  admin Security page's ranges, and the shape of its report.
//  Pure: shared by the server, the page and tests.
// ─────────────────────────────────────────────────────────────

import { SECURITY_EVENT_NAMES, type SecurityEventName } from '@/lib/security/eventNames'

export type SecurityGroup = 'signin' | 'abuse' | 'integrations' | 'load' | 'payments'

export const SECURITY_GROUPS: { id: SecurityGroup; label: string }[] = [
  { id: 'signin', label: 'Sign-in' },
  { id: 'abuse', label: 'Blocked requests' },
  { id: 'integrations', label: 'Webhooks and jobs' },
  { id: 'load', label: 'Load' },
  { id: 'payments', label: 'Payments' },
]

export const SECURITY_EVENT_INFO: Record<SecurityEventName, { group: SecurityGroup; label: string; hint: string }> = {
  login_failed: { group: 'signin', label: 'Wrong password', hint: 'Someone typed a wrong password for an account that has one.' },
  login_account_locked: { group: 'signin', label: 'Sign-in locked', hint: 'Too many wrong passwords: 10 from one IP, or 100 in all, within 15 minutes.' },
  auth_signin_rate_limited: { group: 'signin', label: 'Sign-in rate limited', hint: 'Too many sign-in attempts from one IP in 15 minutes.' },
  rate_limit_exceeded: { group: 'abuse', label: 'Rate limited', hint: 'A request was refused for going over a route\'s limit.' },
  csrf_blocked: { group: 'abuse', label: 'Wrong origin', hint: 'A request that changes data came from another site, and was refused.' },
  body_too_large: { group: 'abuse', label: 'Request too large', hint: 'A request body was over the route\'s size limit, and was refused.' },
  webhook_signature_invalid: { group: 'integrations', label: 'Bad webhook signature', hint: 'A call to the Razorpay webhook had a wrong signature.' },
  cron_auth_failed: { group: 'integrations', label: 'Cron sign-in failed', hint: 'A call to a scheduled job had a wrong or missing secret.' },
  payment_verify_failed: { group: 'payments', label: 'Payment check failed', hint: 'A payment came back from the browser with a wrong signature.' },
  chart_calc_shed: { group: 'load', label: 'Chart request shed', hint: 'The chart queue was full, so a signed-out visitor was asked to retry.' },
  webhook_activation_rejected: { group: 'payments', label: 'Paid, plan not given', hint: 'Details on the Payments page.' },
  payment_plan_unchanged: { group: 'payments', label: 'Plan already higher', hint: 'Details on the Payments page.' },
  payment_revoke_unmatched: { group: 'payments', label: 'Refund for unknown payment', hint: 'Details on the Payments page.' },
  payment_revoke_plan_kept: { group: 'payments', label: 'Refunded, plan kept', hint: 'Details on the Payments page.' },
}

export const SECURITY_RANGES = [
  { hours: 24, label: '24 hours' },
  { hours: 168, label: '7 days' },
] as const
export type SecurityRangeHours = (typeof SECURITY_RANGES)[number]['hours']

export { SECURITY_EVENT_NAMES, type SecurityEventName }

const HOUR_MS = 3_600_000

/** The UTC hour starts in the range, oldest first, ending with the current hour. */
export function hourStarts(now: Date, hours: number): Date[] {
  const last = Math.floor(now.getTime() / HOUR_MS) * HOUR_MS
  return Array.from({ length: hours }, (_, i) => new Date(last - (hours - 1 - i) * HOUR_MS))
}

/** The UTC days the range touches, oldest first. */
export function dayStarts(now: Date, hours: number): Date[] {
  const first = Math.floor((now.getTime() - (hours - 1) * HOUR_MS) / 86_400_000)
  const last = Math.floor(now.getTime() / 86_400_000)
  return Array.from({ length: last - first + 1 }, (_, i) => new Date((first + i) * 86_400_000))
}

/** Add up `[member, score, member, score, …]` lists into the `limit` highest totals. */
export function topTotals(lists: Array<Array<string | number>>, limit: number): { key: string; count: number }[] {
  const totals = new Map<string, number>()
  for (const list of lists) {
    for (let i = 0; i + 1 < list.length; i += 2) {
      const key = String(list[i])
      totals.set(key, (totals.get(key) ?? 0) + Number(list[i + 1]))
    }
  }
  return [...totals].map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    .slice(0, limit)
}

/** Shape of GET /api/admin/security (built in src/lib/services/adminSecurity.ts). */
export type SecurityReport = {
  /** False when Redis is not set up: nothing is kept and the page says so. */
  stored: boolean
  /** Set when Redis is set up but refused the read, e.g. its request quota is used up. */
  redisError?: string
  hours: number
  /** One row per hour, oldest first: the hour start and its count per event. */
  series: { at: string; counts: Partial<Record<SecurityEventName, number>> }[]
  totals: Partial<Record<SecurityEventName, number>>
  lastSeen: Partial<Record<SecurityEventName, string>>
  topIps: { ip: string; count: number }[]
  recent: SecurityEventEntry[]
}

/** One event as stored: name, time and the redacted details it was logged with. */
export type SecurityEventEntry = { event: SecurityEventName; at: string } & Record<string, unknown>
