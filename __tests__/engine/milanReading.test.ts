// Server-built Kundali Milan reading (/api/readings/milan): Free gets the
// married-life summary cards and match-making headline, Gold+ every section.

import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { analyzeMilanMarriedLife } from '@/lib/engine/milanMarriedLife'
import { analyzeMatchMaking } from '@/lib/engine/matchMaking'
import { buildMilanReading, type MilanContext } from '@/lib/readings/milan'
import { pairAshtakoot } from '@/lib/milan/pairAshtakoot'

let boy: ChartOutput
let girl: ChartOutput

const ctx = (plan: MilanContext['plan']): MilanContext => ({
  plan, lang: 'en', now: new Date('2026-06-01T00:00:00Z'), roleA: 'boy', roleB: 'girl', windowsA: [], windowsB: [],
})

beforeAll(async () => {
  boy = await calculateChart({
    name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  }, 'platinum')
  girl = await calculateChart({
    name: 'Meera', birthDate: '1992-11-03', birthTime: '06:45', utcDate: '1992-11-03', utcTime: '01:15:00',
    birthPlace: 'Mumbai', latitude: 19.08, longitude: 72.88, timezone: 'Asia/Kolkata', gender: 'female',
  }, 'platinum')
})

describe('buildMilanReading', () => {
  it('gives Free only the married-life cards and match headline', () => {
    const r = buildMilanReading(boy, girl, ctx('free'))
    expect(r.full).toBe(false)
    expect(Object.keys(r).sort()).toEqual(['full', 'married', 'match'])
    expect(Object.keys(r.married!).sort()).toEqual(['dimensions', 'home', 'moon', 'nameA', 'nameB', 'summary', 'tenth'])
    expect(Object.keys(r.match!).sort()).toEqual(['elementNote', 'headline', 'lagna', 'summary'])
    for (const d of r.married!.dimensions) expect(d).not.toHaveProperty('note')
  })

  it('keeps Gold-only text out of the Free payload', () => {
    const free = JSON.stringify(buildMilanReading(boy, girl, ctx('free')))
    const married = analyzeMilanMarriedLife(boy, girl, { bride: 'b', lang: 'en' })!
    for (const d of married.dimensions) if (d.note) expect(free).not.toContain(d.note)
    for (const f of married.findings) expect(free).not.toContain(JSON.stringify(f).slice(1, -1))
    const match = analyzeMatchMaking(boy, girl, 'en')!
    expect(free).not.toContain(JSON.stringify(match.vargas).slice(1, -1))
  })

  it('gives Gold and Platinum every section', () => {
    for (const plan of ['gold', 'platinum'] as const) {
      const r = buildMilanReading(boy, girl, ctx(plan))
      expect(r.full).toBe(true)
      if (!r.full) return
      expect(r.married?.findings.length).toBeGreaterThan(0)
      expect(r.match).not.toBeNull()
      expect(r.synastry).not.toBeNull()
      expect(r.classical).not.toBeNull()
      expect(r.gocharMuhurta).not.toBeNull()
    }
  })
})

describe('pairAshtakoot', () => {
  it('scores boy-first whichever side the boy is entered on', () => {
    const ab = pairAshtakoot(boy, girl, 'boy', 'classical', 'en')!
    const ba = pairAshtakoot(girl, boy, 'girl', 'classical', 'en')!
    expect(ab.total).toBe(ba.total)
    expect(ab.total).toBeGreaterThanOrEqual(0)
    expect(ab.total).toBeLessThanOrEqual(36)
  })
})
