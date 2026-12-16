// ─────────────────────────────────────────────────────────────
//  src/lib/subscription/expiryReminders.ts
//  When a paid plan is about to end (or just ended), which reminder
//  is due. Pure: shared by the daily email job, /api/user/plan-status
//  and the in-app banner.
//
//  Plans are bought one period at a time (Razorpay orders, not
//  mandates), so nothing renews by itself: these reminders are how a
//  paying user hears that their plan is running out.
// ─────────────────────────────────────────────────────────────

import type { BillingInterval, PaidPlan } from '@/lib/subscription/paymentRules'

export type { BillingInterval, PaidPlan }

const DAY_MS = 24 * 60 * 60 * 1000

/** '7d': ends within a week · '1d': ends within a day · '0d': ended in the last 3 days. */
export type ExpiryStage = '7d' | '1d' | '0d'

export const EXPIRY_REMINDER_WINDOW = {
  /** Earliest reminder, before the plan ends. */
  beforeMs: 7 * DAY_MS,
  /** Latest reminder, after the plan has ended. */
  afterMs: 3 * DAY_MS,
} as const

/**
 * The reminder due now, or null outside the window. Only the latest stage is
 * returned, so a job that missed a day skips straight to the current one
 * instead of sending "ends in a week" the day before the plan ends.
 */
export function expiryStage(expiresAt: Date, now: Date): ExpiryStage | null {
  const left = expiresAt.getTime() - now.getTime()
  if (!Number.isFinite(left)) return null
  if (left > EXPIRY_REMINDER_WINDOW.beforeMs) return null
  if (left > DAY_MS) return '7d'
  if (left > 0) return '1d'
  if (left > -EXPIRY_REMINDER_WINDOW.afterMs) return '0d'
  return null
}

/** Whole days left, rounded up (2.1 days → 3); 0 once the plan has ended. */
export function daysLeft(expiresAt: Date, now: Date): number {
  return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / DAY_MS))
}

/**
 * Identifies one reminder for one paid period. A renewal moves the expiry,
 * which gives new keys, so the next period's reminders go out again.
 */
export function reminderKey(stage: ExpiryStage, expiresAt: Date): string {
  return `${stage}:${expiresAt.toISOString()}`
}

/** Pricing page link that opens checkout for the same plan and billing period. */
export function renewPath(plan: PaidPlan, interval: BillingInterval): string {
  return `/pricing?plan=${plan}&interval=${interval}&renew=1`
}

export function isPaidPlan(plan: unknown): plan is PaidPlan {
  return plan === 'gold' || plan === 'platinum'
}

export function isBillingInterval(value: unknown): value is BillingInterval {
  return value === 'monthly' || value === 'yearly'
}
