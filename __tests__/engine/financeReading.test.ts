// /api/readings/finance builder: Free gets chart data, snapshot bands and
// headlines, yoga names and the running period; Gold+ gets everything.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { sampleMonthlySky } from '@/lib/engine/finance/sky'
import { buildFinanceReading } from '@/lib/readings/finance'

const NOW = new Date('2026-12-05T06:00:00Z')

let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30',
    utcDate: '1990-05-15', utcTime: '05:00:00', birthPlace: 'New Delhi',
    latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
})

describe('finance reading by plan', () => {
  it('Gold gets every panel with its factors', () => {
    const sky = sampleMonthlySky(NOW, 6)
    const r = buildFinanceReading(chart, { plan: 'gold', now: NOW, sky, eclipses: [] })
    expect(r.full).toBe(true)
    expect(r.snapshot).toHaveLength(6)
    expect(r.snapshot.some(s => s.factors.length > 0)).toBe(true)
    expect(r.houses.some(h => h.factors.length > 0)).toBe(true)
    expect(r.lagnas).not.toBeNull()
    expect(r.av).not.toBeNull()
    expect(r.timeline?.periods.length).toBeGreaterThan(5)
    expect(r.windows?.months).toHaveLength(6)
    expect(r.current).not.toBeNull()
    expect(r.current).toMatchObject({ md: r.timeline!.current!.md, ad: r.timeline!.current!.ad })
  })

  it('Free keeps bands, headlines, yoga names and the running period; drops the rest', () => {
    const gold = buildFinanceReading(chart, { plan: 'gold', now: NOW })
    const r = buildFinanceReading(chart, { plan: 'free', now: NOW, sky: sampleMonthlySky(NOW, 3) })
    expect(r.full).toBe(false)

    // Same bands and headlines as Gold, without the "why".
    for (const s of r.snapshot) {
      const g = gold.snapshot.find(x => x.id === s.id)!
      expect(s.band).toBe(g.band)
      expect(s.headline).toBe(g.headline)
      expect(s.up).toEqual([])
      expect(s.down).toEqual([])
      expect(s.factors).toEqual([])
    }

    // Yoga names and status for the chart; no text.
    expect(r.yogas.map(y => [y.id, y.status])).toEqual(gold.yogas.map(y => [y.id, y.status]))
    for (const y of r.yogas) {
      expect(y.meaning).toBe('')
      expect(y.formedBy).toEqual([])
      expect(y.weakenedBy).toEqual([])
      expect(y.cancelledBy).toEqual([])
      expect(y.links).toBeUndefined()
    }

    // Chart data stays, reasons go.
    expect(r.d11.planets).toEqual(gold.d11.planets)
    expect(r.d11.factors).toEqual([])
    expect(r.hora.factors).toEqual([])
    expect(r.houses.every(h => h.factors.length === 0)).toBe(true)

    // Gold panels are absent, even when a sky is passed in.
    expect(r.lagnas).toBeNull()
    expect(r.jaimini).toBeNull()
    expect(r.av).toBeNull()
    expect(r.kp).toBeNull()
    expect(r.timeline).toBeNull()
    expect(r.windows).toBeNull()
    expect(r.year).toBeNull()

    // The one-line hook matches Gold's running period.
    expect(r.current).toEqual(gold.current)
  })

  it('Free payload carries no factor text anywhere', () => {
    const r = buildFinanceReading(chart, { plan: 'free', now: NOW })
    const json = JSON.stringify(r)
    expect(json).not.toMatch(/"text":"[^"]/)
    expect(json).not.toMatch(/"refs":\[\{[^\]]*\}\],"factors":\[\{/)
  })
})
