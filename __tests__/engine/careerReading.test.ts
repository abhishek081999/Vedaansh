// Server-built career reading (/api/readings/career): Free gets only the teaser,
// Gold+ the full reading. Guards against Gold text leaking into the Free payload.

import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { analyzeCareerProfession } from '@/lib/engine/careerProfession'
import { buildCareerReading } from '@/lib/readings/career'

let chart: ChartOutput
const now = new Date('2026-12-01T12:00:00Z')

beforeAll(async () => {
  chart = await calculateChart({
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

describe('buildCareerReading', () => {
  it('gives Free only the teaser fields', () => {
    const reading = buildCareerReading(chart, { plan: 'free', lang: 'en', now, sky: [], spans: [] })
    expect(reading.full).toBe(false)
    if (reading.full) return
    expect(Object.keys(reading).sort()).toEqual(['changeTeaser', 'desk', 'full', 'method'])
    expect(Object.keys(reading.desk!).sort()).toEqual(['headline', 'scores', 'summary', 'verdict'])
    expect(reading.desk!.scores.length).toBeGreaterThan(0)
    expect(Object.keys(reading.method!).sort()).toEqual(['dominant', 'factors', 'headline', 'practice', 'questions'])
    expect(reading.changeTeaser?.stabilityLabel).toBeTruthy()
  })

  it('keeps Gold-only text out of the Free payload', () => {
    const free = JSON.stringify(buildCareerReading(chart, { plan: 'free', lang: 'en', now, sky: [], spans: [] }))
    const full = analyzeCareerProfession(chart, now, 'en')!
    expect(full.brief.plain.length).toBeGreaterThan(40)
    expect(free).not.toContain(full.brief.plain)
    expect(free).not.toContain(full.ethics)
    for (const s of full.scores) {
      // Free shows only the first sentence of each score summary.
      if (s.summary.includes('. ')) expect(free).not.toContain(s.summary)
    }
  })

  it('gives Gold and Platinum the full reading', () => {
    for (const plan of ['gold', 'platinum'] as const) {
      const reading = buildCareerReading(chart, { plan, lang: 'en', now, sky: [], spans: [] })
      expect(reading.full).toBe(true)
      if (!reading.full) return
      expect(reading.desk?.brief.plain).toBeTruthy()
      expect(reading.method?.steps.length).toBeGreaterThan(0)
      expect(reading.change).not.toBeNull()
    }
  })
})
