// __tests__/engine/prashnaTravellerHiLeak.test.ts
// Pravāsa praśna (traveller or missing person), checked against the
// book's Illustrations No. 1–4 (New Delhi, 1996). Pure data only.

import { describe, expect, it } from 'vitest'
import { readTraveller, travellerSections, type TravellerChart } from '@/lib/engine/prashnaTraveller'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// No. 1: 6:20 PM, 26 Jan 1996. Cancer 18°42′; a child kidnapped for ransom, held at home, later found dead.
const one: TravellerChart = {
  ascRashi: 4, ascDegree: 90 + m(18, 42), isDay: false,
  grahas: [
    g('Su', 10, m(12, 2)), g('Mo', 1, m(1, 7)), g('Ma', 10, m(20, 25)), g('Me', 9, m(26, 21), { isRetro: true }),
    g('Ju', 9, m(11, 19)), g('Ve', 11, m(19, 58)), g('Sa', 11, m(27, 44), { dignity: 'own' }), g('Ra', 6, m(26, 31)), g('Ke', 12, m(26, 31)),
  ],
}
// No. 2: 1:07 PM, 18 Feb 1996. Gemini 0°01′; a boy missing seven years. Amavasya.
const two: TravellerChart = {
  ascRashi: 3, ascDegree: 60 + m(0, 1), isDay: true,
  grahas: [
    g('Su', 11, m(5, 7)), g('Mo', 10, m(25, 56)), g('Ma', 11, m(8, 26)), g('Me', 10, m(10, 0)),
    g('Ju', 9, m(15, 52), { dignity: 'own' }), g('Ve', 12, m(17, 1), { dignity: 'exalted' }), g('Sa', 12, m(0, 12)), g('Ra', 6, m(24, 24)), g('Ke', 12, m(24, 24)),
  ],
}
// No. 3: 10:42 AM, 29 Sep 1996. Scorpio 9°51′; a husband missing after a boat capsized.
const three: TravellerChart = {
  ascRashi: 8, ascDegree: 210 + m(9, 51), isDay: true,
  grahas: [
    g('Su', 6, m(12, 31)), g('Mo', 1, m(10, 4.5)), g('Ma', 4, m(18, 7), { dignity: 'debilitated' }), g('Me', 5, m(25, 44)),
    g('Ju', 9, m(15, 2), { dignity: 'own' }), g('Ve', 5, m(0, 32)), g('Sa', 12, m(9, 58), { isRetro: true }), g('Ra', 6, m(14, 10)), g('Ke', 12, m(14, 10)),
  ],
}
// No. 4: 7:23 AM, 15 June 1996. Gemini 26°36′; a boy reported drowned at Cochin.
const four: TravellerChart = {
  ascRashi: 3, ascDegree: 60 + m(26, 36), isDay: true,
  grahas: [
    g('Su', 3, m(0, 26.5)), g('Mo', 2, m(19, 21), { dignity: 'exalted' }), g('Ma', 2, m(7, 57)), g('Me', 2, m(7, 35)),
    g('Ju', 9, m(21, 20), { dignity: 'own' }), g('Ve', 2, m(23, 32), { isRetro: true, dignity: 'own' }), g('Sa', 12, m(12, 39)), g('Ra', 6, m(20, 54)), g('Ke', 12, m(20, 54)),
  ],
}

const ids = (r: ReturnType<typeof readTraveller>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

// A made-up chart with the chapter's safe-return signs: movable Lagna, Jupiter in the 4th,
// Venus and Mercury in the 2nd and 3rd, malefics in the 11th.
const home: TravellerChart = {
  ascRashi: 1, ascDegree: 20, isDay: true,
  grahas: [
    g('Su', 11, 10), g('Mo', 4, 20), g('Ma', 11, 18), g('Me', 2, 15),
    g('Ju', 4, 5, { dignity: 'exalted' }), g('Ve', 3, 12), g('Sa', 11, 25), g('Ra', 5, 2), g('Ke', 11, 2),
  ],
}

describe('Illustration 1: kidnapped child', () => {
  const r = readTraveller(one), it_ = ids(r)
  it('reads danger, captivity and no return', () => {
    expect(r.return.verdict).toBe('unlikely')
    expect(r.condition).toBe('danger')
    expect(r.captivity).toBe(true)
  })
  it('finds the book\'s grave signs', () => {
    for (const id of ['prishto-mal-only', 'prishto-me-6', 'sa-8', 'ben-dusthana-lum']) expect(it_.has(id), id).toBe(true)
  })
  it('benefic Lagna lord Moon in the 10th: no journey (he was held at home)', () => {
    expect(it_.has('ben-10')).toBe(true)
    expect(it_.has('moon-10')).toBe(true)
  })
  it('the 7th is hemmed by equal planets: bandhan yoga', () => {
    expect(it_.get('captivity')?.text).toMatch(/bandhan yoga:.*the 7th/)
  })
  it('the Lagna lord\'s closest contact is the 6th lord Jupiter', () => {
    expect(it_.get('closest-Mo-ll')?.text).toMatch(/Jupiter.*6th lord/)
  })
  it('timing: first planet Jupiter in the 6th gives 72 days', () => {
    expect(r.timing.days).toBe(72)
  })
})

describe('Illustration 2: missing seven years', () => {
  const r = readTraveller(two), it_ = ids(r)
  it('sandhi Lagna near fixed: status quo, no return', () => {
    expect(r.lagnaState).toBe('dual-status-quo')
    expect(r.return.verdict).toBe('unlikely')
    for (const id of ['sandhi', 'amavasya', 'lagna-deg', 'mook']) expect(it_.has(id), id).toBe(true)
  })
  it('the Lagna degree matches the 8th lord Saturn', () => {
    expect(it_.get('lagna-deg')?.text).toMatch(/Saturn, the 8th lord/)
  })
  it('Lagna lord Mercury in the 8th without benefic help', () => {
    expect(it_.get('in-8')?.text).toMatch(/^Mercury in the 8th/)
  })
  it('a dual Lagna gives weeks', () => {
    expect(r.timing.period?.unit).toBe('weeks')
  })
})

describe('Illustration 3: missing after the boat capsized', () => {
  const r = readTraveller(three), it_ = ids(r)
  it('fixed Lagna, benefics in the 10th: no return; not read as a safe return', () => {
    expect(r.lagnaState).toBe('status-quo')
    expect(it_.has('ben-10')).toBe(true)
    expect(r.return.verdict).not.toBe('likely')
  })
  it('Jupiter within a degree of the nodes is not counted as help', () => {
    expect(it_.has('ju-ve-2-3')).toBe(false)
  })
  it('debilitated Lagna lord Mars with no benefic aspect', () => {
    expect(it_.has('ll-weak')).toBe(true)
  })
})

describe('Illustration 4: the boy at Cochin', () => {
  const r = readTraveller(four), it_ = ids(r)
  it('Jupiter on the Lagna: a missing-person query, return delayed', () => {
    expect(it_.has('mook')).toBe(true)
    expect(it_.has('ju-sa-lagna')).toBe(true)
  })
  it('Mercury and Venus in the 12th: no return', () => {
    expect(it_.get('ben-12')?.text).toMatch(/Mercury, Venus/)
  })
  it('Lagna lord Mercury\'s closest contact is the 6th lord Mars', () => {
    expect(it_.get('closest-Me-ll')?.text).toMatch(/Mars.*6th lord/)
  })
  it('left with the Moon beside the Lagna lord: own will', () => {
    expect(it_.has('own-will')).toBe(true)
    expect(r.return.verdict).not.toBe('likely')
  })
})

describe('safe return', () => {
  const r = readTraveller(home), it_ = ids(r)
  it('reads a likely return with the chapter\'s signs', () => {
    expect(r.return.verdict).toBe('likely')
    for (const id of ['ben-4', 'ju-ve-2-3', 'immediate', 'moon-4-movable']) expect(it_.has(id), id).toBe(true)
    expect(r.grave).toBe(0)
  })
  it('karyesh follows the relation', () => {
    expect(ids(readTraveller({ ...home, relation: 'child' })).get('houses')?.text).toMatch(/Karyesh: Sun, lord of the 5th/)
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const c of [one, two, three, four, home, { ...home, relation: 'spouse' as const }]) {
      for (const gr of readTraveller(c, 'hi').groups) {
        expect(gr.title).not.toMatch(LATIN_WORD)
        for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
      }
    }
    for (const s of travellerSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const r of s.rows ?? []) { expect(r.term).not.toMatch(LATIN_WORD); expect(r.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    for (const c of [one, two, three, four, home]) {
      const en = readTraveller(c).groups.map(g => g.items.map(i => i.id))
      const hi = readTraveller(c, 'hi').groups.map(g => g.items.map(i => i.id))
      expect(hi).toEqual(en)
    }
    expect(travellerSections('hi').map(s => s.id)).toEqual(travellerSections('en').map(s => s.id))
  })
})
