// ─────────────────────────────────────────────────────────────
//  src/lib/services/planExpiry.ts
//  Plan-expiry reminders: the daily email job
//  (POST /api/cron/plan-expiry) and the signed-in user's renewal
//  status for the in-app banner (GET /api/user/plan-status).
//  Stage rules: src/lib/subscription/expiryReminders.ts
// ─────────────────────────────────────────────────────────────

import connectDB from '@/lib/db/mongodb'
import { Subscription } from '@/lib/db/models/Subscription'
import { User } from '@/lib/db/models/User'
import { isEmailConfigured, sendPlanExpiryEmail } from '@/lib/email'
import { engineLangFromUser } from '@/lib/requestLang'
import { redactForLog } from '@/lib/security/safeLog'
import {
  EXPIRY_REMINDER_WINDOW,
  daysLeft,
  expiryStage,
  isBillingInterval,
  isPaidPlan,
  reminderKey,
  renewPath,
  type BillingInterval,
  type ExpiryStage,
  type PaidPlan,
} from '@/lib/subscription/expiryReminders'

/** Users handled per run. Far above today's daily volume; the next run picks up any rest. */
const BATCH_LIMIT = 500
/** Resend allows a few requests a second; stay under it. */
const SEND_GAP_MS = 600
/** Keep the last few keys only: two periods' worth of stages. */
const KEEP_KEYS = 6

type ReminderUser = {
  _id: unknown
  email?: string
  plan?: string
  planExpiresAt?: Date | null
  expiryRemindersSent?: string[]
  preferences?: { language?: string }
}

type LatestSubscription = { interval: BillingInterval; cancelAtPeriodEnd: boolean }

/** Each user's most recent paid period: its billing interval and whether they turned renewal off. */
async function latestSubscriptions(userIds: unknown[]): Promise<Map<string, LatestSubscription>> {
  const subs = await Subscription.find({
    userId: { $in: userIds },
    status: { $in: ['active', 'trialing', 'expired', 'cancelled'] },
  })
    .sort({ currentPeriodEnd: -1 })
    .select('userId interval cancelAtPeriodEnd')
    .lean<Array<{ userId: unknown; interval?: string; cancelAtPeriodEnd?: boolean }>>()

  const out = new Map<string, LatestSubscription>()
  for (const s of subs) {
    const id = String(s.userId)
    if (out.has(id)) continue
    out.set(id, {
      interval: isBillingInterval(s.interval) ? s.interval : 'monthly',
      cancelAtPeriodEnd: Boolean(s.cancelAtPeriodEnd),
    })
  }
  return out
}

export type PlanExpiryRunResult = {
  checked: number
  sent: number
  /** Already sent, renewal turned off, or another run claimed it first. */
  skipped: number
  failed: number
  emailConfigured: boolean
}

/**
 * Sends each due reminder once per paid period. A reminder is claimed in
 * MongoDB before it is sent (so two overlapping runs cannot both send it) and
 * released again if the send fails, so the next run retries it.
 */
export async function runPlanExpiryReminders(
  now: Date = new Date(),
  opts: { sendGapMs?: number } = {},
): Promise<PlanExpiryRunResult> {
  const result: PlanExpiryRunResult = { checked: 0, sent: 0, skipped: 0, failed: 0, emailConfigured: isEmailConfigured() }
  if (!result.emailConfigured) return result

  await connectDB()
  const users = await User.find({
    plan: { $in: ['gold', 'platinum'] },
    planExpiresAt: {
      $gt: new Date(now.getTime() - EXPIRY_REMINDER_WINDOW.afterMs),
      $lte: new Date(now.getTime() + EXPIRY_REMINDER_WINDOW.beforeMs),
    },
  })
    .select('email plan planExpiresAt expiryRemindersSent preferences.language')
    .sort({ planExpiresAt: 1 })
    .limit(BATCH_LIMIT)
    .lean<ReminderUser[]>()

  result.checked = users.length
  if (!users.length) return result

  const subs = await latestSubscriptions(users.map((u) => u._id))
  const gap = opts.sendGapMs ?? SEND_GAP_MS
  let sentAny = false

  for (const user of users) {
    const expiresAt = user.planExpiresAt
    const stage = expiresAt ? expiryStage(expiresAt, now) : null
    if (!expiresAt || !stage || !user.email || !isPaidPlan(user.plan)) {
      result.skipped++
      continue
    }
    const key = reminderKey(stage, expiresAt)
    const sub = subs.get(String(user._id))
    if (user.expiryRemindersSent?.includes(key) || sub?.cancelAtPeriodEnd) {
      result.skipped++
      continue
    }

    // Claim: matches only while the expiry is unchanged and this key is unsent.
    const claim = await User.updateOne(
      { _id: user._id, planExpiresAt: expiresAt, expiryRemindersSent: { $ne: key } },
      { $push: { expiryRemindersSent: { $each: [key], $slice: -KEEP_KEYS } } },
    )
    if (claim.modifiedCount !== 1) {
      result.skipped++
      continue
    }

    if (sentAny && gap > 0) await new Promise((r) => setTimeout(r, gap))
    sentAny = true

    const sendResult = await sendPlanExpiryEmail(
      user.email,
      {
        plan: user.plan,
        stage,
        expiresAt,
        daysLeft: daysLeft(expiresAt, now),
        renewPath: renewPath(user.plan, sub?.interval ?? 'monthly'),
      },
      engineLangFromUser(user.preferences?.language),
    )

    if (sendResult.success) {
      result.sent++
    } else {
      result.failed++
      await User.updateOne({ _id: user._id }, { $pull: { expiryRemindersSent: key } })
      console.error('[plan-expiry] send failed', redactForLog({ userId: String(user._id), stage }))
    }
  }

  return result
}

export type PlanStatus =
  | { stage: null }
  | {
      stage: ExpiryStage
      plan: PaidPlan
      expiresAt: string
      daysLeft: number
      renewPath: string
      /** The user turned renewal off on /account. */
      renewalOff: boolean
    }

/** Renewal status for the signed-in user's banner: a stage only inside the reminder window. */
export async function getPlanStatus(userId: string, now: Date = new Date()): Promise<PlanStatus> {
  await connectDB()
  const user = await User.findById(userId)
    .select('plan planExpiresAt')
    .lean<{ _id: unknown; plan?: string; planExpiresAt?: Date | null }>()
  const expiresAt = user?.planExpiresAt
  if (!user || !expiresAt || !isPaidPlan(user.plan)) return { stage: null }
  const stage = expiryStage(expiresAt, now)
  if (!stage) return { stage: null }

  const sub = (await latestSubscriptions([user._id])).get(String(user._id))
  return {
    stage,
    plan: user.plan,
    expiresAt: expiresAt.toISOString(),
    daysLeft: daysLeft(expiresAt, now),
    renewPath: renewPath(user.plan, sub?.interval ?? 'monthly'),
    renewalOff: Boolean(sub?.cancelAtPeriodEnd),
  }
}
