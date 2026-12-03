// Server-built Relationship & Marriage reading (/api/readings/relationship):
// Free gets only the hero + score teaser, Gold+ every section.

import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { analyzeMarriedLife } from '@/lib/engine/marriedLifeAnalysis'
import { buildRelationshipReading } from '@/lib/readings/relationship'

let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Meera',
    birthDate: '1992-11-03',
    birthTime: '06:45',
    utcDate: '1992-11-03',
    utcTime: '01:15:00',
    birthPlace: 'Mumbai',
    latitude: 19.08,
    longitude: 72.88,
    timezone: 'Asia/Kolkata',
    gender: 'female',
  }, 'platinum')
})

describe('buildRelationshipReading', () => {
  it('gives Free only the hero and score teaser', () => {
    const reading = buildRelationshipReading(chart, { plan: 'free', lang: 'en', windows: [] })
    expect(reading.full).toBe(false)
    expect(Object.keys(reading).sort()).toEqual(['full', 'married'])
    expect(Object.keys(reading.married!).sort()).toEqual(['dimensions', 'headline', 'seventh', 'significators', 'summary'])
    expect(Object.keys(reading.married!.seventh).sort()).toEqual(['lordHouse', 'lordName', 'occupants', 'signName'])
    for (const s of reading.married!.significators) expect(Object.keys(s).sort()).toEqual(['id', 'placement'])
  })

  it('keeps Gold-only text out of the Free payload', () => {
    const free = JSON.stringify(buildRelationshipReading(chart, { plan: 'free', lang: 'en', windows: [] }))
    const full = analyzeMarriedLife(chart, 'en')!
    expect(free).not.toContain(full.ethics)
    for (const n of [...full.remedies, ...full.combinations]) expect(free).not.toContain(n.detail)
    for (const d of full.dimensions) if (d.summary.includes('. ')) expect(free).not.toContain(d.summary)
  })

  it('gives Gold and Platinum every section', () => {
    for (const plan of ['gold', 'platinum'] as const) {
      const reading = buildRelationshipReading(chart, { plan, lang: 'en', windows: [] })
      expect(reading.full).toBe(true)
      if (!reading.full) return
      expect(reading.married?.remedies.length).toBeGreaterThan(0)
      expect(reading.axis).not.toBeNull()
      expect(reading.classical).not.toBeNull()
      expect(reading.marriageGochar).not.toBeNull()
    }
  })
})
