// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/tables.ts
//  Muhurta M1 — Chapter 2 "Basic components of muhurta" as data.
//  Indices: nakshatra 0 = Ashwini … 26 = Revati, 27 = Abhijit;
//  tithi 1–30 (1–15 Shukla, 16–30 Krishna); weekday 0 = Sunday;
//  rashi 1 = Aries; yoga 1–27. All display text lives in the
//  message files: this module holds ids and numbers only. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'

export const ABHIJIT = 27

/** One ghati = 1/60 of a limb's length (24 min for an average 24 h tithi). */
export const GHATIS_PER_LIMB = 60

/** Special purposes that switch on rules the chapter limits to them. */
export type M1Purpose =
  | 'education' | 'marriage' | 'house' | 'journey' | 'religious'
  // Chapter 3
  | 'service' | 'digging' | 'agriculture' | 'vows' | 'deeksha' | 'pilgrimage' | 'lastRites'
export const M1_PURPOSES: readonly M1Purpose[] = [
  'education', 'marriage', 'house', 'journey', 'religious',
  'service', 'digging', 'agriculture', 'vows', 'deeksha', 'pilgrimage', 'lastRites',
]

// ── Tithi ─────────────────────────────────────────────────────

export type TithiGroup = 'nanda' | 'bhadra' | 'jaya' | 'rikta' | 'purna'
export const TITHI_GROUPS: readonly TithiGroup[] = ['nanda', 'bhadra', 'jaya', 'rikta', 'purna']

/** 1–15 within the paksha (Purnima and Amavasya are both 15). */
export function pakshaNumber(tithi: number): number {
  return ((tithi - 1) % 15) + 1
}

export function tithiGroup(tithi: number): TithiGroup {
  return TITHI_GROUPS[(pakshaNumber(tithi) - 1) % 5]
}

export type PakshaStrength = 'weak' | 'medium' | 'full'

/** Shukla 1–5 weak, 6–10 medium, 11–15 full; Krishna the reverse. */
export function pakshaStrength(tithi: number): PakshaStrength {
  const triad = Math.floor((pakshaNumber(tithi) - 1) / 5) // 0 | 1 | 2
  const order: PakshaStrength[] = tithi <= 15 ? ['weak', 'medium', 'full'] : ['full', 'medium', 'weak']
  return order[triad]
}

/** Deity (lord) of each tithi; index = paksha number − 1, plus 'pitri' for Amavasya. */
export const TITHI_LORDS = [
  'agni', 'brahma', 'gauri', 'ganesha', 'naga', 'kartikeya', 'surya', 'shiva',
  'durga', 'yama', 'vishvedeva', 'vishnu', 'kamadeva', 'shiva', 'chandra',
] as const
export type TithiLord = (typeof TITHI_LORDS)[number] | 'pitri'

export function tithiLord(tithi: number): TithiLord {
  return tithi === 30 ? 'pitri' : TITHI_LORDS[pakshaNumber(tithi) - 1]
}

/** Nature of each tithi; index = paksha number − 1, plus 'ancestral' for Amavasya. */
export const TITHI_NATURES = [
  'growth', 'auspicious', 'strength', 'harsh', 'wealth', 'fame', 'friendly', 'conflict',
  'fierce', 'gentle', 'joy', 'fame', 'victory', 'fierce', 'gentle',
] as const
export type TithiNature = (typeof TITHI_NATURES)[number] | 'ancestral'

export function tithiNature(tithi: number): TithiNature {
  return tithi === 30 ? 'ancestral' : TITHI_NATURES[pakshaNumber(tithi) - 1]
}

/** Paksha-Randhra: the first N ghatis of these paksha tithis (both pakshas) are avoided. */
export const PAKSHA_RANDHRA_GHATIS: Readonly<Record<number, number>> = { 4: 8, 6: 9, 8: 14, 9: 25, 12: 10, 14: 5 }

/** Tithi Gandanta: last ghati of Purna tithis, first ghati of Nanda tithis. */
export const TITHI_GANDANTA = { endOf: [5, 10, 15], startOf: [1, 6, 11], ghatis: 1 } as const

/** Parva tithis: Krishna Ashtami, Krishna Chaturdashi, Amavasya, Purnima (+ the Sankranti day). */
export const PARVA_TITHIS: readonly number[] = [23, 29, 30, 15]

/** Galgraha: Krishna Chaturthi, and 1/7/8/9/13/14 of both pakshas, Purnima and Amavasya. */
export const GALGRAHA_TITHIS: readonly number[] = [1, 7, 8, 9, 13, 14, 15, 16, 19, 22, 23, 24, 28, 29, 30]

/** Where Agni dwells on a day: the test before any havan or homa. */
export type AgniLoka = 'earth' | 'sky' | 'patala'

/**
 * Agni vasa. Count the tithi 1–30 from Shukla Pratipada (Purnima 15, Krishna
 * Pratipada 16, Amavasya 30), add one, add the weekday counted from Sunday = 1,
 * and divide by four. Remainder 0 or 3: Agni is on the earth and the havan brings
 * welfare. 1: in the sky — harm to life. 2: in patala — loss of money.
 * `vaar` is the weekday of the sunrise, 0 = Sunday.
 */
export function agniVasa(tithi: number, vaar: number): { loka: AgniLoka; sum: number; remainder: number } {
  const sum = tithi + 1 + (vaar + 1)
  const remainder = sum % 4
  return { loka: remainder === 1 ? 'sky' : remainder === 2 ? 'patala' : 'earth', sum, remainder }
}

/** Works that are a fire offering, where Agni vasa decides the day. */
export const HOMA_ACTIVITIES: readonly string[] = ['agnihotra', 'shantiKarma']

/** Anadhyaya: 1/8/14 of both pakshas, Purnima, Amavasya (+ fixed dates + the Sankranti day). */
export const ANADHYAYA_TITHIS: readonly number[] = [1, 8, 14, 15, 16, 23, 29, 30]

/** Lunar months 0 = Chaitra … 11 = Phalguna (Amanta, new moon to new moon). */
export const LUNAR_MONTHS = [
  'chaitra', 'vaishakha', 'jyeshtha', 'ashadha', 'shravana', 'bhadrapada',
  'ashvina', 'kartika', 'margashirsha', 'pausha', 'magha', 'phalguna',
] as const
export type LunarMonth = (typeof LUNAR_MONTHS)[number]

const M = (name: LunarMonth) => LUNAR_MONTHS.indexOf(name)

/** Month-specific Anadhyaya dates (month, tithi). */
export const ANADHYAYA_FIXED: readonly { month: number; tithi: number }[] = [
  { month: M('ashadha'), tithi: 10 },
  { month: M('jyeshtha'), tithi: 2 },
  { month: M('pausha'), tithi: 11 },
  { month: M('magha'), tithi: 12 },
]

/** Pradosha: the tithi ends during the night before this many praharas (night ÷ 4) have passed. */
export const PRADOSHA_PRAHARAS: Readonly<Record<number, number>> = { 3: 1, 6: 1.5, 12: 2 }

/** Yugadi tithis: the start of the four yugas. */
export const YUGADI: readonly { id: string; month: number; tithi: number }[] = [
  { id: 'satya', month: M('kartika'), tithi: 9 },
  { id: 'treta', month: M('vaishakha'), tithi: 3 },
  { id: 'dvapara', month: M('magha'), tithi: 30 },
  { id: 'kali', month: M('bhadrapada'), tithi: 28 },
]

/** Manuadi tithis: the start of each of the 14 manvantaras. */
export const MANUADI: readonly { id: string; month: number; tithi: number }[] = [
  { id: 'svayambhuva', month: M('chaitra'), tithi: 3 },
  { id: 'svarochisha', month: M('chaitra'), tithi: 15 },
  { id: 'uttama', month: M('kartika'), tithi: 15 },
  { id: 'tamasa', month: M('kartika'), tithi: 12 },
  { id: 'raivata', month: M('ashadha'), tithi: 12 },
  { id: 'chakshusha', month: M('ashadha'), tithi: 15 },
  { id: 'vaivasvata', month: M('jyeshtha'), tithi: 15 },
  { id: 'savarni', month: M('phalguna'), tithi: 15 },
  { id: 'dakshaSavarni', month: M('ashvina'), tithi: 9 },
  { id: 'brahmaSavarni', month: M('magha'), tithi: 7 },
  { id: 'dharmaSavarni', month: M('pausha'), tithi: 13 },
  { id: 'rudraSavarni', month: M('bhadrapada'), tithi: 3 },
  { id: 'devaSavarni', month: M('shravana'), tithi: 30 },
  { id: 'indraSavarni', month: M('shravana'), tithi: 23 },
]

// ── Nakshatra ─────────────────────────────────────────────────

/** The seven natures shared by nakshatras and weekdays. */
export type WorkNature = 'dhruva' | 'chara' | 'ugra' | 'mishra' | 'kshipra' | 'mridu' | 'tikshna'
export const WORK_NATURES: readonly WorkNature[] = ['dhruva', 'chara', 'ugra', 'mishra', 'kshipra', 'mridu', 'tikshna']

export const NAKSHATRA_NATURE: Readonly<Record<number, WorkNature>> = {
  11: 'dhruva', 20: 'dhruva', 25: 'dhruva', 3: 'dhruva',
  14: 'chara', 6: 'chara', 21: 'chara', 22: 'chara', 23: 'chara',
  10: 'ugra', 19: 'ugra', 24: 'ugra', 1: 'ugra', 9: 'ugra',
  15: 'mishra', 2: 'mishra',
  12: 'kshipra', 0: 'kshipra', 7: 'kshipra', [ABHIJIT]: 'kshipra',
  4: 'mridu', 26: 'mridu', 13: 'mridu', 16: 'mridu',
  18: 'tikshna', 17: 'tikshna', 5: 'tikshna', 8: 'tikshna',
}

/** Weekday natures, same seven classes (0 = Sunday). */
export const VAAR_NATURE: readonly WorkNature[] = ['dhruva', 'chara', 'ugra', 'mishra', 'kshipra', 'mridu', 'tikshna']

/**
 * Vashistha's extensions: work of nature B may also be started in a nakshatra of nature A
 * (A → [B]). Fixed ⇄ gentle, movable ⇄ quick, cruel ⇐ sharp.
 */
export const NATURE_ALSO_ALLOWS: Readonly<Record<WorkNature, readonly WorkNature[]>> = {
  dhruva: ['mridu'],
  chara: ['kshipra'],
  ugra: ['tikshna'],
  mishra: [],
  kshipra: ['chara'],
  mridu: ['dhruva'],
  tikshna: [],
}

export type Mukha = 'urdhva' | 'adho' | 'tiryak'
export const NAKSHATRA_MUKHA: Readonly<Record<number, Mukha>> = {
  5: 'urdhva', 7: 'urdhva', 21: 'urdhva', 22: 'urdhva', 23: 'urdhva', 11: 'urdhva', 20: 'urdhva', 25: 'urdhva', 3: 'urdhva',
  18: 'adho', 8: 'adho', 15: 'adho', 2: 'adho', 10: 'adho', 19: 'adho', 24: 'adho', 1: 'adho', 9: 'adho',
  4: 'tiryak', 26: 'tiryak', 13: 'tiryak', 16: 'tiryak', 12: 'tiryak', 14: 'tiryak', 6: 'tiryak', 0: 'tiryak', 17: 'tiryak',
}

/** Stars, shape and deity per nakshatra (index 0–27; 27 = Abhijit). Shape/deity are message ids. */
export const NAKSHATRA_DETAILS: readonly { stars: number; shape: string; deity: string }[] = [
  { stars: 3, shape: 'horseFace', deity: 'ashvins' },
  { stars: 3, shape: 'yoni', deity: 'yama' },
  { stars: 6, shape: 'knife', deity: 'agni' },
  { stars: 5, shape: 'cart', deity: 'brahma' },
  { stars: 3, shape: 'deerFace', deity: 'chandra' },
  { stars: 1, shape: 'gem', deity: 'rudra' },
  { stars: 4, shape: 'house', deity: 'aditi' },
  { stars: 3, shape: 'arrow', deity: 'guru' },
  { stars: 5, shape: 'wheel', deity: 'sarpa' },
  { stars: 5, shape: 'house', deity: 'pitri' },
  { stars: 2, shape: 'platform', deity: 'bhaga' },
  { stars: 2, shape: 'cot', deity: 'aryaman' },
  { stars: 5, shape: 'hand', deity: 'surya' },
  { stars: 1, shape: 'pearl', deity: 'vishvakarma' },
  { stars: 1, shape: 'coral', deity: 'vayu' },
  { stars: 4, shape: 'archway', deity: 'indragni' },
  { stars: 4, shape: 'offering', deity: 'mitra' },
  { stars: 3, shape: 'earring', deity: 'indra' },
  { stars: 11, shape: 'platform', deity: 'rakshasa' },
  { stars: 2, shape: 'tusk', deity: 'jala' },
  { stars: 2, shape: 'platform', deity: 'vishvedeva' },
  { stars: 3, shape: 'footsteps', deity: 'vishnu' },
  { stars: 4, shape: 'drum', deity: 'vasu' },
  { stars: 100, shape: 'circle', deity: 'varuna' },
  { stars: 2, shape: 'platform', deity: 'ajaEkapada' },
  { stars: 2, shape: 'twins', deity: 'ahirbudhnya' },
  { stars: 32, shape: 'drum', deity: 'pusha' },
  { stars: 3, shape: 'triangle', deity: 'brahma' },
]

/** Abhijit: last quarter of Uttara Ashadha + first 1/15 of Shravana (Capricorn 6°40′ – 10°53′20″). */
export const ABHIJIT_START_LON = 270 + 6 + 40 / 60
export const ABHIJIT_END_LON = 270 + 10 + 53 / 60 + 20 / 3600

/** Nakshatra Gandanta: last 2 ghatis of these, first 2 ghatis of those. */
export const NAKSHATRA_GANDANTA = { endOf: [8, 17, 26], startOf: [0, 9, 18], ghatis: 2 } as const

/** Visha ghati: the 4 ghatis starting at this ghati of each nakshatra (Table 2.6). */
export const VISHA_GHATI_START: readonly number[] = [
  50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20,
  14, 14, 10, 14, 56, 24, 20, 10, 10, 18, 16, 24, 30,
]
export const VISHA_GHATI_LENGTH = 4

// ── Tara ──────────────────────────────────────────────────────

export const TARAS = ['janma', 'sampat', 'vipat', 'kshema', 'pratyari', 'sadhaka', 'vadha', 'maitra', 'atimaitra'] as const
export type Tara = (typeof TARAS)[number]

/** Vipat, Pratyari and Vadha are the malefic taras. */
export const MALEFIC_TARAS: readonly Tara[] = ['vipat', 'pratyari', 'vadha']

/** In the 2nd triad only one third of each malefic tara is avoided. */
export const SECOND_TRIAD_AVOID_PART: Readonly<Partial<Record<Tara, 0 | 1 | 2>>> = { vipat: 0, vadha: 1, pratyari: 2 }

/** Donation when a work has to start in a malefic tara. */
export const TARA_DONATION: Readonly<Partial<Record<Tara, string>>> = {
  vadha: 'gold', vipat: 'jaggery', pratyari: 'salt', janma: 'vegetables',
}

// ── Day and night muhurtas ────────────────────────────────────

/** Nakshatra ruling each of the 15 day muhurtas (sunrise → sunset). */
export const DAY_MUHURTA_LORDS: readonly number[] = [5, 8, 16, 9, 22, 19, 20, ABHIJIT, 3, 17, 15, 18, 23, 11, 10]
/** Nakshatra ruling each of the 15 night muhurtas (sunset → next sunrise). */
export const NIGHT_MUHURTA_LORDS: readonly number[] = [5, 24, 25, 26, 0, 1, 2, 3, 4, 6, 7, 21, 12, 13, 14]

// ── Vaar and hora ─────────────────────────────────────────────

export const VAAR_LORDS: readonly GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

/** Tuesday and Saturday wholly malefic, Sunday partly. */
export type VaarQuality = 'benefic' | 'partlyMalefic' | 'malefic'
export const VAAR_QUALITY: readonly VaarQuality[] = ['partlyMalefic', 'benefic', 'malefic', 'benefic', 'benefic', 'benefic', 'malefic']

/** Each hora is ruled by the 6th weekday lord from the previous one. */
export const HORA_SEQUENCE: readonly GrahaId[] = ['Su', 'Ve', 'Me', 'Mo', 'Sa', 'Ju', 'Ma']

export function horaLord(vaar: number, horaIndex: number): GrahaId {
  const start = HORA_SEQUENCE.indexOf(VAAR_LORDS[vaar])
  return HORA_SEQUENCE[(start + horaIndex) % 7]
}

// ── Yoga ──────────────────────────────────────────────────────

/** Malefic yogas and how many of their 60 ghatis are to be avoided. */
export const MALEFIC_YOGA_GHATIS: Readonly<Record<number, number>> = {
  1: 3, 6: 6, 9: 5, 10: 6, 13: 9, 15: 3, 17: 60, 19: 30, 27: 60,
}

// ── Karana and Bhadra ─────────────────────────────────────────

export const KARANAS = [
  'bava', 'balava', 'kaulava', 'taitila', 'gara', 'vanija', 'vishti',
  'shakuni', 'chatushpada', 'naga', 'kimstughna',
] as const
export type Karana = (typeof KARANAS)[number]
export const FIXED_KARANAS: readonly Karana[] = ['shakuni', 'chatushpada', 'naga', 'kimstughna']

/** Karana for a tithi (1–30) and half (0 = first half, 1 = second). */
export function karanaOf(tithi: number, half: 0 | 1): Karana {
  const k = (tithi - 1) * 2 + half // 0–59
  if (k === 0) return 'kimstughna'
  if (k === 57) return 'shakuni'
  if (k === 58) return 'chatushpada'
  if (k === 59) return 'naga'
  return KARANAS[(k - 1) % 7]
}

export type BhadraLoka = 'earth' | 'heaven' | 'patala'
export function bhadraLoka(moonRashi: number): BhadraLoka {
  if ([4, 5, 11, 12].includes(moonRashi)) return 'earth'
  if ([1, 2, 3, 8].includes(moonRashi)) return 'heaven'
  return 'patala'
}

/**
 * Bhadra mouth (first 5 ghatis of quarter Q) and tail (last 3 ghatis of quarter P) of the
 * Vishti karana, by tithi. Quarters 0–3; ghatis scale with the tithi's length.
 */
export const BHADRA_MOUTH_TAIL: Readonly<Record<number, { mouthQuarter: number; tailQuarter: number }>> = {
  4: { mouthQuarter: 0, tailQuarter: 3 }, 29: { mouthQuarter: 0, tailQuarter: 3 },
  8: { mouthQuarter: 1, tailQuarter: 0 }, 25: { mouthQuarter: 1, tailQuarter: 0 },
  11: { mouthQuarter: 2, tailQuarter: 1 }, 22: { mouthQuarter: 2, tailQuarter: 1 },
  15: { mouthQuarter: 3, tailQuarter: 2 }, 18: { mouthQuarter: 3, tailQuarter: 2 },
}
export const BHADRA_MOUTH_GHATIS = 5
export const BHADRA_TAIL_GHATIS = 3

// ── Month, ayana and lagna ────────────────────────────────────

/** Solar months by the Sun's sidereal sign (1 = Mesha). */
export const SOLAR_MONTHS = [
  'mesha', 'vrishabha', 'mithuna', 'karka', 'simha', 'kanya',
  'tula', 'vrishchika', 'dhanu', 'makara', 'kumbha', 'meena',
] as const

/** Uttarayana: Sun in Capricorn → Gemini. */
export function isUttarayana(sunRashi: number): boolean {
  return sunRashi >= 10 || sunRashi <= 3
}

export type SignMobility = 'movable' | 'fixed' | 'dual'
export function signMobility(rashi: number): SignMobility {
  return (['movable', 'fixed', 'dual'] as const)[(rashi - 1) % 3]
}
export const SIRSHODAYA_SIGNS: readonly number[] = [3, 5, 6, 7, 8, 11]
export type SignElement = 'fire' | 'earth' | 'air' | 'water'
export function signElement(rashi: number): SignElement {
  return (['fire', 'earth', 'air', 'water'] as const)[(rashi - 1) % 4]
}

/** Natural benefics and malefics used for the lagna check. */
export const BENEFICS: readonly GrahaId[] = ['Ju', 'Ve', 'Me', 'Mo']
export const MALEFICS: readonly GrahaId[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']
export const KENDRA_TRIKONA_HOUSES: readonly number[] = [1, 4, 7, 10, 5, 9]
export const UPACHAYA_HOUSES_FOR_MALEFICS: readonly number[] = [3, 6, 11]

/** Lagna the chapter prefers for each nature of work (null = no rule). */
export const NATURE_LAGNA: Readonly<Record<WorkNature, 'fixed' | 'movable' | 'male' | 'female' | null>> = {
  dhruva: 'fixed',
  chara: 'movable',
  kshipra: 'movable',
  ugra: 'male',
  tikshna: 'male',
  mridu: 'female',
  mishra: null,
}
