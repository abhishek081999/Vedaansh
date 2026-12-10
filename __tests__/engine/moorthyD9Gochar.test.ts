// ─────────────────────────────────────────────────────────────
//  __tests__/engine/moorthyD9Gochar.test.ts
//  Moorthy Nirnaya + D9 gochar
// ─────────────────────────────────────────────────────────────

import { describe, it, expect } from 'vitest'
import {
  moorthyFromIngressDate,
  moorthyMetalFromMoonHouse,
  moorthyMetalFromWeekdayLord,
  analyzeMoorthyNirnaya,
} from '@/lib/engine/moorthyNirnaya'
import { buildTransitForecast, murtiOf } from '@/lib/engine/transitForecast'
import { analyzeD9Gochar } from '@/lib/engine/d9Gochar'
import { hasParasharaAspect, getAspectedHouses, GRAHA_ASPECTS } from '@/lib/engine/aspects'
import type { GrahaId, Rashi } from '@/types/astrology'

describe('aspects.ts restored API', () => {
  it('keeps getAspectedHouses and nodes without classical drishti', () => {
    expect(getAspectedHouses('Ju', 1)).toEqual([5, 7, 9])
    expect(GRAHA_ASPECTS.Ra).toEqual([])
    expect(hasParasharaAspect(1 as Rashi, 'Ra', 7 as Rashi)).toBe(false)
    expect(hasParasharaAspect(1 as Rashi, 'Ju', 5 as Rashi)).toBe(true)
  })
})

describe('moorthyNirnaya', () => {
  it('maps weekday lords to metals', () => {
    expect(moorthyMetalFromWeekdayLord('Su')).toBe('swarna')
    expect(moorthyMetalFromWeekdayLord('Mo')).toBe('rajata')
    expect(moorthyMetalFromWeekdayLord('Ma')).toBe('tamra')
    expect(moorthyMetalFromWeekdayLord('Sa')).toBe('loha')
  })

  it('derives moorthy from an ingress Sunday (gold)', () => {
    // 2020-01-05 was a Sunday UTC
    const m = moorthyFromIngressDate(new Date('2020-01-05T12:00:00Z'))
    expect(m.weekday).toBe('Sunday')
    expect(m.metal).toBe('swarna')
    expect(m.tone).toBe('supportive')
  })

  it('returns Ju and Sa moorthy for a fixed date', () => {
    const rows = analyzeMoorthyNirnaya(new Date('2020-06-15T12:00:00Z'))
    expect(rows.length).toBe(2)
    expect(rows.map(r => r.planetId).sort()).toEqual(['Ju', 'Sa'])
    for (const r of rows) {
      expect(r.rashi).toBeGreaterThanOrEqual(1)
      expect(r.rashi).toBeLessThanOrEqual(12)
      expect(r.ingressIso.length).toBe(10)
      expect(r.metalLabel.length).toBeGreaterThan(3)
    }
  })
})

describe('d9Gochar', () => {
  it('maps transit longitudes into D9 vs natal D9', () => {
    const report = analyzeD9Gochar({
      transitGrahas: [
        { id: 'Ju' as GrahaId, rashi: 9 as Rashi, lonSidereal: 250 },
        { id: 'Sa' as GrahaId, rashi: 10 as Rashi, lonSidereal: 285 },
        { id: 'Mo' as GrahaId, rashi: 4 as Rashi, lonSidereal: 95 },
      ],
      natalD9: [
        { id: 'Ju' as GrahaId, rashi: 5 as Rashi },
        { id: 'Sa' as GrahaId, rashi: 2 as Rashi },
        { id: 'Mo' as GrahaId, rashi: 8 as Rashi },
      ],
      d9Lagna: 1 as Rashi,
    })

    expect(report.rows.length).toBe(3)
    expect(report.d9Lagna).toBe(1)
    for (const row of report.rows) {
      expect(row.transitD9Rashi).toBeGreaterThanOrEqual(1)
      expect(row.transitD9Rashi).toBeLessThanOrEqual(12)
      expect(row.houseFromD9Lagna).toBeGreaterThanOrEqual(1)
      expect(row.houseFromD9Lagna).toBeLessThanOrEqual(12)
    }
  })
})

describe('moorthy by the Moon’s house (Phaladeepika)', () => {
  it('maps every house from the natal Moon to a metal', () => {
    const byHouse = Array.from({ length: 12 }, (_, i) => moorthyMetalFromMoonHouse(i + 1))
    expect(byHouse).toEqual([
      'swarna', 'rajata', 'tamra', 'loha', 'rajata', 'swarna',
      'tamra', 'loha', 'rajata', 'tamra', 'swarna', 'loha',
    ])
  })

  it('agrees with the Forecast’s murti for every house', () => {
    const asMurti = { swarna: 'gold', rajata: 'silver', tamra: 'copper', loha: 'iron' } as const
    for (let h = 1; h <= 12; h += 1) expect(murtiOf(h)).toBe(asMurti[moorthyMetalFromMoonHouse(h)])
  })

  it('uses the Moon’s house when a natal Moon is given, keeping the weekday as a note', () => {
    const asOf = new Date('2020-06-15T12:00:00Z')
    const general = analyzeMoorthyNirnaya(asOf)
    const personal = analyzeMoorthyNirnaya(asOf, 'en', 4 as Rashi)
    for (const g of general) {
      expect(g.method).toBe('weekday')
      expect(g.moonHouse).toBeUndefined()
      expect(g.weekdayMetal).toBe(g.metal)
    }
    for (const p of personal) {
      const g = general.find(x => x.planetId === p.planetId)!
      expect(p.method).toBe('moonHouse')
      expect(p.metal).toBe(moorthyMetalFromMoonHouse(p.moonHouse!))
      expect(p.weekdayMetal).toBe(g.metal)
      expect(p.ingressIso).toBe(g.ingressIso)
      expect(p.summary).toMatch(/from your Moon sign/)
      expect(p.summary).not.toMatch(/weekday method/)
      expect(p.weekdayMetalLabel).toBeTruthy()
    }
  })

  it('counts from the natal Moon: the Moon’s own sign at the ingress is the 1st (gold)', () => {
    const asOf = new Date('2020-06-15T12:00:00Z')
    const [ju] = analyzeMoorthyNirnaya(asOf, 'en', 1 as Rashi)
    const transitMoonSign = (((ju.moonHouse! - 1) % 12) + 1) as Rashi
    const same = analyzeMoorthyNirnaya(asOf, 'en', transitMoonSign).find(r => r.planetId === 'Ju')!
    expect(same.moonHouse).toBe(1)
    expect(same.metal).toBe('swarna')
  })

  it('gives the same metal as the Forecast for the same sign change', () => {
    // Saturn entered sidereal Capricorn on 24 Jan 2020.
    const moonRashi = 4 as Rashi
    const forecast = buildTransitForecast({
      natal: { ascRashi: 1 as Rashi, moonRashi },
      asOf: new Date('2020-01-01T12:00:00Z'),
      months: 3,
    })
    const ingress = forecast.events.find(e => e.kind === 'ingress' && e.planet === 'Sa')!
    expect(ingress.dateIso.slice(0, 7)).toBe('2020-01')
    const row = analyzeMoorthyNirnaya(new Date('2020-03-01T12:00:00Z'), 'en', moonRashi).find(r => r.planetId === 'Sa')!
    expect(row.rashi).toBe(10)
    const asMurti = { swarna: 'gold', rajata: 'silver', tamra: 'copper', loha: 'iron' } as const
    expect(asMurti[row.metal]).toBe(ingress.murti)
  })
})
