// __tests__/engine/muhurtaM1Marriage.test.ts — Muhurta M1 Chapter 6 (marriage muhurta)
import { describe, it, expect } from 'vitest'
import {
  analyzeMuhurtaM1, PANCHASHALAKA, SAPTASHALAKA, shadvargaLords, star28At, tribalaClass, vishwaGrade,
  type M1Input, type M1MarriageInput,
} from '@/lib/engine/muhurtaM1'
import type { GrahaId } from '@/types/astrology'

const H = 3_600_000
const NAK = 360 / 27
/** Middle of nakshatra n (0 = Ashwini), pada 2. */
const inNak = (n: number, pada = 2) => n * NAK + (pada - 0.5) * NAK / 4

function input(over: Partial<M1Input> = {}, moonNak = 3): M1Input {
  const sunrise = Date.UTC(2027, 1, 10, 1, 0)
  const moonLon = over.moonLon ?? inNak(moonNak)
  return {
    at: sunrise + 4 * H,
    sunrise,
    sunset: sunrise + 11 * H,
    nextSunrise: sunrise + 24 * H,
    vaar: 1,
    sunLon: 300,
    moonLon,
    tithi: { number: 2, start: sunrise - 4 * H, end: sunrise + 20 * H },
    nakshatra: { index: Math.floor(moonLon / NAK), start: sunrise - 6 * H, end: sunrise + 18 * H },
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

const wedding = (over: Partial<M1MarriageInput> = {}): M1MarriageInput => ({ event: 'marriage', ...over })
const planet = (id: GrahaId, lon: number) => ({ id, sign: Math.floor(lon / 30) + 1, lon })
const checks = (i: M1Input) => analyzeMuhurtaM1(i).checks.filter(c => c.group === 'marriage')
const dosha = (i: M1Input, d: string) => checks(i).find(c => c.id === 'dosha' && c.params?.dosha === d)

describe('Chapter 6: the ten doshas', () => {
  it('Latta: the chapter\'s examples', () => {
    // Mercury in Punarvasu kicks Ashwini; Jupiter in Ashwini kicks Ardra; the Sun in Ashwini kicks U.Phalguni.
    expect(dosha(input({ marriage: wedding(), planets: [planet('Me', inNak(6))] }, 0), 'latta')?.params?.list).toBe('Me')
    expect(dosha(input({ marriage: wedding(), planets: [planet('Ju', inNak(0))] }, 5), 'latta')?.params?.list).toBe('Ju')
    const sun = input({ marriage: wedding(), sunLon: inNak(0, 1) }, 11)
    expect(dosha(sun, 'latta')?.params).toMatchObject({ list: 'Su', result: 'wealth' })
    expect(dosha(input({ marriage: wedding(), sunLon: inNak(0, 1), moonLon: inNak(11, 1) }), 'latta')?.params?.pada).toBe(1)
  })

  it('Paata: the star in which one of the six yogas ends', () => {
    // Moon in Rohini with the Sun in Ardra: Shoola ends there.
    expect(dosha(input({ marriage: wedding(), sunLon: inNak(5) }, 3), 'paata')).toBeDefined()
    expect(dosha(input({ marriage: wedding(), sunLon: inNak(12) }, 3), 'paata')).toBeUndefined()
  })

  it('Panchashalaka matches the pairs the chapter lists', () => {
    const pairs: [number, number][] = [[3, 21], [4, 20], [9, 22], [11, 27], [12, 26], [14, 24], [16, 1], [18, 6], [20, 4], [26, 12], [27, 11]]
    for (const [a, b] of pairs) expect(PANCHASHALAKA[a]).toBe(b)
    expect(Object.keys(PANCHASHALAKA)).toHaveLength(28)
    expect(SAPTASHALAKA[1]).toBe(9) // Bharani → Magha
    expect(Object.keys(SAPTASHALAKA)).toHaveLength(28)
  })

  it('counts Vedha only near the Vindhyas, Yuti only in North Bengal', () => {
    // Moon in Magha, Saturn in Shravana (28-list 22).
    const ved = (regions: M1Input['regions']) => dosha(input({ marriage: wedding(), regions, planets: [planet('Sa', inNak(21))] }, 9), 'vedha')
    expect(ved([])?.status).toBe('info')
    // Counted there; the Moon in Leo (a friend's sign) is strong, which softens it to caution.
    expect(ved(['vindhyas'])?.status).toBe('caution')
    const yut = (regions: M1Input['regions']) => dosha(input({ marriage: wedding(), regions, planets: [planet('Ma', inNak(3, 3))] }, 3), 'yuti')
    expect(yut([])?.status).toBe('info')
    expect(yut(['northBengal'])?.status).not.toBe('info')
  })

  it('Kranti samya, Dagdha tithi, Upagraha, Ekargala', () => {
    // Sun in Virgo, Moon in Pisces.
    expect(dosha(input({ marriage: wedding(), sunLon: 160, moonLon: 345 }), 'krantiSamya')?.status).toBe('avoid')
    // 8th tithi with the Sun in Gemini.
    expect(dosha(input({ marriage: wedding(), sunLon: 75, tithi: { ...input().tithi, number: 23 } }), 'dagdhaTithi')?.status).toBe('avoid')
    // Sun in Ashwini (1), Moon in Mrigashira (5th): Upagraha, and an odd count with Vishkumbha = Ekargala.
    const i = input({ marriage: wedding(), sunLon: inNak(0), yoga: { ...input().yoga, number: 1 } }, 4)
    expect(dosha(i, 'upagraha')).toBeDefined()
    expect(dosha(i, 'ekargala')).toBeDefined()
  })

  it('allows marriage when six or more of the ten are avoided', () => {
    const c = checks(input({ marriage: wedding(), sunLon: 160, moonLon: 345 })).find(x => x.id === 'doshaCount')!
    expect(c.params).toMatchObject({ need: 6 })
    expect(Number(c.params!.avoided)).toBeGreaterThanOrEqual(6)
    expect(c.status).not.toBe('avoid')
  })
})

describe('Chapter 6: other doshas and the lagna', () => {
  it('Ardha-yama and Kulika', () => {
    // Monday: 7th eighth of the day is barred; day Kulika is the 12th muhurta.
    const day = 11 * H
    const atPart = (part: number, of: number) => input().sunrise + ((part - 0.5) / of) * day
    expect(checks(input({ marriage: wedding(), at: atPart(7, 8) })).some(c => c.id === 'ardhaYama')).toBe(true)
    expect(checks(input({ marriage: wedding(), at: atPart(12, 15) })).some(c => c.id === 'kulika')).toBe(true)
    expect(checks(input({ marriage: wedding(), at: atPart(1, 15) })).some(c => c.id === 'kulika')).toBe(false)
  })

  it('places to avoid and Vishwa-bala', () => {
    // Lagna Taurus; Mars in the 7th (Scorpio) is barred; Moon in the 11th adds 5.
    const i = input({ marriage: wedding(), planets: [planet('Ma', 225)], moonLon: 290 })
    expect(checks(i).find(c => c.id === 'marriageBadHouses')?.params?.list).toContain('Ma:7')
    expect(vishwaGrade(16)).toBe('best')
    expect(vishwaGrade(4)).toBe('weak')
  })

  it('shadvarga lords of a lagna', () => {
    // Aries 2°: Mars rashi, Sun hora, Mars drekkana, Mars navamsha, Mars dwadashamsha, Mars trimshamsha.
    expect(shadvargaLords(2)).toEqual(['Ma', 'Su', 'Ma', 'Ma', 'Ma', 'Ma'])
  })

  it('Godhooli: 12 minutes either side of sunset', () => {
    const at = input().sunset - 5 * 60_000
    expect(checks(input({ marriage: wedding(), at })).find(c => c.id === 'godhooli')).toBeDefined()
    expect(checks(input({ marriage: wedding(), at: at - 30 * 60_000 })).find(c => c.id === 'godhooli')).toBeUndefined()
  })
})

describe('Chapter 6: Tribala and the related events', () => {
  it('tribala classes', () => {
    expect(tribalaClass('Su', 3)).toBe('benefic')
    expect(tribalaClass('Mo', 2)).toBe('poojya')
    expect(tribalaClass('Ju', 8)).toBe('malefic')
  })

  it('looks at the groom\'s Sun and Moon and the bride\'s Moon and Jupiter', () => {
    const i = input({ marriage: wedding({ groom: { natalMoonLon: 15 }, bride: { natalMoonLon: 15 } }), planets: [planet('Ju', 45)] })
    const rows = checks(i).filter(c => c.id === 'tribala')
    expect(rows.filter(r => r.params?.who === 'groom').map(r => r.params?.planet).sort()).toEqual(['Mo', 'Su'])
    expect(rows.filter(r => r.params?.who === 'bride').map(r => r.params?.planet).sort()).toEqual(['Ju', 'Mo'])
    expect(checks(input({ marriage: wedding() })).filter(c => c.id === 'tribalaNoChart')).toHaveLength(2)
  })

  it('love marriage counts only the Tripadi chakra', () => {
    // Sun in Ashwini (1); Moon in the 5th star (Mrigashira) is good.
    const good = input({ marriage: { event: 'loveMarriage' }, sunLon: inNak(0) }, 4)
    expect(checks(good)[0]).toMatchObject({ id: 'tripadi', status: 'good' })
    expect(analyzeMuhurtaM1(good).verdict).toBe('good')
    const bad = input({ marriage: { event: 'loveMarriage' }, sunLon: inNak(0) }, 2)
    expect(analyzeMuhurtaM1(bad).verdict).toBe('avoid')
  })

  it('preparations and Vadhu-pravesha count from the wedding day', () => {
    expect(checks(input({ marriage: { event: 'preparations', daysFromWedding: -6 } })).find(c => c.id === 'prepDays')?.status).toBe('avoid')
    expect(checks(input({ marriage: { event: 'preparations', daysFromWedding: -5 } })).find(c => c.id === 'prepDays')?.status).toBe('good')
    const pr = (d: number) => checks(input({ marriage: { event: 'vadhuPravesha', daysFromWedding: d } })).find(c => c.id === 'praveshaTime')
    expect(pr(4)?.status).toBe('good')
    expect(pr(3)?.status).toBe('avoid')
    expect(pr(70)).toMatchObject({ status: 'good', params: { unit: 'month', n: 3 } })
    expect(pr(800)).toMatchObject({ status: 'good', params: { unit: 'year', n: 3 } })
  })

  it('star28At puts Abhijit after Uttara Ashadha', () => {
    expect(star28At(278)).toBe(21)
    expect(star28At(285)).toBe(22)
  })

  it('checks Saptashalaka vedha for other work', () => {
    // Moon in Magha (9), Saturn in Bharani (1).
    const c = analyzeMuhurtaM1(input({ planets: [planet('Sa', inNak(1))] }, 9)).checks.find(x => x.id === 'saptashalaka')
    expect(c).toMatchObject({ group: 'general', status: 'caution' })
  })
})
