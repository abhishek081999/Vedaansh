// ─────────────────────────────────────────────────────────────
//  src/lib/db/models/EmailEvent.ts
//  One row per email send attempt (one per batch for announcements):
//  the kind, whether Resend accepted it, and for a failure the
//  address and error. Read by /admin/email. Written by
//  recordEmailEvent() (src/lib/services/emailEvents.ts); kept for
//  90 days, and a deleted account's failures go with it.
// ─────────────────────────────────────────────────────────────

import { Schema, model, models, type Document, type Types } from 'mongoose'
import { EMAIL_ERROR_MAX, EMAIL_KINDS, type EmailKind } from '@/lib/admin/emailEvents'

export const EMAIL_EVENT_TTL_SECONDS = 90 * 24 * 60 * 60

export interface IEmailEvent extends Document {
  _id: Types.ObjectId
  kind: EmailKind
  ok: boolean
  /** Emails this row stands for: 1, or the batch size for announcements. */
  count: number
  /** Failures only. */
  to?: string
  error?: string
  createdAt: Date
}

const EmailEventSchema = new Schema<IEmailEvent>({
  kind: { type: String, enum: EMAIL_KINDS, required: true },
  ok: { type: Boolean, required: true },
  count: { type: Number, default: 1, min: 1 },
  to: { type: String, lowercase: true, trim: true },
  error: { type: String, maxlength: EMAIL_ERROR_MAX },
}, { timestamps: { createdAt: true, updatedAt: false } })

EmailEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: EMAIL_EVENT_TTL_SECONDS })
EmailEventSchema.index({ ok: 1, createdAt: -1 })
EmailEventSchema.index({ to: 1 }, { sparse: true })

export const EmailEvent = models.EmailEvent || model<IEmailEvent>('EmailEvent', EmailEventSchema)
