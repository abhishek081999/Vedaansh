// __tests__/engine/prashnaMiscHiLeak.test.ts
// Miscellaneous Prashnas. Pure data — Hindi must stay free of Latin words.

import { describe, expect, it } from 'vitest'
import { miscSections, readMisc, type MiscChart } from '@/lib/engine/prashnaMisc'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}

const chart: MiscChart = {
  ascRashi: 1, ascDegree: 12,
  vara: 2, tithi: 5, nakshatra: 17,
  travelDir: 'E', rumourKind: 'favourable', bodyTouch: 'head',
  grahas: [
    g('Su', 1, 12), g('Mo', 4, 8), g('Ma', 1, 14), g('Me', 1, 20),
    g('Ju', 2, 18, { isRetro: true }), g('Ve', 3, 6), g('Sa', 5, 22), g('Ra', 7, 4), g('Ke', 1, 4),
  ],
}

describe('misc live', () => {
  it('reads travel, prison, birth and method pointers', () => {
    const r = readMisc({
      ...chart,
      karana: 'vishti',
      birthNak: 0,
      dayPartFrac: 0.1,
      dayPartIsDay: true,
      mandiLon: 10,
    })
    expect(r.groups.length).toBeGreaterThan(5)
    expect(r.birth.janmaNak).not.toBeNull()
    expect(r.method.planet).toBeTruthy()
    expect(r.travel.willGo).toBeTruthy()
    expect(r.deva.wrath).toBeTruthy()
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const gr of readMisc(chart, 'hi').groups) {
      expect(gr.title).not.toMatch(LATIN_WORD)
      for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
    }
    for (const s of miscSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    expect(readMisc(chart, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readMisc(chart).groups.map(g => g.items.map(i => i.id)))
    expect(miscSections('hi').map(s => s.id)).toEqual(miscSections('en').map(s => s.id))
  })
})
