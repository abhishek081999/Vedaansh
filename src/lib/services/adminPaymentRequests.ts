import connectDB from '@/lib/db/mongodb'
import { PaymentRequest, PAYMENT_REQUEST_STATUSES } from '@/lib/db/models/PaymentRequest'
import { parsePaginationParams, paginationMeta } from '@/lib/admin/pagination'
import { z } from 'zod'
import { logAdminAction } from '@/lib/services/adminAudit'
import { activateManualPayment } from '@/lib/services/activation'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { RouteError } from '@/lib/api/errors'

export async function listPaymentRequests(searchParams: URLSearchParams) {
  const { page, limit, skip } = parsePaginationParams(searchParams, { limit: 30 })
  const status = searchParams.get('status')?.trim() || ''

  const filter: Record<string, unknown> = {}
  if (status === 'open') filter.status = { $in: ['pending', 'invoiced'] }
  else if ((PAYMENT_REQUEST_STATUSES as readonly string[]).includes(status)) filter.status = status

  await connectDB()
  const [requests, total, openCount] = await Promise.all([
    PaymentRequest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PaymentRequest.countDocuments(filter),
    PaymentRequest.countDocuments({ status: { $in: ['pending', 'invoiced'] } }),
  ])

  return {
    requests,
    openCount,
    pagination: paginationMeta(page, limit, total),
  }
}

export const PaymentRequestUpdateSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('invoiced'),
    adminNote: z.string().trim().max(500).default(''),
  }),
  z.object({
    action: z.literal('rejected'),
    adminNote: z.string().trim().max(500).default(''),
  }),
  z.object({
    action: z.literal('paid'),
    /** Major units as the admin types them, e.g. 48 or 4.99. */
    amount: z.coerce.number().positive().max(1_000_000),
    currency: z.enum(['INR', 'USD']),
    transactionId: z.string().trim().min(1, 'Transaction ID is required').max(120),
    plan: z.enum(['gold', 'platinum']).optional(),
    interval: z.enum(['monthly', 'yearly']).optional(),
    adminNote: z.string().trim().max(500).default(''),
  }),
])

type RequestDoc = {
  _id: unknown
  userId: unknown
  plan: 'gold' | 'platinum'
  interval: 'monthly' | 'yearly'
  method: string
  status: string
}

export async function updatePaymentRequest(admin: AdminSessionUser, id: string, body: z.output<typeof PaymentRequestUpdateSchema>) {
  await connectDB()
  const request = await PaymentRequest.findById(id).lean() as RequestDoc | null
  if (!request) {
    throw new RouteError(404, 'Request not found')
  }
  if (request.status === 'paid' || request.status === 'rejected') {
    throw new RouteError(409, `This request is already ${request.status}.`)
  }

  const adminEmail = admin.email ?? 'unknown'

  if (body.action === 'invoiced' || body.action === 'rejected') {
    const set: Record<string, unknown> = { status: body.action, adminNote: body.adminNote }
    if (body.action === 'rejected') {
      set.resolvedBy = adminEmail
      set.resolvedAt = new Date()
    }
    const updated = await PaymentRequest.findByIdAndUpdate(id, { $set: set }, { new: true }).lean()

    await logAdminAction({
      adminId: admin.id,
      adminEmail,
      action: `payment_request.${body.action}`,
      targetType: 'payment_request',
      targetId: id,
      metadata: { adminNote: body.adminNote },
    })
    return { request: updated }
  }

  // ── paid: activate the plan ──────────────────────────────
  const plan = body.plan ?? request.plan
  const interval = body.interval ?? request.interval
  const amountMinor = Math.round(body.amount * 100)

  const activated = await activateManualPayment({
    requestId: id,
    userId: String(request.userId),
    plan,
    interval,
    amountMinor,
    currency: body.currency,
    method: request.method,
    transactionId: body.transactionId,
    adminEmail,
  })
  if (!activated.ok) {
    throw new RouteError(400, activated.error)
  }

  const updated = await PaymentRequest.findByIdAndUpdate(id, {
    $set: {
      status: 'paid',
      plan,
      interval,
      paidAmount: amountMinor,
      paidCurrency: body.currency,
      transactionId: body.transactionId,
      subscriptionId: activated.subscriptionId ?? null,
      adminNote: body.adminNote,
      resolvedBy: adminEmail,
      resolvedAt: new Date(),
    },
  }, { new: true }).lean()

  await logAdminAction({
    adminId: admin.id,
    adminEmail,
    action: 'payment_request.paid',
    targetType: 'payment_request',
    targetId: id,
    metadata: {
      userId: String(request.userId),
      plan,
      interval,
      amountMinor,
      currency: body.currency,
      transactionId: body.transactionId,
      grantedPlan: activated.plan,
      expiresAt: activated.expiresAt,
    },
  })

  return {
    request: updated,
    activation: { plan: activated.plan, expiresAt: activated.expiresAt },
  }
}
