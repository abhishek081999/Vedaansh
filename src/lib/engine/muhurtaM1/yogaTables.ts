// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/yogaTables.ts
//  Muhurta M1 — Chapter 3 tables (general auspicious and
//  inauspicious yogas) as ids and numbers. Weekday 0 = Sunday;
//  nakshatra 0 = Ashwini … 26 = Revati, 27 = Abhijit; tithis by
//  paksha number 1–15 unless said otherwise; month 0 = Chaitra.
// ─────────────────────────────────────────────────────────────

import type { M1Purpose } from './tables'

// Nakshatra indices used in the tables below.
const N = {
  ashwini: 0, bharani: 1, krittika: 2, rohini: 3, mrigashira: 4, ardra: 5, punarvasu: 6, pushya: 7,
  ashlesha: 8, magha: 9, purvaPhalguni: 10, uttaraPhalguni: 11, hasta: 12, chitra: 13, swati: 14,
  vishakha: 15, anuradha: 16, jyeshtha: 17, mula: 18, purvaAshadha: 19, uttaraAshadha: 20,
  shravana: 21, dhanishtha: 22, shatabhisha: 23, purvaBhadrapada: 24, uttaraBhadrapada: 25, revati: 26,
} as const

// ── A. Tithi + weekday (Table 3.1) ───────────────────────────

/** Siddha: tithi group → the weekday that makes it Siddha. */
export const SIDDHA_VAAR: Readonly<Record<string, number>> = { nanda: 5, bhadra: 3, jaya: 2, rikta: 6, purna: 4 }

/** Mrityu: tithi group → weekdays that make it Mrityu. */
export const MRITYU_VAAR: Readonly<Record<string, readonly number[]>> = {
  nanda: [0, 2], bhadra: [5, 1], jaya: [3], rikta: [4], purna: [6],
}

/** Kakracha: weekday number (Sunday = 1) + paksha tithi = 13. */
export const KAKRACHA_SUM = 13

/** Samvartaka: Pratipada on Wednesday, Saptami on Sunday. */
export const SAMVARTAKA: readonly { vaar: number; tithi: number }[] = [{ vaar: 3, tithi: 1 }, { vaar: 0, tithi: 7 }]

/** The paksha tithi that forms each yoga on each weekday (index = weekday). */
export const DAGDHA_TITHI: readonly number[] = [12, 11, 5, 3, 6, 8, 9]
export const VISHA_TITHI: readonly number[] = [4, 6, 7, 2, 8, 9, 7]
export const HUTASHANA_TITHI: readonly number[] = [12, 6, 7, 8, 9, 10, 11]

/** Check ids the chapter stresses for journeys. */
export const JOURNEY_STRESS: readonly string[] = ['mrityuYoga', 'dagdhaTithi', 'vishaYoga', 'hutashana', 'dagdhaNakshatra', 'yamaghanta']

// ── B. Weekday + nakshatra (Table 3.2) ───────────────────────

/** Amrita Siddhi: the nakshatra for each weekday. */
export const AMRITA_SIDDHI: readonly number[] = [N.hasta, N.mrigashira, N.ashwini, N.anuradha, N.pushya, N.revati, N.rohini]

/** Amrita Siddhi pairs to avoid for a purpose (weekday → purpose). */
export const AMRITA_SIDDHI_EXCEPT: Readonly<Record<number, M1Purpose>> = { 2: 'house', 6: 'journey', 4: 'marriage' }

/** Madhusarpisha: an Amrita Siddhi pair falling on this paksha tithi (index = weekday). */
export const MADHUSARPISHA_TITHI: readonly number[] = [5, 6, 7, 8, 9, 10, 11]

/** Sarvartha Siddhi nakshatras by weekday (includes every Amrita Siddhi pair). Sunday as printed in the book. */
export const SARVARTHA_SIDDHI: readonly (readonly number[])[] = [
  [N.hasta, N.mula, N.uttaraPhalguni, N.uttaraAshadha, N.uttaraBhadrapada, N.pushya, N.ashlesha],
  [N.shravana, N.rohini, N.mrigashira, N.pushya, N.anuradha],
  [N.ashwini, N.uttaraBhadrapada, N.krittika, N.ashlesha],
  [N.rohini, N.anuradha, N.hasta, N.krittika, N.mrigashira],
  [N.revati, N.anuradha, N.ashwini, N.punarvasu, N.pushya],
  [N.revati, N.anuradha, N.ashwini, N.punarvasu, N.shravana],
  [N.shravana, N.rohini, N.swati],
]

/** Dagdha (by nakshatra) and Yamaghanta: the nakshatra for each weekday. */
export const DAGDHA_NAKSHATRA: readonly number[] = [N.bharani, N.chitra, N.uttaraAshadha, N.dhanishtha, N.uttaraPhalguni, N.jyeshtha, N.revati]
export const YAMAGHANTA: readonly number[] = [N.magha, N.vishakha, N.ardra, N.mula, N.krittika, N.rohini, N.hasta]

// ── C. Month and tithi combinations (Tables 3.3–3.5) ─────────

/** Masa-Shoonya tithis by lunar month: [Shukla paksha tithis, Krishna paksha tithis]. */
export const MASA_SHOONYA_TITHI: readonly (readonly [readonly number[], readonly number[]])[] = [
  [[8, 9], [8, 9]], // Chaitra
  [[12], [12]], // Vaishakha
  [[13], [14]], // Jyeshtha
  [[7], [6]], // Ashadha
  [[2, 3], [2, 3]], // Shravana
  [[1, 2], [1, 2]], // Bhadrapada
  [[10, 11], [10, 11]], // Ashvina
  [[14], [5]], // Kartika
  [[7, 8], [7, 8]], // Margashirsha
  [[4, 5], [4, 5]], // Pausha
  [[2], [5]], // Magha
  [[3], [4]], // Phalguna
]

/** Masa-Shoonya nakshatras by lunar month. */
export const MASA_SHOONYA_NAKSHATRA: readonly (readonly number[])[] = [
  [N.ashwini, N.rohini],
  [N.chitra, N.swati],
  [N.uttaraAshadha, N.pushya],
  [N.purvaPhalguni, N.dhanishtha],
  [N.uttaraAshadha, N.shravana],
  [N.shatabhisha, N.revati],
  [N.purvaBhadrapada],
  [N.krittika, N.magha],
  [N.chitra, N.vishakha],
  [N.ardra, N.ashwini],
  [N.shravana, N.mula],
  [N.bharani, N.jyeshtha],
]

/** Masa-Shoonya rashi: the Moon's sign (1–12) to avoid in each lunar month. */
export const MASA_SHOONYA_RASHI: readonly number[] = [11, 12, 2, 3, 1, 6, 8, 7, 9, 4, 10, 5]

/** Tithi-Shoonya nakshatras by paksha tithi. */
export const TITHI_SHOONYA_NAKSHATRA: Readonly<Record<number, readonly number[]>> = {
  1: [N.uttaraAshadha],
  2: [N.anuradha],
  3: [N.uttaraPhalguni, N.uttaraAshadha, N.uttaraBhadrapada],
  5: [N.magha],
  6: [N.rohini],
  7: [N.hasta, N.mula],
  8: [N.purvaBhadrapada],
  9: [N.krittika],
  11: [N.rohini],
  12: [N.ashlesha],
  13: [N.chitra, N.swati],
}

/** Tithi-Shoonya lagnas (signs 1–12) by paksha tithi. Madhya-desha only. */
export const TITHI_SHOONYA_LAGNA: Readonly<Record<number, readonly number[]>> = {
  1: [7, 10], 3: [5, 10], 5: [3, 6], 7: [9, 4], 9: [4, 5], 11: [9, 12], 13: [2, 12],
}

// ── D. The 28 yogas of weekday + nakshatra (Table 3.6) ───────

export const ANANDADI_YOGAS = [
  'ananda', 'kaladanda', 'dhumra', 'dhata', 'saumya', 'dhwamsha', 'ketu', 'shrivatsa', 'vajra', 'mudgara',
  'chhatra', 'mitra', 'manasa', 'padma', 'lumba', 'utpata', 'mrityu', 'kana', 'siddhi', 'shubha',
  'amrita', 'mushala', 'gada', 'matanga', 'rakshasa', 'chara', 'susthira', 'pravardhamana',
] as const
export type AnandadiYoga = (typeof ANANDADI_YOGAS)[number]

/** Benefic members of the 28 (Matanga follows the chapter's list: malefic). */
export const ANANDADI_BENEFIC: readonly AnandadiYoga[] = [
  'ananda', 'dhata', 'saumya', 'ketu', 'shrivatsa', 'chhatra', 'mitra', 'manasa', 'siddhi', 'shubha',
  'amrita', 'chara', 'susthira', 'pravardhamana',
]

/** Starting star of the count for each weekday, as a position in the 28-star list (with Abhijit). */
export const ANANDADI_START: readonly number[] = [0, 4, 8, 12, 16, 20, 24] // Ashwini, Mrigashira, Ashlesha, Hasta, Anuradha, U.Ashadha, Shatabhisha

/** Position 0–27 in the 28-star list (Abhijit after Uttara Ashadha). */
export function star28(nak: number, abhijit: boolean): number {
  if (abhijit) return 21
  return nak <= 20 ? nak : nak + 1
}

/** 1-based count from star `from` to star `to` in the 28-star list. */
export function count28(from: number, to: number): number {
  return ((to - from + 28) % 28) + 1
}

export function anandadiYoga(vaar: number, pos28: number): AnandadiYoga {
  return ANANDADI_YOGAS[count28(ANANDADI_START[vaar], pos28) - 1]
}

// ── E. Tithi + weekday + nakshatra ───────────────────────────

/** Bhadra tithis on a malefic weekday (Sunday, Tuesday, Saturday) start the Pushkara yogas. */
export const PUSHKARA_TITHIS: readonly number[] = [2, 7, 12]
export const PUSHKARA_VAARS: readonly number[] = [0, 2, 6]
export const TRIPUSHKARA_NAKSHATRAS: readonly number[] = [N.vishakha, N.uttaraPhalguni, N.purvaBhadrapada, N.punarvasu, N.krittika, N.uttaraAshadha]
export const DWIPUSHKARA_NAKSHATRAS: readonly number[] = [N.dhanishtha, N.chitra, N.mrigashira]

// ── F. Sun and Moon positions ────────────────────────────────

/** Panchaka: the Moon in Aquarius or Pisces. */
export const PANCHAKA_SIGNS: readonly number[] = [11, 12]

export const BAANAS = ['roga', 'agni', 'nripa', 'chora', 'mrityu'] as const
export type Baana = (typeof BAANAS)[number]

/**
 * Baana by the Sun's completed degree in its sign: add `add`, divide by 9, remainder 5.
 * Each one is avoided for its occasion, on its weekday and at its time of day.
 */
export const BAANA_RULES: Readonly<Record<Baana, { add: number; purpose: M1Purpose; vaar: number; time: 'night' | 'always' | 'day' | 'sandhya' }>> = {
  roga: { add: 6, purpose: 'education', vaar: 0, time: 'night' },
  agni: { add: 3, purpose: 'house', vaar: 2, time: 'always' },
  nripa: { add: 1, purpose: 'service', vaar: 6, time: 'day' },
  chora: { add: 8, purpose: 'journey', vaar: 2, time: 'night' },
  mrityu: { add: 4, purpose: 'marriage', vaar: 3, time: 'sandhya' },
}

export function baanaAt(sunDegree: number): Baana | null {
  const d = Math.floor(sunDegree)
  return BAANAS.find(b => (d + BAANA_RULES[b].add) % 9 === 5) ?? null
}

/** Maharashtra marriage method: (tithi + lagna sign) mod 9 → baana. */
export const MAHARASHTRA_BAANA: Readonly<Record<number, Baana>> = { 8: 'roga', 2: 'agni', 4: 'nripa', 6: 'chora', 1: 'mrityu' }

/** Sandhya: 3 ghatis (72 minutes) after sunrise / sunset, and before sunrise. */
export const SANDHYA_MS = 3 * 24 * 60_000

/** Holashtaka: Phalguna Shukla Ashtami to Purnima. */
export const HOLASHTAKA = { month: 11, from: 8, to: 15 } as const

/** Counts (Sun's star → Moon's star, 28-star list) that form Aadal, and Ravi yoga. */
export const AADAL_COUNTS: readonly number[] = [2, 7, 9, 14, 16, 21, 23, 28]
export const RAVI_COUNTS: readonly number[] = [4, 6, 9, 10, 13, 20]
/** Vidal: count mod 7 is one of these. */
export const VIDAL_REMAINDERS: readonly number[] = [3, 6]

// ── G. General considerations ────────────────────────────────

/** Months an eclipse's nakshatra stays barred, by how much was eclipsed. */
export const ECLIPSE_BAR_MONTHS = { full: 6, half: 3, quarter: 1 } as const
export type EclipseClass = keyof typeof ECLIPSE_BAR_MONTHS

/** Malefics whose nakshatras (left, in, about to enter) are avoided. */
export const AFFLICTING_MALEFICS = ['Ma', 'Sa', 'Ra', 'Ke'] as const

/** Planets that can be at war (within 1° of each other). */
export const WAR_PLANETS = ['Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const
export const WAR_ORB = 1

/** Days Jupiter / Venus stay weak before combustion and after rising. */
export const COMBUST_WEAK_DAYS = 3

/** Purposes covered by the chapter's list of acts avoided while Jupiter or Venus is combust. */
export const COMBUST_PURPOSES: readonly M1Purpose[] = [
  'house', 'digging', 'agriculture', 'vows', 'religious', 'deeksha', 'education', 'marriage', 'pilgrimage', 'service',
]

/** Jupiter in Leo: Magha and the first pada of Purva Phalguni (Leo 0°–16°40′), and the Leo navamsha (13°20′–16°40′). */
export const JUPITER_LEO_BAD_END = 16 + 40 / 60
export const JUPITER_LEO_NAVAMSHA = [13 + 20 / 60, 16 + 40 / 60] as const

/** Regions where the chapter's regional rules apply. */
export const JUPITER_CAPRICORN_REGIONS = ['magadha', 'konkan', 'gauda', 'mumbai'] as const

/** Sankranti names by the sign the Sun enters. */
export type SankrantiKind = 'vishuva' | 'vishnupada' | 'shadashiti' | 'yamyayana' | 'saumyayana'
export function sankrantiKind(sign: number): SankrantiKind {
  if (sign === 1 || sign === 7) return 'vishuva'
  if (sign === 4) return 'yamyayana'
  if (sign === 10) return 'saumyayana'
  if ([2, 5, 8, 11].includes(sign)) return 'vishnupada'
  return 'shadashiti'
}

/** Punya-kala: 16 ghatis (6 h 24 min) around a Sankranti. */
export const PUNYA_GHATI_MS = 24 * 60_000
export const PUNYA_GHATIS = 16
