// __tests__/engine/muhurtaM1Samskaras.test.ts — Muhurta M1 Chapter 4 (transit) and Chapter 5 (samskaras before marriage)
import { describe, it, expect } from 'vitest'
import {
  analyzeMuhurtaM1, isHarishayana, runningMonth, runningYear, transitChecks, transitRows,
  type M1Input, type M1SamskaraInput, type TransitPosition,
} from '@/lib/engine/muhurtaM1'

const H = 3_600_000
const NAK_SPAN = 360 / 27
const D = 86_400_000
const mid = (sign: number) => (sign - 1) * 30 + 15

function input(over: Partial<M1Input> = {}): M1Input {
  const sunrise = Date.UTC(2027, 1, 10, 1, 0)
  return {
    at: sunrise + 4 * H,
    sunrise,
    sunset: sunrise + 11 * H,
    nextSunrise: sunrise + 24 * H,
    vaar: 1,
    sunLon: 300,
    moonLon: 3 * NAK_SPAN + 5,
    tithi: { number: 2, start: sunrise - 4 * H, end: sunrise + 20 * H },
    nakshatra: { index: 3, start: sunrise - 6 * H, end: sunrise + 18 * H },
    yoga: { number: 16, start: sunrise - 2 * H, end: sunrise + 22 * H },
    karana: { start: sunrise - 4 * H, end: sunrise + 8 * H, half: 0 },
    month: { index: 10, adhika: false, kshaya: false },
    sankrantiDay: false,
    lagnaSign: 2,
    planets: [],
    natalNak: null,
    nature: null,
    purposes: [],
    regions: [],
    ...over,
  }
}

const sk = (id: M1SamskaraInput['id'], over: Partial<M1SamskaraInput> = {}): M1SamskaraInput => ({ id, ...over })
const find = (i: M1Input, id: string) => analyzeMuhurtaM1(i).checks.find(c => c.id === id)
const all = (i: M1Input, id: string) => analyzeMuhurtaM1(i).checks.filter(c => c.id === id)

describe('Chapter 4: transit from the natal Moon', () => {
  const at = (id: TransitPosition['id'], sign: number): TransitPosition => ({ id, lon: mid(sign) })

  it('finds a good house and its vedha', () => {
    // Natal Moon in Aries: Sun in Gemini = 3rd; a planet in Sagittarius (9th) obstructs it.
    const rows = transitRows({ planets: [at('Su', 3), at('Ju', 9)], natalMoonSign: 1, shukla: true })
    const sun = rows.find(r => r.id === 'Su')!
    expect(sun).toMatchObject({ house: 3, goodHouse: true, vedhaBy: ['Ju'], favourable: false })
  })

  it('has no vedha between Sun and Saturn, or Moon and Mercury', () => {
    const sun = transitRows({ planets: [at('Su', 3), at('Sa', 9)], natalMoonSign: 1, shukla: false })
    expect(sun.find(r => r.id === 'Su')!.vedhaBy).toEqual([])
    const moon = transitRows({ planets: [at('Mo', 3), at('Me', 9)], natalMoonSign: 1, shukla: false })
    expect(moon.find(r => r.id === 'Mo')!.vedhaBy).toEqual([])
  })

  it('makes the Moon good in 2, 5 and 9 only in Shukla paksha', () => {
    const p = [at('Mo', 5)]
    expect(transitRows({ planets: p, natalMoonSign: 1, shukla: true })[0].goodHouse).toBe(true)
    expect(transitRows({ planets: p, natalMoonSign: 1, shukla: false })[0].goodHouse).toBe(false)
  })

  it('uses the tables for each planet', () => {
    const good = (id: TransitPosition['id'], sign: number) => transitRows({ planets: [at(id, sign)], natalMoonSign: 1, shukla: false })[0].goodHouse
    expect([2, 5, 7, 9, 11].every(h => good('Ju', h))).toBe(true)
    expect(good('Ju', 4)).toBe(false)
    expect([1, 2, 3, 4, 5, 8, 9, 11, 12].every(h => good('Ve', h))).toBe(true)
    expect([2, 4, 6, 8, 10, 11].every(h => good('Me', h))).toBe(true)
    expect([3, 6, 11].every(h => good('Sa', h))).toBe(true)
  })

  it('weakens or strengthens by dignity and Ashtakavarga', () => {
    // Saturn in Aries (debilitated) in the 3rd from Aquarius, with 1 bindu: weak.
    const weak = transitRows({ planets: [at('Sa', 1)], natalMoonSign: 11, shukla: true, bav: { Sa: [1, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4] } })[0]
    expect(weak).toMatchObject({ house: 3, strength: 'weak', favourable: false })
    // Jupiter exalted in Cancer, 6 bindus: strong.
    const strong = transitRows({ planets: [{ id: 'Ju', lon: 90 + 5 }], natalMoonSign: 1, shukla: true, bav: { Ju: [0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0] } })[0]
    expect(strong.strength).toBe('strong')
  })

  it('makes the Moon in the 8th an avoid and grades the planets a purpose needs', () => {
    // Jupiter in Gemini (3rd, not a good house; Mercury's sign is its enemy's).
    const rows = transitRows({ planets: [at('Mo', 8), at('Ju', 3)], natalMoonSign: 1, shukla: false })
    const checks = transitChecks(rows, ['marriage'], 20)
    expect(checks.find(c => c.params?.planet === 'Mo')?.status).toBe('avoid')
    expect(checks.find(c => c.params?.planet === 'Ju')?.status).toBe('avoid') // Jupiter is examined for marriage
    expect(transitChecks(rows, [], 20).find(c => c.params?.planet === 'Ju')?.status).toBe('info')
  })

  it('runs in the analysis only with a natal Moon', () => {
    const planets = [{ id: 'Mo' as const, sign: 3, lon: mid(3) }]
    expect(analyzeMuhurtaM1(input({ planets })).facts.transit).toBeNull()
    expect(analyzeMuhurtaM1(input({ planets, natalMoonSign: 1 })).facts.transit?.[0].house).toBe(3)
  })
})

describe('Chapter 5: samskaras', () => {
  it('counts age in running months and years', () => {
    expect(runningMonth(0)).toBe(1)
    expect(runningMonth(160)).toBe(6)
    expect(runningYear(800)).toBe(3)
  })

  it('times Annaprashana by sex: even months for boys, odd for girls', () => {
    const at6 = Math.round(5.5 * 30.44)
    expect(find(input({ samskara: sk('annaprashana', { sex: 'male', daysSinceBirth: at6 }) }), 'ageMonths')?.status).toBe('good')
    expect(find(input({ samskara: sk('annaprashana', { sex: 'female', daysSinceBirth: at6 }) }), 'ageMonths')?.status).toBe('caution')
  })

  it('applies Annaprashana tithis, weekdays and lagna', () => {
    expect(find(input({ samskara: sk('annaprashana'), tithi: { ...input().tithi, number: 12 } }), 'samskaraTithi')?.status).toBe('avoid')
    expect(find(input({ samskara: sk('annaprashana'), tithi: { ...input().tithi, number: 30 } }), 'samskaraTithi')?.status).toBe('avoid')
    expect(find(input({ samskara: sk('annaprashana'), tithi: { ...input().tithi, number: 15 } }), 'samskaraTithi')?.status).toBe('good')
    expect(find(input({ samskara: sk('annaprashana') }), 'samskaraWeekday')?.status).toBe('good') // Monday
    expect(find(input({ samskara: sk('annaprashana'), lagnaSign: 8 }), 'samskaraLagnaSign')?.status).toBe('avoid') // Scorpio
    const tenth = input({ samskara: sk('annaprashana'), planets: [{ id: 'Sa', sign: 11 }] }) // 10th from Taurus
    expect(find(tenth, 'houseNotEmpty')).toMatchObject({ status: 'avoid', params: { house: 10 } })
  })

  it('counts Garbhadhana nights and keeps it to the night', () => {
    expect(find(input({ samskara: sk('garbhadhana', { night: 8 }) }), 'nightCount')?.status).toBe('good')
    expect(find(input({ samskara: sk('garbhadhana', { night: 6 }) }), 'nightCount')).toMatchObject({ status: 'info', params: { child: 'male' } })
    expect(find(input({ samskara: sk('garbhadhana', { night: 3 }) }), 'nightCount')?.status).toBe('avoid')
    expect(find(input({ samskara: sk('garbhadhana') }), 'daytime')?.status).toBe('avoid')
    const revati = input({ samskara: sk('garbhadhana'), nakshatra: { ...input().nakshatra, index: 26 } })
    expect(find(revati, 'samskaraNakshatra')?.status).toBe('avoid')
  })

  it('finds the lord of the month of pregnancy', () => {
    const i = input({ samskara: sk('punsavana', { daysSinceConception: 70 }), planets: [{ id: 'Ju', sign: 4, lon: 95 }], natalMoonSign: 1 })
    expect(find(i, 'pregnancyMonth')).toMatchObject({ status: 'good', params: { month: 3 } })
    expect(find(i, 'monthLord')).toMatchObject({ status: 'good', params: { planet: 'Ju' } }) // exalted in Cancer
  })

  it('applies Upanayana: Punarvasu for Brahmins, parts of the day, Pisces, Harishayana', () => {
    const pun = input({ samskara: sk('upanayana', { varna: 'brahmin' }), nakshatra: { ...input().nakshatra, index: 6 } })
    expect(find(pun, 'samskaraNakshatra')?.status).toBe('avoid')
    expect(find(input({ samskara: sk('upanayana'), at: input().sunrise + 2 * H }), 'dayPart')).toMatchObject({ status: 'good', params: { part: 1 } })
    const late = input({ samskara: sk('upanayana'), at: input().sunrise + 9 * H })
    expect(find(late, 'dayPart')?.status).toBe('avoid')
    expect(find(input({ samskara: sk('upanayana'), sunLon: 345 }), 'solarMonth')?.params?.best).toBe(1)
    expect(isHarishayana(3, 11)).toBe(true)
    expect(isHarishayana(7, 11)).toBe(false)
    expect(isHarishayana(5, 2)).toBe(true)
    expect(find(input({ samskara: sk('upanayana'), month: { index: 5, adhika: false, kshaya: false } }), 'harishayana')?.status).toBe('avoid')
    expect(find(input({ samskara: sk('upanayana'), tithi: { ...input().tithi, number: 13 } }), 'samskaraTithi')?.status).toBe('avoid') // Galgraha
    expect(find(input({ samskara: sk('upanayana', { varna: 'kshatriya', daysSinceBirth: 365 * 5 + 30 }) }), 'upanayanaAge')?.status).toBe('good')
  })

  it('bars even years for Mundan and Karnavedha', () => {
    expect(find(input({ samskara: sk('chudakarana', { daysSinceBirth: 400 }) }), 'ageYears')?.status).toBe('avoid') // 2nd year
    expect(find(input({ samskara: sk('chudakarana', { daysSinceBirth: 800 }) }), 'ageYears')?.status).toBe('good') // 3rd year
    expect(find(input({ samskara: sk('karnavedha', { daysSinceBirth: 1200 }) }), 'karnavedhaTime')?.status).toBe('avoid') // 4th year
  })

  it('exempts samskaras up to Annaprashana from combustion and Adhika masa, not the later ones', () => {
    const general = { eclipses: [], combust: [{ id: 'Ju' as const, phase: 'combust' as const }], jupiterLon: 30, ingresses: [], malefics: [], wars: [] }
    const month = { index: 10, adhika: true, kshaya: false }
    const early = input({ samskara: sk('annaprashana'), general, month })
    expect(find(early, 'combustion')).toMatchObject({ status: 'info', params: { exempt: 1 } })
    expect(find(early, 'adhikaMasa')?.status).toBe('info')
    const late = input({ samskara: sk('karnavedha'), general, month })
    expect(find(late, 'combustion')?.status).toBe('avoid')
    expect(find(late, 'adhikaMasa')?.status).toBe('avoid')
  })

  it('keeps Vishnu puja exempt from Jupiter in Leo and combustion though it counts as religious work', () => {
    // Jupiter at Leo 1° (Magha) and combust; Sun in Capricorn, so no Aries exception.
    const general = { eclipses: [], combust: [{ id: 'Ju' as const, phase: 'combust' as const }], jupiterLon: 121, ingresses: [], malefics: [], wars: [] }
    const puja = input({ samskara: sk('vishnuPuja'), general, sunLon: 280 })
    expect(find(puja, 'jupiterLeo')).toMatchObject({ status: 'info', params: { exempt: 1 } })
    expect(find(puja, 'combustion')?.status).toBe('info')
    // The Leo navamsha of Leo does not lift the exemption either.
    expect(find(input({ samskara: sk('vishnuPuja'), general: { ...general, jupiterLon: 135 }, sunLon: 280 }), 'jupiterLeo')?.status).toBe('info')
    // A later samskara is still barred.
    expect(find(input({ samskara: sk('karnavedha'), general, sunLon: 280 }), 'jupiterLeo')?.status).toBe('avoid')
  })

  it('treats Upanayana as education for the earlier chapters', () => {
    // Roga baana (Sun at 8°) is avoided for Upanayana.
    expect(find(input({ samskara: sk('upanayana'), sunLon: 270 + 8.5 }), 'baana')?.status).toBe('avoid')
    expect(all(input({ samskara: sk('upanayana'), sunLon: 270 + 8.5, vaar: 2 }), 'samskaraWeekday')[0].status).toBe('avoid')
  })
})
