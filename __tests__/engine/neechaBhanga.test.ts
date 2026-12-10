import { describe, it, expect } from 'vitest'
import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { assessNeechaBhanga, markNeechaBhanga, isFallenDebility, hasNeechaBhanga } from '@/lib/engine/neechaBhanga'

const g = (id: GrahaId, rashi: Rashi, dignity = 'neutral'): GrahaData =>
  ({ id, rashi, dignity, isCombust: false, isRetro: false, name: id }) as GrahaData

describe('Neecha Bhanga', () => {
  it('does not let the Moon cancel from the Moon (it is always 1st from itself)', () => {
    // Mars debilitated in Cancer; the Moon, lord of Cancer, is not in a kendra from the Aries lagna.
    const grahas = [g('Ma', 4, 'debilitated'), g('Mo', 5)]
    expect(assessNeechaBhanga(grahas[0], grahas, 1)!.cancelled).toBe(false)
  })

  it('marks only the birth-chart objects it was given', () => {
    // Virgo lagna: Venus 10th from the Scorpio Moon cancels both Moon and Saturn.
    const grahas = [g('Mo', 8, 'debilitated'), g('Sa', 1, 'debilitated'), g('Ve', 5, 'great_enemy'), g('Ma', 7)]
    markNeechaBhanga(grahas, 6)
    expect(hasNeechaBhanga(grahas[0])).toBe(true)
    expect(isFallenDebility(grahas[0])).toBe(false)
    expect(isFallenDebility(grahas[1])).toBe(false)
    // A Navamsha row of the Moon is a different object and stays a plain debilitation.
    expect(isFallenDebility(g('Mo', 8, 'debilitated'))).toBe(true)
  })
})
