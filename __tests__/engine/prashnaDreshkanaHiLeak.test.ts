// __tests__/engine/prashnaDreshkanaHiLeak.test.ts
// Dreshkana swarupa (prashna ch. 18): the 36-picture table, the rising
// dreshkana and its lord, and the chapter's theft illustration. Pure data only.

import { describe, expect, it } from 'vitest'
import { DRESHKANAS, dreshkanaIndex, dreshkanaSections, dreshkanaView, readDreshkana, type DreshkanaChart } from '@/lib/engine/prashnaDreshkana'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -SPEED[id] : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// Illustration 1: 8:50 PM, 28 Feb 1996, New Delhi. Theft of money; Virgo 20°22′ rises.
const ill: DreshkanaChart = {
  ascRashi: 6, ascDegree: 150 + m(20, 22), isDay: false, latitude: 28.6,
  grahas: [
    g('Su', 11, m(15, 30)), g('Mo', 3, m(11, 43)), g('Ma', 11, m(16, 35)), g('Me', 10, m(24, 4)),
    g('Ju', 9, m(17, 42), { dignity: 'own' }), g('Ve', 12, m(28, 55), { dignity: 'exalted' }), g('Sa', 12, m(1, 26)), g('Ra', 6, m(24, 6)), g('Ke', 12, m(24, 6)),
  ],
  d9: { Ve: 12 },
}

describe('the 36 pictures', () => {
  it('has 36 entries with ids Ar1 … Pi3, each with a present-day reading', () => {
    expect(DRESHKANAS).toHaveLength(36)
    expect(DRESHKANAS[0].id).toBe('Ar1')
    expect(DRESHKANAS[35].id).toBe('Pi3')
    for (const d of DRESHKANAS) expect(d.now.en.length).toBeGreaterThan(5)
  })
  it('sexes follow the chapter (spot checks)', () => {
    const sex = Object.fromEntries(DRESHKANAS.map(d => [d.id, d.sex]))
    expect(sex.Ar1).toBe('m'); expect(sex.Ar2).toBe('f'); expect(sex.Ge1).toBe('f'); expect(sex.Cn2).toBe('f')
    expect(sex.Vi1).toBe('f'); expect(sex.Vi3).toBe('f'); expect(sex.Sc1).toBe('f'); expect(sex.Sc3).toBe('m')
    expect(sex.Sg2).toBe('f'); expect(sex.Cp2).toBe('f'); expect(sex.Aq2).toBe('f'); expect(sex.Pi2).toBe('f'); expect(sex.Pi3).toBe('m')
    expect(DRESHKANAS.filter(d => d.sex === 'f')).toHaveLength(12)
  })
  it('index and Parashara lords', () => {
    expect(dreshkanaIndex(150 + 20.4)).toBe(17)
    expect(dreshkanaView(0).lord).toBe('Ma')
    expect(dreshkanaView(1).lord).toBe('Su') // Aries II → Leo
    expect(dreshkanaView(2).lord).toBe('Ju') // Aries III → Sagittarius
    expect(dreshkanaView(17).lord).toBe('Ve') // Virgo III → Taurus
  })
  it('each view lists the eight headings it has, sex and kind always', () => {
    for (let i = 0; i < 36; i++) {
      const ids = dreshkanaView(i).rows.map(r => r.id)
      expect(ids[0]).toBe('sex')
      expect(ids).toContain('kind')
      expect(ids[ids.length - 1]).toBe('now')
    }
  })
})

describe('Illustration 1: the theft', () => {
  const r = readDreshkana(ill)
  it('Virgo III rises: a woman in a fine shawl, going to a place of worship', () => {
    expect(r.rising.id).toBe('Vi3')
    expect(r.rising.sex).toBe('f')
    expect(r.rising.rows.find(x => x.id === 'dress')!.text).toContain('shawl')
    expect(r.rising.rows.find(x => x.id === 'doing')!.text).toContain('worship')
  })
  it('the lord is Venus, exalted: a clear picture', () => {
    expect(r.rising.lord).toBe('Ve')
    expect(r.groups.find(x => x.id === 'lord')!.items.some(i => i.id === 'lord-dignity' && i.tone === 'good')).toBe(true)
  })
  it('Rahu sits in the rising dreshkana', () => {
    expect(r.groups.find(x => x.id === 'occupants')!.items.map(i => i.id)).toContain('in-Ra')
  })
  it('the theft engine counts Saturn as neutral, so its sex tally ties and the dreshkana decides: a woman', () => {
    expect(r.theftSex).toBe('unclear')
    expect(r.agree).toBeNull()
    expect(r.groups.find(x => x.id === 'theft')!.items.find(i => i.id === 'sex')!.text).toContain('female')
  })
  it('the chorgraha points to a relation through the houses it rules', () => {
    expect(r.chorgraha).toBe('Ve')
    const rel = r.groups.find(x => x.id === 'theft')!.items.find(i => i.id === 'relation')!.text
    expect(rel).toContain('2nd and 9th')
    expect(rel).toContain('spouse\'s sibling')
  })
})

describe('Hindi', () => {
  it('has no Latin words in any picture, reading or reference', () => {
    for (let i = 0; i < 36; i++) {
      const v = dreshkanaView(i, 'hi')
      expect(v.title).not.toMatch(LATIN_WORD)
      for (const row of v.rows) { expect(row.label).not.toMatch(LATIN_WORD); expect(row.text, `${v.id} ${row.id}`).not.toMatch(LATIN_WORD) }
    }
    const r = readDreshkana(ill, 'hi')
    for (const gr of r.groups) {
      expect(gr.title).not.toMatch(LATIN_WORD)
      for (const it of gr.items) expect(it.text, it.id).not.toMatch(LATIN_WORD)
    }
    for (const s of dreshkanaSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const row of s.rows ?? []) { expect(row.term).not.toMatch(LATIN_WORD); expect(row.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi have the same structure', () => {
    for (let i = 0; i < 36; i++) expect(dreshkanaView(i, 'hi').rows.map(r => r.id)).toEqual(dreshkanaView(i).rows.map(r => r.id))
    expect(readDreshkana(ill, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readDreshkana(ill).groups.map(g => g.items.map(i => i.id)))
    expect(dreshkanaSections('hi').map(s => s.id)).toEqual(dreshkanaSections('en').map(s => s.id))
  })
})
