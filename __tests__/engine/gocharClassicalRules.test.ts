// Classical gochar rules added on top of the base tables: Rahu/Ketu Vedha,
// milder Kantaka, BAV 4 = good, Jupiter's 8th/12th, house-lord double transit.

import { describe, expect, it } from 'vitest'
import { evaluateGochar } from '@/lib/engine/gocharRules'
import { classifySaturnFromMoon } from '@/lib/engine/sadeSati'
import { bavValue, gocharValue, natalStrengthAdjust, scoreForecastSample } from '@/lib/engine/transitForecast'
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

describe('Vipareeta Vedha', () => {
  it('eases an unfavourable transit when a graha sits in the paired favourable house', () => {
    // Saturn 12th from Moon is unfavourable; 3↔12 pair: a graha in the 3rd blocks the bad results.
    expect(evaluateGochar('Sa', { Sa: 12, Ma: 3 })).toMatchObject({ status: 'unfavourable', vipareetaBy: 'Ma', vipareetaHouse: 3 })
    // Sun and Saturn never obstruct each other.
    expect(evaluateGochar('Sa', { Sa: 12, Su: 3 })?.vipareetaBy).toBeUndefined()
    expect(evaluateGochar('Sa', { Sa: 1 })?.vipareetaBy).toBeUndefined()
  })
})

describe('natal strength', () => {
  it('fills good transits and softens bad ones for a strong natal graha', () => {
    expect(natalStrengthAdjust(0.5, 'exalted')).toBeCloseTo(0.6)
    expect(natalStrengthAdjust(-0.8, 'own')).toBeCloseTo(-0.6)
    expect(natalStrengthAdjust(0.5, 'debilitated')).toBeCloseTo(0.375)
    expect(natalStrengthAdjust(-0.5, 'debilitated')).toBeCloseTo(-0.6)
    expect(natalStrengthAdjust(0.5, 'neutral')).toBe(0.5)
  })
})

describe('dasha gate on life areas', () => {
  // Aries Lagna. Jupiter in Libra sits on the 7th: relationships get a lift.
  const natal = { ascRashi: 1 as Rashi, moonRashi: 1 as Rashi }
  const signs = { Ju: 7 as Rashi }
  const rel = (md: 'Ve' | 'Me') => scoreForecastSample(natal, { signs, md }).areas.find(a => a.id === 'relationships')!

  it('mutes an area the dasha lords do not rule or occupy', () => {
    const linked = rel('Ve') // Venus rules Libra, the 7th
    const quiet = rel('Me')  // Mercury rules the 3rd / 6th only
    expect(linked.dashaLinked).toBe(true)
    expect(quiet.dashaLinked).toBe(false)
    expect(Math.abs(quiet.score - 50)).toBeLessThan(Math.abs(linked.score - 50))
    expect(quiet.notes.join(' ')).toMatch(/does not involve this area/)
  })
})
