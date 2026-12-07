// __tests__/engine/prashnaKarakatva.test.ts
// Class kārakatva rules read on a praśna chart: entity, lost item, investment.

import { describe, it, expect } from 'vitest'
import { brightDegrees, readKarakatva, type KarakatvaInput } from '@/lib/engine/prashnaKarakatva'
import type { Dignity, GrahaData, GrahaId, Rashi } from '@/types/astrology'

const DEV = /[ऀ-ॿ]/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.5, Me: 1.2, Ju: 0.1, Ve: 1.1, Sa: 0.05, Ra: -0.05, Ke: -0.05 }

function at(id: GrahaId, lon: number, x: { retro?: boolean; dignity?: Dignity } = {}): GrahaData {
  const rashi = (Math.floor(lon / 30) + 1) as Rashi
  const speed = (x.retro ? -1 : 1) * Math.abs(SPEED[id] ?? 0)
  return { id, name: id, rashi, degree: lon % 30, totalDegree: lon, speed, isRetro: !!x.retro || id === 'Ra' || id === 'Ke', isCombust: false, dignity: x.dignity ?? 'neutral' } as GrahaData
}

/** The entity case: Gemini lagna, Mercury in Swati, Moon in Ashwini, Mars–Jupiter–Ketu in Magha in Leo. */
const entity: KarakatvaInput = {
  ascRashi: 3,
  grahas: [
    at('Su', 220), at('Mo', 8), at('Ma', 124), at('Me', 195), at('Ju', 122),
    at('Ve', 175), at('Sa', 340, { retro: true }), at('Ra', 300.55), at('Ke', 120.55),
  ],
}

/** The investment case: Leo lagna (fixed, shirshodaya), Sun in Scorpio in the 4th, retrograde Jupiter (8th lord) in the lagna. */
const investment: KarakatvaInput = {
  ascRashi: 5,
  grahas: [
    at('Su', 225), at('Mo', 40), at('Ma', 100), at('Me', 210), at('Ju', 130, { retro: true }),
    at('Ve', 260), at('Sa', 340, { retro: true }), at('Ra', 300), at('Ke', 120),
  ],
}

const ids = (c: { id: string }[]) => c.map(x => x.id)
const byId = <C extends { id: string }>(c: C[], id: string) => c.find(x => x.id === id)

describe('Entity question', () => {
  const r = readKarakatva(entity, 'entity')
  it('reads the experience as real, maternal, female, mid to old age, come to guide', () => {
    expect(byId(r, 'entity-real')?.title).toMatch(/real/)
    expect(byId(r, 'entity-side')?.title).toMatch(/Maternal/)
    expect(byId(r, 'entity-gender')?.title).toBe('Female')
    expect(byId(r, 'entity-age')?.title).toMatch(/middle to old/)
    expect(byId(r, 'entity-purpose')?.title).toMatch(/guide/)
  })
  it('fires the general rules seen in the case', () => {
    expect(ids(r)).toEqual(expect.arrayContaining([
      'moon-ketu', 'lagna-lord-rahu', 'mars-ketu', 'jupiter-between', 'jupiter-moon-9',
      'saturn-12', 'saturn-4', 'third-active', 'ancestral-nak', 'gemini-lagna', 'place-4th', 'place-venus-saturn',
    ]))
  })
})

describe('Investment question', () => {
  const r = readKarakatva(investment, 'investment')
  it('firm, attractive offer but an 8th-house trap: do not invest', () => {
    expect(ids(r)).toEqual(expect.arrayContaining(['offer-firm', 'offer-attractive', 'stuck-money', 'support-home']))
    expect(byId(r, 'eighth-trap')?.title).toMatch(/trap/)
    expect(byId(r, 'investment-verdict')?.title).toBe('Do not invest')
  })
})

describe('Lost item: Arudha', () => {
  it('class example: an Arudha pointing south with the Sun (east) in it gives south-east', () => {
    // Cancer: Arudha direction South in the Essentials rashi table.
    const c: KarakatvaInput = { ...entity, arudha: 4, d9: { ascRashi: 1 }, grahas: [...entity.grahas.filter(g => g.id !== 'Su'), at('Su', 100)] }
    const r = readKarakatva(c, 'lost')
    expect(byId(r, 'al-element')?.detail).toMatch(/water/)
    expect(byId(r, 'al-planets')?.title).toMatch(/Sun/)
    expect(byId(r, 'al-direction')?.title).toBe('Direction: South-East')
    expect(byId(r, 'd9-material')?.detail).toMatch(/dhatu/)
  })
  it('a movable Arudha: the item has already gone', () => {
    expect(byId(readKarakatva({ ...entity, arudha: 1 }, 'lost'), 'al-mobility')?.tone).toBe('bad')
  })
})

describe('Bright degree (deeptamsha) rule', () => {
  it('retrograde planets above their point approach it; direct ones above it move away', () => {
    const b = brightDegrees({ ascRashi: 1, grahas: [at('Sa', 341, { retro: true }), at('Me', 8.9, { retro: true }), at('Ve', 39)] })
    expect(b.find(x => x.id === 'Sa')?.approaching).toBe(true)
    expect(b.find(x => x.id === 'Me')?.approaching).toBe(true)
    expect(b.find(x => x.id === 'Ve')?.approaching).toBe(false)
  })
})

describe('Hindi', () => {
  it('matches the English clue ids and is in Devanagari', () => {
    for (const [c, k] of [[entity, 'entity'], [investment, 'investment'], [{ ...entity, arudha: 7 as Rashi }, 'lost']] as const) {
      const en = readKarakatva(c, k), hi = readKarakatva(c, k, 'hi')
      expect(ids(hi)).toEqual(ids(en))
      hi.forEach(x => expect(x.title + x.detail).toMatch(DEV))
    }
  })
})
