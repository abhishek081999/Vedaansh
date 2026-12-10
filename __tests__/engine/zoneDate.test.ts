import { describe, expect, it } from 'vitest'
import { isoDateInZone, isValidTimeZone } from '@/lib/engine/zoneDate'

describe('isoDateInZone', () => {
  const lateUtc = new Date('2026-12-10T20:00:00Z') // 01:30 on 11 Dec in India

  it('gives the local calendar day in the viewer zone', () => {
    expect(isoDateInZone(lateUtc, 'Asia/Kolkata')).toBe('2026-12-11')
    expect(isoDateInZone(lateUtc, 'America/New_York')).toBe('2026-12-10')
  })

  it('falls back to UTC when the zone is missing or unknown', () => {
    expect(isoDateInZone(lateUtc)).toBe('2026-12-10')
    expect(isoDateInZone(lateUtc, 'Not/AZone')).toBe('2026-12-10')
    expect(isValidTimeZone('Not/AZone')).toBe(false)
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true)
  })
})
