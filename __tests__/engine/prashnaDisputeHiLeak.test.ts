// __tests__/engine/prashnaDisputeHiLeak.test.ts
// Fights / disputes / litigations praśna. Pure data — Hindi must stay free of Latin words.

import { describe, expect, it } from 'vitest'
import { disputeSections, readDispute, type DisputeChart } from '@/lib/engine/prashnaDispute'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}

// Fixed Lagna, malefic in Lagna, benefic in 7th — leans to querist win.
const fight: DisputeChart = {
  ascRashi: 2, ascDegree: 10,
  grahas: [
    g('Su', 2, 12), g('Mo', 5, 8), g('Ma', 2, 14), g('Me', 1, 20),
    g('Ju', 8, 18), g('Ve', 3, 6), g('Sa', 5, 22), g('Ra', 7, 4), g('Ke', 1, 4),
  ],
}

const ids = (r: ReturnType<typeof readDispute>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('stance and winner', () => {
  const r = readDispute(fight)
  it('malefic in Lagna + benefic in 7th lean toward querist', () => {
    expect(ids(r).has('mal1-ben7')).toBe(true)
    expect(r.winner.for).toBeGreaterThan(0)
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const gr of readDispute(fight, 'hi').groups) {
      expect(gr.title).not.toMatch(LATIN_WORD)
      for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
    }
    for (const s of disputeSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const r of s.rows ?? []) { expect(r.term).not.toMatch(LATIN_WORD); expect(r.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    expect(readDispute(fight, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readDispute(fight).groups.map(g => g.items.map(i => i.id)))
    expect(disputeSections('hi').map(s => s.id)).toEqual(disputeSections('en').map(s => s.id))
  })
})
