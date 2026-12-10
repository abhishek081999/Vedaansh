// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/journeyTables.ts
//  Muhurta M1 — Chapter 11 helpers: Dik-shoola, Chandra-nivasa,
//  Sammukha Shukra, Parigha-danda, Yogini, Kaala-Pasha, Ayana,
//  Ghaata, urgency cuts, Akula/Kula, victory yogas.
// ─────────────────────────────────────────────────────────────

import type { Cardinal } from './houseTables'

/** Eight directions for journey. */
export const DIKS = ['east', 'se', 'south', 'sw', 'west', 'nw', 'north', 'ne'] as const
export type Dik = (typeof DIKS)[number]

export const isCardinal = (d: Dik): d is Cardinal =>
  d === 'east' || d === 'south' || d === 'west' || d === 'north'

/** Best journey nakshatras. */
export const JOURNEY_BEST = [12, 0, 7, 4, 26, 16, 21, 22, 6] as const
/** Medium: fixed. */
export const JOURNEY_MEDIUM = [11, 20, 25, 3] as const

/** Urgency: first N ghatis to avoid (ghati = 24 min). Rest of these naks fully avoided. */
export const JOURNEY_URGENCY_GHATIS: Readonly<Record<number, number>> = {
  10: 16, 19: 16, 24: 16, // three Poorvas
  2: 21, // Krittika
  9: 11, // Magha
  1: 7, // Bharani
  14: 14, 15: 14, 17: 14, 8: 14, // Swati, Vishakha, Jyeshtha, Ashlesha
}

/** Fully avoided even in urgency: Ardra, Shatabhisha, Chitra, Mula. */
export const JOURNEY_FULL_AVOID = [5, 23, 13, 18] as const

/** Nakshatra Shoola by cardinal. */
export const NAK_SHOOLA: Readonly<Record<Cardinal, number>> = {
  east: 17, // Jyeshtha
  south: 24, // P.Bhadrapada
  west: 3, // Rohini
  north: 11, // U.Phalguni
}

/** Vaar Shoola: weekdays (0=Sun) to avoid by dik. */
export const VAAR_SHOOLA: Readonly<Record<Dik, readonly number[]>> = {
  east: [1, 6],
  se: [1, 4],
  south: [4],
  sw: [0, 5],
  west: [0, 5],
  nw: [2],
  north: [2, 3],
  ne: [6, 3],
}

/** Chandra-nivasa: Moon/lagna signs benefic for a cardinal journey. */
export const CHANDRA_NIVASA: Readonly<Record<Cardinal, { good: readonly number[]; bad: readonly number[] }>> = {
  east: { good: [1, 5, 9, 2, 6, 10], bad: [3, 7, 11, 4, 8, 12] },
  south: { good: [2, 6, 10, 3, 7, 11], bad: [4, 8, 12, 1, 5, 9] },
  west: { good: [3, 7, 11, 4, 8, 12], bad: [1, 5, 9, 2, 6, 10] },
  north: { good: [4, 8, 12, 1, 5, 9], bad: [2, 6, 10, 3, 7, 11] },
}

/** Parigha-danda: Moon in Dhanishtha–Ashlesha (22–8) → E/N good; Magha–Shravana (9–21) → S/W good. */
export function parighaGood(moonNak: number, dir: Cardinal): boolean {
  const n = moonNak % 27
  const bandNE = n >= 22 || n <= 8
  if (dir === 'east' || dir === 'north') return bandNE
  return !bandNE
}

/** Yogini residence by paksha tithi number 1–15 (30 → 15 / Amavasya as 30 for NE). */
export function yoginiDik(pakshaTithi: number): Dik {
  const t = pakshaTithi === 30 ? 30 : ((pakshaTithi - 1) % 15) + 1
  if (t === 1 || t === 9) return 'east'
  if (t === 3 || t === 11) return 'se'
  if (t === 5 || t === 13) return 'south'
  if (t === 4 || t === 12) return 'sw'
  if (t === 6 || t === 14) return 'west'
  if (t === 7 || t === 15) return 'nw'
  if (t === 2 || t === 10) return 'north'
  return 'ne' // 8 or 30
}

/** Directions where Yogini is in front or left (avoid) for a journey dik. */
export function yoginiAvoid(journey: Dik, yogini: Dik): boolean {
  // Front = same dik; left = previous clockwise from journey facing
  const order: Dik[] = ['east', 'se', 'south', 'sw', 'west', 'nw', 'north', 'ne']
  const ji = order.indexOf(journey)
  const yi = order.indexOf(yogini)
  if (ji < 0 || yi < 0) return false
  if (yi === ji) return true // front
  const left = (ji + 7) % 8 // one step counterclockwise = left when facing journey
  return yi === left
}

/** Kaala / Pasha day and night residences (diks to avoid). Weekday 0 = Sunday. */
export const KAALA_PASHA: Readonly<Record<number, { day: readonly Dik[]; night: readonly Dik[] }>> = {
  0: { day: ['north', 'south'], night: ['south', 'north'] },
  1: { day: ['nw', 'se'], night: ['se', 'nw'] },
  2: { day: ['west', 'east'], night: ['east', 'ne'] },
  3: { day: ['sw', 'ne'], night: ['ne', 'sw'] },
  4: { day: ['south', 'north'], night: ['north', 'nw'] },
  5: { day: ['se', 'nw'], night: ['nw', 'west'] },
  6: { day: ['east', 'west'], night: ['west', 'east'] },
}

/** Nakshatra direction bands for Sammukha Shukra. */
export function nakDirection(nak: number): Cardinal {
  const n = nak % 27
  if (n >= 2 && n <= 8) return 'east'
  if (n >= 9 && n <= 15) return 'south'
  if (n >= 16 && n <= 21) return 'west'
  return 'north'
}

/** Venus rising east when lon < Sun; west when lon > Sun (simple). */
export function venusRiseSide(venusLon: number, sunLon: number): 'east' | 'west' {
  const d = ((venusLon - sunLon) % 360 + 360) % 360
  return d > 180 ? 'east' : 'west' // Venus behind Sun → rises before → east
}

/** Ayana: signs Cap–Gemini (10–12,1–3) = Uttarayana. */
export function inUttarayana(sign: number): boolean {
  return sign >= 10 || sign <= 3
}

/**
 * Ghaata by janma rashi (1–12): month (0=Chaitra), moon sign, weekday, full nak,
 * pada-nak (nak + pada 1), nanda tithis flag, lagna sign.
 */
export interface GhaataRow {
  month: number
  moonSign: number
  vaar: number
  nakFull: number
  nakPada?: { nak: number; pada: number }
  nanda?: boolean
  lagna: number
}

/**
 * Ghaata by janma rashi (Ch.11): Kartika… for Aries as the book’s example;
 * other rows follow the same classical pattern (malefic month, own Moon,
 * weekday, full nak, optional pada, Nanda where named, lagna = rashi).
 */
export const GHAATA: Readonly<Record<number, GhaataRow>> = {
  1: { month: 7, moonSign: 1, vaar: 0, nakFull: 9, nakPada: { nak: 2, pada: 1 }, nanda: true, lagna: 1 },
  2: { month: 8, moonSign: 2, vaar: 1, nakFull: 14, nakPada: { nak: 5, pada: 1 }, nanda: true, lagna: 2 },
  3: { month: 9, moonSign: 3, vaar: 2, nakFull: 17, nakPada: { nak: 8, pada: 1 }, nanda: true, lagna: 3 },
  4: { month: 10, moonSign: 4, vaar: 3, nakFull: 1, nakPada: { nak: 11, pada: 1 }, nanda: true, lagna: 4 },
  5: { month: 11, moonSign: 5, vaar: 4, nakFull: 5, nakPada: { nak: 13, pada: 1 }, nanda: true, lagna: 5 },
  6: { month: 0, moonSign: 6, vaar: 5, nakFull: 8, nakPada: { nak: 16, pada: 1 }, nanda: true, lagna: 6 },
  7: { month: 1, moonSign: 7, vaar: 6, nakFull: 12, nakPada: { nak: 19, pada: 1 }, nanda: true, lagna: 7 },
  8: { month: 2, moonSign: 8, vaar: 0, nakFull: 15, nakPada: { nak: 21, pada: 1 }, nanda: true, lagna: 8 },
  9: { month: 3, moonSign: 9, vaar: 1, nakFull: 18, nakPada: { nak: 24, pada: 1 }, nanda: true, lagna: 9 },
  10: { month: 4, moonSign: 10, vaar: 2, nakFull: 21, nakPada: { nak: 26, pada: 1 }, nanda: true, lagna: 10 },
  11: { month: 5, moonSign: 11, vaar: 3, nakFull: 24, nakPada: { nak: 3, pada: 1 }, nanda: true, lagna: 11 },
  12: { month: 6, moonSign: 12, vaar: 4, nakFull: 26, nakPada: { nak: 6, pada: 1 }, nanda: true, lagna: 12 },
}

/** Day/night thirds: nakshatra natures to avoid in each part. */
export const JOURNEY_DAY_THIRD_AVOID = {
  /** 1st third of day: fixed + ordinary (Vishakha, Krittika). */
  1: [11, 20, 25, 3, 15, 2] as readonly number[],
  /** 2nd: ferocious (Mula, Jyeshtha, Ardra, Ashlesha). */
  2: [18, 17, 5, 8] as readonly number[],
  /** 3rd: short (Hasta, Ashwini, Pushya, Abhijit). */
  3: [12, 0, 7, 27] as readonly number[],
} as const
export const JOURNEY_NIGHT_THIRD_AVOID = {
  /** 1st third of night: friendly. */
  1: [4, 26, 13, 16] as readonly number[],
  /** 2nd: aggressive. */
  2: [10, 19, 24, 1, 9] as readonly number[],
  /** 3rd: movable. */
  3: [14, 6, 21, 22, 23] as readonly number[],
} as const
/** Always good for journey at any hour. */
export const JOURNEY_ANY_TIME = [21, 12, 7, 4] as const // Shravana, Hasta, Pushya, Mrigashira

export function journeyDayNightThird(
  nak: number,
  day: boolean,
  at: number,
  sunrise: number,
  sunset: number,
  nextSunrise: number,
): { third: 1 | 2 | 3; avoid: boolean } {
  if ((JOURNEY_ANY_TIME as readonly number[]).includes(nak)) return { third: 1, avoid: false }
  const start = day ? sunrise : sunset
  const end = day ? sunset : nextSunrise
  const span = Math.max(1, end - start)
  const frac = Math.min(0.999, Math.max(0, (at - start) / span))
  const third = (frac < 1 / 3 ? 1 : frac < 2 / 3 ? 2 : 3) as 1 | 2 | 3
  const list = day ? JOURNEY_DAY_THIRD_AVOID[third] : JOURNEY_NIGHT_THIRD_AVOID[third]
  return { third, avoid: (list as readonly number[]).includes(nak) }
}

/** Journey tara counts to avoid from janma nak (1-based). */
export const JOURNEY_TARA_AVOID = [1, 3, 5, 7, 10, 12, 14, 16, 19, 21, 23, 25] as const

/** Good journey tithis (paksha): 2/3/5/7/10/11/13 + Krishna Pratipada (raw 16). */
export const JOURNEY_TITHIS = [2, 3, 5, 7, 10, 11, 13] as const

/** Akula / Kulakula / Kula for war and dispute. */
export const AKULA_NAKS = [14, 1, 8, 22, 26, 12, 16, 6, 11, 20, 25, 3] as const
export const KULAKULA_NAKS = [18, 23, 5, 27] as const
export const KULA_NAKS = [10, 19, 24, 0, 7, 9, 4, 21, 2, 15, 17, 13] as const
export const AKULA_TITHIS = [1, 3, 5, 7, 9, 11, 13, 15] as const
export const KULAKULA_TITHIS = [2, 6, 10] as const
export const KULA_TITHIS = [4, 8, 12, 14] as const
export const AKULA_DAYS = [0, 1, 4, 6] as const
export const KULAKULA_DAYS = [3] as const
export const KULA_DAYS = [2, 5] as const

export type LawsuitClass = 'akula' | 'kulakula' | 'kula' | 'mixed'

export function lawsuitClass(nak: number, pakshaTithi: number, vaar: number): LawsuitClass {
  const nAk = (AKULA_NAKS as readonly number[]).includes(nak)
  const nKk = (KULAKULA_NAKS as readonly number[]).includes(nak)
  const nKu = (KULA_NAKS as readonly number[]).includes(nak)
  const t = pakshaTithi === 30 ? 15 : ((pakshaTithi - 1) % 15) + 1
  const tAk = (AKULA_TITHIS as readonly number[]).includes(t)
  const tKk = (KULAKULA_TITHIS as readonly number[]).includes(t)
  const tKu = (KULA_TITHIS as readonly number[]).includes(t)
  const dAk = (AKULA_DAYS as readonly number[]).includes(vaar)
  const dKk = (KULAKULA_DAYS as readonly number[]).includes(vaar)
  const dKu = (KULA_DAYS as readonly number[]).includes(vaar)
  const votes = { akula: 0, kulakula: 0, kula: 0 }
  if (nAk) votes.akula++; else if (nKk) votes.kulakula++; else if (nKu) votes.kula++
  if (tAk) votes.akula++; else if (tKk) votes.kulakula++; else if (tKu) votes.kula++
  if (dAk) votes.akula++; else if (dKk) votes.kulakula++; else if (dKu) votes.kula++
  const best = (Object.entries(votes) as [LawsuitClass, number][]).sort((a, b) => b[1] - a[1])[0]
  return best[1] > 0 ? best[0] : 'mixed'
}

/** Rahu Kartari / Jeeva / Mrita Paksha: 13 ahead = Jeeva, opposite = Grasta, 13 behind = Mrita. */
export function rahuPaksha(rahuNak: number, targetNak: number): 'kartari' | 'grasta' | 'jeeva' | 'mrita' {
  const r = rahuNak % 27
  const t = targetNak % 27
  if (t === r) return 'kartari'
  if (t === (r + 14) % 27) return 'grasta' // 15th from Kartari
  // Rahu retrograde: Jeeva = already transited = ahead in zodiac (higher index wrapping)
  const ahead = ((t - r + 27) % 27)
  if (ahead >= 1 && ahead <= 13) return 'jeeva'
  return 'mrita'
}

/** Victory yoga: planet id → house(s) from lagna; optional special rules. */
export type VictoryPattern = {
  houses?: Readonly<Record<string, number | readonly number[]>>
  /** All of these planets must be in one of the listed houses. */
  allIn?: { planets: readonly string[]; houses: readonly number[] }
  /** Malefics must not occupy these houses. */
  maleficsNotIn?: readonly number[]
  /** Benefics Me/Ju/Ve considered "strong" by being in kendra/trikona (approx). */
  beneficsStrong?: boolean
  /** Thursday required. */
  thursday?: boolean
  /** Moon in 4th hemmed by Me and Ve (Shubha Kartari). */
  moonShubhaKartari?: boolean
  /** Mercury in lagna; Jupiter in a kendra; Moon weak in 3/6/9/12. */
  meLagnaJuKendraWeakMoon?: boolean
}

const KENDRA = [1, 4, 7, 10] as const
const MALEFICS = ['Su', 'Ma', 'Sa', 'Ra', 'Ke'] as const
const BENEFICS = ['Me', 'Ju', 'Ve'] as const

/** 24 attacker/plaintiff victory yogas (Muhurta Chintamani via Ch.11). */
export const VICTORY_YOGAS: readonly VictoryPattern[] = [
  { houses: { Su: 3, Mo: 10, Sa: 6, Ma: 6, Ve: 5, Me: 4, Ju: 1 } },
  { houses: { Ju: 1, Mo: 8, Su: 6 } },
  { houses: { Ju: 1, Sa: 3, Ma: 6, Su: 11 } },
  { houses: { Ju: 1 }, allIn: { planets: ['Me', 'Ve', 'Su', 'Mo', 'Ma', 'Sa'], houses: [2, 11] } },
  { houses: { Su: 1, Mo: 7, Ju: 2, Ve: 2, Me: 2 } },
  { houses: { Ve: 1, Me: 2, Su: 3 } },
  { houses: { Su: 1, Sa: 6, Mo: 10 } },
  { houses: { Sa: 1, Ma: 1, Me: 11, Ve: 10 } },
  { houses: { Ma: [3, 6, 11], Sa: [3, 6, 11] }, beneficsStrong: true },
  { houses: { Ju: 1, Mo: 7, Me: 4, Ve: 4, Ma: 3, Sa: 3 } },
  { houses: { Ju: 1, Mo: 7, Me: 10, Ve: 10, Sa: 3, Ma: 3 } },
  { houses: { Ju: 1, Mo: 1, Su: 6, Me: 5, Sa: 10, Ve: 4 } },
  { meLagnaJuKendraWeakMoon: true },
  { houses: { Ve: [4, 3, 11] }, maleficsNotIn: [7, 8, 9], beneficsStrong: true },
  { houses: { Me: [4, 6, 10] }, maleficsNotIn: [1, 7, 12] },
  { houses: { Ju: 1, Ma: [10, 11], Sa: [10, 11] } },
  { houses: { Me: 7, Ve: 7, Mo: 4 } },
  { houses: { Ju: 1, Ve: 6, Mo: 8 } },
  { houses: { Me: 4, Ve: 4, Mo: 7 } },
  { moonShubhaKartari: true },
  { houses: { Ve: 1, Ju: 7, Ma: 6, Me: 4, Sa: 3 } },
  { thursday: true, allIn: { planets: ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'], houses: [1, 3, 4, 6, 10, 11] } },
  { houses: { Ma: 3, Ve: 8, Me: 7, Su: 6, Ju: 1 } },
  { houses: { Ju: [3, 4], Ve: [3, 4], Su: [3, 4], Sa: 6, Ma: 6 } },
]

function houseOk(h: number | null, want: number | readonly number[]): boolean {
  if (h == null) return false
  return Array.isArray(want) ? want.includes(h) : h === want
}

export function matchVictoryYoga(
  houseOf: (id: string) => number | null,
  pattern: VictoryPattern,
  opts?: { vaar?: number },
): boolean {
  if (pattern.thursday && opts?.vaar !== 4) return false
  if (pattern.houses) {
    for (const [id, want] of Object.entries(pattern.houses)) {
      if (!houseOk(houseOf(id), want)) return false
    }
  }
  if (pattern.allIn) {
    for (const id of pattern.allIn.planets) {
      const h = houseOf(id)
      if (h == null || !pattern.allIn.houses.includes(h)) return false
    }
  }
  if (pattern.maleficsNotIn) {
    for (const id of MALEFICS) {
      const h = houseOf(id)
      if (h != null && pattern.maleficsNotIn.includes(h)) return false
    }
  }
  if (pattern.beneficsStrong) {
    for (const id of BENEFICS) {
      const h = houseOf(id)
      if (h == null || (!(KENDRA as readonly number[]).includes(h) && ![5, 9].includes(h))) return false
    }
  }
  if (pattern.moonShubhaKartari) {
    const mo = houseOf('Mo'), me = houseOf('Me'), ve = houseOf('Ve')
    if (mo !== 4) return false
    // Me and Ve in 3 and 5 (hemming the 4th) — either order
    const pair = [me, ve].sort()
    if (!(pair[0] === 3 && pair[1] === 5)) return false
  }
  if (pattern.meLagnaJuKendraWeakMoon) {
    if (houseOf('Me') !== 1) return false
    const ju = houseOf('Ju')
    if (ju == null || !(KENDRA as readonly number[]).includes(ju)) return false
    const mo = houseOf('Mo')
    if (mo == null || ![3, 6, 9, 12].includes(mo)) return false
  }
  return true
}
