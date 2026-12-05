// Regression tests for Krishneeyam rule logic: aspects, benefic/malefic
// classification, Moon yogas, Trimsamsha, Moon navamsa, marriage and
// pregnancy scoring. Pure engine only (no DB / Redis / auth imports).

import { describe, expect, it } from 'vitest'
import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import {
  analyzeDhathuMoolaJeeva,
  analyzeMoonYogas,
  hasAspect,
  isBenefic,
  isMalefic,
  runKrishneeyamPrashna,
  type KrishneeyamInput,
  type PrashnaCategory,
} from '@/lib/engine/krishneeyam'

function graha(id: GrahaId, rashi: number, degree = 10, extra: Partial<GrahaData> = {}): GrahaData {
  return {
    id, name: id, rashi: rashi as Rashi, degree,
    lonSidereal: (rashi - 1) * 30 + degree, lonTropical: (rashi - 1) * 30 + degree, totalDegree: (rashi - 1) * 30 + degree,
    latitude: 0, speed: 1, isRetro: false, isCombust: false, dignity: 'neutral',
    ...extra,
  } as GrahaData
}

/** Full nine-graha chart; anything not placed goes to Taurus. */
function chart(placed: Partial<Record<GrahaId, [number, number?]>>): GrahaData[] {
  const ids: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
  return ids.map(id => graha(id, placed[id]?.[0] ?? 2, placed[id]?.[1] ?? 10))
}

function input(grahas: GrahaData[], category: PrashnaCategory, lagnaRashi = 1, lagnaSignDegree = 10): KrishneeyamInput {
  const sun = grahas.find(g => g.id === 'Su')!
  const moon = grahas.find(g => g.id === 'Mo')!
  return {
    lagnaRashi: lagnaRashi as Rashi, lagnaDegreeFull: (lagnaRashi - 1) * 30 + lagnaSignDegree, lagnaSignDegree,
    sunRashi: sun.rashi, sunDegreeFull: sun.totalDegree, moonRashi: moon.rashi, moonDegreeFull: moon.totalDegree,
    moonDignity: 'neutral', moonIsRetro: false, moonIsCombust: false, grahas,
    tithiNumber: 5, tithiPaksha: 'shukla', varaDayNumber: 1, nakshatraIndex: 0,
    aroodhaRashi: null, category,
  }
}

describe('hasAspect', () => {
  it('Mars aspects the 4th, 7th and 8th signs from itself', () => {
    const mars = graha('Ma', 1)
    expect([4, 7, 8].map(s => hasAspect(mars, s))).toEqual([true, true, true])
    expect([6, 10, 5].map(s => hasAspect(mars, s))).toEqual([false, false, false])
  })

  it('Saturn aspects the 3rd, 7th and 10th signs from itself', () => {
    const saturn = graha('Sa', 1)
    expect([3, 7, 10].map(s => hasAspect(saturn, s))).toEqual([true, true, true])
    expect([11, 4].map(s => hasAspect(saturn, s))).toEqual([false, false])
  })

  it('Jupiter aspects the 5th, 7th and 9th signs from itself', () => {
    const jupiter = graha('Ju', 3)
    expect([7, 9, 11].map(s => hasAspect(jupiter, s))).toEqual([true, true, true])
  })
})

describe('benefic / malefic classification', () => {
  it('outer planets are neither benefic nor malefic', () => {
    for (const id of ['Ur', 'Ne', 'Pl'] as GrahaId[]) {
      expect(isBenefic(id)).toBe(false)
      expect(isMalefic(id)).toBe(false)
    }
  })

  it('combust Mercury and a weak Moon are not benefic', () => {
    expect(isBenefic('Me', true)).toBe(false)
    expect(isBenefic('Me', false)).toBe(true)
    expect(isBenefic('Mo', false, 'debilitated')).toBe(false)
    expect(isMalefic('Mo', false, 'debilitated')).toBe(true)
  })
})

describe('malefic Dhurudhura yoga', () => {
  // Lagna Aries. Moon in Cancer, Saturn 2nd and Mars 12th from Moon, Rahu in the 8th.
  const grahas = chart({ Mo: [4], Sa: [5], Ma: [3], Ra: [8], Ke: [2], Su: [1], Ju: [1], Ve: [1], Me: [1] })

  it('is flagged by analyzeMoonYogas', () => {
    const y = analyzeMoonYogas(grahas, 4, 1)
    expect(y.malefic).toBe(true)
  })

  it('is scored and exposed on the result', () => {
    const r = runKrishneeyamPrashna(input(grahas, 'general'))
    expect(r.moonYoga.malefic).toBe(true)
    expect(r.rules).toContain(r.moonYoga.result)
  })
})

describe('Trimsamsha aspectors', () => {
  it('uses the aspecting planet’s own degree', () => {
    // Lagna Aries 20° (Mercury slice); Mars in Libra 3° (its own slice) aspects Aries.
    const grahas = chart({ Ma: [7, 3], Mo: [2], Su: [2] })
    const r = runKrishneeyamPrashna(input(grahas, 'general', 1, 20))
    expect(r.trimsamshaTopics.some(t => t.includes('Ma aspects from own Trimsamsha'))).toBe(true)
  })
})

describe('Moon navamsa yoni', () => {
  it('reads the Moon’s D9 sign, not its D1 sign', () => {
    // Moon at Aries 1° → D9 Aries (male movable → Dhathu);
    // Moon at Aries 28° → D9 Sagittarius (male dual → Jeeva).
    const early = analyzeDhathuMoolaJeeva(1, 10, chart({ Mo: [1, 1] }), 1)
    const late = analyzeDhathuMoolaJeeva(1, 10, chart({ Mo: [1, 28] }), 1)
    expect(early.yoni).toBe('Dhathu (Metal)')
    expect(late.yoni).toBe('Jeeva (Creature)')
  })
})

describe('marriage: Moon in Lagna aspected by the Sun', () => {
  it('keeps the "by force" reading', () => {
    const grahas = chart({ Mo: [1], Su: [7] })
    const r = runKrishneeyamPrashna(input(grahas, 'marriage'))
    expect(r.relationship?.nature.startsWith('Man engaged lady by force')).toBe(true)
  })
})

describe('pregnancy: Ketu + Venus in Lagna', () => {
  it('scores the combination once', () => {
    const grahas = chart({ Ke: [1], Ve: [1], Mo: [2] })
    const r = runKrishneeyamPrashna(input(grahas, 'pregnancy'))
    expect(r.rules.filter(x => x.startsWith('[Ch21:7] Ketu + Moon/Venus'))).toHaveLength(1)
    expect(r.rules.some(x => x.startsWith('[Ch21:10]'))).toBe(false)
    expect(r.details.some(x => x.startsWith('[Ch21:10]'))).toBe(true)
  })
})
