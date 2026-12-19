// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminPayments.ts
//  The admin payments page (GET /api/admin/payments): how many
//  checkouts turned into payments, what went wrong (from the
//  PaymentEvent log), checkouts left unpaid, and refunds.
//  Refunds come from Subscription, so they cover the time before
//  the log existed too.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import connectDB from '@/lib/db/mongodb'
import { PaymentEvent } from '@/lib/db/models/PaymentEvent'
import { Subscription } from '@/lib/db/models/Subscription'
import { User } from '@/lib/db/models/User'
import { paginationMeta } from '@/lib/admin/pagination'
import { rate } from '@/lib/admin/growth'
import {
  ABANDONED_AFTER_MS,
  PAYMENT_PROBLEM_KINDS,
  PAYMENT_RANGES,
  type PaymentEventKind,
  type AbandonedCheckout,
  type PaymentEventRow,
  type PaymentsReport,
  type RefundRow,
} from '@/lib/admin/paymentEvents'

const PAGE_SIZE = 25
const LIST_LIMIT = 50

export const PaymentsQuerySchema = z.object({
  days: z.coerce.number().int().refine((n) => (PAYMENT_RANGES as readonly number[]).includes(n), {
    message: `days must be one of ${PAYMENT_RANGES.join(', ')}`,
  }).default(30),
  kind: z.enum(PAYMENT_PROBLEM_KINDS as [PaymentEventKind, ...PaymentEventKind[]]).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
})

type UserRef = { _id: unknown; name?: string; email?: string } | null

const userRef = (u: UserRef) => (u ? { _id: String(u._id), name: u.name, email: u.email } : null)

export async function getPayments(query: z.output<typeof PaymentsQuerySchema>): Promise<PaymentsReport> {
  const now = Date.now()
  const since = new Date(now - query.days * 86_400_000)
  const abandonedBefore = new Date(now - ABANDONED_AFTER_MS)
  const problemFilter: Record<string, unknown> = { severity: 'problem', createdAt: { $gte: since } }
  if (query.kind) problemFilter.kind = query.kind

  await connectDB()

  const [
    checkoutsStarted,
    checkoutsPaidRows,
    paymentRows,
    problemCounts,
    problemTotal,
    problems,
    abandoned,
    refunds,
    firstEvent,
  ] = await Promise.all([
    PaymentEvent.countDocuments({ kind: 'checkout_created', createdAt: { $gte: since } }),
    // A checkout is paid when a subscription carries its order id (activatePayment stores it as providerCustomerId).
    PaymentEvent.aggregate<{ n: number }>([
      { $match: { kind: 'checkout_created', createdAt: { $gte: since }, orderId: { $type: 'string' } } },
      { $lookup: {
        from: Subscription.collection.name,
        localField: 'orderId',
        foreignField: 'providerCustomerId',
        as: 'sub',
        pipeline: [{ $match: { status: { $ne: 'pending' } } }, { $limit: 1 }, { $project: { _id: 1 } }],
      } },
      { $match: { 'sub.0': { $exists: true } } },
      { $count: 'n' },
    ]),
    Subscription.aggregate<{ _id: string; n: number; amount: number }>([
      { $match: { status: { $ne: 'pending' }, createdAt: { $gte: since } } },
      { $group: { _id: { $ifNull: ['$currency', 'INR'] }, n: { $sum: 1 }, amount: { $sum: '$amount' } } },
    ]),
    PaymentEvent.aggregate<{ _id: PaymentEventKind; n: number }>([
      { $match: { severity: 'problem', createdAt: { $gte: since } } },
      { $group: { _id: '$kind', n: { $sum: 1 } } },
    ]),
    PaymentEvent.countDocuments(problemFilter),
    PaymentEvent.find(problemFilter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate('userId', 'name email')
      .lean(),
    // Started a checkout and paid nothing since: grouped per user, newest first.
    PaymentEvent.aggregate<AbandonedCheckout & { user: UserRef[] }>([
      { $match: { kind: 'checkout_created', createdAt: { $gte: since, $lte: abandonedBefore }, userId: { $type: 'objectId' } } },
      { $lookup: {
        from: Subscription.collection.name,
        let: { uid: '$userId', at: '$createdAt' },
        pipeline: [
          { $match: { $expr: { $and: [
            { $eq: ['$userId', '$$uid'] },
            { $gte: ['$createdAt', '$$at'] },
            { $ne: ['$status', 'pending'] },
          ] } } },
          { $limit: 1 },
          { $project: { _id: 1 } },
        ],
        as: 'paidAfter',
      } },
      { $match: { 'paidAfter.0': { $exists: false } } },
      { $sort: { createdAt: -1 } },
      { $group: {
        _id: '$userId',
        checkouts: { $sum: 1 },
        lastAt: { $first: '$createdAt' },
        plan: { $first: '$plan' },
        interval: { $first: '$interval' },
        amount: { $first: '$amount' },
        currency: { $first: '$currency' },
      } },
      { $sort: { lastAt: -1 } },
      { $limit: LIST_LIMIT },
      { $lookup: {
        from: User.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'user',
        pipeline: [{ $project: { name: 1, email: 1 } }],
      } },
    ]),
    Subscription.find({ status: 'refunded', cancelledAt: { $gte: since } })
      .sort({ cancelledAt: -1 })
      .limit(LIST_LIMIT)
      .select('userId plan interval amount currency createdAt cancelledAt events.type')
      .populate('userId', 'name email')
      .lean(),
    PaymentEvent.findOne().sort({ createdAt: 1 }).select('createdAt').lean(),
  ])

  const checkoutsPaid = checkoutsPaidRows[0]?.n ?? 0
  const byKind = Object.fromEntries(problemCounts.map((r) => [r._id, r.n])) as Partial<Record<PaymentEventKind, number>>

  return {
    days: query.days,
    /** When the log starts: counts from it cover only the time after this. */
    loggingSince: (firstEvent as { createdAt?: Date } | null)?.createdAt?.toISOString() ?? null,
    summary: {
      checkoutsStarted,
      checkoutsPaid,
      checkoutRate: rate(checkoutsPaid, checkoutsStarted),
      payments: paymentRows.map((r) => ({ currency: r._id, count: r.n, amount: r.amount })),
      failed: byKind.payment_failed ?? 0,
      refunds: refunds.length,
      problems: problemCounts.reduce((a, r) => a + r.n, 0),
      problemsByKind: byKind,
    },
    problems: {
      rows: problems.map((e): PaymentEventRow => ({
        _id: String(e._id),
        kind: e.kind,
        severity: e.severity,
        user: userRef(e.userId as unknown as UserRef),
        orderId: e.orderId,
        paymentId: e.paymentId,
        plan: e.plan,
        interval: e.interval,
        amount: e.amount,
        currency: e.currency,
        message: e.message,
        createdAt: new Date(e.createdAt).toISOString(),
      })),
      pagination: paginationMeta(query.page, PAGE_SIZE, problemTotal),
    },
    abandoned: abandoned.map((a): AbandonedCheckout => ({
      user: userRef(a.user[0] ?? null),
      checkouts: a.checkouts,
      lastAt: new Date(a.lastAt).toISOString(),
      plan: a.plan,
      interval: a.interval,
      amount: a.amount,
      currency: a.currency,
    })),
    refunds: refunds.map((s): RefundRow => {
      const types = (s.events ?? []).map((e: { type: string }) => e.type)
      return {
        _id: String(s._id),
        user: userRef(s.userId as unknown as UserRef),
        kind: types.includes('payment.dispute_lost') ? 'dispute_lost' : 'refund',
        plan: s.plan,
        interval: s.interval,
        amount: s.amount,
        currency: s.currency ?? 'INR',
        paidAt: new Date(s.createdAt).toISOString(),
        refundedAt: s.cancelledAt ? new Date(s.cancelledAt).toISOString() : null,
      }
    }),
  }
}

/** The payment log for one user, newest first (admin user page). */
export async function getUserPaymentEvents(userId: string, limit = 30): Promise<PaymentEventRow[]> {
  await connectDB()
  const rows = await PaymentEvent.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean()
  return rows.map((e) => ({
    _id: String(e._id),
    kind: e.kind,
    severity: e.severity,
    user: null,
    orderId: e.orderId,
    paymentId: e.paymentId,
    plan: e.plan,
    interval: e.interval,
    amount: e.amount,
    currency: e.currency,
    message: e.message,
    createdAt: new Date(e.createdAt).toISOString(),
  }))
}
