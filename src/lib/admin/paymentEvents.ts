// ─────────────────────────────────────────────────────────────
//  src/lib/admin/paymentEvents.ts
//  What the payment event log records (PaymentEvent model), which
//  kinds are problems an admin should look at, and their labels.
//  Pure: shared by the server, the admin pages and tests.
// ─────────────────────────────────────────────────────────────

export const PAYMENT_EVENT_KINDS = [
  'checkout_created',
  'checkout_failed',
  'verify_failed',
  'payment_failed',
  'activation_rejected',
  'webhook_error',
  'webhook_signature_invalid',
  'refunded',
  'refund_partial',
  'dispute_lost',
  'revoke_unmatched',
  'revoke_plan_kept',
  'plan_unchanged',
] as const

export type PaymentEventKind = (typeof PAYMENT_EVENT_KINDS)[number]
export type PaymentEventSeverity = 'info' | 'problem'

export const PAYMENT_EVENT_INFO: Record<PaymentEventKind, { severity: PaymentEventSeverity; label: string; hint: string }> = {
  checkout_created: { severity: 'info', label: 'Checkout started', hint: 'A Razorpay order was made for the user.' },
  checkout_failed: { severity: 'problem', label: 'Checkout failed', hint: 'Razorpay would not create the order, so the user never saw the payment form.' },
  verify_failed: { severity: 'problem', label: 'Verification failed', hint: 'The browser said the payment went through, but the check after it failed.' },
  payment_failed: { severity: 'problem', label: 'Payment failed', hint: 'Razorpay reported a failed attempt (card declined, UPI timeout, and so on).' },
  activation_rejected: { severity: 'problem', label: 'Paid, plan not given', hint: 'Money was captured, but the payment details did not match a plan. Check it in Razorpay and grant or refund by hand.' },
  webhook_error: { severity: 'problem', label: 'Webhook error', hint: 'Our webhook handler crashed. Razorpay retries, so check that a later delivery worked.' },
  webhook_signature_invalid: { severity: 'problem', label: 'Bad webhook signature', hint: 'A webhook call had a wrong signature: a wrong secret, or someone else calling the URL.' },
  refunded: { severity: 'info', label: 'Refunded', hint: 'Fully refunded; the plan was taken back where this payment had set it.' },
  refund_partial: { severity: 'info', label: 'Partial refund', hint: 'Part of the payment was refunded. The plan was left as it is.' },
  dispute_lost: { severity: 'problem', label: 'Dispute lost', hint: 'The bank sided with the customer; the plan was taken back where this payment had set it.' },
  revoke_unmatched: { severity: 'problem', label: 'Refund for unknown payment', hint: 'Razorpay refunded a payment we have no record of.' },
  revoke_plan_kept: { severity: 'problem', label: 'Refunded, plan kept', hint: 'The user\'s plan has changed since this payment, so it was not taken back. Check it by hand.' },
  plan_unchanged: { severity: 'info', label: 'Plan already higher', hint: 'Paid for a plan below the one they already had, so their plan did not change.' },
}

export const PAYMENT_PROBLEM_KINDS = PAYMENT_EVENT_KINDS.filter((k) => PAYMENT_EVENT_INFO[k].severity === 'problem')

export const severityOf = (kind: PaymentEventKind): PaymentEventSeverity => PAYMENT_EVENT_INFO[kind].severity

export const PAYMENT_RANGES = [7, 30, 90] as const
export type PaymentRange = (typeof PAYMENT_RANGES)[number]

/** A checkout counts as abandoned once it is this old with no payment after it. */
export const ABANDONED_AFTER_MS = 60 * 60 * 1000

/** One line of the log as the admin pages get it. */
export type PaymentEventRow = {
  _id: string
  kind: PaymentEventKind
  severity: PaymentEventSeverity
  user: { _id: string; name?: string; email?: string } | null
  orderId?: string
  paymentId?: string
  plan?: string
  interval?: string
  /** Smallest currency unit (paise, cents). */
  amount?: number
  currency?: string
  message?: string
  createdAt: string
}

/** Amount in the smallest unit → "₹1,443" / "$12.00". */
export function formatMinor(amount: number | undefined | null, currency: string | undefined | null): string {
  if (amount == null) return '—'
  const major = amount / 100
  if ((currency ?? 'INR') === 'INR') return `₹${major.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
  return `${currency === 'USD' ? '$' : `${currency} `}${major.toFixed(2)}`
}

// Shape of GET /api/admin/payments (built in src/lib/services/adminPayments.ts).

export type AbandonedCheckout = {
  user: { _id: string; name?: string; email?: string } | null
  checkouts: number
  lastAt: string
  plan?: string
  interval?: string
  amount?: number
  currency?: string
}

export type RefundRow = {
  _id: string
  user: { _id: string; name?: string; email?: string } | null
  kind: 'refund' | 'dispute_lost'
  plan: string
  interval: string
  amount: number
  currency: string
  paidAt: string
  refundedAt: string | null
}

export type PaymentsReport = {
  days: number
  /** When the log starts: counts from it cover only the time after this. */
  loggingSince: string | null
  summary: {
    checkoutsStarted: number
    checkoutsPaid: number
    checkoutRate: number | null
    payments: { currency: string; count: number; amount: number }[]
    failed: number
    refunds: number
    problems: number
    problemsByKind: Partial<Record<PaymentEventKind, number>>
  }
  problems: {
    rows: PaymentEventRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
  abandoned: AbandonedCheckout[]
  refunds: RefundRow[]
}
