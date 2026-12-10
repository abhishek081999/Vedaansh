import { describe, expect, it } from 'vitest'
import { resolveSavedBirthMoment } from '@/lib/validation/timezone'
import { calculateChart } from '@/lib/engine/calculator'

describe('resolveSavedBirthMoment', () => {
  it('converts a known zone', () => {
    expect(resolveSavedBirthMoment('1997-12-31', '18:20', 'Asia/Kolkata')).toEqual({
      birthDate: '1997-12-31', utcDate: '1997-12-31', utcTime: '12:50:00', zoneFallback: false,
    })
  })

  it('reads an unknown zone as UTC and flags it', () => {
    expect(resolveSavedBirthMoment('1997-12-31', '18:20:00', 'Bogus/Zone')).toEqual({
      birthDate: '1997-12-31', utcDate: '1997-12-31', utcTime: '18:20:00', zoneFallback: true,
    })
  })

  it('keeps the calendar day of an ISO timestamp', () => {
    expect(resolveSavedBirthMoment('1997-12-31T00:00:00.000Z', '18:20', 'UTC')?.birthDate).toBe('1997-12-31')
  })

  it.each([
    ['31/12/1997', '18:20'],
    ['', '18:20'],
    ['1997-12-31', 'evening'],
  ])('rejects unreadable %s %s', (date, time) => {
    expect(resolveSavedBirthMoment(date, time, 'Asia/Kolkata')).toBeNull()
  })

  // /chart/[slug] passes 'UTC' to the engine on fallback: the saved zone makes sweph fail.
  it('casts a fallback chart once the engine gets UTC', async () => {
    const m = resolveSavedBirthMoment('1997-12-31', '18:20:00', 'Bogus/Zone')!
    const input = {
      name: 't', birthDate: m.birthDate, birthTime: '18:20:00', utcDate: m.utcDate, utcTime: m.utcTime,
      birthPlace: 't', latitude: 16.5115, longitude: 80.616, gender: 'male' as const,
    }
    await expect(calculateChart({ ...input, timezone: 'Bogus/Zone' }, 'free')).rejects.toThrow(/sweph/)
    const chart = await calculateChart({ ...input, timezone: 'UTC' }, 'free')
    expect(chart.grahas.length).toBeGreaterThan(0)
  }, 60_000)
})
