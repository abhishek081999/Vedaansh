// Finance desk, Phase 1: D11, money houses, D2 Hora, wealth and poverty yogas.
// Synthetic charts fix every sign by hand so each rule is checked exactly;
// one real chart checks the whole pipeline end to end.

import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput, Gender } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { D11 } from '@/lib/engine/vargas'
import { buildFinanceChart, type FGraha, type FinanceChartInput } from '@/lib/engine/finance/input'
import { analyzeMoneyHouse } from '@/lib/engine/finance/bhava'
import { analyzeHora } from '@/lib/engine/finance/hora'
import { analyzeFinanceCoreForChart } from '@/lib/engine/finance'
import {
  detectDaridra,
  detectDhanaYoga,
  detectMahabhagya,
  detectMoonYogas,
  detectShakata,
} from '@/lib/engine/finance/yogas'
import { FINANCE_SOURCES } from '@/lib/engine/finance/sources'

/** rashi 1–12 and degree inside the sign → sidereal longitude. */
const at = (rashi: number, deg = 10) => (rashi - 1) * 30 + deg

function chart(asc: number, pos: Record<FGraha, [number, number?]>, extra: Partial<FinanceChartInput> = {}) {
  return buildFinanceChart({
    ascLon: at(asc),
    grahas: (Object.keys(pos) as FGraha[]).map(id => ({ id, lon: at(pos[id][0], pos[id][1] ?? 10) })),
    ...extra,
  })
}

describe('D11 Rudramsha (Rath)', () => {
  it('starts Aries from Aries, Taurus from Pisces, Gemini from Aquarius, Pisces from Taurus', () => {
    expect(D11(at(1, 0))).toBe(1)
    expect(D11(at(2, 0))).toBe(12)
    expect(D11(at(3, 0))).toBe(11)
    expect(D11(at(12, 0))).toBe(2)
  })
  it('runs the eleven parts forward', () => {
    expect(D11(at(1, 29.9))).toBe(11)       // last part of Aries
    expect(D11(at(2, 2.8))).toBe(1)          // second part of Taurus: Pisces → Aries
  })
})

describe('Moon yogas', () => {
  const base: Record<FGraha, [number, number?]> = {
    Su: [6], Mo: [1], Ma: [8], Me: [6, 20], Ju: [3], Ve: [5], Sa: [11], Ra: [4], Ke: [10],
  }

  it('Kemadruma stands when no cancellation applies', () => {
    const [y] = detectMoonYogas(chart(1, base))
    expect(y.id).toBe('kemadruma')
    expect(y.nature).toBe('poverty')
    expect(y.status).toBe('present')
  })

  it('Kemadruma is cancelled by a planet in a kendra from the Lagna', () => {
    const [y] = detectMoonYogas(chart(1, { ...base, Sa: [10] }))
    expect(y.id).toBe('kemadruma')
    expect(y.status).toBe('cancelled')
    expect(y.cancelledBy.map(n => n.id)).toContain('planet-kendra-lagna')
  })

  it('Kemadruma is cancelled when Jupiter aspects the Moon', () => {
    const [y] = detectMoonYogas(chart(1, { ...base, Ju: [5], Ve: [6, 25] }))
    expect(y.cancelledBy.map(n => n.id)).toEqual(['jupiter-aspects-moon'])
  })

  it('a planet 2nd from the Moon is Sunapha, nodes do not count', () => {
    expect(detectMoonYogas(chart(1, { ...base, Ra: [2], Ke: [8] }))[0].id).toBe('kemadruma')
    expect(detectMoonYogas(chart(1, { ...base, Ma: [2] }))[0].id).toBe('sunapha')
    expect(detectMoonYogas(chart(1, { ...base, Ma: [2], Sa: [12] }))[0].id).toBe('durudhura')
  })
})

describe('Dhana yoga', () => {
  it('2nd lord with 9th lord, both strong, is present', () => {
    // Aries Lagna: 2L Venus, 9L Jupiter, together in Pisces (exalted / own)
    const c = chart(1, { Su: [11], Mo: [2], Ma: [3], Me: [11, 20], Ju: [12], Ve: [12], Sa: [10], Ra: [4], Ke: [10] })
    const y = detectDhanaYoga(c)!
    expect(y.status).toBe('present')
    expect(y.links!.some(l => l.a.house === 2 && l.b.house === 9 && l.relation === 'conjunction')).toBe(true)
    expect(y.edition).toBe('classical')
  })

  it('is weak when every link has an afflicted lord', () => {
    // Venus debilitated with Jupiter in Virgo, the 6th
    const c = chart(1, { Su: [5], Mo: [2], Ma: [3], Me: [5, 20], Ju: [6], Ve: [6], Sa: [10], Ra: [4], Ke: [10] })
    const y = detectDhanaYoga(c)!
    expect(y.links).toHaveLength(1)
    expect(y.status).toBe('weak')
    expect(y.weakenedBy.map(n => n.id)).toEqual(expect.arrayContaining(['Ve-debilitated', 'Ve-dusthana', 'Ju-dusthana']))
  })
})

describe('Daridra yoga', () => {
  it('11th lord in the 6th forms it', () => {
    // Aries Lagna: 11L Saturn in Virgo
    const c = chart(1, { Su: [4], Mo: [2], Ma: [3], Me: [4, 20], Ju: [2], Ve: [5], Sa: [6], Ra: [4], Ke: [10] })
    const y = detectDaridra(c)!
    expect(y.status).toBe('present')
    expect(y.houses).toEqual([11, 6])
  })

  it('is cancelled when the lord is in its own sign there', () => {
    // Taurus Lagna: 11L Jupiter in Sagittarius, the 8th, its own sign
    const c = chart(2, { Su: [4], Mo: [2], Ma: [3], Me: [4, 20], Ju: [9], Ve: [5], Sa: [6], Ra: [4], Ke: [10] })
    const y = detectDaridra(c)!
    expect(y.status).toBe('cancelled')
    expect(y.weakenedBy.map(n => n.id)).toContain('viparita')
  })
})

describe('Shakata and Mahabhagya', () => {
  it('Shakata is cancelled when the Moon is in a kendra from the Lagna', () => {
    // Jupiter in Leo, Moon in Capricorn: 6th from Jupiter; Capricorn is the 10th from Aries
    const c = chart(1, { Su: [4], Mo: [10], Ma: [3], Me: [4, 20], Ju: [5], Ve: [5], Sa: [6], Ra: [4], Ke: [10] })
    expect(detectShakata(c)!.status).toBe('cancelled')
  })

  it('Mahabhagya: a man born by day with Lagna, Sun and Moon in odd signs', () => {
    const pos: Record<FGraha, [number, number?]> = { Su: [11], Mo: [3], Ma: [3], Me: [11, 20], Ju: [2], Ve: [12], Sa: [6], Ra: [4], Ke: [10] }
    const male = chart(1, pos, { gender: 'male' as Gender })
    const female = chart(1, pos, { gender: 'female' as Gender })
    expect(detectMahabhagya(male)?.status).toBe('present')
    expect(detectMahabhagya(female)).toBeNull()
  })
})

describe('Money houses', () => {
  it('reads the 11th: lord in a kendra in its own sign, any occupant gains', () => {
    // Aries Lagna: 11L Saturn in Capricorn (10th, own); Mars in Aquarius (the 11th)
    const c = chart(1, { Su: [4], Mo: [2], Ma: [11], Me: [4, 20], Ju: [2], Ve: [5], Sa: [10], Ra: [4], Ke: [10] }, { sav: [28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 32, 28] })
    const h = analyzeMoneyHouse(c, 11)
    const ids = h.factors.map(f => f.id)
    expect(h.lord).toBe('Sa')
    expect(ids).toEqual(expect.arrayContaining(['lord-in-kendra-trikona', 'lord-own', 'occupant-in-11th', 'sav-high']))
    expect(h.band).toBe('strong')
  })

  it('a malefic in a non-upachaya money house counts against it', () => {
    const c = chart(1, { Su: [4], Mo: [2], Ma: [2], Me: [4, 20], Ju: [2], Ve: [5], Sa: [10], Ra: [4], Ke: [10] })
    expect(analyzeMoneyHouse(c, 2).factors.map(f => f.id)).toContain('malefic-occupant')
  })
})

describe('D2 Hora', () => {
  it('places planets in the Sun’s or Moon’s hora and checks where they give results', () => {
    // Sun in Aries 10° → first half of an odd sign → Sun's hora (Leo)
    // Saturn in Aries 20° → Moon's hora (Cancer), where Saturn gives its results
    const c = chart(1, { Su: [1, 10], Mo: [2], Ma: [3], Me: [1, 20], Ju: [2], Ve: [12], Sa: [1, 20], Ra: [4], Ke: [10] })
    const h = analyzeHora(c)
    const p = Object.fromEntries(h.planets.map(x => [x.id, x]))
    expect(p.Su.sign).toBe(5)
    expect(p.Su.comfortable).toBe(true)
    expect(p.Sa.sign).toBe(4)
    expect(p.Sa.comfortable).toBe(true)
    expect(p.Me.prefers).toBe('either')
  })

  it('does not count a planet twice when it rules the 2nd and the 11th (Leo Lagna)', () => {
    const c = chart(5, { Su: [4], Mo: [2], Ma: [3], Me: [4, 20], Ju: [2], Ve: [5], Sa: [6], Ra: [4], Ke: [10] })
    const meFactors = analyzeHora(c).factors.filter(f => f.planets.includes('Me'))
    expect(meFactors).toHaveLength(1)
    expect(meFactors[0].houses).toEqual([2, 11])
  })
})

describe('Real chart', () => {
  let real: ChartOutput
  beforeAll(async () => {
    real = await calculateChart({
      name: 'Aarav',
      birthDate: '1990-05-15',
      birthTime: '10:30',
      utcDate: '1990-05-15',
      utcTime: '05:00:00',
      birthPlace: 'New Delhi',
      latitude: 28.61,
      longitude: 77.21,
      timezone: 'Asia/Kolkata',
      gender: 'male',
    }, 'platinum')
  })

  it('runs the whole core and cites a known source for every finding', () => {
    const core = analyzeFinanceCoreForChart(real)
    expect(core.houses.map(h => h.house)).toEqual([2, 4, 5, 6, 8, 9, 10, 11, 12])
    expect(core.hora.planets).toHaveLength(7)
    expect(core.d11.planets).toHaveLength(9)
    const factors = [...core.houses.flatMap(h => h.factors), ...core.hora.factors, ...core.d11.factors]
    expect(factors.length).toBeGreaterThan(10)
    for (const f of factors) {
      expect(Number.isFinite(f.weight)).toBe(true)
      expect(f.refs.length).toBeGreaterThan(0)
      for (const r of f.refs) expect(FINANCE_SOURCES[r.source]).toBeDefined()
    }
    for (const y of core.yogas) {
      expect(y.formedBy.length).toBeGreaterThan(0)
      expect(y.refs.length).toBeGreaterThan(0)
    }
  })

  it('uses the chart’s Shadbala in rupas for the house lords', () => {
    const core = analyzeFinanceCoreForChart(real)
    const withSb = core.houses.filter(h => h.lordShadbala)
    expect(withSb.length).toBe(9)
    for (const h of withSb) expect(h.lordShadbala!.required).toBeGreaterThan(0)
  })
})
