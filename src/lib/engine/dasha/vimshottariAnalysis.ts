// ─────────────────────────────────────────────────────────────
//  src/lib/engine/dasha/vimshottariAnalysis.ts
//  Chart-conditioned Vimshottari period flags (Chidra / Rikta / Arishta …)
//  Educational overlays — never imply death timing.
// ─────────────────────────────────────────────────────────────

import type {
  AshtakavargaResult,
  DashaNode,
  GrahaData,
  GrahaId,
  Rashi,
  ShadbalaResult,
} from '@/types/astrology'
import { GRAHA_NAMES, NAKSHATRA_LORDS } from '@/types/astrology'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { VIM_HOUSE_THEME_HI, VIM_INSIGHT_HI, VIM_TONE_HI } from '@/lib/engine/locale/vimshottari.hi'
import {
  DIGNITY_HI,
  KARAKA_NAME_HI,
  LAGNA_SPECIAL_HI,
  LAGNA_SPECIAL_PREFIX_HI,
  MARAKA_NOTE_HI,
  SHADBALA_BAND_HI,
  VIM_CHARA_HI,
  VIM_D9_HI,
  VIM_DISPOSITOR_HI,
  VIM_FLAG_HI,
  VIM_LAYER_HI,
  VIM_LIFE_AREA_HI,
  VIM_RELATION_HI,
  VIM_SUMMARY_HI,
  YOGAKARAKA_NOTE_HI,
} from '@/lib/engine/locale/vimshottariAnalysis.hi'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { getMarakaLords } from '@/lib/engine/marakaBadhaka'
import { DASHA_SEQUENCE } from '@/lib/engine/dasha/vimshottari'
import { KARAKA_DESCRIPTIONS, type KarakaRole8 } from '@/lib/engine/karakas'
import { getMarakaBadhakaFlags } from '@/lib/engine/marakaBadhaka'
import { estimateDashaResultPercent } from '@/lib/engine/ashtakavargaInsights'
import {
  getLagnaDashaProfile,
  getYogakaraka,
  isYogakarakaLord,
} from '@/lib/engine/dasha/yogakaraka'
import {
  getVimshottariAntarHint,
  getVimshottariInterpretation,
} from '@/lib/engine/dasha/vimshottariInterpretations'
import { collectClassicalDashaRules } from '@/lib/engine/dasha/vimshottariClassicalRules'
import {
  DEBILITATION_SIGN,
  EXALTATION_DEGREE,
  EXALTATION_SIGN,
} from '@/lib/engine/dignity'

export type MdAdRelationKind =
  | 'conjoined'
  | 'opposing'
  | 'shadashtaka'
  | 'dwirdwadasa'
  | 'trikona'
  | 'kendra'
  | 'upachaya'
  | null

export interface MdAdRelation {
  kind: MdAdRelationKind
  /** Sign count from MD lord to AD lord (1 = same sign) */
  signCount: number
  label: string
  tone: 'supportive' | 'challenging' | 'mixed' | 'neutral'
}

export interface VimshottariFlag {
  id: string
  label: string
  tone: 'supportive' | 'caution' | 'mixed' | 'neutral'
  detail: string
  /** Graha ids the flag is about, when it concerns specific running lords. */
  planets?: GrahaId[]
}

export type ArohiniKind = 'arohini' | 'avarohini' | null

export interface VimshottariLordSnapshot {
  lord: GrahaId
  house: number | null
  /** Bhava numbers (1–12) this graha lords from the lagna */
  housesRuled: number[]
  dignity: string | null
  /** Dignity in Navamsha (D9) when available */
  d9Dignity: string | null
  /** Whole-sign house of the lord in D9 from D9 lagna proxy (D1 lagna used for house count) */
  d9House: number | null
  /** Same rashi in D1 and D9 */
  isVargottama: boolean
  isRetro: boolean
  isGandantaEdge: boolean
  shadbalaRatio: number | null
  /** Total Shadbala in rupas, and the BPHS minimum for this graha. */
  shadbalaRupas?: number | null
  shadbalaRequired?: number | null
  shadbalaBand: string | null
  bavBindus: number | null
  savBindus: number | null
  resultPercent: number | null
  isMaraka: boolean
  marakaCancelled: boolean
  isYogakaraka: boolean
  /** Approaching exaltation / debilitation peak within that sign */
  arohiniKind: ArohiniKind
  /** Chara karaka role when assigned (AK, AmK, DK, …) */
  charaKaraka: string | null
}

export interface DispositorLink {
  lord: GrahaId
  role: 'period' | 'sign' | 'nakshatra'
  label: string
}

export interface DispositorChain {
  links: DispositorLink[]
  /** Plain-language delivery chain */
  summary: string
}

export type LifeAreaId =
  | 'career'
  | 'money'
  | 'home'
  | 'relationship'
  | 'health'
  | 'learning'

export interface LifeAreaActivation {
  id: LifeAreaId
  label: string
  /** Houses that feed this area */
  houses: number[]
  /** How strongly MD/AD activate this area */
  strength: 'high' | 'medium' | 'low' | 'quiet'
  note: string
}

export interface VimshottariLifeAreaMap {
  areas: LifeAreaActivation[]
  /** One-line “activated now” */
  headline: string
}

export interface VimshottariCrispInsight {
  /** Overall tone label for UI */
  toneLabel: 'Favorable stretch' | 'Mixed period' | 'Challenging stretch'
  /** One-line: what to expect now */
  headline: string
  /** 2–3 crisp “what happens” bullets */
  bullets: string[]
  /** Soft watch-out (optional) */
  watch: string | null
  /** Display text for toneLabel; set only for non-English output. Compare on toneLabel. */
  toneText?: string
}

export interface VimshottariPeriodAnalysis {
  mahadasha: VimshottariLordSnapshot
  antardasha: VimshottariLordSnapshot | null
  pratyantardasha: VimshottariLordSnapshot | null
  relation: MdAdRelation | null
  flags: VimshottariFlag[]
  /** Soft mix — never 100/0; always sums to 100 */
  favorableShare: number
  challengingShare: number
  neutralShare: number
  yogakarakaNote: string
  /** Lagna-specific special note */
  lagnaSpecialNote: string
  marakaNote: string
  /** Technical summary (flags) — prefer `insight` for UI */
  summary: string
  /** Plain-language “what happens in this dasha” */
  insight: VimshottariCrispInsight
  /** Life-area activation from MD/AD houses */
  lifeAreas: VimshottariLifeAreaMap
  /** Short D9 delivery note when navamsha data present */
  d9Note: string | null
  /** Sign → nakshatra dispositor chains for MD (and AD when present) */
  dispositorChains: {
    mahadasha: DispositorChain
    antardasha: DispositorChain | null
  }
  /** Chara-karaka overlap note for period lords */
  charaKarakaNote: string | null
}

export interface AnalyzeVimshottariInput {
  nodes: DashaNode[]
  ascRashi: Rashi
  grahas: GrahaData[]
  shadbala?: ShadbalaResult | null
  ashtakavarga?: AshtakavargaResult | null
  /** D9 grahas when available */
  navamshaGrahas?: GrahaData[] | null
  /** Language of the plain-language insight (default English). */
  lang?: EngineLang
}

/** Whole-sign SIGN_LORDS — same table as marakaBadhaka (client-safe). */
const SIGN_LORDS: Record<number, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

function wholeSignHouse(planetRashi: number, ascRashi: number): number {
  return ((planetRashi - ascRashi + 12) % 12) + 1
}

function wholeSignHouseSign(ascRashi: Rashi, house: number): Rashi {
  return (((ascRashi - 1 + house - 1) % 12) + 1) as Rashi
}

function houseLord(ascRashi: Rashi, house: number): GrahaId {
  return SIGN_LORDS[wholeSignHouseSign(ascRashi, house)]
}

/** Which bhavas (1–12) a graha lords from this lagna. */
export function housesRuledBy(ascRashi: Rashi, grahaId: string): number[] {
  const out: number[] = []
  for (let h = 1; h <= 12; h++) {
    if (houseLord(ascRashi, h) === grahaId) out.push(h)
  }
  return out
}

/** Sign-count from A to B: 1 = same sign … 12 = 12th from A. */
export function signCount(fromRashi: number, toRashi: number): number {
  return ((toRashi - fromRashi + 12) % 12) + 1
}

export function relationFromSignCount(diff: number): MdAdRelation {
  if (diff === 1) {
    return { kind: 'conjoined', signCount: diff, label: 'Conjoined (1/1)', tone: 'mixed' }
  }
  if (diff === 7) {
    return { kind: 'opposing', signCount: diff, label: 'Opposing (1/7)', tone: 'mixed' }
  }
  if (diff === 6 || diff === 8) {
    return { kind: 'shadashtaka', signCount: diff, label: 'Challenging (6/8 Shadashtaka)', tone: 'challenging' }
  }
  if (diff === 2 || diff === 12) {
    return { kind: 'dwirdwadasa', signCount: diff, label: 'Adjustment (2/12 Dwir-dwadasa)', tone: 'challenging' }
  }
  if (diff === 5 || diff === 9) {
    return { kind: 'trikona', signCount: diff, label: 'Supportive (5/9 Trikona)', tone: 'supportive' }
  }
  if (diff === 4 || diff === 10) {
    return { kind: 'kendra', signCount: diff, label: 'Functional (4/10 Kendra)', tone: 'supportive' }
  }
  if (diff === 3 || diff === 11) {
    return { kind: 'upachaya', signCount: diff, label: 'Growth (3/11 Upachaya)', tone: 'mixed' }
  }
  return { kind: null, signCount: diff, label: 'Unclassified', tone: 'neutral' }
}

/** Degree-edge incomplete results (0–2° or 28–30°) or classical gandanta flag. */
export function isGandantaEdge(g: GrahaData | undefined): boolean {
  if (!g) return false
  if (g.gandanta?.isGandanta) return true
  const deg = g.degree
  return deg < 2 || deg >= 28
}

/**
 * Arohini = ascending: moving from the debilitation point toward the exaltation point.
 * Avarohini = descending: moving from the exaltation point toward the debilitation point.
 * Only flagged inside the exaltation or debilitation sign, up to 5° past the peak.
 * The debilitation point has the same degree-in-sign as the exaltation point
 * (Moon: 3° Taurus / 3° Scorpio), so Moon at 3°09' Scorpio has just passed it: arohini.
 * Nodes (Ra/Ke) without exact exaltation degrees are skipped.
 */
export function arohiniKindForGraha(g: GrahaData | undefined): ArohiniKind {
  if (!g) return null
  const exaltSign = EXALTATION_SIGN[g.id]
  const debilSign = DEBILITATION_SIGN[g.id]
  const peak = EXALTATION_DEGREE[g.id as GrahaId]
  if (peak == null) return null

  if (g.degree > peak + 5) return null
  if (exaltSign != null && g.rashi === exaltSign) {
    // Before the exaltation point it is still rising; past it, it has begun to descend.
    return g.degree <= peak ? 'arohini' : 'avarohini'
  }
  if (debilSign != null && g.rashi === debilSign) {
    // Before the debilitation point it is still falling; past it, it is rising again.
    return g.degree < peak ? 'avarohini' : 'arohini'
  }
  return null
}

/** "8.87 of 7.00 rupas (127%)": rupas against the BPHS minimum, never a bare ratio. */
export function shadbalaRupaText(
  s: { shadbalaRatio: number | null; shadbalaRupas?: number | null; shadbalaRequired?: number | null },
  lang: 'en' | 'hi' = 'en',
): string {
  if (s.shadbalaRupas != null && s.shadbalaRequired != null && s.shadbalaRequired > 0) {
    const pct = Math.round((s.shadbalaRupas / s.shadbalaRequired) * 100)
    return lang === 'hi'
      ? `${s.shadbalaRupas.toFixed(2)} / ${s.shadbalaRequired.toFixed(2)} रूप (${pct}%)`
      : `${s.shadbalaRupas.toFixed(2)} of ${s.shadbalaRequired.toFixed(2)} rupas (${pct}%)`
  }
  if (s.shadbalaRatio == null) return ''
  const pct = Math.round(s.shadbalaRatio * 100)
  return lang === 'hi' ? `न्यूनतम का ${pct}%` : `${pct}% of the minimum`
}

/** 1 → "1st", 3 → "3rd", 11 → "11th". */
function ordinalEn(n: number): string {
  const t = n % 100
  if (t >= 11 && t <= 13) return `${n}th`
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`
}

/** Antar index within a mahadasha (0 = first = MD lord, 8 = last). */
export function antardashaIndexInMaha(mahaLord: string, antarLord: string): number {
  const seq = DASHA_SEQUENCE as readonly string[]
  const mahaIdx = seq.indexOf(mahaLord)
  const antarIdx = seq.indexOf(antarLord)
  if (mahaIdx < 0 || antarIdx < 0) return -1
  return (antarIdx - mahaIdx + 9) % 9
}

export function isChidraAntardasha(mahaLord: string, antarLord: string): {
  isChidra: boolean
  phase: 'beginning' | 'end' | null
} {
  const idx = antardashaIndexInMaha(mahaLord, antarLord)
  if (idx === 0) return { isChidra: true, phase: 'beginning' }
  if (idx === 8) return { isChidra: true, phase: 'end' }
  return { isChidra: false, phase: null }
}

/**
 * 0-based index of current mahadasha among the level-1 nodes that cover the life
 * (birth MD = 0). 3rd / 5th / 7th → indices 2, 4, 6.
 */
export function mahadashaSequenceIndex(nodes: DashaNode[], currentMahaLord: string): number {
  const level1 = nodes.filter(n => n.level === 1 || n.level === undefined)
  const idx = level1.findIndex(n => n.lord === currentMahaLord && n.isCurrent)
  if (idx >= 0) return idx
  return level1.findIndex(n => n.lord === currentMahaLord)
}

export function isProblematicSequenceIndex(index: number): boolean {
  return index === 2 || index === 4 || index === 6
}

function findGraha(grahas: GrahaData[], id: string): GrahaData | undefined {
  return grahas.find(g => g.id === id)
}

function bavInOccupiedSign(
  ashtakavarga: AshtakavargaResult | null | undefined,
  lord: string,
  rashi: number | undefined,
): number | null {
  if (!ashtakavarga?.bav || rashi == null) return null
  const row = ashtakavarga.bav[lord]
  if (!row?.bindus) return null
  return row.bindus[rashi - 1] ?? null
}

function savInHouse(
  ashtakavarga: AshtakavargaResult | null | undefined,
  house: number | null,
  ascRashi: Rashi,
): number | null {
  if (!ashtakavarga?.sav || house == null) return null
  const sign = ((ascRashi - 1 + house - 1) % 12) + 1
  return ashtakavarga.sav[sign - 1] ?? null
}

function lordSnapshot(
  lord: string,
  ascRashi: Rashi,
  grahas: GrahaData[],
  shadbala: ShadbalaResult | null | undefined,
  ashtakavarga: AshtakavargaResult | null | undefined,
  navamshaGrahas?: GrahaData[] | null,
): VimshottariLordSnapshot {
  const g = findGraha(grahas, lord)
  const d9 = navamshaGrahas?.length ? findGraha(navamshaGrahas, lord) : undefined
  const house = g ? wholeSignHouse(g.rashi, ascRashi) : null
  const d9House = d9 ? wholeSignHouse(d9.rashi, ascRashi) : null
  const mb = getMarakaBadhakaFlags(ascRashi, lord)
  const sb = shadbala?.planets?.[lord]
  const bav = bavInOccupiedSign(ashtakavarga, lord, g?.rashi)
  const sav = savInHouse(ashtakavarga, house, ascRashi)
  return {
    lord: lord as GrahaId,
    house,
    housesRuled: housesRuledBy(ascRashi, lord),
    dignity: g?.dignity ?? null,
    d9Dignity: d9?.dignity ?? null,
    d9House,
    isVargottama: !!(g && d9 && g.rashi === d9.rashi),
    isRetro: g?.isRetro ?? false,
    isGandantaEdge: isGandantaEdge(g),
    shadbalaRatio: sb?.ratio ?? null,
    shadbalaRupas: typeof sb?.total === 'number' ? sb.total : null,
    shadbalaRequired: typeof sb?.required === 'number' ? sb.required : null,
    shadbalaBand: sb?.qualityBand ?? (sb ? (sb.isStrong ? 'strong' : 'weak') : null),
    bavBindus: bav,
    savBindus: sav,
    resultPercent: sav != null ? estimateDashaResultPercent(sav) : null,
    isMaraka: mb.isMaraka,
    marakaCancelled: mb.marakaCancelledByTrikona,
    isYogakaraka: isYogakarakaLord(ascRashi, lord),
    arohiniKind: arohiniKindForGraha(g),
    charaKaraka: g?.charaKaraka ?? null,
  }
}

/**
 * Classical delivery chain: period lord → sign dispositor → nakshatra lord.
 */
export function buildDispositorChain(
  lord: string,
  grahas: GrahaData[],
  lang: EngineLang = 'en',
): DispositorChain {
  if (lang === 'hi') return buildDispositorChainHi(lord, grahas)
  const g = findGraha(grahas, lord)
  const periodName = GRAHA_NAMES[lord as GrahaId] ?? lord
  const links: DispositorLink[] = [
    { lord: lord as GrahaId, role: 'period', label: `${periodName} (period lord)` },
  ]

  if (g) {
    const signLord = SIGN_LORDS[g.rashi]
    if (signLord) {
      const signName = GRAHA_NAMES[signLord] ?? signLord
      links.push({
        lord: signLord,
        role: 'sign',
        label: `${signName} (sign lord of ${periodName})`,
      })
    }
    const nakLord = NAKSHATRA_LORDS[g.nakshatraIndex] as GrahaId | undefined
    if (nakLord) {
      const nakName = GRAHA_NAMES[nakLord] ?? nakLord
      links.push({
        lord: nakLord,
        role: 'nakshatra',
        label: `${nakName} (nakshatra lord)`,
      })
    }
  }

  const summary = links.length >= 3
    ? `${links[0].lord} → ${links[1].lord} → ${links[2].lord}: the fruit often arrives through the lords of the sign and the star.`
    : `The dispositor chain for ${periodName} is incomplete. Placement data is missing.`

  return { links, summary }
}

function hiName(id: string): string {
  return GRAHA_HI[id as GrahaId] ?? id
}

function buildDispositorChainHi(lord: string, grahas: GrahaData[]): DispositorChain {
  const T = VIM_DISPOSITOR_HI
  const g = findGraha(grahas, lord)
  const periodName = hiName(lord)
  const links: DispositorLink[] = [
    { lord: lord as GrahaId, role: 'period', label: fill(T.period, { name: periodName }) },
  ]
  if (g) {
    const signLord = SIGN_LORDS[g.rashi]
    if (signLord) {
      links.push({ lord: signLord, role: 'sign', label: fill(T.sign, { name: hiName(signLord), period: periodName }) })
    }
    const nakLord = NAKSHATRA_LORDS[g.nakshatraIndex] as GrahaId | undefined
    if (nakLord) {
      links.push({ lord: nakLord, role: 'nakshatra', label: fill(T.nakshatra, { name: hiName(nakLord) }) })
    }
  }
  const summary = links.length >= 3
    ? fill(T.summary, { a: hiName(links[0].lord), b: hiName(links[1].lord), c: hiName(links[2].lord) })
    : fill(T.incomplete, { name: periodName })
  return { links, summary }
}

function buildCharaKarakaNoteHi(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
): string | null {
  const parts: string[] = []
  const describe = (snap: VimshottariLordSnapshot, layer: 'MD' | 'AD') => {
    const role = snap.charaKaraka
    if (!role) return
    const tpl = role === 'AK' || role === 'AmK' || role === 'DK' ? VIM_CHARA_HI[role] : VIM_CHARA_HI.other
    parts.push(fill(tpl, { layer: VIM_LAYER_HI[layer], role: KARAKA_NAME_HI[role] ?? role }))
  }
  describe(mahadasha, 'MD')
  if (antardasha) describe(antardasha, 'AD')
  return parts.length ? parts.slice(0, 2).join(' ') : null
}

function buildD9NoteHi(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
): string | null {
  const T = VIM_D9_HI
  const parts: string[] = []
  const strong = (d: string | null) => d === 'exalted' || d === 'own' || d === 'moolatrikona'
  const describe = (snap: VimshottariLordSnapshot, layer: 'MD' | 'AD') => {
    if (!snap.d9Dignity && !snap.isVargottama) return
    const v = { layer: VIM_LAYER_HI[layer], dignity: DIGNITY_HI[snap.d9Dignity ?? ''] ?? snap.d9Dignity ?? '' }
    if (snap.isVargottama) parts.push(fill(T.vargottama, v))
    if (strong(snap.d9Dignity)) parts.push(fill(T.strong, v))
    else if (snap.d9Dignity === 'debilitated' || isEnemyDignity(snap.d9Dignity)) {
      parts.push(fill(strong(snap.dignity) ? T.hollow : T.weak, v))
    }
  }
  describe(mahadasha, 'MD')
  if (antardasha) describe(antardasha, 'AD')
  return parts.length ? parts.slice(0, 2).join(' ') : null
}

function buildCharaKarakaNote(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
): string | null {
  const parts: string[] = []
  const describe = (snap: VimshottariLordSnapshot, layer: string) => {
    const role = snap.charaKaraka as KarakaRole8 | null
    if (!role) return
    const desc = KARAKA_DESCRIPTIONS[role] ?? role
    if (role === 'AK') {
      parts.push(`${layer} lord is Atmakaraka. This is timing for the soul’s purpose, and themes of identity intensify.`)
    } else if (role === 'AmK') {
      parts.push(`${layer} lord is Amatyakaraka. Timing for career and counsel is brought forward.`)
    } else if (role === 'DK') {
      parts.push(`${layer} lord is Darakaraka. Partnership and the spouse colour this stretch.`)
    } else {
      parts.push(`${layer} lord is ${role} (${desc.split('—')[0]?.trim() ?? role}).`)
    }
  }
  describe(mahadasha, 'MD')
  if (antardasha) describe(antardasha, 'AD')
  return parts.length ? parts.slice(0, 2).join(' ') : null
}

const LIFE_AREA_DEFS: Array<{
  id: LifeAreaId
  label: string
  houses: number[]
}> = [
  { id: 'career', label: 'Career', houses: [10, 6] },
  { id: 'money', label: 'Money', houses: [2, 11] },
  { id: 'home', label: 'Home', houses: [4, 12] },
  { id: 'relationship', label: 'Relationship', houses: [7, 5] },
  { id: 'health', label: 'Health', houses: [1, 6, 8] },
  { id: 'learning', label: 'Learning', houses: [5, 9] },
]

/**
 * Map MD/AD owned + occupied houses onto life areas for a simple “activated now” grid.
 */
export function buildLifeAreaActivation(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
  lang: EngineLang = 'en',
): VimshottariLifeAreaMap {
  const scored = scoreLifeAreas(mahadasha, antardasha)
  if (lang === 'hi') return lifeAreasHi(scored)

  const areas: LifeAreaActivation[] = scored.map(({ def, strength, activeHouses }) => {
    const themes = activeHouses.map(h => HOUSE_THEME[h] ?? `H${h}`).join('; ')
    const note =
      strength === 'quiet'
        ? 'Quiet through this stretch. It is not a primary activation.'
        : `Active through house ${activeHouses.join(' and house ')}: ${themes}.`
    return { id: def.id, label: def.label, houses: def.houses, strength, note }
  })

  const hot = areas.filter(a => a.strength === 'high' || a.strength === 'medium')
  const headline = hot.length
    ? `Active now: ${hot.map(a => a.label).join(', ')}.`
    : 'No single area of life dominates. The houses are mixed.'

  return { areas, headline }
}

interface ScoredLifeArea {
  def: (typeof LIFE_AREA_DEFS)[number]
  strength: LifeAreaActivation['strength']
  activeHouses: number[]
}

/** Score MD/AD owned + occupied houses per life area (shared by every language). */
function scoreLifeAreas(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
): ScoredLifeArea[] {
  const scoreHouse = (h: number): number => {
    let s = 0
    if (mahadasha.housesRuled.includes(h)) s += 3
    if (mahadasha.house === h) s += 2
    if (antardasha?.housesRuled.includes(h)) s += 2
    if (antardasha?.house === h) s += 1
    return s
  }
  return LIFE_AREA_DEFS.map(def => {
    const houseScores = def.houses.map(h => ({ h, s: scoreHouse(h) }))
    const total = houseScores.reduce((a, x) => a + x.s, 0)
    const activeHouses = houseScores.filter(x => x.s > 0).map(x => x.h)
    const strength: LifeAreaActivation['strength'] =
      total >= 5 ? 'high' : total >= 3 ? 'medium' : total >= 1 ? 'low' : 'quiet'
    return { def, strength, activeHouses }
  })
}

/** Hindi life-area map: same ids, houses and strengths as English. */
function lifeAreasHi(scored: ScoredLifeArea[]): VimshottariLifeAreaMap {
  const T = VIM_LIFE_AREA_HI
  const areas: LifeAreaActivation[] = scored.map(({ def, strength, activeHouses }) => {
    const themes = activeHouses.map(h => VIM_HOUSE_THEME_HI[h] ?? fill(VIM_INSIGHT_HI.house, { n: h })).join('; ')
    const note = strength === 'quiet' ? T.quiet : fill(T.active, { houses: activeHouses.join(T.houseJoin), themes })
    return { id: def.id, label: T.labels[def.id] ?? def.label, houses: def.houses, strength, note }
  })
  const hot = areas.filter(a => a.strength === 'high' || a.strength === 'medium')
  return {
    areas,
    headline: hot.length ? fill(T.headline, { areas: hot.map(a => a.label).join(', ') }) : T.headlineNone,
  }
}

function buildD9Note(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
): string | null {
  const parts: string[] = []
  const describe = (snap: VimshottariLordSnapshot, label: string) => {
    if (!snap.d9Dignity && !snap.isVargottama) return
    if (snap.isVargottama) {
      parts.push(`${label} lord is vargottama. The promise of the rashi tends to land more fully.`)
    }
    if (snap.d9Dignity === 'exalted' || snap.d9Dignity === 'own' || snap.d9Dignity === 'moolatrikona') {
      parts.push(`${label} is strong in the navamsha (${snap.d9Dignity}). Delivery is supported even when the birth chart is mixed.`)
    } else if (snap.d9Dignity === 'debilitated' || isEnemyDignity(snap.d9Dignity)) {
      const d1Strong = snap.dignity === 'exalted' || snap.dignity === 'own' || snap.dignity === 'moolatrikona'
      parts.push(
        d1Strong
          ? `${label} is strong in the birth chart but weak in the navamsha (${snap.d9Dignity}). Results can feel hollow, or unfinished.`
          : `${label} is weak in the navamsha (${snap.d9Dignity}). Expect friction in the way results arrive.`,
      )
    }
  }
  describe(mahadasha, 'MD')
  if (antardasha) describe(antardasha, 'AD')
  return parts.length ? parts.slice(0, 2).join(' ') : null
}

function isEnemyDignity(dignity: string | null | undefined): boolean {
  return dignity === 'enemy' || dignity === 'great_enemy'
}

function isArishta(
  snap: VimshottariLordSnapshot,
  navamshaGrahas: GrahaData[] | null | undefined,
): boolean {
  if (snap.dignity === 'debilitated') return true
  if (isEnemyDignity(snap.dignity)) return true
  if (navamshaGrahas?.length) {
    const d9 = findGraha(navamshaGrahas, snap.lord)
    if (d9 && (d9.dignity === 'debilitated' || isEnemyDignity(d9.dignity))) return true
  }
  return false
}

function clampMix(fav: number, chal: number, neu: number): {
  favorableShare: number
  challengingShare: number
  neutralShare: number
} {
  // Floor each at 5, then normalize so shares always sum to 100
  let f = Math.max(5, fav)
  let c = Math.max(5, chal)
  let n = Math.max(5, neu)
  const sum = f + c + n
  f = Math.round((f / sum) * 100)
  c = Math.round((c / sum) * 100)
  n = 100 - f - c
  // Keep each at least 5 after rounding drift
  if (n < 5) {
    const deficit = 5 - n
    n = 5
    if (f >= c && f > 5 + deficit) f -= deficit
    else if (c > 5 + deficit) c -= deficit
    else {
      f = Math.max(5, f - Math.ceil(deficit / 2))
      c = 100 - f - n
    }
  }
  if (f < 5) {
    const deficit = 5 - f
    f = 5
    if (c > n && c > 5 + deficit) c -= deficit
    else n = Math.max(5, n - deficit)
    c = 100 - f - n
  }
  if (c < 5) {
    const deficit = 5 - c
    c = 5
    if (f > n && f > 5 + deficit) f -= deficit
    else n = Math.max(5, n - deficit)
    f = 100 - c - n
  }
  // Final guarantee
  const total = f + c + n
  if (total !== 100) n = 100 - f - c
  return { favorableShare: f, challengingShare: c, neutralShare: n }
}

const HOUSE_THEME: Record<number, string> = {
  1: 'self and vitality',
  2: 'wealth, family, and speech',
  3: 'effort, siblings, and short travel',
  4: 'home, mother, and peace of mind',
  5: 'creativity, romance, and children',
  6: 'work, competition, and strain on health',
  7: 'partnership and contract',
  8: 'sudden change and shared resources',
  9: 'fortune, mentors, and long journeys',
  10: 'career and public standing',
  11: 'gains, networks, and ambition',
  12: 'expense, solitude, and ties abroad',
}

function houseThemeList(houses: number[]): string {
  return houses
    .slice(0, 3)
    .map(h => HOUSE_THEME[h] ?? `H${h}`)
    .join('; ')
}

/**
 * Plain-language “what happens” copy for teaser / panel.
 * Prefer life themes over classical jargon.
 */
export function buildCrispInsight(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
  flags: VimshottariFlag[],
  mix: { favorableShare: number; challengingShare: number; neutralShare: number },
  mahaLord: string,
  antarLord: string | null,
  lang: EngineLang = 'en',
): VimshottariCrispInsight {
  if (lang === 'hi') return buildCrispInsightHi(mahadasha, antardasha, flags, mix, mahaLord, antarLord)
  const mahaInterp = getVimshottariInterpretation(mahaLord)
  const antarHint = antarLord ? getVimshottariAntarHint(mahaLord, antarLord) : null

  const toneLabel: VimshottariCrispInsight['toneLabel'] =
    mix.favorableShare >= 55 && mix.favorableShare > mix.challengingShare + 10
      ? 'Favorable stretch'
      : mix.challengingShare >= 50 && mix.challengingShare > mix.favorableShare
        ? 'Challenging stretch'
        : 'Mixed period'

  const bullets: string[] = []

  // 1) Antar-specific “what happens” (most actionable)
  if (antarHint) {
    bullets.push(antarHint)
  } else if (mahaInterp) {
    bullets.push(mahaInterp.lifeEvents)
  }

  // 2) House themes from MD (and AD if different)
  if (mahadasha.housesRuled.length) {
    const placed = mahadasha.house != null ? `, and the results arrive through ${HOUSE_THEME[mahadasha.house] ?? `house ${mahadasha.house}`}` : ''
    bullets.push(`The mahadasha activates ${houseThemeList(mahadasha.housesRuled)}${placed}.`)
  }
  if (antardasha && antardasha.housesRuled.length && antardasha.lord !== mahadasha.lord) {
    const placed = antardasha.house != null
      ? `, with the antar placed in ${HOUSE_THEME[antardasha.house] ?? `house ${antardasha.house}`}`
      : ''
    bullets.push(`This antar colours the results with ${houseThemeList(antardasha.housesRuled)}${placed}.`)
  }

  // 3) Supportive yoga / strength (plain language)
  if (flags.some(f => f.id === 'yogakaraka') || mahadasha.isYogakaraka) {
    bullets.push('Yogakaraka support: authority, status, and gains that last are more available if you act.')
  }
  if (flags.some(f => f.id === 'lp-10in10')) {
    bullets.push('The lord of career is strong in the house of career. Money, property, and power can land in this period.')
  }
  if (flags.some(f => f.id === 'lp-4-10')) {
    bullets.push('The axis of home and career is active. A move of property, or authority at work, is in play.')
  }
  if (flags.some(f => f.id === 'cl-rajayoga-antar')) {
    bullets.push('A rajayoga antar: kendra and trikona lords meet in the running periods. Status and achievement can rise in this stretch.')
  }
  if (flags.some(f => f.id.startsWith('cl-node-kendra'))) {
    bullets.push('The node sits in a kendra with a trikona lord. This is among the best periods a node can give.')
  }
  if (flags.some(f => f.id === 'lp-5-9')) {
    bullets.push('The link of creativity and fortune is active. Children, or creative work when age allows, receive a push.')
  }

  // Trim to 3 crisp bullets
  const trimmed = bullets.filter(Boolean).slice(0, 3)

  // Watch-outs in plain language (no jargon pile-up)
  const watches: string[] = []
  if (flags.some(f => f.id === 'chidra')) {
    watches.push('An opening or closing antar: expect a struggle to set things up, or a transition that comes abruptly.')
  }
  const arishtaFlag = flags.find(f => f.id === 'arishta')
  if (arishtaFlag) {
    const who = (arishtaFlag.planets ?? []).map(id => GRAHA_NAMES[id] ?? id)
    watches.push(who.length
      ? `${who.join(' and ')} ${who.length > 1 ? 'are' : 'is'} weak or troubled in the birth chart or the navamsha. Results may arrive with friction, or feel unfinished.`
      : 'The planet is weak or troubled. Results may arrive with friction, or feel unfinished.')
  }
  if (flags.some(f => f.id === 'avarohini')) {
    watches.push('Strength is sliding. Do not force a large bet. Consolidate what you already hold.')
  }
  if (flags.some(f => f.id === 'rikta')) {
    watches.push('Support is thin. Effort can feel empty. Keep the focus on what is essential.')
  }
  if (flags.some(f => f.id === 'maraka')) {
    watches.push('A period of the hardship lord: pressure on the body, on money, or on partnership. Pace yourself.')
  }
  if (flags.some(f => f.id === 'cl-kendradhipati')) {
    watches.push('A benefic that owns two kendras: expect less ease than the planet’s nature suggests.')
  }
  if (flags.some(f => f.id === 'retrograde')) {
    watches.push('The lord is retrograde. Timing feels hard to predict. Check a decision twice.')
  }

  const theme = mahaInterp?.keyTheme ?? 'the themes of this period'
  const headline =
    toneLabel === 'Favorable stretch'
      ? `Progress is likely in ${theme.toLowerCase()}. Lean into the openings.`
      : toneLabel === 'Challenging stretch'
        ? `Tests gather around ${theme.toLowerCase()}. Move with care. The results stay mixed.`
        : `A mix gathers around ${theme.toLowerCase()}: some gain, and some friction.`

  return {
    toneLabel,
    headline,
    bullets: trimmed.length ? trimmed : [mahaInterp?.primaryPositive ?? 'Mixed themes of life come into play.'],
    watch: watches[0] ?? null,
  }
}

function houseThemeListHi(houses: number[]): string {
  return houses
    .slice(0, 3)
    .map(h => VIM_HOUSE_THEME_HI[h] ?? fill(VIM_INSIGHT_HI.house, { n: h }))
    .join('; ')
}

/** Hindi twin of buildCrispInsight: same tone and selection rules, Hindi sentences. */
function buildCrispInsightHi(
  mahadasha: VimshottariLordSnapshot,
  antardasha: VimshottariLordSnapshot | null,
  flags: VimshottariFlag[],
  mix: { favorableShare: number; challengingShare: number; neutralShare: number },
  mahaLord: string,
  antarLord: string | null,
): VimshottariCrispInsight {
  const T = VIM_INSIGHT_HI
  const en = buildCrispInsight(mahadasha, antardasha, flags, mix, mahaLord, antarLord)
  const mahaInterp = getVimshottariInterpretation(mahaLord, 'hi')
  const antarHint = antarLord ? getVimshottariAntarHint(mahaLord, antarLord, 'hi') : null
  const theme = (h: number) => VIM_HOUSE_THEME_HI[h] ?? fill(T.house, { n: h })
  const has = (id: string) => flags.some(f => f.id === id)

  const bullets: string[] = []
  if (antarHint) bullets.push(antarHint)
  else if (mahaInterp) bullets.push(mahaInterp.lifeEvents)
  if (mahadasha.housesRuled.length) {
    const placed = mahadasha.house != null ? fill(T.mdPlaced, { theme: theme(mahadasha.house) }) : ''
    bullets.push(fill(T.mdActivates, { themes: houseThemeListHi(mahadasha.housesRuled), placed }))
  }
  if (antardasha && antardasha.housesRuled.length && antardasha.lord !== mahadasha.lord) {
    const placed = antardasha.house != null ? fill(T.adPlaced, { theme: theme(antardasha.house) }) : ''
    bullets.push(fill(T.adColours, { themes: houseThemeListHi(antardasha.housesRuled), placed }))
  }
  if (has('yogakaraka') || mahadasha.isYogakaraka) bullets.push(T.yogakaraka)
  if (has('lp-10in10')) bullets.push(T.lp10in10)
  if (has('lp-4-10')) bullets.push(T.lp410)
  if (has('cl-rajayoga-antar')) bullets.push(T.rajayogaAntar)
  if (flags.some(f => f.id.startsWith('cl-node-kendra'))) bullets.push(T.nodeKendra)
  if (has('lp-5-9')) bullets.push(T.lp59)
  const trimmed = bullets.filter(Boolean).slice(0, 3)

  const watchOrder: Array<[string, string]> = [
    ['chidra', T.chidra], ['arishta', T.arishta], ['avarohini', T.avarohini], ['rikta', T.rikta],
    ['maraka', T.maraka], ['cl-kendradhipati', T.kendradhipati], ['retrograde', T.retrograde],
  ]
  const arishtaHi = (flags.find(f => f.id === 'arishta')?.planets ?? []).map(id => GRAHA_HI[id] ?? id)
  const watchId = watchOrder.find(([id]) => has(id))?.[0]
  const watch = watchId === 'arishta' && arishtaHi.length
    ? fill(T.arishtaNamed, { who: arishtaHi.join(' और ') })
    : watchOrder.find(([id]) => has(id))?.[1] ?? null

  const keyTheme = mahaInterp?.keyTheme ?? T.themesFallback
  const headline = fill(
    en.toneLabel === 'Favorable stretch' ? T.favourable : en.toneLabel === 'Challenging stretch' ? T.challenging : T.mixed,
    { theme: keyTheme },
  )
  return {
    toneLabel: en.toneLabel,
    toneText: VIM_TONE_HI[en.toneLabel],
    headline,
    bullets: trimmed.length ? trimmed : [mahaInterp?.primaryPositive ?? T.bulletFallback],
    watch,
  }
}

function activePath(nodes: DashaNode[]): DashaNode[] {
  const path: DashaNode[] = []
  let current = nodes.find(n => n.isCurrent)
  while (current) {
    path.push(current)
    current = current.children?.find(c => c.isCurrent)
  }
  return path
}

/** Vedic whole-sign aspect (Parashara): 7th all; Ma 4/8; Ju 5/9; Sa 3/10. */
function hasAspect(source: GrahaData, target: GrahaData): boolean {
  if (source.id === target.id) return false
  const diff = signCount(source.rashi, target.rashi)
  if (diff === 7) return true
  if (source.id === 'Ma' && (diff === 4 || diff === 8)) return true
  if (source.id === 'Ju' && (diff === 5 || diff === 9)) return true
  if (source.id === 'Sa' && (diff === 3 || diff === 10)) return true
  return false
}

function lordsConnected(
  a: GrahaData | undefined,
  b: GrahaData | undefined,
  ascRashi: Rashi,
): boolean {
  if (!a || !b) return false
  if (a.rashi === b.rashi) return true
  if (hasAspect(a, b) || hasAspect(b, a)) return true
  // Parivartana: each sits in a house the other lords
  const aHouse = wholeSignHouse(a.rashi, ascRashi)
  const bHouse = wholeSignHouse(b.rashi, ascRashi)
  return houseLord(ascRashi, aHouse) === b.id && houseLord(ascRashi, bHouse) === a.id
}

function periodLordsInvolve(md: string, ad: string | null, a: string, b: string): boolean {
  const set = new Set([md, ad].filter(Boolean) as string[])
  return set.has(a) || set.has(b)
}

/**
 * Laghu Parashari style flags relevant to the running MD/AD.
 * Educational only — age-appropriate caveats for progeny themes.
 */
export function collectLaghuParashariFlags(
  ascRashi: Rashi,
  grahas: GrahaData[],
  mahaLord: string,
  antarLord: string | null,
): VimshottariFlag[] {
  const flags: VimshottariFlag[] = []
  const lord10 = houseLord(ascRashi, 10)
  const lord4 = houseLord(ascRashi, 4)
  const lord5 = houseLord(ascRashi, 5)
  const lord9 = houseLord(ascRashi, 9)

  const g10 = findGraha(grahas, lord10)
  if (g10 && (mahaLord === lord10 || antarLord === lord10)) {
    const h10 = wholeSignHouse(g10.rashi, ascRashi)
    if (h10 === 10) {
      flags.push({
        id: 'lp-10in10',
        label: '10th lord in 10th',
        tone: 'supportive',
        detail: 'Classically linked with money, property, and authority during the periods of this lord.',
      })
    }
  }

  const g5 = findGraha(grahas, lord5)
  const g9 = findGraha(grahas, lord9)
  if (
    periodLordsInvolve(mahaLord, antarLord, lord5, lord9)
    && lordsConnected(g5, g9, ascRashi)
  ) {
    flags.push({
      id: 'lp-5-9',
      label: '5th–9th lord link',
      tone: 'supportive',
      detail: 'The lords of the 5th and the 9th are connected. Themes of children and of creative fortune, when age allows. This is not a guarantee.',
    })
  }

  const g4 = findGraha(grahas, lord4)
  if (
    periodLordsInvolve(mahaLord, antarLord, lord4, lord10)
    && lordsConnected(g4, g10, ascRashi)
  ) {
    flags.push({
      id: 'lp-4-10',
      label: '4th–10th lord link',
      tone: 'supportive',
      detail: 'The lords of the 4th and the 10th are connected. Authority, property, and the building of a home are in theme during this period.',
    })
  }

  return flags
}

const YEAR_MS = 365.2425 * 24 * 60 * 60 * 1000

/** Fraction of a dasha node elapsed at `nowMs` (0–1), or null on bad dates. */
export function mahaProgressAt(node: DashaNode, nowMs: number): number | null {
  const start = new Date(node.start).getTime()
  const end = new Date(node.end).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null
  return Math.min(Math.max((nowMs - start) / (end - start), 0), 1)
}

/**
 * Age at the start of `maha` (clamped at 0). The first mahadasha starts before
 * birth, so birth = its start + the elapsed part of the Moon's nakshatra.
 */
export function ageAtMahaStart(nodes: DashaNode[], maha: DashaNode, moonLonSidereal?: number): number | null {
  const first = nodes.find(n => n.level === 1 || n.level === undefined)
  if (!first) return null
  let birthMs = new Date(first.start).getTime()
  if (moonLonSidereal !== undefined && Number.isFinite(moonLonSidereal)) {
    const span = 360 / 27
    const lon = ((moonLonSidereal % 360) + 360) % 360
    if (NAKSHATRA_LORDS[Math.floor(lon / span)] === first.lord) {
      birthMs += ((lon % span) / span) * first.durationMs
    }
  }
  const ms = new Date(maha.start).getTime() - birthMs
  return Number.isFinite(ms) ? Math.max(0, ms / YEAR_MS) : null
}

/**
 * Analyze the current Vimshottari MD/AD path against chart strengths and classical flags.
 */
export function analyzeVimshottariPeriod(input: AnalyzeVimshottariInput): VimshottariPeriodAnalysis | null {
  const { nodes, ascRashi, grahas, shadbala, ashtakavarga, navamshaGrahas } = input
  const path = activePath(nodes)
  if (path.length < 1) return null

  const mahaNode = path[0]
  const antarNode = path[1] ?? null
  const pratyaNode = path[2] ?? null
  const mahadasha = lordSnapshot(mahaNode.lord, ascRashi, grahas, shadbala, ashtakavarga, navamshaGrahas)
  const antardasha = antarNode
    ? lordSnapshot(antarNode.lord, ascRashi, grahas, shadbala, ashtakavarga, navamshaGrahas)
    : null
  const pratyantardasha = pratyaNode
    ? lordSnapshot(pratyaNode.lord, ascRashi, grahas, shadbala, ashtakavarga, navamshaGrahas)
    : null

  const profile = getLagnaDashaProfile(ascRashi)
  const yk = getYogakaraka(ascRashi)
  const flags: VimshottariFlag[] = []

  let fav = 45
  let chal = 25
  let neu = 30

  if (mahadasha.house != null) {
    if ([1, 4, 5, 7, 9, 10].includes(mahadasha.house)) {
      fav += 12
      flags.push({
        id: 'kendra-trikona',
        label: 'Kendra / Trikona',
        tone: 'supportive',
        detail: `The mahadasha lord sits in house ${mahadasha.house}. Classically, that supports delivery.`,
      })
    } else if ([6, 8, 12].includes(mahadasha.house)) {
      chal += 10
      flags.push({
        id: 'dusthana',
        label: 'Dusthana placement',
        tone: 'caution',
        detail: `The mahadasha lord is in house ${mahadasha.house}. Expect more friction. The results stay mixed.`,
      })
    }
  }

  if (mahadasha.isYogakaraka) {
    fav += 15
    flags.push({
      id: 'yogakaraka',
      label: 'Yogakaraka',
      tone: 'supportive',
      detail: yk.note,
    })
  }

  if (mahadasha.shadbalaRatio != null) {
    if (mahadasha.shadbalaRatio >= 1.1) {
      fav += 10
      flags.push({
        id: 'shadbala-strong',
        label: 'Strong Shadbala',
        tone: 'supportive',
        detail: `Shadbala ${shadbalaRupaText(mahadasha)} (${mahadasha.shadbalaBand ?? 'strong'}).`,
      })
    } else if (mahadasha.shadbalaRatio < 0.85) {
      chal += 8
      flags.push({
        id: 'shadbala-weak',
        label: 'Weak Shadbala',
        tone: 'caution',
        detail: `Shadbala ${shadbalaRupaText(mahadasha)}. Delivery may feel muted.`,
      })
    }
  }

  const riktaLord = mahadasha.bavBindus != null && mahadasha.bavBindus < 4
    ? mahadasha
    : antardasha && antardasha.bavBindus != null && antardasha.bavBindus < 4
      ? antardasha
      : null
  if (riktaLord) {
    chal += 10
    fav -= 5
    flags.push({
      id: 'rikta',
      label: 'Rikta (low Ashtakavarga)',
      tone: 'caution',
      detail: `${riktaLord.lord} has ${riktaLord.bavBindus} bindu${riktaLord.bavBindus === 1 ? '' : 's'} in its sign, below four. Results often feel empty, or short of what was hoped.`,
    })
  } else if (mahadasha.bavBindus != null && mahadasha.bavBindus >= 5) {
    fav += 6
    flags.push({
      id: 'bav-good',
      label: 'Healthy Ashtakavarga',
      tone: 'supportive',
      detail: `The mahadasha lord has ${mahadasha.bavBindus} bindus in its sign.`,
    })
  }

  if (isArishta(mahadasha, navamshaGrahas) || (antardasha && isArishta(antardasha, navamshaGrahas))) {
    chal += 12
    const afflicted = [mahadasha, antardasha]
      .filter((s): s is VimshottariLordSnapshot => !!s && isArishta(s, navamshaGrahas))
      .map(s => s.lord as GrahaId)
    flags.push({
      id: 'arishta',
      planets: [...new Set(afflicted)],
      label: 'Arishta (affliction)',
      tone: 'caution',
      detail: 'Debilitation, or dignity in an enemy sign, in the birth chart or the navamsha. Expect more trouble. This is not absolute misfortune.',
    })
  }

  const akAd = [mahadasha, antardasha].filter(Boolean) as VimshottariLordSnapshot[]
  for (const snap of akAd) {
    if (snap.charaKaraka === 'AK') {
      fav += 4
      flags.push({
        id: `chara-ak-${snap.lord}`,
        label: `${snap.lord} = AK`,
        tone: 'supportive',
        detail: 'An Atmakaraka period. The soul’s purpose, and the identity of the self, are classically emphasised.',
      })
    } else if (snap.charaKaraka === 'AmK') {
      fav += 4
      flags.push({
        id: `chara-amk-${snap.lord}`,
        label: `${snap.lord} = AmK`,
        tone: 'supportive',
        detail: 'An Amatyakaraka period. Career, counsel, and what sustains you are brought forward.',
      })
    } else if (snap.charaKaraka === 'DK') {
      flags.push({
        id: `chara-dk-${snap.lord}`,
        label: `${snap.lord} = DK`,
        tone: 'mixed',
        detail: 'A Darakaraka period. Partnership, and the significations of the spouse, colour the timing.',
      })
    }
  }

  if (mahadasha.isVargottama || antardasha?.isVargottama) {
    fav += 8
    flags.push({
      id: 'vargottama',
      label: 'Vargottama period lord',
      tone: 'supportive',
      detail: 'The period lord occupies the same sign in the birth chart and the navamsha. That is classical support for a fuller delivery of the promise.',
    })
  } else if (
    mahadasha.d9Dignity === 'exalted'
    || mahadasha.d9Dignity === 'own'
    || antardasha?.d9Dignity === 'exalted'
    || antardasha?.d9Dignity === 'own'
  ) {
    fav += 6
    flags.push({
      id: 'd9-strong',
      label: 'Strong Navamsha',
      tone: 'supportive',
      detail: 'The period lord is dignified in the navamsha. That strength supports the way results take form.',
    })
  } else if (
    mahadasha.d9Dignity === 'debilitated'
    || antardasha?.d9Dignity === 'debilitated'
  ) {
    chal += 6
    flags.push({
      id: 'd9-weak',
      label: 'Weak Navamsha',
      tone: 'caution',
      detail: 'The period lord is debilitated in the navamsha. The promise of the rashi may arrive hollow, or unfinished.',
    })
  }

  if (antarNode) {
    const chidra = isChidraAntardasha(mahaNode.lord, antarNode.lord)
    if (chidra.isChidra) {
      chal += 10
      fav -= 5
      flags.push({
        id: 'chidra',
        label: chidra.phase === 'beginning' ? 'Chidra (beginning)' : 'Chidra (ending)',
        tone: 'caution',
        detail: chidra.phase === 'beginning'
          ? 'The first antardasha of the mahadasha. It is often a phase of struggle and setup, whatever the planet’s strength.'
          : 'The last antardasha of the mahadasha. Classically hard to predict. A transition can feel abrupt.',
      })
    }
  }

  const seqIdx = mahadashaSequenceIndex(nodes, mahaNode.lord)
  if (seqIdx >= 0 && isProblematicSequenceIndex(seqIdx)) {
    chal += 6
    flags.push({
      id: 'sequence-357',
      label: `${ordinalEn(seqIdx + 1)} from birth dasha`,
      tone: 'caution',
      detail: 'The 3rd, 5th, and 7th mahadashas from birth are often not fully favourable. A helpful nature can still soften this.',
    })
  }

  if (mahadasha.isMaraka || antardasha?.isMaraka) {
    chal += 8
    flags.push({
      id: 'maraka',
      label: 'Maraka lordship',
      tone: 'caution',
      detail: 'Owns the 2nd, the 7th, or both, without cancellation from a trikona (trine houses: 1, 5, 9). That can bring severe hardship or pressure. Maraka means the intensity of hardship. It is not a forecast of the end of life.',
    })
  } else if (mahadasha.marakaCancelled || antardasha?.marakaCancelled) {
    flags.push({
      id: 'maraka-cancelled',
      label: 'Maraka cancelled',
      tone: 'mixed',
      detail: 'Owns maraka houses, and also a trikona (trine houses: 1, 5, 9). The force of the maraka is greatly weakened.',
    })
  }

  if (mahadasha.isRetro || antardasha?.isRetro) {
    chal += 4
    neu += 4
    flags.push({
      id: 'retrograde',
      label: 'Retrograde period lord',
      tone: 'mixed',
      detail: 'A retrograde lord of the dasha is harder to pin down. Expect a turn you did not plan. A soft caution on health applies.',
    })
  }

  if (mahadasha.isGandantaEdge || antardasha?.isGandantaEdge) {
    chal += 5
    flags.push({
      id: 'gandanta',
      label: 'Gandanta / edge degrees',
      tone: 'caution',
      detail: 'The lord sits near a sign junction, or in the first two degrees or the last two. Results may feel unfinished, or abrupt.',
    })
  }

  // Arohini / Avarohini on MD (primary) then AD
  const aroTarget = mahadasha.arohiniKind
    ? mahadasha
    : antardasha?.arohiniKind
      ? antardasha
      : null
  if (aroTarget?.arohiniKind === 'arohini') {
    fav += 8
    flags.push({
      id: 'arohini',
      label: 'Arohini (toward exaltation)',
      tone: 'supportive',
      detail: `${aroTarget.lord} is moving away from its debilitation point toward its exaltation point. Its strength is rising, and classically delivery is supported.`,
    })
  } else if (aroTarget?.arohiniKind === 'avarohini') {
    chal += 8
    flags.push({
      id: 'avarohini',
      label: 'Avarohini (toward debilitation)',
      tone: 'caution',
      detail: `${aroTarget.lord} is moving away from its exaltation point toward its debilitation point. Its strength is sliding, and results often feel strained.`,
    })
  }

  const lpFlags = collectLaghuParashariFlags(
    ascRashi,
    grahas,
    mahaNode.lord,
    antarNode?.lord ?? null,
  )
  for (const f of lpFlags) {
    if (f.tone === 'supportive') fav += 6
    flags.push(f)
  }

  const classical = collectClassicalDashaRules({
    ascRashi,
    grahas,
    mahaLord: mahaNode.lord,
    antarLord: antarNode?.lord ?? null,
    mahaSequenceIndex: seqIdx,
    antarIndexInMaha: antarNode ? antardashaIndexInMaha(mahaNode.lord, antarNode.lord) : -1,
    navamshaGrahas,
    mahaProgress: mahaProgressAt(mahaNode, Date.now()),
    ageAtMahaStartYears: ageAtMahaStart(nodes, mahaNode, grahas.find(g => g.id === 'Mo')?.lonSidereal),
    shadbala,
    ashtakavarga,
    lang: input.lang,
  })
  for (const { flag, weight } of classical) {
    if (weight > 0) fav += weight
    else if (weight < 0) chal += -weight
    else neu += 2
    flags.push(flag)
  }

  let relation: MdAdRelation | null = null
  if (antarNode) {
    const g1 = findGraha(grahas, mahaNode.lord)
    const g2 = findGraha(grahas, antarNode.lord)
    if (g1 && g2) {
      relation = relationFromSignCount(signCount(g1.rashi, g2.rashi))
      if (relation.tone === 'supportive') fav += 8
      if (relation.tone === 'challenging') chal += 8
      flags.push({
        id: 'md-ad-relation',
        label: relation.label,
        tone: relation.tone === 'challenging' ? 'caution' : relation.tone === 'supportive' ? 'supportive' : 'mixed',
        detail: `The lords of mahadasha and antardasha stand in this relation: ${relation.label.toLowerCase()}.`,
      })
    }
  }

  const mix = clampMix(fav, chal, neu)
  const summaryParts: string[] = []
  if (mahadasha.isYogakaraka) summaryParts.push('Yogakaraka support')
  if (flags.some(f => f.id === 'chidra')) summaryParts.push('Chidra phase')
  if (flags.some(f => f.id === 'rikta')) summaryParts.push('Rikta pressure')
  if (flags.some(f => f.id === 'arishta')) summaryParts.push('Arishta affliction')
  if (flags.some(f => f.id === 'arohini')) summaryParts.push('Arohini lift')
  if (flags.some(f => f.id === 'avarohini')) summaryParts.push('Avarohini strain')
  if (flags.some(f => f.id.startsWith('lp-'))) summaryParts.push('Laghu Parashari yoga')
  if (flags.some(f => f.id === 'cl-rajayoga-antar')) summaryParts.push('rajayoga antar')
  if (relation?.tone === 'supportive') summaryParts.push('harmonious MD–AD link')
  if (relation?.tone === 'challenging') summaryParts.push('strained MD–AD link')

  const summary = summaryParts.length
    ? `A mixed period, with ${summaryParts.join(', ')}. No dasha is entirely favourable or entirely difficult.`
    : 'A mixed period. Every mahadasha carries themes that support, themes that test, and themes that are neutral.'

  const insight = buildCrispInsight(
    mahadasha,
    antardasha,
    flags,
    mix,
    mahaNode.lord,
    antarNode?.lord ?? null,
    input.lang,
  )

  const lang = input.lang ?? 'en'
  const lifeAreas = buildLifeAreaActivation(mahadasha, antardasha, lang)
  const d9Note = lang === 'hi' ? buildD9NoteHi(mahadasha, antardasha) : buildD9Note(mahadasha, antardasha)
  const dispositorChains = {
    mahadasha: buildDispositorChain(mahaNode.lord, grahas, lang),
    antardasha: antarNode ? buildDispositorChain(antarNode.lord, grahas, lang) : null,
  }
  const charaKarakaNote = lang === 'hi'
    ? buildCharaKarakaNoteHi(mahadasha, antardasha)
    : buildCharaKarakaNote(mahadasha, antardasha)

  if (lang === 'hi') {
    const hiCtx: FlagHiContext = {
      ascRashi,
      mahadasha,
      riktaLord,
      aroTarget,
      seqIdx,
      relation,
      chidraPhase: antarNode ? isChidraAntardasha(mahaNode.lord, antarNode.lord).phase : null,
    }
    const hiParts = summaryParts.map(p => VIM_SUMMARY_HI.parts[SUMMARY_PART_KEY[p] ?? ''] ?? p)
    return {
      mahadasha,
      antardasha,
      pratyantardasha,
      relation: relation ? { ...relation, label: VIM_RELATION_HI[relation.kind ?? 'none'] ?? relation.label } : null,
      flags: flags.map(f => localizeFlagHi(f, hiCtx)),
      ...mix,
      yogakarakaNote: YOGAKARAKA_NOTE_HI[ascRashi] ?? yk.note,
      lagnaSpecialNote: LAGNA_SPECIAL_HI[ascRashi]
        ? fill(LAGNA_SPECIAL_PREFIX_HI, { rashi: RASHI_HI[ascRashi], note: LAGNA_SPECIAL_HI[ascRashi] })
        : profile.specialNote,
      marakaNote: fill(MARAKA_NOTE_HI[ascRashi] ?? MARAKA_NOTE_HI.other, {
        names: getMarakaLords(ascRashi).map(id => hiName(id)).join(' / '),
      }),
      summary: hiParts.length ? fill(VIM_SUMMARY_HI.withParts, { parts: hiParts.join(', ') }) : VIM_SUMMARY_HI.plain,
      insight,
      lifeAreas,
      d9Note,
      dispositorChains,
      charaKarakaNote,
    }
  }

  return {
    mahadasha,
    antardasha,
    pratyantardasha,
    relation,
    flags,
    ...mix,
    yogakarakaNote: yk.note,
    lagnaSpecialNote: profile.specialNote,
    marakaNote: profile.marakaNote,
    summary,
    insight,
    lifeAreas,
    d9Note,
    dispositorChains,
    charaKarakaNote,
  }
}

const SUMMARY_PART_KEY: Record<string, string> = {
  'Yogakaraka support': 'yogakaraka',
  'Chidra phase': 'chidra',
  'Rikta pressure': 'rikta',
  'Arishta affliction': 'arishta',
  'Arohini lift': 'arohini',
  'Avarohini strain': 'avarohini',
  'Laghu Parashari yoga': 'laghu',
  'rajayoga antar': 'rajayoga',
  'harmonious MD–AD link': 'harmonious',
  'strained MD–AD link': 'strained',
}

interface FlagHiContext {
  ascRashi: Rashi
  mahadasha: VimshottariLordSnapshot
  riktaLord: VimshottariLordSnapshot | null
  aroTarget: VimshottariLordSnapshot | null
  seqIdx: number
  relation: MdAdRelation | null
  chidraPhase: 'beginning' | 'end' | null
}

/**
 * Hindi label/detail for a flag built by analyzeVimshottariPeriod.
 * Classical (`cl-*`) flags already arrive in Hindi from collectClassicalDashaRules.
 */
function localizeFlagHi(f: VimshottariFlag, c: FlagHiContext): VimshottariFlag {
  if (f.id.startsWith('cl-')) return f
  const charaMatch = f.id.match(/^(chara-(?:ak|amk|dk))-(\w+)$/)
  const key = charaMatch
    ? charaMatch[1]
    : f.id === 'chidra'
      ? `chidra-${c.chidraPhase ?? 'beginning'}`
      : f.id
  const T = VIM_FLAG_HI[key]
  if (!T) return f
  const md = c.mahadasha
  const relationHi = c.relation ? VIM_RELATION_HI[c.relation.kind ?? 'none'] ?? c.relation.label : ''
  const v: Record<string, string | number> = {
    house: md.house ?? '',
    note: YOGAKARAKA_NOTE_HI[c.ascRashi] ?? f.detail,
    ratio: md.shadbalaRatio != null ? md.shadbalaRatio.toFixed(2) : '',
    rupas: shadbalaRupaText(md, 'hi'),
    band: SHADBALA_BAND_HI[md.shadbalaBand ?? 'strong'] ?? md.shadbalaBand ?? '',
    lord: hiName(charaMatch?.[2] ?? (key === 'rikta' ? c.riktaLord?.lord : c.aroTarget?.lord) ?? ''),
    bindus: (key === 'rikta' ? c.riktaLord?.bavBindus : md.bavBindus) ?? '',
    n: c.seqIdx + 1,
    relation: relationHi,
  }
  return { ...f, label: fill(T.label, v), detail: fill(T.detail, v) }
}
