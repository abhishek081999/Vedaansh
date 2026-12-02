// __tests__/engine/dignityFriendship.test.ts
// D1 dignity carries the compound (pañcadhā) relationship with the sign lord.

import { describe, it, expect } from 'vitest'
import { compoundRelationship, getAllDignities, getDignity, isTemporalFriend } from '@/lib/engine/dignity'
import type { GrahaId, Rashi } from '@/types/astrology'

describe('temporal friendship', () => {
  it('2nd, 3rd, 4th, 10th, 11th and 12th from a planet are temporal friends', () => {
    const friends = ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as Rashi[]).filter(r => isTemporalFriend(1, r))
    expect(friends).toEqual([2, 3, 4, 10, 11, 12])
  })
})

describe('compound relationship', () => {
  it('adds natural and temporal friendship', () => {
    // Jupiter–Sun: natural friends. Sun 4th from Jupiter: temporal friend → great friend.
    expect(compoundRelationship('Ju', 'Su', 5, 8)).toBe('great_friend')
    // Same pair, Sun 7th from Jupiter: temporal enemy → neutral.
    expect(compoundRelationship('Ju', 'Su', 5, 11)).toBe('neutral')
    // Mars–Mercury: natural enemy. Mercury 2nd from Mars → neutral; 7th → great enemy.
    expect(compoundRelationship('Ma', 'Me', 3, 4)).toBe('neutral')
    expect(compoundRelationship('Ma', 'Me', 3, 9)).toBe('great_enemy')
    // Jupiter–Saturn: natural neutral. Temporal friend → friend; temporal enemy → enemy.
    expect(compoundRelationship('Ju', 'Sa', 1, 2)).toBe('friend')
    expect(compoundRelationship('Ju', 'Sa', 1, 7)).toBe('enemy')
  })
})

describe('getDignity', () => {
  it('keeps exaltation, debilitation, moolatrikona and own ahead of friendship', () => {
    const d1: Partial<Record<GrahaId, Rashi>> = { Sa: 1, Ma: 7 }
    expect(getDignity('Sa', 1, 10, d1)).toBe('debilitated')
    expect(getDignity('Ve', 7, 4, { Ve: 7 })).toBe('moolatrikona')
    expect(getDignity('Ju', 12, 20, { Ju: 12 })).toBe('own')
  })

  it('uses the compound relationship with D1 positions', () => {
    // Jupiter in Leo, Sun in Scorpio (4th from Jupiter): great friend.
    expect(getDignity('Ju', 5, 2.5, { Ju: 5, Su: 8 })).toBe('great_friend')
    // Mars in Gemini, Mercury in Sagittarius (7th from Mars): great enemy.
    expect(getDignity('Ma', 3, 10, { Ma: 3, Me: 9 })).toBe('great_enemy')
  })

  it('falls back to natural friendship without D1 positions', () => {
    expect(getDignity('Ju', 5, 2.5)).toBe('friend')
    expect(getDignity('Ma', 3, 10)).toBe('enemy')
    expect(getDignity('Ju', 7, 10)).toBe('enemy')
    expect(getDignity('Ju', 10, 10)).toBe('debilitated')
  })

  it('vargas read temporal friendship from D1, not from the varga sign', () => {
    // Jupiter's varga sign is Leo, but in D1 Jupiter is in Aries and the Sun in Libra (7th): temporal enemy.
    expect(getDignity('Ju', 5, 15, { Ju: 1, Su: 7 })).toBe('neutral')
  })

  it('getAllDignities applies the compound relationship across the chart', () => {
    const d = getAllDignities([
      { id: 'Ju', rashi: 5, degree: 2.5 },
      { id: 'Su', rashi: 8, degree: 15.9 },
      { id: 'Ma', rashi: 5, degree: 8.2 },
    ])
    expect(d.Ju).toBe('great_friend')
    // Sun in Scorpio: Mars is a natural friend, but in Leo it is 10th from the Sun, a temporal friend.
    expect(d.Su).toBe('great_friend')
    // Mars in Leo: the Sun is a natural friend, 4th from Mars → great friend.
    expect(d.Ma).toBe('great_friend')
  })
})
