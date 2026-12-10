// ─────────────────────────────────────────────────────────────
//  __tests__/engine/transitReturnsStars.test.ts
//  Forecast: Jupiter / Saturn returns and malefics on special stars
// ─────────────────────────────────────────────────────────────

import { describe, it, expect } from 'vitest'
import {
  buildTransitForecast,
  SPECIAL_TRANSIT_STARS,
  type ForecastNatal,
} from '@/lib/engine/transitForecast'
import type { Rashi } from '@/types/astrology'

const natal: ForecastNatal = { ascRashi: 1 as Rashi, moonRashi: 4 as Rashi }
const returns = (n: ForecastNatal, asOf: string, months: number) =>
  buildTransitForecast({ natal: n, asOf: new Date(`${asOf}T12:00:00Z`), months }).events.filter(e => e.kind === 'return')

describe('Jupiter and Saturn returns', () => {
  it('lists Saturn coming back to its birth sign (Pisces, 29 Mar 2025)', () => {
    const [sa] = returns({ ...natal, natalRashis: { Sa: 12 as Rashi } }, '2025-01-01', 6)
    expect(sa.planet).toBe('Sa')
    expect(sa.label).toBe('Saturn return')
    expect(sa.dateIso.slice(0, 7)).toBe('2025-03')
    expect(sa.detail).toContain('29½ years')
    // Aries Lagna: Pisces is the 12th house.
    expect(sa.detail).toContain('12th house')
  })

  it('calls a return already running on the first day “under way”, with the month it began', () => {
    const [ju] = returns({ ...natal, natalRashis: { Ju: 4 as Rashi } }, '2026-08-01', 3)
    expect(ju.label).toBe('Jupiter return (under way)')
    expect(ju.dateIso).toBe('2026-08-01')
    // First entry into sidereal Cancer was in Oct 2025 (then a retrograde dip back into Gemini).
    expect(ju.detail).toMatch(/since Oct 2025/)
    expect(ju.tone).toBe('supportive')
  })

  it('labels a retrograde re-entry as a revisit of the earlier return', () => {
    // Jupiter's return began in Oct 2025; it moved into Leo and goes back into Cancer in Jan 2027.
    const [ju] = returns({ ...natal, natalRashis: { Ju: 4 as Rashi } }, '2026-12-10', 6)
    expect(ju.label).toBe('Jupiter return (retrograde revisit)')
    expect(ju.dateIso.slice(0, 7)).toBe('2027-01')
    expect(ju.detail).toContain('began in Oct 2025')
  })

  it('skips the birth stay itself: a return needs most of a cycle of life', () => {
    const n = { ...natal, natalRashis: { Ju: 4 as Rashi, Sa: 12 as Rashi } }
    expect(returns({ ...n, birthIso: '2026-07-01' }, '2026-08-01', 3)).toEqual([])
    expect(returns({ ...n, birthIso: '2014-07-01' }, '2026-08-01', 3).map(e => e.planet)).toEqual(['Ju'])
    expect(returns({ ...n, birthIso: '1996-01-01' }, '2026-08-01', 3).map(e => e.planet).sort()).toEqual(['Ju', 'Sa'])
  })

  it('lists each planet once, and nothing without natal signs', () => {
    const both = returns({ ...natal, natalRashis: { Ju: 4 as Rashi, Sa: 12 as Rashi } }, '2025-01-01', 24)
    expect(both.filter(e => e.planet === 'Sa')).toHaveLength(1)
    expect(returns(natal, '2025-01-01', 24)).toEqual([])
  })

  it('writes returns in Hindi', () => {
    const r = buildTransitForecast({
      natal: { ...natal, natalRashis: { Ju: 4 as Rashi, Sa: 12 as Rashi } },
      asOf: new Date('2026-12-10T12:00:00Z'),
      months: 6,
      lang: 'hi',
    })
    const ev = r.events.filter(e => e.kind === 'return')
    expect(ev.length).toBeGreaterThan(0)
    for (const e of ev) {
      expect(e.label).toMatch(/वापसी/)
      expect(e.detail).toMatch(/[\u0900-\u097F]/)
    }
  })
})

describe('malefics on the special stars', () => {
  // Birth star Pushya (index 7): Janma Pushya, Karma Anuradha, Sanghatika Dhanishtha,
  // Samudayika Purva Bhadrapada, Vainashika Bharani (22nd), Manasa Mrigashira.
  const starNatal: ForecastNatal = { ...natal, moonNakshatra: 7 }
  const report = buildTransitForecast({ natal: starNatal, asOf: new Date('2026-12-10T12:00:00Z'), months: 24 })
  const stars = report.events.filter(e => e.kind === 'star')

  it('counts the six stars from the birth star, Vainashika as the 22nd', () => {
    expect(SPECIAL_TRANSIT_STARS.map(s => s.count)).toEqual([1, 10, 16, 18, 22, 25])
    const sa = stars.find(e => e.planet === 'Sa')!
    expect(sa.label).toBe('Saturn on your Vainashika star')
    expect(sa.detail).toMatch(/Bharani, the 22nd star/)
    expect(sa.tone).toBe('caution')
    expect(sa.dateIso.slice(0, 4)).toBe('2028')
  })

  it('only lists Saturn, Rahu, Ketu and Mars', () => {
    expect(stars.length).toBeGreaterThan(0)
    for (const e of stars) expect(['Sa', 'Ra', 'Ke', 'Ma']).toContain(e.planet)
  })

  it('dates every span inside the forecast with an end in the text', () => {
    for (const e of stars) {
      expect(e.dateIso >= report.asOfIso && e.dateIso <= report.endIso).toBe(true)
      expect(e.detail).toMatch(/^(Until \d+ \w+ \d{4}|For the rest of this forecast)/)
    }
  })

  it('shows today’s hits as their own section (Rahu on the Sanghatika star in Dec 2026)', () => {
    const v = report.viewpoints.find(x => x.id === 'stars')!
    expect(v.title).toBe('On your special stars')
    expect(v.lines.map(l => [l.planet, l.house])).toEqual([['Ra', 16]])
    expect(v.lines[0].text).toContain('Dhanishtha')
    const ra = stars.find(e => e.planet === 'Ra' && e.dateIso === report.asOfIso)
    expect(ra?.label).toBe('Rahu on your Sanghatika star')
  })

  it('leaves stars out without the birth star', () => {
    const plain = buildTransitForecast({ natal, asOf: new Date('2026-12-10T12:00:00Z'), months: 6 })
    expect(plain.events.some(e => e.kind === 'star')).toBe(false)
    expect(plain.viewpoints.some(v => v.id === 'stars')).toBe(false)
  })

  it('writes the star notes in Hindi', () => {
    const hi = buildTransitForecast({ natal: starNatal, asOf: new Date('2026-12-10T12:00:00Z'), months: 6, lang: 'hi' })
    const v = hi.viewpoints.find(x => x.id === 'stars')!
    expect(v.title).toBe('आपके विशेष नक्षत्रों पर')
    for (const l of v.lines) expect(l.text).toContain('धनिष्ठा')
    for (const e of hi.events.filter(x => x.kind === 'star')) expect(e.detail).toMatch(/[\u0900-\u097F]/)
  })
})
