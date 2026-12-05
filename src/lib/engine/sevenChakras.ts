// ─────────────────────────────────────────────────────────────
//  src/lib/engine/sevenChakras.ts
//  Seven-chakra (energy body) reading from the D1 birth chart and transits.
//
//  Planet–chakra mapping: the tantric sign ladder (Svoboda & deFouw,
//  "Light on Life"): each lower chakra takes the planet whose two signs
//  mirror it around the Leo/Cancer axis. This is a modern synthesis,
//  not a BPHS rule, and the result says so in `mappingSource`.
//
//    Muladhara    Sa  Cp/Aq      Anahata   Ve  Ta/Li
//    Svadhisthana Ju  Sg/Pi      Vishuddha Me  Ge/Vi
//    Manipura     Ma  Ar/Sc      Ajna      Su+Mo  Le/Cn
//    Sahasrara    Ke + Lagna lord, seated in the natal 12th sign
//
//  Pure: no DB/React. Ids, enums and numbers stay English in every
//  language; display text comes from locale/sevenChakras.hi.ts for 'hi'.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, Dignity, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI, VAAR_HI } from '@/i18n/jyotish'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { hasParasharaAspect, wholeSignCount } from '@/lib/engine/aspects'
import { DEBILITATION_SIGN, EXALTATION_SIGN, OWN_SIGNS } from '@/lib/engine/dignity'
import { houseSignLord, wholeSignHouseSign } from '@/lib/engine/houses'
import {
  CHAKRA_STATIC_HI,
  DIGNITY_HI,
  DOSHA_HI,
  HEALTH_HI,
  NAVAMSHA_HI,
  MAPPING_SOURCE_HI,
  MOON_HI,
  PATTERN_HI,
  REASON_HI,
  SHADBALA_BAND_HI,
  SAV_BAND_HI,
  STATE_LABEL_HI,
  TIMING_HI,
} from '@/lib/engine/locale/sevenChakras.hi'

// ── Types ────────────────────────────────────────────────────

export type ChakraId =
  | 'muladhara'
  | 'svadhisthana'
  | 'manipura'
  | 'anahata'
  | 'vishuddha'
  | 'ajna'
  | 'sahasrara'

export const CHAKRA_ORDER: readonly ChakraId[] = [
  'muladhara', 'svadhisthana', 'manipura', 'anahata', 'vishuddha', 'ajna', 'sahasrara',
]

export type ChakraState = 'blocked' | 'weak' | 'balanced' | 'strong' | 'overactive'

export type ChakraReasonCode =
  | 'ruler-shadbala'
  | 'ruler-dignity'
  | 'ruler-house-good'
  | 'ruler-house-moksha'
  | 'ruler-house-dusthana'
  | 'ruler-combust'
  | 'ruler-gandanta'
  | 'ruler-navamsha'
  | 'ruler-vargottama'
  | 'ruler-malefic-conj'
  | 'ruler-malefic-aspect'
  | 'ruler-jupiter'
  | 'sign-sav'
  | 'sign-occupant'
  | 'transit-in-sign'
  | 'transit-aspect'
  | 'transit-ruler-dignity'
  | 'transit-ruler-retro'
  | 'dasha-maha'
  | 'dasha-antar'

export interface ChakraReason {
  code: ChakraReasonCode
  source: 'natal' | 'transit' | 'dasha'
  /** Score points this factor adds (negative = drains). */
  delta: number
  /** Graha the reason is about, when there is one. */
  graha?: GrahaId
  text: string
}

/** Minimal transit input: what /api/transits/planets returns is enough. */
export interface ChakraTransitGraha {
  id: GrahaId
  rashi: Rashi
  isRetro?: boolean
}

export interface ChakraInfo {
  id: ChakraId
  order: number
  /** Sanskrit name, e.g. "Muladhara". */
  name: string
  /** Plain name, e.g. "Root". */
  plainName: string
  rulers: GrahaId[]
  signs: Rashi[]
  element: string
  bija: string
  colour: string
  body: string
  theme: string
}

export interface ChakraReading extends ChakraInfo {
  /** 0–100 from the birth chart alone. */
  natal: number
  /** Points added by transits for `at` (0 when no transit was given). */
  transitDelta: number
  /** Points added by the running Vimshottari Maha/Antar dasha. */
  dashaDelta: number
  /** natal + transit + dasha, clamped 0–100. */
  total: number
  natalState: ChakraState
  natalStateLabel: string
  state: ChakraState
  stateLabel: string
  /** What this state means for this chakra. */
  summary: string
  reasons: ChakraReason[]
  /** D1 against D9 for the ruling planets (null when only nodes rule). */
  navamsha: ChakraNavamsha | null
  health: ChakraHealth
}

export type ChakraDosha = 'vata' | 'pitta' | 'kapha'

/** Body links for a chakra. Reflection, not diagnosis. */
export interface ChakraHealth {
  dosha: ChakraDosha
  doshaLabel: string
  gland: string
  /** What to watch when the chakra is low or overactive. */
  watch: string
}

export type ChakraNavamshaVerdict = 'firm' | 'hollow' | 'hidden' | 'fragile' | 'steady'

export interface ChakraNavamshaRuler {
  graha: GrahaId
  d1: Dignity
  d9: Dignity
  d9Rashi: Rashi
  vargottama: boolean
}

export interface ChakraNavamsha {
  rulers: ChakraNavamshaRuler[]
  verdict: ChakraNavamshaVerdict
  title: string
  text: string
}

/** One Vimshottari period and the chakras its lord activates. */
export interface ChakraDashaPeriod {
  lord: GrahaId
  lordName: string
  start: string
  end: string
  chakras: ChakraId[]
  current: boolean
}

export interface ChakraDashaMaha extends ChakraDashaPeriod {
  antars: ChakraDashaPeriod[]
}

export type ChakraPatternId = 'heart-block' | 'will-block' | 'lower-dominant' | 'upper-dominant' | 'balanced'

export interface ChakraPattern {
  id: ChakraPatternId
  title: string
  text: string
  lowerAvg: number
  upperAvg: number
  heart: number
  weakest: ChakraId
  strongest: ChakraId
}

export interface ChakraMoonToday {
  chakraId: ChakraId
  rashi: Rashi
  state: ChakraState
  text: string
}

export type ChakraRemedyPriority = 'high' | 'medium' | 'maintain'

export interface ChakraRemedy {
  chakraId: ChakraId
  priority: ChakraRemedyPriority
  bija: string
  mantra: string
  /** 0 = Sunday … 6 = Saturday; empty = daily. */
  weekdays: number[]
  timing: string
  colour: string
  asanas: string[]
  pranayama: string
  gemstone: string
}

export interface SevenChakraReading {
  mappingSource: string
  /** ISO date the transit and dasha parts were read for. */
  at: string
  hasTransit: boolean
  chakras: ChakraReading[]
  pattern: ChakraPattern
  moonToday: ChakraMoonToday | null
  /** Weakest first. */
  remedies: ChakraRemedy[]
  /** Every Mahadasha (with Antardashas) and the chakras it activates. */
  dashaMap: ChakraDashaMaha[]
}

export interface SevenChakraOptions {
  transit?: readonly ChakraTransitGraha[]
  at?: Date
  lang?: EngineLang
  /** Add the running Vimshottari dasha (default true). */
  dasha?: boolean
}

// ── Static chakra data (English) ─────────────────────────────

interface ChakraStatic {
  name: string
  plainName: string
  rulers: GrahaId[]
  /** Fixed signs; Sahasrara uses the natal 12th sign instead. */
  signs: Rashi[]
  element: string
  bija: string
  colour: string
  body: string
  theme: string
  blocked: string
  weak: string
  balanced: string
  strong: string
  overactive: string
  mantra: string
  weekdays: number[]
  asanas: string[]
  pranayama: string
  gemstone: string
}

export type ChakraStaticText = Omit<ChakraStatic, 'rulers' | 'signs' | 'weekdays' | 'asanas'> & { asanas: string[] }

const GEM_NOTE = 'only after a full chart check'

export const CHAKRA_STATIC: Record<ChakraId, ChakraStatic> = {
  muladhara: {
    name: 'Muladhara', plainName: 'Root', rulers: ['Sa'], signs: [10, 11],
    element: 'Earth', bija: 'LAM', colour: 'Red',
    body: 'Base of spine, legs, bones, colon',
    theme: 'Survival, security, stability and discipline',
    blocked: 'Fear and insecurity run the show: money worries, restlessness, trouble settling into a routine.',
    weak: 'Security feels thin. Routine, sleep and steady work need extra care.',
    balanced: 'Grounded enough to carry responsibility without being crushed by it.',
    strong: 'Deep staying power. You build slowly and what you build lasts.',
    overactive: 'Grip turns to rigidity: hoarding, fear of change, heaviness in the body.',
    mantra: 'Om Sham Shanaishcharaya Namah', weekdays: [6],
    asanas: ['Tadasana (mountain)', 'Malasana (garland squat)', 'Virabhadrasana I (warrior)'],
    pranayama: 'Slow belly breathing with Mula Bandha',
    gemstone: `Blue sapphire (${GEM_NOTE})`,
  },
  svadhisthana: {
    name: 'Svadhisthana', plainName: 'Sacral', rulers: ['Ju'], signs: [9, 12],
    element: 'Water', bija: 'VAM', colour: 'Orange',
    body: 'Lower abdomen, reproductive organs, kidneys',
    theme: 'Creativity, pleasure, feeling and fertility',
    blocked: 'Joy and creativity dry up. Feelings are held back and pleasure brings guilt.',
    weak: 'Creative and emotional flow comes and goes. It needs play and permission.',
    balanced: 'Feelings move freely and creativity has an outlet.',
    strong: 'Generous, fertile and creative. Joy comes easily and spreads to others.',
    overactive: 'Indulgence and emotional flooding: chasing pleasure and losing measure.',
    mantra: 'Om Brim Brihaspataye Namah', weekdays: [4],
    asanas: ['Baddha Konasana (bound angle)', 'Bhujangasana (cobra)', 'Utkata Konasana (goddess)'],
    pranayama: 'Chandra Bhedana (left-nostril breathing)',
    gemstone: `Yellow sapphire (${GEM_NOTE})`,
  },
  manipura: {
    name: 'Manipura', plainName: 'Solar plexus', rulers: ['Ma'], signs: [1, 8],
    element: 'Fire', bija: 'RAM', colour: 'Yellow',
    body: 'Navel, stomach, liver, digestion',
    theme: 'Will, courage, drive and digestion',
    blocked: 'Drive stalls: low courage, poor digestion, letting others decide.',
    weak: 'Willpower comes in bursts and fades. Digestion and stamina need care.',
    balanced: 'Steady drive. You act on decisions and digest life well.',
    strong: 'Strong will and courage. You lead from the front.',
    overactive: 'Fire runs hot: anger, control, acidity and burnout.',
    mantra: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah', weekdays: [2],
    asanas: ['Navasana (boat)', 'Dhanurasana (bow)', 'Ardha Matsyendrasana (seated twist)'],
    pranayama: 'Kapalabhati (skull-shining breath)',
    gemstone: `Red coral (${GEM_NOTE})`,
  },
  anahata: {
    name: 'Anahata', plainName: 'Heart', rulers: ['Ve'], signs: [2, 7],
    element: 'Air', bija: 'YAM', colour: 'Green',
    body: 'Heart, lungs, chest, arms',
    theme: 'Love, compassion, relationships and harmony',
    blocked: 'The heart is guarded: difficulty trusting, giving or receiving love.',
    weak: 'Love is there but cautious. Relationships need patience and openness.',
    balanced: 'Warm and fair in relationships, able to give and receive.',
    strong: 'Open-hearted and graceful. People feel at ease around you.',
    overactive: 'Love turns to dependence or people-pleasing, giving at your own cost.',
    mantra: 'Om Draam Dreem Draum Sah Shukraya Namah', weekdays: [5],
    asanas: ['Ustrasana (camel)', 'Setu Bandhasana (bridge)', 'Gomukhasana (cow face)'],
    pranayama: 'Anulom Vilom (alternate-nostril breathing)',
    gemstone: `Diamond or white sapphire (${GEM_NOTE})`,
  },
  vishuddha: {
    name: 'Vishuddha', plainName: 'Throat', rulers: ['Me'], signs: [3, 6],
    element: 'Ether', bija: 'HAM', colour: 'Blue',
    body: 'Throat, neck, thyroid, mouth',
    theme: 'Speech, expression, intellect and learning',
    blocked: 'Words stick: holding back the truth, being misheard, throat trouble.',
    weak: 'Expression is uneven. Clear speech and writing need practice.',
    balanced: 'You say what you mean and listen well.',
    strong: 'Gifted speech and a quick mind. Teaching and writing come naturally.',
    overactive: 'Too many words: over-talking, overthinking, nervous restlessness.',
    mantra: 'Om Braam Breem Braum Sah Budhaya Namah', weekdays: [3],
    asanas: ['Sarvangasana (shoulder stand)', 'Matsyasana (fish)', 'Simhasana (lion)'],
    pranayama: 'Ujjayi (ocean breath)',
    gemstone: `Emerald (${GEM_NOTE})`,
  },
  ajna: {
    name: 'Ajna', plainName: 'Third eye', rulers: ['Su', 'Mo'], signs: [5, 4],
    element: 'Mind', bija: 'OM', colour: 'Indigo',
    body: 'Brow, eyes, brain, pituitary',
    theme: 'Insight, intuition, clarity and sense of self',
    blocked: 'Clarity is clouded: confusion, self-doubt, trouble trusting inner sight.',
    weak: 'Intuition flickers. Quiet time and steady sleep help it settle.',
    balanced: 'Clear mind and a stable sense of who you are.',
    strong: 'Sharp insight and strong intuition. Others look to you for direction.',
    overactive: 'Mind runs ahead of the body: ego, sleeplessness, living in your head.',
    mantra: 'Om Hraam Hreem Hraum Sah Suryaya Namah · Om Shraam Shreem Shraum Sah Chandramase Namah',
    weekdays: [0, 1],
    asanas: ["Balasana (child's pose)", 'Adho Mukha Svanasana (downward dog)', 'Trataka (candle gazing)'],
    pranayama: 'Bhramari (humming bee breath)',
    gemstone: `Ruby or pearl (${GEM_NOTE})`,
  },
  sahasrara: {
    name: 'Sahasrara', plainName: 'Crown', rulers: ['Ke'], signs: [],
    element: 'Beyond the elements', bija: 'Silence', colour: 'Violet',
    body: 'Crown of the head, nervous system',
    theme: 'Release, surrender and spiritual connection',
    blocked: 'Life feels purely material. Meaning and faith are hard to reach.',
    weak: 'Spiritual interest comes and goes. A steady practice helps it grow.',
    balanced: 'Grounded faith. You feel part of something larger.',
    strong: 'Natural detachment and deep spiritual pull.',
    overactive: 'Escaping the world: spacing out, neglecting the body and duties.',
    mantra: 'Om Kem Ketave Namah', weekdays: [],
    asanas: ['Sukhasana or Padmasana (seated meditation)', 'Shavasana (rest)', 'Shirshasana preparation (only with a teacher)'],
    pranayama: 'Silent meditation after Nadi Shodhana',
    gemstone: `Cat's eye (high risk; ${GEM_NOTE})`,
  },
}

// Endocrine gland and what to watch, by the usual chakra–body links; the
// dosha follows the chakra's element (earth/water Kapha, fire Pitta,
// air/ether Vata; Ajna's light Pitta, Sahasrara's prana Vata).
export const HEALTH_EN: Record<ChakraId, { dosha: ChakraDosha; gland: string; watch: string }> = {
  muladhara: { dosha: 'kapha', gland: 'Adrenals', watch: 'Lower back, joints and bones, sluggish elimination, and fatigue when routine slips.' },
  svadhisthana: { dosha: 'kapha', gland: 'Gonads', watch: 'Kidneys and bladder, reproductive and menstrual balance, and water retention.' },
  manipura: { dosha: 'pitta', gland: 'Pancreas', watch: 'Digestion, acidity, liver and blood sugar, and anger held in the gut.' },
  anahata: { dosha: 'vata', gland: 'Thymus', watch: 'Heart rhythm and blood pressure, lungs, and chest tightness under grief.' },
  vishuddha: { dosha: 'vata', gland: 'Thyroid', watch: 'Throat and voice, neck stiffness, thyroid and nerves.' },
  ajna: { dosha: 'pitta', gland: 'Pituitary', watch: 'Eyes, headaches and sinuses, and sleep lost to overthinking.' },
  sahasrara: { dosha: 'vata', gland: 'Pineal', watch: 'Sleep–wake rhythm, nervous exhaustion, and feeling ungrounded.' },
}

const DOSHA_EN: Record<ChakraDosha, string> = {
  vata: 'Vata (air and ether)', pitta: 'Pitta (fire and water)', kapha: 'Kapha (earth and water)',
}

const NAVAMSHA_EN: Record<ChakraNavamshaVerdict, { title: string; text: string }> = {
  firm: { title: 'Firm', text: 'Strong in both D1 and D9: the outer strength of this chakra has inner backing and holds up over time.' },
  hollow: { title: 'Outwardly strong', text: 'Strong in D1 but weak in D9: it looks capable from outside yet tires under pressure. Inner practice keeps it from running empty.' },
  hidden: { title: 'Hidden strength', text: 'Weak in D1 but strong in D9: an inner strength that shows more with age and effort, often after the early thirties.' },
  fragile: { title: 'Needs support', text: 'Weak in both D1 and D9: this chakra needs steady, patient support rather than quick fixes.' },
  steady: { title: 'Steady', text: 'D1 and D9 broadly agree: no hidden gap between the outer show of this chakra and its inner strength.' },
}

export const MAPPING_SOURCE =
  'Planet–chakra mapping after Svoboda & deFouw, Light on Life (tantric sign ladder). A modern synthesis, not a BPHS rule.'

const STATE_LABEL: Record<ChakraState, string> = {
  blocked: 'Blocked', weak: 'Weak', balanced: 'Balanced', strong: 'Strong', overactive: 'Overactive',
}

const DIGNITY_EN: Record<Dignity, string> = {
  exalted: 'exalted',
  moolatrikona: 'in moolatrikona',
  own: 'in its own sign',
  great_friend: "in a great friend's sign",
  friend: "in a friend's sign",
  neutral: 'in a neutral sign',
  enemy: "in an enemy's sign",
  great_enemy: "in a great enemy's sign",
  debilitated: 'debilitated',
}

const SHADBALA_BAND_EN = { strong: 'strong', ok: 'adequate', weak: 'weak' } as const
const SAV_BAND_EN = { high: 'well supported', low: 'thinly supported' } as const

const REASON_EN: Record<ChakraReasonCode, string> = {
  'ruler-shadbala': '{planet} has {rupas} rupas of Shadbala against the BPHS minimum of {min} ({band}).',
  'ruler-dignity': '{planet} is {dignity} ({sign}).',
  'ruler-house-good': '{planet} sits in house {house}, a kendra or trikona.',
  'ruler-house-moksha': '{planet} sits in house {house}, a moksha house that favours release.',
  'ruler-house-dusthana': '{planet} sits in house {house}, a dusthana.',
  'ruler-combust': '{planet} is combust, too close to the Sun.',
  'ruler-gandanta': '{planet} sits on a gandanta knot.',
  'ruler-navamsha': '{planet} is {dignity} in the navamsha (D9, {sign}).',
  'ruler-vargottama': '{planet} is vargottama: the same sign in D1 and D9.',
  'ruler-malefic-conj': '{planet} is conjunct {other}.',
  'ruler-malefic-aspect': '{planet} receives the aspect of {other}.',
  'ruler-jupiter': '{planet} is supported by Jupiter.',
  'sign-sav': 'The signs of this chakra average {n} SAV bindus ({band}).',
  'sign-occupant': '{other} occupies {sign}, a sign of this chakra.',
  'transit-in-sign': 'Transiting {other} is in {sign} ({n} SAV bindus).',
  'transit-aspect': 'Transiting {other} aspects {sign}.',
  'transit-ruler-dignity': 'Transiting {planet} is {dignity} ({sign}).',
  'transit-ruler-retro': 'Transiting {planet} is retrograde.',
  'dasha-maha': '{planet} Mahadasha is running, which puts this chakra in focus.',
  'dasha-antar': '{planet} Antardasha is running.',
}

const PATTERN_EN: Record<ChakraPatternId, { title: string; text: string }> = {
  'heart-block': {
    title: 'Block at the heart',
    text: 'Anahata lags both halves of the column, so energy struggles to pass between body and mind. Relationships, devotion and forgiveness are the bridge.',
  },
  'will-block': {
    title: 'Block at the solar plexus',
    text: 'Manipura is the weakest link, so drive and digestion stall. Build fire with discipline, exercise and Kapalabhati.',
  },
  'lower-dominant': {
    title: 'Lower chakras dominant',
    text: 'Security, desire and drive outweigh expression and insight. The ground is strong; build the upper centres through speech, study and meditation.',
  },
  'upper-dominant': {
    title: 'Upper chakras dominant',
    text: 'Insight and expression outweigh grounding. Strengthen the lower centres with routine, body work and practical goals.',
  },
  balanced: {
    title: 'Even spread',
    text: 'Neither half of the column dominates. Work first on the weakest chakra in the list.',
  },
}

const MOON_EN = {
  lead: 'The Moon is in {sign} today, which stirs {chakra}.',
  blocked: 'This centre is blocked in your birth chart, so go gently today and use its bija mantra.',
  weak: 'This centre is weak in your birth chart; a short practice today helps.',
  balanced: 'This centre is balanced in your birth chart; a good day to use it.',
  strong: 'This centre is strong in your birth chart; lean on it today.',
  overactive: 'This centre runs hot in your birth chart; calm it today rather than push it.',
} as const

const TIMING_EN = {
  weekly: 'First hora after sunrise on {days} (ruled by {planets})',
  daily: 'Daily in Brahma muhurta, about 96 minutes before sunrise',
} as const

const VAAR_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// ── Scoring tables ───────────────────────────────────────────

const DIGNITY_POINTS: Record<Dignity, number> = {
  exalted: 12, moolatrikona: 10, own: 8, great_friend: 5, friend: 3,
  neutral: 0, enemy: -4, great_enemy: -6, debilitated: -12,
}

const D9_POINTS: Partial<Record<Dignity, number>> = {
  exalted: 4, moolatrikona: 3, own: 3, great_enemy: -2, debilitated: -4,
}

const KENDRA_TRIKONA = new Set([1, 4, 5, 7, 9, 10])
const DUSTHANA = new Set([6, 8, 12])
const MOKSHA = new Set([4, 8, 12])
const MALEFICS: readonly GrahaId[] = ['Sa', 'Ma', 'Ra', 'Ke']
const CLASSIC_NINE = new Set<GrahaId>(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'])

const OCCUPANT_POINTS: Partial<Record<GrahaId, number>> = {
  Ju: 3, Ve: 3, Me: 2, Mo: 2, Su: -1, Ma: -3, Sa: -3, Ra: -4, Ke: -3,
}

const TRANSIT_SIGN_POINTS: Partial<Record<GrahaId, number>> = {
  Ju: 6, Ve: 3, Me: 2, Mo: 1, Su: -2, Ma: -3, Ke: -4, Ra: -5, Sa: -6,
}

const TRANSIT_ASPECT_POINTS: Partial<Record<GrahaId, number>> = { Ju: 3, Sa: -3, Ma: -2 }

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n))
const round1 = (n: number) => Math.round(n * 10) / 10

function stateFor(score: number, overactiveSign: boolean): ChakraState {
  if (score < 30) return 'blocked'
  if (score < 45) return 'weak'
  if (score >= 65 && overactiveSign) return 'overactive'
  if (score < 65) return 'balanced'
  return 'strong'
}

// ── Text helpers ─────────────────────────────────────────────

function planetName(id: GrahaId, lang: EngineLang): string {
  return lang === 'hi' ? GRAHA_HI[id] ?? GRAHA_NAMES[id] : GRAHA_NAMES[id]
}

function signName(r: Rashi, lang: EngineLang): string {
  return lang === 'hi' ? RASHI_HI[r] ?? RASHI_NAMES[r] : RASHI_NAMES[r]
}

function chakraText(id: ChakraId, lang: EngineLang): ChakraStaticText {
  const en = CHAKRA_STATIC[id]
  const base: ChakraStaticText = {
    name: en.name, plainName: en.plainName, element: en.element, bija: en.bija, colour: en.colour,
    body: en.body, theme: en.theme, blocked: en.blocked, weak: en.weak, balanced: en.balanced,
    strong: en.strong, overactive: en.overactive, mantra: en.mantra, asanas: [...en.asanas],
    pranayama: en.pranayama, gemstone: en.gemstone,
  }
  return lang === 'hi' ? { ...base, ...CHAKRA_STATIC_HI[id] } : base
}

function reasonText(code: ChakraReasonCode, values: Record<string, string | number>, lang: EngineLang): string {
  return fill(lang === 'hi' ? REASON_HI[code] : REASON_EN[code], values)
}

// ── Context ──────────────────────────────────────────────────

interface Ctx {
  chart: ChartOutput
  lang: EngineLang
  asc: Rashi
  byId: Map<GrahaId, GrahaData>
  sav: number[] | null
}

function makeCtx(chart: ChartOutput, lang: EngineLang): Ctx {
  const byId = new Map<GrahaId, GrahaData>()
  for (const g of chart.grahas) if (CLASSIC_NINE.has(g.id)) byId.set(g.id, g)
  const sav = chart.ashtakavarga?.sav?.length === 12 ? chart.ashtakavarga.sav : null
  return { chart, lang, asc: chart.lagnas.ascRashi, byId, sav }
}

function d9Of(ctx: Ctx, id: GrahaId): { rashi: Rashi; dignity: Dignity } | undefined {
  const g = ctx.chart.vargas?.D9?.find(x => x.id === id)
  return g?.dignity ? { rashi: g.rashi, dignity: g.dignity } : undefined
}

function rulersOf(id: ChakraId, ctx: Ctx): GrahaId[] {
  if (id !== 'sahasrara') return CHAKRA_STATIC[id].rulers
  const lagnaLord = houseSignLord(ctx.asc, 1)
  return lagnaLord === 'Ke' ? ['Ke'] : ['Ke', lagnaLord]
}

function signsOf(id: ChakraId, ctx: Ctx): Rashi[] {
  if (id !== 'sahasrara') return CHAKRA_STATIC[id].signs
  return [wholeSignHouseSign(ctx.asc, 12)]
}

// ── Natal scoring ────────────────────────────────────────────

interface NatalResult {
  score: number
  reasons: ChakraReason[]
  overactiveSign: boolean
}

function rulerReasons(id: ChakraId, ruler: GrahaId, ctx: Ctx): { reasons: ChakraReason[]; rahuConj: boolean } {
  const g = ctx.byId.get(ruler)
  const out: ChakraReason[] = []
  if (!g) return { reasons: out, rahuConj: false }
  const { lang } = ctx
  const planet = planetName(ruler, lang)
  const add = (code: ChakraReasonCode, delta: number, values: Record<string, string | number> = {}, graha: GrahaId = ruler) => {
    if (delta === 0) return
    out.push({ code, source: 'natal', delta, graha, text: reasonText(code, { planet, ...values }, lang) })
  }

  // Shadbala (rupas vs BPHS minimum); nodes have none.
  const sb = ctx.chart.shadbala?.planets?.[ruler]
  if (sb && sb.required > 0) {
    const ratio = sb.total / sb.required
    const band = ratio >= 1.25 ? 'strong' : ratio >= 1 ? 'ok' : 'weak'
    const delta = ratio >= 1.25 ? 12 : ratio >= 1 ? 6 : ratio < 0.8 ? -10 : -3
    const bandText = lang === 'hi' ? SHADBALA_BAND_HI[band] : SHADBALA_BAND_EN[band]
    add('ruler-shadbala', delta, { rupas: sb.total.toFixed(2), min: sb.required.toFixed(2), band: bandText })
  }

  // Dignity
  const dig = g.dignity
  add('ruler-dignity', DIGNITY_POINTS[dig] ?? 0, {
    dignity: lang === 'hi' ? DIGNITY_HI[dig] : DIGNITY_EN[dig],
    sign: signName(g.rashi, lang),
  })

  // House from lagna (whole sign)
  const house = wholeSignCount(ctx.asc, g.rashi)
  if (ruler === 'Ke' && id === 'sahasrara' && MOKSHA.has(house)) add('ruler-house-moksha', 6, { house })
  else if (KENDRA_TRIKONA.has(house)) add('ruler-house-good', 5, { house })
  else if (DUSTHANA.has(house)) add('ruler-house-dusthana', -6, { house })

  if (g.isCombust && ruler !== 'Su') add('ruler-combust', -6)
  if (g.gandanta?.severity === 'exact') add('ruler-gandanta', -5)

  // Navamsha (D9): inner strength behind the D1 placement. Nodes skipped.
  const d9 = ruler === 'Ra' || ruler === 'Ke' ? undefined : d9Of(ctx, ruler)
  if (d9) {
    if (d9.rashi === g.rashi) add('ruler-vargottama', 4)
    else {
      add('ruler-navamsha', D9_POINTS[d9.dignity] ?? 0, {
        dignity: lang === 'hi' ? DIGNITY_HI[d9.dignity] : DIGNITY_EN[d9.dignity],
        sign: signName(d9.rashi, lang),
      })
    }
  }

  // Conjunctions and aspects
  let rahuConj = false
  for (const m of MALEFICS) {
    if (m === ruler) continue
    const o = ctx.byId.get(m)
    if (!o) continue
    // Ketu with the lagna lord is not a drain on the crown chakra.
    if (id === 'sahasrara' && m === 'Ke') continue
    if (o.rashi === g.rashi) {
      if (m === 'Ra') rahuConj = true
      add('ruler-malefic-conj', m === 'Ra' || m === 'Sa' ? -5 : -4, { other: planetName(m, lang) }, ruler)
    } else if (hasParasharaAspect(o.rashi, m, g.rashi)) {
      add('ruler-malefic-aspect', -2, { other: planetName(m, lang) }, ruler)
    }
  }
  if (ruler !== 'Ju') {
    const ju = ctx.byId.get('Ju')
    if (ju && (ju.rashi === g.rashi || hasParasharaAspect(ju.rashi, 'Ju', g.rashi))) add('ruler-jupiter', 4)
  }
  return { reasons: out, rahuConj }
}

function natalFor(id: ChakraId, ctx: Ctx): NatalResult {
  const { lang } = ctx
  const rulers = rulersOf(id, ctx)
  const signs = signsOf(id, ctx)
  const reasons: ChakraReason[] = []
  let overactiveSign = false

  // Ruler factors, averaged across rulers (Ajna, Sahasrara have two).
  for (const r of rulers) {
    const { reasons: rr, rahuConj } = rulerReasons(id, r, ctx)
    if (rahuConj) overactiveSign = true
    for (const x of rr) reasons.push({ ...x, delta: round1(x.delta / rulers.length) })
  }

  // SAV of the chakra's signs
  if (ctx.sav) {
    const avg = signs.reduce((s, r) => s + (ctx.sav![r - 1] ?? 0), 0) / signs.length
    const delta = avg >= 30 ? 8 : avg >= 28 ? 4 : avg <= 22 ? -8 : avg < 25 ? -4 : 0
    if (delta !== 0) {
      const band = delta > 0 ? 'high' : 'low'
      reasons.push({
        code: 'sign-sav', source: 'natal', delta,
        text: reasonText('sign-sav', { n: round1(avg), band: lang === 'hi' ? SAV_BAND_HI[band] : SAV_BAND_EN[band] }, lang),
      })
    }
  }

  // Occupants of the chakra's signs (rulers already scored through dignity)
  let occTotal = 0
  const occReasons: ChakraReason[] = []
  for (const g of ctx.byId.values()) {
    if (rulers.includes(g.id) || !signs.includes(g.rashi)) continue
    let pts = OCCUPANT_POINTS[g.id] ?? 0
    if (g.id === 'Mo' && g.isWaxingMoon === false) pts = 0
    if (id === 'sahasrara' && g.id === 'Ke') pts = 3
    if (pts === 0) continue
    if ((g.id === 'Ma' || g.id === 'Ra') && id !== 'sahasrara') overactiveSign = true
    occTotal += pts
    occReasons.push({
      code: 'sign-occupant', source: 'natal', delta: pts, graha: g.id,
      text: reasonText('sign-occupant', { other: planetName(g.id, lang), sign: signName(g.rashi, lang) }, lang),
    })
  }
  // Cap occupant swing at ±10 by scaling.
  if (Math.abs(occTotal) > 10) {
    const k = 10 / Math.abs(occTotal)
    for (const r of occReasons) r.delta = round1(r.delta * k)
  }
  reasons.push(...occReasons)

  const score = Math.round(clamp(50 + reasons.reduce((s, r) => s + r.delta, 0)))
  return { score, reasons, overactiveSign }
}

// ── Transit + dasha scoring ──────────────────────────────────

function transitDignityPoints(id: GrahaId, rashi: Rashi): { pts: number; dignity: Dignity | null } {
  if (EXALTATION_SIGN[id] === rashi) return { pts: 4, dignity: 'exalted' }
  if (DEBILITATION_SIGN[id] === rashi) return { pts: -4, dignity: 'debilitated' }
  if (OWN_SIGNS[id]?.includes(rashi)) return { pts: 2, dignity: 'own' }
  return { pts: 0, dignity: null }
}

function transitFor(id: ChakraId, ctx: Ctx, transit: readonly ChakraTransitGraha[]): ChakraReason[] {
  const { lang } = ctx
  const rulers = rulersOf(id, ctx)
  const signs = signsOf(id, ctx)
  const out: ChakraReason[] = []

  for (const t of transit) {
    if (!CLASSIC_NINE.has(t.id)) continue
    // In a chakra sign
    if (signs.includes(t.rashi)) {
      let pts = TRANSIT_SIGN_POINTS[t.id] ?? 0
      if (id === 'sahasrara' && t.id === 'Ke') pts = 3
      const sav = ctx.sav?.[t.rashi - 1]
      if (sav != null) {
        if (pts > 0 && sav >= 28) pts *= 1.25
        else if (pts < 0 && sav >= 28) pts *= 0.5
        else if (pts < 0 && sav < 25) pts *= 1.5
      }
      pts = round1(pts)
      if (pts !== 0) {
        out.push({
          code: 'transit-in-sign', source: 'transit', delta: pts, graha: t.id,
          text: reasonText('transit-in-sign', {
            other: planetName(t.id, lang), sign: signName(t.rashi, lang), n: sav ?? '—',
          }, lang),
        })
      }
    } else {
      // Aspect onto a chakra sign (counted once per graha)
      const aspPts = TRANSIT_ASPECT_POINTS[t.id]
      const target = aspPts ? signs.find(s => hasParasharaAspect(t.rashi, t.id, s)) : undefined
      if (aspPts && target) {
        out.push({
          code: 'transit-aspect', source: 'transit', delta: aspPts, graha: t.id,
          text: reasonText('transit-aspect', { other: planetName(t.id, lang), sign: signName(target, lang) }, lang),
        })
      }
    }

    // The ruler's own transit condition
    if (rulers.includes(t.id)) {
      const share = 1 / rulers.length
      const { pts, dignity } = transitDignityPoints(t.id, t.rashi)
      if (pts !== 0 && dignity) {
        out.push({
          code: 'transit-ruler-dignity', source: 'transit', delta: round1(pts * share), graha: t.id,
          text: reasonText('transit-ruler-dignity', {
            planet: planetName(t.id, lang),
            dignity: lang === 'hi' ? DIGNITY_HI[dignity] : DIGNITY_EN[dignity],
            sign: signName(t.rashi, lang),
          }, lang),
        })
      }
      if (t.isRetro && t.id !== 'Ra' && t.id !== 'Ke') {
        out.push({
          code: 'transit-ruler-retro', source: 'transit', delta: round1(-2 * share), graha: t.id,
          text: reasonText('transit-ruler-retro', { planet: planetName(t.id, lang) }, lang),
        })
      }
    }
  }

  // Cap the transit swing at ±25 by scaling.
  const total = out.reduce((s, r) => s + r.delta, 0)
  if (Math.abs(total) > 25) {
    const k = 25 / Math.abs(total)
    for (const r of out) r.delta = round1(r.delta * k)
  }
  return out
}

interface DashaSpan { start: Date | string; end: Date | string; lord: string; children?: DashaSpan[] }

function nodeAt(nodes: readonly DashaSpan[] | undefined, at: number): DashaSpan | undefined {
  return nodes?.find(n => new Date(n.start).getTime() <= at && at < new Date(n.end).getTime())
}

/** Running Vimshottari Maha and Antar lords at `at`. */
export function runningDashaLords(chart: ChartOutput, at: Date): { maha: GrahaId | null; antar: GrahaId | null } {
  const t = at.getTime()
  const md = nodeAt(chart.dashas?.vimshottari, t)
  const ad = md ? nodeAt(md.children, t) : undefined
  const asId = (lord: string | undefined): GrahaId | null =>
    lord && CLASSIC_NINE.has(lord as GrahaId) ? (lord as GrahaId) : null
  return { maha: asId(md?.lord), antar: asId(ad?.lord) }
}

/**
 * Does a dasha lord activate this chakra? Rulers do directly. Rahu and Ketu
 * act through the sign they occupy natally (Ketu also rules Sahasrara).
 */
function dashaHit(id: ChakraId, ctx: Ctx, lord: GrahaId): { hit: boolean; viaSign: Rashi | null } {
  if (rulersOf(id, ctx).includes(lord)) return { hit: true, viaSign: null }
  if ((lord === 'Ra' || lord === 'Ke') && id !== 'sahasrara') {
    const natal = ctx.byId.get(lord)
    if (natal && signsOf(id, ctx).includes(natal.rashi)) return { hit: true, viaSign: natal.rashi }
  }
  return { hit: false, viaSign: null }
}

function dashaFor(id: ChakraId, ctx: Ctx, lords: { maha: GrahaId | null; antar: GrahaId | null }): ChakraReason[] {
  const out: ChakraReason[] = []
  const push = (code: 'dasha-maha' | 'dasha-antar', lord: GrahaId | null, delta: number) => {
    if (!lord) return
    const { hit, viaSign } = dashaHit(id, ctx, lord)
    if (!hit) return
    const name = planetName(lord, ctx.lang)
    const planet = viaSign ? `${name} (${signName(viaSign, ctx.lang)})` : name
    out.push({ code, source: 'dasha', delta, graha: lord, text: reasonText(code, { planet }, ctx.lang) })
  }
  push('dasha-maha', lords.maha, 8)
  push('dasha-antar', lords.antar, 4)
  return out
}

// ── Pattern, Moon, remedies ──────────────────────────────────

function patternFor(chakras: readonly ChakraReading[], lang: EngineLang): ChakraPattern {
  const by = (id: ChakraId) => chakras.find(c => c.id === id)!.total
  const avg = (ids: ChakraId[]) => Math.round(ids.reduce((s, i) => s + by(i), 0) / ids.length)
  const lowerAvg = avg(['muladhara', 'svadhisthana', 'manipura'])
  const upperAvg = avg(['vishuddha', 'ajna', 'sahasrara'])
  const heart = by('anahata')
  const sorted = [...chakras].sort((a, b) => a.total - b.total || a.order - b.order)
  const weakest = sorted[0].id
  const strongest = sorted[sorted.length - 1].id

  let id: ChakraPatternId = 'balanced'
  if (heart <= Math.min(lowerAvg, upperAvg) - 10) id = 'heart-block'
  else if (weakest === 'manipura' && by('manipura') < 45) id = 'will-block'
  else if (lowerAvg - upperAvg >= 12) id = 'lower-dominant'
  else if (upperAvg - lowerAvg >= 12) id = 'upper-dominant'

  const txt = lang === 'hi' ? PATTERN_HI[id] : PATTERN_EN[id]
  return { id, title: txt.title, text: txt.text, lowerAvg, upperAvg, heart, weakest, strongest }
}

/** Chakra stirred by the transit Moon's sign (Sahasrara is never picked: it has no sign of its own). */
export function chakraForSign(rashi: Rashi): ChakraId {
  for (const id of CHAKRA_ORDER) {
    if (id !== 'sahasrara' && CHAKRA_STATIC[id].signs.includes(rashi)) return id
  }
  return 'ajna'
}

function moonFor(
  transit: readonly ChakraTransitGraha[] | undefined,
  chakras: readonly ChakraReading[],
  lang: EngineLang,
): ChakraMoonToday | null {
  const moon = transit?.find(t => t.id === 'Mo')
  if (!moon) return null
  const chakraId = chakraForSign(moon.rashi)
  const c = chakras.find(x => x.id === chakraId)!
  const t = lang === 'hi' ? MOON_HI : MOON_EN
  const lead = fill(t.lead, { sign: signName(moon.rashi, lang), chakra: chakraText(chakraId, lang).name })
  return { chakraId, rashi: moon.rashi, state: c.natalState, text: `${lead} ${t[c.natalState]}` }
}

function timingFor(id: ChakraId, lang: EngineLang): string {
  const days = CHAKRA_STATIC[id].weekdays
  const t = lang === 'hi' ? TIMING_HI : TIMING_EN
  if (days.length === 0) return t.daily
  const dayNames = days.map(d => (lang === 'hi' ? VAAR_HI[d] : VAAR_EN[d]))
  const planets = CHAKRA_STATIC[id].rulers.map(r => planetName(r, lang))
  const join = lang === 'hi' ? ' / ' : ' or '
  return fill(t.weekly, { days: dayNames.join(join), planets: planets.join(lang === 'hi' ? ' / ' : ' and ') })
}

function remediesFor(chakras: readonly ChakraReading[], lang: EngineLang): ChakraRemedy[] {
  return [...chakras]
    .sort((a, b) => a.total - b.total || a.order - b.order)
    .map(c => {
      const t = chakraText(c.id, lang)
      const priority: ChakraRemedyPriority =
        c.state === 'blocked' || c.state === 'weak' ? 'high'
          : c.state === 'overactive' || c.total < 55 ? 'medium'
            : 'maintain'
      return {
        chakraId: c.id,
        priority,
        bija: t.bija,
        mantra: t.mantra,
        weekdays: [...CHAKRA_STATIC[c.id].weekdays],
        timing: timingFor(c.id, lang),
        colour: t.colour,
        asanas: t.asanas,
        pranayama: t.pranayama,
        gemstone: t.gemstone,
      }
    })
}

// ── D9 check, body links, dasha map ─────────────────────────

function navamshaFor(id: ChakraId, ctx: Ctx): ChakraNavamsha | null {
  const rows: ChakraNavamshaRuler[] = []
  for (const r of rulersOf(id, ctx)) {
    if (r === 'Ra' || r === 'Ke') continue
    const g = ctx.byId.get(r)
    const d9 = d9Of(ctx, r)
    if (!g || !d9) continue
    rows.push({ graha: r, d1: g.dignity, d9: d9.dignity, d9Rashi: d9.rashi, vargottama: d9.rashi === g.rashi })
  }
  if (rows.length === 0) return null
  const avg = (f: (x: ChakraNavamshaRuler) => number) => rows.reduce((s, x) => s + f(x), 0) / rows.length
  const outer = avg(x => DIGNITY_POINTS[x.d1] ?? 0)
  const inner = avg(x => (x.vargottama ? 10 : DIGNITY_POINTS[x.d9] ?? 0))
  const strong = (n: number) => n >= 5
  const weak = (n: number) => n <= -4
  const verdict: ChakraNavamshaVerdict =
    strong(outer) && strong(inner) ? 'firm'
      : strong(outer) && weak(inner) ? 'hollow'
        : weak(outer) && strong(inner) ? 'hidden'
          : weak(outer) && weak(inner) ? 'fragile'
            : 'steady'
  const t = (ctx.lang === 'hi' ? NAVAMSHA_HI : NAVAMSHA_EN)[verdict]
  return { rulers: rows, verdict, title: t.title, text: t.text }
}

function healthFor(id: ChakraId, lang: EngineLang): ChakraHealth {
  const en = HEALTH_EN[id]
  const hi = lang === 'hi' ? HEALTH_HI[id] : null
  return {
    dosha: en.dosha,
    doshaLabel: lang === 'hi' ? DOSHA_HI[en.dosha] : DOSHA_EN[en.dosha],
    gland: hi?.gland ?? en.gland,
    watch: hi?.watch ?? en.watch,
  }
}

function periodFor(n: DashaSpan, ctx: Ctx, at: number): ChakraDashaPeriod | null {
  const lord = CLASSIC_NINE.has(n.lord as GrahaId) ? (n.lord as GrahaId) : null
  if (!lord) return null
  const start = new Date(n.start)
  const end = new Date(n.end)
  return {
    lord,
    lordName: planetName(lord, ctx.lang),
    start: start.toISOString(),
    end: end.toISOString(),
    chakras: CHAKRA_ORDER.filter(id => dashaHit(id, ctx, lord).hit),
    current: start.getTime() <= at && at < end.getTime(),
  }
}

function dashaMapFor(ctx: Ctx, at: Date): ChakraDashaMaha[] {
  const t = at.getTime()
  const out: ChakraDashaMaha[] = []
  for (const md of (ctx.chart.dashas?.vimshottari ?? []) as DashaSpan[]) {
    const p = periodFor(md, ctx, t)
    if (!p) continue
    const antars = (md.children ?? []).map(ad => periodFor(ad, ctx, t)).filter((x): x is ChakraDashaPeriod => !!x)
    out.push({ ...p, antars })
  }
  return out
}

/** Lifetime map: which chakra each Mahadasha and Antardasha activates. */
export function chakraDashaMap(chart: ChartOutput, at: Date = new Date(), lang: EngineLang = 'en'): ChakraDashaMaha[] {
  return dashaMapFor(makeCtx(chart, lang), at)
}

// ── Public API ───────────────────────────────────────────────

/** Static description of each chakra (rulers resolved for this chart). */
export function chakraInfo(chart: ChartOutput, lang: EngineLang = 'en'): ChakraInfo[] {
  const ctx = makeCtx(chart, lang)
  return CHAKRA_ORDER.map((id, i) => {
    const t = chakraText(id, lang)
    return {
      id, order: i + 1, name: t.name, plainName: t.plainName,
      rulers: rulersOf(id, ctx), signs: signsOf(id, ctx),
      element: t.element, bija: t.bija, colour: t.colour, body: t.body, theme: t.theme,
    }
  })
}

/**
 * Full seven-chakra reading. Without `transit` the transit part is zero
 * and `moonToday` is null; the dasha part is always read for `at`.
 */
export function analyzeSevenChakras(chart: ChartOutput, opts: SevenChakraOptions = {}): SevenChakraReading {
  const lang = opts.lang ?? 'en'
  const at = opts.at ?? new Date()
  const ctx = makeCtx(chart, lang)
  const info = chakraInfo(chart, lang)
  const lords = opts.dasha === false ? { maha: null, antar: null } : runningDashaLords(chart, at)

  const chakras: ChakraReading[] = info.map(ci => {
    const natal = natalFor(ci.id, ctx)
    const tr = opts.transit ? transitFor(ci.id, ctx, opts.transit) : []
    const da = dashaFor(ci.id, ctx, lords)
    const transitDelta = round1(tr.reduce((s, r) => s + r.delta, 0))
    const dashaDelta = da.reduce((s, r) => s + r.delta, 0)
    const total = Math.round(clamp(natal.score + transitDelta + dashaDelta))
    const natalState = stateFor(natal.score, natal.overactiveSign)
    // Dasha or transit of Rahu/Mars through the chakra also runs it hot.
    const hotNow = natal.overactiveSign || tr.some(r => r.code === 'transit-in-sign' && (r.graha === 'Ra' || r.graha === 'Ma'))
    const state = stateFor(total, hotNow)
    const t = chakraText(ci.id, lang)
    return {
      ...ci,
      natal: natal.score,
      transitDelta,
      dashaDelta,
      total,
      natalState,
      natalStateLabel: lang === 'hi' ? STATE_LABEL_HI[natalState] : STATE_LABEL[natalState],
      state,
      stateLabel: lang === 'hi' ? STATE_LABEL_HI[state] : STATE_LABEL[state],
      summary: t[state],
      reasons: [...natal.reasons, ...tr, ...da],
      navamsha: navamshaFor(ci.id, ctx),
      health: healthFor(ci.id, lang),
    }
  })

  return {
    mappingSource: lang === 'hi' ? MAPPING_SOURCE_HI : MAPPING_SOURCE,
    at: at.toISOString(),
    hasTransit: !!opts.transit,
    chakras,
    pattern: patternFor(chakras, lang),
    moonToday: moonFor(opts.transit, chakras, lang),
    remedies: remediesFor(chakras, lang),
    dashaMap: dashaMapFor(ctx, at),
  }
}
