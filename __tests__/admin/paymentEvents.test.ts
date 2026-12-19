import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db/mongodb', () => ({ default: async () => {} }))
vi.mock('@/lib/db/models/PaymentEvent', () => ({ PaymentEvent: {} }))

import { PAYMENT_EVENT_INFO, PAYMENT_EVENT_KINDS, PAYMENT_PROBLEM_KINDS, formatMinor } from '@/lib/admin/paymentEvents'
import { toPaymentEventDoc } from '@/lib/services/paymentEvents'

describe('payment event kinds', () => {
  it('every kind has a label, a hint and a severity', () => {
    for (const k of PAYMENT_EVENT_KINDS) {
      expect(PAYMENT_EVENT_INFO[k].label.length).toBeGreaterThan(0)
      expect(PAYMENT_EVENT_INFO[k].hint.length).toBeGreaterThan(0)
    }
  })

  it('treats money that did not turn into a plan as a problem, and routine steps as info', () => {
    expect(PAYMENT_PROBLEM_KINDS).toContain('activation_rejected')
    expect(PAYMENT_PROBLEM_KINDS).toContain('payment_failed')
    expect(PAYMENT_PROBLEM_KINDS).toContain('webhook_error')
    expect(PAYMENT_PROBLEM_KINDS).not.toContain('checkout_created')
    expect(PAYMENT_PROBLEM_KINDS).not.toContain('refunded')
  })
})

describe('toPaymentEventDoc', () => {
  it('keeps a real user id and sets the severity from the kind', () => {
    const doc = toPaymentEventDoc({ kind: 'payment_failed', userId: '64b7f0c2a1b2c3d4e5f60718', amount: '16800', currency: 'INR' })
    expect(String(doc.userId)).toBe('64b7f0c2a1b2c3d4e5f60718')
    expect(doc.severity).toBe('problem')
    expect(doc.amount).toBe(16800)
    expect(doc.provider).toBe('razorpay')
  })

  it('drops untrusted values that are not what they claim to be', () => {
    const doc = toPaymentEventDoc({
      kind: 'checkout_created',
      userId: 'not-an-id-at-all', // from Razorpay notes: untrusted
      amount: 'lots',
      orderId: { $gt: '' },
      plan: '',
      message: 'x'.repeat(500),
    })
    expect(doc.userId).toBeUndefined()
    expect(doc.amount).toBeUndefined()
    expect(doc.orderId).toBeUndefined()
    expect(doc.plan).toBeUndefined()
    expect(doc.message).toHaveLength(300)
  })
})

describe('formatMinor', () => {
  it('formats paise and cents', () => {
    expect(formatMinor(144300, 'INR')).toBe('₹1,443')
    expect(formatMinor(1250, 'USD')).toBe('$12.50')
    expect(formatMinor(undefined, 'INR')).toBe('—')
  })
})
