// Rashi Yatra lab: the twelve stages on the seven-year age arc, the
// stage running at the person's age, planet delivery, yoga groups and
// the notes library, in English and Hindi.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildRashiYatraLab } from '@/lib/engine/rashiYatra'
import { ARCS, ARC_ORDER, STAGES } from '@/lib/engine/rashiYatra/knowledge'

const NOW = new Date('2026-12-12T06:00:00Z')
let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  }, 'platinum')
})

describe('rashi yatra: tables', () => {
  it('twelve contiguous seven-year bands from 0 to 84', () => {
    expect(STAGES.map((s) => s.rashi)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    STAGES.forEach((s, i) => { expect(s.ageFrom).toBe(i * 7); expect(s.ageTo).toBe((i + 1) * 7) })
  })

  it('the three arcs cover every sign once', () => {
    expect(ARC_ORDER.flatMap((id) => ARCS[id].signs)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
})

describe('rashi yatra: chart', () => {
  it('marks the stage of the current age band', () => {
    const lab = buildRashiYatraLab(chart, { now: NOW })
    expect(lab.overview.age).toBeGreaterThan(36)
    expect(lab.overview.age).toBeLessThan(37)
    expect(lab.overview.currentStage.rashi).toBe(6)
    expect(lab.stages.filter((s) => s.isCurrentAgeBand).map((s) => s.rashi)).toEqual([6])
    expect(lab.ageArc.bands.find((b) => b.time === 'current')?.rashi).toBe(6)
    expect(lab.overview.currentArc.id).toBe('society')
  })

  it('places every planet in exactly one stage and reads its delivery', () => {
    const lab = buildRashiYatraLab(chart, { now: NOW })
    expect(lab.stages.reduce((n, s) => n + s.planets.length, 0)).toBe(lab.delivery.length)
    expect(lab.delivery.length).toBe(9)
    for (const d of lab.delivery) expect(d.read.length).toBeGreaterThan(20)
  })

  it('uses asOf for the age', () => {
    const lab = buildRashiYatraLab(chart, { now: NOW, asOf: new Date('1995-01-01T06:00:00Z') })
    expect(lab.overview.currentStage.rashi).toBe(1)
  })

  it('groups yogas and builds the library in Hindi', () => {
    const lab = buildRashiYatraLab(chart, { now: NOW, lang: 'hi' })
    expect(lab.yogas.groups.map((g) => g.id)).toEqual(['dhana', 'raja', 'neecha', 'viparita', 'lunar', 'special'])
    expect(lab.library.map((s) => s.id)).toEqual(['foundation', 'stages', 'ageArc', 'delivery', 'yogas', 'practice'])
    expect(lab.overview.currentStage.signName).toBe('कन्या')
  })
})
