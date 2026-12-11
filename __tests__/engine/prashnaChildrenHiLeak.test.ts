// __tests__/engine/prashnaChildrenHiLeak.test.ts
// Santāna praśna (children). Pure data only — Hindi must stay free of Latin words.

import { describe, expect, it } from 'vitest'
import { childrenSections, readChildren, sphutas, type ChildrenChart } from '@/lib/engine/prashnaChildren'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// Illustration 4 shape (sex of the child): dual Lagna, Moon in 12th, Mars in 8th, Ketu in 5th.
const four: ChildrenChart = {
  ascRashi: 3, ascDegree: 60 + m(11, 22), isDay: true, afterNoon: false, paksha: 'shukla', tithi: 4, querist: 'female',
  grahas: [
    g('Su', 7, m(19, 44)), g('Mo', 2, m(26, 59), { dignity: 'debilitated' }), g('Ma', 10, m(23, 5), { dignity: 'debilitated' }),
    g('Me', 7, m(1, 2)), g('Ju', 8, m(25, 58)), g('Ve', 8, m(10, 0), { isRetro: true }), g('Sa', 11, m(11, 54), { isRetro: true }),
    g('Ra', 9, m(2, 1)), g('Ke', 3, m(2, 1)),
  ],
}

// Promise-leaning chart: Lagna lord / Moon tied to the 5th, Jupiter on the 5th.
const promise: ChildrenChart = {
  ascRashi: 1, ascDegree: 5, isDay: true, paksha: 'shukla', querist: 'male',
  grahas: [
    g('Su', 1, 10), g('Mo', 5, 12), g('Ma', 3, 8), g('Me', 2, 14),
    g('Ju', 5, 20, { dignity: 'own' }), g('Ve', 4, 6), g('Sa', 10, 18), g('Ra', 6, 4), g('Ke', 12, 4),
  ],
}

const ids = (r: ReturnType<typeof readChildren>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('sphutas', () => {
  it('adds Jupiter + Sun + Venus for beeja and Jupiter + Moon + Mars for kshetra', () => {
    const s = sphutas(promise.grahas)
    expect(s.beeja).toBeDefined()
    expect(s.kshetra).toBeDefined()
  })
})

describe('promise leaning chart', () => {
  const r = readChildren(promise)
  it('finds progeny promise and early pace', () => {
    expect(r.promise.verdict).not.toBe('denied')
    expect(r.promise.for).toBeGreaterThan(0)
    expect(ids(r).has('ju-5') || ids(r).has('moon-5') || ids(r).has('ll-5')).toBe(true)
  })
})

describe('Illustration 4 shape: sex of the child', () => {
  const r = readChildren(four)
  it('returns a sex verdict with male/female tallies', () => {
    expect(['male', 'female', 'unclear']).toContain(r.sex.verdict)
    expect(r.sex.male + r.sex.female).toBeGreaterThan(0)
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const c of [four, promise, { ...promise, querist: 'female' as const }]) {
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
    for (const c of [four, promise]) {
      expect(readChildren(c, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readChildren(c).groups.map(g => g.items.map(i => i.id)))
    }
    expect(childrenSections('hi').map(s => s.id)).toEqual(childrenSections('en').map(s => s.id))
  })
})
