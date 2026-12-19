// ─────────────────────────────────────────────────────────────
//  src/lib/db/models/PaymentEvent.ts
//  Log of what happened around payments: checkouts started, failed
//  attempts, webhook errors, refunds. Read by /admin/payments and the
//  admin user page. IDs and amounts only, never contact or card details.
//  Written by recordPaymentEvent() (src/lib/services/paymentEvents.ts);
//  kept for 180 days.
// ─────────────────────────────────────────────────────────────

import { Schema, model, models, type Document, type Types } from 'mongoose'
import { PAYMENT_EVENT_KINDS, type PaymentEventKind, type PaymentEventSeverity } from '@/lib/admin/paymentEvents'

export const PAYMENT_EVENT_TTL_SECONDS = 180 * 24 * 60 * 60

export interface IPaymentEvent extends Document {
  _id: Types.ObjectId
  kind: PaymentEventKind
  severity: PaymentEventSeverity
  userId?: Types.ObjectId | null
  provider: 'razorpay' | 'manual'
  orderId?: string
  paymentId?: string
  plan?: string
  interval?: string
  /** Smallest currency unit (paise, cents). */
  amount?: number
  currency?: string
  /** Short reason in plain words, e.g. Razorpay's error description. */
  message?: string
  createdAt: Date
}

const PaymentEventSchema = new Schema<IPaymentEvent>({
  kind: { type: String, enum: PAYMENT_EVENT_KINDS, required: true },
  severity: { type: String, enum: ['info', 'problem'], required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: undefined },
  provider: { type: String, enum: ['razorpay', 'manual'], default: 'razorpay' },
  orderId: { type: String },
  paymentId: { type: String },
  plan: { type: String },
  interval: { type: String },
  amount: { type: Number },
  currency: { type: String },
  message: { type: String, maxlength: 300 },
}, { timestamps: { createdAt: true, updatedAt: false } })

PaymentEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: PAYMENT_EVENT_TTL_SECONDS })
PaymentEventSchema.index({ severity: 1, createdAt: -1 })
PaymentEventSchema.index({ kind: 1, createdAt: -1 })
PaymentEventSchema.index({ userId: 1, createdAt: -1 })

export const PaymentEvent = models.PaymentEvent
  || model<IPaymentEvent>('PaymentEvent', PaymentEventSchema)
