// __tests__/engine/muhurtaM1Yogas.test.ts — Muhurta M1 Chapter 3: general auspicious and inauspicious yogas
import { describe, it, expect } from 'vitest'
import {
  analyzeMuhurtaM1, anandadiYoga, baanaAt, count28, punyaKala, regionsAt, star28,
  type M1GeneralInput, type M1Input,
} from '@/lib/engine/muhurtaM1'

const H = 3_600_000
const NAK_SPAN = 360 / 27
const at = (nak: number, frac = 0.5) => nak * NAK_SPAN + frac * NAK_SPAN

/** A neutral moment; each test sets the limbs it is about. */
function input(over: Partial<M1Input> = {}): M1Input {
  const sunrise = Date.UTC(2027, 1, 10, 1, 0)
  return {
    at: sunrise + 6 * H,
    sunrise,
    sunset: sunrise + 11 * H,
    nextSunrise: sunrise + 24 * H,
    vaar: 4,
    sunLon: 300,
    moonLon: at(7),
    tithi: { number: 11, start: sunrise - 4 * H, end: sunrise + 20 * H },
    nakshatra: { index: 7, start: sunrise - 6 * H, end: sunrise + 18 * H },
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

// The Sun defaults to the Moon's own star (count 1): no Ravi, Aadal or Vidal unless a test asks.
const day = (vaar: number, tithi: number, nak: number, over: Partial<M1Input> = {}) =>
  input({ vaar, tithi: { ...input().tithi, number: tithi }, nakshatra: { ...input().nakshatra, index: nak }, moonLon: at(nak), sunLon: at(nak), ...over })

const checks = (i: M1Input) => analyzeMuhurtaM1(i).checks.filter(c => c.group === 'yogas' || c.group === 'general')
const has = (i: M1Input, id: string) => checks(i).find(c => c.id === id)

describe('A. tithi + weekday (Table 3.1)', () => {
  it('forms Siddha yoga for each group on its weekday', () => {
    expect(has(day(5, 6, 3), 'siddhaYoga')?.status).toBe('good') // Nanda + Friday
    expect(has(day(3, 7, 3), 'siddhaYoga')).toBeDefined() // Bhadra + Wednesday
    expect(has(day(2, 8, 3), 'siddhaYoga')).toBeDefined() // Jaya + Tuesday
    expect(has(day(6, 9, 3), 'siddhaYoga')).toBeDefined() // Rikta + Saturday
    expect(has(day(4, 30, 3), 'siddhaYoga')).toBeDefined() // Purna (Amavasya) + Thursday
  })

  it('forms Mrityu, Kakracha, Samvartaka, Dagdha, Visha and Hutashana', () => {
    expect(has(day(0, 6, 3), 'mrityuYoga')?.status).toBe('avoid') // Nanda + Sunday
    expect(has(day(6, 6, 5), 'kakracha')?.status).toBe('avoid') // Saturday (7) + 6 = 13 (Ardra: no benefic yoga)
    expect(has(day(1, 11, 3), 'kakracha')).toBeDefined() // Monday (2) + 11
    expect(has(day(3, 1, 3), 'samvartaka')).toBeDefined()
    expect(has(day(0, 7, 3), 'samvartaka')).toBeDefined()
    expect(has(day(2, 5, 3), 'dagdhaTithi')).toBeDefined()
    expect(has(day(6, 7, 3), 'vishaYoga')).toBeDefined()
    expect(has(day(5, 10, 3), 'hutashana')).toBeDefined()
  })

  it('lets Siddha prevail when it meets a malefic yoga (Wednesday + Dwitiya)', () => {
    const i = day(3, 2, 3)
    expect(has(i, 'siddhaYoga')?.status).toBe('good')
    expect(has(i, 'vishaYoga')).toMatchObject({ status: 'info', params: { cancelledBy: 'siddhaYoga' } })
  })

  it('reports the book\'s overlaps (Sunday + 12th is Kakracha and Dagdha and Hutashana)', () => {
    const i = day(0, 12, 3)
    expect(['kakracha', 'dagdhaTithi', 'hutashana'].every(id => has(i, id)?.status === 'avoid')).toBe(true)
  })
})

describe('benefic yoga prevails (Muhurta Chintamani 1.42)', () => {
  it('lets Sarvartha Siddhi cancel the malefic combination yogas', () => {
    const i = day(1, 6, 3) // Monday + Rohini (Sarvartha Siddhi) + Shashthi (Visha, Hutashana)
    expect(has(i, 'sarvarthaSiddhi')?.status).toBe('good')
    expect(has(i, 'vishaYoga')).toMatchObject({ status: 'info', params: { cancelledBy: 'sarvarthaSiddhi' } })
    expect(has(i, 'hutashana')).toMatchObject({ status: 'info', params: { cancelledBy: 'sarvarthaSiddhi' } })
  })

  it('lets Ravi yoga cancel a malefic Anandadi yoga', () => {
    // Wednesday + Chitra = Kaladanda; Sun in Purva Phalguni puts Chitra 4th from it → Ravi
    const sun = at(13 - 3)
    const i = day(3, 1, 13, { sunLon: sun })
    expect(has(i, 'raviYoga')?.status).toBe('good')
    expect(has(i, 'anandadi')).toMatchObject({ status: 'info', params: { yoga: 'kaladanda', cancelledBy: 'raviYoga' } })
  })

  it('keeps Madhusarpisha and Baana, which are not combination yogas', () => {
    const i = day(0, 5, 12) // Sunday + Hasta + Panchami
    expect(has(i, 'madhusarpisha')?.status).toBe('avoid')
  })
})

describe('B. weekday + nakshatra (Table 3.2)', () => {
  it('forms Amrita Siddhi and marks Guru-Pushya', () => {
    expect(has(day(4, 1, 7), 'amritaSiddhi')).toMatchObject({ status: 'good', params: { guruPushya: 1 } })
    expect(has(day(0, 1, 12), 'amritaSiddhi')?.status).toBe('good') // Sunday + Hasta
  })

  it('bars Amrita Siddhi pairs for their excepted purposes', () => {
    expect(has(day(2, 1, 0, { purposes: ['house'] }), 'amritaSiddhiExcept')?.status).toBe('avoid')
    expect(has(day(6, 1, 3, { purposes: ['journey'] }), 'amritaSiddhiExcept')?.status).toBe('avoid')
    expect(has(day(4, 1, 7, { purposes: ['marriage'] }), 'amritaSiddhiExcept')?.status).toBe('avoid')
    expect(has(day(4, 1, 7, { purposes: ['marriage'] }), 'sarvarthaSiddhi')).toBeUndefined()
  })

  it('turns Amrita Siddhi into Madhusarpisha on its tithi', () => {
    const i = day(0, 5, 12) // Sunday + Hasta + Panchami
    expect(has(i, 'madhusarpisha')?.status).toBe('avoid')
    expect(has(i, 'amritaSiddhi')).toBeUndefined()
    expect(has(i, 'sarvarthaSiddhi')).toBeUndefined()
  })

  it('forms Sarvartha Siddhi, Dagdha and Yamaghanta', () => {
    expect(has(day(6, 1, 14), 'sarvarthaSiddhi')?.status).toBe('good') // Saturday + Swati
    expect(has(day(0, 1, 1), 'dagdhaNakshatra')?.status).toBe('avoid') // Sunday + Bharani
    expect(has(day(6, 1, 12), 'yamaghanta')?.status).toBe('avoid') // Saturday + Hasta
  })
})

describe('C. month combinations (Tables 3.3–3.5)', () => {
  it('counts Masa-Shoonya tithis only in Madhya-desha', () => {
    const chaitra = { month: { index: 0, adhika: false, kshaya: false } }
    expect(has(day(1, 8, 5, chaitra), 'masaShoonyaTithi')?.status).toBe('info')
    expect(has(day(1, 8, 5, { ...chaitra, regions: ['madhyaDesha'] }), 'masaShoonyaTithi')?.status).toBe('avoid')
    // Kartika: Shukla 14, Krishna 5 (= tithi 20)
    const kartika = { month: { index: 7, adhika: false, kshaya: false }, regions: ['madhyaDesha' as const] }
    expect(has(day(1, 14, 3, kartika), 'masaShoonyaTithi')).toBeDefined()
    expect(has(day(1, 20, 3, kartika), 'masaShoonyaTithi')).toBeDefined()
    expect(has(day(1, 29, 3, kartika), 'masaShoonyaTithi')).toBeUndefined()
  })

  it('finds Masa-Shoonya nakshatras and rashis', () => {
    const chaitra = { month: { index: 0, adhika: false, kshaya: false } }
    expect(has(day(0, 1, 3, chaitra), 'masaShoonyaNakshatra')?.status).toBe('avoid') // Rohini (Sunday: no benefic yoga)
    // Chaitra: Moon in Aquarius (Shatabhisha)
    expect(has(day(1, 1, 23, chaitra), 'masaShoonyaRashi')?.status).toBe('avoid')
  })

  it('finds Tithi-Shoonya nakshatras everywhere and lagnas only in Madhya-desha', () => {
    expect(has(day(1, 3, 25), 'tithiShoonyaNakshatra')?.status).toBe('avoid') // Tritiya + U.Bhadrapada
    expect(has(day(1, 1, 3, { lagnaSign: 7 }), 'tithiShoonyaLagna')?.status).toBe('info')
    expect(has(day(0, 1, 3, { lagnaSign: 7, regions: ['madhyaDesha'] }), 'tithiShoonyaLagna')?.status).toBe('avoid')
  })
})

describe('D. the 28 Anandadi yogas (Table 3.6)', () => {
  it('counts from each weekday\'s starting star, with Abhijit', () => {
    expect(anandadiYoga(3, star28(12, false))).toBe('ananda') // Wednesday + Hasta
    expect(anandadiYoga(3, star28(13, false))).toBe('kaladanda') // + Chitra
    expect(anandadiYoga(3, star28(14, false))).toBe('dhumra') // + Swati
    expect(anandadiYoga(0, star28(16, false))).toBe('mrityu') // Sunday + Anuradha
    expect(anandadiYoga(5, star28(20, true))).toBe('kaladanda') // Friday + Abhijit
    expect(anandadiYoga(6, star28(23, false))).toBe('ananda') // Saturday + Shatabhisha
  })

  it('grades the yoga good or avoid', () => {
    expect(has(day(3, 1, 12), 'anandadi')).toMatchObject({ status: 'good', params: { yoga: 'ananda' } })
    expect(has(day(3, 1, 13), 'anandadi')).toMatchObject({ status: 'caution', params: { yoga: 'kaladanda' } })
  })
})

describe('E. Pushkara yogas', () => {
  it('forms Tripushkara and Dwipushkara on a Bhadra tithi and a malefic weekday', () => {
    expect(has(day(2, 7, 15), 'tripushkara')?.status).toBe('info') // Tuesday + Saptami + Vishakha
    expect(has(day(6, 12, 22, { purposes: ['lastRites'] }), 'dwipushkara')?.status).toBe('avoid')
    expect(has(day(4, 7, 15), 'tripushkara')).toBeUndefined() // Thursday
  })
})

describe('F. Sun and Moon', () => {
  it('finds Panchaka with the Moon in Aquarius or Pisces', () => {
    expect(has(day(1, 1, 24, { purposes: ['lastRites'] }), 'panchaka')?.status).toBe('avoid')
    expect(has(day(1, 1, 26), 'panchaka')?.status).toBe('info')
  })

  it('places the five Baanas on the book\'s degrees', () => {
    const list = (b: string) => Array.from({ length: 30 }, (_, d) => d).filter(d => baanaAt(d + 0.5) === b)
    expect(list('roga')).toEqual([8, 17, 26])
    expect(list('agni')).toEqual([2, 11, 20, 29])
    expect(list('nripa')).toEqual([4, 13, 22])
    expect(list('chora')).toEqual([6, 15, 24])
    expect(list('mrityu')).toEqual([1, 10, 19, 28])
  })

  it('bars Panchaka for travel south only (Ch 3)', () => {
    const moonAq = { moonLon: 310 } // Aquarius
    const trip = (direction: 'south' | 'north' | null) => ({ ...moonAq, purposes: ['journey' as const], activity: direction ? { id: 'journey' as const, direction } : null })
    expect(has(day(4, 1, 23, trip('south')), 'panchaka')?.status).toBe('avoid')
    expect(has(day(4, 1, 23, trip('north')), 'panchaka')?.status).toBe('info')
    expect(has(day(4, 1, 23, trip(null)), 'panchaka')?.status).toBe('caution')
  })

  it('takes sandhya as after sunset and before sunrise only (Mrityu baana)', () => {
    const sun = 270 + 1.5 // Capricorn 1° → Mrityu
    const base = input()
    expect(has(day(1, 1, 3, { sunLon: sun, at: base.sunset + 0.5 * H }), 'baana')?.params?.why).toBe('time')
    expect(has(day(1, 1, 3, { sunLon: sun, at: base.sunrise + 0.5 * H }), 'baana')?.params?.why).toBe('')
  })

  it('avoids a Baana for its occasion and warns on its weekday or time', () => {
    const sun = 270 + 8.5 // Capricorn 8° → Roga
    expect(has(day(1, 1, 3, { sunLon: sun }), 'baana')?.status).toBe('info')
    expect(has(day(0, 1, 3, { sunLon: sun }), 'baana')).toMatchObject({ status: 'caution', params: { why: 'weekday' } })
    expect(has(day(1, 1, 3, { sunLon: sun, purposes: ['education'] }), 'baana')?.status).toBe('avoid')
  })

  it('uses the Maharashtra method for marriage there (10th tithi + Dhanu = Mrityu)', () => {
    const i = day(1, 10, 3, { lagnaSign: 9, regions: ['maharashtra'], purposes: ['marriage'] })
    expect(has(i, 'maharashtraBaana')).toMatchObject({ status: 'avoid', params: { baana: 'mrityu' } })
    expect(has({ ...i, regions: [] }, 'maharashtraBaana')).toBeUndefined()
  })

  it('finds Holashtaka in Phalguna Shukla 8–15, binding in Punjab or Pushkar', () => {
    const phalguna = { month: { index: 11, adhika: false, kshaya: false } }
    expect(has(day(1, 9, 3, phalguna), 'holashtaka')?.status).toBe('info')
    expect(has(day(1, 9, 3, { ...phalguna, regions: ['pushkar'] }), 'holashtaka')?.status).toBe('avoid')
    expect(has(day(1, 16, 3, phalguna), 'holashtaka')).toBeUndefined()
  })

  it('finds Aadal from the Sun in Rohini (book example)', () => {
    const rohini = 3 * NAK_SPAN + 5
    const counts = [4, 9, 11, 16, 18, 22, 24, 2].map(n => count28(star28(3, false), star28(n, false)))
    expect(counts).toEqual([2, 7, 9, 14, 16, 21, 23, 28])
    expect(has(day(1, 1, 9, { sunLon: rohini }), 'aadal')?.status).toBe('caution') // Magha (7th)
    expect(has(day(1, 1, 9, { sunLon: rohini, purposes: ['agriculture'] }), 'aadal')?.status).toBe('avoid')
  })

  it('finds Vidal (Sun in Rohini, Moon in Hasta = 10 → remainder 3), cancelled by Ravi yoga', () => {
    const rohini = 3 * NAK_SPAN + 5
    const i = day(1, 1, 12, { sunLon: rohini })
    expect(has(i, 'raviYoga')?.status).toBe('good') // 10 is also a Ravi count
    expect(has(i, 'vidal')).toMatchObject({ status: 'info', params: { cancelledBy: 'raviYoga' } })
    // 3rd from Rohini = Ardra: Vidal without Ravi
    expect(has(day(1, 1, 5, { sunLon: rohini }), 'vidal')?.status).toBe('avoid')
  })
})

describe('G. general considerations', () => {
  const sunrise = input().sunrise
  const gen = (over: Partial<M1GeneralInput> = {}): M1GeneralInput => ({
    eclipses: [], combust: [], jupiterLon: 30, ingresses: [], malefics: [], wars: [], ...over,
  })

  it('avoids the nakshatras a malefic is in, entering and has left (Mars in Rohini)', () => {
    const g = gen({ malefics: [{ id: 'Ma', current: 3, next: 4, left: 2 }] })
    for (const n of [2, 3, 4]) expect(has(day(1, 1, n, { general: g }), 'maleficNakshatra')?.status).toBe('avoid')
    expect(has(day(1, 1, 5, { general: g }), 'maleficNakshatra')).toBeUndefined()
    // Once the Moon has passed Krittika again, it is clear.
    expect(has(day(1, 1, 2, { general: gen({ malefics: [{ id: 'Ma', current: 3, next: 4, left: null }] }) }), 'maleficNakshatra')).toBeUndefined()
  })

  it('bars an eclipse\'s nakshatra for 6 / 3 / 1 months by size', () => {
    const e = (cls: 'full' | 'half' | 'quarter') => gen({ eclipses: [{ kind: 'lunar', cls, max: sunrise - 60 * 86_400_000, nak: 7, blocked: null, rule: null }] })
    expect(has(day(1, 1, 7, { general: e('full') }), 'eclipseNakshatra')?.status).toBe('avoid')
    expect(has(day(1, 1, 7, { general: e('half') }), 'eclipseNakshatra')?.status).toBe('avoid')
    expect(has(day(1, 1, 7, { general: e('quarter') }), 'eclipseNakshatra')).toBeUndefined()
  })

  it('applies combustion to the chapter\'s list of acts', () => {
    const g = gen({ combust: [{ id: 'Ve', phase: 'after' }] })
    expect(has(day(1, 1, 3, { general: g }), 'combustion')?.status).toBe('info')
    expect(has(day(1, 1, 3, { general: g, purposes: ['marriage'] }), 'combustion')?.status).toBe('avoid')
    expect(has(day(1, 1, 3, { general: g, purposes: ['journey'] }), 'combustion')?.status).toBe('info')
  })

  it('reads Jupiter in Leo: navamsha everywhere, Magha strongly, nullified with the Sun in Aries', () => {
    expect(has(day(1, 1, 3, { general: gen({ jupiterLon: 120 + 14 }) }), 'jupiterLeo')?.status).toBe('avoid')
    expect(has(day(1, 1, 3, { general: gen({ jupiterLon: 120 + 5 }), purposes: ['house'] }), 'jupiterLeo')?.status).toBe('avoid')
    expect(has(day(1, 1, 3, { general: gen({ jupiterLon: 120 + 25 }), purposes: ['house'] }), 'jupiterLeo')?.status).toBe('caution')
    expect(has(day(1, 1, 3, { general: gen({ jupiterLon: 120 + 5 }), purposes: ['house'], sunLon: 10 }), 'jupiterLeo')?.status).toBe('info')
  })

  it('places Punya-kala by the chapter\'s rules', () => {
    const d = (n: number) => ({ start: Date.UTC(2027, 0, n, 1, 30), end: Date.UTC(2027, 0, n, 12, 30) })
    const days = { prev: d(13), day: d(14), next: d(15) }
    const g = 24 * 60_000
    // Daytime into Capricorn (10): 16 ghatis after.
    const T = Date.UTC(2027, 0, 14, 5, 0)
    expect(punyaKala({ sign: 10, time: T, days })).toEqual([{ start: T, end: T + 16 * g }])
    // Daytime into Aries (1): 8 before and 8 after.
    expect(punyaKala({ sign: 1, time: T, days })).toEqual([{ start: T - 8 * g, end: T + 8 * g }])
    // Night into Cancer → previous day's second half.
    const night = Date.UTC(2027, 0, 14, 16, 0)
    expect(punyaKala({ sign: 4, time: night, days })).toEqual([{ start: (d(14).start + d(14).end) / 2, end: d(14).end }])
    // Night into Capricorn → next day's first half.
    expect(punyaKala({ sign: 10, time: night, days })).toEqual([{ start: d(15).start, end: (d(15).start + d(15).end) / 2 }])
    // Capricorn within the evening sandhya → previous day.
    expect(punyaKala({ sign: 10, time: d(14).end + 30 * 60_000, days })[0].end).toBe(d(14).end)
    // Another sign after midnight → next day's first half.
    expect(punyaKala({ sign: 6, time: Date.UTC(2027, 0, 14, 22, 0), days })[0].start).toBe(d(15).start)
  })
})

describe('regions', () => {
  it('fills the picker from the place', () => {
    expect(regionsAt(28.61, 77.21)).toContain('madhyaDesha') // Delhi
    expect(regionsAt(18.52, 73.86)).toContain('maharashtra') // Pune
    expect(regionsAt(31.63, 74.87)).toEqual(expect.arrayContaining(['punjabRivers', 'madhyaDesha'])) // Amritsar
    expect(regionsAt(26.49, 74.55)).toEqual(expect.arrayContaining(['pushkar', 'madhyaDesha']))
    expect(regionsAt(13.08, 80.27)).toEqual([]) // Chennai
  })
})
