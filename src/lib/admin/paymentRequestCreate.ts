// ─────────────────────────────────────────────────────────────
//  src/lib/admin/paymentRequestCreate.ts
//  Admin-created payment request: the team was paid outside checkout
//  (e.g. a PayPal payment Razorpay marked failed) and records it for
//  the user without asking them to fill in the request form.
//  Pure: no DB, so tests can import it.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { isValidObjectId } from '@/lib/security/sanitize'

const METHODS = ['paypal', 'wise', 'upi', 'bank', 'other'] as const
const REASONS = ['checkout_failed', 'international', 'other'] as const

export const AdminPaymentRequestCreateSchema = z.object({
  /** The user's email address or user id. */
  user: z.string().trim().min(1, 'Enter the user\'s email or id').max(254),
  plan: z.enum(['gold', 'platinum']),
  interval: z.enum(['monthly', 'yearly']),
  currency: z.enum(['INR', 'USD']),
  method: z.enum(METHODS),
  reason: z.enum(REASONS).default('checkout_failed'),
  /** e.g. the failed Razorpay payment id or gateway error. */
  failureNote: z.string().trim().max(500).default(''),
  adminNote: z.string().trim().max(500).default(''),
})

export type AdminPaymentRequestCreateInput = z.output<typeof AdminPaymentRequestCreateSchema>

/** Mongo filter for the user an admin typed: an id, or else an email (stored lowercase). */
export function userLookupFilter(user: string): { _id: string } | { email: string } {
  const value = user.trim()
  if (!value.includes('@') && isValidObjectId(value)) return { _id: value }
  return { email: value.toLowerCase() }
}
