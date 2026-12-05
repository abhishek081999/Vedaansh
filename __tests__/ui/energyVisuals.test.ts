// Energy-cycle visuals parse window ages from the engine's display text
// (English and Hindi) and find the next window after the current age.

import { describe, expect, it } from 'vitest'
import { nextWindow, windowShape } from '@/features/planets/energyVisuals'
import type { EnergyWindow, PlanetaryEnergyCycle } from '@/lib/engine/planetaryEnergyCycles'

const w = (ages: string, kind: EnergyWindow['kind'] = 'activation', active = false): EnergyWindow =>
  ({ label: `L ${ages}`, ages, kind, active })

describe('windowShape', () => {
  it('reads spans, points, repeating cycles and always-on fields', () => {
    expect(windowShape(w('36–38', 'release'))).toEqual({ type: 'span', start: 36, end: 38 })
    expect(windowShape(w('29-32', 'lock'))).toEqual({ type: 'span', start: 29, end: 32 })
    expect(windowShape(w('24'))).toEqual({ type: 'point', at: 24 })
    expect(windowShape(w('Every 7 years', 'cycle'))).toEqual({ type: 'every', step: 7 })
    expect(windowShape(w('हर 14 वर्ष'))).toEqual({ type: 'every', step: 14 })
    expect(windowShape(w('Lifelong', 'cycle'))).toEqual({ type: 'always' })
    expect(windowShape(w('जन्मकालीन / निरंतर', 'cycle'))).toEqual({ type: 'always' })
  })

  it('ignores windows that are not about age', () => {
    expect(windowShape(w('Pada 2'))).toBeNull()
    expect(windowShape(w('Purva Bhadra · Hasta · Virgo', 'cycle'))).toBeNull()
    expect(windowShape(w('Bhog'))).toBeNull()
  })
})

describe('nextWindow', () => {
  const cycle = (windows: EnergyWindow[]) => ({ windows }) as unknown as PlanetaryEnergyCycle

  it('reports a running timed window first', () => {
    const c = cycle([w('29–32', 'lock'), w('36–38', 'release', true), w('42–45', 'lock')])
    expect(nextWindow(c, 36)).toEqual({ kind: 'now', label: 'L 36–38' })
  })

  it('finds the earliest window after the current age, across repeating cycles', () => {
    const c = cycle([w('42–45', 'lock'), w('Every 7 years', 'cycle')])
    expect(nextWindow(c, 36)).toEqual({ kind: 'next', label: 'L 42–45', at: 42, years: 6 })
    expect(nextWindow(cycle([w('Every 7 years', 'cycle')]), 36)).toEqual({ kind: 'next', label: 'L Every 7 years', at: 42, years: 6 })
  })

  it('returns null when nothing is timed', () => {
    expect(nextWindow(cycle([w('Lifelong', 'cycle', true)]), 36)).toBeNull()
    expect(nextWindow(cycle([w('Pada 1')]), 36)).toBeNull()
  })
})
