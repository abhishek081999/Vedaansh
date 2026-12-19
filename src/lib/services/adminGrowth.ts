// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminGrowth.ts
//  Week-by-week growth for the admin growth page (GET /api/admin/growth):
//  signups, first payments, paid plans that lapsed, and how many of each
//  week's signups have paid since. Every total is compared with the same
//  number of weeks before.
//
//  "First payment": a user's earliest subscription that got past pending
//  (Razorpay or a manual invoice). Plans an admin set by hand are not payments.
//  "Lapsed": a Gold or Platinum plan whose expiry passed without a renewal.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import type { PipelineStage } from 'mongoose'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { Subscription } from '@/lib/db/models/Subscription'
import {
  GROWTH_RANGES,
  GROWTH_TIMEZONE,
  fillWeeks,
  pctChange,
  rate,
  sum,
  weekKeys,
  weekStart,
  type GrowthReport,
  type GrowthTotal,
  type WeekCount,
} from '@/lib/admin/growth'

export const GrowthQuerySchema = z.object({
  weeks: z.coerce.number().int().refine((n) => (GROWTH_RANGES as readonly number[]).includes(n), {
    message: `weeks must be one of ${GROWTH_RANGES.join(', ')}`,
  }).default(12),
})

const PAID_PLANS = ['gold', 'platinum']
/** Statuses that mean money changed hands at some point. */
const PAID_STATUSES = { $nin: ['pending'] }

/** `$group` stage key: the Monday (India time) of the week `field` falls in, as YYYY-MM-DD. */
function weekOf(field: string) {
  return {
    $dateToString: {
      format: '%Y-%m-%d',
      timezone: GROWTH_TIMEZONE,
      date: { $dateTrunc: { date: field, unit: 'week', startOfWeek: 'monday', timezone: GROWTH_TIMEZONE } },
    },
  }
}

/**
 * When the user signed up. Users made by the NextAuth adapter (Google sign-in)
 * have no `createdAt`: their ObjectId holds the insert time instead.
 */
const SIGNED_UP_AT = { $ifNull: ['$createdAt', { $toDate: '$_id' }] }

const countByWeek = (field: string): PipelineStage[] => [
  { $group: { _id: weekOf(field), n: { $sum: 1 } } },
]

export async function getGrowth(query: z.output<typeof GrowthQuerySchema>): Promise<GrowthReport> {
  const now = new Date()
  const keys = weekKeys(now, query.weeks * 2)
  const prevKeys = keys.slice(0, query.weeks)
  const curKeys = keys.slice(query.weeks)
  const from = weekStart(prevKeys[0])
  const curFrom = weekStart(curKeys[0])

  await connectDB()

  const [signupRows, firstPaymentRows, lapsedRows, signupsPaidRows, paidNow] = await Promise.all([
    User.aggregate<WeekCount>([
      { $project: { signedUpAt: SIGNED_UP_AT } },
      { $match: { signedUpAt: { $gte: from } } },
      ...countByWeek('$signedUpAt'),
    ]),
    Subscription.aggregate<WeekCount>([
      { $match: { status: PAID_STATUSES } },
      { $group: { _id: '$userId', firstAt: { $min: '$createdAt' } } },
      { $match: { firstAt: { $gte: from } } },
      ...countByWeek('$firstAt'),
    ]),
    User.aggregate<WeekCount>([
      { $match: { plan: { $in: PAID_PLANS }, planExpiresAt: { $gte: from, $lt: now } } },
      ...countByWeek('$planExpiresAt'),
    ]),
    // No `distinct`: the connection uses the strict Stable API, which leaves it out.
    Subscription.aggregate<WeekCount>([
      { $match: { status: PAID_STATUSES } },
      { $group: { _id: '$userId' } },
      { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user', pipeline: [{ $project: { signedUpAt: SIGNED_UP_AT } }] } },
      { $unwind: '$user' },
      { $match: { 'user.signedUpAt': { $gte: from } } },
      ...countByWeek('$user.signedUpAt'),
    ]),
    User.countDocuments({
      plan: { $in: PAID_PLANS },
      $or: [{ planExpiresAt: null }, { planExpiresAt: { $gt: now } }],
    }),
  ])

  const signups = fillWeeks(keys, signupRows)
  const firstPayments = fillWeeks(keys, firstPaymentRows)
  const lapsed = fillWeeks(keys, lapsedRows)
  const signupsPaid = fillWeeks(keys, signupsPaidRows)

  const half = (xs: number[]) => ({ prev: sum(xs.slice(0, query.weeks)), value: sum(xs.slice(query.weeks)) })
  const total = (xs: number[]): GrowthTotal => {
    const { value, prev } = half(xs)
    return { value, prev, change: pctChange(value, prev) }
  }
  const s = half(signups)
  const sp = half(signupsPaid)
  const currentKey = curKeys[curKeys.length - 1]

  return {
    weeks: query.weeks,
    timezone: GROWTH_TIMEZONE,
    from: curFrom.toISOString(),
    series: curKeys.map((week, i) => {
      const j = i + query.weeks
      return {
        week,
        signups: signups[j],
        firstPayments: firstPayments[j],
        lapsed: lapsed[j],
        signupsPaid: signupsPaid[j],
        partial: week === currentKey,
      }
    }),
    totals: {
      signups: total(signups),
      firstPayments: total(firstPayments),
      lapsed: total(lapsed),
      conversion: { value: rate(sp.value, s.value), prev: rate(sp.prev, s.prev) },
    },
    paidNow,
  }
}
