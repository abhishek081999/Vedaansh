// /api/readings/chakras builder: Free gets the birth-chart preview only;
// Gold+ gets transit, dasha, reasons and full remedies.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildChakraReading } from '@/lib/readings/chakras'
import type { ChakraTransitGraha } from '@/lib/engine/sevenChakras'

const AT = new Date('2026-12-05T06:00:00Z')
const SKY: ChakraTransitGraha[] = [
  { id: 'Su', rashi: 8 }, { id: 'Mo', rashi: 2 }, { id: 'Ma', rashi: 9 },
  { id: 'Me', rashi: 8 }, { id: 'Ju', rashi: 4 }, { id: 'Ve', rashi: 7 },
  { id: 'Sa', rashi: 12 }, { id: 'Ra', rashi: 11 }, { id: 'Ke', rashi: 5 },
]

let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30',
    utcDate: '1990-05-15', utcTime: '05:00:00', birthPlace: 'New Delhi',
    latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
})

describe('chakra reading by plan', () => {
  it('Gold gets transit, dasha, reasons and full remedies', () => {
    const r = buildChakraReading(chart, { plan: 'gold', lang: 'en', at: AT, sky: SKY })
    expect(r.full).toBe(true)
    expect(r.hasTransit).toBe(true)
    expect(r.chakras.every(c => c.reasons.length > 0)).toBe(true)
    expect(r.chakras.some(c => c.transitDelta !== 0)).toBe(true)
    expect(r.pattern.text.length).toBeGreaterThan(10)
    expect(r.remedies.every(x => x.mantra && x.timing && x.asanas.length > 0)).toBe(true)
  })

  it('Free keeps scores, pattern title, Moon chakra and bija; drops the Gold parts', () => {
    const gold = buildChakraReading(chart, { plan: 'gold', lang: 'en', at: AT, sky: SKY })
    const r = buildChakraReading(chart, { plan: 'free', lang: 'en', at: AT, sky: SKY })
    expect(r.full).toBe(false)
    expect(r.hasTransit).toBe(false)

    for (const c of r.chakras) {
      expect(c.reasons).toEqual([])
      expect(c.transitDelta).toBe(0)
      expect(c.dashaDelta).toBe(0)
      expect(c.total).toBe(c.natal)
      // Same birth-chart score as Gold.
      expect(c.natal).toBe(gold.chakras.find(g => g.id === c.id)!.natal)
    }
    const withSummary = r.chakras.filter(c => c.summary)
    expect(withSummary.map(c => c.id)).toEqual([r.pattern.weakest])

    expect(r.pattern.title.length).toBeGreaterThan(3)
    expect(r.pattern.text).toBe('')
    expect(r.moonToday?.chakraId).toBe('anahata')

    expect(r.remedies).toHaveLength(7)
    for (const x of r.remedies) {
      expect(x.bija).not.toBe('')
      expect(x.mantra).toBe('')
      expect(x.timing).toBe('')
      expect(x.asanas).toEqual([])
      expect(x.pranayama).toBe('')
      expect(x.gemstone).toBe('')
    }
  })

  it('Free keeps dosha, gland and Mahadasha rows; drops D9, watch notes and Antardashas', () => {
    const gold = buildChakraReading(chart, { plan: 'gold', lang: 'en', at: AT, sky: SKY })
    const r = buildChakraReading(chart, { plan: 'free', lang: 'en', at: AT, sky: SKY })
    for (const c of r.chakras) {
      expect(c.navamsha).toBeNull()
      expect(c.health.watch).toBe('')
      expect(c.health.dosha).toBe(gold.chakras.find(g => g.id === c.id)!.health.dosha)
      expect(c.health.gland).not.toBe('')
    }
    expect(r.dashaMap.map(m => [m.lord, m.start, m.chakras])).toEqual(gold.dashaMap.map(m => [m.lord, m.start, m.chakras]))
    expect(r.dashaMap.every(m => m.antars.length === 0)).toBe(true)
    expect(gold.dashaMap.some(m => m.antars.length > 0)).toBe(true)
    expect(gold.chakras.some(c => c.navamsha)).toBe(true)
  })

  it('Free text never contains reason or remedy prose from Gold', () => {
    const gold = buildChakraReading(chart, { plan: 'gold', lang: 'en', at: AT, sky: SKY })
    const free = JSON.stringify(buildChakraReading(chart, { plan: 'free', lang: 'en', at: AT, sky: SKY }))
    for (const c of gold.chakras) for (const x of c.reasons) expect(free).not.toContain(x.text)
    for (const x of gold.remedies) expect(free).not.toContain(x.timing)
    expect(free).not.toContain(gold.pattern.text)
    for (const c of gold.chakras) {
      expect(free).not.toContain(c.health.watch)
      if (c.navamsha) expect(free).not.toContain(c.navamsha.text)
    }
  })
})
