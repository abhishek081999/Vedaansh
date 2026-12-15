// __tests__/engine/prashnaMissingClassHiLeak.test.ts
// The missing-person class: notes and the class's checks on a chart. Pure data only.

import { describe, expect, it } from 'vitest'
import { missingClassSections, readMissingClass } from '@/lib/engine/prashnaMissingClass'
import type { TravellerChart } from '@/lib/engine/prashnaTraveller'
import type { Dignity, GrahaData, GrahaId, Rashi } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Partial<Record<GrahaId, number>> = { Mo: 13, Me: 1.4, Ve: 1.2, Su: 1, Ma: 0.6, Ju: 0.12, Sa: 0.06, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) =>
  ({ id, rashi, degree, lonSidereal: (rashi - 1) * 30 + degree, speed: SPEED[id] ?? 1, isRetro: false, isCombust: false, dignity: 'neutral' as Dignity, ...extra }) as GrahaData

const BASE = [g('Su', 8, 25), g('Mo', 3, 10), g('Ma', 5, 11), g('Me', 8, 14), g('Ju', 5, 2), g('Ve', 7, 11), g('Sa', 12, 13), g('Ra', 11, 5), g('Ke', 5, 5)]
const chart = (asc: Rashi, ascDeg: number, over: GrahaData[] = [], extra: Partial<TravellerChart> = {}): TravellerChart => {
  const m = new Map(BASE.map(x => [x.id, x]))
  for (const x of over) m.set(x.id, x)
  return { ascRashi: asc, ascDegree: (asc - 1) * 30 + ascDeg, grahas: [...m.values()], ...extra }
}
const ids = (c: TravellerChart) => readMissingClass(c).groups.flatMap(gr => gr.items.map(i => i.id))

describe('missing-person class notes', () => {
  it('Hindi notes carry no English words and match the English shape', () => {
    const en = missingClassSections('en'), hi = missingClassSections('hi')
    expect(hi.length).toBe(en.length)
    for (const s of hi) for (const x of [s.title, s.intro ?? '', ...(s.points ?? []), ...(s.rows ?? []).flatMap(r => [r.term, r.text])]) expect(x).not.toMatch(LATIN_WORD)
  })

  it('every house from the 2nd to the 12th is described', () => {
    expect(missingClassSections().find(s => s.id === 'houses')?.rows?.length).toBe(11)
  })
})

describe('missing-person class checks', () => {
  it('mobility: movable moving, fixed halted, dual split at 15°', () => {
    expect(readMissingClass(chart(1, 10)).state).toBe('moving')
    expect(readMissingClass(chart(2, 10)).state).toBe('halted')
    expect(readMissingClass(chart(3, 10)).state).toBe('transit-halted')
    expect(readMissingClass(chart(3, 20)).state).toBe('transit-moving')
  })

  it('7th lord in the Lagna: comes back on their own', () => {
    // Aries Lagna: Venus rules the 7th.
    expect(ids(chart(1, 10, [g('Ve', 1, 5)]))).toContain('l7-lagna')
  })

  it('Lagna lord in the 3rd in ithasala with a planet in the Lagna: on the road home', () => {
    // Aries Lagna: Mars (Lagna lord) in Gemini 12°, Venus in Aries 9°, faster and behind: a 3–11 ithasala.
    const c = chart(1, 10, [g('Ma', 3, 12), g('Ve', 1, 9), g('Su', 9, 1)])
    expect(ids(c)).toContain('ll-3-9')
  })

  it('movable Lagna with the Moon in the 4th; Jupiter in the 4th returns after work', () => {
    const r = ids(chart(1, 10, [g('Mo', 4, 10), g('Ju', 4, 2)]))
    expect(r).toContain('movable-moon4')
    expect(r).toContain('jv-Ju')
  })

  it('Durdhara and pāpa durdhara around the Moon', () => {
    expect(ids(chart(1, 10, [g('Mo', 6, 10), g('Ju', 5, 2), g('Ve', 7, 11), g('Ma', 9, 1), g('Ke', 11, 5), g('Su', 9, 20), g('Me', 9, 10)]))).toContain('durdhara')
    expect(ids(chart(1, 10, [g('Mo', 6, 10), g('Sa', 5, 2), g('Ma', 7, 11), g('Ju', 9, 2), g('Ve', 9, 11), g('Ke', 11, 5)]))).toContain('papa-durdhara')
  })

  it('a retrograde Lagna lord with the Moon in the Lagna applying to a retrograde planet', () => {
    // Aries Lagna: Mars retrograde in Leo; Moon in Aries 5° applying to retrograde Saturn in Leo 10° (trine).
    const c = chart(1, 10, [g('Ma', 5, 20, { isRetro: true, speed: -0.3 }), g('Mo', 1, 5), g('Sa', 5, 10, { isRetro: true, speed: -0.04 })])
    expect(ids(c)).toContain('retro-ll')
  })

  it('benefics in the 12th: may not come back', () => {
    const r = readMissingClass(chart(1, 10, [g('Ju', 12, 3), g('Sa', 10, 13)]))
    expect(r.groups.find(x => x.id === 'homeAway')?.items.some(i => i.id === 'ben-12')).toBe(true)
  })

  it('Hindi reading carries no English words', () => {
    for (const c of [chart(1, 10, [g('Ve', 1, 5)]), chart(3, 20, [g('Mo', 6, 10), g('Sa', 5, 2), g('Ma', 7, 11)], { relation: 'child' }), chart(2, 4)]) {
      for (const gr of readMissingClass(c, 'hi').groups) for (const x of [gr.title, ...gr.items.map(i => i.text)]) expect(x).not.toMatch(LATIN_WORD)
    }
  })
})
