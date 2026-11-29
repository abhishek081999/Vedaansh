// ─────────────────────────────────────────────────────────────
//  src/lib/engine/nadi/bnn.ts
//  Bhrigu Nandi Nadi. The chart is read without the lagna.
//  Signs fall into four directions; planets in one direction,
//  and in the facing direction, combine. Strength comes from
//  sign, neighbours, combustion and planetary war. Each karaka
//  is read as its own lagna. Jupiter, Saturn, Rahu and Ketu
//  progress through the signs by degree to time events.
//  Pure: no React, DB or ephemeris imports.
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { nFill, nG, nJoin, nLang, nOrd, nR, nSay, type EngineLang } from '@/lib/engine/nadi/text'

export type BnnGraha = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export type BnnDirection = 'east' | 'south' | 'west' | 'north'
export type BnnTone = 'good' | 'hard' | 'mixed'
export type BnnStrength = 'strong' | 'weak' | 'mixed'
export type BnnRelation = 'friend' | 'enemy' | 'neutral'
export type BnnProgressor = 'Ju' | 'Sa' | 'Ra' | 'Ke' | 'Ma' | 'Me' | 'Ve'

/** Optional rules still under testing. All off by default. */
export interface BnnRuleOptions {
  /** A retrograde planet within 4° of a sign edge keeps its own sign. */
  cusp?: boolean
  /** Two retrograde planets among Jupiter, Saturn and Mars in the same or neighbouring signs both act as direct. */
  adjacentRetro?: boolean
  /** Mars, Mercury and Venus progress once Saturn completes its first step, about 29.46 years a sign. */
  fastPlanets?: boolean
}

export interface BnnPlacementInput {
  id: GrahaId | BnnGraha
  rashi: Rashi
  /** Degree inside the sign, 0–30. */
  degree: number
  isRetro?: boolean
  isCombust?: boolean
}

export interface BnnInput {
  grahas: readonly BnnPlacementInput[]
  /** Birth date, YYYY-MM-DD. */
  birthDate: string
  gender?: string
  now?: Date
  lang?: EngineLang
  rules?: BnnRuleOptions
}

export interface BnnDirectionGroup {
  id: BnnDirection
  facing: BnnDirection
  signs: Rashi[]
  /** Planets in this direction, lowest degree first. */
  planets: BnnGraha[]
}

export interface BnnLine {
  id: 'east-west' | 'north-south'
  /** Every planet on the line, lowest degree first. */
  sequence: BnnGraha[]
  text: string
}

export interface BnnPlanetReading {
  id: BnnGraha
  rashi: Rashi
  degree: number
  retro: boolean
  direction: BnnDirection
  strength: BnnStrength
  score: number
  /** Planets in signs 1, 5, 9 and 7 from this one. */
  combination: BnnGraha[]
  /** Extra partners seen from the previous sign when retrograde. */
  retroCombination: BnnGraha[]
  /** Planets in signs 3 and 11. */
  support: BnnGraha[]
  /** Planets in the 12th sign: the past behind the result. */
  past: BnnGraha[]
  /** Planets in the 2nd sign: how the result unfolds. */
  future: BnnGraha[]
  hemmed: 'enemies' | 'friends' | null
  alone: boolean
  reasons: string[]
  lines: string[]
}

export interface BnnKarakaReading {
  id: 'self' | 'spouse' | 'father' | 'mother' | 'siblings' | 'career' | 'education' | 'wealth'
  graha: BnnGraha
  title: string
  tone: BnnTone
  lines: string[]
}

export interface BnnExchange {
  kind: 'real' | 'imaginary'
  planet: BnnGraha
  partner: BnnGraha
  /** Sign the partner is imagined in, for an imaginary exchange. */
  sign: Rashi
  tone: BnnTone
  /** Ages when Jupiter or Saturn progress over that sign. */
  ages: { from: number; to: number; by: 'Ju' | 'Sa' }[]
  text: string
}

export interface BnnPeriod {
  planet: BnnProgressor
  level: 'major' | 'minor'
  index: number
  sign: Rashi
  fromAge: number
  toAge: number
  from: string
  to: string
  now: boolean
  retroStep: boolean
  meets: BnnGraha[]
  combination: BnnGraha[]
  tone: BnnTone
  lasting: boolean
  lines: string[]
}

export interface BnnProgressionTrack {
  planet: BnnProgressor
  cycle: number
  balance: number
  order: 'direct' | 'retrograde' | 'retrograde-as-jupiter' | 'reverse'
  retroCancelled: boolean
  note: string
  majors: BnnPeriod[]
}

export interface BnnReading {
  note: string
  verdict: string
  tone: BnnTone
  directions: BnnDirectionGroup[]
  lines: BnnLine[]
  planets: BnnPlanetReading[]
  karakas: BnnKarakaReading[]
  exchanges: BnnExchange[]
  axis: { rahuSide: BnnGraha[]; ketuSide: BnnGraha[]; onAxis: BnnGraha[]; lines: string[] }
  keyTrio: string[]
  progressions: BnnProgressionTrack[]
  /** Jupiter minor years, birth to about age 96. */
  jupiterYears: BnnPeriod[]
  saturnMinors: BnnPeriod[]
  beforeBirth: string[]
  currentAge: number | null
  method: string[]
}

// ── Tables ───────────────────────────────────────────────────

const ALL: readonly BnnGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const SEVEN: readonly BnnGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const NODES = new Set<BnnGraha>(['Ra', 'Ke'])

const DIRECTIONS: readonly BnnDirection[] = ['east', 'south', 'west', 'north']
const FACING: Record<BnnDirection, BnnDirection> = { east: 'west', west: 'east', south: 'north', north: 'south' }

const LORD: Record<Rashi, BnnGraha> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me', 7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

const OWN: Partial<Record<BnnGraha, readonly Rashi[]>> = {
  Su: [5], Mo: [4], Ma: [1, 8], Me: [3, 6], Ju: [9, 12], Ve: [2, 7], Sa: [10, 11],
}
const EXALT: Partial<Record<BnnGraha, Rashi>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 }
const DEBIL: Partial<Record<BnnGraha, Rashi>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
/** Exaltation holds up to this degree inside the sign. */
const EXALT_BELT: Partial<Record<BnnGraha, number>> = { Su: 10, Mo: 3, Ma: 28, Me: 15, Ju: 5, Ve: 27, Sa: 20 }

/**
 * Friendship as read in this system. It is one-way: Mercury
 * counts Jupiter a friend, Jupiter counts Mercury an enemy.
 * Saturn and Jupiter stay neutral to each other.
 */
const FRIENDS: Record<BnnGraha, readonly BnnGraha[]> = {
  Su: ['Mo', 'Ma', 'Ju'],
  Mo: ['Su', 'Me'],
  Ma: ['Su', 'Mo', 'Ju', 'Ke'],
  Me: ['Su', 'Ve', 'Ju', 'Sa', 'Ra'],
  Ju: ['Su', 'Mo', 'Ma', 'Ke'],
  Ve: ['Me', 'Sa', 'Ra'],
  Sa: ['Me', 'Ve', 'Ra'],
  Ra: ['Me', 'Ve', 'Sa'],
  Ke: ['Ma', 'Ju'],
}
const ENEMIES: Record<BnnGraha, readonly BnnGraha[]> = {
  Su: ['Ve', 'Sa', 'Ra', 'Ke'],
  Mo: ['Ra', 'Ke'],
  Ma: ['Me', 'Ve', 'Sa', 'Ra'],
  Me: ['Mo', 'Ma', 'Ke'],
  Ju: ['Me', 'Ve', 'Ra'],
  Ve: ['Su', 'Mo', 'Ma', 'Ju', 'Ke'],
  Sa: ['Su', 'Mo', 'Ma', 'Ke'],
  Ra: ['Su', 'Mo', 'Ma', 'Ju'],
  Ke: ['Su', 'Mo', 'Ve', 'Sa'],
}

export const BNN_FRIENDS = FRIENDS
export const BNN_ENEMIES = ENEMIES

export function bnnRelation(from: BnnGraha, to: BnnGraha): BnnRelation {
  if (FRIENDS[from].includes(to)) return 'friend'
  if (ENEMIES[from].includes(to)) return 'enemy'
  return 'neutral'
}

const KARAKA_EN: Record<BnnGraha, string> = {
  Su: 'father, status and government',
  Mo: 'mother, the mind and travel',
  Ma: 'the body, brothers, courage and land',
  Me: 'education, trade, speech and land deals',
  Ju: 'the native, wisdom and children',
  Ve: 'the wife, money, comforts and property',
  Sa: 'work, karma and profession',
  Ra: 'expansion, foreign links and sudden change',
  Ke: 'detachment, spiritual pull and breaks',
}
const KARAKA_HI: Record<BnnGraha, string> = {
  Su: 'पिता, पद और सरकार',
  Mo: 'माता, मन और यात्रा',
  Ma: 'शरीर, भाई, साहस और भूमि',
  Me: 'शिक्षा, व्यापार, वाणी और भूमि के सौदे',
  Ju: 'जातक, ज्ञान और संतान',
  Ve: 'पत्नी, धन, सुख और संपत्ति',
  Sa: 'कर्म, काम और व्यवसाय',
  Ra: 'विस्तार, विदेश से जुड़ाव और अचानक बदलाव',
  Ke: 'वैराग्य, अध्यात्म की ओर खिंचाव और रुकावटें',
}

function kw(id: BnnGraha, lang: EngineLang): string {
  return lang === 'hi' ? KARAKA_HI[id] : KARAKA_EN[id]
}

type PairKey = `${BnnGraha}-${BnnGraha}`
interface PairText { tone: BnnTone; en: string; hi: string }

/** Named combinations. Keys are sorted by the ALL order. */
const PAIRS: Partial<Record<PairKey, PairText>> = {
  'Ju-Sa': { tone: 'good', en: 'Jupiter meets Saturn: the native meets karma. Work starts or steps up.', hi: 'गुरु और शनि मिले: जातक कर्म से मिलता है। काम शुरू होता है या आगे बढ़ता है।' },
  'Ju-Ra': { tone: 'hard', en: 'Jupiter with Rahu: confusion, health strain and a long hard stretch. Growth comes in a large, uneven way.', hi: 'गुरु के साथ राहु: उलझन, स्वास्थ्य पर दबाव और लंबा कठिन दौर। बढ़त बड़े पर असमान रूप में आती है।' },
  'Ju-Ke': { tone: 'mixed', en: 'Jupiter with Ketu: a spiritual turn, pilgrimage or a break in plans. It is not an affliction.', hi: 'गुरु के साथ केतु: अध्यात्म की ओर मोड़, तीर्थ या योजना में विराम। यह पीड़ा नहीं है।' },
  'Ju-Ve': { tone: 'mixed', en: 'Jupiter with Venus: money, marriage and comforts come forward, with some friction between the two.', hi: 'गुरु के साथ शुक्र: धन, विवाह और सुख सामने आते हैं, पर दोनों में कुछ खिंचाव रहता है।' },
  'Ma-Ju': { tone: 'good', en: 'Jupiter with Mars: energy, property and help from brothers.', hi: 'गुरु के साथ मंगल: ऊर्जा, संपत्ति और भाइयों से सहायता।' },
  'Me-Ju': { tone: 'mixed', en: 'Jupiter with Mercury: study, trade and documents, with second thoughts on the way.', hi: 'गुरु के साथ बुध: पढ़ाई, व्यापार और कागज़ात, रास्ते में दुविधा के साथ।' },
  'Su-Ju': { tone: 'good', en: 'Jupiter with the Sun: support from the father, status and government.', hi: 'गुरु के साथ सूर्य: पिता, पद और सरकार से सहारा।' },
  'Mo-Ju': { tone: 'good', en: 'Jupiter with the Moon: the mother, travel and public goodwill.', hi: 'गुरु के साथ चंद्र: माता, यात्रा और लोगों की सद्भावना।' },
  'Sa-Ke': { tone: 'hard', en: 'Saturn with Ketu: lasting trouble in work. Efforts stop and restart.', hi: 'शनि के साथ केतु: काम में लंबी परेशानी। प्रयास रुकते और फिर शुरू होते हैं।' },
  'Sa-Ra': { tone: 'mixed', en: 'Saturn with Rahu: big work, foreign links or a sudden change of job.', hi: 'शनि के साथ राहु: बड़ा काम, विदेश से जुड़ाव या अचानक नौकरी का बदलाव।' },
  'Ma-Sa': { tone: 'hard', en: 'Saturn with Mars: hard physical work, machinery, and injury risk at work.', hi: 'शनि के साथ मंगल: कठिन शारीरिक श्रम, मशीनें और काम पर चोट का डर।' },
  'Su-Sa': { tone: 'hard', en: 'Saturn with the Sun: friction with the father or superiors. Recognition comes late.', hi: 'शनि के साथ सूर्य: पिता या अधिकारियों से खिंचाव। पहचान देर से आती है।' },
  'Ve-Sa': { tone: 'good', en: 'Saturn with Venus: income from work, and steady comforts.', hi: 'शनि के साथ शुक्र: काम से आय और स्थिर सुख।' },
  'Me-Sa': { tone: 'good', en: 'Saturn with Mercury: trade, accounts, writing or land work.', hi: 'शनि के साथ बुध: व्यापार, हिसाब, लेखन या भूमि का काम।' },
  'Mo-Sa': { tone: 'hard', en: 'Saturn with the Moon: a heavy mind and a burden through the mother.', hi: 'शनि के साथ चंद्र: भारी मन और माता से जुड़ा बोझ।' },
  'Ma-Ra': { tone: 'hard', en: 'Mars with Rahu: accident, injury or a sudden fight. Take care with fire and vehicles.', hi: 'मंगल के साथ राहु: दुर्घटना, चोट या अचानक झगड़ा। आग और वाहन से सावधान रहें।' },
  'Ma-Me': { tone: 'hard', en: 'Mars with Mercury: breaks in education and quarrels over land or words.', hi: 'मंगल के साथ बुध: पढ़ाई में रुकावट और भूमि या वाणी से झगड़े।' },
  'Ma-Ve': { tone: 'hard', en: 'Mars with Venus: passion and friction in marriage.', hi: 'मंगल के साथ शुक्र: वैवाहिक जीवन में आवेग और खिंचाव।' },
  'Mo-Ra': { tone: 'hard', en: 'The Moon with Rahu: a restless mind and fear.', hi: 'चंद्र के साथ राहु: बेचैन मन और डर।' },
  'Mo-Ke': { tone: 'hard', en: 'The Moon with Ketu: a withdrawn mind and distance from the mother.', hi: 'चंद्र के साथ केतु: अंदर सिमटा मन और माता से दूरी।' },
  'Su-Ra': { tone: 'hard', en: 'The Sun with Rahu: trouble on the father’s side and a blot on status.', hi: 'सूर्य के साथ राहु: पिता की ओर से परेशानी और पद पर दाग।' },
  'Su-Ve': { tone: 'hard', en: 'The Sun with Venus: the father and the wife pull apart.', hi: 'सूर्य के साथ शुक्र: पिता और पत्नी अलग दिशा में खिंचते हैं।' },
  'Ve-Ra': { tone: 'good', en: 'Venus with Rahu: money and comforts grow large.', hi: 'शुक्र के साथ राहु: धन और सुख बड़े रूप में बढ़ते हैं।' },
  'Ve-Ke': { tone: 'hard', en: 'Venus with Ketu: a break in money or in married happiness.', hi: 'शुक्र के साथ केतु: धन या वैवाहिक सुख में रुकावट।' },
  'Su-Me': { tone: 'good', en: 'The Sun with Mercury: intelligence and the father’s trade.', hi: 'सूर्य के साथ बुध: बुद्धि और पिता का व्यापार।' },
  'Su-Ma': { tone: 'good', en: 'The Sun with Mars: authority, police or government work.', hi: 'सूर्य के साथ मंगल: अधिकार, पुलिस या सरकारी काम।' },
  'Mo-Ma': { tone: 'mixed', en: 'The Moon with Mars: quick feelings, blood and money from effort.', hi: 'चंद्र के साथ मंगल: तेज़ भावनाएँ, रक्त और परिश्रम से धन।' },
}

function pairKey(a: BnnGraha, b: BnnGraha): PairKey {
  return (ALL.indexOf(a) <= ALL.indexOf(b) ? `${a}-${b}` : `${b}-${a}`) as PairKey
}

function pair(a: BnnGraha, b: BnnGraha): PairText | undefined {
  return PAIRS[pairKey(a, b)]
}

// ── Sign arithmetic ──────────────────────────────────────────

/** The sign n places from base, counting base as 1. */
export function bnnSignFrom(base: Rashi, n: number): Rashi {
  return ((((base - 1 + n - 1) % 12) + 12) % 12 + 1) as Rashi
}

/** House of `to` counted from `from` (1–12). */
export function bnnHouseOf(from: Rashi, to: Rashi): number {
  return ((to - from + 12) % 12) + 1
}

export function bnnDirection(sign: Rashi): BnnDirection {
  return DIRECTIONS[(sign - 1) % 4]!
}

function directionSigns(id: BnnDirection): Rashi[] {
  const start = DIRECTIONS.indexOf(id) + 1
  return [start, start + 4, start + 8] as Rashi[]
}

// ── Text helpers ─────────────────────────────────────────────

const DIR_EN: Record<BnnDirection, string> = { east: 'East', south: 'South', west: 'West', north: 'North' }
const DIR_HI: Record<BnnDirection, string> = { east: 'पूर्व', south: 'दक्षिण', west: 'पश्चिम', north: 'उत्तर' }

export function bnnDirectionLabel(id: BnnDirection, lang?: EngineLang): string {
  return lang === 'hi' ? DIR_HI[id] : DIR_EN[id]
}

function names(ids: readonly BnnGraha[], lang: EngineLang): string {
  return nJoin(ids.map((id) => nG(id, lang)), lang)
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function age(n: number, lang: EngineLang): string {
  const v = round1(n)
  return lang === 'hi' ? `${v} वर्ष` : `${v}`
}

// ── Placements ───────────────────────────────────────────────

interface P {
  id: BnnGraha
  rashi: Rashi
  degree: number
  retro: boolean
  combust: boolean
  lon: number
}

function normalize(input: readonly BnnPlacementInput[]): P[] {
  const out: P[] = []
  for (const id of ALL) {
    const g = input.find((row) => row.id === id)
    if (!g) continue
    const degree = Math.min(29.9999, Math.max(0, Number.isFinite(g.degree) ? g.degree : 0))
    out.push({
      id,
      rashi: g.rashi,
      degree,
      retro: NODES.has(id) ? true : id === 'Su' || id === 'Mo' ? false : Boolean(g.isRetro),
      combust: Boolean(g.isCombust) && id !== 'Su' && !NODES.has(id),
      lon: (g.rashi - 1) * 30 + degree,
    })
  }
  return out
}

function inSign(all: readonly P[], sign: Rashi, skip?: BnnGraha): BnnGraha[] {
  return all.filter((p) => p.rashi === sign && p.id !== skip).sort((a, b) => a.degree - b.degree).map((p) => p.id)
}

/** Partners in signs 1, 5, 9 and 7 from `sign`. Rahu and Ketu never count each other. */
function combinationFrom(all: readonly P[], sign: Rashi, self: BnnGraha): BnnGraha[] {
  const out: BnnGraha[] = []
  for (const n of [1, 5, 9, 7]) {
    for (const id of inSign(all, bnnSignFrom(sign, n), self)) {
      if (NODES.has(self) && NODES.has(id)) continue
      if (!out.includes(id)) out.push(id)
    }
  }
  return out
}

function housesFrom(all: readonly P[], sign: Rashi, self: BnnGraha, houses: readonly number[]): BnnGraha[] {
  return houses.flatMap((n) => inSign(all, bnnSignFrom(sign, n), self)).filter((id) => !(NODES.has(self) && NODES.has(id)))
}

// ── Strength ─────────────────────────────────────────────────

function neighbours(all: readonly P[], p: P): { behind: P | null; ahead: P | null } {
  const others = all.filter((o) => o.id !== p.id)
  let behind: P | null = null
  let ahead: P | null = null
  let back = 361
  let fwd = 361
  for (const o of others) {
    const d = (o.lon - p.lon + 360) % 360
    if (d > 0 && d < fwd) { fwd = d; ahead = o }
    const b = (p.lon - o.lon + 360) % 360
    if (b > 0 && b < back) { back = b; behind = o }
  }
  // Only a neighbour within three signs hems a planet in.
  const aheadOk = ahead != null && bnnHouseOf(p.rashi, ahead.rashi) - 1 <= 3
  const behindOk = behind != null && bnnHouseOf(behind.rashi, p.rashi) - 1 <= 3
  return { behind: behindOk ? behind : null, ahead: aheadOk ? ahead : null }
}

interface StrengthResult {
  score: number
  hemmed: 'enemies' | 'friends' | null
  alone: boolean
  reasons: string[]
}

function strengthOf(all: readonly P[], p: P, lang: EngineLang): StrengthResult {
  const reasons: string[] = []
  let score = 0
  const sign = p.rashi
  const isNode = NODES.has(p.id)

  if (!isNode) {
    const exalt = EXALT[p.id]
    const debil = DEBIL[p.id]
    if (exalt === sign && p.degree <= (EXALT_BELT[p.id] ?? 30)) {
      score += 2
      reasons.push(nSay(lang, 'Exalted, inside the exaltation belt.', 'उच्च, उच्च के अंश-क्षेत्र के भीतर।'))
    } else if (exalt === sign) {
      score += 1
      reasons.push(nSay(lang, 'In its exaltation sign, past the exaltation belt.', 'अपनी उच्च राशि में, पर उच्च के अंश-क्षेत्र से आगे।'))
    } else if (debil === sign) {
      score -= 2
      reasons.push(nSay(lang, 'Debilitated.', 'नीच।'))
    }
    if (OWN[p.id]?.includes(sign)) {
      score += 2
      reasons.push(nSay(lang, 'In its own sign.', 'अपनी राशि में।'))
    } else if (exalt !== sign && debil !== sign) {
      const rel = bnnRelation(p.id, LORD[sign])
      if (rel === 'friend') {
        score += 1
        reasons.push(nFill(lang, 'In a friend’s sign ({lord}).', 'मित्र की राशि में ({lord})।', { lord: nG(LORD[sign], lang) }))
      } else if (rel === 'enemy') {
        score -= 1
        reasons.push(nFill(lang, 'In an enemy’s sign ({lord}).', 'शत्रु की राशि में ({lord})।', { lord: nG(LORD[sign], lang) }))
      }
    }
    // Moving toward or away from exaltation.
    if (exalt != null) {
      const toward = p.retro ? bnnSignFrom(exalt, 2) : bnnSignFrom(exalt, 12)
      const towardDebil = debil != null ? (p.retro ? bnnSignFrom(debil, 2) : bnnSignFrom(debil, 12)) : null
      if (sign === toward && exalt !== sign) {
        score += 1
        reasons.push(nSay(lang, 'Moving toward its exaltation sign.', 'अपनी उच्च राशि की ओर बढ़ रहा है।'))
      } else if (towardDebil === sign && debil !== sign) {
        score -= 1
        reasons.push(nSay(lang, 'Moving toward its debilitation sign.', 'अपनी नीच राशि की ओर बढ़ रहा है।'))
      }
    }
    if (p.combust) {
      score -= 1
      reasons.push(nSay(lang, 'Combust.', 'अस्त।'))
    }
  }

  // War: in one sign the higher degree wins.
  const rivals = all.filter((o) => o.id !== p.id && o.rashi === sign && !NODES.has(o.id) && !NODES.has(p.id) && o.id !== 'Su' && p.id !== 'Su')
  if (rivals.length) {
    const top = [p, ...rivals].sort((a, b) => b.degree - a.degree)[0]!
    if (top.id === p.id) {
      score += 1
      reasons.push(nFill(lang, 'Wins the planetary war against {names}: it is furthest ahead.', '{names} से ग्रह युद्ध जीतता है: यह सबसे आगे है।', { names: names(rivals.map((r) => r.id), lang) }))
    } else {
      reasons.push(nFill(lang, '{name} is further ahead in the same sign and opens the matter first.', 'इसी राशि में {name} आगे है और विषय पहले वही खोलता है।', { name: nG(top.id, lang) }))
    }
  }

  // Alone: nothing in the 2nd, 12th or the same sign.
  const alone = !isNode
    && inSign(all, sign, p.id).length === 0
    && inSign(all, bnnSignFrom(sign, 2)).length === 0
    && inSign(all, bnnSignFrom(sign, 12)).length === 0
  if (alone) {
    score -= 2
    reasons.push(nSay(lang, 'Alone: no planet in the 2nd or 12th sign, so it gets no support.', 'अकेला: दूसरी या बारहवीं राशि में कोई ग्रह नहीं, इसलिए सहारा नहीं मिलता।'))
  }

  // Hemmed between neighbours.
  let hemmed: 'enemies' | 'friends' | null = null
  const { behind, ahead } = neighbours(all, p)
  if (behind && ahead && behind.id !== ahead.id) {
    const rb = bnnRelation(p.id, behind.id)
    const ra = bnnRelation(p.id, ahead.id)
    if (rb === 'enemy' && ra === 'enemy') {
      hemmed = 'enemies'
      score -= 2
      reasons.push(nFill(lang, 'Hemmed between enemies, {b} behind and {a} ahead. Its significations suffer.', 'शत्रुओं के बीच घिरा: पीछे {b} और आगे {a}। इसके कारकत्व कष्ट पाते हैं।', { b: nG(behind.id, lang), a: nG(ahead.id, lang) }))
    } else if (rb === 'friend' && ra === 'friend') {
      hemmed = 'friends'
      score += 1
      reasons.push(nFill(lang, 'Held between friends, {b} behind and {a} ahead.', 'मित्रों के बीच सुरक्षित: पीछे {b} और आगे {a}।', { b: nG(behind.id, lang), a: nG(ahead.id, lang) }))
    }
  }

  // Support from 3 and 11 by sign: own or exaltation sign there.
  if (!isNode) {
    const s3 = bnnSignFrom(sign, 3)
    const s11 = bnnSignFrom(sign, 11)
    const strongSigns = [...(OWN[p.id] ?? []), ...(EXALT[p.id] != null ? [EXALT[p.id]!] : [])]
    const hits = [s3, s11].filter((s) => strongSigns.includes(s))
    if (hits.length) {
      score += 1
      reasons.push(nFill(lang, 'Its own or exaltation sign falls 3rd or 11th from it ({signs}), which backs it.', 'इसकी अपनी या उच्च राशि इससे तीसरी या ग्यारहवीं है ({signs}), जो इसे सहारा देती है।', { signs: nJoin(hits.map((s) => nR(s, lang)), lang) }))
    }
    // A planet exalted in this sign lends its tone; one debilitated here withholds.
    const lender = SEVEN.find((id) => id !== p.id && EXALT[id] === sign)
    const holder = SEVEN.find((id) => id !== p.id && DEBIL[id] === sign)
    if (lender) {
      reasons.push(nFill(lang, '{x} is exalted in this sign and lends it help.', 'इस राशि में {x} उच्च होता है और सहायता देता है।', { x: nG(lender, lang) }))
    }
    if (holder) {
      reasons.push(nFill(lang, '{x} is debilitated in this sign and gives it no help.', 'इस राशि में {x} नीच होता है और सहायता नहीं देता।', { x: nG(holder, lang) }))
    }
  }

  return { score, hemmed, alone, reasons }
}

function strengthWord(score: number): BnnStrength {
  return score >= 1 ? 'strong' : score <= -1 ? 'weak' : 'mixed'
}

// ── Combination prose ────────────────────────────────────────

function pairLine(ref: BnnGraha, other: BnnGraha, lang: EngineLang): { tone: BnnTone; text: string } {
  const named = pair(ref, other)
  if (named) return { tone: named.tone, text: lang === 'hi' ? named.hi : named.en }
  const rel = bnnRelation(ref, other)
  const tone: BnnTone = rel === 'friend' ? 'good' : rel === 'enemy' ? 'hard' : 'mixed'
  const text = rel === 'friend'
    ? nFill(lang, '{a} with {b}: {k} come in with ease.', '{a} के साथ {b}: {k} आसानी से जुड़ते हैं।', { a: nG(ref, lang), b: nG(other, lang), k: kw(other, lang) })
    : rel === 'enemy'
      ? nFill(lang, '{a} with {b}: {k} come in with friction.', '{a} के साथ {b}: {k} खिंचाव के साथ जुड़ते हैं।', { a: nG(ref, lang), b: nG(other, lang), k: kw(other, lang) })
      : nFill(lang, '{a} with {b}: {k} come into the picture.', '{a} के साथ {b}: {k} तस्वीर में आते हैं।', { a: nG(ref, lang), b: nG(other, lang), k: kw(other, lang) })
  return { tone, text }
}

function toneOf(tones: readonly BnnTone[]): BnnTone {
  const hard = tones.filter((t) => t === 'hard').length
  const good = tones.filter((t) => t === 'good').length
  if (hard > good) return 'hard'
  if (good > hard) return 'good'
  return 'mixed'
}

function comboLines(ref: BnnGraha, partners: readonly BnnGraha[], lang: EngineLang): { tone: BnnTone; lines: string[] } {
  const rows = partners.map((o) => pairLine(ref, o, lang))
  return { tone: rows.length ? toneOf(rows.map((r) => r.tone)) : 'mixed', lines: rows.map((r) => r.text) }
}

// ── Progression maths ────────────────────────────────────────

const CYCLE: Record<BnnProgressor, number> = { Ju: 11.8613, Sa: 29.46, Ra: 18.55, Ke: 18.55, Ma: 29.46, Me: 29.46, Ve: 29.46 }
const RATE: Record<BnnProgressor, number> = { Ju: 2.53, Sa: 1.02, Ra: 1.545, Ke: 1.545, Ma: 1.02, Me: 1.02, Ve: 1.02 }
const LIFE = 96

/** Years left in the birth sign. Jupiter and Saturn move forward; the nodes move back. */
export function bnnBalance(planet: BnnProgressor, degree: number): number {
  const d = Math.min(30, Math.max(0, degree))
  const raw = planet === 'Ra' || planet === 'Ke' ? d / RATE[planet] : CYCLE[planet] - d / RATE[planet]
  return Math.max(0, Math.min(CYCLE[planet], raw))
}

/** Retrograde is ignored for progression when Rahu or Ketu sits in the same sign, or in the previous sign with no planet between. */
export function bnnRetroCancelled(all: readonly { id: BnnGraha; rashi: Rashi; degree: number }[], id: BnnGraha): boolean {
  const p = all.find((x) => x.id === id)
  if (!p) return false
  const nodes = all.filter((x) => NODES.has(x.id))
  if (nodes.some((n) => n.rashi === p.rashi)) return true
  const prev = bnnSignFrom(p.rashi, 12)
  for (const n of nodes) {
    if (n.rashi !== prev) continue
    const between = all.some((x) => x.id !== p.id && !NODES.has(x.id)
      && ((x.rashi === prev && x.degree > n.degree) || (x.rashi === p.rashi && x.degree < p.degree)))
    if (!between) return true
  }
  return false
}

function addYears(birth: Date, years: number): Date {
  return new Date(birth.getTime() + years * 365.2425 * 86_400_000)
}

function ym(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

interface RawSpan { sign: Rashi; from: number; to: number; retroStep: boolean }

function majorSigns(planet: BnnProgressor, natal: Rashi, order: BnnProgressionTrack['order'], balance: number): RawSpan[] {
  const cycle = CYCLE[planet]
  const signs: { sign: Rashi; retroStep: boolean }[] = []
  if (order === 'reverse') {
    for (let i = 0; i < 12; i++) signs.push({ sign: bnnSignFrom(natal, 1 - i + 12 * 2), retroStep: false })
  } else if (order === 'direct') {
    for (let i = 0; i < 12; i++) signs.push({ sign: bnnSignFrom(natal, 1 + i), retroStep: false })
  } else if (order === 'retrograde-as-jupiter') {
    signs.push({ sign: natal, retroStep: false }, { sign: bnnSignFrom(natal, 12), retroStep: true })
    for (let i = 1; i < 12; i++) signs.push({ sign: bnnSignFrom(natal, 1 + i), retroStep: false })
  } else {
    // Saturn retrograde: the previous sign first, then the birth sign, then forward.
    signs.push({ sign: bnnSignFrom(natal, 12), retroStep: true }, { sign: natal, retroStep: false })
    for (let i = 1; i < 12; i++) signs.push({ sign: bnnSignFrom(natal, 1 + i), retroStep: false })
  }
  const out: RawSpan[] = []
  let at = 0
  for (let i = 0; i < signs.length && at < LIFE; i++) {
    const len = i === 0 ? balance : cycle
    if (len <= 0.0001) continue
    out.push({ sign: signs[i]!.sign, from: at, to: at + len, retroStep: signs[i]!.retroStep })
    at += len
  }
  return out
}

function minorSpans(planet: BnnProgressor, major: RawSpan): RawSpan[] {
  const len = (major.to - major.from) / 12
  const step = planet === 'Ra' || planet === 'Ke' ? -1 : 1
  const out: RawSpan[] = []
  for (let i = 0; i < 12; i++) {
    const from = major.from + i * len
    if (from >= LIFE) break
    out.push({ sign: bnnSignFrom(major.sign, 1 + i * step + 24), from, to: from + len, retroStep: false })
  }
  return out
}

function signAt(spans: readonly RawSpan[], ageYears: number, fallback: Rashi): Rashi {
  return spans.find((s) => ageYears >= s.from && ageYears < s.to)?.sign ?? spans[spans.length - 1]?.sign ?? fallback
}

// ── Main reader ──────────────────────────────────────────────

export function readBnn(input: BnnInput): BnnReading {
  const lang = nLang(input.lang)
  const all = normalize(input.grahas)
  const birth = new Date(`${input.birthDate}T00:00:00Z`)
  const validBirth = !Number.isNaN(birth.getTime())
  const now = input.now ?? new Date()
  const currentAge = validBirth ? Math.max(0, (now.getTime() - birth.getTime()) / (365.2425 * 86_400_000)) : null
  const female = input.gender === 'female'
  const rules = input.rules ?? {}
  const onCusp = (p: { degree: number }) => p.degree < 4 || p.degree > 26
  // Planets whose retrograde is set aside by the optional rules.
  const retroSetAside = new Set<BnnGraha>()
  if (rules.cusp) for (const p of all) if (p.retro && !NODES.has(p.id) && onCusp(p)) retroSetAside.add(p.id)
  if (rules.adjacentRetro) {
    const heavy = all.filter((p) => p.retro && (p.id === 'Ju' || p.id === 'Sa' || p.id === 'Ma'))
    for (const a of heavy) for (const b of heavy) {
      if (a.id === b.id) continue
      const gap = bnnHouseOf(a.rashi, b.rashi)
      if (gap === 1 || gap === 2 || gap === 12) { retroSetAside.add(a.id); retroSetAside.add(b.id) }
    }
  }
  const byId = (id: BnnGraha) => all.find((p) => p.id === id)

  // Directions.
  const directions: BnnDirectionGroup[] = DIRECTIONS.map((id) => {
    const signs = directionSigns(id)
    return {
      id,
      facing: FACING[id],
      signs,
      planets: all.filter((p) => signs.includes(p.rashi)).sort((a, b) => a.degree - b.degree).map((p) => p.id),
    }
  })

  const lines: BnnLine[] = (['east-west', 'north-south'] as const).map((id) => {
    const pairDirs: BnnDirection[] = id === 'east-west' ? ['east', 'west'] : ['north', 'south']
    const sequence = all.filter((p) => pairDirs.includes(bnnDirection(p.rashi))).sort((a, b) => a.degree - b.degree).map((p) => p.id)
    const [d1, d2] = pairDirs as [BnnDirection, BnnDirection]
    const text = sequence.length
      ? nFill(lang,
        '{d1} faces {d2}. On this line, by degree: {seq}. The first planet opens the story and each one after it adds to it.',
        '{d1} और {d2} आमने-सामने हैं। इस रेखा पर अंश के क्रम से: {seq}। पहला ग्रह कहानी खोलता है और उसके बाद का हर ग्रह उसमें जोड़ता है।',
        { d1: bnnDirectionLabel(d1, lang), d2: bnnDirectionLabel(d2, lang), seq: sequence.map((g) => nG(g, lang)).join(' → ') })
      : nFill(lang, '{d1} and {d2} hold no planet.', '{d1} और {d2} में कोई ग्रह नहीं।', { d1: bnnDirectionLabel(d1, lang), d2: bnnDirectionLabel(d2, lang) })
    return { id, sequence, text }
  })

  // Planets.
  const planets: BnnPlanetReading[] = all.map((p) => {
    const st = strengthOf(all, p, lang)
    const combination = combinationFrom(all, p.rashi, p.id)
    const retroCombination = p.retro && !NODES.has(p.id) && !(rules.cusp && onCusp(p))
      ? combinationFrom(all, bnnSignFrom(p.rashi, 12), p.id).filter((id) => !combination.includes(id))
      : []
    const support = housesFrom(all, p.rashi, p.id, [3, 11])
    const past = housesFrom(all, p.rashi, p.id, [12])
    const future = housesFrom(all, p.rashi, p.id, [2])
    const out: string[] = []
    const main = comboLines(p.id, combination, lang)
    out.push(...main.lines)
    if (retroCombination.length) {
      out.push(nFill(lang,
        'Retrograde, so it also combines from the previous sign: {names}.',
        'वक्री है, इसलिए पिछली राशि से भी जुड़ता है: {names}।',
        { names: names(retroCombination, lang) }))
    }
    if (support.length) {
      const friendly = support.filter((s) => bnnRelation(p.id, s) !== 'enemy')
      out.push(friendly.length === support.length
        ? nFill(lang, 'Backed from the 3rd and 11th by {names}. The result comes with help.', 'तीसरी और ग्यारहवीं से {names} सहारा देते हैं। फल सहायता के साथ आता है।', { names: names(support, lang) })
        : nFill(lang, '{names} stand 3rd or 11th. They shape how the result is delivered.', '{names} तीसरे या ग्यारहवें हैं। वे फल पहुँचने का ढंग तय करते हैं।', { names: names(support, lang) }))
    }
    if (future.length) {
      const easy = future.every((f) => bnnRelation(p.id, f) !== 'enemy')
      out.push(easy
        ? nFill(lang, '{names} ahead in the 2nd: the result moves forward without much struggle.', 'आगे दूसरी राशि में {names}: फल बिना बड़े संघर्ष आगे बढ़ता है।', { names: names(future, lang) })
        : nFill(lang, '{names} ahead in the 2nd: the result moves forward through struggle.', 'आगे दूसरी राशि में {names}: फल संघर्ष के साथ आगे बढ़ता है।', { names: names(future, lang) }))
    }
    if (past.length) {
      out.push(nFill(lang, '{names} behind in the 12th: the past karma behind this result.', 'पीछे बारहवीं राशि में {names}: इस फल के पीछे का पूर्व कर्म।', { names: names(past, lang) }))
    }
    return {
      id: p.id,
      rashi: p.rashi,
      degree: round1(p.degree),
      retro: p.retro,
      direction: bnnDirection(p.rashi),
      strength: strengthWord(st.score),
      score: st.score,
      combination,
      retroCombination,
      support,
      past,
      future,
      hemmed: st.hemmed,
      alone: st.alone,
      reasons: st.reasons,
      lines: out,
    }
  })
  const planet = (id: BnnGraha) => planets.find((p) => p.id === id)

  // Progressions.
  const progressions: BnnProgressionTrack[] = []
  const ju = byId('Ju')
  const sa = byId('Sa')
  const ra = byId('Ra')
  const ke = byId('Ke')
  const jupiterLinked = (id: BnnGraha) => {
    const x = byId(id)
    if (!x || !ju) return false
    return [1, 5, 9, 7].includes(bnnHouseOf(x.rashi, ju.rashi))
  }
  const spansFor: Partial<Record<BnnProgressor, RawSpan[]>> = {}

  const track = (id: BnnProgressor, p: P | undefined) => {
    if (!p) return
    const cancelled = p.retro && !NODES.has(id) ? (bnnRetroCancelled(all, id) || retroSetAside.has(id)) : false
    let order: BnnProgressionTrack['order'] = 'direct'
    if (NODES.has(id)) order = 'reverse'
    else if (p.retro && !cancelled) order = id === 'Ju' || jupiterLinked(id) ? 'retrograde-as-jupiter' : 'retrograde'
    const balance = bnnBalance(id, p.degree)
    const spans = majorSigns(id, p.rashi, order, balance)
    spansFor[id] = spans
    const note = (() => {
      const base = nFill(lang,
        '{p} at {deg}° {sign}: {bal} years are left in the birth sign. After that each sign takes {cyc} years.',
        '{p} {sign} में {deg}° पर: जन्म राशि में {bal} वर्ष शेष हैं। उसके बाद हर राशि {cyc} वर्ष लेती है।',
        { p: nG(id, lang), deg: round1(p.degree), sign: nR(p.rashi, lang), bal: round1(balance), cyc: Math.round(CYCLE[id] * 100) / 100 })
      if (order === 'reverse') return `${base} ${nSay(lang, 'It moves backward through the signs.', 'यह राशियों में उल्टा चलता है।')}`
      if (cancelled && retroSetAside.has(id) && !bnnRetroCancelled(all, id)) return `${base} ${nSay(lang, 'It is retrograde, but an optional rule you switched on sets that aside, so it progresses as direct.', 'यह वक्री है, पर आपके चालू किए गए वैकल्पिक नियम से वक्रता हटती है, इसलिए यह मार्गी की तरह आगे बढ़ता है।')}`
      if (cancelled) return `${base} ${nSay(lang, 'It is retrograde, but Rahu or Ketu sits behind it, so it progresses as direct.', 'यह वक्री है, पर राहु या केतु इसके पीछे बैठा है, इसलिए यह मार्गी की तरह आगे बढ़ता है।')}`
      if (order === 'retrograde-as-jupiter') return `${base} ${nSay(lang, 'Retrograde: the birth sign first, the previous sign next, then forward from the sign after birth.', 'वक्री: पहले जन्म राशि, फिर पिछली राशि, फिर जन्म के बाद वाली राशि से आगे।')}`
      if (order === 'retrograde') return `${base} ${nSay(lang, 'Retrograde: the previous sign first, then the birth sign, then forward.', 'वक्री: पहले पिछली राशि, फिर जन्म राशि, फिर आगे।')}`
      return base
    })()
    progressions.push({ planet: id, cycle: CYCLE[id], balance: round1(balance), order, retroCancelled: cancelled, note, majors: [] })
  }
  track('Ju', ju)
  track('Sa', sa)
  track('Ra', ra)
  track('Ke', ke)

  // Fast planets wait in the birth sign until Saturn finishes its first step.
  if (rules.fastPlanets) {
    const saturnFirst = spansFor.Sa?.[0]?.to ?? CYCLE.Sa
    for (const id of ['Ma', 'Me', 'Ve'] as const) {
      const p = byId(id)
      if (!p) continue
      const spans: RawSpan[] = [{ sign: p.rashi, from: 0, to: saturnFirst, retroStep: false }]
      let at = saturnFirst
      for (let i = 1; i < 12 && at < LIFE; i++) {
        spans.push({ sign: bnnSignFrom(p.rashi, 1 + i), from: at, to: at + CYCLE[id], retroStep: false })
        at += CYCLE[id]
      }
      spansFor[id] = spans
      progressions.push({
        planet: id,
        cycle: CYCLE[id],
        balance: round1(saturnFirst),
        order: 'direct',
        retroCancelled: false,
        note: nFill(lang,
          '{p} stays in {sign} until Saturn completes its first step at age {a}. Then it moves one sign about every 29.46 years.',
          '{p} {sign} में तब तक रहता है जब तक शनि {a} वर्ष की आयु में अपना पहला चरण पूरा न कर ले। फिर यह लगभग हर 29.46 वर्ष में एक राशि आगे बढ़ता है।',
          { p: nG(id, lang), sign: nR(p.rashi, lang), a: round1(saturnFirst) }),
        majors: [],
      })
    }
  }

  // Positions at a given age: Jupiter and Saturn move; others stay natal.
  const positionsAt = (ageYears: number, override?: { id: BnnGraha; sign: Rashi }): P[] => all.map((p) => {
    if (override && p.id === override.id) return { ...p, rashi: override.sign, lon: (override.sign - 1) * 30 + p.degree }
    if ((p.id === 'Ju' || p.id === 'Sa' || p.id === 'Ma' || p.id === 'Me' || p.id === 'Ve') && spansFor[p.id as BnnProgressor]) {
      const sign = signAt(spansFor[p.id as BnnProgressor]!, ageYears, p.rashi)
      return { ...p, rashi: sign, lon: (sign - 1) * 30 + p.degree }
    }
    return p
  })

  const period = (planetId: BnnProgressor, level: 'major' | 'minor', index: number, span: RawSpan, nextSigns: Rashi[]): BnnPeriod => {
    const mid = (span.from + span.to) / 2
    const pos = positionsAt(mid, { id: planetId, sign: span.sign })
    const meets = inSign(pos, span.sign, planetId).filter((id) => !(NODES.has(planetId) && NODES.has(id)))
    const combination = combinationFrom(pos, span.sign, planetId)
    const combo = comboLines(planetId, combination, lang)
    const out: string[] = []
    if (meets.length) {
      out.push(nFill(lang, '{p} reaches {sign} and meets {names}.', '{p} {sign} में पहुँचकर {names} से मिलता है।', { p: nG(planetId, lang), sign: nR(span.sign, lang), names: names(meets, lang) }))
    } else {
      out.push(nFill(lang, '{p} moves through {sign}.', '{p} {sign} से गुज़रता है।', { p: nG(planetId, lang), sign: nR(span.sign, lang) }))
    }
    out.push(...combo.lines)
    if (combination.length === 0) {
      out.push(nFill(lang,
        'No planet in signs 1, 5, 9 or 7 from here. The sign lord {lord} and the sign itself give the flavour.',
        'यहाँ से पहली, पाँचवीं, नौवीं या सातवीं राशि में कोई ग्रह नहीं। राशि स्वामी {lord} और राशि स्वयं स्वाद देते हैं।',
        { lord: nG(LORD[span.sign], lang) }))
    }
    // A hard combination with empty signs ahead stretches on.
    let lasting = false
    if (combo.tone === 'hard' && nextSigns.length >= 2) {
      const empty = nextSigns.slice(0, 2).every((s) => inSign(pos, s, planetId).length === 0)
      if (empty) {
        lasting = true
        const friendAt = nextSigns.find((s) => inSign(pos, s, planetId).some((id) => bnnRelation(planetId, id) === 'friend'))
        out.push(friendAt
          ? nFill(lang, 'The signs ahead are empty, so this pressure runs on until {p} reaches a friend in {sign}.', 'आगे की राशियाँ खाली हैं, इसलिए यह दबाव तब तक चलता है जब तक {p} {sign} में किसी मित्र तक न पहुँचे।', { p: nG(planetId, lang), sign: nR(friendAt, lang) })
          : nSay(lang, 'The signs ahead are empty, so this pressure runs on for a long stretch.', 'आगे की राशियाँ खाली हैं, इसलिए यह दबाव लंबे समय तक चलता है।'))
      }
    }
    const fromD = validBirth ? ym(addYears(birth, span.from)) : ''
    const toD = validBirth ? ym(addYears(birth, span.to)) : ''
    return {
      planet: planetId,
      level,
      index,
      sign: span.sign,
      fromAge: round1(span.from),
      toAge: round1(span.to),
      from: fromD,
      to: toD,
      now: currentAge != null && currentAge >= span.from && currentAge < span.to,
      retroStep: span.retroStep,
      meets,
      combination,
      tone: combination.length ? combo.tone : 'mixed',
      lasting,
      lines: out,
    }
  }

  for (const tr of progressions) {
    const spans = spansFor[tr.planet] ?? []
    const step = tr.planet === 'Ra' || tr.planet === 'Ke' ? -1 : 1
    tr.majors = spans.map((span, i) => {
      const ahead = [1, 2, 3, 4, 5].map((n) => bnnSignFrom(span.sign, 1 + n * step + 24))
      return period(tr.planet, 'major', i + 1, span, ahead)
    })
  }

  const minorsOf = (id: 'Ju' | 'Sa'): BnnPeriod[] => {
    const spans = spansFor[id] ?? []
    let idx = 0
    return spans.flatMap((major) => minorSpans(id, major).map((span) => {
      idx += 1
      const ahead = [1, 2, 3, 4, 5].map((n) => bnnSignFrom(span.sign, 1 + n))
      return period(id, 'minor', idx, span, ahead)
    }))
  }
  const jupiterYears = minorsOf('Ju')
  const saturnMinors = minorsOf('Sa')

  // Exchanges, real and imaginary.
  const exchanges: BnnExchange[] = []
  const agesOver = (sign: Rashi): BnnExchange['ages'] => {
    const out: BnnExchange['ages'] = []
    for (const id of ['Ju', 'Sa'] as const) {
      for (const s of spansFor[id] ?? []) if (s.sign === sign) out.push({ from: round1(s.from), to: round1(s.to), by: id })
    }
    return out.sort((a, b) => a.from - b.from)
  }
  for (const p of all) {
    if (NODES.has(p.id)) continue
    const lord = LORD[p.rashi]
    if (lord === p.id) continue
    const lordP = byId(lord)
    if (!lordP) continue
    const own = OWN[p.id] ?? []
    if (own.includes(lordP.rashi)) {
      if (ALL.indexOf(p.id) < ALL.indexOf(lord)) {
        exchanges.push({
          kind: 'real',
          planet: p.id,
          partner: lord,
          sign: lordP.rashi,
          tone: bnnRelation(p.id, lord) === 'enemy' ? 'hard' : 'good',
          ages: [],
          text: nFill(lang,
            '{a} and {b} exchange signs. The first half of life gives the results of their birth signs; the second half gives the results of the exchanged signs.',
            '{a} और {b} में राशि परिवर्तन है। जीवन का पहला आधा उनकी जन्म राशियों का फल देता है, दूसरा आधा बदली हुई राशियों का।',
            { a: nG(p.id, lang), b: nG(lord, lang) }),
        })
      }
      continue
    }
    for (const sign of own) {
      const tone: BnnTone = EXALT[lord] === sign || OWN[lord]?.includes(sign) ? 'good' : DEBIL[lord] === sign ? 'hard' : bnnRelation(lord, LORD[sign]) === 'enemy' ? 'hard' : 'mixed'
      const ages = agesOver(sign)
      const state = EXALT[lord] === sign
        ? nSay(lang, 'exalted there', 'वहाँ उच्च')
        : DEBIL[lord] === sign
          ? nSay(lang, 'debilitated there', 'वहाँ नीच')
          : OWN[lord]?.includes(sign) ? nSay(lang, 'in its own sign there', 'वहाँ अपनी राशि में') : nSay(lang, 'a guest there', 'वहाँ अतिथि')
      const when = ages.length
        ? ages.slice(0, 4).map((a) => `${nG(a.by, lang)} ${age(a.from, lang)}–${age(a.to, lang)}`).join(', ')
        : nSay(lang, 'no progression lands on it within the reading', 'पढ़ाई की अवधि में कोई प्रगति उस पर नहीं पड़ती')
      exchanges.push({
        kind: 'imaginary',
        planet: p.id,
        partner: lord,
        sign,
        tone,
        ages,
        text: nFill(lang,
          '{p} sits in {lord}’s sign, so imagine {lord} in {sign}, {state}. Its results ({k}) show when Jupiter or Saturn progress over {sign}: {when}.',
          '{p} {lord} की राशि में है, इसलिए {lord} को {sign} में मानें, {state}। इसके फल ({k}) तब दिखते हैं जब गुरु या शनि {sign} पर आगे बढ़ते हैं: {when}।',
          { p: nG(p.id, lang), lord: nG(lord, lang), sign: nR(sign, lang), state, k: kw(lord, lang), when }),
      })
    }
  }

  // Rahu–Ketu axis.
  const axis = (() => {
    const out = { rahuSide: [] as BnnGraha[], ketuSide: [] as BnnGraha[], onAxis: [] as BnnGraha[], lines: [] as string[] }
    if (!ra || !ke) return out
    for (const p of all) {
      if (NODES.has(p.id)) continue
      if (p.rashi === ra.rashi || p.rashi === ke.rashi) { out.onAxis.push(p.id); continue }
      const fromRahu = bnnHouseOf(ra.rashi, p.rashi)
      const toKetu = bnnHouseOf(ra.rashi, ke.rashi)
      if (fromRahu < toKetu) out.rahuSide.push(p.id)
      else out.ketuSide.push(p.id)
    }
    const side = out.rahuSide.length >= 5 ? out.rahuSide : out.ketuSide.length >= 5 ? out.ketuSide : null
    if (side) {
      out.lines.push(nFill(lang,
        'Most planets ({names}) sit on one side of the Rahu–Ketu axis. Expect a hard stretch to begin around the 48th year, on the matters of these planets.',
        'अधिकतर ग्रह ({names}) राहु-केतु अक्ष के एक ओर बैठे हैं। लगभग 48वें वर्ष के आसपास इन ग्रहों के विषयों में कठिन दौर शुरू होने की आशंका है।',
        { names: names(side, lang) }))
    } else {
      out.lines.push(nSay(lang,
        'The planets are spread on both sides of the Rahu–Ketu axis. The 48th-year pressure does not apply.',
        'ग्रह राहु-केतु अक्ष के दोनों ओर फैले हैं। 48वें वर्ष का दबाव लागू नहीं होता।'))
    }
    const withRahu = all.filter((p) => !NODES.has(p.id) && p.rashi === ra.rashi).map((p) => p.id)
    if (withRahu.length) {
      out.lines.push(nFill(lang,
        withRahu.length === 1 ? 'Rahu sits with {names}. Its pressure on it tends to show between ages 36 and 48.' : 'Rahu sits with {names}. Its pressure on them tends to show between ages 36 and 48.',
        'राहु {names} के साथ बैठा है। उन पर इसका दबाव प्रायः 36 से 48 वर्ष की आयु में दिखता है।',
        { names: names(withRahu, lang) }))
    }
    return out
  })()

  // Mars, Saturn and Jupiter decide how the life runs.
  const keyTrio = (['Ma', 'Sa', 'Ju'] as const).map((id) => {
    const p = planet(id)
    if (!p) return ''
    const role = id === 'Ma' ? nSay(lang, 'the body', 'शरीर') : id === 'Sa' ? nSay(lang, 'karma', 'कर्म') : nSay(lang, 'the native', 'जातक')
    const word = p.strength === 'strong' ? nSay(lang, 'strong', 'बलवान') : p.strength === 'weak' ? nSay(lang, 'weak', 'निर्बल') : nSay(lang, 'mixed', 'मिश्रित')
    return nFill(lang, '{p} ({role}) is {word}.', '{p} ({role}) {word} है।', { p: nG(id, lang), role, word })
  }).filter(Boolean)

  // Karaka lenses: each karaka read as its own lagna.
  const karakaDefs: { id: BnnKarakaReading['id']; graha: BnnGraha; en: string; hi: string }[] = [
    { id: 'self', graha: 'Ju', en: 'The native', hi: 'जातक' },
    { id: 'spouse', graha: female ? 'Ma' : 'Ve', en: female ? 'Husband' : 'Wife', hi: female ? 'पति' : 'पत्नी' },
    { id: 'father', graha: 'Su', en: 'Father', hi: 'पिता' },
    { id: 'mother', graha: 'Mo', en: 'Mother', hi: 'माता' },
    { id: 'career', graha: 'Sa', en: 'Career and karma', hi: 'करियर और कर्म' },
    { id: 'siblings', graha: 'Ma', en: 'Brothers', hi: 'भाई' },
    { id: 'education', graha: 'Me', en: 'Education', hi: 'शिक्षा' },
    { id: 'wealth', graha: 'Ve', en: 'Money and property', hi: 'धन और संपत्ति' },
  ]
  const karakas: BnnKarakaReading[] = karakaDefs.flatMap((def) => {
    const p = planet(def.graha)
    const pos = byId(def.graha)
    if (!p || !pos) return []
    const out: string[] = []
    out.push(nFill(lang,
      '{g} is the karaka. Put it in the first place and read the chart from {sign}.',
      '{g} कारक है। इसे पहले स्थान पर रखकर {sign} से कुंडली पढ़ें।',
      { g: nG(def.graha, lang), sign: nR(pos.rashi, lang) }))
    if (p.hemmed === 'enemies') out.push(nSay(lang, 'The karaka is hemmed between enemies, so this relation or matter suffers.', 'कारक शत्रुओं के बीच घिरा है, इसलिए यह संबंध या विषय कष्ट पाता है।'))
    if (p.alone) out.push(nSay(lang, 'The karaka stands alone with no support around it. It gains strength only when a progression brings a friend.', 'कारक अकेला है, आसपास कोई सहारा नहीं। बल तभी मिलता है जब प्रगति किसी मित्र को लाती है।'))
    const combo = comboLines(def.graha, p.combination, lang)
    out.push(...combo.lines.slice(0, 4))
    const seventh = inSign(all, bnnSignFrom(pos.rashi, 7), def.graha)
    if (seventh.length && (def.id === 'self' || def.id === 'father' || def.id === 'mother' || def.id === 'siblings')) {
      out.push(nFill(lang, 'Seventh from the karaka: {names}. This colours the partner of this person.', 'कारक से सातवें: {names}। यह इस व्यक्ति के जीवनसाथी का रंग बताता है।', { names: names(seventh, lang) }))
    }
    if (def.id === 'spouse' && def.graha === 'Ve' && pos.rashi === 4) {
      out.push(nSay(lang, 'Venus in Cancer is hard for married life: Mars, the other marriage planet, is debilitated in this sign.', 'कर्क में शुक्र वैवाहिक जीवन के लिए कठिन है: विवाह का दूसरा ग्रह मंगल इसी राशि में नीच होता है।'))
    }
    const hardSide = p.strength === 'weak' || combo.tone === 'hard' || p.hemmed === 'enemies'
    const tone: BnnTone = hardSide ? (p.strength === 'strong' ? 'mixed' : 'hard') : p.strength === 'strong' ? 'good' : 'mixed'
    return [{ id: def.id, graha: def.graha, title: nSay(lang, def.en, def.hi), tone, lines: out }]
  })

  // Before birth: Jupiter walked back a sign a year.
  const beforeBirth: string[] = []
  if (ju) {
    for (let n = 1; n <= 3; n++) {
      const sign = bnnSignFrom(ju.rashi, 13 - n)
      const met = inSign(all, sign, 'Ju')
      beforeBirth.push(met.length
        ? nFill(lang, n === 1 ? 'A year before birth Jupiter stood in {sign} with {names}: {k} filled the family’s life then.' : '{n} years before birth Jupiter stood in {sign} with {names}: {k} filled the family’s life then.', 'जन्म से {n} वर्ष पहले गुरु {sign} में {names} के साथ था: तब परिवार के जीवन में {k} रहे।', { n, sign: nR(sign, lang), names: names(met, lang), k: met.map((m) => kw(m, lang)).join('; ') })
        : nFill(lang, n === 1 ? 'A year before birth Jupiter stood in an empty {sign}.' : '{n} years before birth Jupiter stood in an empty {sign}.', 'जन्म से {n} वर्ष पहले गुरु खाली {sign} में था।', { n, sign: nR(sign, lang) }))
    }
  }

  // Verdict.
  const nowJu = progressions.find((t) => t.planet === 'Ju')?.majors.find((m) => m.now)
  const nowSa = progressions.find((t) => t.planet === 'Sa')?.majors.find((m) => m.now)
  const nowYear = jupiterYears.find((m) => m.now)
  const verdictParts: string[] = []
  if (nowJu) {
    verdictParts.push(nFill(lang,
      'Jupiter now progresses through {sign} (ages {a}–{b}).',
      'गुरु अभी {sign} से आगे बढ़ रहा है ({a}–{b} आयु)।',
      { sign: nR(nowJu.sign, lang), a: round1(nowJu.fromAge), b: round1(nowJu.toAge) }))
  }
  if (nowSa) verdictParts.push(nFill(lang, 'Saturn holds {sign}.', 'शनि {sign} में है।', { sign: nR(nowSa.sign, lang) }))
  if (nowYear) {
    verdictParts.push(nowYear.meets.length
      ? nFill(lang, 'This year Jupiter meets {names} in {sign}.', 'इस वर्ष गुरु {sign} में {names} से मिलता है।', { names: names(nowYear.meets, lang), sign: nR(nowYear.sign, lang) })
      : nFill(lang, 'This year Jupiter’s minor step is in {sign}.', 'इस वर्ष गुरु का लघु चरण {sign} में है।', { sign: nR(nowYear.sign, lang) }))
  }
  if (verdictParts.length === 0) {
    verdictParts.push(nSay(lang, 'The chart is read without the lagna, from directions, karakas and progressions.', 'कुंडली लग्न के बिना, दिशाओं, कारकों और प्रगति से पढ़ी जाती है।'))
  }
  const verdictTone: BnnTone = nowYear?.tone ?? nowJu?.tone ?? 'mixed'

  const method = [
    nSay(lang, 'Fire signs (Aries, Leo, Sagittarius) are East, earth signs South, air signs West and water signs North. East faces West and North faces South.', 'अग्नि राशियाँ (मेष, सिंह, धनु) पूर्व, पृथ्वी राशियाँ दक्षिण, वायु राशियाँ पश्चिम और जल राशियाँ उत्तर हैं। पूर्व के सामने पश्चिम और उत्तर के सामने दक्षिण है।'),
    nSay(lang, 'Planets in signs 1, 5 and 9 from each other combine in full. The 7th, the facing direction, also combines. These four make the result.', 'एक-दूसरे से पहली, पाँचवीं और नौवीं राशि के ग्रह पूरा जुड़ते हैं। सातवीं, यानी सामने की दिशा, भी जुड़ती है। ये चार फल बनाते हैं।'),
    nSay(lang, 'The 3rd and 11th give support and strength. The 2nd shows how the result unfolds; the 12th shows the past behind it.', 'तीसरी और ग्यारहवीं सहारा और बल देती हैं। दूसरी बताती है फल कैसे आगे बढ़ता है; बारहवीं बताती है उसके पीछे का अतीत।'),
    nSay(lang, 'Order matters. Planets on a line are read by degree, and the planet you start from changes the story.', 'क्रम मायने रखता है। एक रेखा के ग्रह अंश के क्रम से पढ़े जाते हैं, और जिस ग्रह से शुरू करें उससे कहानी बदलती है।'),
    nSay(lang, 'A retrograde planet also combines from the previous sign. Rahu and Ketu are never moved back.', 'वक्री ग्रह पिछली राशि से भी जुड़ता है। राहु और केतु कभी पीछे नहीं खिसकाए जाते।'),
    nSay(lang, 'Strength: own sign, exaltation and a friend’s sign make a planet strong; debilitation, an enemy’s sign and combustion make it weak. A planet alone, or hemmed between enemies, loses support.', 'बल: अपनी राशि, उच्च और मित्र की राशि ग्रह को बलवान बनाती है; नीच, शत्रु की राशि और अस्त होना निर्बल बनाते हैं। अकेला या शत्रुओं के बीच घिरा ग्रह सहारा खो देता है।'),
    nSay(lang, 'Progression: Jupiter takes about 11.86 years a sign, Saturn 29.46 and Rahu–Ketu 18.55 moving backward. The birth sign gets only the balance left by degree. Each major step splits into twelve minor steps, one sign each.', 'प्रगति: गुरु एक राशि में लगभग 11.86 वर्ष, शनि 29.46 और राहु-केतु 18.55 वर्ष उल्टा चलते हुए लेते हैं। जन्म राशि को अंश के हिसाब से केवल शेष समय मिलता है। हर बड़ा चरण बारह लघु चरणों में बँटता है, हर एक राशि का।'),
    nSay(lang, 'The Sun and the Moon never progress. When a major step promises an event, the minor step that repeats the same combination times it.', 'सूर्य और चंद्र कभी आगे नहीं बढ़ते। जब बड़ा चरण किसी घटना का वादा करता है, तो वही योग दोहराने वाला लघु चरण उसका समय बताता है।'),
  ]

  return {
    note: nSay(lang,
      'Bhrigu Nandi Nadi reads the chart without the lagna. The directions, the karakas and the progressions of Jupiter, Saturn, Rahu and Ketu carry the reading.',
      'भृगु नंदी नाड़ी कुंडली को लग्न के बिना पढ़ती है। दिशाएँ, कारक और गुरु, शनि, राहु व केतु की प्रगति पढ़ाई का भार उठाते हैं।'),
    verdict: verdictParts.join(' '),
    tone: verdictTone,
    directions,
    lines,
    planets,
    karakas,
    exchanges,
    axis,
    keyTrio,
    progressions,
    jupiterYears,
    saturnMinors,
    beforeBirth,
    currentAge: currentAge == null ? null : round1(currentAge),
    method,
  }
}

/** Read straight from a calculated chart. */
export function readBnnFromChart(
  chart: { grahas: readonly { id: GrahaId; rashi: Rashi; degree: number; isRetro: boolean; isCombust: boolean }[]; meta: { birthDate: string; gender?: string } },
  lang?: EngineLang,
  now?: Date,
  rules?: BnnRuleOptions,
): BnnReading {
  return readBnn({
    grahas: chart.grahas.filter((g) => (ALL as readonly string[]).includes(g.id)).map((g) => ({
      id: g.id, rashi: g.rashi, degree: g.degree, isRetro: g.isRetro, isCombust: g.isCombust,
    })),
    birthDate: String(chart.meta.birthDate).slice(0, 10),
    gender: chart.meta.gender,
    lang,
    now,
    rules,
  })
}

/** Sign label helper for the UI. */
export function bnnOrdinal(n: number, lang?: EngineLang): string {
  return nOrd(n, lang)
}

// ── Shared helpers for the advanced readers ──────────────────

export const BNN_LORD = LORD
export const BNN_OWN = OWN
export const BNN_EXALT = EXALT
export const BNN_DEBIL = DEBIL

export function bnnPairLine(ref: BnnGraha, other: BnnGraha, lang?: EngineLang): { tone: BnnTone; text: string } {
  return pairLine(ref, other, nLang(lang))
}

export function bnnKarakaWords(id: BnnGraha, lang?: EngineLang): string {
  return kw(id, nLang(lang))
}
