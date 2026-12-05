// Money remedies and muhurta ranges (finance/remedies.ts).

import { beforeAll, describe, expect, it } from 'vitest'
import { calculateChart } from '@/lib/engine/calculator'
import { sampleMonthlySky } from '@/lib/engine/finance/sky'
import { buildFinanceRemedies } from '@/lib/engine/finance/remedies'
import type { MoneyHouse } from '@/lib/engine/finance/bhava'
import { buildFinanceReading, type FinanceReading } from '@/lib/readings/finance'
import type { ChartOutput, GrahaData } from '@/types/astrology'

const NOW = new Date('2026-12-05T06:00:00Z')
let chart: ChartOutput
let gold: FinanceReading

beforeAll(async () => {
  chart = await calculateChart({
    name: 'T', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'X', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
  gold = buildFinanceReading(chart, { plan: 'gold', now: NOW, sky: sampleMonthlySky(NOW, 24), eclipses: [] })
})

const house = (h: Partial<MoneyHouse>): MoneyHouse => ({
  house: 2, role: 'saving', rashi: 1, lord: 'Ma', lordHouse: 1, lordDignity: 'neutral', lordCombust: false, lordRetro: false,
  occupants: [], aspectedBy: [], karakas: [], factors: [], score: 0, band: 'supportive', ...h,
} as MoneyHouse)
const graha = (id: string, dignity: string, isCombust = false) => ({ id, dignity, isCombust }) as unknown as GrahaData

describe('money remedies', () => {
  it('scores the lords of weak money houses and their own state', () => {
    const r = buildFinanceRemedies({
      houses: [
        house({ house: 2, lord: 'Ve', band: 'weak', lordHouse: 8 }),
        house({ house: 11, lord: 'Sa', band: 'strong', lordHouse: 10 }),
        house({ house: 9, lord: 'Ju', band: 'mixed', lordHouse: 4 }),
      ],
      grahas: [graha('Ve', 'debilitated'), graha('Sa', 'own'), graha('Ju', 'neutral', true)],
      current: null,
      windows: null,
      now: NOW,
    })
    const ve = r.planets.find(p => p.planet === 'Ve')!
    expect(ve.roles).toEqual(['lord-2'])
    // weak house 2 + lord in the 8th 1 + debilitated 2
    expect(ve.score).toBe(5)
    expect(ve.need).toBe('high')
    expect(Object.values(ve.teaching).flat().length).toBeGreaterThan(0)
    const ju = r.planets.find(p => p.planet === 'Ju')!
    expect(ju.roles.sort()).toEqual(['karaka', 'lord-9'])
    // mixed house 1 + combust 1
    expect(ju.need).toBe('moderate')
    expect(r.planets.find(p => p.planet === 'Sa')?.need).toBe('low')
    expect(r.planets[0].planet).toBe('Ve')
    // No windows: one range for the next 30 days.
    expect(r.muhurta).toEqual([{ kind: 'soon', purpose: 'BUSINESS', from: '2026-12-05', to: '2027-01-04' }])
  })

  it('turns peak windows into muhurta ranges that start no earlier than today', () => {
    const r = buildFinanceRemedies({
      houses: [], grahas: [], current: null, now: NOW,
      windows: { months: [], refs: [], windows: [
        { kind: 'caution', start: '2027-01', end: '2027-02', months: 2, highlights: [] },
        { kind: 'peak', start: '2026-12', end: '2027-02', months: 3, highlights: [] },
        { kind: 'peak', start: '2027-06', end: '2027-06', months: 1, highlights: [] },
      ] },
    })
    expect(r.muhurta).toEqual([
      { kind: 'peak', purpose: 'BUSINESS', from: '2026-12-05', to: '2027-02-28' },
      { kind: 'peak', purpose: 'BUSINESS', from: '2027-06-01', to: '2027-06-30' },
    ])
  })

  it('is in the Gold reading, Hindi included, and not in Free', () => {
    expect(gold.remedies?.planets.some(p => p.roles.includes('karaka'))).toBe(true)
    expect(gold.remedies?.muhurta.length).toBeGreaterThan(0)
    const hi = buildFinanceReading(chart, { plan: 'gold', lang: 'hi', now: NOW, sky: sampleMonthlySky(NOW, 24), eclipses: [] })
    expect(hi.remedies?.planets.map(p => [p.planet, p.need, p.score])).toEqual(gold.remedies?.planets.map(p => [p.planet, p.need, p.score]))
    for (const p of hi.remedies?.planets ?? []) for (const x of p.reasons) expect(x).toMatch(/[ऀ-ॿ]/)
    expect(buildFinanceReading(chart, { plan: 'free', now: NOW }).remedies).toBeNull()
  })
})
