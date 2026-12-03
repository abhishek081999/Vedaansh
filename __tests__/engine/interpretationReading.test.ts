// Server-built Interpretation hub (/api/readings/interpretation and the
// public chart page): Free gets the overview preview, Gold+ every section.

import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { getCurrentTransitPositions } from '@/lib/engine/transits'
import { HUB_FREE_LOCKED_TITLES, HUB_FREE_OVERVIEW, buildInterpretationReading } from '@/lib/readings/interpretation'

let chart: ChartOutput
const now = new Date('2026-06-01T00:00:00Z')

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Meera', birthDate: '1992-11-03', birthTime: '06:45', utcDate: '1992-11-03', utcTime: '01:15:00',
    birthPlace: 'Mumbai', latitude: 19.08, longitude: 72.88, timezone: 'Asia/Kolkata', gender: 'female',
  }, 'platinum')
})

describe('buildInterpretationReading', () => {
  it('gives Free the overview preview and only ids + tones elsewhere', () => {
    const free = buildInterpretationReading(chart, { plan: 'free', lang: 'en', now, transits: [] })
    const full = buildInterpretationReading(chart, { plan: 'gold', lang: 'en', now, transits: [] })
    expect(free.full).toBe(false)
    expect(free.sections.map(s => s.id)).toEqual(full.sections.map(s => s.id))

    for (const [i, s] of free.sections.entries()) {
      expect(s.items.length).toBe(full.sections[i].items.length) // tab counts match
      expect(s.intro).toBe('')
      s.items.forEach((item, j) => {
        expect(item.tone).toBe(full.sections[i].items[j].tone)
        if (s.id === 'overview' && j < HUB_FREE_OVERVIEW) return expect(item).toEqual(full.sections[i].items[j])
        expect(item.summary).toBe('')
        expect(item.points).toEqual([])
        const titled = s.id === 'overview' && j < HUB_FREE_OVERVIEW + HUB_FREE_LOCKED_TITLES
        expect(item.title).toBe(titled ? full.sections[i].items[j].title : '')
      })
    }

  })

  it('gives Gold every section, with transits', () => {
    const transits = getCurrentTransitPositions(chart.lagnas.ascRashi, now)
    const r = buildInterpretationReading(chart, { plan: 'gold', lang: 'en', now, transits })
    expect(r.full).toBe(true)
    expect(r.sections.find(s => s.id === 'transit')!.items.length).toBeGreaterThan(0)
    expect(r.sections.every(s => s.intro.length > 0)).toBe(true)
  })
})
