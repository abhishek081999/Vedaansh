// ─────────────────────────────────────────────────────────────
//  src/lib/services/paymentEvents.ts
//  recordPaymentEvent(): one line in the payment event log. Called
//  from checkout, verify, the Razorpay webhook and refunds. It never
//  throws: a payment must not fail because its log line did.
// ─────────────────────────────────────────────────────────────

import { Types } from 'mongoose'
import connectDB from '@/lib/db/mongodb'
import { PaymentEvent } from '@/lib/db/models/PaymentEvent'
import { severityOf, type PaymentEventKind } from '@/lib/admin/paymentEvents'

export type PaymentEventInput = {
  kind: PaymentEventKind
  /** Anything from payment notes is untrusted: kept only when it is a real ObjectId. */
  userId?: unknown
  provider?: 'razorpay' | 'manual'
  orderId?: unknown
  paymentId?: unknown
  plan?: unknown
  interval?: unknown
  amount?: unknown
  currency?: unknown
  message?: unknown
}

const str = (v: unknown, max = 100) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined)

/** The fields that would be stored, cleaned. Exported for tests. */
export function toPaymentEventDoc(input: PaymentEventInput) {
  const userId = typeof input.userId === 'string' || input.userId instanceof Types.ObjectId
    ? String(input.userId)
    : undefined
  const amount = typeof input.amount === 'number' ? input.amount : Number(input.amount)
  return {
    kind: input.kind,
    severity: severityOf(input.kind),
    provider: input.provider ?? 'razorpay',
    userId: userId && Types.ObjectId.isValid(userId) && /^[a-f0-9]{24}$/i.test(userId) ? new Types.ObjectId(userId) : undefined,
    orderId: str(input.orderId),
    paymentId: str(input.paymentId),
    plan: str(input.plan, 20),
    interval: str(input.interval, 20),
    amount: input.amount != null && Number.isFinite(amount) ? amount : undefined,
    currency: str(input.currency, 5),
    message: str(input.message, 300),
  }
}

export async function recordPaymentEvent(input: PaymentEventInput): Promise<void> {
  try {
    await connectDB()
    await PaymentEvent.create(toPaymentEventDoc(input))
  } catch (err) {
    console.error('[payment-events] could not record', input.kind, err instanceof Error ? err.message : 'unknown')
  }
}
