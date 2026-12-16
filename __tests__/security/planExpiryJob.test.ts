import { beforeEach, describe, expect, it, vi } from 'vitest'

// In-memory stand-ins for the queries planExpiry.ts uses. No database or network.
const db = vi.hoisted(() => ({
  users: [] as any[],
  subs: [] as any[],
  sent: [] as Array<{ email: string; stage: string; renewPath: string; lang: string }>,
  failSends: false,
  emailConfigured: true,
}))

const DAY = 24 * 60 * 60 * 1000
const now = new Date('2026-12-16T03:30:00Z')
const at = (ms: number) => new Date(now.getTime() + ms)

vi.mock('@/lib/db/mongodb', () => ({ default: async () => {} }))
vi.mock('@/lib/email', () => ({
  isEmailConfigured: () => db.emailConfigured,
  sendPlanExpiryEmail: async (email: string, data: any, lang: string) => {
    if (db.failSends) return { success: false }
    db.sent.push({ email, stage: data.stage, renewPath: data.renewPath, lang })
    return { success: true }
  },
}))

const chain = (value: () => any) => {
  const q: any = { select: () => q, sort: () => q, limit: () => q, lean: async () => value() }
  return q
}

vi.mock('@/lib/db/models/User', () => ({
  User: {
    find: (f: any) => chain(() => db.users
      .filter((u) => f.plan.$in.includes(u.plan) && u.planExpiresAt > f.planExpiresAt.$gt && u.planExpiresAt <= f.planExpiresAt.$lte)
      .map((u) => ({ ...u, expiryRemindersSent: [...(u.expiryRemindersSent ?? [])] }))),
    findById: (id: string) => chain(() => {
      const u = db.users.find((x) => x._id === id)
      return u ? { ...u } : null
    }),
    updateOne: async (f: any, u: any) => {
      const user = db.users.find((x) => x._id === f._id)
      if (!user) return { modifiedCount: 0 }
      if (u.$push) {
        const key = u.$push.expiryRemindersSent.$each[0]
        if (user.planExpiresAt.getTime() !== f.planExpiresAt.getTime()) return { modifiedCount: 0 }
        if ((user.expiryRemindersSent ?? []).includes(key)) return { modifiedCount: 0 }
        user.expiryRemindersSent = [...(user.expiryRemindersSent ?? []), key]
        return { modifiedCount: 1 }
      }
      if (u.$pull) {
        user.expiryRemindersSent = (user.expiryRemindersSent ?? []).filter((k: string) => k !== u.$pull.expiryRemindersSent)
        return { modifiedCount: 1 }
      }
      return { modifiedCount: 0 }
    },
  },
}))
vi.mock('@/lib/db/models/Subscription', () => ({
  Subscription: {
    find: (f: any) => chain(() => db.subs
      .filter((s) => f.userId.$in.includes(s.userId))
      .sort((a, b) => b.currentPeriodEnd - a.currentPeriodEnd)),
  },
}))

import { getPlanStatus, runPlanExpiryReminders } from '@/lib/services/planExpiry'

function user(id: string, plan: string, expiresIn: number, extra: Record<string, unknown> = {}) {
  return { _id: id, email: `${id}@example.com`, plan, planExpiresAt: at(expiresIn), ...extra }
}

beforeEach(() => {
  db.users.length = 0
  db.subs.length = 0
  db.sent.length = 0
  db.failSends = false
  db.emailConfigured = true
})

describe('runPlanExpiryReminders', () => {
  it('sends the due stage to each paid user in the window, once', async () => {
    db.users.push(
      user('u7', 'gold', 5 * DAY),
      user('u1', 'platinum', 6 * 60 * 60 * 1000, { preferences: { language: 'hi' } }),
      user('u0', 'gold', -DAY),
      user('far', 'gold', 20 * DAY),
      user('old', 'gold', -10 * DAY),
    )
    db.subs.push({ userId: 'u7', interval: 'yearly', cancelAtPeriodEnd: false, currentPeriodEnd: at(5 * DAY) })

    const first = await runPlanExpiryReminders(now, { sendGapMs: 0 })
    expect(first).toMatchObject({ checked: 3, sent: 3, failed: 0 })
    expect(db.sent.map((s) => [s.email, s.stage])).toEqual(expect.arrayContaining([
      ['u7@example.com', '7d'], ['u1@example.com', '1d'], ['u0@example.com', '0d'],
    ]))
    expect(db.sent.find((s) => s.email === 'u7@example.com')?.renewPath).toBe('/pricing?plan=gold&interval=yearly&renew=1')
    expect(db.sent.find((s) => s.email === 'u1@example.com')).toMatchObject({ lang: 'hi', renewPath: '/pricing?plan=platinum&interval=monthly&renew=1' })

    const second = await runPlanExpiryReminders(now, { sendGapMs: 0 })
    expect(second).toMatchObject({ sent: 0, skipped: 3 })
    expect(db.sent).toHaveLength(3)
  })

  it('sends the next stage later in the same period', async () => {
    db.users.push(user('u', 'gold', 5 * DAY))
    await runPlanExpiryReminders(now, { sendGapMs: 0 })
    await runPlanExpiryReminders(new Date(now.getTime() + 4.5 * DAY), { sendGapMs: 0 })
    expect(db.sent.map((s) => s.stage)).toEqual(['7d', '1d'])
  })

  it('starts over after a renewal moves the expiry', async () => {
    db.users.push(user('u', 'gold', 5 * DAY))
    await runPlanExpiryReminders(now, { sendGapMs: 0 })
    db.users[0].planExpiresAt = at(35 * DAY)
    await runPlanExpiryReminders(new Date(now.getTime() + 30 * DAY), { sendGapMs: 0 })
    expect(db.sent.map((s) => s.stage)).toEqual(['7d', '7d'])
  })

  it('skips users who turned renewal off', async () => {
    db.users.push(user('u', 'gold', 3 * DAY))
    db.subs.push({ userId: 'u', interval: 'monthly', cancelAtPeriodEnd: true, currentPeriodEnd: at(3 * DAY) })
    const result = await runPlanExpiryReminders(now, { sendGapMs: 0 })
    expect(result).toMatchObject({ sent: 0, skipped: 1 })
  })

  it('releases the claim when the send fails, so the next run retries', async () => {
    db.users.push(user('u', 'gold', 3 * DAY))
    db.failSends = true
    expect(await runPlanExpiryReminders(now, { sendGapMs: 0 })).toMatchObject({ sent: 0, failed: 1 })
    expect(db.users[0].expiryRemindersSent).toEqual([])
    db.failSends = false
    expect(await runPlanExpiryReminders(now, { sendGapMs: 0 })).toMatchObject({ sent: 1 })
  })

  it('does nothing when email is not configured', async () => {
    db.users.push(user('u', 'gold', 3 * DAY))
    db.emailConfigured = false
    expect(await runPlanExpiryReminders(now, { sendGapMs: 0 })).toMatchObject({ checked: 0, sent: 0, emailConfigured: false })
  })
})

describe('getPlanStatus', () => {
  it('reports the stage and renew link inside the window', async () => {
    db.users.push(user('u', 'gold', 2 * DAY))
    db.subs.push({ userId: 'u', interval: 'yearly', cancelAtPeriodEnd: false, currentPeriodEnd: at(2 * DAY) })
    expect(await getPlanStatus('u', now)).toMatchObject({
      stage: '7d', plan: 'gold', daysLeft: 2, renewalOff: false,
      renewPath: '/pricing?plan=gold&interval=yearly&renew=1',
    })
  })

  it('is empty outside the window, for free users and for admin grants without expiry', async () => {
    db.users.push(user('far', 'gold', 20 * DAY), user('free', 'free', 2 * DAY), { _id: 'grant', plan: 'platinum', planExpiresAt: null })
    expect(await getPlanStatus('far', now)).toEqual({ stage: null })
    expect(await getPlanStatus('free', now)).toEqual({ stage: null })
    expect(await getPlanStatus('grant', now)).toEqual({ stage: null })
    expect(await getPlanStatus('missing', now)).toEqual({ stage: null })
  })
})
