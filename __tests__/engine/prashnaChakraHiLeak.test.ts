// __tests__/engine/prashnaChakraHiLeak.test.ts
// Chakras in prashna (ch. 15): Sarvatobhadra layout and vedha by motion,
// Surya and Chandra Kalanal counts, Sanghat lines, and the Kot illustration.
// Pure data only.

import { describe, expect, it } from 'vitest'
import {
  anshswaraTable, buildSbc, chakraSections, chandraZone, firstSyllable, readChakras, sanghatNakPartners, sanghatRashiPartners,
  sbcStarCell, sbcVedha, suryaZone, syllableStar, tithiGroupOf, vedhaDirs, type ChakraChart,
} from '@/lib/engine/prashnaChakra'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 0.96, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: 0.05, Ke: 0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -SPEED[id] : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// Illustration: 7:20 PM, 27 Aug 1994, New Delhi. A girl missing at a river.
const ill: ChakraChart = {
  ascRashi: 11, ascDegree: 300 + m(23, 6),
  grahas: [
    g('Su', 5, m(13, 17)), g('Mo', 1, m(21, 48)), g('Ma', 3, m(13, 11)), g('Me', 5, m(23, 41)),
    g('Ju', 7, m(15, 21)), g('Ve', 6, m(26, 15)), g('Sa', 11, m(15, 37), { isRetro: true }), g('Ra', 7, m(21, 53)), g('Ke', 1, m(21, 53)),
  ],
}

describe('Sarvatobhadra', () => {
  it('lays the 28 stars round the edge, Krittika top-left, corners for vowels', () => {
    const grid = buildSbc()
    expect(sbcStarCell(2)).toEqual([0, 1])
    expect(sbcStarCell(8)).toEqual([0, 7])
    expect(sbcStarCell(9)).toEqual([1, 8])
    expect(sbcStarCell(21)).toEqual([8, 2]) // Abhijit
    expect(sbcStarCell(0)).toEqual([2, 0])
    expect(sbcStarCell(1)).toEqual([1, 0])
    const cells = new Set(Array.from({ length: 28 }, (_, k) => sbcStarCell(k).join(',')))
    expect(cells.size).toBe(28)
    for (const k of ['0,0', '0,8', '8,0', '8,8']) expect(cells.has(k)).toBe(false)
    expect(grid[4][4].tithi).toBe('purna')
    expect(grid[3][2].rashi).toBe(1)
  })
  it('front vedha strikes only the star across; diagonals run the whole line', () => {
    expect(sbcVedha(2, ['front'])).toEqual([{ key: '8,1', dir: 'front' }]) // Krittika → Shravana
    const fwd = sbcVedha(2, ['forward']).map(h => h.key)
    expect(fwd[0]).toBe('1,2')
    expect(fwd.at(-1)).toBe('7,8')
  })
  it('motion picks the direction; Sun, Moon and the nodes strike all three ways', () => {
    expect(vedhaDirs(g('Su', 1, 1))).toHaveLength(3)
    expect(vedhaDirs(g('Ra', 1, 1))).toHaveLength(3)
    expect(vedhaDirs(g('Sa', 1, 1, { isRetro: true }))).toEqual(['backward'])
    expect(vedhaDirs(g('Me', 1, 1, { speed: 1.9 }))).toEqual(['forward'])
    expect(vedhaDirs(g('Ju', 1, 1, { speed: 0.07 }))).toEqual(['front'])
  })
  it('tithi groups and syllables', () => {
    expect(tithiGroupOf(1)).toBe('nanda')
    expect(tithiGroupOf(14)).toBe('rikta')
    expect(tithiGroupOf(30)).toBe('purna')
    expect(firstSyllable('राम')).toBe('रा')
    expect(syllableStar('चू')).toEqual({ star28: 0, pada: 1 })
    expect(syllableStar('जू')?.star28).toBe(21) // Abhijit
    expect(syllableStar('रा')?.star28).toBe(13) // Chitra
  })
})

describe('Kalanal', () => {
  it('Surya zones by count', () => {
    expect([28, 1, 2].map(suryaZone)).toEqual(['base', 'base', 'base'])
    expect([10, 20].map(suryaZone)).toEqual(['horn', 'horn'])
    expect(suryaZone(15)).toBe('trident')
    expect(suryaZone(5)).toBe('gain')
    expect(suryaZone(25)).toBe('gain')
  })
  it('Chandra: 12 on tridents, 8 inside, 8 outside', () => {
    const z = Array.from({ length: 28 }, (_, i) => chandraZone(i + 1))
    expect(z.filter(x => x === 'trident')).toHaveLength(12)
    expect(z.filter(x => x === 'inner')).toHaveLength(8)
    expect(z.filter(x => x === 'outer')).toHaveLength(8)
    expect([1, 8, 15, 22].every(n => chandraZone(n) === 'trident')).toBe(true)
  })
  it('the chapter\'s example: Moon in Jyeshtha, Lagna in Uttara Ashadha gives gains', () => {
    const r = readChakras({ ascRashi: 10, ascDegree: 270 + 1, grahas: [g('Mo', 8, 20), g('Su', 1, 5)] })
    expect(r.chandra.points[0].count).toBe(4)
    expect(r.chandra.points[0].zone).toBe('inner')
    expect(r.chandra.points[0].tone).toBe('good')
  })
})

describe('Rahu Kalanal and Anshswara', () => {
  it('Rahu Kalanal counts from Rahu\'s star on the Surya layout', () => {
    const r = readChakras(ill)
    expect(r.rahu.start28).toBe(15) // Vishakha
    const lp = r.rahu.points[0]
    expect(lp.count).toBe(((25 - 15 + 28) % 28) + 1)
    expect(lp.zone).toBe(suryaZone(lp.count))
  })
  it('the pada table has 28 stars, four syllables each, Abhijit as in the chapter', () => {
    const t = anshswaraTable()
    expect(t).toHaveLength(28)
    for (const row of t) expect(row.syllables).toHaveLength(4)
    expect(t[21].syllables).toEqual(['जु', 'जे', 'जो', 'खा'])
    expect(t[0].syllables[0]).toBe('चू')
  })
})

describe('Sanghat', () => {
  it('sign triangles are symmetric', () => {
    for (let s = 1; s <= 12; s++) for (const p of sanghatRashiPartners(s as 1)) expect(sanghatRashiPartners(p)).toContain(s)
    expect(sanghatRashiPartners(1).sort((a, b) => a - b)).toEqual([8, 12])
  })
  it('star lines are symmetric and stay off the star\'s own side', () => {
    for (let n = 0; n < 27; n++) {
      const ps = sanghatNakPartners(n)
      expect(ps.length).toBe(2)
      for (const p of ps) expect(sanghatNakPartners(p)).toContain(n)
    }
  })
})

describe('Kot: the missing girl', () => {
  const r = readChakras(ill)
  const at = (id: string) => r.kot.placed.find(p => p.id === id)!
  it('counts from the Moon in Bharani', () => {
    expect(r.moon28).toBe(1)
    expect(r.kot.janma28).toBe(1)
  })
  it('Mars, Saturn, Mercury and the Lagna are inside; the Sun is on the wall moving in', () => {
    for (const id of ['Ma', 'Sa', 'Me', 'La']) expect(at(id).zone).toBe('middle')
    expect(at('La').star28).toBe(25) // Purva Bhadrapada
    expect(at('Su').zone).toBe('wall')
    expect(at('Su').path).toBe('entering')
  })
  it('Jupiter and Venus are leaving the fort; it is broken', () => {
    for (const id of ['Ju', 'Ve']) expect(at(id).path).toBe('exiting')
    expect(at('Ju').zone).toBe('outer')
    expect(at('Ve').zone).toBe('wall')
    expect(at('Ke').zone).toBe('outer') // by longitude, Bharani
    expect(r.kot.danger).toBe('grave')
  })
  it('Mercury inside rules the 8th, so it does not defend; retrograde Saturn still counts inside', () => {
    const ids = r.kot.items.map(i => i.id)
    expect(ids).toContain('mid-8l')
    expect(r.kot.items.find(i => i.id === 'mid-8l')!.text).toContain('Mercury')
    expect(ids).toContain('mid-retro')
  })
})

describe('Hindi', () => {
  it('no Latin words leak into the Hindi reading or notes', () => {
    const r = readChakras({ ...ill, nameSyllable: 'रा', spokenSyllable: 'क्या' }, 'hi')
    const texts = [
      ...r.sbc.items, ...r.surya.items, ...r.rahu.items, ...r.chandra.items, ...r.sanghatRashi.items, ...r.sanghatNak.items, ...r.kot.items,
    ].map(i => i.text)
    texts.push(...r.sbc.grid.flat().flatMap(c => [c.label, c.sub ?? '']))
    texts.push(...anshswaraTable('hi').map(x => x.name))
    texts.push(...chakraSections('hi').flatMap(s => [s.title, ...s.points]))
    for (const tx of texts) expect(tx, tx).not.toMatch(LATIN_WORD)
  })
  it('English reading reads the RANTS points once a spoken sound is given', () => {
    const r = readChakras({ ...ill, spokenSyllable: 'क्या' })
    expect(r.sbc.targets.map(x => x.id)).toEqual(expect.arrayContaining(['rashi', 'akshar', 'lagna-nak', 'moon-nak', 'tithi', 'swara']))
  })
})
