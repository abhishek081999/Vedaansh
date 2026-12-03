// D10 Synthesis profession card: the nakshatra part is a Gold reading built on
// the server and passed in. Without it the card keeps only classical sources;
// with it the card matches what the browser used to compute.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { analyzeDashamsa } from '@/lib/engine/dashamsaAnalysis'
import { buildDashamsaClassical } from '@/lib/engine/dashamsaClassical'
import { buildDashamsaSynthesis } from '@/lib/engine/dashamsaSynthesis'
import { buildDashamsaNakshatraPart } from '@/lib/engine/dashamsaNakshatra'
import { buildCareerFormula, getCareerIndicators } from '@/lib/engine/nakshatraProfession'
import { NAKSHATRA_PROFESSIONS as SHARED_TABLE, nakshatraProfessionProfile } from '@/lib/engine/nakshatraProfessionProfiles'
import { NAKSHATRA_PROFESSIONS, getNakshatraProfession } from '@/lib/engine/nakshatraProfession'
import { buildDashamsaNakshatraReading } from '@/lib/readings/nakshatra'

const BIRTHS = [
  { name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00', birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, gender: 'male' as const },
  { name: 'Meera', birthDate: '1992-11-03', birthTime: '06:45', utcDate: '1992-11-03', utcTime: '01:15:00', birthPlace: 'Mumbai', latitude: 19.08, longitude: 72.88, gender: 'female' as const },
]

let charts: ChartOutput[] = []
beforeAll(async () => {
  charts = await Promise.all(BIRTHS.map(b => calculateChart({ ...b, timezone: 'Asia/Kolkata' }, 'platinum')))
})

const transitPositions = [{ id: 'Ju' as const, rashi: 3 as const }]
const synth = (chart: ChartOutput, nakshatra?: ReturnType<typeof buildDashamsaNakshatraPart>, lang: 'en' | 'hi' = 'en') => {
  const analysis = analyzeDashamsa(chart, lang)!
  const classical = buildDashamsaClassical(analysis, chart, lang)!
  return buildDashamsaSynthesis(analysis, classical, chart, { transitPositions, nakshatra }, lang)!
}

describe('D10 Synthesis nakshatra part', () => {
  it('is the career formula and the top indicators’ fields', () => {
    for (const chart of charts) {
      const part = buildDashamsaNakshatraPart(chart)!
      expect(part.summary).toBe(buildCareerFormula(chart).summary)
      const indicators = getCareerIndicators(chart).slice(0, 3)
      expect(part.indicatorFields).toEqual(
        indicators.flatMap(ind => ind.profile.careerFields.slice(0, 3).map(field => ({ field, label: ind.label }))),
      )
      const hi = buildDashamsaNakshatraPart(chart, 'hi')!
      expect(hi.summary).not.toBe(part.summary)
      expect(hi.indicatorFields.length).toBe(part.indicatorFields.length)
    }
  })

  it('without it the card has no nakshatra sentence or sources', () => {
    for (const chart of charts) {
      const free = synth(chart)
      expect(free.profession.nakshatraSummary).toBe('')
      expect(free.profession.fields.flatMap(f => f.sources).some(s => /nakshatra/i.test(s))).toBe(false)
      expect(free.profession.fields.length).toBeGreaterThan(0)

      const gold = synth(chart, buildDashamsaNakshatraPart(chart))
      expect(gold.profession.nakshatraSummary).toBe(buildCareerFormula(chart).summary)
      expect(gold.profession.fields.flatMap(f => f.sources).some(s => / nakshatra$/.test(s))).toBe(true)
      // The free card leaks none of the Gold sentence.
      expect(JSON.stringify(free)).not.toContain(gold.profession.nakshatraSummary)
    }
  })

  it('the reading sends the part to Gold and Platinum only', () => {
    const chart = charts[0]
    expect(buildDashamsaNakshatraReading(chart, { plan: 'free', lang: 'en' })).toEqual({ full: false, part: null })
    for (const plan of ['gold', 'platinum'] as const) {
      const r = buildDashamsaNakshatraReading(chart, { plan, lang: 'hi' })
      expect(r.full).toBe(true)
      expect(r.part).toEqual(buildDashamsaNakshatraPart(chart, 'hi'))
    }
  })
})

describe('nakshatra profile table split', () => {
  it('the shared English table is the one the reading uses', () => {
    expect(SHARED_TABLE).toBe(NAKSHATRA_PROFESSIONS)
    expect(SHARED_TABLE).toHaveLength(27)
    expect(nakshatraProfessionProfile(29)).toBe(getNakshatraProfession(2))
    expect(nakshatraProfessionProfile(-1).name).toBe('Revati')
  })
})
