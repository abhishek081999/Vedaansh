// __tests__/engine/prashnaProfessionHiLeak.test.ts
// Profession / employment praśna. Pure data — Hindi must stay free of Latin words.

import { describe, expect, it } from 'vitest'
import { professionSections, readProfession, type ProfessionChart } from '@/lib/engine/prashnaProfession'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}

// Fixed Lagna, Lagna lord with 10th, Moon on 11th — leans to getting employment.
const job: ProfessionChart = {
  ascRashi: 2, ascDegree: 40,
  grahas: [
    g('Su', 1, 12), g('Mo', 12, 8), g('Ma', 5, 14), g('Me', 1, 20),
    g('Ju', 2, 18), g('Ve', 3, 6), g('Sa', 5, 22), g('Ra', 7, 4), g('Ke', 1, 4),
  ],
}

const ids = (r: ReturnType<typeof readProfession>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('getting employment', () => {
  const r = readProfession(job)
  it('fixed Lagna and LL–10L link lean toward employment', () => {
    expect(ids(r).has('lagna-fixed')).toBe(true)
    expect(r.getting.for).toBeGreaterThan(0)
    expect(r.typeElement).toBe('airy') // 10th from Taurus = Aquarius
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const gr of readProfession(job, 'hi').groups) {
      expect(gr.title).not.toMatch(LATIN_WORD)
      for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
    }
    for (const s of professionSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const r of s.rows ?? []) { expect(r.term).not.toMatch(LATIN_WORD); expect(r.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    expect(readProfession(job, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readProfession(job).groups.map(g => g.items.map(i => i.id)))
    expect(professionSections('hi').map(s => s.id)).toEqual(professionSections('en').map(s => s.id))
  })
})
