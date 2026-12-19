import { describe, expect, it } from 'vitest'
import { fillWeeks, pctChange, rate, weekKey, weekKeys, weekStart } from '@/lib/admin/growth'

describe('weekKey (Monday, India time)', () => {
  it('maps a Wednesday to its Monday', () => {
    expect(weekKey(new Date('2026-12-16T10:00:00Z'))).toBe('2026-12-14')
  })

  it('uses India time at the edges: Sunday 19:00 UTC is already Monday in India', () => {
    expect(weekKey(new Date('2026-12-20T19:00:00Z'))).toBe('2026-12-21')
    expect(weekKey(new Date('2026-12-20T18:00:00Z'))).toBe('2026-12-14')
  })

  it('round-trips through weekStart', () => {
    expect(weekStart('2026-12-14').toISOString()).toBe('2026-12-13T18:30:00.000Z')
    expect(weekKey(weekStart('2026-12-14'))).toBe('2026-12-14')
  })
})

describe('weekKeys', () => {
  it('lists consecutive Mondays, oldest first, ending with the current week', () => {
    expect(weekKeys(new Date('2026-12-19T12:00:00Z'), 3)).toEqual(['2026-11-30', '2026-12-07', '2026-12-14'])
  })

  it('crosses a year end', () => {
    expect(weekKeys(new Date('2027-01-06T12:00:00Z'), 2)).toEqual(['2026-12-28', '2027-01-04'])
  })
})

describe('fillWeeks', () => {
  it('puts 0 in weeks the aggregation skipped and ignores keys out of range', () => {
    expect(fillWeeks(['a', 'b', 'c'], [{ _id: 'c', n: 4 }, { _id: 'a', n: 2 }, { _id: 'z', n: 9 }])).toEqual([2, 0, 4])
  })
})

describe('pctChange and rate', () => {
  it('rounds to one decimal and returns null when there is no base', () => {
    expect(pctChange(15, 10)).toBe(50)
    expect(pctChange(2, 3)).toBe(-33.3)
    expect(pctChange(5, 0)).toBeNull()
    expect(rate(1, 3)).toBe(33.3)
    expect(rate(0, 0)).toBeNull()
  })
})
