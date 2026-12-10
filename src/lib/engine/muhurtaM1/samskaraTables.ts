// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/samskaraTables.ts
//  Muhurta M1 — Chapter 5 (samskaras before marriage) as data:
//  for each samskara its nakshatras, tithis, weekdays, lagna rules,
//  things to avoid and its time window. Nakshatra 0 = Ashwini …
//  27 = Abhijit; tithis by paksha number 1–15 (30 = Amavasya, kept
//  apart where the book names it); weekday 0 = Sunday; signs 1–12.
// ─────────────────────────────────────────────────────────────

import type { M1Purpose } from './tables'
import type { TransitPlanet } from './transit'

// Nakshatra groups as Chapter 5 names them.
export const FIXED_NAKS = [11, 20, 25, 3] as const // U.Phalguni, U.Ashadha, U.Bhadrapada, Rohini
export const MOVABLE_NAKS = [14, 6, 21, 22, 23] as const // Swati, Punarvasu, Shravana, Dhanishtha, Shatabhisha
export const FRIENDLY_NAKS = [4, 26, 13, 16] as const // Mrigashira, Revati, Chitra, Anuradha
export const SHORT_NAKS = [12, 0, 7, 27] as const // Hasta, Ashwini, Pushya, Abhijit
export const AGGRESSIVE_NAKS = [10, 19, 24, 1, 9] as const // P.Phalguni, P.Ashadha, P.Bhadrapada, Bharani, Magha
export const SHARP_NAKS = [18, 17, 5, 8] as const // Mula, Jyeshtha, Ardra, Ashlesha

const ALL4 = [...FIXED_NAKS, ...MOVABLE_NAKS, ...FRIENDLY_NAKS, ...SHORT_NAKS]
const RIKTA = [4, 9, 14]
const BENEFIC_DAYS = [1, 3, 4, 5]

export const SAMSKARAS = [
  'garbhadhana', 'nisheka', 'punsavana', 'seemanta', 'vishnuPuja',
  'namakarana', 'stanapana', 'sootikaSnana', 'niskramana', 'dolaArohana', 'annaprashana', 'bhumiUpaveshana',
  'karnavedha', 'chudakarana', 'akshararambha', 'upanayana', 'vedarambha', 'keshanta',
] as const
export type SamskaraId = (typeof SAMSKARAS)[number]

export const VARNAS = ['brahmin', 'kshatriya', 'vaishya'] as const
export type Varna = (typeof VARNAS)[number]
export const SHAKHAS = ['rig', 'yajur', 'sama', 'atharva'] as const
export type Shakha = (typeof SHAKHAS)[number]

export interface LagnaRule {
  /** Lagna must be one of these signs. */
  signs?: readonly number[]
  avoidSigns?: readonly number[]
  avoidMovable?: boolean
  /** Lagna and its navamsha in odd (male) signs. */
  maleSigns?: boolean
  /** Lagna and its navamsha in signs of benefic planets (Mercury, Jupiter, Venus, Moon). */
  beneficOwned?: boolean
  /** Avoid the natal Moon's sign and the 8th from it as lagna (houses from the natal Moon). */
  avoidFromNatalMoon?: readonly number[]
  /** Houses that should hold benefics; malefics belong in 3, 6, 11. */
  beneficHouses?: readonly number[]
  /** Houses that must be empty. */
  empty?: readonly number[]
  moonNotIn?: readonly number[]
  avoidMaleficInLagna?: boolean
  /** Lagna aspected by Sun, Mars or Jupiter, and the Moon in an odd navamsha. */
  maleAspect?: boolean
  /** Lagna aspected or occupied by benefics and not aspected by malefics. */
  beneficAspect?: boolean
  /** Benefics should occupy the lagna. */
  beneficInLagna?: boolean
  /** Jupiter in the lagna is preferred. */
  jupiterInLagna?: boolean
  /** Signs preferred (not required) as lagna. */
  preferSigns?: readonly number[]
  /** Upanayana's own lagna rules. */
  upanayana?: boolean
}

/** Time window, counted from the child's birth (or menstruation / conception for the pre-natal ones). */
export type Timing =
  | { kind: 'nights'; from: number; to: number; best: readonly number[] }
  | { kind: 'pregnancyMonth'; months: readonly number[] }
  | { kind: 'days'; days: readonly number[] }
  | { kind: 'months'; months: readonly number[] }
  | { kind: 'monthsBySex'; male: readonly number[]; female: readonly number[] }
  | { kind: 'years'; years: readonly number[]; avoidEven?: boolean }
  | { kind: 'karnavedha' }
  | { kind: 'upanayana' }

export interface SamskaraSpec {
  /** Up to Annaprashana and Bhumi-upaveshana: exempt from combustion, Jupiter in Leo, Dakshinayana and Adhika / Kshaya masa. */
  early: boolean
  naks: { good: readonly number[]; medium?: readonly number[]; avoid?: readonly number[] | 'rest' }
  tithis: { good?: readonly number[]; shukla?: readonly number[]; krishna?: readonly number[]; avoid?: readonly number[]; amavasya?: 'avoid'; purnima?: 'avoid'; rest?: 'good' }
  days: { good: readonly number[]; medium?: readonly number[]; avoid?: readonly number[] | 'rest' }
  avoid?: readonly ('vyatipataVaidhriti' | 'parighaHalf' | 'bhadra' | 'gandanta' | 'sankranti' | 'eclipse' | 'daytime' | 'firstNightHours' | 'maleficYogas')[]
  lagna?: LagnaRule
  timing?: Timing
  /** Planets whose transit must be strong. */
  strong?: readonly TransitPlanet[]
  /** Purposes the samskara also counts as (for Chapter 2–3 rules). */
  purposes: readonly M1Purpose[]
  /** Tara and Chandra shuddhi of whom. */
  shuddhiOf: 'both' | 'mother' | 'child' | 'person'
}

const KT = [1, 4, 7, 10, 5, 9]

export const SAMSKARA_SPECS: Readonly<Record<SamskaraId, SamskaraSpec>> = {
  garbhadhana: {
    early: true,
    naks: { good: [...FIXED_NAKS, 4, 16, 12, 14, 21, 22, 23], avoid: [...AGGRESSIVE_NAKS, ...SHARP_NAKS, 26, 2] },
    tithis: { good: [1, 2, 3, 5, 7, 10, 12, 13], avoid: [...RIKTA, 6, 8, 11], amavasya: 'avoid', purnima: 'avoid' },
    days: { good: [3, 4, 5], medium: [1] },
    avoid: ['vyatipataVaidhriti', 'parighaHalf', 'bhadra', 'gandanta', 'eclipse', 'daytime'],
    lagna: { beneficHouses: KT, maleAspect: true, avoidMovable: true, avoidMaleficInLagna: true },
    timing: { kind: 'nights', from: 4, to: 16, best: [8, 9, 10, 12, 14, 15, 16] },
    purposes: [],
    shuddhiOf: 'both',
  },
  nisheka: {
    early: true,
    naks: { good: [3, 4, 7, 12, 25, 26] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: BENEFIC_DAYS },
    avoid: ['daytime', 'firstNightHours'],
    purposes: [],
    shuddhiOf: 'both',
  },
  punsavana: {
    early: true,
    naks: { good: [4, 7, 18, 21, 6, 12, ...FIXED_NAKS] },
    tithis: { good: [1, 2, 3, 5, 7, 10, 11, 13] },
    days: { good: [0, 2, 4] },
    lagna: { maleSigns: true, beneficHouses: KT },
    timing: { kind: 'pregnancyMonth', months: [2, 3] },
    purposes: [],
    shuddhiOf: 'mother',
  },
  seemanta: {
    early: true,
    naks: { good: [4, 7, 18, 21, 6, 12, ...FIXED_NAKS] },
    tithis: { good: [1, 2, 3, 5, 7, 10, 11, 13] },
    days: { good: [0, 2, 4] },
    lagna: { maleSigns: true, beneficHouses: KT },
    timing: { kind: 'pregnancyMonth', months: [6, 8] },
    purposes: [],
    shuddhiOf: 'mother',
  },
  vishnuPuja: {
    early: true,
    naks: { good: [21, 3, 7] },
    tithis: {},
    days: { good: [] },
    lagna: { signs: [2, 3, 4, 6, 7, 9, 12], beneficInLagna: true, empty: [8] },
    timing: { kind: 'pregnancyMonth', months: [8] },
    purposes: ['religious'],
    shuddhiOf: 'mother',
  },
  namakarana: {
    early: true,
    naks: { good: ALL4 },
    tithis: { good: [1, 2, 3, 5, 7, 10, 11, 12, 13], avoid: RIKTA },
    days: { good: BENEFIC_DAYS },
    avoid: ['vyatipataVaidhriti', 'bhadra', 'sankranti'],
    lagna: { signs: [2, 5, 8, 11, 3, 6, 7, 9], beneficAspect: true },
    timing: { kind: 'days', days: [11, 12] },
    purposes: [],
    shuddhiOf: 'child',
  },
  stanapana: {
    early: true,
    naks: { good: [6, 7, 4, 12, 21, 26] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: BENEFIC_DAYS },
    avoid: ['vyatipataVaidhriti', 'bhadra'],
    timing: { kind: 'days', days: [5] },
    purposes: [],
    shuddhiOf: 'child',
  },
  sootikaSnana: {
    early: true,
    naks: { good: [...FIXED_NAKS, 4, 26, 16, 0, 12, 14], medium: [10, 19, 24, 8, 17, 22], avoid: 'rest' },
    tithis: { avoid: [...RIKTA, 6, 8, 12], rest: 'good' },
    days: { good: [0, 2, 4], medium: [1, 5], avoid: 'rest' },
    purposes: [],
    shuddhiOf: 'mother',
  },
  niskramana: {
    early: true,
    naks: { good: [21, 4, 12, 16, 7, 6, 0, 26, 22] },
    tithis: { avoid: RIKTA, amavasya: 'avoid', rest: 'good' },
    days: { good: [0, 1, 3, 4, 5], avoid: [2, 6] },
    avoid: ['bhadra', 'maleficYogas'],
    timing: { kind: 'months', months: [3, 4] },
    purposes: ['journey'],
    shuddhiOf: 'child',
  },
  dolaArohana: {
    early: true,
    naks: { good: [...FIXED_NAKS, ...FRIENDLY_NAKS, ...SHORT_NAKS] },
    tithis: {},
    days: { good: BENEFIC_DAYS },
    timing: { kind: 'days', days: [10, 12, 16, 18, 32] },
    purposes: [],
    shuddhiOf: 'child',
  },
  annaprashana: {
    early: true,
    naks: { good: ALL4 },
    tithis: { good: [2, 3, 5, 7, 10, 13, 15], avoid: [...RIKTA, 1, 6, 11, 8, 12], amavasya: 'avoid' },
    days: { good: BENEFIC_DAYS },
    lagna: { avoidSigns: [1, 8, 12], avoidFromNatalMoon: [8], beneficHouses: [1, 3, 4, 5, 7, 9], empty: [10], moonNotIn: [1, 6, 8] },
    timing: { kind: 'monthsBySex', male: [6, 8, 10], female: [5, 7, 9, 11] },
    purposes: [],
    shuddhiOf: 'child',
  },
  bhumiUpaveshana: {
    early: true,
    naks: { good: [...FIXED_NAKS, ...SHORT_NAKS, 4, 16, 17] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: [1, 3, 4, 5], avoid: [0, 2, 6] },
    timing: { kind: 'months', months: [5] },
    strong: ['Ma'],
    purposes: [],
    shuddhiOf: 'child',
  },
  karnavedha: {
    early: false,
    naks: { good: [...FRIENDLY_NAKS, ...SHORT_NAKS, 21, 22, 6] },
    tithis: { avoid: RIKTA, amavasya: 'avoid', rest: 'good' },
    days: { good: BENEFIC_DAYS },
    lagna: { beneficHouses: [...KT, 3, 11], empty: [8], preferSigns: [2, 7, 9, 12], jupiterInLagna: true },
    timing: { kind: 'karnavedha' },
    purposes: [],
    shuddhiOf: 'child',
  },
  chudakarana: {
    early: false,
    naks: { good: [...MOVABLE_NAKS, 12, 0, 7, 4, 26, 13, 17] },
    tithis: { good: [2, 3, 5, 7, 10, 11, 13] },
    days: { good: BENEFIC_DAYS },
    lagna: { avoidFromNatalMoon: [1, 8], beneficOwned: true, beneficHouses: KT, empty: [8] },
    timing: { kind: 'years', years: [1, 3, 5, 7], avoidEven: true },
    purposes: [],
    shuddhiOf: 'child',
  },
  akshararambha: {
    early: false,
    naks: { good: [...SHORT_NAKS, 14, 6, 21, 26, 13, 16, 17] },
    tithis: { good: [2, 3, 5, 6, 10, 11, 12] },
    days: { good: BENEFIC_DAYS },
    lagna: { signs: [2, 3, 6, 9, 12], beneficHouses: [7, 10], empty: [8] },
    timing: { kind: 'years', years: [5] },
    purposes: ['education'],
    shuddhiOf: 'child',
  },
  upanayana: {
    early: false,
    naks: { good: ALL4 },
    tithis: { shukla: [2, 3, 5, 10, 11, 12], krishna: [2, 3, 5] },
    days: { good: [0, 1, 3, 4, 5], avoid: [2, 6] },
    avoid: ['sankranti'],
    lagna: { beneficHouses: KT, upanayana: true },
    timing: { kind: 'upanayana' },
    strong: ['Ju', 'Mo'],
    purposes: ['education'],
    shuddhiOf: 'person',
  },
  vedarambha: {
    early: false,
    naks: { good: [...ALL4, 5] },
    tithis: { good: [2, 3, 5, 6, 10, 11, 12] },
    days: { good: [0, 3, 4, 5] },
    lagna: { beneficHouses: KT, empty: [8] },
    purposes: ['education'],
    shuddhiOf: 'person',
  },
  keshanta: {
    early: false,
    naks: { good: [...MOVABLE_NAKS, 12, 0, 7, 4, 26, 13, 17] },
    tithis: { good: [2, 3, 5, 7, 10, 11, 13] },
    days: { good: BENEFIC_DAYS },
    lagna: { avoidFromNatalMoon: [1, 8], beneficOwned: true, beneficHouses: KT, empty: [8] },
    timing: { kind: 'years', years: [16] },
    purposes: [],
    shuddhiOf: 'person',
  },
}

/** Lords of the months of pregnancy (8th = lord of the conception lagna). */
export const PREGNANCY_MONTH_LORD: readonly (TransitPlanet | 'lagnaLord')[] = ['Ve', 'Ma', 'Ju', 'Su', 'Mo', 'Sa', 'Me', 'lagnaLord', 'Mo', 'Su']

/** Nakshatras for Upanayana and Vedarambha by Veda shakha. */
export const SHAKHA_NAKS: Readonly<Record<Shakha, readonly number[]>> = {
  rig: [4, 5, 8, 12, 13, 14, 18, 10, 19, 24],
  yajur: [26, 12, 16, 4, 6, 7, 11, 20, 25, 3],
  sama: [0, 22, 7, 12, 11, 20, 25, 5, 21],
  atharva: [4, 26, 12, 0, 7, 16, 22, 6],
}
export const SHAKHA_SWAMI: Readonly<Record<Shakha, TransitPlanet>> = { rig: 'Ju', yajur: 'Ve', sama: 'Ma', atharva: 'Me' }
export const VARNA_SWAMI: Readonly<Record<Varna, readonly TransitPlanet[]>> = { brahmin: ['Ju', 'Ve'], kshatriya: ['Su', 'Ma'], vaishya: ['Mo'] }

/** Upanayana ages (running year) and the latest year, by varna. */
export const UPANAYANA_AGE: Readonly<Record<Varna, { years: readonly number[]; max: number }>> = {
  brahmin: { years: [5, 8], max: 16 },
  kshatriya: { years: [6, 11], max: 22 },
  vaishya: { years: [8, 12], max: 24 },
}

/** Upanayana: Sun in Capricorn to Gemini (Gemini only for Kshatriyas and Vaishyas); Pisces is best. */
export const UPANAYANA_SUN_SIGNS: readonly number[] = [10, 11, 12, 1, 2, 3]
/** Chudakarana: Sun in Capricorn, Aquarius, Aries, Taurus or Gemini. */
export const CHUDA_SUN_SIGNS: readonly number[] = [10, 11, 1, 2, 3]

/** Upanayana's barred dates: [lunar month 0 = Chaitra, tithi 1–30]. */
export const UPANAYANA_BARRED: readonly (readonly [number, number])[] = [[3, 10], [2, 2], [9, 11], [10, 12]]

/** Signs owned by benefic planets: Mercury, Jupiter, Venus, Moon. */
export const BENEFIC_OWNED_SIGNS: readonly number[] = [2, 3, 4, 6, 7, 9, 12]
/** Navamshas of Mercury, Jupiter and Venus. */
export const UPANAYANA_NAVAMSHAS: readonly number[] = [2, 3, 6, 7, 9, 12]

/** Deity of the lunar month of birth, for the second name (0 = Chaitra; null = not given in the book). */
export const MONTH_DEITY: readonly (string | null)[] = [
  null, 'janardana', 'upendra', 'yagnapurusha', 'vasudeva', 'hari', 'yogisha', 'pundarikaksha', 'krishna', 'ananta', 'achyuta', null,
]

/** Harishayana: Ashadha Shukla Ekadashi to Kartika Shukla Ekadashi (month 3, tithi 11 → month 7, tithi 11). */
export function isHarishayana(month: number, tithi: number): boolean {
  if (month === 3) return tithi >= 11
  if (month === 7) return tithi < 11
  return month > 3 && month < 7
}

/** Khara masa: the Sun in Sagittarius or Pisces. */
export const KHARA_SIGNS: readonly number[] = [9, 12]
