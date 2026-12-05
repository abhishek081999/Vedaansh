// Hindi finance reading must not leak English prose, and every text key the
// finance engine uses must have a Hindi template.

import { beforeAll, describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { sampleMonthlySky } from '@/lib/engine/finance/sky'
import { sampleMarketSky } from '@/lib/engine/finance/marketSky'
import { buildFinanceReading } from '@/lib/readings/finance'
import { FINANCE_HI } from '@/lib/engine/locale/finance.hi'

function collectStrings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach(v => collectStrings(v, out))
  else if (x && typeof x === 'object') Object.values(x).forEach(v => collectStrings(v, out))
  return out
}

const DEVANAGARI = /[ऀ-ॿ]/
const LATIN_WORD = /[A-Za-z]{4,}/
const ISO_DATE = /^\d{4}-\d{2}(-\d{2})?/

function leaks(strings: string[]): string[] {
  return [...new Set(strings.filter(s => {
    const t = s.trim()
    if (t.length < 25 || DEVANAGARI.test(t) || ISO_DATE.test(t) || /^[a-z0-9-]+$/.test(t)) return false
    return LATIN_WORD.test(t)
  }))]
}

const NOW = new Date('2026-12-05T06:00:00Z')
const BIRTHS = [
  { birthDate: '1990-05-15', utcDate: '1990-05-15', utcTime: '05:00:00', latitude: 28.61, longitude: 77.21 },
  { birthDate: '1985-11-02', utcDate: '1985-11-02', utcTime: '18:40:00', latitude: 19.07, longitude: 72.87 },
  { birthDate: '2001-02-20', utcDate: '2001-02-19', utcTime: '22:15:00', latitude: 12.97, longitude: 77.59 },
]
const charts: ChartOutput[] = []

beforeAll(async () => {
  for (const b of BIRTHS) {
    charts.push(await calculateChart({
      name: 'T', birthTime: '10:30', birthPlace: 'X', timezone: 'Asia/Kolkata', gender: 'female', ...b,
    }))
  }
})

describe('finance Hindi', () => {
  it('Gold and Free readings carry no English prose in Hindi', () => {
    const sky = sampleMonthlySky(NOW, 24)
    // Covers the August 2027 eclipse, so the active storage rule and eclipse rows are read too.
    const markets = [sampleMarketSky(NOW, 30), sampleMarketSky(new Date('2027-07-20'), 30, [{ max: '2027-08-02T10:07:00.000Z', kind: 'solar', sign: 4 }])]
    for (const market of markets) {
      const m = buildFinanceReading(charts[0], { plan: 'gold', lang: 'hi', now: NOW, market }).market
      expect(m?.events.length).toBeGreaterThan(0)
      expect(leaks(collectStrings(m))).toEqual([])
    }
    for (const chart of charts) {
      const gold = buildFinanceReading(chart, { plan: 'gold', lang: 'hi', now: NOW, sky, eclipses: [
        { max: '2027-02-06T15:59:39.000Z', kind: 'solar', sign: 10 },
        { max: '2027-02-20T23:12:52.000Z', kind: 'lunar', sign: 5 },
      ] })
      const free = buildFinanceReading(chart, { plan: 'free', lang: 'hi', now: NOW })
      expect(leaks(collectStrings(gold))).toEqual([])
      expect(leaks(collectStrings(free))).toEqual([])
    }
  })

  it('ids, bands and numbers stay the same in both languages', () => {
    const sky = sampleMonthlySky(NOW, 6)
    const en = buildFinanceReading(charts[0], { plan: 'gold', lang: 'en', now: NOW, sky })
    const hi = buildFinanceReading(charts[0], { plan: 'gold', lang: 'hi', now: NOW, sky })
    expect(hi.snapshot.map(s => [s.id, s.band, s.score])).toEqual(en.snapshot.map(s => [s.id, s.band, s.score]))
    expect(hi.yogas.map(y => [y.id, y.status])).toEqual(en.yogas.map(y => [y.id, y.status]))
    expect(hi.houses.flatMap(h => h.factors.map(f => [f.id, f.weight]))).toEqual(en.houses.flatMap(h => h.factors.map(f => [f.id, f.weight])))
    expect(hi.timeline?.periods.map(p => p.band)).toEqual(en.timeline?.periods.map(p => p.band))
    expect(hi.snapshot[0].headline).not.toBe(en.snapshot[0].headline)
  })

  it('every static text key has a Hindi template', () => {
    const dir = path.resolve(__dirname, '../../src/lib/engine/finance')
    const keys = new Set<string>()
    for (const f of readdirSync(dir).filter(n => n.endsWith('.ts'))) {
      for (const m of readFileSync(path.join(dir, f), 'utf8').matchAll(/\bt\('([a-zA-Z0-9.]+)'/g)) keys.add(m[1])
    }
    expect(keys.size).toBeGreaterThan(100)
    expect([...keys].filter(k => !(k in FINANCE_HI))).toEqual([])
  })
})
