import { describe, expect, it } from 'vitest'
import { daysLeft, expiryStage, reminderKey, renewPath } from '@/lib/subscription/expiryReminders'

const DAY = 24 * 60 * 60 * 1000
const now = new Date('2026-12-16T03:30:00Z')
const at = (ms: number) => new Date(now.getTime() + ms)

describe('expiryStage', () => {
  it('is quiet more than 7 days out', () => {
    expect(expiryStage(at(7 * DAY + 1), now)).toBeNull()
    expect(expiryStage(at(30 * DAY), now)).toBeNull()
  })

  it('gives the 7-day reminder between 7 days and 1 day out', () => {
    expect(expiryStage(at(7 * DAY), now)).toBe('7d')
    expect(expiryStage(at(3 * DAY), now)).toBe('7d')
    expect(expiryStage(at(DAY + 1), now)).toBe('7d')
  })

  it('gives the 1-day reminder in the last 24 hours', () => {
    expect(expiryStage(at(DAY), now)).toBe('1d')
    expect(expiryStage(at(60_000), now)).toBe('1d')
  })

  it('gives the ended reminder for 3 days after expiry, then stops', () => {
    expect(expiryStage(at(0), now)).toBe('0d')
    expect(expiryStage(at(-2 * DAY), now)).toBe('0d')
    expect(expiryStage(at(-3 * DAY), now)).toBeNull()
    expect(expiryStage(at(-30 * DAY), now)).toBeNull()
  })

  it('ignores an invalid date', () => {
    expect(expiryStage(new Date('nope'), now)).toBeNull()
  })
})

describe('daysLeft', () => {
  it('rounds up and never goes below zero', () => {
    expect(daysLeft(at(2.1 * DAY), now)).toBe(3)
    expect(daysLeft(at(7 * DAY), now)).toBe(7)
    expect(daysLeft(at(-DAY), now)).toBe(0)
  })
})

describe('reminder keys and links', () => {
  it('changes key when the expiry moves (a renewal resets reminders)', () => {
    const a = reminderKey('7d', at(5 * DAY))
    const b = reminderKey('7d', at(35 * DAY))
    expect(a).not.toBe(b)
    expect(a.startsWith('7d:')).toBe(true)
  })

  it('links to checkout for the same plan and billing period', () => {
    expect(renewPath('gold', 'monthly')).toBe('/pricing?plan=gold&interval=monthly&renew=1')
    expect(renewPath('platinum', 'yearly')).toBe('/pricing?plan=platinum&interval=yearly&renew=1')
  })
})
