// __tests__/engine/prashnaMarriageHiLeak.test.ts
// Vivāha praśna (marriage), checked against the book's Illustrations
// No. 1–4 (New Delhi, 1994–96). Pure data only.

import { describe, expect, it } from 'vitest'
import { isFemaleDreshkana, marriageSections, readMarriage, type MarriageChart } from '@/lib/engine/prashnaMarriage'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// No. 1: 3:30 PM, 3 April 1994. Leo 8°46′; a mother asks about her daughter. Married 13 Nov 1994; the groom's father died that day.
const one: MarriageChart = {
  ascRashi: 5, ascDegree: 120 + m(8, 46), isDay: true, paksha: 'krishna', subject: 'female',
  grahas: [
    g('Su', 12, m(19, 38)), g('Mo', 9, m(23, 13)), g('Ma', 11, m(27, 23)), g('Me', 11, m(26, 19)),
    g('Ju', 8, m(19, 10), { isRetro: true }), g('Ve', 1, m(8, 12)), g('Sa', 11, m(13, 48), { dignity: 'moolatrikona' }), g('Ra', 8, m(0, 52)), g('Ke', 2, m(0, 52)),
  ],
}
// No. 2: 8:52 PM, 18 Oct 1996. Taurus 26°13′; "when will I marry, and what kind of wife?" Delay.
const two: MarriageChart = {
  ascRashi: 2, ascDegree: 30 + m(26, 13), isDay: false, paksha: 'shukla', subject: 'male',
  grahas: [
    g('Su', 7, m(1, 43), { dignity: 'debilitated' }), g('Mo', 9, m(17, 5)), g('Ma', 4, m(29, 35), { dignity: 'debilitated' }), g('Me', 6, m(21, 54), { dignity: 'exalted' }),
    g('Ju', 9, m(17, 4), { dignity: 'own' }), g('Ve', 5, m(23, 11)), g('Sa', 12, m(8, 29), { isRetro: true }), g('Ra', 6, m(14, 19)), g('Ke', 12, m(14, 19)),
  ],
}
// No. 3: 9:55 AM, 30 April 1995. Gemini 20°05′; a 30-year-old daughter unwilling to marry.
const three: MarriageChart = {
  ascRashi: 3, ascDegree: 60 + m(20, 5), isDay: true, paksha: 'shukla', subject: 'female',
  grahas: [
    g('Su', 1, m(15, 35), { dignity: 'exalted' }), g('Mo', 1, m(20, 33)), g('Ma', 4, m(26, 7), { dignity: 'debilitated' }), g('Me', 2, m(2, 1)),
    g('Ju', 8, m(20, 21), { isRetro: true }), g('Ve', 12, m(15, 53), { dignity: 'exalted' }), g('Sa', 11, m(27, 29)), g('Ra', 7, m(11, 49)), g('Ke', 1, m(11, 49)),
  ],
}
// No. 4: 10:10 AM, 22 Dec 1994. Capricorn 23°01′; a younger sister's marriage and happiness. Married within a month; discord.
const four: MarriageChart = {
  ascRashi: 10, ascDegree: 270 + m(23, 1), isDay: true, paksha: 'krishna', subject: 'female',
  grahas: [
    g('Su', 9, m(6, 18)), g('Mo', 4, m(23, 13), { dignity: 'own' }), g('Ma', 5, m(8, 3)), g('Me', 9, m(10, 52)),
    g('Ju', 8, m(8, 56)), g('Ve', 8, m(21, 41)), g('Sa', 11, m(13, 27), { dignity: 'moolatrikona' }), g('Ra', 8, m(19, 54)), g('Ke', 2, m(19, 54)),
  ],
}

const ids = (r: ReturnType<typeof readMarriage>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('female dreshkanas', () => {
  it('matches the chapter\'s list of 11', () => {
    let n = 0
    for (let r = 1; r <= 12; r++) for (const d of [5, 15, 25]) if (isFemaleDreshkana(r as 1, d)) n++
    expect(n).toBe(11)
    expect(isFemaleDreshkana(2, 5)).toBe(true)
    expect(isFemaleDreshkana(10, 23)).toBe(false)
  })
})

describe('Illustration 1: daughter\'s marriage', () => {
  const r = readMarriage(one), it_ = ids(r)
  it('fixed Lagna: not early, doubtful', () => {
    expect(r.pace).toBe('delayed')
    expect(r.prospect.verdict).toBe('doubtful')
  })
  it('Saturn in an odd house but in its own sign in the 7th still gives the match', () => {
    expect(it_.has('sa-odd-own')).toBe(true)
    expect(it_.has('sa-odd')).toBe(false)
  })
  it('Venus at the Lagna degree helps; the Lagna lord at the 8th lord\'s degree hinders', () => {
    expect(it_.get('deg-Ve')?.tone).toBe('good')
    expect(it_.has('ll-l8-deg')).toBe(true)
  })
  it('the nadi rule for a father fires (the groom\'s father died on the wedding day)', () => {
    expect(it_.has('nadi-father')).toBe(true)
  })
  it('no "three malefics" warning from Mercury joined by malefics', () => {
    expect(it_.has('extreme-3-7')).toBe(false)
  })
})

describe('Illustration 2: when will I marry', () => {
  const r = readMarriage(two), it_ = ids(r)
  it('fixed prishtodaya Lagna, Saturn in an odd house: unlikely within a year', () => {
    expect(r.prospect.verdict).toBe('unlikely')
    for (const id of ['lagna-fixed', 'prishto', 'sa-odd', 'moon-mal-obstacle']) expect(it_.has(id), id).toBe(true)
  })
  it('debilitated 7th lord Mars in the 3rd, an upachaya: prosperity, but small-minded', () => {
    expect(it_.get('l7-upachaya')?.text).toMatch(/debility/)
  })
  it('the spouse falls short of hopes (debilitated 7th lord)', () => {
    expect(it_.get('l7-nature')?.text).toMatch(/short of the family/)
  })
})

describe('Illustration 3: an unwilling 30-year-old', () => {
  const r = readMarriage(three), it_ = ids(r)
  it('Saturn in an odd house and the Moon under Saturn: denial for now', () => {
    expect(it_.has('sa-odd')).toBe(true)
    expect(it_.has('moon-mal-denial')).toBe(true)
    expect(r.prospect.verdict).not.toBe('likely')
  })
  it('Jupiter, the 7th lord, at the Lagna degree', () => {
    expect(it_.has('deg-Ju')).toBe(true)
  })
})

describe('Illustration 4: younger sister', () => {
  const r = readMarriage(four), it_ = ids(r)
  it('movable Lagna, the Moon in the 7th under Jupiter, Saturn in an even house: early marriage', () => {
    expect(r.pace).toBe('early')
    expect(r.prospect.verdict).toBe('likely')
    for (const id of ['moon-ju', 'sa-even', 'dreshkana']) expect(it_.has(id), id).toBe(true)
  })
  it('a male dreshkana counts for a woman, a female one for a man', () => {
    expect(ids(readMarriage({ ...four, subject: 'male' })).has('dreshkana')).toBe(false)
  })
  it('Lagna lord and 7th lord 6–8: quarrels; married life discordant', () => {
    expect(it_.has('shashtashtak')).toBe(true)
    expect(r.harmony.verdict).toBe('discordant')
  })
  it('Venus with the nodes: separation, but no 6th-lord tie, so no legal divorce', () => {
    expect(it_.get('separatists')?.text).toMatch(/no 6th-lord tie/)
  })
  it('Mars in the 8th under Saturn: discord', () => {
    expect(it_.has('ma-8-sa')).toBe(true)
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const c of [one, two, three, four, { ...four, subject: 'male' as const }]) {
      for (const gr of readMarriage(c, 'hi').groups) {
        expect(gr.title).not.toMatch(LATIN_WORD)
        for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
      }
    }
    for (const s of marriageSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const r of s.rows ?? []) { expect(r.term).not.toMatch(LATIN_WORD); expect(r.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    for (const c of [one, two, three, four]) {
      expect(readMarriage(c, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readMarriage(c).groups.map(g => g.items.map(i => i.id)))
    }
    expect(marriageSections('hi').map(s => s.id)).toEqual(marriageSections('en').map(s => s.id))
  })
})
