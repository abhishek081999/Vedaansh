// Finance desk, Phase 2: wealth lagnas, Jaimini, Ashtakavarga, KP and the
// six-score snapshot. Synthetic charts fix the inputs by hand; one real chart
// checks the data reaches every module.

import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildFinanceChart, type FGraha, type FinanceChartInput } from '@/lib/engine/finance/input'
import { analyzeWealthLagnas } from '@/lib/engine/finance/lagnas'
import { analyzeJaiminiMoney } from '@/lib/engine/finance/jaimini'
import { analyzeAvMoney } from '@/lib/engine/finance/ashtakavarga'
import { analyzeKpMoney } from '@/lib/engine/finance/kp'
import { analyzeFinance, analyzeFinanceForChart } from '@/lib/engine/finance'
import { SCORE_IDS } from '@/lib/engine/finance/snapshot'
import { FINANCE_SOURCES } from '@/lib/engine/finance/sources'

const at = (rashi: number, deg = 10) => (rashi - 1) * 30 + deg

/** Aries Lagna. Moon waning in Taurus with Jupiter; Saturn in Virgo (Daridra). */
const BASE: Record<FGraha, [number, number?]> = {
  Su: [4], Mo: [2], Ma: [3], Me: [4, 20], Ju: [2], Ve: [5], Sa: [6], Ra: [4], Ke: [10],
}

function input(pos: Partial<Record<FGraha, [number, number?]>> = {}, extra: Partial<FinanceChartInput> = {}): FinanceChartInput {
  const all = { ...BASE, ...pos }
  return {
    ascLon: at(1),
    grahas: (Object.keys(all) as FGraha[]).map(id => ({ id, lon: at(all[id][0], all[id][1] ?? 10) })),
    ...extra,
  }
}
const chart = (pos?: Partial<Record<FGraha, [number, number?]>>, extra?: Partial<FinanceChartInput>) => buildFinanceChart(input(pos, extra))
const SPECIAL = { horaLagna: at(7), induLagna: at(2), sriLagna: at(9), bhriguBindu: at(3) }

describe('Wealth lagnas', () => {
  it('Indu Lagna: a benefic in it gives wealth, its occupants and lord are the money periods', () => {
    const w = analyzeWealthLagnas(chart({}, { special: SPECIAL }))!
    const il = w.lagnas.find(l => l.id === 'IL')!
    expect(il.rashi).toBe(2)
    expect(il.occupants).toEqual(['Mo', 'Ju'])
    const ids = il.factors.map(f => f.id)
    expect(ids).toContain('il-benefic-occupant')     // Jupiter
    expect(ids).toContain('il-exalted-malefic')      // waning Moon, exalted in Taurus
    expect(il.moneyPeriodLords).toEqual(['Mo', 'Ju', 'Ve'])
    expect(il.refs.map(r => r.source)).toContain('phaladeepika')
  })

  it('returns null when the chart has no special lagnas', () => {
    expect(analyzeWealthLagnas(chart())).toBeNull()
  })

  it('reports the Bhrigu Bindu for timing', () => {
    expect(analyzeWealthLagnas(chart({}, { special: SPECIAL }))!.bhriguBindu).toEqual({ lon: at(3), rashi: 3, house: 3 })
  })
})

describe('Jaimini money', () => {
  const ar = { AL: 1 as Rashi, A2: 2 as Rashi, A11: 5 as Rashi, A12: 7 as Rashi, set: 'raw' as const }

  it('reads the 2nd, 11th and 12th from the AL, and A11 / A12', () => {
    const j = analyzeJaiminiMoney(chart({ Sa: [11], Ma: [12] }, { arudhas: ar }))!
    const ids = j.factors.map(f => f.id)
    expect(j.eleventh.occupants).toEqual(['Sa'])
    expect(ids).toEqual(expect.arrayContaining(['al11-malefics', 'al12-malefics', 'al2-benefics', 'al2-malefics', 'a11-well-placed', 'a12-kendra']))
    expect(j.A11.fromAL).toBe(5)
    expect(j.A12.fromAL).toBe(7)
  })

  it('returns null without arudhas', () => {
    expect(analyzeJaiminiMoney(chart())).toBeNull()
  })
})

describe('Ashtakavarga money', () => {
  it('the prosperity rule holds when 11 > 10, 12 < 11 and 1 > 12', () => {
    const av = analyzeAvMoney(chart({}, { sav: [30, 28, 28, 28, 28, 28, 28, 28, 28, 26, 33, 22] }))!
    expect(av.rule.met).toBe('full')
    expect(av.factors.map(f => f.id)).toEqual(['av-prosperity-rule', 'av-income-over-expense'])
  })

  it('fails, and flags expense over income, when the 12th leads', () => {
    const av = analyzeAvMoney(chart({}, { sav: [20, 28, 28, 28, 28, 28, 28, 28, 28, 30, 25, 31] }))!
    expect(av.rule.met).toBe('none')
    expect(av.factors.map(f => f.id)).toEqual(['av-prosperity-failed', 'av-expense-over-income'])
  })

  it('maps signs to houses from the Lagna', () => {
    // Taurus Lagna: the 1st house is SAV index 1
    const c = buildFinanceChart({ ...input(), ascLon: at(2), sav: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] })
    expect(analyzeAvMoney(c)!.savByHouse).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1])
  })
})

describe('KP money', () => {
  const kp = {
    cusps: [
      { house: 2, signLord: 'Ve' as FGraha, starLord: 'Mo' as FGraha, subLord: 'Sa' as FGraha },
      { house: 5, signLord: 'Su' as FGraha, starLord: 'Ke' as FGraha, subLord: 'Me' as FGraha },
      { house: 11, signLord: 'Sa' as FGraha, starLord: 'Ra' as FGraha, subLord: 'Ve' as FGraha },
    ],
    planetSignificators: { Sa: [8, 12], Me: [5, 8, 11], Ve: [2, 11] } as Partial<Record<FGraha, number[]>>,
  }

  it('11th sub-lord on 2/11 promises income; 2nd sub-lord on 8/12 is a drain; 5th on 5/11 and 8 is mixed', () => {
    const k = analyzeKpMoney(chart({}, { kp }))!
    const v = Object.fromEntries(k.cusps.map(c => [c.house, c.verdict]))
    expect(v).toEqual({ 2: 'denied', 5: 'mixed', 11: 'promised' })
    expect(k.income).toBe('promised')
    expect(k.speculation).toBe('mixed')
    // Speculation does not move the income band
    expect(k.factors.find(f => f.id.startsWith('kp-5-'))!.weight).toBe(0)
  })
})

describe('Snapshot', () => {
  it('gives six scores, each traceable to cited factors', () => {
    const a = analyzeFinance(input({}, { special: SPECIAL, sav: [30, 28, 28, 28, 28, 28, 28, 28, 28, 26, 33, 22] }))
    expect(a.snapshot.map(s => s.id)).toEqual(SCORE_IDS)
    for (const s of a.snapshot) {
      expect(s.headline.length).toBeGreaterThan(10)
      expect(Math.round(s.factors.reduce((t, f) => t + f.weight, 0) * 100) / 100).toBe(s.score)
      for (const f of s.factors) {
        expect(f.from).toBeTruthy()
        expect(f.refs.every(r => FINANCE_SOURCES[r.source])).toBe(true)
      }
      for (const f of s.up) expect(f.weight).toBeGreaterThan(0)
      for (const f of s.down) expect(f.weight).toBeLessThan(0)
    }
  })

  it('Daridra and a fallen 11th lord drag protection down to weak', () => {
    const a = analyzeFinance(input())
    const p = a.snapshot.find(s => s.id === 'protection')!
    expect(p.factors.map(f => f.id)).toEqual(expect.arrayContaining(['yoga-daridra', 'lord-in-dusthana']))
    expect(p.band).toBe('weak')
  })

  it('a cancelled poverty yoga does not count', () => {
    // Moon in Capricorn, 6th from Jupiter in Leo: Shakata, cancelled (Moon in a kendra)
    const a = analyzeFinance(input({ Mo: [10], Ju: [5], Sa: [10] }))
    expect(a.yogas.find(y => y.id === 'shakata')?.status).toBe('cancelled')
    expect(a.snapshot.find(s => s.id === 'protection')!.factors.map(f => f.id)).not.toContain('yoga-shakata')
  })
})

describe('Real chart', () => {
  let real: ChartOutput
  beforeAll(async () => {
    real = await calculateChart({
      name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
      birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
    }, 'platinum')
  })

  it('feeds every Phase 2 module from ChartOutput', () => {
    const a = analyzeFinanceForChart(real)
    expect(a.lagnas!.lagnas.map(l => l.id)).toEqual(['IL', 'HL', 'SL'])
    expect(a.jaimini!.set).toBe('bphs')
    expect(a.av!.savByHouse.reduce((s, n) => s + n, 0)).toBe(337)
    expect(a.av!.jupiter).toBeDefined()
    expect(a.kp!.cusps.map(c => c.house)).toEqual([2, 5, 6, 8, 11, 12])
    expect(a.snapshot).toHaveLength(6)
  })
})
