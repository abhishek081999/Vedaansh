// __tests__/engine/prashnaTajikaGuideHiLeak.test.ts
// How-to-read guidance for the Tajika yogas of a praśna chart. Pure data only.

import { describe, expect, it } from 'vitest'
import { daysToSignEnd, prashnaClassRules, readTajikaHit, ruledHouses, sahamCheck, tajikaYogaGuide, type TajikaGuideChart } from '@/lib/engine/prashnaTajikaGuide'
import type { TajikaYogaHit } from '@/lib/engine/tajika'
import type { Dignity, GrahaData, GrahaId, Rashi } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Partial<Record<GrahaId, number>> = { Mo: 13, Me: 1.4, Ve: 1.2, Su: 1, Ma: 0.6, Ju: 0.12, Sa: 0.06, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) =>
  ({ id, rashi, degree, lonSidereal: (rashi - 1) * 30 + degree, speed: SPEED[id] ?? 1, isRetro: false, isCombust: false, dignity: 'neutral' as Dignity, ...extra }) as GrahaData

const grahas = (over: GrahaData[] = []): Record<string, GrahaData> => {
  const base = [g('Su', 2, 5), g('Mo', 8, 20), g('Ma', 5, 10), g('Me', 2, 20), g('Ju', 9, 2), g('Ve', 4, 25), g('Sa', 9, 14), g('Ra', 6, 3), g('Ke', 12, 3)]
  const out: Record<string, GrahaData> = {}
  for (const x of [...base, ...over]) out[x.id] = x
  return out
}
const chart = (over: GrahaData[] = [], band?: TajikaGuideChart['band']): TajikaGuideChart => ({ grahas: grahas(over), ascRashi: 1 as Rashi, band })

describe('tajika yoga guide', () => {
  it('explains every yoga the engine can find', () => {
    const ids = tajikaYogaGuide().map(x => x.id)
    for (const id of ['ithasala', 'ishrafa', 'manau', 'duphali-kuttha', 'dutthottha-davira', 'tambira', 'yamaya', 'radda', 'kamboola']) expect(ids).toContain(id)
  })

  it('Hindi guide, rules and saham checks carry no English words', () => {
    for (const e of tajikaYogaGuide('hi')) for (const x of [e.name, e.means, ...e.check, e.classNote ?? '']) expect(x).not.toMatch(LATIN_WORD)
    for (const r of prashnaClassRules('hi')) for (const x of [r.title, ...r.points]) expect(x).not.toMatch(LATIN_WORD)
    for (const id of ['punya', 'pitri', 'mrityu', 'vivaha'] as const) expect(sahamCheck(id, 'hi')).not.toMatch(LATIN_WORD)
  })
})

describe('chart-specific pointers', () => {
  it('lordship of the planet that cuts in Manau, and whether a benefic saves it', () => {
    // Aries lagna: Mars rules the 1st and 8th.
    expect(ruledHouses(chart(), 'Ma')).toEqual([1, 8])
    const hit: TajikaYogaHit = { id: 'manau', planets: ['Ve', 'Sa', 'Ma'] }
    const en = readTajikaHit(hit, chart())
    expect(en[0]).toMatch(/rules the 1st and 8th/)
    expect(readTajikaHit(hit, chart(), 'hi').join(' ')).not.toMatch(LATIN_WORD)
  })

  it('a helper in the 11th opens the network channel; weak help stops at an introduction', () => {
    const hit: TajikaYogaHit = { id: 'dutthottha-davira', planets: ['Ve', 'Sa', 'Ju'] }
    const c = chart([g('Ju', 11, 2)], id => (id === 'Ju' ? 'weak' : 'middling'))
    const r = readTajikaHit(hit, c)
    expect(r[0]).toMatch(/network/)
    expect(r[1]).toMatch(/introduction/)
  })

  it('Kamboola reads the paksha and the Moon’s last degrees', () => {
    const hit: TajikaYogaHit = { id: 'kamboola', planets: ['Ve', 'Sa', 'Mo', 'Sa'], grade: 'madhyama' }
    // Sun Taurus 5°, Moon Scorpio 28°: elongation 203°, Krishna paksha, bright.
    const r = readTajikaHit(hit, chart([g('Mo', 8, 28)]))
    expect(r[0]).toMatch(/Kṛṣṇa/)
    expect(r[0]).toMatch(/bright/)
    expect(r.some(x => /last degrees/.test(x))).toBe(true)
    expect(readTajikaHit(hit, chart([g('Mo', 8, 28)]), 'hi').join(' ')).not.toMatch(LATIN_WORD)
  })

  it('days to the end of the sign for a direct planet only', () => {
    expect(daysToSignEnd(g('Mo', 1, 17))).toBe(1)
    expect(daysToSignEnd(g('Sa', 1, 17, { speed: -0.03 }))).toBeNull()
  })
})
