// Classical gochar rules added on top of the base tables: Rahu/Ketu Vedha,
// milder Kantaka, BAV 4 = good, Jupiter's 8th/12th, house-lord double transit.

import { describe, expect, it } from 'vitest'
import { evaluateGochar } from '@/lib/engine/gocharRules'
import { classifySaturnFromMoon } from '@/lib/engine/sadeSati'
import { bavValue, gocharValue, scoreForecastSample } from '@/lib/engine/transitForecast'
import type { Rashi } from '@/types/astrology'

describe('Rahu / Ketu Vedha', () => {
  it('blocks Rahu in the 3rd from Moon when a graha sits in the 12th', () => {
    expect(evaluateGochar('Ra', { Ra: 3, Sa: 12 })).toMatchObject({ status: 'vedha', vedhaBy: 'Sa', vedhaHouse: 12 })
    expect(evaluateGochar('Ke', { Ke: 11, Ma: 5 })).toMatchObject({ status: 'vedha', vedhaBy: 'Ma' })
    expect(evaluateGochar('Ra', { Ra: 6, Ju: 2 })?.status).toBe('favourable')
  })
})

describe('Kantaka Shani', () => {
  it('keeps the 4th as Kantaka and counts the 7th and 10th as the milder form', () => {
    expect(classifySaturnFromMoon(4)).toBe('kantaka')
    expect(classifySaturnFromMoon(7)).toBe('kantaka_minor')
    expect(classifySaturnFromMoon(10)).toBe('kantaka_minor')
    expect(classifySaturnFromMoon(5)).toBe('clear')
  })
})

describe('Bhinnashtakavarga bindus', () => {
  it('treats 4 or more as supportive and 3 or fewer as weak', () => {
    expect(bavValue(4)).toBeGreaterThan(0)
    expect(bavValue(8)).toBe(1)
    expect(bavValue(3)).toBeLessThan(0)
    expect(bavValue(0)).toBe(-1)
    expect(bavValue(5)).toBeGreaterThan(bavValue(4))
  })
})

describe('Jupiter in the 8th / 12th from Moon', () => {
  it('weighs more than its other bad houses but less than a malefic in the same house', () => {
    expect(gocharValue('Ju', 'unfavourable', 8)).toBe(-0.7)
    expect(gocharValue('Ju', 'unfavourable', 12)).toBe(-0.7)
    expect(gocharValue('Ju', 'unfavourable', 6)).toBe(-0.45)
    expect(gocharValue('Sa', 'unfavourable', 8)).toBe(-0.9)
    expect(gocharValue('Ju', 'unfavourable', 12, 12 as Rashi)).toBe(-0.35) // own sign halves it
  })
})

describe('double transit via the house lord', () => {
  // Aries Lagna: 7th = Libra, lord Venus. Saturn sits in Libra; Jupiter in Cancer
  // does not touch Libra but aspects Capricorn (its 7th), where natal Venus is.
  const natal = { ascRashi: 1 as Rashi, moonRashi: 1 as Rashi }
  const signs = { Ju: 4 as Rashi, Sa: 7 as Rashi }
  const rel = (n: typeof natal & { natalRashis?: Record<string, Rashi> }) =>
    scoreForecastSample(n, { signs }).areas.find(a => a.id === 'relationships')!

  it('needs the natal lord to count', () => {
    expect(rel(natal).doubleTransit).toBe(false)
  })

  it('counts Jupiter on the 7th lord plus Saturn on the 7th house', () => {
    const area = rel({ ...natal, natalRashis: { Ve: 10 as Rashi } })
    expect(area.doubleTransit).toBe(true)
    expect(area.notes.join(' ')).toMatch(/7th house or its lord Venus/)
  })
})
