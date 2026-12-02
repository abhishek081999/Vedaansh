// ─────────────────────────────────────────────────────────────
//  src/lib/engine/dignity.ts
//  Planetary dignity tables: exaltation, debilitation,
//  own sign, moolatrikona, friendships
//  Source: Brihat Parashara Hora Shastra
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi, Dignity, YuddhaResult } from '@/types/astrology'

// ── Exaltation signs and exact degrees ───────────────────────

export const EXALTATION_SIGN: Record<string, Rashi> = {
  Su: 1,   // Aries (exact: 10°)
  Mo: 2,   // Taurus (exact: 3°)
  Ma: 10,  // Capricorn (exact: 28°)
  Me: 6,   // Virgo (exact: 15°)
  Ju: 4,   // Cancer (exact: 5°)
  Ve: 12,  // Pisces (exact: 27°)
  Sa: 7,   // Libra (exact: 20°)
  Ra: 2,   // Taurus (traditional: Gemini in some schools)
  Ke: 8,   // Scorpio (opposite of Rahu)
}

export const EXALTATION_DEGREE: Partial<Record<GrahaId, number>> = {
  Su: 10, Mo: 3, Ma: 28, Me: 15, Ju: 5, Ve: 27, Sa: 20,
}

export const DEBILITATION_SIGN: Record<string, Rashi> = {
  Su: 7,   // Libra
  Mo: 8,   // Scorpio
  Ma: 4,   // Cancer
  Me: 12,  // Pisces
  Ju: 10,  // Capricorn
  Ve: 6,   // Virgo
  Sa: 1,   // Aries
  Ra: 8,   // Scorpio
  Ke: 2,   // Taurus
}

// ── Own signs (Swakshetra) ────────────────────────────────────

export const OWN_SIGNS: Record<string, Rashi[]> = {
  Su: [5],           // Leo
  Mo: [4],           // Cancer
  Ma: [1, 8],        // Aries, Scorpio
  Me: [3, 6],        // Gemini, Virgo
  Ju: [9, 12],       // Sagittarius, Pisces
  Ve: [2, 7],        // Taurus, Libra
  Sa: [10, 11],      // Capricorn, Aquarius
  Ra: [],            // No own sign
  Ke: [],
}

// ── Moolatrikona signs and degree ranges ──────────────────────

export const MOOLATRIKONA_SIGN: Record<string, Rashi> = {
  Su: 5,   // Leo (0°–20°)
  Mo: 2,   // Taurus (4°–20°) — some texts: 4–30°
  Ma: 1,   // Aries (0°–12°)
  Me: 6,   // Virgo (15°–20°)
  Ju: 9,   // Sagittarius (0°–10°)
  Ve: 7,   // Libra (0°–15°)
  Sa: 11,  // Aquarius (0°–20°)
}

export const MOOLATRIKONA_RANGE: Partial<Record<GrahaId, [number, number]>> = {
  Su: [0, 20],
  Mo: [4, 20],
  Ma: [0, 12],
  Me: [15, 20],
  Ju: [0, 10],
  Ve: [0, 15],
  Sa: [0, 20],
}

// ── Natural friendship table (Naisargika Maitri) ─────────────
// Source: BPHS Chapter 3

export const NATURAL_FRIENDS: Record<string, GrahaId[]> = {
  Su: ['Mo', 'Ma', 'Ju'],
  Mo: ['Su', 'Me'],
  Ma: ['Su', 'Mo', 'Ju'],
  Me: ['Su', 'Ve'],
  Ju: ['Su', 'Mo', 'Ma'],
  Ve: ['Me', 'Sa'],
  Sa: ['Me', 'Ve'],
  Ra: ['Ve', 'Sa'],
  Ke: ['Ve', 'Sa'],
}

export const NATURAL_ENEMIES: Record<string, GrahaId[]> = {
  Su: ['Ve', 'Sa'],
  Mo: ['Ra', 'Ke'],
  Ma: ['Me'],
  Me: ['Mo'],
  Ju: ['Me', 'Ve'],
  Ve: ['Su', 'Mo'],
  Sa: ['Su', 'Mo', 'Ma'],
  Ra: ['Su', 'Mo', 'Ma'],
  Ke: ['Su', 'Mo', 'Ma'],
}

// ── Dignity calculation ───────────────────────────────────────

/**
 * Dignity of a planet in a sign: exalted, debilitated, moolatrikona, own,
 * else its relationship with the sign's lord.
 *
 * With `d1` (each planet's rāśi in the birth chart) the relationship is the
 * BPHS compound (pañcadhā) one: natural friendship combined with temporal
 * friendship between the planet and the lord in D1, giving great friend …
 * great enemy. Vargas pass the same D1 positions, since temporal friendship is
 * read from the rāśi chart. Without `d1`, natural friendship alone is used.
 */
export function getDignity(
  graha: GrahaId,
  rashi: Rashi,
  degreeInSign: number,
  d1?: Partial<Record<GrahaId, Rashi>>,
): Dignity {
  // Exaltation (within orb of 3° of exact = "deepest exaltation")
  if (EXALTATION_SIGN[graha] === rashi) return 'exalted'

  // Debilitation
  if (DEBILITATION_SIGN[graha] === rashi) return 'debilitated'

  // Moolatrikona
  const mtrSign  = MOOLATRIKONA_SIGN[graha]
  const mtrRange = MOOLATRIKONA_RANGE[graha]
  if (
    mtrSign === rashi &&
    mtrRange &&
    degreeInSign >= mtrRange[0] &&
    degreeInSign <= mtrRange[1]
  ) {
    return 'moolatrikona'
  }

  // Own sign (also catches moolatrikona sign outside the range → 'own')
  if (OWN_SIGNS[graha]?.includes(rashi)) return 'own'

  const lord = RASHI_LORD[rashi]
  if (!lord || lord === graha) return 'neutral'
  const from = d1?.[graha], at = d1?.[lord]
  return from && at ? compoundRelationship(graha, lord, from, at) : naturalRelationship(graha, lord)
}

export type CompoundRelationship = 'great_friend' | 'friend' | 'neutral' | 'enemy' | 'great_enemy'

/** Tatkālika maitrī: a planet 2nd, 3rd, 4th, 10th, 11th or 12th from another is its temporal friend. */
export function isTemporalFriend(fromRashi: Rashi, toRashi: Rashi): boolean {
  return [1, 2, 3, 9, 10, 11].includes((toRashi - fromRashi + 12) % 12)
}

/**
 * Pañcadhā maitrī (BPHS ch. 3): natural friend (+1) / neutral (0) / enemy (−1)
 * plus temporal friend (+1) / enemy (−1), from `graha` (in `grahaRashi`)
 * towards `other` (in `otherRashi`).
 */
export function compoundRelationship(graha: GrahaId, other: GrahaId, grahaRashi: Rashi, otherRashi: Rashi): CompoundRelationship {
  const n = naturalRelationship(graha, other)
  const sum = (n === 'friend' ? 1 : n === 'enemy' ? -1 : 0) + (isTemporalFriend(grahaRashi, otherRashi) ? 1 : -1)
  return (['great_enemy', 'enemy', 'neutral', 'friend', 'great_friend'] as const)[sum + 2]
}

/** Each graha's rāśi, for the `d1` argument of getDignity. */
export const d1Rashis = (grahas: ReadonlyArray<{ id: GrahaId; rashi: Rashi }>): Partial<Record<GrahaId, Rashi>> =>
  Object.fromEntries(grahas.map(g => [g.id, g.rashi]))

// Lord of each rashi (index 1–12)
const RASHI_LORD: GrahaId[] = ['Su', 'Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']

export type JagradadiAvastha = 'Jagrat' | 'Swapna' | 'Sushupti'

/**
 * Jagradadi avastha (BPHS ch. 45): exaltation / own sign (incl. moolatrikona)
 * → Jagrat; friend's or neutral sign → Swapna; enemy's sign or debilitation
 * → Sushupti. Friendship is natural (naisargika) with the sign lord.
 */
export function getJagradadiAvastha(graha: GrahaId, rashi: Rashi, dignity: Dignity): JagradadiAvastha {
  if (dignity === 'exalted' || dignity === 'moolatrikona' || dignity === 'own') return 'Jagrat'
  if (dignity === 'debilitated') return 'Sushupti'
  const lord = RASHI_LORD[rashi]
  if (lord === graha) return 'Jagrat'
  return naturalRelationship(graha, lord) === 'enemy' ? 'Sushupti' : 'Swapna'
}

/**
 * Get dignity for all grahas given their rashi placements
 */
export function getAllDignities(
  grahas: Array<{ id: GrahaId; rashi: Rashi; degree: number }>,
): Record<GrahaId, Dignity> {
  const result = {} as Record<GrahaId, Dignity>
  const d1 = d1Rashis(grahas)
  for (const g of grahas) {
    result[g.id] = getDignity(g.id, g.rashi, g.degree, d1)
  }
  return result
}

/**
 * Is the planet combust (too close to Sun)?
 * Combustion orbs per BPHS
 */
const COMBUST_ORBS: Partial<Record<GrahaId, number>> = {
  Mo: 12, Ma: 17, Me: 14, Ju: 11, Ve: 10, Sa: 15,
}

export function isCombust(
  graha: GrahaId,
  planetLon: number,
  sunLon: number,
): boolean {
  const orb = COMBUST_ORBS[graha]
  if (!orb) return false
  let diff = Math.abs(planetLon - sunLon) % 360
  if (diff > 180) diff = 360 - diff
  return diff < orb
}

/**
 * Is a planet in its deepest exaltation (within 1° of exact degree)?
 */
export function isDeepExaltation(
  graha: GrahaId,
  rashi: Rashi,
  degreeInSign: number,
): boolean {
  if (EXALTATION_SIGN[graha] !== rashi) return false
  const exactDeg = EXALTATION_DEGREE[graha]
  if (exactDeg === undefined) return false
  return Math.abs(degreeInSign - exactDeg) <= 1
}

/**
 * Natural relationship between two planets
 */
export function naturalRelationship(
  graha: GrahaId,
  other: GrahaId,
): 'friend' | 'neutral' | 'enemy' {
  if (NATURAL_FRIENDS[graha]?.includes(other)) return 'friend'
  if (NATURAL_ENEMIES[graha]?.includes(other)) return 'enemy'
  return 'neutral'
}

// ── Yuddha (Planetary War) ────────────────────────────────────

/**
 * Planetary War (Yuddha) Rules (from Phaladipika)
 * 
 * When Mercury and Venus are within 1° of each other, they are in war.
 * The planet with higher longitude wins the war.
 * 
 * Effects:
 * - Winner: Gains strength, positive results enhanced
 * - Loser: Becomes weak, significations suffer
 * 
 * Note: Some texts say the war orb differs:
 * - Mercury: 1° orb
 * - Venus: 0.5° orb (some say 1°)
 * 
 * We use 1° for both as the most common interpretation.
 */

const YUDDHA_ORB = 1.0  // degrees

/**
 * Check if Mercury and Venus are in planetary war
 * 
 * @param mercuryLon - Sidereal longitude of Mercury
 * @param venusLon - Sidereal longitude of Venus
 * @returns YuddhaResult with war status and winner
 */
export function checkYuddha(mercuryLon: number, venusLon: number): YuddhaResult {
  // Calculate angular distance
  let diff = Math.abs(mercuryLon - venusLon) % 360
  if (diff > 180) diff = 360 - diff
  
  // Not in war if distance exceeds orb
  if (diff > YUDDHA_ORB) {
    return {
      isWarring: false,
      planets: [],
      winner: null,
      loser: null,
      degreeDifference: diff,
      orb: YUDDHA_ORB,
    }
  }
  
  // In war - determine winner (higher longitude wins)
  const mercuryNormalized = ((mercuryLon % 360) + 360) % 360
  const venusNormalized = ((venusLon % 360) + 360) % 360
  
  // Winner is the one with higher longitude
  const winner = mercuryNormalized > venusNormalized ? 'Me' : 'Ve'
  const loser = winner === 'Me' ? 'Ve' : 'Me'
  
  return {
    isWarring: true,
    planets: ['Me', 'Ve'],
    winner,
    loser,
    degreeDifference: diff,
    orb: YUDDHA_ORB,
  }
}

/**
 * Get Yuddha result for a specific planet
 * Returns null if the planet is not involved in war
 */
export function getYuddhaForPlanet(
  planetId: GrahaId,
  mercuryLon: number,
  venusLon: number,
): YuddhaResult {
  const result = checkYuddha(mercuryLon, venusLon)
  
  // Only Me and Ve can be in war
  if (planetId !== 'Me' && planetId !== 'Ve') {
    return {
      isWarring: false,
      planets: [],
      winner: null,
      loser: null,
      degreeDifference: result.degreeDifference,
      orb: YUDDHA_ORB,
    }
  }
  
  return result
}
