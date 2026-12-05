// Finance desk, Phase 3: dhana-dasha timeline, money windows, the Varshaphal year.
// Synthetic charts, dashas and skies fix the inputs by hand; real charts check
// the ephemeris sampler and the annual chart reading.

import { describe, it, expect } from 'vitest'
import type { DashaNode, Rashi } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildFinanceChart, type FGraha, type FinanceChartInput } from '@/lib/engine/finance/input'
import { buildMoneyTimeline, dhanaPlanetScores } from '@/lib/engine/finance/timeline'
import { scanMoneyWindows } from '@/lib/engine/finance/windows'
import { sampleMonthlySky, type SkyPlanet, type SkySample } from '@/lib/engine/finance/sky'
import { analyzeMoneyYear } from '@/lib/engine/finance/varsha'
import { analyzeFinanceForChart } from '@/lib/engine/finance'
import { getMunthaRashi } from '@/lib/engine/tajika'

const at = (rashi: number, deg = 10) => (rashi - 1) * 30 + deg

/** Aries Lagna, Moon in Aries. 2L Venus exalted in Pisces, 11L Saturn in Capricorn. */
const NATAL: Record<FGraha, [number, number?]> = {
  Su: [1], Mo: [1, 20], Ma: [3], Me: [1, 25], Ju: [5], Ve: [12], Sa: [10], Ra: [4], Ke: [10],
}
function input(pos: Partial<Record<FGraha, [number, number?]>> = {}, extra: Partial<FinanceChartInput> = {}): FinanceChartInput {
  const all = { ...NATAL, ...pos }
  return { ascLon: at(1), grahas: (Object.keys(all) as FGraha[]).map(id => ({ id, lon: at(all[id][0], all[id][1] ?? 10) })), ...extra }
}
const chart = (pos?: Partial<Record<FGraha, [number, number?]>>, extra?: Partial<FinanceChartInput>) => buildFinanceChart(input(pos, extra))

function node(lord: string, start: string, end: string, level: number, children: DashaNode[] = []): DashaNode {
  const s = new Date(start), e = new Date(end)
  return { lord, start: s, end: e, durationMs: e.getTime() - s.getTime(), level, isCurrent: false, children }
}

function sample(month: string, signs: Record<SkyPlanet, number>, deg = 10): SkySample {
  return {
    month,
    date: `${month}-15`,
    pos: Object.fromEntries((Object.keys(signs) as SkyPlanet[]).map(id => [id, { lon: at(signs[id], deg), isRetro: id === 'Ra' || id === 'Ke' }])) as SkySample['pos'],
  }
}

describe('Dhana score of a planet', () => {
  it('counts what it rules, where it sits and its dignity', () => {
    const p = dhanaPlanetScores(chart(), [], null)
    const ids = p.Ve.factors.map(f => f.id)
    expect(ids).toContain('rules-2')
    expect(ids).toContain('dignity-strong')       // exalted in Pisces
    expect(ids).not.toContain('placed-dusthana')  // exalted in the 12th is protected
    expect(p.Sa.factors.map(f => f.id)).toEqual(expect.arrayContaining(['rules-11', 'placed-kendra-trikona']))
  })

  it('a node acts for its dispositor at half strength', () => {
    const p = dhanaPlanetScores(chart({ Ra: [2], Ke: [8] }), [], null)
    const rules = p.Ra.factors.find(f => f.id === 'rules-2')!
    expect(rules.weight).toBe(1)                   // half of the 2nd lord's 2
    expect(p.Ra.factors.map(f => f.id)).toContain('placed-money-house')
  })
})

describe('Money timeline', () => {
  const vim = [node('Ve', '2026-01-01', '2046-01-01', 1, [
    node('Ve', '2026-01-01', '2029-01-01', 2),
    node('Ju', '2029-01-01', '2032-01-01', 2),
    node('Ma', '2032-01-01', '2046-01-01', 2),
  ])]
  const yogini = [node('Mo', '2020-01-01', '2040-01-01', 1, [node('Ve', '2020-01-01', '2040-01-01', 2)])]
  const chara = [node('Ta', '2020-01-01', '2040-01-01', 1)]

  it('scores each antardasha with both lords and their relation', () => {
    const t = buildMoneyTimeline(chart(), [], null, { vimshottari: vim, yogini, chara }, { now: new Date('2027-01-01') })
    expect(t.periods.map(p => `${p.md}-${p.ad}`)).toEqual(['Ve-Ve', 'Ve-Ju', 'Ve-Ma'])
    // Jupiter in Leo is 6th from Venus in Pisces; Mars in Gemini is 4th
    expect(t.periods[1].factors.map(f => f.id)).toContain('ad-dusthana-from-md')
    expect(t.periods[2].factors.map(f => f.id)).toContain('ad-kendra-trikona-from-md')
    expect(t.periods[1].factors.some(f => f.id.startsWith('md-'))).toBe(true)
  })

  it('marks the current period and checks Yogini and Chara beside it', () => {
    const t = buildMoneyTimeline(chart(), [], null, { vimshottari: vim, yogini, chara }, { now: new Date('2027-01-01') })
    expect(t.current?.ad).toBe('Ve')
    expect(t.current?.yogini).toMatchObject({ md: 'Mo', ad: 'Ve' })
    expect(t.current?.chara?.sign).toBe(2)
    expect(t.signs[2]!.factors.map(f => f.id)).toContain('chara-money-house')
    expect(t.current!.agree + t.current!.against).toBeLessThanOrEqual(3)
  })

  it('drops periods that have ended or lie past the horizon', () => {
    const t = buildMoneyTimeline(chart(), [], null, { vimshottari: vim }, { now: new Date('2030-01-01'), years: 1 })
    expect(t.periods.map(p => p.ad)).toEqual(['Ju'])
  })

  it('accepts dates as ISO strings (saved charts come back as JSON)', () => {
    const json = JSON.parse(JSON.stringify(vim)) as DashaNode[]
    const t = buildMoneyTimeline(chart(), [], null, { vimshottari: json }, { now: new Date('2027-01-01') })
    expect(t.periods).toHaveLength(3)
  })
})

describe('Money windows', () => {
  it('finds a double transit on the 2nd and the 11th', () => {
    // Jupiter in Taurus (the 2nd); Saturn in Leo aspects Taurus (10th) and Aquarius (7th);
    // Jupiter aspects natal Saturn, the 11th lord, in Capricorn (9th)
    const w = scanMoneyWindows(chart(), [sample('2027-03', { Ju: 2, Sa: 5, Ra: 3, Ke: 9 })])
    const m = w.months[0]
    expect(m.doubleTransit).toEqual([2, 11])
    expect(m.factors.map(f => f.id)).toEqual(expect.arrayContaining(['double-transit-2', 'double-transit-11', 'ju-gochara-good']))
  })

  it('vedha cancels a good Jupiter transit', () => {
    // Jupiter 2nd from the Moon; Rahu 12th from the Moon blocks it
    const w = scanMoneyWindows(chart(), [sample('2027-03', { Ju: 2, Sa: 7, Ra: 12, Ke: 6 })])
    const ids = w.months[0].factors.map(f => f.id)
    expect(ids).toContain('ju-gochara-vedha')
    expect(ids).not.toContain('ju-gochara-good')
  })

  it('flags Sade Sati', () => {
    const w = scanMoneyWindows(chart(), [sample('2027-03', { Ju: 7, Sa: 12, Ra: 3, Ke: 9 })])
    expect(w.months[0].sadeSati).toBe(true)
  })

  it('checks every eclipse in the month, on the sign or its opposite', () => {
    const w = scanMoneyWindows(chart(), [sample('2027-03', { Ju: 7, Sa: 7, Ra: 3, Ke: 9 })], {
      eclipses: [
        { max: '2027-03-03T00:00:00Z', kind: 'solar', sign: 4 as Rashi },  // opposite natal Saturn, the 11th lord
        { max: '2027-03-18T00:00:00Z', kind: 'lunar', sign: 8 as Rashi },  // opposite Taurus, the 2nd
        { max: '2027-04-01T00:00:00Z', kind: 'lunar', sign: 2 as Rashi },  // next month
      ],
    })
    expect(w.months[0].eclipses).toHaveLength(2)
    expect(w.months[0].factors.filter(f => f.id === 'eclipse-money-point')).toHaveLength(2)
  })

  it('the running period sets the ground, and runs merge into windows', () => {
    const vim = [node('Ve', '2026-01-01', '2046-01-01', 1, [node('Ve', '2026-01-01', '2046-01-01', 2)])]
    const t = buildMoneyTimeline(chart(), [], null, { vimshottari: vim }, { now: new Date('2027-01-01') })
    const sky = ['2027-03', '2027-04', '2027-05'].map(m => sample(m, { Ju: 2, Sa: 5, Ra: 3, Ke: 9 }))
    const w = scanMoneyWindows(chart(), sky, { timeline: t })
    // Venus period (2nd lord, exalted) is supportive: +1 on each month
    expect(t.periods[0].band).toBe('supportive')
    expect(w.months.every(m => m.dasha?.md === 'Ve')).toBe(true)
    expect(w.months[0].factors.find(f => f.id === 'dasha-support')?.weight).toBe(1)
    expect(w.months.map(m => m.band)).toEqual(['strong', 'strong', 'strong'])
    expect(w.windows).toEqual([expect.objectContaining({ kind: 'peak', start: '2027-03', end: '2027-05', months: 3 })])
    expect(w.windows[0].highlights).toContain('double-transit-2')
  })

  it('a weak period strains the month', () => {
    // Aries Lagna: Mercury rules the 3rd and 6th; debilitated in Pisces, the 12th
    const vim = [node('Me', '2026-01-01', '2046-01-01', 1, [node('Me', '2026-01-01', '2046-01-01', 2)])]
    const c = chart({ Me: [12, 10] })
    const t = buildMoneyTimeline(c, [], null, { vimshottari: vim }, { now: new Date('2027-01-01') })
    expect(t.periods[0].band).toBe('weak')
    const w = scanMoneyWindows(c, [sample('2027-03', { Ju: 7, Sa: 7, Ra: 3, Ke: 9 })], { timeline: t })
    expect(w.months[0].factors.find(f => f.id.startsWith('dasha-'))).toMatchObject({ id: 'dasha-strain', weight: -1.5 })
  })
})

describe('Sky sampler', () => {
  it('samples the 15th of each month; Ketu is opposite Rahu', () => {
    const s = sampleMonthlySky(new Date('2027-01-20T00:00:00Z'), 3)
    expect(s.map(x => x.date)).toEqual(['2027-01-15', '2027-02-15', '2027-03-15'])
    for (const x of s) {
      const d = ((x.pos.Ke.lon - x.pos.Ra.lon) % 360 + 360) % 360
      expect(d).toBeCloseTo(180, 6)
    }
  })
})

describe('Varshaphal money year', () => {
  it('reads the money sahams and the Muntha from the annual chart', async () => {
    const annual = await calculateChart({
      name: 'V', birthDate: '2026-05-15', birthTime: '04:33:00', utcDate: '2026-05-15', utcTime: '04:33:00',
      birthPlace: 'D', latitude: 28.61, longitude: 77.21, timezone: 'UTC', gender: 'male',
    }, 'platinum')
    annual.varshaphal = { returnYear: 2026, munthaRashi: getMunthaRashi(4 as Rashi, 36), completedAge: 36, tajikaYogas: [] }
    const y = analyzeMoneyYear(annual)!
    expect(y.sahams.map(s => s.id).sort()).toEqual(['artha', 'labha', 'vanik', 'vyapara'])
    expect(y.muntha?.rashi).toBe(4)
    for (const s of y.sahams) expect(s.factors.some(f => f.id === 'saham-lord-sees' || f.id === 'saham-lord-blind')).toBe(true)
  })

  it('returns null for a chart that is not a Varshaphal', async () => {
    const natal = await calculateChart({
      name: 'A', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
      birthPlace: 'D', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
    }, 'platinum')
    expect(analyzeMoneyYear(natal)).toBeNull()
    // The full analysis uses the chart's own dashas
    const a = analyzeFinanceForChart(natal, { now: new Date('2026-12-06') })
    expect(a.timeline?.current).not.toBeNull()
    expect(a.windows).toBeNull()
    expect(a.year).toBeNull()
  })
})
