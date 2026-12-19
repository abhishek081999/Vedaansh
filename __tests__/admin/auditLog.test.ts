import { describe, expect, it } from 'vitest'
import { AuditQuerySchema, auditEmail, auditTargetHref, buildAuditFilter, flattenAuditMetadata, istDayStart } from '@/lib/admin/auditLog'

const ID = '64b7f0c2a1b2c3d4e5f60718'

describe('buildAuditFilter', () => {
  it('is empty without filters', () => {
    expect(buildAuditFilter({})).toEqual({})
  })

  it('matches one action exactly, or a whole group with ".*"', () => {
    expect(buildAuditFilter({ action: 'user.suspend' })).toEqual({ action: 'user.suspend' })
    expect(buildAuditFilter({ action: 'payment_request.*' })).toEqual({ action: { $regex: '^payment_request\\.' } })
  })

  it('finds a target by id, or by part of the email it is about (escaped)', () => {
    expect(buildAuditFilter({ target: ID })).toEqual({ $or: [{ targetId: ID }, { 'metadata.userId': ID }] })
    expect(buildAuditFilter({ target: 'a.b+c@x' })).toEqual({
      $or: [
        { targetId: 'a.b+c@x' },
        { 'metadata.email': { $regex: 'a\\.b\\+c@x', $options: 'i' } },
        { 'metadata.updates.email': { $regex: 'a\\.b\\+c@x', $options: 'i' } },
      ],
    })
  })

  it('reads dates as India days, with the whole "to" day included', () => {
    const f = buildAuditFilter({ from: '2026-12-01', to: '2026-12-19', adminId: ID, targetType: 'user' })
    expect(f).toEqual({
      adminId: ID,
      targetType: 'user',
      createdAt: {
        $gte: new Date('2026-11-30T18:30:00.000Z'),
        $lt: new Date('2026-12-19T18:30:00.000Z'),
      },
    })
    expect(istDayStart('2026-12-19').toISOString()).toBe('2026-12-18T18:30:00.000Z')
  })
})

describe('AuditQuerySchema', () => {
  it('refuses a bad admin id or date, and fills page defaults', () => {
    expect(AuditQuerySchema.safeParse({ adminId: 'x' }).success).toBe(false)
    expect(AuditQuerySchema.safeParse({ from: '19/12/2026' }).success).toBe(false)
    expect(AuditQuerySchema.parse({})).toMatchObject({ page: 1, limit: 30 })
  })
})

describe('auditTargetHref', () => {
  it('links users, but not deleted ones', () => {
    expect(auditTargetHref({ action: 'user.suspend', targetType: 'user', targetId: ID })).toBe(`/admin/users/${ID}`)
    expect(auditTargetHref({ action: 'user.delete', targetType: 'user', targetId: ID })).toBeNull()
  })

  it('sends other targets to their list page', () => {
    expect(auditTargetHref({ action: 'payment_request.paid', targetType: 'payment_request', targetId: 'r1' })).toBe('/admin/payment-requests')
    expect(auditTargetHref({ action: 'billing.update', targetType: 'billing', targetId: null })).toBe('/admin/billing')
    expect(auditTargetHref({ action: 'cache.cleanup', targetType: 'system', targetId: 'all' })).toBeNull()
  })
})

describe('metadata display', () => {
  const meta = { email: 'a@x.test', updates: { name: 'Grace', email: 'g@x.test', brandName: null }, usdPrices: { gold: { monthly: 5 } }, couponCount: 1 }

  it('flattens one level and keeps deeper values as JSON', () => {
    expect(flattenAuditMetadata(meta, ['email'])).toEqual([
      ['updates.name', 'Grace'],
      ['updates.email', 'g@x.test'],
      ['usdPrices.gold', '{"monthly":5}'],
      ['couponCount', '1'],
    ])
  })

  it('finds the email an entry is about', () => {
    expect(auditEmail(meta)).toBe('a@x.test')
    expect(auditEmail({ updates: { email: 'g@x.test' } })).toBe('g@x.test')
    expect(auditEmail({ subject: 'Hi' })).toBeNull()
  })
})
