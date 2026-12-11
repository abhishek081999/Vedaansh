// __tests__/engine/prashnaChildrenHiLeak.test.ts
// Santāna praśna (children), checked against the book's Illustrations
// No. 1–5 (New Delhi, 1993–98). Pure data only.

import { describe, expect, it } from 'vitest'
import { childrenSections, lagnaHora, readChildren, sphutas, type ChildrenChart } from '@/lib/engine/prashnaChildren'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// No. 1: 7:48 PM, 18 Aug 1998. Aquarius 19°49′; a man's fears about marriage and children.
const one: ChildrenChart = {
  ascRashi: 11, ascDegree: 300 + m(19, 49), isDay: false, paksha: 'krishna', querist: 'male',
  grahas: [
    g('Su', 5, m(1, 36), { dignity: 'own' }), g('Mo', 3, m(19, 50)), g('Ma', 4, m(4, 44), { dignity: 'debilitated' }), g('Me', 4, m(23, 49), { isRetro: true }),
    g('Ju', 12, m(2, 39), { isRetro: true, dignity: 'own' }), g('Ve', 4, m(12, 32)), g('Sa', 1, m(9, 47), { dignity: 'debilitated' }), g('Ra', 5, m(7, 38)), g('Ke', 11, m(7, 38)),
  ],
}
// No. 2: 2:30 PM, 30 April 1994. Leo 19°03′; son or daughter. The child died in the womb 24 days later.
const two: ChildrenChart = {
  ascRashi: 5, ascDegree: 120 + m(19, 3), isDay: true, afterNoon: true, paksha: 'krishna', querist: 'male',
  grahas: [
    g('Su', 1, m(16, 1), { dignity: 'exalted' }), g('Mo', 9, m(18, 25)), g('Ma', 12, m(18, 18)), g('Me', 1, m(15, 57), { isCombust: true }),
    g('Ju', 7, m(16, 0), { isRetro: true }), g('Ve', 2, m(11, 13), { dignity: 'own' }), g('Sa', 11, m(16, 21), { dignity: 'moolatrikona' }), g('Ra', 8, m(0, 4)), g('Ke', 2, m(0, 4)),
  ],
}
// No. 3: 9:30 PM, 17 July 1994. Aquarius 12°04′; childbirth. Miscarriage on 2 Aug 1994.
const three: ChildrenChart = {
  ascRashi: 11, ascDegree: 300 + m(12, 4), isDay: false, paksha: 'shukla',
  grahas: [
    g('Su', 4, m(1, 3)), g('Mo', 7, m(22, 27)), g('Ma', 2, m(15, 52)), g('Me', 3, m(10, 41), { dignity: 'own' }),
    g('Ju', 7, m(11, 21)), g('Ve', 5, m(13, 24)), g('Sa', 11, m(18, 8), { isRetro: true, dignity: 'moolatrikona' }), g('Ra', 7, m(28, 8)), g('Ke', 1, m(28, 8)),
  ],
}
// No. 4: 10:35 AM, 6 Nov 1994. Sagittarius 11°22′; son or daughter. A girl was born in Jan 1995.
const four: ChildrenChart = {
  ascRashi: 9, ascDegree: 240 + m(11, 22), isDay: true, afterNoon: false, paksha: 'shukla', horaLord: 'Sa',
  grahas: [
    g('Su', 7, m(19, 46), { dignity: 'debilitated' }), g('Mo', 8, m(26, 59), { dignity: 'debilitated' }), g('Ma', 4, m(23, 5), { dignity: 'debilitated' }), g('Me', 7, m(1, 2)),
    g('Ju', 7, m(28, 53)), g('Ve', 7, m(14, 34), { isRetro: true, isCombust: true, dignity: 'own' }), g('Sa', 11, m(11, 54), { isRetro: true, dignity: 'moolatrikona' }), g('Ra', 7, m(21, 1)), g('Ke', 1, m(21, 1)),
  ],
}
// No. 5: 11:15 AM, 11 Jan 1993. Pisces 12°00′; when will I get a child. Still childless.
const five: ChildrenChart = {
  ascRashi: 12, ascDegree: 330 + 12, isDay: true, paksha: 'krishna',
  grahas: [
    g('Su', 9, m(27, 15)), g('Mo', 5, m(4, 37)), g('Ma', 3, m(22, 35), { isRetro: true }), g('Me', 9, m(19, 37), { isCombust: true }),
    g('Ju', 6, m(20, 26)), g('Ve', 11, m(14, 5)), g('Sa', 10, m(23, 42), { dignity: 'own' }), g('Ra', 8, m(26, 6)), g('Ke', 2, m(26, 6)),
  ],
}

const ids = (r: ReturnType<typeof readChildren>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('sphutas and hora', () => {
  it('beeja and kshetra sphutas match the book (Ill. 1 and 5)', () => {
    const a = sphutas(one.grahas), b = sphutas(five.grahas)
    expect(Math.floor(a.beeja! / 30) + 1).toBe(7)          // Libra 16°47′
    expect(a.beeja! % 30).toBeCloseTo(16.78, 1)
    expect(Math.floor(b.beeja! / 30) + 1).toBe(2)          // Taurus 1°46′
    expect(Math.floor(b.kshetra! / 30) + 1).toBe(1)        // Aries 17°38′
    expect(b.kshetra! % 30).toBeCloseTo(17.63, 1)
  })
  it('Lagna hora: Sun in the first half of odd signs and the second half of even ones', () => {
    expect(lagnaHora(1, 10)).toBe('Su')
    expect(lagnaHora(1, 20)).toBe('Mo')
    expect(lagnaHora(2, 20)).toBe('Su')
  })
})

describe('Illustration 1: fears about marriage and children', () => {
  const r = readChildren(one), it_ = ids(r)
  it('Jupiter on the 5th lord and the Moon in the 5th: promise is there', () => {
    expect(r.promise.verdict).toBe('promised')
    expect(it_.has('ju-5')).toBe(true)
    expect(it_.has('mo-5')).toBe(true)
  })
  it('Saturn 7th from the beeja sphuta (blocked path) and Jupiter 6th from it (hormones)', () => {
    expect(it_.get('vas')?.text).toMatch(/Saturn/)
    expect(it_.has('hormone-m')).toBe(true)
  })
  it('the 5th lord also rules the 8th', () => {
    expect(it_.has('l5-is-l8')).toBe(true)
  })
})

describe('Illustration 2: son or daughter (lost in the womb)', () => {
  const r = readChildren(two), it_ = ids(r)
  it('Mars in the 8th and in close ithsala with the Moon in the 5th: risky', () => {
    expect(it_.get('ma-8')?.tone).toBe('bad')
    expect(it_.get('ma-ith')?.text).toMatch(/Moon/)
    expect(r.safety.verdict).toBe('risky')
    expect(r.grave).toBeGreaterThan(0)
  })
  it('Jupiter, the 5th lord, afflicted by Mars', () => {
    expect(it_.has('ju-growth')).toBe(true)
  })
})

describe('Illustration 3: miscarriage', () => {
  const r = readChildren(three), it_ = ids(r)
  it('Mars in ithsala with the Lagna lord Saturn; the 5th lord also the 8th lord: not safe', () => {
    expect(it_.get('ma-ith')?.text).toMatch(/Saturn/)
    expect(it_.has('l5-is-l8')).toBe(true)
    expect(r.safety.verdict).not.toBe('safe')
  })
  it('Jupiter on the node axis: the foetus may not grow', () => {
    expect(it_.get('ju-growth')?.text).toMatch(/node axis/)
  })
})

describe('Illustration 4: son or daughter (a girl was born)', () => {
  const r = readChildren(four), it_ = ids(r)
  it('debilitated male 5th lord Mars: a daughter', () => {
    expect(r.sex.verdict).toBe('female')
    expect(r.sex.by).toBe('fifth-lord')
  })
  it('Venus in the 11th, so counted from the 5th: about 7 months', () => {
    expect(r.months?.venus).toBe(7)
  })
  it('bright half, Moon in the 12th: the child lives; debilitated Mars as 12th lord in the 8th does no harm', () => {
    expect(it_.has('shukla-mo-12')).toBe(true)
    expect(it_.get('ma-8')?.tone).toBe('mixed')
    expect(it_.get('ma-8')?.text).toMatch(/viparita/)
    expect(r.safety.verdict).not.toBe('risky')
    expect(r.grave).toBe(0)
  })
})

describe('Illustration 5: when will I get a child (still childless)', () => {
  const r = readChildren(five), it_ = ids(r)
  it('beeja in an even sign, kshetra in an odd sign: both weak, promise denied', () => {
    expect(r.beeja?.strong).toBe(false)
    expect(r.kshetra?.strong).toBe(false)
    expect(it_.get('beeja')?.tone).toBe('bad')
    expect(it_.get('kshetra')?.tone).toBe('bad')
    expect(r.promise.verdict).toBe('denied')
  })
  it('Rahu 7th from the beeja sphuta: a blocked path', () => {
    expect(it_.get('vas')?.text).toMatch(/Rahu/)
    expect(it_.has('sperm')).toBe(true)
  })
})

describe('Hindi', () => {
  const all = [one, two, three, four, five, { ...four, breath: 'left' as const, d7: { Ju: 10 as const, Ma: 10 as const, Mo: 3 as const, Sa: 3 as const }, d7Asc: 6 as const, mandiLon: 125 }]
  it('has no Latin words in any reading or reference text', () => {
    for (const c of all) {
      for (const gr of readChildren(c, 'hi').groups) {
        expect(gr.title).not.toMatch(LATIN_WORD)
        for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
      }
    }
    for (const s of childrenSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const r of s.rows ?? []) { expect(r.term).not.toMatch(LATIN_WORD); expect(r.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    for (const c of all) {
      expect(readChildren(c, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readChildren(c).groups.map(g => g.items.map(i => i.id)))
    }
    expect(childrenSections('hi').map(s => s.id)).toEqual(childrenSections('en').map(s => s.id))
  })
})
