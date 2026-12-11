// __tests__/engine/prashnaKarmaHiLeak.test.ts
// Karma / evil-spirit praśna. Pure data — Hindi must stay free of Latin words.

import { describe, expect, it } from 'vitest'
import { karmaSections, readKarma, type KarmaChart } from '@/lib/engine/prashnaKarma'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}

// Benefics in dusthanas, malefics in kendras — leans to evil past karmas. Mandi in 5th.
const chart: KarmaChart = {
  ascRashi: 1, ascDegree: 12,
  mandiLon: (5 - 1) * 30 + 8,
  grahas: [
    g('Su', 1, 10), g('Mo', 4, 8), g('Ma', 1, 18), g('Me', 6, 14),
    g('Ju', 8, 12), g('Ve', 12, 6), g('Sa', 5, 20), g('Ra', 7, 4), g('Ke', 1, 4),
  ],
}

const ids = (r: ReturnType<typeof readKarma>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('evil past and preta', () => {
  const r = readKarma(chart)
  it('marks evil past from Lagna pattern and Mandi in trikona', () => {
    expect(ids(r).has('evil-lagna')).toBe(true)
    expect(ids(r).has('mandi-place')).toBe(true)
    expect(r.pastKarma === 'evil' || r.pastKarma === 'mixed').toBe(true)
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const gr of readKarma(chart, 'hi').groups) {
      expect(gr.title).not.toMatch(LATIN_WORD)
      for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
    }
    for (const s of karmaSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const r of s.rows ?? []) { expect(r.term).not.toMatch(LATIN_WORD); expect(r.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    expect(readKarma(chart, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readKarma(chart).groups.map(g => g.items.map(i => i.id)))
    expect(karmaSections('hi').map(s => s.id)).toEqual(karmaSections('en').map(s => s.id))
  })
})
