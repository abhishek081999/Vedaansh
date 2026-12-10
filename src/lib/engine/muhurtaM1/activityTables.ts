// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/activityTables.ts
//  Muhurta M1 — Chapters 7–9 as data: the cremation of an effigy,
//  starting education by subject, and work by which people earn
//  a living. For each activity: its nakshatras, tithis, weekdays,
//  lagna rules and things to avoid. Nakshatra 0 = Ashwini …
//  27 = Abhijit; tithis by paksha number 1–15 (30 = Amavasya, kept
//  apart where the chapter names it); weekday 0 = Sunday; signs 1–12.
// ─────────────────────────────────────────────────────────────

import type { M1Purpose } from './tables'
import type { TransitPlanet } from './transit'
import {
  AGGRESSIVE_NAKS, FIXED_NAKS, FRIENDLY_NAKS, MOVABLE_NAKS, SHARP_NAKS, SHORT_NAKS,
} from './samskaraTables'

const MIXED_NAKS = [15, 2] as const // Vishakha, Krittika
const HAP = [12, 0, 7] as const // Hasta, Ashwini, Pushya (short, without Abhijit)
const RIKTA = [4, 9, 14] as const
const EDU_TITHIS = [2, 3, 5, 6, 10, 11, 12] as const
const BENEFIC_TITHIS = [1, 2, 3, 5, 7, 10, 11, 13] as const
const BENEFIC_DAYS = [1, 3, 4, 5] as const
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6] as const
const KT = [1, 4, 7, 10, 5, 9] as const
const without = (list: readonly number[], drop: readonly number[]) => list.filter(x => !drop.includes(x))

export const ACTIVITY_GROUPS = ['cremation', 'education', 'occupation'] as const
export type ActivityGroup = (typeof ACTIVITY_GROUPS)[number]

export const ACTIVITIES = [
  // Ch 7
  'puttalaDaha',
  // Ch 8
  'eduGeneral', 'eduMaths', 'eduVeda', 'eduDharma', 'eduArms', 'eduMedical', 'eduMusic', 'eduJain', 'eduYavana',
  'eduShilpa', 'eduLaw', 'eduSports', 'eduPainting',
  // Ch 9
  'selling', 'shop', 'horses', 'animalTraining', 'elephants', 'smallCattle', 'pets', 'land',
  'deposit', 'takeLoan', 'giveLoan', 'repayLoan', 'govService', 'servant',
  'cultivation', 'sowing', 'harvest', 'threshing', 'poultry', 'fishFarming', 'monkeyDeer', 'wildPets',
  'cowBusiness', 'herdBusiness', 'camelBirdBusiness', 'trees', 'storage', 'agriGeneral', 'commerce',
  'vehicles', 'gems', 'gold', 'writing', 'barber', 'gardening', 'pottery', 'cloth', 'painting',
  'leather', 'meat', 'masonry', 'wine', 'armsTrade', 'dance', 'interrogation',
] as const
export type ActivityId = (typeof ACTIVITIES)[number]

export const ACTIVITY_GROUP_OF = (id: ActivityId): ActivityGroup =>
  id === 'puttalaDaha' ? 'cremation' : id.startsWith('edu') ? 'education' : 'occupation'

/** Things the activity says to avoid (each becomes an 'avoid' check when present). */
export type ActivityAvoid =
  | 'bhadra' | 'maleficYogas' | 'rikta' | 'amavasya' | 'combustion' | 'adhikaKshaya' | 'shukla'
  | 'tripushkara' | 'parighaVyatipataVaidhriti' | 'sankranti' | 'vriddhiYoga' | 'sundayHasta' | 'earlyMorning'

/** Lagna placements; `goodSigns` / `avoidSigns` judge the rising sign itself. */
export interface ActivityLagna {
  goodSigns?: readonly number[]
  avoidSigns?: readonly number[]
  /** Lagna and its navamsha in these signs (movable or dual for interrogation). */
  navamshaSigns?: readonly number[]
  /** Houses that should hold benefics. */
  beneficHouses?: readonly number[]
  /** Houses where malefics are welcome (others with malefics get a caution). */
  maleficHouses?: readonly number[]
  /** Houses that must be empty. */
  empty?: readonly number[]
  /** Houses that must not hold malefics. */
  noMalefics?: readonly number[]
  /** Planets wanted in a house (any one is enough), e.g. Venus or Moon in the lagna. */
  want?: readonly { planets: readonly string[]; houses: readonly number[] }[]
  /** The Moon in these signs. */
  moonSigns?: readonly number[]
  /** The Moon's navamsha in these signs. */
  moonNavamsha?: readonly number[]
  /** Saturn in these signs. */
  saturnSigns?: readonly number[]
  /** Planets that should be strong by dignity at the moment. */
  strong?: readonly string[]
  /** Malefics should be weak by dignity. */
  weakMalefics?: boolean
  /** Lagna strong in the vargas of these planets: most of its six vargas (Shadvarga) theirs. */
  shadvargaOf?: readonly string[]
  /** The 10th house and lagna, 2nd and 11th should be strong (shown as a note). */
  strongHouses?: readonly number[]
}

export interface ActivitySpec {
  naks: { good: readonly number[]; medium?: readonly number[]; avoid?: readonly number[] | 'rest' }
  tithis?: { good?: readonly number[]; avoid?: readonly number[]; rest?: 'good'; amavasya?: 'avoid'; raw?: readonly number[] }
  days?: { good: readonly number[]; medium?: readonly number[]; avoid?: readonly number[] | 'rest' }
  avoid?: readonly ActivityAvoid[]
  lagna?: ActivityLagna
  /** Daytime is better; afternoon is better (Jain studies). */
  time?: 'day' | 'afternoon'
  /** Uttarayana preferred (education in general). */
  uttarayana?: boolean
  /** Count from the Sun's star to the Moon's (1-based, 27 stars): counts that are good. */
  sunMoonCount?: readonly number[]
  /** Counts from the person's birth star to avoid. */
  avoidFromJanma?: readonly number[]
  /** Transit planets that should be strong (with the Moon). */
  strong?: readonly TransitPlanet[]
  /** A benefic yoga is wanted (selling). */
  beneficYoga?: boolean
  /** The Sun's hora on another weekday stands in for Sunday (service). */
  sunHora?: boolean
  /** A time good for starting education is also good for this (training horses). */
  asEducation?: boolean
  /** Bringing home a pet: the stars of the animal's own Yoni are good too. */
  petYoni?: boolean
  /** Business, profession or service: some also avoid a further list (shown as a note). */
  business?: boolean
  /** Purposes the activity also counts as for Chapters 2–3. */
  purposes: readonly M1Purpose[]
}

/** Puttala-daha when the news came after the Sootaka: Chapter 7 (b). */
const PUTTALA: ActivitySpec = {
  naks: { good: [21, 12, 14, 0, 7], medium: [11, 20, 25, 3, 16, 10, 6, 15, 4, 13, 22], avoid: [...AGGRESSIVE_NAKS, ...SHARP_NAKS, 26] },
  tithis: { avoid: [1, 6, 11, 13, 14], rest: 'good' },
  days: { good: [0, 1, 4], avoid: [5, 2, 6] },
  avoid: ['bhadra', 'tripushkara', 'adhikaKshaya', 'parighaVyatipataVaidhriti', 'combustion', 'shukla'],
  avoidFromJanma: [1, 5, 10, 14, 19, 23],
  purposes: ['lastRites'],
}

// Chapter 8: the rules for education in general apply to every subject unless it says otherwise,
// so each subject also prefers Uttarayana; Jupiter / Venus combustion is barred by the general card.
const EDU: Pick<ActivitySpec, 'tithis' | 'avoid' | 'strong' | 'purposes' | 'uttarayana'> = {
  tithis: { good: EDU_TITHIS },
  uttarayana: true,
  avoid: ['bhadra', 'maleficYogas'],
  strong: ['Me'],
  purposes: ['education'],
}
const EDU_LAGNA: ActivityLagna = { beneficHouses: [1, 4, 5, 7, 9, 10], maleficHouses: [3, 6, 11], empty: [8], strongHouses: [5, 9] }
const AVOID3: readonly ActivityAvoid[] = ['bhadra', 'rikta', 'maleficYogas']
const MONEY_NAKS = [...MOVABLE_NAKS, ...FRIENDLY_NAKS, 0, 7, 15]
const MONEY_LAGNA: ActivityLagna = { goodSigns: [1, 4, 7, 10], empty: [5, 8, 9] }
const SERVICE: ActivitySpec = {
  naks: { good: [...SHORT_NAKS, ...FRIENDLY_NAKS, ...FIXED_NAKS], medium: [21, 22] },
  tithis: { avoid: RIKTA, rest: 'good' },
  days: { good: [0, 1, 3, 4, 5], avoid: [2] },
  lagna: {
    want: [
      { planets: ['Ju'], houses: [7] }, { planets: ['Sa'], houses: [6] },
      { planets: ['Su', 'Ma'], houses: [3, 10, 11] }, { planets: ['Ve', 'Mo'], houses: [1, 4] },
    ],
    strongHouses: [1, 10],
  },
  sunHora: true,
  business: true,
  purposes: ['service'],
}

export const ACTIVITY_SPECS: Readonly<Record<ActivityId, ActivitySpec>> = {
  puttalaDaha: PUTTALA,

  // ── Chapter 8: education ──
  eduGeneral: {
    ...EDU,
    naks: { good: [...MOVABLE_NAKS, ...HAP, 18, 10, 19, 24, 4, 13, 5, 8] },
    days: { good: [3, 4, 5], medium: [0, 1], avoid: [6, 2] },
    lagna: { goodSigns: [1, 4, 7, 10], beneficHouses: KT, maleficHouses: [3, 6, 10, 11], empty: [8] },
  },
  eduMaths: {
    ...EDU,
    naks: { good: [...AGGRESSIVE_NAKS, ...MOVABLE_NAKS, ...SHORT_NAKS, 18, 2, 5, 4, 26] },
    days: { good: [0, 3] },
    time: 'day',
  },
  eduVeda: {
    ...EDU,
    naks: { good: [...MOVABLE_NAKS, ...SHORT_NAKS, ...FRIENDLY_NAKS, 5] },
    days: { good: [3, 4, 5] },
    lagna: EDU_LAGNA,
  },
  eduDharma: {
    ...EDU,
    naks: { good: [...FIXED_NAKS, ...FRIENDLY_NAKS, ...SHORT_NAKS, 10, 19, 24, 21, 22, 5] },
    days: { good: [1, 3, 4, 5] },
    lagna: EDU_LAGNA,
  },
  eduArms: {
    ...EDU,
    naks: { good: [...SHORT_NAKS, 4, 13, 16, 5, 17, 18, 15, 14, 21, 23, 19, 10, 3] },
    days: { good: [0, 2, 5] },
    lagna: { goodSigns: [1, 4, 7, 10], beneficHouses: KT, maleficHouses: [3, 6, 10, 11], empty: [8] },
  },
  eduMedical: {
    ...EDU,
    naks: { good: [...FRIENDLY_NAKS, ...SHORT_NAKS, ...MOVABLE_NAKS, 18, 5, 8] },
    days: { good: [0, 1, 2] },
    lagna: EDU_LAGNA,
  },
  eduMusic: {
    ...EDU,
    naks: { good: [4, 26, 16, 12, 7, 14, 21, 22, 23, 10, 17, 20], medium: [11, 25, 3] },
    days: { good: [1, 3, 4, 5] },
    lagna: { want: [{ planets: ['Me'], houses: [1] }], moonSigns: [3, 6] },
  },
  eduJain: {
    ...EDU,
    naks: { good: [...AGGRESSIVE_NAKS, 0, 15, 26] },
    days: { good: [0, 2, 5] },
    time: 'afternoon',
  },
  eduYavana: {
    ...EDU,
    naks: { good: [...AGGRESSIVE_NAKS, ...SHARP_NAKS, ...MIXED_NAKS, 26] },
    // Lunar days counted from Shukla Dwitiya (= day 1): 1, 2, 4, 5, 10, 11, 12, 14, 20, 22, 25.
    tithis: { raw: [2, 3, 5, 6, 11, 12, 13, 15, 21, 23, 26] },
    days: { good: [0, 1, 2, 3, 5, 6], avoid: [4] },
    lagna: { goodSigns: [2, 5, 8, 11], want: [{ planets: ['Mo'], houses: [1] }] },
  },
  eduShilpa: {
    ...EDU,
    naks: { good: [...FIXED_NAKS, ...MOVABLE_NAKS, ...FRIENDLY_NAKS, ...SHORT_NAKS] },
    days: { good: [0, 1, 3, 4, 5] },
    lagna: { shadvargaOf: ['Ju', 'Me'] },
  },
  eduLaw: {
    ...EDU,
    naks: { good: [...FIXED_NAKS, ...MOVABLE_NAKS, 0, 7] },
    days: { good: [4, 5, 3] },
  },
  eduSports: {
    ...EDU,
    naks: { good: [...AGGRESSIVE_NAKS, 17, 18, 8] },
    tithis: { good: [3, 5, 8, 10, 13, 15] },
    days: { good: [0, 1, 3, 4, 5] },
    lagna: { beneficHouses: KT, maleficHouses: [3, 6, 11] },
  },
  eduPainting: {
    ...EDU,
    naks: { good: [...SHORT_NAKS, 14, 6, 21, 16, 13, 26] },
    days: { good: [1, 3, 4, 5] },
  },

  // ── Chapter 9: occupations ──
  selling: {
    naks: { good: [10, 19, 24, 15, 2, 8, 1] },
    tithis: { good: BENEFIC_TITHIS },
    beneficYoga: true,
    lagna: { avoidSigns: [11], beneficHouses: [1, 4, 7, 10, 5, 9, 2], maleficHouses: [3, 6, 11] },
    business: true,
    purposes: [],
  },
  shop: {
    naks: { good: [...FIXED_NAKS, ...FRIENDLY_NAKS, ...SHORT_NAKS] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: without(ALL_DAYS, [2]), avoid: [2] },
    lagna: { avoidSigns: [11], beneficHouses: [2, 10, 11], want: [{ planets: ['Ve', 'Mo'], houses: [1] }], noMalefics: [8, 12] },
    business: true,
    purposes: [],
  },
  horses: {
    naks: { good: [12, 0, 7, 26, 22, 4, 14, 23, 6] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: without(ALL_DAYS, [2]), avoid: [2] },
    sunMoonCount: Array.from({ length: 15 }, (_, i) => i + 1),
    purposes: [],
  },
  animalTraining: {
    naks: { good: [...SHARP_NAKS, 12, 0, 7, 26, 22, 4, 14, 23, 6] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: [6, 0, 1, 3, 4, 5], avoid: [2] },
    asEducation: true,
    purposes: [],
  },
  elephants: {
    naks: { good: [...FRIENDLY_NAKS, ...HAP, ...MOVABLE_NAKS] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: without(ALL_DAYS, [2]), avoid: [2] },
    purposes: [],
  },
  smallCattle: {
    naks: { good: [10, 19, 24, 15, 26, 18, 4, 7, 22, 6, 23, 12, 0, 27] },
    tithis: { good: BENEFIC_TITHIS },
    days: { good: [0, 1, 4, 5] },
    purposes: [],
  },
  pets: {
    // Shravana is in the good list but barred for bringing an animal in: the bar wins.
    naks: { good: without(MOVABLE_NAKS, [21]), avoid: [21, 13, ...FIXED_NAKS] },
    tithis: { avoid: [...RIKTA, 8], rest: 'good', amavasya: 'avoid' },
    days: { good: without(ALL_DAYS, [2]), avoid: [2] },
    lagna: { goodSigns: [2, 3, 4, 6, 7, 9, 12], empty: [8] },
    petYoni: true,
    purposes: [],
  },
  land: {
    naks: { good: [6, 4, 26, 16, 9, 18, 8, 15, 10, 19, 24] },
    tithis: { good: [1, 6, 11, 5, 10, 15] },
    days: { good: [4, 5], medium: [1, 3] },
    business: true,
    purposes: [],
  },
  deposit: {
    naks: { good: MONEY_NAKS },
    days: { good: [3] },
    lagna: MONEY_LAGNA,
    business: true,
    purposes: [],
  },
  takeLoan: {
    naks: { good: MONEY_NAKS },
    days: { good: without(ALL_DAYS, [2]), avoid: [2] },
    avoid: ['vriddhiYoga', 'sankranti', 'sundayHasta'],
    lagna: MONEY_LAGNA,
    purposes: [],
  },
  giveLoan: {
    naks: { good: MONEY_NAKS },
    days: { good: without(ALL_DAYS, [3]), avoid: [3] },
    lagna: MONEY_LAGNA,
    purposes: [],
  },
  // The times barred for taking a loan are good for repaying one.
  repayLoan: {
    naks: { good: MONEY_NAKS },
    days: { good: [2] },
    lagna: MONEY_LAGNA,
    purposes: [],
  },
  govService: SERVICE,
  servant: SERVICE,
  cultivation: {
    naks: { good: [18, 15, 9, 14, 6, 21, 22, 23, ...FIXED_NAKS, ...FRIENDLY_NAKS, ...HAP] },
    tithis: { avoid: [...RIKTA, 6], rest: 'good', amavasya: 'avoid' },
    days: { good: [1, 2, 3, 4, 5] },
    avoid: ['bhadra'],
    lagna: {
      avoidSigns: [1, 4, 5, 7, 10, 11], want: [{ planets: ['Ju'], houses: [1] }], moonNavamsha: [4, 8, 10, 12],
      strong: ['Ve', 'Mo'], weakMalefics: true,
    },
    purposes: ['agriculture'],
  },
  sowing: {
    naks: { good: [18, 9, 14, 22, ...FIXED_NAKS, ...FRIENDLY_NAKS, ...HAP] },
    tithis: { good: [1, 2, 3, 5, 7, 8, 10, 11, 12, 13, 15] },
    days: { good: [1, 3, 4, 5] },
    avoid: ['bhadra'],
    purposes: ['agriculture'],
  },
  harvest: {
    naks: { good: [18, 17, 5, 8, 24, 12, 2, 22, 21, 4, 14, 9, 11, 20, 25, 19, 1, 13, 7] },
    tithis: { good: [1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15] },
    days: { good: [0, 1, 3, 4, 5], avoid: [2, 6] },
    lagna: { goodSigns: [2, 5, 8, 11] },
    purposes: ['agriculture'],
  },
  threshing: {
    naks: { good: [10, 11, 21, 9, 17, 3, 18, 16, 26] },
    purposes: ['agriculture'],
  },
  poultry: {
    naks: { good: [...FRIENDLY_NAKS, 12, 14, 6, 17, 0, 5, 7, 21, 22, 23, ...FIXED_NAKS] },
    days: { good: [0, 1, 3, 4, 5], avoid: [6, 2] },
    avoid: AVOID3,
    purposes: [],
  },
  fishFarming: {
    naks: { good: [23, 14, 3, 19, 1, 12] },
    days: { good: [2, 0, 5] },
    avoid: AVOID3,
    purposes: [],
  },
  monkeyDeer: {
    naks: { good: [5, ...FIXED_NAKS, ...HAP, 4] },
    days: { good: BENEFIC_DAYS },
    avoid: AVOID3,
    purposes: [],
  },
  wildPets: {
    naks: { good: [...FRIENDLY_NAKS, ...SHORT_NAKS, 5, 3, 17, 10, 19, 24] },
    days: { good: [0, 2, 4, 6] },
    purposes: [],
  },
  cowBusiness: {
    naks: { good: [...MOVABLE_NAKS, ...HAP, ...FRIENDLY_NAKS, ...FIXED_NAKS] },
    tithis: { good: BENEFIC_TITHIS },
    days: { good: BENEFIC_DAYS },
    business: true,
    purposes: [],
  },
  herdBusiness: {
    naks: { good: [18, 6, 7, 23, 26, 10, 19, 24, 12, 0, 4, 22, 15] },
    days: { good: [0, 1, 5, 6] },
    business: true,
    purposes: [],
  },
  camelBirdBusiness: {
    naks: { good: [12, 17, 0, 14, 16, 6] },
    days: { good: [0, 5, 6] },
    business: true,
    purposes: [],
  },
  trees: {
    naks: { good: [15, 18, ...FRIENDLY_NAKS, ...FIXED_NAKS, 23, ...HAP] },
    days: { good: [0, 4, 5] },
    sunMoonCount: [4, 5, 6, 13, 14, 15, 22, 23, 24, 25, 26, 27],
    purposes: ['agriculture'],
  },
  storage: {
    naks: { good: [...FIXED_NAKS, ...SHORT_NAKS, ...FRIENDLY_NAKS, ...MOVABLE_NAKS] },
    tithis: { avoid: RIKTA, rest: 'good', amavasya: 'avoid' },
    days: { good: [0, 4, 5] },
    avoid: ['bhadra', 'maleficYogas'],
    purposes: ['agriculture'],
  },
  agriGeneral: {
    naks: { good: [...SHORT_NAKS, ...FRIENDLY_NAKS] },
    lagna: {
      goodSigns: [1, 3, 5, 7, 9, 11], beneficHouses: [4, 10],
      want: [
        { planets: ['Ju'], houses: [1, 4, 7, 10] }, { planets: ['Me'], houses: [2] },
        { planets: ['Ju', 'Ve', 'Me', 'Mo'], houses: [11] }, { planets: ['Su', 'Ma', 'Sa', 'Ra', 'Ke'], houses: [6] },
      ],
    },
    purposes: ['agriculture'],
  },
  commerce: {
    naks: { good: [...SHORT_NAKS, ...FRIENDLY_NAKS, 21, 22, 6] },
    tithis: { good: [...BENEFIC_TITHIS, 15] },
    days: { good: BENEFIC_DAYS },
    lagna: { strongHouses: [1, 10, 2, 11] },
    business: true,
    purposes: [],
  },
  vehicles: {
    naks: { good: [...SHORT_NAKS, ...MOVABLE_NAKS, ...FRIENDLY_NAKS, 3, 17, 15] },
    tithis: { good: [1, 6, 11, 3, 8, 13, 5, 10, 15] },
    days: { good: [0] },
    lagna: { goodSigns: [2, 3, 6, 7, 9, 12] },
    business: true,
    purposes: [],
  },
  gems: {
    naks: { good: [1, 2, 22, 17, 14, 3, 13, 5, 18, 15] },
    days: { good: [2, 6, 0] },
    lagna: { goodSigns: [2, 5, 8, 11] },
    business: true,
    purposes: [],
  },
  gold: {
    naks: { good: [...MOVABLE_NAKS, ...MIXED_NAKS, ...SHORT_NAKS, 4, 13] },
    days: { good: [0, 2, 4, 5] },
    lagna: { goodSigns: [1, 2, 5, 7, 8, 9, 12], want: [{ planets: ['Ju', 'Mo'], houses: [1] }], strong: ['Ju', 'Mo'] },
    business: true,
    purposes: [],
  },
  writing: {
    naks: { good: [...MOVABLE_NAKS, 18, 12, 13, 4, 5] },
    tithis: { good: EDU_TITHIS },
    days: { good: [3, 4, 5] },
    lagna: {
      goodSigns: [1, 3, 5, 7, 9, 11],
      want: [{ planets: ['Ju'], houses: [1, 4, 7, 10] }, { planets: ['Me'], houses: [2] }],
      beneficHouses: [11], maleficHouses: [6],
    },
    purposes: [],
  },
  barber: {
    naks: { good: [...MOVABLE_NAKS, ...SHORT_NAKS, 4, 26, 13, 17] },
    tithis: { avoid: RIKTA, rest: 'good', amavasya: 'avoid' },
    avoid: ['maleficYogas', 'earlyMorning'],
    business: true,
    purposes: [],
  },
  gardening: {
    naks: { good: [...MOVABLE_NAKS, 19, 0, 7, 9, 13, 4] },
    days: { good: [1, 4, 5] },
    lagna: { goodSigns: [1, 3, 5, 7, 9, 11], beneficHouses: [1, 4, 7, 10] },
    purposes: ['agriculture'],
  },
  pottery: {
    naks: { good: [...FRIENDLY_NAKS, 6, 12, 17, 21, 14, 3] },
    days: { good: [0, 1, 3, 4, 5] },
    lagna: { goodSigns: [1, 4, 7, 10], saturnSigns: [4, 8, 12], beneficHouses: [1, 4, 7, 10] },
    business: true,
    purposes: [],
  },
  cloth: {
    naks: { good: [...MOVABLE_NAKS, ...FRIENDLY_NAKS, 3, 17] },
    tithis: { avoid: RIKTA, rest: 'good' },
    days: { good: [0, 1, 4, 5] },
    business: true,
    purposes: [],
  },
  painting: {
    naks: { good: [...SHORT_NAKS, ...MOVABLE_NAKS, 4, 13, 16, 19] },
    days: { good: [0, 1, 5] },
    purposes: [],
  },
  leather: {
    naks: { good: [4, 10, 19, 24, 26, 15, 17, 5, 18, 22, 12, 13] },
    days: { good: [0, 5, 6] },
    business: true,
    purposes: [],
  },
  meat: {
    naks: { good: [...SHARP_NAKS, 10, 19, 24, 14, 15, 23, 1] },
    days: { good: [0, 2, 6] },
    lagna: { goodSigns: [1, 5, 8, 10, 11], maleficHouses: [11], want: [{ planets: ['Su', 'Ma', 'Sa', 'Ra', 'Ke'], houses: [11] }] },
    business: true,
    purposes: [],
  },
  masonry: {
    naks: { good: [...FIXED_NAKS, ...SHORT_NAKS, 4, 26, 13, 17, 21, 15, 2] },
    days: { good: [0, 4, 5] },
    purposes: [],
  },
  wine: {
    naks: { good: [...SHARP_NAKS, ...AGGRESSIVE_NAKS, 23] },
    business: true,
    purposes: [],
  },
  armsTrade: {
    naks: { good: [...SHARP_NAKS, ...AGGRESSIVE_NAKS, 0, 4, 15, 2] },
    business: true,
    purposes: [],
  },
  dance: {
    naks: { good: [...FIXED_NAKS, 4, 26, 16, 12, 22, 23, 17, 7] },
    lagna: { goodSigns: [3, 6], want: [{ planets: ['Mo', 'Me'], houses: [1] }], beneficHouses: [4] },
    purposes: [],
  },
  interrogation: {
    naks: { good: [12, 21, 6, 17, 23] },
    tithis: { avoid: [8, 14], rest: 'good' },
    days: { good: [0, 1, 3, 4, 5], avoid: [6, 2] },
    avoid: ['bhadra'],
    avoidFromJanma: [1, 10, 16, 18, 23, 25],
    lagna: { goodSigns: [1, 4, 7, 10, 3, 6, 9, 12], navamshaSigns: [1, 4, 7, 10, 3, 6, 9, 12] },
    strong: ['Ju'],
    purposes: [],
  },
}

/** When the news of the death came (Chapter 7). */
export const DEATH_NEWS = ['body', 'sootaka', 'year', 'later'] as const
export type DeathNews = (typeof DEATH_NEWS)[number]

/** "Some learned" bar these for every business, profession or service act (Ch 9). */
export const BUSINESS_AVOID = {
  naks: [10, 19, 24, 1, 2, 5, 8, 17] as readonly number[],
  tithis: [4, 9, 14, 6, 8, 12] as readonly number[],
  days: [2, 3, 6] as readonly number[],
}

/** Activities that compare two people's charts (master and servant). */
export const PAIR_ACTIVITIES: readonly ActivityId[] = ['servant']
