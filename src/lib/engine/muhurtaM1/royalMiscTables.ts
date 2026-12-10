// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/royalMiscTables.ts
//  Muhurta M1 — Chapters 12–13 helpers: disease-onset recovery
//  (Rogotpatti), baladi avastha, medicine long-life soft check,
//  and Shanti applicability notes. Pure.
// ─────────────────────────────────────────────────────────────

/** Recovery estimate when disease starts in a nakshatra (Ch 13 Table 13.1). */
export type DiseaseRecovery =
  | { kind: 'death' }
  | { kind: 'delayed' }
  | { kind: 'days'; days: number }
  | { kind: 'unknown' }

const DEATH_NAKS = new Set([14, 17, 10, 19, 24, 5, 8]) // Swati, Jyestha, 3 Poorvas, Ardra, Ashlesha
const DELAYED_NAKS = new Set([26, 16]) // Revati, Anuradha
const DAYS_11 = new Set([1, 21, 23, 13]) // Bharani, Shravana, Shatabhisha, Chitra
const DAYS_15 = new Set([15, 12, 22]) // Vishakha, Hasta, Dhanishtha
const DAYS_9 = new Set([18, 2, 0]) // Moola, Krittika, Ashwini
const DAYS_20 = new Set([9]) // Magha
const DAYS_7 = new Set([11, 25, 7, 6, 3]) // U.Phalguni, U.Bhadrapada, Pushya, Punarvasu, Rohini
const DAYS_30 = new Set([4, 20]) // Mrigashira, Uttarashada

/** Naks where onset with malefic day + certain tithis is serious / fatal. */
export const DISEASE_SERIOUS_NAKS: readonly number[] = [
  5, 8, 17, 23, 1, 10, 19, 24, 15, 2,
] // Ardra, Ashlesha, Jyestha, Shatabhisha, Bharani, 3 Poorvas, Vishakha, Krittika

export const DISEASE_SERIOUS_TITHIS: readonly number[] = [4, 6, 9, 12, 14]
export const DISEASE_SERIOUS_DAYS: readonly number[] = [0, 2, 6] // Sun, Tue, Sat

export function diseaseRecovery(nak: number): DiseaseRecovery {
  if (DEATH_NAKS.has(nak)) return { kind: 'death' }
  if (DELAYED_NAKS.has(nak)) return { kind: 'delayed' }
  if (DAYS_11.has(nak)) return { kind: 'days', days: 11 }
  if (DAYS_15.has(nak)) return { kind: 'days', days: 15 }
  if (DAYS_9.has(nak)) return { kind: 'days', days: 9 }
  if (DAYS_20.has(nak)) return { kind: 'days', days: 20 }
  if (DAYS_7.has(nak)) return { kind: 'days', days: 7 }
  if (DAYS_30.has(nak)) return { kind: 'days', days: 30 }
  return { kind: 'unknown' }
}

export function diseaseSerious(nak: number, pakshaTithi: number, vaar: number): boolean {
  return DISEASE_SERIOUS_NAKS.includes(nak)
    && DISEASE_SERIOUS_DAYS.includes(vaar)
    && DISEASE_SERIOUS_TITHIS.includes(pakshaTithi)
}

/** Married woman: avoid Sunday and these naks for new clothes / ornaments. */
export const MARRIED_WOMAN_AVOID_NAKS: readonly number[] = [11, 20, 25, 3, 6, 7]
// U.Phalguni, U.Ashadha, U.Bhadrapada, Rohini, Punarvasu, Pushya

export type BaladiAvastha = 'Bala' | 'Kumara' | 'Yuva' | 'Vriddha' | 'Mrita'

/** Baladi avastha from sign (1–12) and degree in sign (0–30). Odd/even reverse order. */
export function baladiAvastha(sign: number, degInSign: number): BaladiAvastha {
  const d = ((degInSign % 30) + 30) % 30
  const odd = sign % 2 !== 0
  if (odd) {
    if (d < 6) return 'Bala'
    if (d < 12) return 'Kumara'
    if (d < 18) return 'Yuva'
    if (d < 24) return 'Vriddha'
    return 'Mrita'
  }
  if (d < 6) return 'Mrita'
  if (d < 12) return 'Vriddha'
  if (d < 18) return 'Yuva'
  if (d < 24) return 'Kumara'
  return 'Bala'
}

/** Minting / currency: avoid Ju and Ve in Bala or Vriddha (and Mrita). */
export function mintingAvasthaBad(avastha: BaladiAvastha): boolean {
  return avastha === 'Bala' || avastha === 'Vriddha' || avastha === 'Mrita'
}

/**
 * Soft long-life favour for taking medicine: 8th empty and at least one
 * benefic in a kendra (book: long-life yogas are an additional advantage).
 */
export function medicineAyuFavorable(
  houseOf: (id: string) => number | null,
  planetIds: readonly string[],
  benefics: readonly string[],
): boolean {
  const empty8 = !planetIds.some(id => houseOf(id) === 8)
  const benKendra = planetIds.some(id => benefics.includes(id) && [1, 4, 7, 10].includes(houseOf(id) ?? 0))
  return empty8 && benKendra
}

/** Ram Daivagna: birth conditions that call for Shanti (Ch 13). */
export const SHANTI_BIRTH_CONDITIONS = [
  'gandanta', // nakshatra, tithi or lagna gandanta
  'jyesthaMoola', // born in Jyestha or Moola
  'shoolaYogas', // Shoola, Vyatipata, Vyaghata, Vajra, Ganda, Vaidhriti
  'tithiKshaya',
  'sankrantiBirth',
  'amavasya',
  'krishnaChaturdashi',
  'dagdhaMrityu',
  'bhadra',
  'sameJanmaNak', // same Janma nak as parent or co-born
] as const

export type ShantiBirthCondition = (typeof SHANTI_BIRTH_CONDITIONS)[number]
