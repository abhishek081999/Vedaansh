import { describe, expect, it } from 'vitest'
import { AdminPaymentRequestCreateSchema, userLookupFilter } from '@/lib/admin/paymentRequestCreate'

describe('userLookupFilter', () => {
  it('treats a valid ObjectId as a user id', () => {
    expect(userLookupFilter('6b193116c7d2c7383a5c3a74')).toEqual({ _id: '6b193116c7d2c7383a5c3a74' })
  })

  it('treats anything else as a lowercased email', () => {
    expect(userLookupFilter('  Someone@Example.com ')).toEqual({ email: 'someone@example.com' })
  })
})

describe('AdminPaymentRequestCreateSchema', () => {
  const base = { user: 'a@b.co', plan: 'platinum', interval: 'yearly', currency: 'USD', method: 'paypal' }

  it('fills defaults', () => {
    expect(AdminPaymentRequestCreateSchema.parse(base)).toEqual({
      ...base,
      reason: 'checkout_failed',
      failureNote: '',
      adminNote: '',
    })
  })

  it('rejects an empty user and unknown plans or methods', () => {
    expect(AdminPaymentRequestCreateSchema.safeParse({ ...base, user: '  ' }).success).toBe(false)
    expect(AdminPaymentRequestCreateSchema.safeParse({ ...base, plan: 'free' }).success).toBe(false)
    expect(AdminPaymentRequestCreateSchema.safeParse({ ...base, method: 'crypto' }).success).toBe(false)
  })
})
