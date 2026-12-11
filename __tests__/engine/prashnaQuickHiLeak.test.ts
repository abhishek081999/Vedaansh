// __tests__/engine/prashnaQuickHiLeak.test.ts
// Quick / miscellaneous praśna. Pure data — Hindi must stay free of Latin words.

import { describe, expect, it } from 'vitest'
import { quickSections, readQuick, snapshotResult, chandraParts, type QuickChart } from '@/lib/engine/prashnaQuick'
import { ekargalaNaks, isBhadra, nashtaMonthSign } from '@/lib/engine/prashnaQuickExtra'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}

const chart: QuickChart = {
  ascRashi: 1, ascDegree: 10,
  horaLord: 'Ju', horaFrac: 0.4,
  tithi: 4, nakshatra: 1, yoga: 17, karana: 'vishti', vara: 2,
  grahas: [
    g('Su', 1, 12), g('Mo', 4, 8), g('Ma', 5, 14), g('Me', 1, 20),
    g('Ju', 2, 18), g('Ve', 3, 6), g('Sa', 5, 22), g('Ra', 1, 4), g('Ke', 7, 4),
  ],
}

describe('snapshot and moon parts', () => {
  it('resolves M/M/M snapshot and kriya range', () => {
    expect(snapshotResult('M', 'M', 'M')?.n).toBe(1)
    const p = chandraParts((4 - 1) * 30 + 8)
    expect(p.kriya).toBeGreaterThanOrEqual(1)
    expect(p.kriya).toBeLessThanOrEqual(60)
  })
  it('flags rikta tithi and reads snapshot for movable Lagna/Sun', () => {
    const r = readQuick(chart)
    expect(r.timing.score).toBeGreaterThan(0)
    expect(r.snapshot?.n).toBeTruthy()
  })
  it('computes ekargala, bhadra halves, nashta month, and full nashta pointers', () => {
    // Sun 213°12′ → base U.Phalguni (11); Hasta (12) is 2nd from it.
    expect(ekargalaNaks(213 + 12 / 60).has(11)).toBe(true)
    expect(ekargalaNaks(213 + 12 / 60).has(12)).toBe(true)
    expect(isBhadra(8, 0.2)).toBe(true)
    expect(isBhadra(8, 0.7)).toBe(false)
    expect(isBhadra(4, 0.6)).toBe(true)
    expect(nashtaMonthSign('varsha', 6)).toBe(5) // second half → Leo / Shravana
    const r = readQuick({ ...chart, ascDegree: 16 + 20 / 60, tithiFrac: 0.6, dayFrac: 0.4 })
    expect(r.nashta.month).toBeTruthy()
    expect(r.nashta.dayOfMonth).toBeGreaterThan(0)
    expect(r.nashta.ishtkaal).toBeTruthy()
    expect(r.hora?.specialAct).toBeTruthy()
  })
})

describe('Hindi', () => {
  it('has no Latin words in any reading or reference text', () => {
    for (const gr of readQuick(chart, 'hi').groups) {
      expect(gr.title).not.toMatch(LATIN_WORD)
      for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
    }
    for (const s of quickSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    expect(readQuick(chart, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readQuick(chart).groups.map(g => g.items.map(i => i.id)))
    expect(quickSections('hi').map(s => s.id)).toEqual(quickSections('en').map(s => s.id))
  })
})
