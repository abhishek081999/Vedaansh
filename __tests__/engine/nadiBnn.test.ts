// Bhrigu Nandi Nadi engine: directions, strength, progression maths
// and retrograde rules. Pure inputs except the Hindi leak check.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import {
  bnnBalance,
  bnnDirection,
  bnnRelation,
  bnnRetroCancelled,
  readBnn,
  readBnnFromChart,
  type BnnPlacementInput,
} from '@/lib/engine/nadi/bnn'
import { readBnnSigns, readBnnTopics, readBnnTransits } from '@/lib/engine/nadi/bnnAdvanced'

const g = (id: BnnPlacementInput['id'], rashi: number, degree: number, isRetro = false): BnnPlacementInput =>
  ({ id, rashi: rashi as Rashi, degree, isRetro })

const base = (extra: BnnPlacementInput[]): BnnPlacementInput[] => {
  const ids = new Set(extra.map((p) => p.id))
  const fill: BnnPlacementInput[] = [
    g('Su', 1, 5), g('Mo', 3, 10), g('Ma', 5, 12), g('Me', 1, 20), g('Ju', 9, 15),
    g('Ve', 2, 8), g('Sa', 7, 10), g('Ra', 11, 6), g('Ke', 5, 6),
  ].filter((p) => !ids.has(p.id))
  return [...extra, ...fill]
}

describe('directions and relations', () => {
  it('puts fire signs east, earth south, air west, water north', () => {
    expect([1, 5, 9].map((s) => bnnDirection(s as Rashi))).toEqual(['east', 'east', 'east'])
    expect([2, 6, 10].map((s) => bnnDirection(s as Rashi))).toEqual(['south', 'south', 'south'])
    expect([3, 7, 11].map((s) => bnnDirection(s as Rashi))).toEqual(['west', 'west', 'west'])
    expect([4, 8, 12].map((s) => bnnDirection(s as Rashi))).toEqual(['north', 'north', 'north'])
  })

  it('keeps friendship one-way for Mercury and Jupiter', () => {
    expect(bnnRelation('Me', 'Ju')).toBe('friend')
    expect(bnnRelation('Ju', 'Me')).toBe('enemy')
    expect(bnnRelation('Ju', 'Sa')).toBe('neutral')
  })
})

describe('progression balance by degree', () => {
  it('matches the worked figures', () => {
    expect(bnnBalance('Sa', 18.05)).toBeCloseTo(11.76, 1)
    expect(bnnBalance('Sa', 14)).toBeCloseTo(15.73, 1)
    expect(bnnBalance('Sa', 17)).toBeCloseTo(12.79, 1)
    expect(bnnBalance('Ju', 28.28)).toBeCloseTo(0.68, 1)
    expect(bnnBalance('Ra', 5.52)).toBeCloseTo(3.57, 1)
    expect(bnnBalance('Ra', 3.58)).toBeCloseTo(2.32, 1)
    expect(bnnBalance('Sa', 30)).toBeLessThan(0.1)
  })
})

describe('retrograde rules for progression', () => {
  it('cancels when Ketu sits in the same sign', () => {
    const all = [g('Ju', 6, 20, true), g('Ke', 6, 12), g('Ra', 12, 12)] as never
    expect(bnnRetroCancelled(all, 'Ju')).toBe(true)
  })

  it('cancels from the previous sign only with no planet between', () => {
    const clear = [g('Ve', 5, 10, true), g('Ra', 4, 7), g('Ke', 10, 7)] as never
    expect(bnnRetroCancelled(clear, 'Ve')).toBe(true)
    const blocked = [g('Ve', 5, 10, true), g('Su', 4, 20), g('Ra', 4, 7), g('Ke', 10, 7)] as never
    expect(bnnRetroCancelled(blocked, 'Ve')).toBe(false)
  })

  it('does not cancel when Rahu is ahead', () => {
    const ahead = [g('Ju', 1, 10, true), g('Ra', 2, 5), g('Ke', 8, 5)] as never
    expect(bnnRetroCancelled(ahead, 'Ju')).toBe(false)
  })

  it('runs retrograde Jupiter birth sign, previous sign, then forward', () => {
    const r = readBnn({ grahas: base([g('Ju', 5, 8, true), g('Ke', 9, 6), g('Ra', 3, 6)]), birthDate: '1990-01-01' })
    const ju = r.progressions.find((t) => t.planet === 'Ju')!
    expect(ju.order).toBe('retrograde-as-jupiter')
    expect(ju.majors.slice(0, 3).map((m) => m.sign)).toEqual([5, 4, 6])
  })

  it('runs retrograde Saturn from the previous sign', () => {
    const r = readBnn({ grahas: base([g('Sa', 2, 10, true), g('Ju', 9, 15)]), birthDate: '1990-01-01' })
    const sa = r.progressions.find((t) => t.planet === 'Sa')!
    expect(sa.order).toBe('retrograde')
    expect(sa.majors.slice(0, 3).map((m) => m.sign)).toEqual([1, 2, 3])
  })

  it('runs retrograde Saturn like Jupiter when Jupiter is 7th from it', () => {
    const r = readBnn({ grahas: base([g('Sa', 1, 23.56, true), g('Ju', 7, 28.28)]), birthDate: '1990-01-01' })
    const sa = r.progressions.find((t) => t.planet === 'Sa')!
    expect(sa.order).toBe('retrograde-as-jupiter')
    expect(sa.majors.slice(0, 3).map((m) => m.sign)).toEqual([1, 12, 2])
    expect(sa.balance).toBeCloseTo(6.4, 0)
  })

  it('moves Rahu backward', () => {
    const r = readBnn({ grahas: base([g('Ra', 11, 3.58), g('Ke', 5, 3.58)]), birthDate: '1990-01-01' })
    const ra = r.progressions.find((t) => t.planet === 'Ra')!
    expect(ra.majors.slice(0, 3).map((m) => m.sign)).toEqual([11, 10, 9])
  })
})

describe('strength and hemming', () => {
  it('reads Mars hemmed between Saturn and Rahu', () => {
    const r = readBnn({
      grahas: [
        g('Mo', 6, 5), g('Sa', 6, 20), g('Ma', 8, 15), g('Ra', 10, 10), g('Ke', 4, 10),
        g('Su', 12, 3), g('Me', 12, 18), g('Ju', 1, 9), g('Ve', 2, 9),
      ],
      birthDate: '1980-06-01',
    })
    const ma = r.planets.find((p) => p.id === 'Ma')!
    expect(ma.hemmed).toBe('enemies')
    expect(ma.alone).toBe(true)
    expect(ma.strength).toBe('weak')
  })

  it('gives trine partners as the combination', () => {
    const r = readBnn({ grahas: base([g('Su', 1, 5), g('Ju', 9, 15), g('Ma', 5, 12)]), birthDate: '1990-01-01' })
    const su = r.planets.find((p) => p.id === 'Su')!
    expect(su.combination).toEqual(expect.arrayContaining(['Ju', 'Ma', 'Sa']))
  })

  it('finds an imaginary exchange', () => {
    const r = readBnn({ grahas: base([g('Su', 3, 12), g('Me', 1, 20)]), birthDate: '1990-01-01' })
    const ex = r.exchanges.find((e) => e.kind === 'imaginary' && e.planet === 'Su')!
    expect(ex.partner).toBe('Me')
    expect(ex.sign).toBe(5)
  })
})

function collect(x: unknown, path: string, out: [string, string][] = []): [string, string][] {
  if (typeof x === 'string') out.push([path, x])
  else if (Array.isArray(x)) x.forEach((v, i) => collect(v, `${path}[${i}]`, out))
  else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => collect(v, `${path}.${k}`, out))
  return out
}

const CODE = /^(Su|Mo|Ma|Me|Ju|Ve|Sa|Ra|Ke)$/
const ID_PATH = /\.(id|planet|direction|promise|confirmed|upcoming|now|serious|bodyAtRisk_||graha|level|tone|strength|hemmed|order|direction|facing|kind|by|from|to)$|\.(sequence|combination|retroCombination|support|past|future|meets|planets|rahuSide|ketuSide|onAxis)\[\d+\]$/

describe('BNN reading in Hindi', () => {
  let charts: ChartOutput[] = []
  beforeAll(async () => {
    charts = await Promise.all([
      { birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00', latitude: 28.61, longitude: 77.21, gender: 'male' },
      { birthDate: '1985-11-02', birthTime: '22:10', utcDate: '1985-11-02', utcTime: '16:40:00', latitude: 19.07, longitude: 72.87, gender: 'female' },
    ].map((b) => calculateChart({ name: 'Test', birthPlace: 'India', timezone: 'Asia/Kolkata', ...b } as Parameters<typeof calculateChart>[0])))
  }, 60_000)

  it('has no English sentences when lang is hi', () => {
    for (const chart of charts) {
      const r = readBnnFromChart(chart, 'hi', new Date('2026-11-30'))
      const natal = chart.grahas.map((g) => ({ id: g.id, rashi: g.rashi, degree: g.degree, isRetro: g.isRetro }))
      const sky = natal.map((g) => ({ ...g, rashi: ((g.rashi % 12) + 1) as Rashi }))
      const all = { r, topics: readBnnTopics(r, { gender: chart.meta.gender, lang: 'hi' }), transits: readBnnTransits(natal, sky, 'hi'), signs: readBnnSigns(r, 'hi') }
      const leaks = collect(all, 'root')
        .filter(([path]) => !ID_PATH.test(path))
        .map(([, text]) => text)
        .filter((text) => (text.match(/[A-Za-z]{3,}/g) ?? []).filter((w) => !CODE.test(w)).length >= 2)
      expect(leaks).toEqual([])
    }
  })

  it('builds a full timeline', () => {
    const r = readBnnFromChart(charts[0]!, 'en', new Date('2026-11-30'))
    expect(r.jupiterYears.length).toBeGreaterThan(80)
    expect(r.jupiterYears.filter((y) => y.now)).toHaveLength(1)
    expect(r.progressions.map((t) => t.planet)).toEqual(['Ju', 'Sa', 'Ra', 'Ke'])
  })
})

describe('advanced rules and topics', () => {
  it('sets retrograde aside on a sign edge when the cusp rule is on', () => {
    const grahas = base([g('Ju', 5, 2, true), g('Ke', 9, 6), g('Ra', 3, 6)])
    expect(readBnn({ grahas, birthDate: '1990-01-01' }).progressions[0]!.order).toBe('retrograde-as-jupiter')
    const cusp = readBnn({ grahas, birthDate: '1990-01-01', rules: { cusp: true } })
    expect(cusp.progressions[0]!.order).toBe('direct')
    expect(cusp.planets.find((p) => p.id === 'Ju')!.retroCombination).toEqual([])
  })

  it('sets retrograde aside for neighbouring retrograde Jupiter and Saturn', () => {
    const grahas = base([g('Ju', 5, 12, true), g('Sa', 6, 12, true), g('Ke', 9, 6), g('Ra', 3, 6)])
    const r = readBnn({ grahas, birthDate: '1990-01-01', rules: { adjacentRetro: true } })
    expect(r.progressions.find((t) => t.planet === 'Ju')!.order).toBe('direct')
    expect(r.progressions.find((t) => t.planet === 'Sa')!.order).toBe('direct')
  })

  it('moves fast planets after Saturn\'s first step', () => {
    const r = readBnn({ grahas: base([g('Sa', 2, 18.05), g('Ve', 7, 10)]), birthDate: '1990-01-01', rules: { fastPlanets: true } })
    const ve = r.progressions.find((t) => t.planet === 'Ve')!
    expect(ve.majors[0]!.toAge).toBeCloseTo(11.8, 0)
    expect(ve.majors[1]!.sign).toBe(8)
  })

  it('times career when Jupiter meets Saturn', () => {
    const r = readBnn({ grahas: base([g('Ju', 1, 0.5), g('Sa', 3, 5)]), birthDate: '1990-01-01', now: new Date('2026-11-30') })
    const career = readBnnTopics(r, { lang: 'en' }).find((t) => t.id === 'career')!
    expect(career.windows.length).toBeGreaterThan(0)
    expect(career.windows.every((w) => w.fromAge >= 16)).toBe(true)
    expect(career.fields.length).toBeGreaterThan(0)
  })

  it('flags Rahu over natal Jupiter and Saturn as serious', () => {
    const natal = base([g('Ju', 1, 10), g('Sa', 5, 10)])
    const rows = readBnnTransits(natal, [g('Ra', 9, 3), g('Ke', 3, 3), g('Ju', 2, 3), g('Sa', 11, 3)], 'en')
    expect(rows.find((x) => x.planet === 'Ra')!.serious).toBe(true)
  })
})

describe('marriage timing from the major step’s sign lord', () => {
  it('times marriage at 26 when Jupiter’s major is in Taurus and the minor in Gemini faces Venus', () => {
    // Jupiter early in Pisces (a full 12 years there), Venus in Sagittarius.
    const r = readBnn({
      grahas: base([g('Ju', 12, 0.5), g('Ve', 9, 10), g('Sa', 1, 10), g('Me', 1, 20), g('Su', 1, 25), g('Ma', 11, 5), g('Mo', 3, 5), g('Ra', 3, 12), g('Ke', 9, 12)]),
      birthDate: '1980-01-01',
      now: new Date('2026-11-30'),
    })
    const marriage = readBnnTopics(r, { gender: 'male', lang: 'en' }).find((t) => t.id === 'marriage')!
    const early = marriage.windows.filter((w) => w.confirmed && w.fromAge >= 23 && w.fromAge < 28)
    expect(early.some((w) => w.sign === 3)).toBe(true)
    expect(early.find((w) => w.sign === 3)!.text).toContain('ruled by Venus')
  })
})
