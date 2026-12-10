// ─────────────────────────────────────────────────────────────
//  __tests__/engine/transitCombustWar.test.ts
//  Forecast: combustion, planetary war, Arudha / dasha-lord views
// ─────────────────────────────────────────────────────────────

import { describe, it, expect } from 'vitest'
import {
  buildTransitForecast,
  COMBUST_FACTOR,
  isCombust,
  scoreForecastSample,
  type ForecastNatal,
} from '@/lib/engine/transitForecast'
import type { Rashi } from '@/types/astrology'

const natal: ForecastNatal = { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi }

describe('isCombust', () => {
  it('uses each graha’s classical orb from the Sun', () => {
    expect(isCombust('Ju', 100, 110.5, false)).toBe(true)
    expect(isCombust('Ju', 100, 111.5, false)).toBe(false)
    expect(isCombust('Ma', 100, 83.5, false)).toBe(true)
    expect(isCombust('Sa', 100, 116, false)).toBe(false)
  })

  it('measures across 0° Aries', () => {
    expect(isCombust('Sa', 355, 8, false)).toBe(true)
    expect(isCombust('Sa', 8, 355, false)).toBe(true)
  })

  it('tightens the orb for a retrograde Mercury or Venus', () => {
    expect(isCombust('Me', 0, 13, false)).toBe(true)
    expect(isCombust('Me', 0, 13, true)).toBe(false)
    expect(isCombust('Ve', 0, 9, false)).toBe(true)
    expect(isCombust('Ve', 0, 9, true)).toBe(false)
  })

  it('never applies to the Sun, Rahu or Ketu', () => {
    expect(isCombust('Su', 0, 0, false)).toBe(false)
    expect(isCombust('Ra', 0, 1, false)).toBe(false)
    expect(isCombust('Ke', 0, 1, false)).toBe(false)
  })
})

describe('combustion in the forecast score', () => {
  // Moon in Cancer: Jupiter in Taurus is 11th (favourable), in Aquarius 8th (unfavourable).
  it('shrinks a good transit toward neutral', () => {
    const full = scoreForecastSample(natal, { signs: { Ju: 2 } })
    const weak = scoreForecastSample(natal, { signs: { Ju: 2 }, combust: { Ju: true } })
    const fullJu = full.drivers.find(d => d.planet === 'Ju')!
    const weakJu = weak.drivers.find(d => d.planet === 'Ju')!
    expect(fullJu.impact).toBeGreaterThan(0)
    expect(weakJu.impact).toBeCloseTo(fullJu.impact * COMBUST_FACTOR, 5)
    expect(weak.overall).toBeLessThan(full.overall)
  })

  it('softens a bad transit as well', () => {
    const full = scoreForecastSample(natal, { signs: { Ju: 11 } })
    const weak = scoreForecastSample(natal, { signs: { Ju: 11 }, combust: { Ju: true } })
    expect(weak.overall).toBeGreaterThan(full.overall)
  })

  it('says so on the driver line, in English and Hindi', () => {
    const en = scoreForecastSample(natal, { signs: { Ju: 2 }, combust: { Ju: true } })
    expect(en.drivers.find(d => d.planet === 'Ju')!.text).toContain('combust')
    const hi = scoreForecastSample(natal, { signs: { Ju: 2 }, combust: { Ju: true } }, 'hi')
    expect(hi.drivers.find(d => d.planet === 'Ju')!.text).toContain('अस्त')
    const plain = scoreForecastSample(natal, { signs: { Ju: 2 } })
    expect(plain.drivers.find(d => d.planet === 'Ju')!.text).not.toContain('combust')
  })
})

// Dec 2020 – Feb 2021: the Jupiter–Saturn great conjunction (21 Dec 2020, Saturn
// north), then Saturn and Jupiter combust around their January solar conjunctions.
describe('combustion and war events (Dec 2020 – Feb 2021)', () => {
  const report = buildTransitForecast({
    natal,
    asOf: new Date('2020-12-01T12:00:00Z'),
    months: 3,
  })
  const combust = report.events.filter(e => e.kind === 'combust')
  const wars = report.events.filter(e => e.kind === 'war')

  it('dates the Jupiter–Saturn war at the great conjunction, Saturn winning', () => {
    const ju = wars.find(e => e.label.includes('Jupiter') && e.label.includes('Saturn'))
    expect(ju?.dateIso).toBe('2020-12-21')
    expect(ju?.planet).toBe('Ju')
    expect(ju?.detail).toContain('Saturn wins')
    // Aries Lagna: Capricorn is the 10th house.
    expect(ju?.detail).toContain('10th house')
  })

  it('lists the combust spells of Saturn and Jupiter with their end dates', () => {
    const sa = combust.find(e => e.planet === 'Sa')
    const ju = combust.find(e => e.planet === 'Ju')
    expect(sa?.dateIso).toMatch(/^2021-01-0/)
    expect(sa?.detail).toMatch(/^Until \d+ Feb 2021/)
    expect(ju?.dateIso).toMatch(/^2021-01-1/)
    expect(ju?.detail).toMatch(/^Until \d+ Feb 2021/)
  })

  it('leaves Mercury’s frequent combustions out of the event list', () => {
    expect(combust.some(e => e.planet === 'Me')).toBe(false)
  })

  it('ignores a war while either graha is combust', () => {
    // Mercury met Saturn on 10 Jan 2021 while Saturn was combust.
    expect(wars.some(e => e.label.includes('Mercury') && e.label.includes('Saturn'))).toBe(false)
    // Jupiter met Venus while still combust; the war counts only once Jupiter is clear (12 Feb).
    const juEnd = combust.find(e => e.planet === 'Ju')!.detail.match(/^Until (\d+) Feb/)![1]
    const juVe = wars.find(e => e.label.includes('Jupiter') && e.label.includes('Venus'))
    expect(juVe?.dateIso).toBe(`2021-02-${juEnd.padStart(2, '0')}`)
  })

  it('lists a combust spell already running on the first day', () => {
    // 21 Jan 2021: Saturn and Jupiter are both combust at the start.
    const later = buildTransitForecast({ natal, asOf: new Date('2021-01-21T12:00:00Z'), months: 2 })
    const ongoing = later.events.filter(e => e.kind === 'combust' && e.dateIso === '2021-01-21')
    expect(ongoing.map(e => e.planet).sort()).toEqual(['Ju', 'Sa'])
  })

  it('weakens a combust graha in the score near its solar conjunction', () => {
    const mid = buildTransitForecast({ natal, asOf: new Date('2021-01-25T12:00:00Z'), months: 1 })
    expect(mid.now.drivers.find(d => d.planet === 'Sa')?.text).toContain('combust')
  })
})

describe('Arudha Lagna and dasha-lord viewpoints', () => {
  // 1 Dec 2020 (sidereal): Jupiter and Saturn in Capricorn, Rahu Taurus, Ketu Scorpio.
  const viewNatal: ForecastNatal = {
    ...natal,
    arudhaRashi: 1 as Rashi,
    natalRashis: { Ju: 4 as Rashi, Mo: 4 as Rashi },
    dashas: [{ md: 'Ju', ad: 'Sa', startIso: '2019-01-01', endIso: '2022-01-01' }],
  }
  const asOf = new Date('2020-12-01T12:00:00Z')

  it('reads the slow grahas from the Arudha Lagna', () => {
    const r = buildTransitForecast({ natal: viewNatal, asOf, months: 1 })
    const al = r.viewpoints.find(v => v.id === 'arudha')!
    expect(al.title).toContain('Aries')
    expect(al.lines.map(l => [l.planet, l.house, l.tone])).toEqual([
      ['Ju', 10, 'supportive'],
      ['Sa', 10, 'mixed'],
      ['Ra', 2, 'mixed'],
      ['Ke', 8, 'caution'],
    ])
  })

  it('applies the gochar rules from the Mahadasha lord’s birth sign', () => {
    const r = buildTransitForecast({ natal: viewNatal, asOf, months: 1 })
    const md = r.viewpoints.find(v => v.id === 'dashaLord')!
    expect(md.title).toBe('From your Mahadasha lord (Jupiter in Cancer)')
    const ju = md.lines.find(l => l.planet === 'Ju')!
    expect(ju.house).toBe(7)
    expect(ju.tone).toBe('supportive')
    expect(md.lines.find(l => l.planet === 'Sa')?.tone).toBe('caution')
  })

  it('leaves each view out when its reference point is missing', () => {
    const r = buildTransitForecast({ natal, asOf, months: 1 })
    expect(r.viewpoints).toEqual([])
    const noRashi = buildTransitForecast({ natal: { ...viewNatal, natalRashis: {} }, asOf, months: 1 })
    expect(noRashi.viewpoints.map(v => v.id)).toEqual(['arudha'])
  })

  it('skips the dasha-lord view in the Moon’s own dasha (it would repeat the main view)', () => {
    const r = buildTransitForecast({
      natal: { ...viewNatal, dashas: [{ md: 'Mo', ad: 'Ju', startIso: '2019-01-01', endIso: '2022-01-01' }] },
      asOf,
      months: 1,
    })
    expect(r.viewpoints.map(v => v.id)).toEqual(['arudha'])
  })

  it('writes the views in Hindi', () => {
    const r = buildTransitForecast({ natal: viewNatal, asOf, months: 1, lang: 'hi' })
    for (const v of r.viewpoints) {
      expect(v.title).toMatch(/[ऀ-ॿ]/)
      expect(v.intro).toMatch(/[ऀ-ॿ]/)
      for (const l of v.lines) expect(l.text).toMatch(/[ऀ-ॿ]/)
    }
  })
})
