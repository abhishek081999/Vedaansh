import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  ready: 1,
  created: [] as unknown[],
  find: [] as unknown[],
  audit: [] as unknown[],
  kinds: [] as unknown[],
  counts: [] as number[],
  userUpdates: [] as { filter: any; update: any }[],
}))

vi.mock('mongoose', async (orig) => {
  const real = await orig<typeof import('mongoose')>()
  return { ...real, default: { ...real.default, connection: { get readyState() { return db.ready } } } }
})
vi.mock('@/lib/db/mongodb', () => ({ default: vi.fn(async () => undefined) }))
const chain = (rows: () => unknown[]) => ({ sort: () => ({ limit: () => ({ lean: async () => rows() }), select: () => ({ lean: async () => rows()[0] ?? null }) }) })
vi.mock('@/lib/db/models/EmailEvent', () => ({
  EmailEvent: {
    create: vi.fn(async (doc: unknown) => { db.created.push(doc) }),
    aggregate: vi.fn(async () => db.kinds),
    findOne: () => chain(() => (db.find.length ? [{ createdAt: new Date('2026-12-01T00:00:00Z') }] : [])),
    find: () => chain(() => db.find),
  },
}))
vi.mock('@/lib/db/models/AdminAuditLog', () => ({ AdminAuditLog: { find: () => chain(() => db.audit) } }))
vi.mock('@/lib/db/models/User', () => ({
  User: {
    countDocuments: vi.fn(async () => db.counts.shift() ?? 0),
    updateOne: vi.fn(async (filter: any, update: any) => { db.userUpdates.push({ filter, update }) }),
  },
}))
vi.mock('@/lib/email', () => ({ isEmailConfigured: () => true }))

import { emailErrorText } from '@/lib/admin/emailEvents'
import { recordEmailEvent, toEmailEventDoc, trackEmail } from '@/lib/services/emailEvents'
import { EmailQuerySchema, getEmailReport } from '@/lib/services/adminEmail'
import { unsubscribeFromAnnouncements } from '@/lib/services/emailPreferences'
import { createUnsubscribeToken } from '@/lib/security/unsubscribeToken'

beforeEach(() => {
  db.ready = 1
  db.created = []; db.find = []; db.audit = []; db.kinds = []; db.counts = []; db.userUpdates = []
})

describe('email event log', () => {
  it('keeps the address and error only for failures', () => {
    expect(toEmailEventDoc({ kind: 'welcome', ok: true, to: 'a@x.test' })).toEqual({ kind: 'welcome', ok: true, count: 1 })
    expect(toEmailEventDoc({ kind: 'chart', ok: false, to: ['a@x.test', 'b@x.test'], error: { name: 'validation_error', message: 'Bad to' } }))
      .toEqual({ kind: 'chart', ok: false, count: 1, to: 'a@x.test, b@x.test', error: 'validation_error: Bad to' })
    expect(emailErrorText(undefined)).toBe('Unknown error')
    expect(emailErrorText('x'.repeat(400))).toHaveLength(300)
  })

  it('passes the send result through and logs it', async () => {
    const result = await trackEmail('verification', 'a@x.test', Promise.resolve({ success: false, error: new Error('quota') }))
    expect(result.success).toBe(false)
    expect(db.created).toEqual([{ kind: 'verification', ok: false, count: 1, to: 'a@x.test', error: 'quota' }])
  })

  it('skips logging when the database is not connected, and never throws', () => {
    db.ready = 0
    expect(() => recordEmailEvent({ kind: 'broadcast', ok: true, count: 50 })).not.toThrow()
    expect(db.created).toEqual([])
  })
})

describe('getEmailReport', () => {
  it('lists every kind, failures, announcements and unsubscribes', async () => {
    db.kinds = [{ _id: 'verification', sent: 40, failed: 2 }, { _id: 'broadcast', sent: 100, failed: 50 }]
    db.find = [{ _id: 'e1', kind: 'verification', ok: false, to: 'a@x.test', count: 1, error: 'quota', createdAt: new Date('2026-12-18T10:00:00Z') }]
    db.audit = [
      { _id: 'b1', action: 'broadcast.create', adminEmail: 'admin@x.test', targetId: 'paid', createdAt: new Date('2026-12-10T00:00:00Z'),
        metadata: { subject: 'Hello', audience: 'paid', recipientCount: 150, emailsSent: 100, emailsFailed: 50, emailConfigured: true, error: 'rate limit' } },
      { _id: 'b2', action: 'broadcast.test', adminEmail: 'admin@x.test', targetId: 'self', createdAt: new Date('2026-12-09T00:00:00Z'),
        metadata: { subject: '[Test] Hello', audience: 'self', recipientCount: 1, emailsSent: 0, emailsFailed: 0, emailConfigured: false } },
    ]
    db.counts = [12, 2400, 3, 9] // unsubscribed, reachable, in range, undated

    const r = await getEmailReport(EmailQuerySchema.parse({}))
    expect(r.days).toBe(30)
    expect(r.byKind).toHaveLength(8)
    expect(r.byKind.find((k) => k.kind === 'welcome')).toEqual({ kind: 'welcome', sent: 0, failed: 0 })
    expect(r.totals).toEqual({ sent: 140, failed: 52 })
    expect(r.failures[0]).toMatchObject({ kind: 'verification', to: 'a@x.test', error: 'quota' })
    expect(r.broadcasts[0]).toMatchObject({ test: false, audience: 'paid', sent: 100, failed: 50, error: 'rate limit' })
    expect(r.broadcasts[1]).toMatchObject({ test: true, error: 'Email was not set up, so nothing was sent' })
    expect(r.unsubscribes).toEqual({ total: 12, reachable: 2400, inRange: 3, undated: 9 })
    expect(r.loggingSince).toBe('2026-12-01T00:00:00.000Z')
  })

  it('takes only the offered ranges', () => {
    expect(EmailQuerySchema.safeParse({ days: '14' }).success).toBe(false)
  })
})

describe('unsubscribe', () => {
  it('dates the unsubscribe once', async () => {
    vi.stubEnv('AUTH_SECRET', 'test-secret-for-unsubscribe-links')
    const u = '64b7f0c2a1b2c3d4e5f60718'
    await unsubscribeFromAnnouncements({ u, t: createUnsubscribeToken(u) })
    const { filter, update } = db.userUpdates[0]
    expect(filter).toEqual({ _id: u, announcementsOptOut: { $ne: true } })
    expect(update.$set.announcementsOptOut).toBe(true)
    expect(update.$set.announcementsOptOutAt).toBeInstanceOf(Date)
  })
})
