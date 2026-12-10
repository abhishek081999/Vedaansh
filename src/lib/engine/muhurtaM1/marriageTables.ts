// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/marriageTables.ts
//  Muhurta M1 — Chapter 6 (marriage): the chapter's tables as ids
//  and numbers. Nakshatras 0–26 (Ashwini = 0); the 28-star list
//  adds Abhijit after Uttara Ashadha (see star28). Signs 1–12.
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'
import { FIXED_NAKS, FRIENDLY_NAKS, MOVABLE_NAKS, SHORT_NAKS } from './samskaraTables'

/** Events of the "Marriage" group of the samskara picker. */
export const MARRIAGE_EVENTS = [
  'marriage', 'varaVarana', 'kanyaVarana', 'loveMarriage', 'preparations', 'vadhuPravesha', 'dwiragamana',
] as const
export type MarriageEventId = (typeof MARRIAGE_EVENTS)[number]
/** Events that need the wedding date. */
export const EVENTS_NEED_WEDDING: readonly MarriageEventId[] = ['preparations', 'vadhuPravesha', 'dwiragamana']

// ── Stage 1: the ten doshas ──────────────────────────────────

export const DASHA_DOSHAS = [
  'latta', 'paata', 'yuti', 'vedha', 'jamitra', 'mrityuBaana', 'ekargala', 'upagraha', 'krantiSamya', 'dagdhaTithi',
] as const
export type DashaDosha = (typeof DASHA_DOSHAS)[number]
/** The five the chapter calls worse than the rest (Vedha only when a malefic causes it). */
export const MAJOR_DOSHAS: readonly DashaDosha[] = ['yuti', 'vedha', 'mrityuBaana', 'krantiSamya', 'dagdhaTithi']
/** Marriage is allowed when at least this many of the ten are absent. */
export const DOSHAS_MIN_AVOIDED = 6

/** Latta: the star each planet kicks (counted from its own star, itself = 1) and the result. */
export const LATTA: readonly { id: GrahaId; count: number; dir: 1 | -1; result: string }[] = [
  { id: 'Su', count: 12, dir: 1, result: 'wealth' },
  { id: 'Mo', count: 22, dir: -1, result: 'fear' }, // the full Moon; it never kicks its own (the marriage) star
  { id: 'Ma', count: 3, dir: 1, result: 'death' },
  { id: 'Me', count: 7, dir: -1, result: 'fear' },
  { id: 'Ju', count: 6, dir: 1, result: 'relative' },
  { id: 'Ve', count: 5, dir: -1, result: 'work' },
  { id: 'Sa', count: 8, dir: 1, result: 'family' },
  { id: 'Ra', count: 9, dir: -1, result: 'death' },
]

/** Paata: nakshatras in which these yogas end (Harshana, Vaidhriti, Sadhya, Vyatipata, Ganda, Shoola). */
export const PAATA_YOGAS: readonly number[] = [14, 27, 21, 17, 10, 9]

/** Yuti is worse when one of these shares the marriage star. */
export const YUTI_WORSE: readonly GrahaId[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke', 'Ve']

/**
 * Panchashalaka chakra (marriage): the star (28-list, Abhijit = 21) each star obstructs.
 * Five lines down (Rohini … Pushya to Abhijit … Jyeshtha), five across (Ashwini … Shatabhisha
 * to P.Phalguni … Swati) and two diagonals through the corners (Krittika, Bharani to Vishakha,
 * Anuradha; Ashlesha, Magha to Dhanishtha, Shravana). Matches every pair the chapter names.
 */
export const PANCHASHALAKA: Readonly<Record<number, number>> = pairs([
  [3, 21], [4, 20], [5, 19], [6, 18], [7, 17],
  [0, 10], [27, 11], [26, 12], [25, 13], [24, 14],
  [2, 15], [1, 16], [8, 23], [9, 22],
])
/**
 * Saptashalaka chakra (all other work): seven lines down (Krittika … Ashlesha to Shravana …
 * Anuradha) and seven across (Bharani … Dhanishtha to Magha … Vishakha).
 */
export const SAPTASHALAKA: Readonly<Record<number, number>> = pairs([
  [2, 22], [3, 21], [4, 20], [5, 19], [6, 18], [7, 17], [8, 16],
  [1, 9], [0, 10], [27, 11], [26, 12], [25, 13], [24, 14], [23, 15],
])

function pairs(list: [number, number][]): Record<number, number> {
  const out: Record<number, number> = {}
  for (const [a, b] of list) { out[a] = b; out[b] = a }
  return out
}

/** Ekargala: malefic yogas (Vyaghata, Ganda, Vyatipata, Vishkumbha, Shoola, Vaidhriti, Vajra, Parigha, Atiganda). */
export const EKARGALA_YOGAS: readonly number[] = [13, 10, 17, 1, 9, 27, 15, 19, 6]
/** Upagraha: count (28 stars) from the Sun's star to the Moon's. */
export const UPAGRAHA_COUNTS: readonly number[] = [5, 7, 8, 10, 14, 15, 18, 19, 21, 22, 23, 24, 25]
/** Kranti samya: Sun in one sign of a pair and the Moon in the other. */
export const KRANTI_PAIRS: readonly (readonly [number, number])[] = [[5, 1], [2, 10], [6, 12], [4, 8], [9, 3]]
/** Dagdha tithi (paksha number) by the Sun's sign. */
export const MARRIAGE_DAGDHA: Readonly<Record<number, readonly number[]>> = {
  2: [9, 12], 4: [2, 11], 6: [4, 1], 8: [3, 6], 10: [5, 8], 12: [10, 7],
}

// ── Stage 2: other doshas ────────────────────────────────────

/** Malefic eighth of the day (1–8) by weekday, Sunday first. */
export const ARDHA_YAMA: readonly number[] = [4, 7, 2, 5, 8, 3, 6]
/** Kulika muhurta (1–15) of the day and of the night by weekday, Sunday first. */
export const KULIKA_DAY: readonly number[] = [14, 12, 10, 8, 6, 4, 2]
export const KULIKA_NIGHT: readonly number[] = [13, 11, 9, 7, 5, 3, 1]
/** Combustion orbs (degrees from the Sun); the book gives none, so the usual ones. */
export const COMBUST_ORB: Readonly<Partial<Record<GrahaId, number>>> = { Mo: 12, Ma: 17, Me: 14, Ju: 11, Ve: 10, Sa: 15 }

// ── Stage 3: months, nakshatras, tithis, lagna ───────────────

/** Solar months (the Sun's sign) good for marriage; Gemini only before Harishayana. */
export const MARRIAGE_SUN_SIGNS: readonly number[] = [8, 10, 11, 1, 2, 3]
/** Allowed by local tradition: Punjab (Cancer, Leo, Virgo) and the hills (Libra too). */
export const PUNJAB_SUN_SIGNS: readonly number[] = [4, 5, 6]
export const HILLS_SUN_SIGNS: readonly number[] = [4, 5, 6, 7]

export const MARRIAGE_NAKS: readonly number[] = [...FIXED_NAKS, 4, 26, 16, 18, 14, 9, 12]
/** In an emergency, and for Yajur-vedis. */
export const MARRIAGE_EMERGENCY_NAKS: readonly number[] = [0, 13, 21, 22]
export const MARRIAGE_TITHIS: readonly number[] = [2, 3, 5, 7, 10, 11, 13]

/** Houses (from the marriage lagna) where each planet should not be; 'lord' = lagna lord. */
export const MARRIAGE_BAD_HOUSES: Readonly<Partial<Record<GrahaId | 'lord', readonly number[]>>> = {
  Su: [1, 7], Mo: [1, 6, 7, 8], Ma: [1, 7, 8, 10], Me: [7, 8], Ju: [7, 8], Ve: [3, 6, 7, 8], Sa: [1, 7, 12],
  Ra: [1, 7], Ke: [1, 7], lord: [6, 8],
}

/** Where each planet adds to the lagna's strength, and how much Vishwa-bala (total 20). */
export const VISHWA_BALA: Readonly<Partial<Record<GrahaId, { houses: readonly number[]; bala: number }>>> = {
  Su: { houses: [3, 6, 8, 11], bala: 3.5 },
  Mo: { houses: [2, 3, 11], bala: 5 },
  Ma: { houses: [3, 6, 11], bala: 1.5 },
  Me: { houses: [1, 2, 3, 4, 5, 6, 9, 10, 11], bala: 2 },
  Ju: { houses: [1, 2, 3, 4, 5, 6, 9, 10, 11], bala: 3 },
  Ve: { houses: [1, 2, 4, 5, 9, 10, 11], bala: 2 },
  Sa: { houses: [3, 6, 8, 11], bala: 1.5 },
  // Rahu and Ketu share 1.5; they can never both be in these houses.
  Ra: { houses: [3, 6, 8, 11], bala: 1.5 },
  Ke: { houses: [3, 6, 8, 11], bala: 1.5 },
}
export const VISHWA_BALA_MAX = 20
/** Grade by total: 15–20 best, 10–15 good, 5–10 medium, below 5 avoid. */
export function vishwaGrade(total: number): 'best' | 'good' | 'medium' | 'weak' {
  return total >= 15 ? 'best' : total >= 10 ? 'good' : total >= 5 ? 'medium' : 'weak'
}

/** Navamshas good in any lagna: Gemini, Virgo, Libra, Sagittarius. */
export const MARRIAGE_NAVAMSHAS: readonly number[] = [3, 6, 7, 9]
/** Movable lagna and navamsha are avoided when the Moon is in these signs. */
export const MOVABLE_BAR_MOON_SIGNS: readonly number[] = [7, 10]
/** Lagna shuddhi: benefics strong here remove many doshas; these in the 11th do too. */
export const SHUDDHI_HOUSES: readonly number[] = [1, 4, 5, 9, 10]

// ── Stage 4: Tribala ─────────────────────────────────────────

export type TribalaClass = 'benefic' | 'poojya' | 'malefic'
export const TRIBALA: Readonly<Record<'Su' | 'Mo' | 'Ju', Readonly<Record<TribalaClass, readonly number[]>>>> = {
  Su: { benefic: [3, 6, 10, 11], poojya: [1, 2, 5, 7, 9], malefic: [4, 8, 12] },
  Mo: { benefic: [1, 3, 6, 7, 10, 11], poojya: [2, 5, 9], malefic: [4, 8, 12] },
  Ju: { benefic: [2, 5, 7, 9, 11], poojya: [1, 3, 6, 10], malefic: [4, 8, 12] },
}
/** Groom: Sun and Moon. Bride: Moon and Jupiter. */
export const TRIBALA_PLANETS = { groom: ['Su', 'Mo'], bride: ['Mo', 'Ju'] } as const

export function tribalaClass(planet: 'Su' | 'Mo' | 'Ju', house: number): TribalaClass {
  const t = TRIBALA[planet]
  return t.benefic.includes(house) ? 'benefic' : t.poojya.includes(house) ? 'poojya' : 'malefic'
}

// ── Godhooli ─────────────────────────────────────────────────

/** Half a ghati (12 minutes) either side of sunset. */
export const GODHOOLI_MS = 12 * 60_000

// ── Related muhurtas ─────────────────────────────────────────

export const VARA_VARANA_NAKS: readonly number[] = [11, 20, 25, 3, 2, 10, 19, 24]
export const KANYA_VARANA_NAKS: readonly number[] = [20, 14, 21, 10, 24, 19, 16, 22, 2]
/** Love marriage: count (28 stars) from the Sun's star (Tripadi chakra). */
export const TRIPADI_COUNTS: readonly number[] = [5, 6, 10, 12, 13, 14, 15, 22, 23, 24, 26, 27, 28]
/** Preparations: days before the wedding. */
export const PREP_DAYS_BAD: readonly number[] = [3, 6, 9]
export const PREP_DAYS_GOOD: readonly number[] = [2, 4, 5, 7, 8, 10]
/** Vadhu-pravesha: days after the wedding within the first month. */
export const PRAVESHA_DAYS: readonly number[] = [2, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 17, 19, 21, 23, 25, 27, 29]
export const PRAVESHA_NAKS: readonly number[] = [...FIXED_NAKS, ...FRIENDLY_NAKS, ...SHORT_NAKS, 21, 22, 18, 9, 14]
export const DWIRAGAMANA_NAKS: readonly number[] = [...FIXED_NAKS, ...FRIENDLY_NAKS, ...SHORT_NAKS, ...MOVABLE_NAKS, 18]
export const DWIRAGAMANA_TITHIS: readonly number[] = [1, 2, 3, 5, 7, 10, 11, 13]
export const DWIRAGAMANA_LAGNAS: readonly number[] = [2, 3, 6, 7, 12]
export const DWIRAGAMANA_YEARS: readonly number[] = [1, 3, 5, 7]
export const DWIRAGAMANA_SUN_SIGNS: readonly number[] = [1, 8, 11]
