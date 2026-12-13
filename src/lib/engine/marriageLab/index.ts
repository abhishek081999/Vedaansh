// ─────────────────────────────────────────────────────────────
//  src/lib/engine/marriageLab/index.ts
//  Marriage lab (power users + admins).
//  buildMarriageLab(chart) reads a marriage the way the classes teach:
//  promise before event (D1 + D9 + the 7th + ashtakavarga) → the
//  planet most prominent for marriage → the soul's exam (lagna vs the
//  7th, the karma bond and any karma debt) → the marriage energies
//  (Venus × Jupiter, the Moon, Saturn-Moon, Rahu) → the class rules
//  (abuse, hidden truth, identity, Jupiter-Ketu, unmarried yogas) →
//  timing (maturity ages, the house of the year, double transit,
//  dasha) → an optional marriage date and an optional partner chart
//  (Ashtakoot stage 1 + Partner deep: Tara, nakshatra patterns, Manglik
//  L/Mo/Ve, 12th intimacy, milanDeep houses/dasha when a partner is
//  supplied). Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { AyanamshaMode, ChartOutput, DashaNode, GrahaData, GrahaId, NodeMode, Rashi } from '@/types/astrology'
import { NODE_IDS, PLANET_IDS, dateToJD, getPlanetPosition, ketuLongitude } from '@/lib/engine/ephemeris'
import type { EngineLang } from '@/lib/engine/lang'
import { calculateAshtakoot, type KootaKey } from '@/lib/engine/ashtakoot'
import { analyzeMilanDeep } from '@/lib/engine/milanDeepAnalysis'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { aspectsSign, houseOf, toDate, wrap, ymd } from '@/lib/engine/remedyWorkbench/util'
import { buildCtx, NINE, type MedCtx } from '@/lib/engine/medicalLab/ctx'
import {
  HOMEWORK, MARRIAGE_TYPE, MATURITY, MOON_COMBO, RIN_KIND, SEVENTH_QUAD, TYPE_ORDER, TYPE_PLANET, VJ_QUAD, VJ_RAHU,
  bi, type Bi, type Level, type Nine, type RinKind, type TypeId,
} from '@/lib/engine/marriageLab/knowledge'
import { ELEMENT_OF, LAYERS, MARS_ELEMENT, MARS_VENUS, MARS_WITH, SEVENTH_TENDENCY, type Element, type Layer } from '@/lib/engine/marriageLab/knowledgeMore'
import { ENERGY, ENERGY_ORDER, SATURN_PHASES, SUPPORT, THREADS, type EnergyId } from '@/lib/engine/marriageLab/knowledgeBond'
import { KOOTA, KOOTA_ORDER, type KootaId } from '@/lib/engine/marriageLab/knowledgeMilan'
import { buildMarriageLibrary, type LibrarySection } from '@/lib/engine/marriageLab/notesLibrary'
import {
  buildPartnerAnalytics,
  type PartnerIntimacy12View,
  type PartnerManglikView,
  type PartnerNakshatraView,
  type PartnerTaraView,
} from '@/lib/engine/marriageLab/partnerAnalytics'
export type { LibrarySection, NoteBlock } from '@/lib/engine/marriageLab/notesLibrary'
export type { Element, Layer, Level, TypeId }
export type { PartnerIntimacy12View, PartnerManglikView, PartnerNakshatraView, PartnerTaraView }

export type Tone = 'pass' | 'warn' | 'fail' | 'info'

// ── Response types ──

export interface Finding { text: string; tone: Tone }
export interface Check { id: string; label: string; tone: Tone; text: string }

export interface PromiseReport { verdict: 'strong' | 'mixed' | 'weak'; score: number; d1: Finding[]; d9: Finding[]; text: string; caveat: string }

export interface HouseRow { house: number; signName: string; lord: string; lordPlace: string; occupants: string[]; aspecters: string[]; sav: number | null; affliction: number; role: string; balance: number; tone: Tone; balanceReasons: string[] }
/** 1-5-9 (the couple's growth) against 4-7-8-12 (the relationship and the clan). */
export interface HouseFocus { growth: number; bond: number; lead: 'growth' | 'bond' | 'even'; off: number[]; text: string }

export interface MarsReport {
  d1: { level: Level; place: string; heat: number }
  d9: { level: Level; sign: string; house: number; heat: number }
  element: { id: Element; name: string; text: string }
  transform: boolean
  ties: string[]
  fireEgo: boolean
  combos: { id: GrahaId; name: string; how: string; text: string }[]
  saturn: { steer: 'Sa' | 'Ma' | 'even'; jupiter: boolean; text: string } | null
  venus: { key: string; mars: Level; venus: Level; name: string; text: string }
  sunVenus: string | null
  lens: string
  findings: Finding[]
  text: string
}

export interface LayerRow { level: string; lordId: GrahaId; lord: string; start: string; end: string; layers: Layer[] }
export interface DashaLordReport { lordId: GrahaId; lord: string; at: string; married: boolean; findings: Finding[] }
export interface LayersReport {
  now: LayerRow[]
  lit: Layer[]
  next: { md: string; ad: string; start: string; end: string; age: number; layers: Layer[] }[]
  names: Record<Layer, string>
  dashaLord: DashaLordReport | null
  text: string
}

export interface BphsReport {
  lord: Finding[]
  seventh: { id: GrahaId; name: string; tendency: string; text: string }[]
  d9Seventh: { id: GrahaId; name: string; tendency: string }[]
  findings: Finding[]
  text: string
}

export interface KarmicReport { kind: 'karmic' | 'soul' | 'mixed' | 'open'; karmic: Finding[]; soul: Finding[]; exchanges: string[]; text: string }
export interface EnergyRow { id: EnergyId; planet: string; name: string; level: Level; d9: Level; imbalanced: boolean; reasons: string[]; holds: string; breaks: string }
export interface StageRow { stage: 1 | 2 | 3; chart: 'D1' | 'D9'; tone: Tone; findings: Finding[] }
export interface SupportRow { id: 'Sa' | 'Ju' | 'Ma' | 'Ra'; planet: string; ok: boolean; why: string; text: string }
export interface PhaseRow { from: number; to: number; name: string; text: string; start: string; end: string; past: boolean; current: boolean }
export interface BondReport {
  energies: EnergyRow[]
  imbalanced: number
  verdict: 'holds' | 'strain' | 'separation' | 'divorce'
  stages: StageRow[]
  supports: SupportRow[]
  threads: string[]
  spiritual: boolean
  triggers: string[]
  other: Finding[]
  transit: Finding[]
  pressure: 0 | 1 | 2 | 3
  phases: PhaseRow[] | null
  yearsMarried: number | null
  text: string
}
export interface SeventhReport {
  signName: string
  lord: string
  lordPlace: string
  descendant: string
  descendantLord: string
  occupants: string[]
  aspecters: string[]
  struggle: boolean
  struggleReasons: string[]
  attachment: boolean
  attachReasons: string[]
  detachReasons: string[]
  quadrant: 'struggle-attach' | 'calm-attach' | 'struggle-detach' | 'calm-detach'
  quadrantName: string
  text: string
}
export interface SavReport { houses: { house: number; bindus: number; tone: Tone }[]; text: string; lordBav: { planet: string; byHouse: number[]; onSeventh: number; topHouses: number[]; text: string } | null }

export interface PlanetScore { id: GrahaId; name: string; score: number; reasons: string[] }

export interface SoulReport {
  lagnaLord: { name: string; place: string; level: Level }
  seventhLord: { name: string; place: string; level: Level }
  relation: string
  text: string
  bond: Finding[]
  bondText: string
  fourth: string | null
}

export interface RinItem { id: string; kind: RinKind; kindName: string; text: string }
export interface RinReport { items: RinItem[]; count: number; text: string; endings: Finding[]; triggers: { md: string; ad: string; start: string; end: string; age: number }[]; caveat: string }

export interface TypeScore { id: TypeId; name: string; core: string; score: number; text: string; watch: string }
export interface TypesReport { primary: TypeId; scores: TypeScore[]; text: string }

export interface VenusJupiter { venus: Level; jupiter: Level; venusReasons: string[]; jupiterReasons: string[]; quadKey: string; name: string; text: string; signs: string[]; rahuStrong: boolean; rahuText: string | null; rescue: Finding[] }

export interface MoonReport {
  signName: string
  nakshatra: string
  waxing: boolean
  linked: boolean
  linkReasons: string[]
  security: 'secure' | 'mixed' | 'insecure'
  insecureReasons: string[]
  selfSufficient: boolean
  selfReasons: string[]
  combos: { id: string; when: string; result: string; on: boolean }[]
  behaviours: string[]
  text: string
}
export interface SaturnMoon { mode: 'conjunct' | 'aspect'; state: 'stabilising' | 'suppressing' | 'mixed'; reasons: string[]; text: string; guidance: string; early: boolean }

export interface JupiterKetu { link: string; level: 'high' | 'low'; dominant: 'Ju' | 'Ke' | 'even'; reasons: string[]; outcome: 'single' | 'repeat' | 'mixed'; text: string }
export interface UnmarriedReport { level: 'low' | 'possible' | 'high'; score: number; reasons: Finding[]; text: string; question: string }

export interface NakEnergy { lord: GrahaId; name: string; count: number; members: string[] }

export interface MaturityRow { id: GrahaId; name: string; age: number; date: string; marriage: boolean; past: boolean }
export interface YearCell { age: number; house: number; score: number; double: boolean; md: string; mdId: GrahaId | null }
export interface Window { start: string; end: string; ageFrom: number; ageTo: number; score: number; reasons: string[]; past: boolean; current: boolean }
export interface MdBand { lordId: GrahaId; lord: string; start: string; end: string; ageFrom: number; ageTo: number; sig: boolean }
export interface Significator { id: GrahaId; name: string; weight: number; why: string[] }
export interface NowReport { age: number; periods: { level: string; lordId: GrahaId; lord: string; start: string; end: string; sig: boolean }[]; doubleSeventh: boolean; yearHouse: number; venusSet: boolean; venusClear: string | null; text: string }

export interface TimingReport {
  significators: Significator[]
  maturity: MaturityRow[]
  years: YearCell[]
  bands: MdBand[]
  windows: Window[]
  next: Window | null
  now: NowReport
  text: string
}

export interface ChalitShift { id: GrahaId; name: string; from: number; to: number; touchesSeventh: boolean }
export interface ChalitReport { shifts: ChalitShift[]; text: string }

export interface NavtaraRow { id: GrahaId; name: string; tara: number; taraName: string; tone: Tone; marriage: boolean }
export interface NavtaraReport { natal: NavtaraRow[]; now: NavtaraRow[]; text: string }

export interface PlatformReport { yogakaraka: { id: GrahaId; name: string; via: string; periods: { level: string; lord: string; start: string; end: string }[] } | null; saturnNow: boolean; text: string; rules: string[] }

export interface MarriedReport {
  date: string
  age: number
  yearHouse: number
  periods: { level: string; lord: string; sig: boolean }[]
  double: boolean
  findings: Finding[]
  seven: string
  ten: string | null
  venusPeriods: { lord: string; start: string; end: string; current: boolean }[]
}

/** One Ashtakoot row for the Partner tab (stage 1). */
export interface PartnerKootaRow {
  id: KootaId
  name: string
  points: number
  max: number
  p1: string
  p2: string
  insight: string
  dosha?: boolean
  notes: string[]
}

/** Stage-1 Ashtakoot between this chart and the partner (boy/girl by gender). */
export interface PartnerAshtakoot {
  total: number
  band: 'below_minimum' | 'ideal' | 'above_ideal'
  bandLabel: string
  bandDetail: string
  traditionallyAccepted: boolean
  boyName: string
  girlName: string
  rows: PartnerKootaRow[]
  layers: { psychology: string; energy: string; karma: string }
  disclaimer: string
  stageNote: string
}

/** Stage 2–3+ match: milanDeep + class Partner analytics (Tara, nakshatra, Manglik, 12th). */
export interface PartnerDeep {
  summary: string
  stageLabel: string
  chemistryScore: number
  chemistryLabel: string
  priorities: string[]
  findings: Finding[]
  tara: PartnerTaraView | null
  nakshatra: PartnerNakshatraView | null
  crossFindings: Finding[]
  manglik: PartnerManglikView | null
  intimacy12: PartnerIntimacy12View | null
  longevity: { summary: string; tone: Tone } | null
  dashaPair: { summary: string } | null
  varnamala: { summary: string; tone: Tone } | null
  houses: { house: number; name: string; matched: boolean; note: string }[]
}

export interface PartnerReport {
  name: string
  lagna: string
  moon: string
  links: Finding[]
  bond: number
  selfRin: number
  partnerRin: number
  partnerRinItems: RinItem[]
  text: string
  /** Null only if Moon data is missing on either chart. */
  ashtakoot: PartnerAshtakoot | null
  deep: PartnerDeep | null
}

export interface MarriageLab {
  generatedAt: string
  asOf: string
  lang: EngineLang
  overview: { lagna: string; seventh: string; venus: string; jupiter: string; moon: string; promise: string; type: string; prominent: string; headline: string[] }
  promise: PromiseReport
  houses: HouseRow[]
  houseFocus: HouseFocus
  seventh: SeventhReport
  mars: MarsReport
  layers: LayersReport
  bphs: BphsReport
  karmic: KarmicReport
  /** Why a marriage holds, separates or ends: the three energies, the stages, supports and Saturn's cycle. */
  bond: BondReport
  sav: SavReport
  prominence: PlanetScore[]
  soul: SoulReport
  rin: RinReport
  types: TypesReport
  vj: VenusJupiter
  moon: MoonReport
  saturnMoon: SaturnMoon | null
  checks: Check[]
  jupiterKetu: JupiterKetu | null
  unmarried: UnmarriedReport
  nakEnergy: NakEnergy[]
  chalit: ChalitReport
  navtara: NavtaraReport
  platform: PlatformReport
  timing: TimingReport
  married: MarriedReport | null
  partner: PartnerReport | null
  homework: string[]
  /** Notes library: every class teaching, tables, mind maps and the anonymised cases. */
  library: LibrarySection[]
}

export interface MarriageLabView {
  charts: { id: 'D1' | 'D9'; asc: Rashi; grahas: GrahaData[] }[]
  partnerCharts: { id: 'D1' | 'D9'; asc: Rashi; grahas: GrahaData[] }[]
  moonNak: number
  vimshottari: DashaNode[]
}

export interface MarriageLabOptions {
  lang?: EngineLang
  now?: Date
  asOf?: Date | null
  marriedOn?: Date | null
  partner?: ChartOutput | null
}

// ── Small helpers ──

const DIGNITY: Record<string, Bi> = {
  exalted: bi('exalted', 'उच्च'), moolatrikona: bi('moolatrikona', 'मूलत्रिकोण'), own: bi('own sign', 'स्वराशि'),
  great_friend: bi('great friend', 'अधिमित्र'), friend: bi('friend', 'मित्र'), neutral: bi('neutral', 'सम'),
  enemy: bi('enemy', 'शत्रु'), great_enemy: bi('great enemy', 'अधिशत्रु'), debilitated: bi('debilitated', 'नीच'),
}
const LEVEL: Bi[] = [bi('Mahadasha', 'महादशा'), bi('Antardasha', 'अंतर्दशा'), bi('Pratyantar', 'प्रत्यंतर')]
const LEVEL_NAME: Record<Level, Bi> = { strong: bi('strong', 'बली'), balanced: bi('balanced', 'संतुलित'), weak: bi('weak', 'दुर्बल') }
const NAK_LORDS: GrahaId[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me']
const BENEFIC = new Set<string>(['Ju', 'Ve', 'Me', 'Mo'])
const YEAR_MS = 365.2425 * 86_400_000
const DAY_MS = 86_400_000
const nakOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / (360 / 27)) % 27
const r1 = (n: number) => Math.round(n * 10) / 10
const DUAL = new Set([3, 6, 9, 12])
const FIRE = new Set([1, 5, 9])
const WATER = new Set([4, 8, 12])

interface MCtx extends MedCtx {
  at: Date
  now: Date
  birth: Date
  md: DashaNode | null
  ad: DashaNode | null
  pd: DashaNode | null
  ayan: AyanamshaMode
  nodeMode: NodeMode
  d9Asc: number
  d9Rashi: (id: string) => number
  d9House: (id: string) => number
  d9SignOfHouse: (h: number) => number
  d9LordOf: (h: number) => GrahaId
  d9Occ: (h: number) => GrahaId[]
  d9Aspects: (id: string, s: number) => boolean
  vargottama: (id: string) => boolean
  sav: (h: number) => number | null
  bav: (planet: string, h: number) => number | null
}

const curNode = (nodes: DashaNode[] | undefined, at: Date) =>
  (nodes ?? []).find((n) => { const s = toDate(n.start), e = toDate(n.end); return s && e && s <= at && at < e }) ?? null

function buildMCtx(chart: ChartOutput, lang: EngineLang, at: Date, now: Date): MCtx {
  const c = buildCtx(chart, lang)
  const md = curNode(chart.dashas?.vimshottari, at)
  const ad = curNode(md?.children, at)
  const pd = curNode(ad?.children, at)
  const birth = new Date((chart.meta.julianDay - 2440587.5) * DAY_MS)
  const d9Asc = c.vargaAsc('D9')
  const d9Rashi = (id: string) => c.varga('D9', id)?.rashi ?? 0
  const d9House = (id: string) => (d9Rashi(id) ? houseOf(d9Rashi(id), d9Asc) : 0)
  const d9SignOfHouse = (h: number) => wrap(d9Asc + h - 1)
  const d9LordOf = (h: number) => SIGN_LORD[d9SignOfHouse(h) as Rashi]
  const d9Occ = (h: number) => NINE.filter((id) => d9Rashi(id) === d9SignOfHouse(h))
  const d9Aspects = (id: string, s: number) => (d9Rashi(id) ? aspectsSign(id, d9Rashi(id), s) : false)
  const av = chart.ashtakavarga
  const sav = (h: number) => (av?.sav?.length === 12 ? av.sav[c.signOfHouse(h) - 1] ?? null : null)
  const bav = (planet: string, h: number) => av?.bav?.[planet]?.bindus?.[c.signOfHouse(h) - 1] ?? null
  return {
    ...c, at, now, birth, md, ad, pd,
    ayan: (chart.meta.settings?.ayanamsha ?? 'lahiri') as AyanamshaMode,
    nodeMode: (chart.meta.settings?.nodeMode ?? 'true') as NodeMode,
    d9Asc, d9Rashi, d9House, d9SignOfHouse, d9LordOf, d9Occ, d9Aspects,
    vargottama: (id) => d9Rashi(id) !== 0 && d9Rashi(id) === c.rashi(id),
    sav, bav,
  }
}

function transitLon(jd: number, id: GrahaId, ayan: AyanamshaMode, nodeMode: NodeMode): number {
  if (id === 'Ke') return ketuLongitude(getPlanetPosition(jd, NODE_IDS[nodeMode] ?? NODE_IDS.true, true, false, false, ayan).longitude)
  const pid = id === 'Ra' ? NODE_IDS[nodeMode] ?? NODE_IDS.true : PLANET_IDS[id as Exclude<GrahaId, 'Ke'>]
  return getPlanetPosition(jd, pid, true, false, false, ayan).longitude
}
const signOfLon = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30) + 1

const ageAt = (c: MCtx, d: Date) => r1((d.getTime() - c.birth.getTime()) / YEAR_MS)
/** The n-th year of life (n = completed years + 1) activates house ((n-1) mod 12) + 1 from the lagna. */
const yearHouseAt = (c: MCtx, d: Date) => (Math.floor(Math.max(0, d.getTime() - c.birth.getTime()) / YEAR_MS) % 12) + 1

function place(c: MCtx, id: string): string {
  const p = c.g(id)
  if (!p) return '—'
  const bits = [c.signName(p.rashi), c.f(bi('{h} house', '{h} भाव'), { h: c.ord(c.house(id)) }), c.nakName(p.nakshatraIndex)]
  const dig = DIGNITY[p.dignity]
  if (dig && !['Ra', 'Ke'].includes(id) && p.dignity !== 'neutral') bits.push(c.t(dig))
  if (p.isRetro && !['Ra', 'Ke'].includes(id)) bits.push(c.t(bi('retrograde', 'वक्री')))
  if (p.isCombust && !['Su', 'Mo', 'Ra', 'Ke'].includes(id)) bits.push(c.t(bi('combust', 'अस्त')))
  return bits.join(' · ')
}

const levelOf = (c: MCtx, id: string): Level => (c.strong(id) && !c.afflicted(id) && !c.debil(id) ? 'strong' : c.weak(id) || c.afflicted(id) ? 'weak' : 'balanced')
const isStrong = (c: MCtx, id: string) => levelOf(c, id) === 'strong'
const L7 = (c: MCtx) => c.lordOf(7)
/** Planet touches a sign: occupies it or aspects it. */
const touches = (c: MCtx, id: string, s: number) => c.rashi(id) === s || c.aspects(id, s)
const linkedTo7 = (c: MCtx, id: string) => {
  const s7 = c.signOfHouse(7), l7 = L7(c)
  return touches(c, id, s7) || (id !== l7 && c.linked(id, l7)) || id === l7
}

// ── Promise ──

function buildPromise(c: MCtx): PromiseReport {
  const d1: Finding[] = []
  const d9: Finding[] = []
  const l7 = L7(c), s7 = c.signOfHouse(7)

  // 7th lord
  const l7h = c.house(l7)
  const l7affl = c.planetAffl(l7)
  if (c.exaltedOrOwn(l7) || ([1, 4, 5, 7, 9, 10].includes(l7h) && l7affl.score < 2)) d1.push({ tone: 'pass', text: c.f(bi('The 7th lord {p} is well placed ({w}).', 'सप्तमेश {p} अच्छी स्थिति में ({w})।'), { p: c.gName(l7), w: place(c, l7) }) })
  else if (c.debil(l7) && l7affl.score >= 3) d1.push({ tone: 'fail', text: c.f(bi('The 7th lord {p} is debilitated and afflicted ({r}).', 'सप्तमेश {p} नीच और पीड़ित ({r})।'), { p: c.gName(l7), r: l7affl.reasons.join(', ') }) })
  else if ([6, 8, 12].includes(l7h) || l7affl.score >= 2) d1.push({ tone: 'warn', text: c.f(bi('The 7th lord {p} is pressed ({r}).', 'सप्तमेश {p} दबा हुआ ({r})।'), { p: c.gName(l7), r: [c.f(bi('{h} house', '{h} भाव'), { h: c.ord(l7h) }), ...l7affl.reasons].join(', ') }) })
  else d1.push({ tone: 'info', text: c.f(bi('The 7th lord {p}: {w}.', 'सप्तमेश {p}: {w}।'), { p: c.gName(l7), w: place(c, l7) }) })

  // 7th house
  const ha = c.houseAffl(7)
  const benOn7 = NINE.filter((id) => BENEFIC.has(id) && touches(c, id, s7) && !c.afflicted(id) && !(id === 'Mo' && c.moonWeak))
  if (benOn7.length && ha.score < 2) d1.push({ tone: 'pass', text: c.f(bi('Benefics touch the 7th: {p}.', 'शुभ ग्रह सातवें से जुड़े: {p}।'), { p: benOn7.map(c.gName).join(', ') }) })
  else if (!benOn7.length && ha.score >= 3) d1.push({ tone: 'fail', text: c.f(bi('Only malefics hold the 7th ({r}).', 'सातवें पर केवल पापी ग्रह ({r})।'), { r: ha.reasons.join(', ') }) })
  else if (ha.score >= 1.5) d1.push({ tone: 'warn', text: c.f(bi('The 7th is under pressure ({r}).', 'सातवें पर दबाव ({r})।'), { r: ha.reasons.join(', ') }) })
  else d1.push({ tone: 'info', text: c.t(bi('The 7th is quiet: no strong benefic or malefic weight.', 'सातवां शांत है: कोई बड़ा शुभ या पापी भार नहीं।')) })

  // Venus
  const v = c.g('Ve')
  if (c.debil('Ve') && v?.isCombust) d1.push({ tone: 'fail', text: c.t(bi('Venus, the karaka, is debilitated and combust.', 'कारक शुक्र नीच और अस्त।')) })
  else if (isStrong(c, 'Ve') && !c.afflicted('Ve')) d1.push({ tone: 'pass', text: c.f(bi('Venus is strong ({w}).', 'शुक्र बली ({w})।'), { w: place(c, 'Ve') }) })
  else if (c.weak('Ve') || c.afflicted('Ve')) d1.push({ tone: 'warn', text: c.f(bi('Venus is weak or troubled ({w}).', 'शुक्र दुर्बल या पीड़ित ({w})।'), { w: place(c, 'Ve') }) })

  // Jupiter's protection
  if (c.jupiterOn(s7) || (l7 !== 'Ju' && c.jupiterOn(c.rashi(l7)))) d1.push({ tone: 'pass', text: c.t(bi('Jupiter sits on or aspects the 7th or its lord — protection for the marriage.', 'गुरु सातवें या उसके स्वामी पर बैठा या दृष्टि डालता — विवाह की रक्षा।')) })

  // SAV
  const s = c.sav(7)
  if (s != null) {
    if (s >= 28) d1.push({ tone: 'pass', text: c.f(bi('Sarvashtakavarga gives the 7th {n} points (28 is average).', 'सर्वाष्टकवर्ग सातवें को {n} अंक देता है (28 औसत)।'), { n: s }) })
    else if (s >= 25) d1.push({ tone: 'warn', text: c.f(bi('The 7th has {n} points — on the boundary (25 is the floor).', 'सातवें को {n} अंक — सीमा पर (25 न्यूनतम)।'), { n: s }) })
    else d1.push({ tone: 'fail', text: c.f(bi('The 7th has only {n} points — below 25, pressed.', 'सातवें को केवल {n} अंक — 25 से नीचे, दबा हुआ।'), { n: s }) })
  }

  // D9
  const l7d9 = c.d9House(l7)
  if (l7d9) {
    if ([1, 4, 5, 7, 9, 10].includes(l7d9)) d9.push({ tone: 'pass', text: c.f(bi('In D9 the 7th lord {p} reaches the {h} house.', 'नवांश में सप्तमेश {p} {h} भाव में पहुंचता है।'), { p: c.gName(l7), h: c.ord(l7d9) }) })
    else if ([6, 8, 12].includes(l7d9)) d9.push({ tone: 'warn', text: c.f(bi('In D9 the 7th lord {p} falls in the {h} house.', 'नवांश में सप्तमेश {p} {h} भाव में गिरता है।'), { p: c.gName(l7), h: c.ord(l7d9) }) })
    else d9.push({ tone: 'info', text: c.f(bi('In D9 the 7th lord {p} is in the {h} house.', 'नवांश में सप्तमेश {p} {h} भाव में।'), { p: c.gName(l7), h: c.ord(l7d9) }) })
    if (c.vargottama(l7)) d9.push({ tone: 'pass', text: c.f(bi('{p} is vargottama — the promise repeats in D9.', '{p} वर्गोत्तम — नवांश में वचन दोहराया गया।'), { p: c.gName(l7) }) })
  }
  const d9s7 = c.d9SignOfHouse(7)
  const d9ben = NINE.filter((id) => BENEFIC.has(id) && (c.d9Rashi(id) === d9s7 || c.d9Aspects(id, d9s7)))
  const d9mal = NINE.filter((id) => ['Sa', 'Ma', 'Ra', 'Ke'].includes(id) && c.d9Rashi(id) === d9s7)
  if (d9ben.length && !d9mal.length) d9.push({ tone: 'pass', text: c.f(bi('The D9 7th is touched by benefics: {p}.', 'नवांश के सातवें से शुभ जुड़े: {p}।'), { p: d9ben.map(c.gName).join(', ') }) })
  else if (d9mal.length && !d9ben.length) d9.push({ tone: 'warn', text: c.f(bi('Malefics sit in the D9 7th: {p}.', 'नवांश के सातवें में पापी: {p}।'), { p: d9mal.map(c.gName).join(', ') }) })
  else if (d9mal.length) d9.push({ tone: 'info', text: c.f(bi('The D9 7th is mixed: {b} with {m}.', 'नवांश का सातवां मिश्रित: {b} और {m}।'), { b: d9ben.map(c.gName).join(', '), m: d9mal.map(c.gName).join(', ') }) })
  const vd9 = c.varga('D9', 'Ve')
  if (vd9?.dignity === 'debilitated') d9.push({ tone: 'warn', text: c.t(bi('Venus is debilitated in D9.', 'नवांश में शुक्र नीच।')) })
  else if (vd9 && ['exalted', 'own', 'moolatrikona'].includes(vd9.dignity)) d9.push({ tone: 'pass', text: c.t(bi('Venus is dignified in D9.', 'नवांश में शुक्र गरिमा में।')) })
  if (c.vargottama('Ve')) d9.push({ tone: 'pass', text: c.t(bi('Venus is vargottama.', 'शुक्र वर्गोत्तम।')) })

  const val = (f: Finding) => (f.tone === 'pass' ? 1 : f.tone === 'fail' ? -1.5 : f.tone === 'warn' ? -0.5 : 0)
  const score = r1([...d1, ...d9].reduce((n, f) => n + val(f), 0))
  const verdict: PromiseReport['verdict'] = score >= 2.5 ? 'strong' : score <= -1 ? 'weak' : 'mixed'
  const text = c.t(verdict === 'strong'
    ? bi('The promise is clear: benefic planets and houses are tied to marriage in D1 and D9. Now ask when, and why the soul takes a partner.', 'वचन स्पष्ट है: D1 और नवांश दोनों में शुभ ग्रह और भाव विवाह से जुड़े हैं। अब पूछें कब, और आत्मा साथी क्यों लेती है।')
    : verdict === 'weak'
      ? bi('The promise is pressed in both charts. Before giving a date, ask whether the question itself is right for this chart.', 'दोनों चार्टों में वचन दबा हुआ है। तारीख देने से पहले पूछें कि क्या प्रश्न ही इस कुंडली के लिए सही है।')
      : bi('The promise is mixed: some support, some obstruction. Marriage is possible; read the energy and the timing carefully.', 'वचन मिश्रित है: कुछ सहारा, कुछ बाधा। विवाह संभव है; ऊर्जा और समय ध्यान से पढ़ें।'))
  return {
    verdict, score, d1, d9, text,
    caveat: c.t(bi('Every chart has a marriage yoga; a yoga is a probability, not a verdict. Transit plays no part in promise.', 'हर कुंडली में विवाह योग होता है; योग एक संभावना है, निर्णय नहीं। वचन में गोचर की कोई भूमिका नहीं।')),
  }
}

// ── Houses that hold a marriage ──

const HOUSE_ROLE: Record<number, Bi> = {
  1: bi('the soul that takes the exam', 'आत्मा जो परीक्षा देती है'),
  2: bi('the family it enters, speech', 'जिस परिवार में प्रवेश, वाणी'),
  4: bi('emotional security; the home left behind', 'भावनात्मक सुरक्षा; छूटता घर'),
  5: bi('love and attraction before marriage; the karmic pull', 'विवाह से पहले प्रेम और आकर्षण; कार्मिक खिंचाव'),
  7: bi('the other; reflection; the partner', 'दूसरा; प्रतिबिंब; साथी'),
  8: bi('mangalya — emotional intimacy, shared secrets, in-laws', 'मांगल्य — भावनात्मक निकटता, साझा रहस्य, ससुराल'),
  9: bi('values and dharma — what carries it after love fades', 'मूल्य और धर्म — प्रेम घटने के बाद जो विवाह चलाता है'),
  11: bi('fulfilment of desire', 'इच्छा पूर्ति'),
  12: bi('the bed, space, silence, sacrifice', 'शय्या, स्पेस, मौन, त्याग'),
}

function buildHouses(c: MCtx): HouseRow[] {
  return [1, 2, 4, 5, 7, 8, 9, 11, 12].map((h) => {
    const s = c.signOfHouse(h)
    const L = c.lordOf(h)
    return {
      house: h, signName: c.signName(s), lord: c.gName(L), lordPlace: place(c, L),
      occupants: c.occ(h).map(c.gName), aspecters: c.aspectersOf(s).filter((id) => c.rashi(id) !== s).map(c.gName),
      sav: c.sav(h), affliction: c.houseAffl(h).score, role: c.t(HOUSE_ROLE[h]!),
      ...(() => { const b = houseBalance(c, h); return { balance: b.score, tone: (b.score >= 1 ? 'pass' : b.score >= -1 ? 'warn' : 'fail') as Tone, balanceReasons: b.reasons } })(),
    }
  })
}

// ── The 7th: struggle and attachment ──

function buildSeventh(c: MCtx): SeventhReport {
  const s7 = c.signOfHouse(7), l7 = L7(c)
  const struggleReasons: string[] = []
  for (const m of ['Ma', 'Ra', 'Sa'] as const) {
    if (c.rashi(m) === s7) struggleReasons.push(c.f(bi('{p} sits in the 7th', 'सातवें में {p}'), { p: c.gName(m) }))
    else if (c.aspects(m, s7) && m !== 'Ra') struggleReasons.push(c.f(bi('{p} aspects the 7th', '{p} की सातवें पर दृष्टि'), { p: c.gName(m) }))
  }
  if ([6, 8].includes(c.house(l7))) struggleReasons.push(c.f(bi('the 7th lord sits in the {h}', 'सप्तमेश {h} भाव में'), { h: c.ord(c.house(l7)) }))
  for (const d of [6, 8]) {
    const DL = c.lordOf(d)
    if (DL !== l7 && c.conj(DL, l7)) struggleReasons.push(c.f(bi('the 7th lord joins the {h} lord', 'सप्तमेश {h} के स्वामी के साथ'), { h: c.ord(d) }))
  }
  if (c.papakartari(s7)) struggleReasons.push(c.t(bi('the 7th is hemmed by malefics', 'सातवां पाप कर्तरी में')))
  const struggle = struggleReasons.length >= 2 || c.houseAffl(7).score >= 2

  const attachReasons: string[] = []
  const detachReasons: string[] = []
  if (c.occ(7).length) attachReasons.push(c.f(bi('planets live in the 7th: {p}', 'सातवें में ग्रह: {p}'), { p: c.occ(7).map(c.gName).join(', ') }))
  if (linkedTo7(c, 'Mo')) attachReasons.push(c.t(bi('the Moon is tied to the 7th', 'चंद्र सातवें से जुड़ा')))
  if (linkedTo7(c, 'Ve')) attachReasons.push(c.t(bi('Venus is tied to the 7th', 'शुक्र सातवें से जुड़ा')))
  if (c.rashi('Ra') === s7 || c.conj('Ra', l7)) attachReasons.push(c.t(bi('Rahu holds the 7th or its lord', 'राहु सातवें या उसके स्वामी को पकड़े')))
  const l1 = c.lordOf(1)
  if (l1 !== l7 && c.linked(l1, l7)) attachReasons.push(c.t(bi('the lagna lord and 7th lord are linked', 'लग्नेश और सप्तमेश जुड़े')))
  if (c.rashi('Ke') === s7 || c.conj('Ke', l7)) detachReasons.push(c.t(bi('Ketu sits on the 7th or with its lord', 'केतु सातवें पर या उसके स्वामी के साथ')))
  if (c.house(l7) === 12) detachReasons.push(c.t(bi('the 7th lord sits in the 12th', 'सप्तमेश बारहवें में')))
  if (c.conj('Ve', 'Sa') || c.aspects('Sa', c.rashi('Ve'))) detachReasons.push(c.t(bi('Saturn controls Venus', 'शनि शुक्र को नियंत्रित करता')))
  if (c.house('Ju') === 11) detachReasons.push(c.t(bi('Jupiter\'s 9th aspect falls on the 7th', 'गुरु की नवीं दृष्टि सातवें पर')))
  if ([9, 12].includes(c.d9House(l7))) detachReasons.push(c.f(bi('in D9 the 7th lord goes to the {h}', 'नवांश में सप्तमेश {h} भाव में'), { h: c.ord(c.d9House(l7)) }))
  const isolated = !NINE.some((id) => id !== l7 && c.linked(id, l7)) && !c.aspects(l7, s7) && c.rashi(l7) !== s7
  if (isolated) detachReasons.push(c.t(bi('the 7th lord stands alone — no planet joins or aspects it', 'सप्तमेश अकेला — कोई ग्रह साथ या दृष्टि नहीं')))
  const attachment = attachReasons.length > detachReasons.length || (attachReasons.length > 0 && detachReasons.length === 0)

  const quadrant: SeventhReport['quadrant'] = struggle ? (attachment ? 'struggle-attach' : 'struggle-detach') : attachment ? 'calm-attach' : 'calm-detach'
  const desc = (c.ascLon + 180) % 360
  return {
    signName: c.signName(s7), lord: c.gName(l7), lordPlace: place(c, l7),
    descendant: c.nakName(nakOf(desc)), descendantLord: c.gName(NAK_LORDS[nakOf(desc) % 9]!),
    occupants: c.occ(7).map(c.gName), aspecters: c.aspectersOf(s7).filter((id) => c.rashi(id) !== s7).map(c.gName),
    struggle, struggleReasons, attachment, attachReasons, detachReasons,
    quadrant, quadrantName: c.t(SEVENTH_QUAD[quadrant]!.name), text: c.t(SEVENTH_QUAD[quadrant]!.text),
  }
}

// ── Ashtakavarga ──

function buildSav(c: MCtx): SavReport {
  const houses = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((h) => {
    const b = c.sav(h)
    return b == null ? [] : [{ house: h, bindus: b, tone: (b >= 28 ? 'pass' : b >= 25 ? 'warn' : 'fail') as Tone }]
  })
  const l7 = L7(c)
  let lordBav: SavReport['lordBav'] = null
  const byHouse = Array.from({ length: 12 }, (_, i) => c.bav(l7, i + 1) ?? 0)
  if (byHouse.some((x) => x > 0)) {
    const max = Math.max(...byHouse)
    const topHouses = byHouse.flatMap((x, i) => (x === max ? [i + 1] : []))
    const on7 = byHouse[6] ?? 0
    const topPl = topHouses.flatMap((h) => c.occ(h)).map(c.gName)
    lordBav = {
      planet: c.gName(l7), byHouse, onSeventh: on7, topHouses,
      text: [
        c.f(bi('The 7th lord {p} gives its own house (the 7th) {n} of 8 points — {q}.', 'सप्तमेश {p} अपने भाव (सातवें) को 8 में से {n} अंक देता है — {q}।'), { p: c.gName(l7), n: on7, q: c.t(on7 >= 4 ? bi('enough (4 or more)', 'पर्याप्त (4 या अधिक)') : bi('short of 4', '4 से कम')) }),
        c.f(bi('It gives the most ({m}) to the {h}{w}. The class read the most-favoured house of the 7th lord as the one the marriage will come through.', 'सबसे अधिक ({m}) {h} भाव को{w}। कक्षा ने सप्तमेश के सबसे प्रिय भाव को वह भाव पढ़ा जिससे विवाह आएगा।'), { m: max, h: topHouses.map(c.ord).join(', '), w: topPl.length ? c.f(bi(' (where {p} sits)', ' (जहां {p} बैठा)'), { p: topPl.join(', ') }) : '' }),
      ].join(' '),
    }
  }
  const s6 = c.sav(6), s7 = c.sav(7), s8 = c.sav(8)
  const text = s7 == null ? c.t(bi('Ashtakavarga is not available for this chart.', 'इस कुंडली के लिए अष्टकवर्ग उपलब्ध नहीं।'))
    : c.f(bi('6th {a}, 7th {b}, 8th {d}. The 7th needs 25 or more; 28 is average. When the 6th outweighs the 7th, disputes find room; a 7th and 8th on the boundary press both the marriage and the mangalya.', 'छठा {a}, सातवां {b}, आठवां {d}। सातवें को 25 या अधिक चाहिए; 28 औसत है। जब छठा सातवें से भारी हो तो विवाद को जगह मिलती है; सीमा पर सातवां और आठवां विवाह और मांगल्य दोनों को दबाते हैं।'), { a: s6 ?? '—', b: s7, d: s8 ?? '—' })
  return { houses, text, lordBav }
}

// ── Prominence: which planet gives the marriage ──

function buildProminence(c: MCtx): PlanetScore[] {
  const s7 = c.signOfHouse(7), l7 = L7(c)
  const d9s7 = c.d9SignOfHouse(7), d9l7 = c.d9LordOf(7)
  const bavTop = (() => {
    const by = Array.from({ length: 12 }, (_, i) => c.bav(l7, i + 1) ?? 0)
    const max = Math.max(...by)
    return max > 0 ? by.flatMap((x, i) => (x === max ? [i + 1] : [])) : []
  })()
  const out = NINE.map((id): PlanetScore => {
    let score = 0
    const reasons: string[] = []
    const add = (n: number, x: Bi, v: Record<string, string | number> = {}) => { score += n; reasons.push(c.f(x, v)) }
    if (id === l7) add(2, bi('is the 7th lord', 'सप्तमेश है'))
    if (c.rashi(id) === s7) add(1.5, bi('sits in the 7th', 'सातवें में बैठा'))
    else if (c.aspects(id, s7)) add(1, bi('aspects the 7th', 'सातवें को देखता'))
    if (id !== l7) {
      if (c.conj(id, l7)) add(1, bi('joins the 7th lord', 'सप्तमेश के साथ'))
      else if (c.aspects(id, c.rashi(l7)) || c.aspects(l7, c.rashi(id))) add(0.5, bi('aspect link with the 7th lord', 'सप्तमेश से दृष्टि संबंध'))
      if (c.rashi(id) === wrap(c.rashi(l7) + 1)) add(0.5, bi('sits in the 2nd sign from the 7th lord', 'सप्तमेश से दूसरी राशि में'))
    }
    if (c.d9Rashi(id) === d9s7) add(1, bi('sits in the D9 7th', 'नवांश के सातवें में'))
    else if (c.d9Aspects(id, d9s7)) add(0.5, bi('aspects the D9 7th', 'नवांश के सातवें को देखता'))
    if (id === d9l7) add(1, bi('rules the D9 7th', 'नवांश के सातवें का स्वामी'))
    if (c.vargottama(id)) add(0.5, bi('vargottama', 'वर्गोत्तम'))
    if (bavTop.includes(c.house(id))) add(1, bi('sits where the 7th lord\'s bhinnashtakavarga is highest', 'जहां सप्तमेश का भिन्नाष्टक सबसे ऊंचा'))
    if (id === 'Ve') add(1, bi('natural karaka of marriage', 'विवाह का नैसर्गिक कारक'))
    if (id === 'Ra') add(0.5, bi('natural significator of marriage in the classes', 'कक्षा में विवाह का नैसर्गिक कारक'))
    if (id === 'Ju') add(c.female ? 1 : 0.5, c.female ? bi('karaka of the husband', 'पति का कारक') : bi('karaka of meaning in marriage', 'विवाह में अर्थ का कारक'))
    return { id, name: c.gName(id), score: r1(score), reasons }
  })
  return out.sort((a, b) => b.score - a.score)
}

// ── The soul's exam ──

function buildSoul(c: MCtx): SoulReport {
  const l1 = c.lordOf(1), l7 = L7(c)
  const ll = levelOf(c, l1), sl = levelOf(c, l7)
  let relation: string
  const exch = SIGN_LORD[c.rashi(l1) as Rashi] === l7 && SIGN_LORD[c.rashi(l7) as Rashi] === l1
  if (l1 === l7) relation = c.t(bi('The same planet rules the lagna and the 7th.', 'एक ही ग्रह लग्न और सातवें का स्वामी।'))
  else if (exch) relation = c.t(bi('The lagna lord and 7th lord exchange signs — self and other swap places.', 'लग्नेश और सप्तमेश राशि परिवर्तन — स्वयं और दूसरा स्थान बदलते हैं।'))
  else if (c.conj(l1, l7)) relation = c.t(bi('The lagna lord and 7th lord sit together.', 'लग्नेश और सप्तमेश साथ बैठे।'))
  else if (c.house(l1) === 7) relation = c.t(bi('The lagna lord sits in the 7th — the self goes to the other.', 'लग्नेश सातवें में — स्वयं दूसरे के पास जाता है।'))
  else if (c.house(l7) === 1) relation = c.t(bi('The 7th lord sits in the lagna — the other comes to the self.', 'सप्तमेश लग्न में — दूसरा स्वयं के पास आता है।'))
  else if (c.linked(l1, l7)) relation = c.t(bi('The lagna lord and 7th lord see each other.', 'लग्नेश और सप्तमेश एक-दूसरे को देखते हैं।'))
  else relation = c.t(bi('The lagna lord and 7th lord have no direct link.', 'लग्नेश और सप्तमेश का सीधा संबंध नहीं।'))

  const text = c.t(ll === 'strong' && sl === 'strong'
    ? bi('Both lagna and 7th are strong: the self takes the initiative and the partner comes. Two strong sides must learn to complement, not compete.', 'लग्न और सातवां दोनों बली: स्वयं पहल करता है और साथी आता है। दो बली पक्षों को प्रतियोगी नहीं, पूरक बनना सीखना है।')
    : ll !== 'weak' && sl === 'weak'
      ? bi('The lagna carries the weight and the 7th is weak: the native takes the initiative, the partner side gives less — the native must hold the marriage.', 'भार लग्न पर है और सातवां दुर्बल: जातक पहल करता है, साथी का पक्ष कम देता है — विवाह जातक को संभालना है।')
      : ll === 'weak' && sl !== 'weak'
        ? bi('The 7th is stronger than the lagna: the partner arrives, but the native may not take the initiative or feel ready.', 'सातवां लग्न से बली: साथी आता है, पर जातक पहल न करे या तैयार महसूस न करे।')
        : ll === 'weak' && sl === 'weak'
          ? bi('Both lagna and 7th are weak: the exam is hard on both sides; maturity has to be built.', 'लग्न और सातवां दोनों दुर्बल: परीक्षा दोनों ओर कठिन; परिपक्वता बनानी होगी।')
          : bi('Lagna and 7th are balanced: neither side dominates; the exam is in daily maturity.', 'लग्न और सातवां संतुलित: कोई पक्ष हावी नहीं; परीक्षा रोज की परिपक्वता में है।'))

  const bond: Finding[] = []
  if (l1 !== l7 && c.linked(l1, l7)) bond.push({ tone: 'pass', text: c.t(bi('Lagna lord ↔ 7th lord: the soul itself is tied to the partner.', 'लग्नेश ↔ सप्तमेश: आत्मा स्वयं साथी से बंधी।')) })
  if (c.linked('Su', l7) && l7 !== 'Su') bond.push({ tone: 'info', text: c.t(bi('The Sun (the atma) touches the 7th lord: identity enters the marriage.', 'सूर्य (आत्मा) सप्तमेश से जुड़ा: पहचान विवाह में आती है।')) })
  if (c.d9House(l1) === 7) bond.push({ tone: 'pass', text: c.t(bi('In D9 the lagna lord sits in the 7th: the karma bond is for the partner.', 'नवांश में लग्नेश सातवें में: कर्म बंधन साथी के लिए है।')) })
  if (c.d9House(c.d9LordOf(1)) === 7) bond.push({ tone: 'pass', text: c.t(bi('The D9 lagna lord sits in the D9 7th.', 'नवांश का लग्नेश नवांश के सातवें में।')) })
  if (c.d9Asc === c.signOfHouse(7)) bond.push({ tone: 'info', text: c.t(bi('The D9 lagna falls on the D1 7th sign.', 'नवांश लग्न D1 की सातवीं राशि पर।')) })
  if (touches(c, 'Sa', c.asc) || c.conj('Sa', l1)) bond.push({ tone: 'info', text: c.t(bi('Saturn holds the lagna or its lord: a karma that must be carried.', 'शनि लग्न या लग्नेश को पकड़े: ऐसा कर्म जिसे निभाना है।')) })

  let fourth: string | null = null
  if (c.female) {
    const a = c.houseAffl(4)
    fourth = a.score >= 1.5
      ? c.f(bi('For a woman the 4th is the most disturbed at the wedding — she leaves her parental home. Here the 4th is pressed ({r}): expect that break to be felt strongly.', 'स्त्री के लिए शादी के समय चौथा सबसे अधिक हिलता है — वह मायका छोड़ती है। यहां चौथा दबा है ({r}): वह अलगाव गहराई से महसूस होगा।'), { r: a.reasons.join(', ') })
      : c.t(bi('For a woman the 4th is the most disturbed at the wedding — she leaves her parental home and her psychology changes: the husband\'s home becomes "my home".', 'स्त्री के लिए शादी के समय चौथा सबसे अधिक हिलता है — वह मायका छोड़ती है और उसका मन बदलता है: पति का घर "मेरा घर" बन जाता है।'))
  }

  return {
    lagnaLord: { name: c.gName(l1), place: place(c, l1), level: ll },
    seventhLord: { name: c.gName(l7), place: place(c, l7), level: sl },
    relation, text, bond,
    bondText: c.t(bi('Every marriage is a karma bond. These links show where the soul itself is tied to the other.', 'हर विवाह कर्म बंधन है। ये संबंध दिखाते हैं कि आत्मा स्वयं दूसरे से कहां बंधी है।')),
    fourth,
  }
}

// ── Karma debt (rin) ──

function rinItems(c: MCtx): RinItem[] {
  const items: RinItem[] = []
  const l7 = L7(c), s7 = c.signOfHouse(7)
  const add = (id: string, kind: RinKind, text: Bi, v: Record<string, string | number> = {}) => items.push({ id, kind, kindName: c.t(RIN_KIND[kind]), text: c.f(text, v) })
  if (c.conj('Ra', 'Ve')) add('venus-rahu', 'node', bi('Rahu with Venus: an unfinished desire in love is carried into marriage.', 'शुक्र के साथ राहु: प्रेम की अधूरी इच्छा विवाह में आती है।'))
  if (c.rashi('Ra') === s7 || c.house('Ra') === 1) add('rahu-seventh', 'node', bi('Rahu on the 7th: the partner comes through an old hunger.', 'सातवें पर राहु: साथी पुरानी भूख के रास्ते आता है।'))
  const load = [6, 7, 8].reduce((n, h) => n + c.occ(h).length, 0)
  if (load >= 3 || ([6, 8].includes(c.house(l7)) && [6, 8].reduce((n, h) => n + c.occ(h).length, 0) >= 2)) {
    const heavy = c.occ(8).length > c.occ(6).length ? 'transformation' : 'service'
    add('load-678', heavy, bi('The 6th, 7th and 8th are heavily loaded ({n} planets): the marriage is a field of debt.', 'छठा, सातवां और आठवां भारी ({n} ग्रह): विवाह ऋण का क्षेत्र है।'), { n: load })
  }
  const l6 = c.lordOf(6), l11 = c.lordOf(11)
  for (const L of [l6, l11]) {
    if (L === l7) continue
    if (c.conj(L, l7) || c.aspects(L, c.rashi(l7))) {
      add(`sixth-${L}`, 'service', bi('The {h} lord {p} presses the 7th lord: a debt of service to the partner.', '{h} भाव का स्वामी {p} सप्तमेश पर दबाव डालता: साथी के प्रति सेवा का ऋण।'), { h: c.ord(L === l6 ? 6 : 11), p: c.gName(L) })
      break
    }
  }
  const l5 = c.lordOf(5), l9 = c.lordOf(9)
  if (c.house(l5) === 6 || c.house(l9) === 6) add('dharma-sixth', c.house(l9) === 6 ? 'guru' : 'children', bi('The {h} lord sits in the 6th: blessings are paid back through service.', '{h} भाव का स्वामी छठे में: आशीर्वाद सेवा से लौटाया जाता है।'), { h: c.ord(c.house(l9) === 6 ? 9 : 5) })
  const l8 = c.lordOf(8)
  if (c.house(l7) === 8 || (l8 !== l7 && c.conj(l8, l7))) add('mangalya', 'transformation', bi('The 7th lord meets the 8th: marriage transforms the native completely.', 'सप्तमेश आठवें से मिलता: विवाह जातक को पूरी तरह बदल देता है।'))
  if (c.house(l7) === 12 || c.house('Ve') === 12) add('twelfth', 'loss', bi('The 7th lord or Venus in the 12th: something is given up for the marriage.', 'सप्तमेश या शुक्र बारहवें में: विवाह के लिए कुछ छोड़ना पड़ता है।'))
  const d9s7 = c.d9SignOfHouse(7)
  const d9mal = (['Sa', 'Ma', 'Ra'] as const).filter((m) => c.d9Rashi(m) === d9s7)
  if (d9mal.length || [6, 8, 12].includes(c.d9House(c.d9LordOf(7)))) add('d9-seventh', 'partner', bi('The D9 7th is reflected ({p}): the debt is towards the partner.', 'नवांश का सातवां प्रतिबिंबित ({p}): ऋण साथी के प्रति है।'), { p: d9mal.length ? d9mal.map(c.gName).join(', ') : c.f(bi('its lord in the {h}', 'उसका स्वामी {h} भाव में'), { h: c.ord(c.d9House(c.d9LordOf(7))) }) })
  if (c.d9Rashi('Ma') && (c.d9Rashi('Ma') === c.d9Rashi('Ve') || c.d9Aspects('Ma', c.d9Rashi('Ve')))) add('d9-mars-venus', 'partner', bi('In D9 Mars holds Venus: passion and conflict are owed.', 'नवांश में मंगल शुक्र को पकड़े: जुनून और संघर्ष का ऋण।'))
  return items
}

function buildRin(c: MCtx): RinReport {
  const items = rinItems(c)
  const endings: Finding[] = []
  const s2 = c.signOfHouse(2), s4 = c.signOfHouse(4), s8 = c.signOfHouse(8)
  if (touches(c, 'Sa', s2) || touches(c, 'Sa', s4) || c.linked('Sa', c.lordOf(2)) || c.linked('Sa', c.lordOf(4))) endings.push({ tone: 'pass', text: c.t(bi('Saturn touches the 2nd or 4th: responsibility can be accepted, and the debt closes.', 'शनि दूसरे या चौथे से जुड़ा: जिम्मेदारी स्वीकार हो सकती है, और ऋण बंद होता है।')) })
  if (touches(c, 'Sa', s8) || c.linked('Sa', c.lordOf(8))) endings.push({ tone: 'pass', text: c.t(bi('Saturn is linked to the 8th: the debt can be finished through endurance.', 'शनि आठवें से जुड़ा: सहनशीलता से ऋण पूरा हो सकता है।')) })
  const l5 = c.lordOf(5), l9 = c.lordOf(9)
  const fiveNine = (!c.weak(l5) && !c.weak(l9)) || c.linked(l5, l9) || (c.jupiterOn(c.signOfHouse(5)) && c.jupiterOn(c.signOfHouse(9)))
  if (fiveNine) endings.push({ tone: 'pass', text: c.t(bi('The 5th (realisation) and 9th (an understanding one can accept) are active: the debt can end in understanding.', 'पांचवां (अनुभूति) और नवां (स्वीकार करने योग्य समझ) सक्रिय: ऋण समझ में समाप्त हो सकता है।')) })
  if (!endings.length) endings.push({ tone: 'warn', text: c.t(bi('No clear closing sign: the debt tends to end only when the suffering is complete.', 'बंद होने का कोई स्पष्ट संकेत नहीं: ऋण प्रायः कष्ट पूरा होने पर ही खत्म होता है।')) })

  // Rahu-Saturn periods between 18 and 60 keep triggering marriage.
  const triggers: RinReport['triggers'] = []
  for (const md of c.chart.dashas?.vimshottari ?? []) {
    for (const ad of md.children ?? []) {
      const pair = `${md.lord}${ad.lord}`
      if (pair !== 'RaSa' && pair !== 'SaRa') continue
      const s = toDate(ad.start), e = toDate(ad.end)
      if (!s || !e) continue
      const age = ageAt(c, s)
      if (age < 16 || age > 62) continue
      triggers.push({ md: c.gName(md.lord), ad: c.gName(ad.lord), start: ymd(s), end: ymd(e), age })
    }
  }
  return {
    items, count: items.length, endings, triggers,
    text: c.t(items.length === 0
      ? bi('No clear debt pattern: this marriage reads as a karma bond without a heavy debt.', 'कोई स्पष्ट ऋण नहीं: यह विवाह भारी ऋण के बिना कर्म बंधन के रूप में पढ़ता है।')
      : items.length === 1
        ? bi('One debt pattern shows. In a debt relationship the bottom line is "I cannot leave".', 'एक ऋण दिखता है। ऋण वाले रिश्ते की जड़ है "मैं छोड़ नहीं पा रहा"।')
        : bi('Several debt patterns show; each is a separate debt. Expect the "I cannot leave" pull, and read the other chart too.', 'कई ऋण दिखते हैं; हर एक अलग ऋण है। "मैं छोड़ नहीं पा रहा" वाला खिंचाव अपेक्षित है, और दूसरी कुंडली भी पढ़ें।')),
    caveat: c.t(bi('Where a debt is confirmed, no remedy works for that relationship — counselling and acceptance do. This lab marks patterns; only conversation confirms a debt.', 'जहां ऋण पक्का हो, उस रिश्ते के लिए कोई उपाय काम नहीं करता — परामर्श और स्वीकार्यता करते हैं। यह लैब ढर्रे दिखाती है; ऋण की पुष्टि केवल बातचीत से होती है।')),
  }
}

// ── Marriage energies ──

function buildTypes(c: MCtx, moon: MoonReport): TypesReport {
  const s7 = c.signOfHouse(7), l7 = L7(c)
  const scoreOf = (id: TypeId): number => {
    const p = TYPE_PLANET[id]
    let s = 0
    switch (id) {
      case 'venus':
        s += 1 + (isStrong(c, 'Ve') ? 1.5 : levelOf(c, 'Ve') === 'weak' ? -0.5 : 0)
        if (linkedTo7(c, 'Ve')) s += 1.5
        if ([1, 7].includes(c.house('Ve'))) s += 0.5
        break
      case 'jupiter':
        s += isStrong(c, 'Ju') ? 1.5 : levelOf(c, 'Ju') === 'weak' ? -0.5 : 0.5
        if (touches(c, 'Ju', s7) || (l7 !== 'Ju' && c.jupiterOn(c.rashi(l7)))) s += 1.5
        if (touches(c, 'Ju', c.asc)) s += 0.5
        if (l7 === 'Ju') s += 1
        break
      case 'moon':
        if (moon.linked) s += 2
        if (c.house('Mo') === 1) s += 1
        if (l7 === 'Mo') s += 1
        if (c.moonWeak) s += 0.5
        break
      case 'saturn':
        if (touches(c, 'Sa', s7)) s += 1.5
        if (l7 === 'Sa') s += 1.5
        else if (c.linked('Sa', l7)) s += 1
        if (c.conj('Sa', 'Ve') || c.aspects('Sa', c.rashi('Ve'))) s += 0.5
        if (c.conj('Sa', 'Mo')) s += 0.5
        break
      case 'rahu':
        if (c.rashi('Ra') === s7 || c.house('Ra') === 1) s += 2
        if (c.conj('Ra', 'Ve')) s += 1.5
        if (c.conj('Ra', l7)) s += 1
        if (c.house('Ra') === 5) s += 1
        break
    }
    void p
    return Math.max(0, r1(s))
  }
  const scores = TYPE_ORDER.map((id): TypeScore => ({
    id, name: c.t(MARRIAGE_TYPE[id].name), core: c.t(MARRIAGE_TYPE[id].core), score: scoreOf(id),
    text: c.t(MARRIAGE_TYPE[id].text), watch: c.t(MARRIAGE_TYPE[id].watch),
  }))
  const primary = [...scores].sort((a, b) => b.score - a.score)[0]!
  return {
    primary: primary.id, scores,
    text: c.f(bi('The strongest energy in this marriage is {n}: {k}. Every marriage carries all five; this one leads.', 'इस विवाह में सबसे प्रबल ऊर्जा {n}: {k}। हर विवाह में पांचों होती हैं; यह आगे चलती है।'), { n: primary.name, k: primary.core }),
  }
}

function rahuStrong(c: MCtx): boolean {
  return [3, 6, 10, 11].includes(c.house('Ra')) || [2, 3, 6, 11].includes(c.rashi('Ra'))
}

function buildVJ(c: MCtx): VenusJupiter {
  const why = (id: string) => {
    const a = c.planetAffl(id)
    const out = [...a.reasons]
    const p = c.g(id)
    if (p && ['exalted', 'own', 'moolatrikona'].includes(p.dignity)) out.unshift(c.t(DIGNITY[p.dignity]!))
    const d9 = c.varga('D9', id)
    if (d9?.dignity === 'debilitated') out.push(c.t(bi('debilitated in D9', 'नवांश में नीच')))
    if (d9 && ['exalted', 'own', 'moolatrikona'].includes(d9.dignity)) out.push(c.t(bi('dignified in D9', 'नवांश में गरिमा')))
    if (['Ra', 'Ke'].some((n) => c.conj(id, n))) out.push(c.t(bi('on the nodal axis', 'राहु-केतु अक्ष पर')))
    return out.length ? out : [c.t(bi('no strong mark either way', 'किसी ओर कोई बड़ा चिह्न नहीं'))]
  }
  const lv = (id: string): Level => {
    const d9 = c.varga('D9', id)
    let base = levelOf(c, id)
    if (base === 'balanced' && d9?.dignity === 'debilitated') base = 'weak'
    if (base === 'balanced' && ['Ra', 'Ke'].some((n) => c.conj(id, n))) base = 'weak'
    return base
  }
  const venus = lv('Ve'), jupiter = lv('Ju')
  const v = venus === 'weak' ? 'weak' : 'strong'
  const j = jupiter === 'weak' ? 'weak' : 'strong'
  const quadKey = `${v}-${j}`
  const Q = VJ_QUAD[quadKey]!
  const rs = rahuStrong(c)
  const rescue: Finding[] = []
  if (quadKey === 'weak-weak') {
    if (c.waxing && !c.moonWeak && ['Mo', 'Ve'].includes(SIGN_LORD[c.rashi('Mo') as Rashi])) rescue.push({ tone: 'pass', text: c.t(bi('A strong waxing Moon in Cancer or Taurus steadies the emotions.', 'कर्क या वृषभ में बली शुक्ल चंद्र भावनाओं को स्थिर करता है।')) })
    else if (c.waxing && !c.moonWeak) rescue.push({ tone: 'pass', text: c.t(bi('A waxing, well-lit Moon steadies the emotions.', 'शुक्ल पक्ष का उज्ज्वल चंद्र भावनाओं को स्थिर करता है।')) })
    if (isStrong(c, 'Sa') && !c.afflicted('Sa')) rescue.push({ tone: 'pass', text: c.t(bi('A strong Saturn gives discipline.', 'बली शनि अनुशासन देता है।')) })
    const jd9 = c.varga('D9', 'Ju')
    if (jd9 && (['exalted', 'own', 'moolatrikona'].includes(jd9.dignity) || [1, 4, 5, 7, 9, 10].includes(c.d9House('Ju')))) rescue.push({ tone: 'pass', text: c.t(bi('Jupiter is strong in D9: ethics and realisation come quickly.', 'नवांश में गुरु बली: नैतिकता और अनुभूति जल्दी आती है।')) })
    if (!rescue.length) rescue.push({ tone: 'warn', text: c.t(bi('Neither the Moon, Saturn nor the D9 Jupiter offers a rescue: guidance has to be long and patient.', 'न चंद्र, न शनि, न नवांश का गुरु सहारा देता: मार्गदर्शन लंबा और धैर्यपूर्ण चाहिए।')) })
  }
  return {
    venus, jupiter, venusReasons: why('Ve'), jupiterReasons: why('Ju'), quadKey,
    name: c.t(Q.name), text: c.t(Q.text), signs: Q.signs.map(c.t),
    rahuStrong: rs,
    rahuText: quadKey === 'weak-weak' && rs ? `${c.t(VJ_RAHU.text)} ${c.t(VJ_RAHU.remedy)}` : null,
    rescue,
  }
}

// ── The Moon ──

function buildMoon(c: MCtx, seventh: SeventhReport): MoonReport {
  const mo = c.g('Mo')!
  const s7 = c.signOfHouse(7), l7 = L7(c)
  const linkReasons: string[] = []
  if (c.rashi('Mo') === s7) linkReasons.push(c.t(bi('the Moon sits in the 7th', 'चंद्र सातवें में')))
  if (c.aspects('Mo', s7)) linkReasons.push(c.t(bi('the Moon aspects the 7th', 'चंद्र सातवें को देखता')))
  if (l7 === 'Mo') linkReasons.push(c.t(bi('the Moon rules the 7th', 'चंद्र सातवें का स्वामी')))
  else if (c.conj('Mo', l7)) linkReasons.push(c.t(bi('the Moon sits with the 7th lord', 'चंद्र सप्तमेश के साथ')))
  if (c.d9House('Mo') === 7 || (c.d9Rashi('Mo') && c.d9Rashi('Mo') === c.d9Rashi(c.d9LordOf(7)) && c.d9LordOf(7) !== 'Mo')) linkReasons.push(c.t(bi('in D9 the Moon is tied to the 7th', 'नवांश में चंद्र सातवें से जुड़ा')))
  const linked = linkReasons.length > 0

  const insecureReasons: string[] = []
  for (const n of ['Ra', 'Ke', 'Sa'] as const) if (c.conj('Mo', n)) insecureReasons.push(c.f(bi('with {p}', '{p} के साथ'), { p: c.gName(n) }))
  if (!c.conj('Mo', 'Sa') && c.aspects('Sa', c.rashi('Mo'))) insecureReasons.push(c.t(bi('Saturn aspects it', 'शनि की दृष्टि')))
  if (c.debil('Mo')) insecureReasons.push(c.t(bi('debilitated', 'नीच')))
  if ([6, 8, 12].includes(c.house('Mo')) && c.moonWeak) insecureReasons.push(c.f(bi('weak in the {h}', '{h} भाव में दुर्बल'), { h: c.ord(c.house('Mo')) }))
  else if (c.moonWeak) insecureReasons.push(c.t(bi('dark (little light)', 'क्षीण (कम प्रकाश)')))
  if (c.papakartari(c.rashi('Mo'), 'Mo')) insecureReasons.push(c.t(bi('hemmed by malefics', 'पाप कर्तरी में')))
  const security: MoonReport['security'] = insecureReasons.length >= 2 ? 'insecure' : insecureReasons.length === 1 ? 'mixed' : 'secure'

  const selfReasons: string[] = []
  const satBalanced = !c.afflicted('Sa') && !c.debil('Sa') && !c.conj('Sa', 'Ra')
  if ([4, 9, 12].includes(c.house('Mo')) && satBalanced) selfReasons.push(c.f(bi('Moon in the {h} with a balanced Saturn', '{h} भाव में चंद्र, शनि संतुलित'), { h: c.ord(c.house('Mo')) }))
  const own = ['own', 'exalted'].includes(mo.dignity)
  if (own && c.waxing && !c.moonWeak && !['Ra', 'Ke'].some((n) => c.conj('Mo', n))) selfReasons.push(c.t(bi('a strong, waxing Moon in its own or exalted sign', 'अपनी या उच्च राशि में बली शुक्ल चंद्र')))
  const mb = c.chart.ashtakavarga?.bav?.Mo?.bindus?.[c.rashi('Mo') - 1]
  if (mb != null && mb >= 5 && c.waxing && security === 'secure') selfReasons.push(c.f(bi('its own bhinnashtakavarga gives it {n} points', 'अपना भिन्नाष्टक उसे {n} अंक देता'), { n: mb }))
  const selfSufficient = selfReasons.length > 0 && security !== 'insecure'

  const sevenStrong = c.houseAffl(7).score < 1.5 && !c.weak(l7)
  const combos = MOON_COMBO.map((m) => {
    let on = false
    if (selfSufficient) {
      if (m.id === 'weak7') on = !sevenStrong
      if (m.id === 'strong7') on = sevenStrong
      if (m.id === 'weakVK') on = c.weak('Ve') || c.afflicted('Ve') || c.afflicted('Ke')
      if (m.id === 'strongJu') on = isStrong(c, 'Ju') && !c.afflicted('Ju')
    }
    return { id: m.id, when: c.t(m.when), result: c.t(m.result), on }
  })

  const behaviours: string[] = []
  if (linked && security !== 'secure') {
    behaviours.push(...[
      bi('doubts the partner', 'साथी पर शक'), bi('emotional dependence — a day apart feels far', 'भावनात्मक निर्भरता — एक दिन की दूरी भी बहुत लगती'),
      bi('fear of abandonment', 'छोड़े जाने का डर'), bi('decisions in a mood swing', 'मूड में फैसले'),
      bi('testing the partner: "let us see how much they love me"', 'साथी की परीक्षा: "देखते हैं कितना प्यार करता है"'),
    ].map(c.t))
  }
  const text = c.t(linked
    ? security === 'insecure'
      ? bi('An insecure Moon tied to the 7th: the marriage can become an emotional war zone. The need is assurance, and no assurance satisfies insecurity — the partner is a mirror, not a healer.', 'सातवें से जुड़ा असुरक्षित चंद्र: विवाह भावनात्मक युद्ध क्षेत्र बन सकता है। जरूरत आश्वासन की है, और कोई आश्वासन असुरक्षा को संतुष्ट नहीं करता — साथी दर्पण है, इलाज करने वाला नहीं।')
      : bi('The Moon is tied to the 7th: emotions are on open display in this marriage. Read whether they settle into security or keep searching — for the mother, for nurture.', 'चंद्र सातवें से जुड़ा: इस विवाह में भावनाएं खुलकर दिखती हैं। पढ़ें कि वे सुरक्षा में ठहरती हैं या खोजती रहती हैं — मां को, पोषण को।')
    : bi('The Moon is not tied to the 7th: emotions stay out of the marriage\'s centre, and the marriage tends to stay stable one way or another.', 'चंद्र सातवें से नहीं जुड़ा: भावनाएं विवाह के केंद्र से बाहर रहती हैं, और विवाह किसी न किसी तरह स्थिर रहता है।'))
  void seventh
  return {
    signName: c.signName(mo.rashi), nakshatra: c.nakName(mo.nakshatraIndex), waxing: c.waxing,
    linked, linkReasons, security, insecureReasons, selfSufficient, selfReasons, combos, behaviours, text,
  }
}

function buildSaturnMoon(c: MCtx): SaturnMoon | null {
  const conj = c.conj('Sa', 'Mo')
  const asp = !conj && (c.aspects('Sa', c.rashi('Mo')) || c.aspects('Mo', c.rashi('Sa')))
  if (!conj && !asp) return null
  const sa = c.g('Sa')!
  const good: string[] = []
  const bad: string[] = []
  if (['exalted', 'own', 'moolatrikona'].includes(sa.dignity)) good.push(c.t(DIGNITY[sa.dignity]!))
  else if (['friend', 'great_friend'].includes(sa.dignity)) good.push(c.t(bi('in a friendly sign', 'मित्र राशि में')))
  if (sa.dignity === 'debilitated') bad.push(c.t(bi('Saturn debilitated', 'शनि नीच')))
  if (c.conj('Sa', 'Ra')) bad.push(c.t(bi('Saturn with Rahu', 'शनि राहु के साथ')))
  if ([6, 8, 12].includes(c.house('Sa'))) bad.push(c.f(bi('Saturn pressed in the {h}', 'शनि {h} भाव में दबा'), { h: c.ord(c.house('Sa')) }))
  if (c.papakartari(sa.rashi, 'Sa')) bad.push(c.t(bi('Saturn hemmed', 'शनि पाप कर्तरी में')))
  if (c.moonWeak) bad.push(c.t(bi('the Moon very weak', 'चंद्र बहुत दुर्बल')))
  const state: SaturnMoon['state'] = good.length && !bad.length ? 'stabilising' : bad.length >= 2 || (bad.length && !good.length) ? 'suppressing' : 'mixed'
  const early = isStrong(c, 'Ju') && !c.weak('Ve') && state === 'stabilising'
  return {
    mode: conj ? 'conjunct' : 'aspect', state, reasons: [...good, ...bad],
    text: c.t(state === 'stabilising'
      ? bi('Saturn steadies the Moon: emotional maturity — fewer tears, less panic, staying in the relationship. Vish yoga is not always poison.', 'शनि चंद्र को स्थिर करता है: भावनात्मक परिपक्वता — कम आंसू, कम घबराहट, रिश्ते में टिके रहना। विष योग हमेशा विष नहीं।')
      : state === 'suppressing'
        ? bi('Saturn presses the Moon: strong outside, broken inside; feelings are not shown, intimacy is feared, and the marriage runs on a practical platform.', 'शनि चंद्र को दबाता है: बाहर मजबूत, भीतर टूटा; भावनाएं नहीं दिखतीं, निकटता से डर, और विवाह व्यावहारिक मंच पर चलता है।')
        : bi('Saturn both steadies and presses the Moon: mature on some days, withdrawn on others.', 'शनि चंद्र को स्थिर भी करता है और दबाता भी: किसी दिन परिपक्व, किसी दिन सिमटा हुआ।')),
    guidance: c.t(early
      ? bi('Jupiter strong, Venus steady and Saturn well placed: love can open before 28.', 'गुरु बली, शुक्र स्थिर और शनि अच्छी स्थिति में: प्रेम 28 से पहले भी खुल सकता है।')
      : bi('"I like you" runs long before "I love you". Stability in love comes after about 28–35. An arranged marriage suits it, or a love that grew slowly; an early or forced marriage does not hold.', '"पसंद" बहुत लंबा चलता है "प्रेम" से पहले। प्रेम में स्थिरता लगभग 28–35 के बाद। व्यवस्थित विवाह या धीरे बढ़ा प्रेम उपयुक्त; जल्दी या जबरदस्ती का विवाह नहीं टिकता।')),
    early,
  }
}

// ── Class rules as checks ──

function buildChecks(c: MCtx): Check[] {
  const out: Check[] = []
  const add = (id: string, label: Bi, tone: Tone, text: string) => out.push({ id, label: c.t(label), tone, text })
  const s7 = c.signOfHouse(7), l7 = L7(c), l1 = c.lordOf(1)

  // Mars and abuse: a troubled Mars needs an aspect on the 7th side and a malefic tie to the 7th
  const marsTrouble = c.debil('Ma') || c.afflicted('Ma')
  const marsOn = [1, 2, 7, 10].filter((h) => touches(c, 'Ma', c.signOfHouse(h)))
  const marsReaches7 = c.aspects('Ma', s7) || c.rashi('Ma') === s7 || c.linked('Ma', l7)
  const malefic7 = (['Sa', 'Ra', 'Ke', 'Su'] as const).some((m) => touches(c, m, s7) || (m !== l7 && c.conj(m, l7))) || c.afflicted(l7)
  if (marsTrouble && marsReaches7 && malefic7) {
    const parts = marsOn.map((h) => c.t(h === 1 ? bi('the body (lagna)', 'शरीर (लग्न)') : h === 2 ? bi('speech (2nd)', 'वाणी (दूसरा)') : h === 7 ? bi('the partner (7th)', 'साथी (सातवां)') : bi('career (10th)', 'करियर (दसवां)')))
    add('mars-abuse', bi('Mars and abuse', 'मंगल और दुर्व्यवहार'), 'warn', c.f(bi('A troubled Mars ({w}) reaches {p}, and a malefic also holds the 7th side. For abuse the karaka is Mars, but only with this tie; verbal and psychological hurt is worse than physical. Check before speaking.', 'पीड़ित मंगल ({w}) {p} तक पहुंचता है, और सातवें पक्ष पर पापी भी है। दुर्व्यवहार का कारक मंगल है, पर केवल इस संबंध के साथ; मौखिक और मानसिक चोट शारीरिक से बुरी है। बोलने से पहले जांचें।'), { w: place(c, 'Ma'), p: parts.join(', ') || c.t(bi('the 7th lord', 'सप्तमेश')) }))
  } else if (c.debil('Ma') && marsReaches7) {
    add('mars-debil', bi('A debilitated Mars alone', 'अकेला नीच मंगल'), 'info', c.t(bi('Mars is debilitated and touches the 7th, but no other malefic holds it: this is not abuse by itself — taunts and pressed anger are the commoner result. Divert the energy.', 'मंगल नीच है और सातवें को छूता है, पर कोई दूसरा पापी उसे नहीं पकड़ता: यह अपने आप दुर्व्यवहार नहीं — ताने और दबा गुस्सा अधिक आम फल हैं। ऊर्जा को मोड़ें।')))
  }
  // Victim posture
  if ([10, 11].includes(c.rashi('Mo')) && (c.conj('Mo', 'Ma') || c.aspects('Ma', c.rashi('Mo')))) add('victim-moon', bi('The wronged one', 'सताया हुआ'), 'info', c.t(bi('The Moon in Saturn\'s sign under Mars: the native tends to tell the story as the one who was wronged. Hear both sides before reading the marriage.', 'शनि की राशि का चंद्र मंगल के प्रभाव में: जातक कहानी प्रायः सताए हुए की तरह सुनाता है। विवाह पढ़ने से पहले दोनों पक्ष सुनें।')))
  // Eloping: 5th and 7th joined with the lagna, and the 4th (leaving home)
  const l5 = c.lordOf(5)
  const love = l5 !== l7 && (c.linked(l5, l7) || c.conj(l5, l7)) && (c.linked(l5, l1) || c.linked(l7, l1) || l1 === l5 || l1 === l7)
  const leaveHome = [12, 3, 9].includes(c.house(c.lordOf(4))) || c.houseAffl(4).score >= 2
  if (love && leaveHome) add('eloping', bi('Leaving home for love', 'प्रेम के लिए घर छोड़ना'), 'info', c.f(bi('The 5th and 7th lords are joined with the lagna, and the 4th (home) is pulled away — its lord in the {h}{x}. The class reads this group for a love that may leave home; confirm with the 12th, 3rd or 9th.', 'पंचमेश और सप्तमेश लग्न से जुड़े, और चौथा (घर) खिंचा हुआ — उसका स्वामी {h} में{x}। कक्षा इस समूह से ऐसा प्रेम पढ़ती है जो घर छोड़ सकता है; बारहवें, तीसरे या नवें से पुष्टि करें।'), { h: c.ord(c.house(c.lordOf(4))), x: c.houseAffl(4).score >= 2 ? c.t(bi(', and the 4th is afflicted', ', और चौथा पीड़ित')) : '' }))
  if (FIRE.has(c.rashi('Mo')) && WATER.has(c.rashi('Ma'))) add('moon-fire-mars-water', bi('Fire Moon, water Mars', 'अग्नि चंद्र, जल मंगल'), 'warn', c.t(bi('A Moon in a fire sign with Mars in a water sign: the hurt in this marriage is emotional first.', 'अग्नि राशि का चंद्र और जल राशि का मंगल: इस विवाह में चोट पहले भावनात्मक होती है।')))
  // Mercury taunts
  if ((c.g('Me')?.isRetro || c.afflicted('Me')) && (c.linked('Me', l7) || l7 === 'Me' || touches(c, 'Me', c.signOfHouse(2)))) add('mercury-taunts', bi('Mercury and words', 'बुध और शब्द'), 'warn', c.t(bi('A retrograde or afflicted Mercury tied to the 7th lord or the 2nd: words cut deeper than hands — the past dug up, comparisons made.', 'सप्तमेश या दूसरे से जुड़ा वक्री या पीड़ित बुध: शब्द हाथ से गहरे काटते हैं — पुरानी बातें, तुलना।')))
  // Hidden truth
  if (c.house('Ke') === 8) add('ketu-eighth', bi('Ketu in the mangalya', 'मांगल्य में केतु'), 'warn', c.f(bi('Ketu in the 8th ({s}): something already broken may be hidden at the marriage{v}. Verify facts before the wedding.', 'आठवें में केतु ({s}): विवाह में पहले से भंग कोई बात छिपाई जा सकती है{v}। शादी से पहले तथ्य जांचें।'), { s: c.signName(c.rashi('Ke')), v: SIGN_LORD[c.rashi('Ke') as Rashi] === 'Ve' ? c.t(bi(' — in a Venus sign, the rule applies fully', ' — शुक्र की राशि में, नियम पूरी तरह लागू')) : '' }))
  const s3of7 = c.signOfHouse(9)
  const malOn3of7 = (['Ma', 'Sa'] as const).filter((m) => c.rashi(m) === s3of7)
  if (malOn3of7.length) add('third-from-seventh', bi('The partner\'s arms', 'साथी की भुजाएं'), 'info', c.f(bi('{p} in the 3rd from the 7th: watch the partner\'s right side — arms, shoulders, nerves.', 'सातवें से तीसरे में {p}: साथी का दाहिना भाग देखें — भुजाएं, कंधे, नसें।'), { p: malOn3of7.map(c.gName).join(', ') }))
  // Identity marriage
  if (l7 !== 'Su' && c.conj('Su', l7)) add('identity', bi('Marriage for identity', 'पहचान के लिए विवाह'), 'info', c.t(bi('The 7th lord sits with the Sun: marriage changes the identity — name, standing. Let identity come as a by-product; chasing it brings pain.', 'सप्तमेश सूर्य के साथ: विवाह पहचान बदलता है — नाम, स्थान। पहचान को उप-उत्पाद की तरह आने दें; उसका पीछा पीड़ा देता है।')))
  if (c.house(l1) === 12) add('lagna-lord-twelfth', bi('Every transformation uneasy', 'हर रूपांतरण असहज'), 'warn', c.t(bi('The lagna lord in the 12th: the self transforms with each new chapter, and each change costs something emotionally.', 'लग्नेश बारहवें में: हर नए अध्याय के साथ स्वयं बदलता है, और हर बदलाव भावनात्मक कीमत लेता है।')))
  // High expectations
  const l3 = c.lordOf(3)
  if (c.house(l3) === 11 && c.house(l7) === 11) add('kama-eleventh', bi('Very high expectations', 'बहुत ऊंची अपेक्षाएं'), 'warn', c.t(bi('The 3rd and 7th lords (kama houses) sit in the 11th: expectations from the marriage are very high.', 'तीसरे और सातवें (काम भाव) के स्वामी ग्यारहवें में: विवाह से अपेक्षाएं बहुत ऊंची।')))
  // Ketu-Venus three relationships
  if (c.conj('Ke', 'Ve')) add('ketu-venus', bi('Ketu with Venus', 'शुक्र के साथ केतु'), 'info', c.t(bi('Ketu with Venus brings three strong relationships: the first almost a marriage, the second marries or nearly, then a third.', 'शुक्र के साथ केतु तीन मजबूत रिश्ते लाता है: पहला लगभग विवाह, दूसरा विवाह या लगभग, फिर तीसरा।')))
  // More than one tie
  const dualReasons: string[] = []
  if (DUAL.has(s7) && DUAL.has(c.rashi(l7))) dualReasons.push(c.t(bi('a dual sign on the 7th and its lord in a dual sign', 'सातवें पर द्विस्वभाव राशि और स्वामी भी द्विस्वभाव में')))
  if (c.occ(7).length >= 2) dualReasons.push(c.t(bi('two or more planets in the 7th', 'सातवें में दो या अधिक ग्रह')))
  if (c.house(c.lordOf(11)) === 7 && DUAL.has(s7)) dualReasons.push(c.t(bi('the 11th lord in a dual 7th', 'द्विस्वभाव सातवें में एकादशेश')))
  if (dualReasons.length) add('more-than-one', bi('More than one tie', 'एक से अधिक बंधन'), 'info', c.f(bi('{r}: more than one serious tie is possible. Never judge this from the 11th alone.', '{r}: एक से अधिक गंभीर बंधन संभव। इसे कभी केवल ग्यारहवें से न आंकें।'), { r: dualReasons.join('; ') }))
  // 5th active, 7th silent
  const fifthActive = c.occ(5).length >= 2 || (isStrong(c, c.lordOf(5)) && [1, 4, 5, 10].includes(c.house(c.lordOf(5))))
  const seventhSilent = c.occ(7).length === 0 && c.aspectersOf(s7).length <= 1 && ([6, 8, 12].includes(c.house(l7)) || !NINE.some((id) => id !== l7 && c.linked(id, l7)))
  if (fifthActive && seventhSilent) add('fifth-loud', bi('Loud 5th, silent 7th', 'मुखर पांचवां, शांत सातवां'), 'warn', c.t(bi('A hyperactive 5th with a silent 7th: affairs and admirers, but nothing materialises — one relationship to the next.', 'अति सक्रिय पांचवां और शांत सातवां: प्रेम संबंध और प्रशंसक, पर कुछ साकार नहीं — एक रिश्ते से दूसरे पर।')))
  // Jupiter / Saturn in Virgo
  for (const p of ['Ju', 'Sa'] as const) if (c.rashi(p) === 6) add(`${p}-virgo`, p === 'Ju' ? bi('Jupiter in Virgo', 'कन्या में गुरु') : bi('Saturn in Virgo', 'कन्या में शनि'), 'warn', c.t(p === 'Sa' ? bi('Saturn in Virgo is indecisive about marriage — yes one day, no the next, before and after the wedding. It may hurry the marriage and sour it rather than delay it.', 'कन्या का शनि विवाह को लेकर अनिर्णायक — कभी हां कभी ना, शादी से पहले और बाद। यह विवाह को टालने के बजाय जल्दी कराकर खटास दे सकता है।') : bi('Jupiter in Virgo does not give the family blessing easily in marriage matters.', 'कन्या का गुरु विवाह के मामलों में परिवार का आशीर्वाद आसानी से नहीं देता।')))
  // Venus combust / war with Jupiter
  if (c.g('Ve')?.isCombust) add('venus-set', bi('Venus set at birth', 'जन्म में शुक्र अस्त'), 'warn', c.t(bi('Venus is combust at birth. Just as no wedding muhurta is fixed while Venus is set, the experiences of marriage come veiled — clarity comes late.', 'जन्म में शुक्र अस्त। जैसे शुक्र अस्त होने पर विवाह मुहूर्त नहीं निकलता, विवाह के अनुभव ढके आते हैं — स्पष्टता देर से।')))
  const ve = c.g('Ve'), ju = c.g('Ju')
  if (ve && ju && ve.rashi === ju.rashi && Math.abs(ve.degree - ju.degree) < 1) add('venus-jupiter-war', bi('Venus and Jupiter at war', 'शुक्र और गुरु का युद्ध'), 'warn', c.f(bi('Venus and Jupiter within a degree: a planetary war; {w} wins on degree. Venus is the seed, Jupiter the progeny — the class tied this war to conception trouble on both sides. Read it with D7; a conception muhurta or medical help can bypass it.', 'शुक्र और गुरु एक अंश के भीतर: ग्रह युद्ध; अंश से {w} जीतता है। शुक्र बीज है, गुरु संतान — कक्षा ने इस युद्ध को दोनों ओर गर्भधारण की कठिनाई से जोड़ा। सप्तांश के साथ पढ़ें; गर्भाधान का मुहूर्त या चिकित्सा सहायता इसे पार कर सकती है।'), { w: c.gName(ve.degree < ju.degree ? 'Ve' : 'Ju') }))
  // Malefic in the 7th as strength
  const malIn7 = (['Sa', 'Ma', 'Ra'] as const).filter((m) => c.rashi(m) === s7)
  if (malIn7.length) add('malefic-seventh', bi('A malefic in the 7th', 'सातवें में पापी'), 'info', c.f(bi('{p} in the 7th gives strength to fight in the grihastha exam — it is not a verdict of doom. Check the lagna as well.', 'सातवें में {p} गृहस्थ की परीक्षा में लड़ने की शक्ति देता है — यह विनाश का निर्णय नहीं। लग्न भी देखें।'), { p: malIn7.map(c.gName).join(', ') }))
  // Upachaya (3-6-11) vs dharma (1-5-9)
  const up = [3, 6, 11].filter((h) => c.occ(h).some((p) => ['Sa', 'Ma', 'Ra', 'Su'].includes(p)) || isStrong(c, c.lordOf(h))).length
  const dh = [1, 5, 9].filter((h) => c.occ(h).some((p) => BENEFIC.has(p))).length
  if (dh >= 2 && up === 0) add('dharma-no-upachaya', bi('Gentle 1-5-9, weak 3-6-11', 'कोमल 1-5-9, दुर्बल 3-6-11'), 'warn', c.t(bi('Benefics in the dharma trikona but nothing in 3-6-11: a gentle soul that will suffer in today\'s competitive world — it cannot be cunning.', 'धर्म त्रिकोण में शुभ पर 3-6-11 में कुछ नहीं: कोमल आत्मा जो आज की प्रतियोगी दुनिया में कष्ट सहेगी — चालाकी नहीं कर पाएगी।')))
  else if (up >= 2) add('upachaya', bi('Strong 3-6-11', 'बली 3-6-11'), 'pass', c.t(bi('The upachaya houses are strong: the native can network, compete and fight — today these matter as much as dharma.', 'उपचय भाव बली: जातक संपर्क बना सकता है, प्रतियोगिता और संघर्ष कर सकता है — आज ये धर्म जितने ही जरूरी हैं।')))
  if (['Ra', 'Ma'].some((p) => c.house(p) === 6)) add('sixth-fighter', bi('Rahu or Mars in the 6th', 'छठे में राहु या मंगल'), 'pass', c.t(bi('A 6th-house Rahu or Mars gives the aggression to fight and the passion to rise again after every fall.', 'छठे का राहु या मंगल लड़ने की आक्रामकता और हर गिरावट के बाद फिर उठने का जुनून देता है।')))
  // Obsession pattern
  if ((c.conj('Mo', 'Ma') || c.conj('Mo', 'Sa')) && c.house('Ra') === 5) add('obsession', bi('Obsession, not attachment', 'जुनून, लगाव नहीं'), 'warn', c.t(bi('The Moon with Mars or Saturn and Rahu in the 5th: stubbornness in relationships turns attachment into obsession.', 'चंद्र मंगल या शनि के साथ और पांचवें में राहु: रिश्तों में जिद लगाव को जुनून बना देती है।')))
  // Saturn-Moon-Rahu trine
  const tri = (a: string, b: string) => [1, 5, 9].includes(houseOf(c.rashi(b), c.rashi(a)))
  if (tri('Sa', 'Mo') && tri('Mo', 'Ra') && tri('Sa', 'Ra')) add('sa-mo-ra-trine', bi('Saturn, Moon and Rahu in trine', 'शनि, चंद्र और राहु त्रिकोण में'), 'info', c.t(bi('Saturn, the Moon and Rahu stand in mutual trines. The class marked this pattern for a later lesson: Rahu reshapes how Saturn handles the Moon.', 'शनि, चंद्र और राहु परस्पर त्रिकोण में। कक्षा ने यह ढर्रा आगे के पाठ के लिए रखा: राहु बदलता है कि शनि चंद्र को कैसे संभालता है।')))
  return out
}

// ── Jupiter-Ketu ──

function buildJupiterKetu(c: MCtx, venusWeak: boolean, seventh: SeventhReport, moon: MoonReport): JupiterKetu | null {
  const ju = c.g('Ju'), ke = c.g('Ke')
  if (!ju || !ke) return null
  const juNakLord = NAK_LORDS[ju.nakshatraIndex % 9], keNakLord = NAK_LORDS[ke.nakshatraIndex % 9]
  let link: Bi | null = null
  if (ju.rashi === ke.rashi) link = bi('together in one sign', 'एक राशि में साथ')
  else if (houseOf(ke.rashi, ju.rashi) === 7) link = bi('facing each other (1-7)', 'आमने-सामने (1-7)')
  else if (juNakLord === 'Ke' && keNakLord === 'Ju') link = bi('exchanging nakshatras', 'नक्षत्र परिवर्तन')
  else if (juNakLord === 'Ke' || keNakLord === 'Ju') link = bi('one in the other\'s nakshatra', 'एक दूसरे के नक्षत्र में')
  if (!link) return null
  const twelfthActive = c.occ(12).length > 0 || isStrong(c, c.lordOf(12))
  const wellPlaced = !c.debil('Ju') && ![6, 8].includes(c.house('Ju')) && ([1, 4, 5, 7, 9, 10].includes(c.house('Ju')) || twelfthActive)
  const level: JupiterKetu['level'] = wellPlaced ? 'high' : 'low'
  const reasons: string[] = []
  let ks = 0, js = 0
  const ketuNakCount = [...NINE.map((id) => c.g(id)?.nakshatraIndex ?? -1), nakOf(c.ascLon)].filter((i) => i >= 0 && NAK_LORDS[i % 9] === 'Ke').length
  if (ketuNakCount >= 3) { ks += 1; reasons.push(c.f(bi('{n} points sit in Ketu\'s nakshatras', '{n} बिंदु केतु के नक्षत्रों में'), { n: ketuNakCount })) }
  if (c.aspects('Sa', ke.rashi) || c.conj('Sa', 'Ke')) { ks += 1; reasons.push(c.t(bi('Saturn pours into Ketu', 'शनि अपनी ऊर्जा केतु में डालता'))) }
  if (ju.isCombust) { ks += 1; reasons.push(c.t(bi('Jupiter is combust', 'गुरु अस्त'))) }
  if (c.debil('Ju')) { ks += 1; reasons.push(c.t(bi('Jupiter is debilitated', 'गुरु नीच'))) }
  if (juNakLord === 'Ke') { ks += 0.5; reasons.push(c.t(bi('Jupiter sits in a Ketu nakshatra', 'गुरु केतु के नक्षत्र में'))) }
  if (['exalted', 'own', 'moolatrikona'].includes(ju.dignity)) { js += 1; reasons.push(c.t(bi('Jupiter is dignified', 'गुरु गरिमा में'))) }
  if ((c.ratio('Ju') ?? 0) >= 1.25) { js += 0.5; reasons.push(c.t(bi('Jupiter has shadbala to spare', 'गुरु का षड्बल पर्याप्त'))) }
  if (keNakLord === 'Ju') { js += 0.5; reasons.push(c.t(bi('Ketu sits in a Jupiter nakshatra', 'केतु गुरु के नक्षत्र में'))) }
  if (ju.rashi === ke.rashi && ju.degree < ke.degree) { js += 0.5; reasons.push(c.t(bi('Jupiter leads on degree', 'अंश में गुरु आगे'))) }
  const dominant: JupiterKetu['dominant'] = ks > js ? 'Ke' : js > ks ? 'Ju' : 'even'
  const satPatient = !c.weak('Sa')
  const rahu57 = [5, 7].includes(c.house('Ra')) || c.conj('Ra', L7(c))
  let outcome: JupiterKetu['outcome'] = 'mixed'
  if (dominant === 'Ke' && venusWeak && !seventh.struggle && satPatient) outcome = 'single'
  else if (dominant !== 'Ke' && !venusWeak && (rahu57 || moon.security !== 'secure')) outcome = 'repeat'
  const text = c.t(outcome === 'single'
    ? bi('Ketu cuts Jupiter, Venus is weak, the 7th is calm and Saturn gives patience: the soul feels complete on its own. Marriage may never feel needed — not vairagya, independence.', 'केतु गुरु को काटता, शुक्र दुर्बल, सातवां शांत और शनि धैर्य देता: आत्मा अकेले ही पूर्ण महसूस करती है। विवाह की जरूरत शायद कभी न लगे — वैराग्य नहीं, स्वतंत्रता।')
    : outcome === 'repeat'
      ? bi('Jupiter expands while Ketu says "not complete yet": the native seeks spiritual completeness in the partner, idealises, then is dissatisfied — relationship after relationship, until the native becomes quiet within.', 'गुरु बढ़ाता है जबकि केतु कहता है "अभी पूरा नहीं": जातक साथी में आध्यात्मिक पूर्णता खोजता है, आदर्श बनाता है, फिर असंतुष्ट — रिश्ते के बाद रिश्ता, जब तक भीतर शांत न हो जाए।')
      : level === 'high'
        ? bi('A high Jupiter-Ketu link: spirituality runs through the relationship. Decide who cuts whom before predicting single life or repeated ties.', 'ऊंचा गुरु-केतु संबंध: रिश्ते में आध्यात्मिकता बहती है। अकेला जीवन या बार-बार रिश्ते कहने से पहले तय करें कि कौन किसे काटता है।')
        : bi('A lower Jupiter-Ketu link: the native looks for meaning in the partner and is easily dissatisfied; the partner is often the emotional one.', 'निचला गुरु-केतु संबंध: जातक साथी में अर्थ खोजता है और जल्दी असंतुष्ट होता है; अक्सर साथी भावुक होता है।'))
  return { link: c.t(link), level, dominant, reasons, outcome, text }
}

// ── Unmarried yogas ──

function buildUnmarried(c: MCtx, seventh: SeventhReport, jk: JupiterKetu | null, moon: MoonReport, checks: Check[]): UnmarriedReport {
  const reasons: Finding[] = []
  let score = 0
  const add = (n: number, tone: Tone, x: Bi, v: Record<string, string | number> = {}) => { score += n; reasons.push({ tone, text: c.f(x, v) }) }
  if (seventh.quadrant === 'calm-detach') add(1.5, 'warn', bi('The 7th has neither struggle nor attachment.', 'सातवें में न संघर्ष, न आसक्ति।'))
  if (jk?.outcome === 'single') add(2, 'warn', bi('Jupiter-Ketu: Ketu dominant with weak Venus, a calm 7th and a patient Saturn.', 'गुरु-केतु: केतु हावी, शुक्र दुर्बल, सातवां शांत और शनि धैर्यवान।'))
  if (moon.selfSufficient && moon.combos.some((x) => x.on && x.id === 'weakVK')) add(1.5, 'warn', bi('A self-sufficient Moon with a weak Venus or Ketu.', 'आत्मनिर्भर चंद्र और दुर्बल शुक्र या केतु।'))
  if (checks.some((x) => x.id === 'fifth-loud')) add(1, 'info', bi('A loud 5th with a silent 7th — love, not marriage.', 'मुखर पांचवां और शांत सातवां — प्रेम, विवाह नहीं।'))
  const l7 = L7(c)
  if (c.houseAffl(7).score >= 3) add(1, 'warn', bi('The 7th is badly afflicted.', 'सातवां बुरी तरह पीड़ित।'))
  if ([6, 8, 12].includes(c.house(l7)) && c.afflicted(l7)) add(1, 'warn', bi('The 7th lord is afflicted in a dusthana.', 'सप्तमेश दुःस्थान में पीड़ित।'))
  if (c.debil('Ve') || (c.g('Ve')?.isCombust && c.weak('Ve'))) add(1, 'warn', bi('Venus is very weak.', 'शुक्र बहुत दुर्बल।'))
  const satKetuOn = ['Sa', 'Ke'].filter((m) => c.conj(m, 'Ve') || c.rashi(m) === c.signOfHouse(7) || c.conj(m, l7))
  if (satKetuOn.length >= 2) add(1, 'warn', bi('Saturn and Ketu both hold Venus, the 7th or its lord.', 'शनि और केतु दोनों शुक्र, सातवें या उसके स्वामी को पकड़े।'))
  if (!reasons.length) reasons.push({ tone: 'pass', text: c.t(bi('No yoga for staying unmarried stands out.', 'अविवाहित रहने का कोई योग प्रमुख नहीं।')) })
  const level: UnmarriedReport['level'] = score >= 3.5 ? 'high' : score >= 1.5 ? 'possible' : 'low'
  return {
    level, score: r1(score), reasons,
    text: c.t(level === 'high'
      ? bi('Several yogas point to a soul that may not take the grihastha exam in this life. Being unmarried here can be the soul\'s own decision.', 'कई योग ऐसी आत्मा की ओर संकेत करते हैं जो इस जीवन में गृहस्थ की परीक्षा न दे। यहां अविवाहित रहना आत्मा का अपना निर्णय हो सकता है।')
      : level === 'possible'
        ? bi('Some yogas lean away from marriage. Read the dasha pattern: do marriage periods come and proposals get rejected?', 'कुछ योग विवाह से दूर झुकते हैं। दशा का ढर्रा पढ़ें: क्या विवाह की अवधियां आती हैं और रिश्ते ठुकराए जाते हैं?')
        : bi('Nothing strong keeps the native from marriage.', 'जातक को विवाह से रोकने वाला कुछ प्रबल नहीं।')),
    question: c.t(bi('Ask: does being alone shrink this person\'s ego or grow it? If it shrinks, an unmarried life is likely; if it grows, the exam is still due.', 'पूछें: अकेले रहने से इस व्यक्ति का अहंकार घटता है या बढ़ता है? घटता है तो अविवाहित जीवन संभव; बढ़ता है तो परीक्षा अभी बाकी है।')),
  }
}

// ── Nakshatra-lord energy ──

function buildNakEnergy(c: MCtx): NakEnergy[] {
  const map = new Map<GrahaId, string[]>()
  const push = (lord: GrahaId, name: string) => map.set(lord, [...(map.get(lord) ?? []), name])
  push(NAK_LORDS[nakOf(c.ascLon) % 9]!, c.t(bi('Lagna', 'लग्न')))
  for (const id of NINE) { const p = c.g(id); if (p) push(NAK_LORDS[p.nakshatraIndex % 9]!, c.gName(id)) }
  return NAK_LORDS.map((lord) => ({ lord, name: c.gName(lord), count: map.get(lord)?.length ?? 0, members: map.get(lord) ?? [] }))
    .sort((a, b) => b.count - a.count)
}

// ── Bhava chalit ──

/** Equal bhavas with the lagna degree at the middle of the 1st; planets near a cusp move house. */
function buildChalit(c: MCtx): ChalitReport {
  const start = c.ascLon - 15
  const chalitHouse = (lon: number) => Math.floor((((lon - start) % 360) + 360) % 360 / 30) + 1
  const shifts: ChalitShift[] = NINE.flatMap((id) => {
    const p = c.g(id)
    if (!p) return []
    const from = c.house(id), to = chalitHouse(p.lonSidereal)
    return from === to ? [] : [{ id, name: c.gName(id), from, to, touchesSeventh: from === 7 || to === 7 }]
  })
  const seventh = shifts.filter((x) => x.touchesSeventh)
  const text = !shifts.length
    ? c.t(bi('No planet changes house in the bhava chalit: the sign houses stand.', 'भाव चलित में कोई ग्रह भाव नहीं बदलता: राशि के भाव ही मान्य।'))
    : [
      c.f(bi('In the bhava chalit {n} planet(s) move: {l}. The class opened the chalit to see the field a planet really works in — a Venus that slides into the 3rd turns the marriage question into one of desire.', 'भाव चलित में {n} ग्रह खिसकते हैं: {l}। कक्षा ने चलित इसलिए खोला कि ग्रह वास्तव में किस क्षेत्र में काम करता है — तीसरे में खिसका शुक्र विवाह के प्रश्न को इच्छा का प्रश्न बना देता है।'), { n: shifts.length, l: shifts.map((x) => `${x.name} ${x.from}→${x.to}`).join(', ') }),
      seventh.length ? c.f(bi('{l} cross the 7th — read the partner with that in mind.', '{l} सातवें को पार करते हैं — साथी को यह ध्यान में रखकर पढ़ें।'), { l: seventh.map((x) => x.name).join(', ') }) : '',
    ].filter(Boolean).join(' ')
  return { shifts, text }
}

// ── Navtara ──

const TARA_NAME: Bi[] = [
  bi('Janma', 'जन्म'), bi('Sampat', 'संपत'), bi('Vipat', 'विपत'), bi('Kshema', 'क्षेम'), bi('Pratyari', 'प्रत्यरि'),
  bi('Sadhaka', 'साधक'), bi('Vadha', 'वध'), bi('Mitra', 'मित्र'), bi('Param Mitra', 'परम मित्र'),
]
const TARA_TONE: Tone[] = ['info', 'pass', 'fail', 'pass', 'fail', 'pass', 'fail', 'pass', 'pass']
const taraOf = (moonNak: number, nak: number) => ((((nak - moonNak) % 27) + 27) % 27) % 9

function buildNavtara(c: MCtx, sigs: Significator[]): NavtaraReport {
  const moonNak = c.g('Mo')?.nakshatraIndex ?? 0
  const sig = new Set(sigs.filter((s) => s.weight >= 2).map((s) => s.id))
  const row = (id: GrahaId, nak: number): NavtaraRow => {
    const k = taraOf(moonNak, nak)
    return { id, name: c.gName(id), tara: k + 1, taraName: c.t(TARA_NAME[k]!), tone: TARA_TONE[k]!, marriage: sig.has(id) }
  }
  const natal = NINE.filter((id) => id !== 'Mo' && c.g(id)).map((id) => row(id, c.g(id)!.nakshatraIndex))
  const now: NavtaraRow[] = []
  const prom = sigs[0]?.id
  for (const id of [...new Set<GrahaId>(['Ju', 'Sa', 'Ra', ...(prom ? [prom] : [])])]) {
    try { now.push(row(id, nakOf(transitLon(dateToJD(c.at), id, c.ayan, c.nodeMode)))) } catch { /* skip */ }
  }
  const good = natal.filter((r) => r.marriage && r.tone === 'pass').map((r) => r.name)
  const bad = natal.filter((r) => r.marriage && r.tone === 'fail').map((r) => r.name)
  const rahuNow = now.find((r) => r.id === 'Ra')
  return {
    natal, now,
    text: [
      c.t(bi('Navtara counts each planet\'s nakshatra from the Moon\'s: Sampat, Kshema, Sadhaka, Mitra and Param Mitra help; Vipat, Pratyari and Vadha obstruct.', 'नवतारा हर ग्रह का नक्षत्र चंद्र के नक्षत्र से गिनता है: संपत, क्षेम, साधक, मित्र और परम मित्र सहायक; विपत, प्रत्यरि और वध बाधक।')),
      good.length ? c.f(bi('Marriage planets in helpful taras: {p}.', 'सहायक तारा में विवाह के ग्रह: {p}।'), { p: good.join(', ') }) : '',
      bad.length ? c.f(bi('In obstructing taras: {p}.', 'बाधक तारा में: {p}।'), { p: bad.join(', ') }) : '',
      rahuNow ? c.f(bi('Rahu transits the {t} tara now — the class watched Rahu reach Param Mitra in the year the soul\'s loneliness ended.', 'राहु इस समय {t} तारा से गोचर कर रहा — कक्षा ने देखा कि जिस वर्ष आत्मा का अकेलापन खत्म हुआ उस वर्ष राहु परम मित्र में पहुंचा।'), { t: rahuNow.taraName }) : '',
    ].filter(Boolean).join(' '),
  }
}

// ── Dasha platform ──

const YOGAKARAKA: Partial<Record<number, GrahaId>> = { 2: 'Sa', 7: 'Sa', 4: 'Ma', 5: 'Ma', 10: 'Ve', 11: 'Ve' }

function buildPlatform(c: MCtx): PlatformReport {
  const yk = YOGAKARAKA[c.asc]
  const l1 = c.lordOf(1)
  let yogakaraka: PlatformReport['yogakaraka'] = null
  if (yk && yk !== l1) {
    const periods: { level: string; lord: string; start: string; end: string }[] = []
    for (const md of c.chart.dashas?.vimshottari ?? []) {
      const ms = toDate(md.start), me = toDate(md.end)
      if (!ms || !me) continue
      const a = ageAt(c, ms), b = ageAt(c, me)
      if (b < 18 || a > 60) continue
      if (md.lord === l1) { periods.push({ level: c.t(LEVEL[0]!), lord: c.gName(l1), start: ymd(ms), end: ymd(me) }); continue }
      if (md.lord !== yk) continue
      for (const ad of md.children ?? []) {
        if (ad.lord !== l1) continue
        const as = toDate(ad.start), ae = toDate(ad.end)
        if (as && ae) periods.push({ level: c.f(bi('{m} › {a}', '{m} › {a}'), { m: c.gName(yk), a: c.gName(l1) }), lord: c.gName(l1), start: ymd(as), end: ymd(ae) })
      }
    }
    yogakaraka = { id: yk, name: c.gName(yk), via: c.gName(l1), periods }
  }
  const saturnNow = c.md?.lord === 'Sa'
  const rules = [
    bi('A dasha lord does not always give its own results: it can build the platform on which another planet delivers.', 'दशा स्वामी हमेशा अपना फल नहीं देता: वह मंच बना सकता है जिस पर कोई दूसरा ग्रह फल देता है।'),
    bi('Saturn does not deliver; it prepares the ground for Mercury and Ketu, whose periods follow it.', 'शनि फल नहीं देता; वह बुध और केतु के लिए जमीन तैयार करता है, जिनकी अवधियां उसके बाद आती हैं।'),
    bi('A yogakaraka gives its results inside the dasha of the planet that made it yogakaraka — for a Taurus lagna, Saturn works through Venus.', 'योगकारक अपना फल उस ग्रह की दशा में देता है जिसके कारण वह योगकारक बना — वृषभ लग्न के लिए शनि शुक्र के माध्यम से।'),
    bi('Issues can start before the dasha: a period still years away may already be working.', 'समस्याएं दशा से पहले शुरू हो सकती हैं: वर्षों दूर की अवधि अभी से काम कर रही हो सकती है।'),
  ].map(c.t)
  const text = [
    yogakaraka ? c.f(bi('{y} is the yogakaraka; its fruit comes through {l} — watch the {l} periods listed here.', '{y} योगकारक है; उसका फल {l} के माध्यम से आता है — यहां दी गई {l} की अवधियां देखें।'), { y: yogakaraka.name, l: yogakaraka.via }) : c.t(bi('This lagna has no separate yogakaraka.', 'इस लग्न का कोई अलग योगकारक नहीं।')),
    saturnNow ? c.t(bi('Saturn\'s mahadasha is running: it is building a platform; the results tend to land in the Mercury and Ketu periods after it.', 'शनि की महादशा चल रही है: वह मंच बना रहा है; फल प्रायः उसके बाद की बुध और केतु अवधियों में आता है।')) : '',
  ].filter(Boolean).join(' ')
  return { yogakaraka, saturnNow, text, rules }
}

// ── Timing ──

function buildSignificators(c: MCtx, prom: PlanetScore[]): Significator[] {
  const w = new Map<GrahaId, { weight: number; why: string[] }>()
  const add = (id: GrahaId, n: number, x: Bi) => {
    const cur = w.get(id) ?? { weight: 0, why: [] }
    cur.weight += n
    cur.why.push(c.t(x))
    w.set(id, cur)
  }
  const l7 = L7(c), s7 = c.signOfHouse(7)
  add(l7, 3, bi('7th lord', 'सप्तमेश'))
  for (const p of c.occ(7)) add(p, 2, bi('in the 7th', 'सातवें में'))
  for (const p of c.aspectersOf(s7)) if (c.rashi(p) !== s7) add(p, 1, bi('aspects the 7th', 'सातवें को देखता'))
  for (const p of NINE) if (p !== l7 && c.conj(p, l7)) add(p, 1, bi('with the 7th lord', 'सप्तमेश के साथ'))
  add('Ve', 2, bi('karaka', 'कारक'))
  add('Ju', c.female ? 2 : 1, c.female ? bi('husband karaka', 'पति कारक') : bi('meaning', 'अर्थ'))
  if (c.female) add('Ma', 1, bi('the husband (class)', 'पति (कक्षा)'))
  add('Ra', 1.5, bi('natural significator', 'नैसर्गिक कारक'))
  add(c.d9LordOf(7), 1.5, bi('D9 7th lord', 'नवांश सप्तमेश'))
  add(c.d9LordOf(1), 1, bi('D9 lagna lord', 'नवांश लग्नेश'))
  add(c.lordOf(1), 1, bi('lagna lord', 'लग्नेश'))
  add(c.lordOf(2), 1, bi('2nd lord (family)', 'द्वितीयेश (परिवार)'))
  add(c.lordOf(11), 1, bi('11th lord (fulfilment)', 'एकादशेश (पूर्ति)'))
  if (prom[0]) add(prom[0].id, 1.5, bi('most prominent', 'सबसे प्रमुख'))
  return [...w.entries()].map(([id, v]) => ({ id, name: c.gName(id), weight: r1(v.weight), why: [...new Set(v.why)] })).sort((a, b) => b.weight - a.weight)
}

interface Sample { t: number; ju: number; sa: number; ra: number }

function scanTransits(c: MCtx, from: Date, to: Date, stepDays: number): Sample[] {
  const out: Sample[] = []
  for (let t = from.getTime(); t <= to.getTime(); t += stepDays * DAY_MS) {
    try {
      const jd = dateToJD(new Date(t))
      out.push({ t, ju: signOfLon(transitLon(jd, 'Ju', c.ayan, c.nodeMode)), sa: signOfLon(transitLon(jd, 'Sa', c.ayan, c.nodeMode)), ra: signOfLon(transitLon(jd, 'Ra', c.ayan, c.nodeMode)) })
    } catch { /* ephemeris gap: skip the sample */ }
  }
  return out
}

const touchSign = (id: string, from: number, to: number) => from === to || aspectsSign(id, from, to)

function venusSetAt(c: MCtx, d: Date): boolean {
  try {
    const jd = dateToJD(d)
    const su = transitLon(jd, 'Su', c.ayan, c.nodeMode), ve = transitLon(jd, 'Ve', c.ayan, c.nodeMode)
    const diff = Math.abs((((ve - su) % 360) + 540) % 360 - 180)
    return diff < 10
  } catch { return false }
}

function buildTiming(c: MCtx, sigs: Significator[]): TimingReport {
  const s7 = c.signOfHouse(7), l7 = L7(c), s7l = c.rashi(l7)
  const sigW = new Map(sigs.map((s) => [s.id, s.weight]))
  const isSig = (id: string) => (sigW.get(id as GrahaId) ?? 0) >= 2
  const sw = (id: string | undefined) => Math.min(4, sigW.get(id as GrahaId) ?? 0)

  const maturity = MATURITY.map((m): MaturityRow => {
    const d = new Date(c.birth.getTime() + m.age * YEAR_MS)
    return { id: m.id, name: c.gName(m.id), age: m.age, date: ymd(d), marriage: isSig(m.id), past: d <= c.at }
  })

  const startAge = 18, endAge = 60
  const from = new Date(c.birth.getTime() + startAge * YEAR_MS)
  const to = new Date(c.birth.getTime() + endAge * YEAR_MS)
  const samples = scanTransits(c, from, to, 30)
  const vim = c.chart.dashas?.vimshottari ?? []
  const l7House = c.house(l7)

  interface Scored { t: number; score: number; reasons: string[]; double: boolean }
  const scored: Scored[] = samples.map((s) => {
    const d = new Date(s.t)
    const md = curNode(vim, d), ad = curNode(md?.children, d)
    const reasons: string[] = []
    let score = 0
    const dm = sw(md?.lord), da = sw(ad?.lord)
    score += dm * 0.5 + da * 0.75
    if (md && dm >= 2) reasons.push(c.f(bi('{p} mahadasha', '{p} महादशा'), { p: c.gName(md.lord) }))
    if (ad && da >= 2) reasons.push(c.f(bi('{p} antardasha', '{p} अंतर्दशा'), { p: c.gName(ad.lord) }))
    const dbl7 = touchSign('Ju', s.ju, s7) && touchSign('Sa', s.sa, s7)
    const dblL = !dbl7 && s7l !== s7 && touchSign('Ju', s.ju, s7l) && touchSign('Sa', s.sa, s7l)
    if (dbl7) { score += 2; reasons.push(c.t(bi('Jupiter and Saturn both on the 7th', 'गुरु और शनि दोनों सातवें पर'))) }
    if (dblL) { score += 1; reasons.push(c.t(bi('Jupiter and Saturn both on the 7th lord', 'गुरु और शनि दोनों सप्तमेश पर'))) }
    const yh = yearHouseAt(c, d)
    if (yh === 7) { score += 1; reasons.push(c.t(bi('the year activates the 7th', 'वर्ष सातवें को सक्रिय करता'))) }
    else if (yh === l7House || c.lordOf(yh) === l7) { score += 0.5; reasons.push(c.f(bi('the year activates the {h}, tied to the 7th lord', 'वर्ष {h} भाव को सक्रिय करता, सप्तमेश से जुड़ा'), { h: c.ord(yh) })) }
    if (s.ra === c.signOfHouse(5) || s.ra === s7) { score += 0.5; reasons.push(c.f(bi('Rahu transits the {h}', 'राहु {h} भाव से गोचर'), { h: c.ord(s.ra === s7 ? 7 : 5) })) }
    return { t: s.t, score, reasons, double: dbl7 || dblL }
  })

  // Year cells for the strip.
  const years: YearCell[] = []
  for (let age = startAge; age < endAge; age++) {
    const lo = c.birth.getTime() + age * YEAR_MS, hi = lo + YEAR_MS
    const inYear = scored.filter((s) => s.t >= lo && s.t < hi)
    const mid = new Date(lo + YEAR_MS / 2)
    const md = curNode(vim, mid)
    years.push({
      age, house: yearHouseAt(c, mid),
      score: r1(Math.max(0, ...inYear.map((s) => s.score))),
      double: inYear.some((s) => s.double),
      md: md ? c.gName(md.lord) : '', mdId: (md?.lord ?? null) as GrahaId | null,
    })
  }

  // Merge strong months into windows.
  const strong = scored.filter((s) => s.score >= 3.5 && s.double)
  const raw: { s: number; e: number; score: number; reasons: Set<string> }[] = []
  for (const s of strong) {
    const last = raw.at(-1)
    if (last && s.t - last.e <= 31 * DAY_MS) { last.e = s.t; last.score = Math.max(last.score, s.score); s.reasons.forEach((r) => last.reasons.add(r)) }
    else raw.push({ s: s.t, e: s.t, score: s.score, reasons: new Set(s.reasons) })
  }
  const at = c.at.getTime()
  const top = [...raw].sort((a, b) => b.score - a.score).slice(0, 10).sort((a, b) => a.s - b.s)
  const windows: Window[] = top.map((w) => ({
    start: ymd(new Date(w.s)), end: ymd(new Date(w.e + 30 * DAY_MS)),
    ageFrom: ageAt(c, new Date(w.s)), ageTo: ageAt(c, new Date(w.e + 30 * DAY_MS)),
    score: r1(w.score), reasons: [...w.reasons],
    past: w.e + 30 * DAY_MS < at, current: w.s <= at && at <= w.e + 30 * DAY_MS,
  }))
  const next = windows.find((w) => !w.past) ?? null

  const bands: MdBand[] = vim.flatMap((n) => {
    const s = toDate(n.start), e = toDate(n.end)
    if (!s || !e || e < from || s > to) return []
    return [{ lordId: n.lord as GrahaId, lord: c.gName(n.lord), start: ymd(s), end: ymd(e), ageFrom: Math.max(startAge, ageAt(c, s)), ageTo: Math.min(endAge, ageAt(c, e)), sig: isSig(n.lord) }]
  })

  // Now
  const nowSample = scanTransits(c, c.at, c.at, 1)[0]
  const doubleSeventh = !!nowSample && touchSign('Ju', nowSample.ju, s7) && touchSign('Sa', nowSample.sa, s7)
  const venusSet = venusSetAt(c, c.at)
  let venusClear: string | null = null
  if (venusSet) {
    for (let k = 1; k <= 120; k++) {
      const d = new Date(c.at.getTime() + k * DAY_MS)
      if (!venusSetAt(c, d)) { venusClear = ymd(d); break }
    }
  }
  const periods = [c.md, c.ad, c.pd].flatMap((n, i) => {
    if (!n) return []
    return [{ level: c.t(LEVEL[i]!), lordId: n.lord as GrahaId, lord: c.gName(n.lord), start: ymd(toDate(n.start)), end: ymd(toDate(n.end)), sig: isSig(n.lord) }]
  })
  const yh = yearHouseAt(c, c.at)
  const nowText = [
    periods.length ? c.f(bi('Running {p}.', 'चल रही {p}।'), { p: periods.map((p) => `${p.lord}${p.sig ? '*' : ''}`).join(' › ') }) : '',
    c.f(bi('This year of life activates the {h} house.', 'जीवन का यह वर्ष {h} भाव को सक्रिय करता है।'), { h: c.ord(yh) }),
    doubleSeventh ? c.t(bi('Jupiter and Saturn both touch the 7th now.', 'इस समय गुरु और शनि दोनों सातवें को छूते हैं।')) : '',
    venusSet ? c.f(bi('Venus is set now — no wedding muhurta until about {d}.', 'इस समय शुक्र अस्त — लगभग {d} तक विवाह मुहूर्त नहीं।'), { d: venusClear ?? '—' }) : '',
  ].filter(Boolean).join(' ')

  return {
    significators: sigs, maturity, years, bands, windows, next,
    now: { age: ageAt(c, c.at), periods, doubleSeventh, yearHouse: yh, venusSet, venusClear, text: nowText },
    text: next
      ? c.f(bi('The next strong window opens around {d} (age {a}): {r}. A window is where promise, dasha and double transit meet — the month and day come later from finer degrees and the Moon.', 'अगली मजबूत अवधि लगभग {d} (आयु {a}) से: {r}। अवधि वहां है जहां वचन, दशा और दोहरा गोचर मिलते हैं — महीना और दिन बाद में बारीक अंशों और चंद्र से।'), { d: next.start, a: Math.floor(next.ageFrom), r: next.reasons.slice(0, 4).join(', ') })
      : c.t(bi('No window where a supporting dasha and a double transit meet between 18 and 60 ahead of this date. Read the promise and the soul\'s readiness first.', 'इस तारीख के आगे 18 से 60 के बीच ऐसी कोई अवधि नहीं जहां सहायक दशा और दोहरा गोचर मिलें। पहले वचन और आत्मा की तैयारी पढ़ें।')),
  }
}

// ── A known marriage date ──

function buildMarried(c: MCtx, date: Date, sigs: Significator[]): MarriedReport {
  const sigW = new Map(sigs.map((s) => [s.id, s.weight]))
  const isSig = (id: string) => (sigW.get(id as GrahaId) ?? 0) >= 2
  const vim = c.chart.dashas?.vimshottari ?? []
  const chain: DashaNode[] = []
  let nodes: DashaNode[] | undefined = vim
  for (let i = 0; i < 3; i++) { const n = curNode(nodes, date); if (!n) break; chain.push(n); nodes = n.children }
  const periods = chain.map((n, i) => ({ level: c.t(LEVEL[i]!), lord: c.gName(n.lord), sig: isSig(n.lord) }))
  const sample = scanTransits(c, date, date, 1)[0]
  const s7 = c.signOfHouse(7)
  const double = !!sample && touchSign('Ju', sample.ju, s7) && touchSign('Sa', sample.sa, s7)
  const yh = yearHouseAt(c, date)
  const findings: Finding[] = []
  const hits = periods.filter((p) => p.sig).length
  findings.push({ tone: hits >= 2 ? 'pass' : hits === 1 ? 'warn' : 'fail', text: c.f(bi('{n} of the running periods belong to marriage significators.', 'चल रही अवधियों में से {n} विवाह कारकों की।'), { n: hits }) })
  findings.push({ tone: double ? 'pass' : 'info', text: c.t(double ? bi('Jupiter and Saturn both touched the 7th on that date.', 'उस तारीख को गुरु और शनि दोनों सातवें को छूते थे।') : bi('No double transit on the 7th on that date — look at the 7th lord and the Moon chart.', 'उस तारीख को सातवें पर दोहरा गोचर नहीं — सप्तमेश और चंद्र कुंडली देखें।')) })
  findings.push({ tone: [1, 7].includes(yh) ? 'pass' : 'info', text: c.f(bi('That year of life activated the {h} house.', 'जीवन के उस वर्ष ने {h} भाव को सक्रिय किया।'), { h: c.ord(yh) }) })
  const marsSoon = chain.slice(0, 2).some((n) => n.lord === 'Ma') || (chain[0]?.children ?? []).some((n) => { const st = toDate(n.start); return n.lord === 'Ma' && !!st && st.getTime() >= date.getTime() && st.getTime() - date.getTime() < YEAR_MS })
  if (marsSoon) findings.push({ tone: 'info', text: c.t(bi('A Mars period runs at or right after the wedding: Mars tries to lead and dominate the new marriage — the power equation is set early.', 'शादी के समय या ठीक बाद मंगल की अवधि: मंगल नए विवाह में नेतृत्व और प्रभुत्व की कोशिश करता है — शक्ति का समीकरण जल्दी तय होता है।')) })
  if (venusSetAt(c, date)) findings.push({ tone: 'warn', text: c.t(bi('Venus was set on that date — a wedding outside the classical muhurta rule.', 'उस तारीख को शुक्र अस्त था — शास्त्रीय मुहूर्त नियम से बाहर विवाह।')) })
  const sevenD = new Date(date.getTime() + 7 * YEAR_MS)
  const moonLinked = linkedTo7(c, 'Mo')
  const venusPeriods: MarriedReport['venusPeriods'] = []
  const until = date.getTime() + 30 * YEAR_MS
  for (const md of vim) {
    const ms = toDate(md.start), me = toDate(md.end)
    if (!ms || !me || me.getTime() <= date.getTime() || ms.getTime() > until) continue
    if (md.lord === 'Ve') { venusPeriods.push({ lord: c.t(LEVEL[0]!) + ' · ' + c.gName('Ve'), start: ymd(ms), end: ymd(me), current: ms <= c.at && c.at < me }); continue }
    for (const ad of md.children ?? []) {
      const as = toDate(ad.start), ae = toDate(ad.end)
      if (ad.lord !== 'Ve' || !as || !ae || ae.getTime() <= date.getTime() || as.getTime() > until) continue
      venusPeriods.push({ lord: c.f(bi('{m} › Venus', '{m} › शुक्र'), { m: c.gName(md.lord) }), start: ymd(as), end: ymd(ae), current: as <= c.at && c.at < ae })
    }
  }
  return {
    date: ymd(date), age: ageAt(c, date), yearHouse: yh, periods, double, findings,
    seven: c.f(bi('About {d} the two karmas will have intertwined (seven years); effects show clearly after it.', 'लगभग {d} तक दोनों कर्म गुंथ चुके होंगे (सात साल); उसके बाद असर साफ दिखते हैं।'), { d: ymd(sevenD) }),
    ten: moonLinked ? c.f(bi('The Moon is tied to the marriage: about {d} (ten years) it settles.', 'चंद्र विवाह से जुड़ा: लगभग {d} (दस साल) तक स्थिर होता है।'), { d: ymd(new Date(date.getTime() + 10 * YEAR_MS)) }) : null,
    venusPeriods,
  }
}

// ── Partner chart ──

/** Directional boy/girl for Ashtakoot from chart genders (defaults: this chart = boy). */
function boyGirlCharts(self: ChartOutput, partner: ChartOutput): { boy: ChartOutput; girl: ChartOutput } {
  const sg = self.meta.gender
  const pg = partner.meta.gender
  if (sg === 'female' && pg === 'male') return { boy: partner, girl: self }
  if (pg === 'female' && sg !== 'female') return { boy: self, girl: partner }
  if (sg === 'male' && pg !== 'male') return { boy: self, girl: partner }
  return { boy: self, girl: partner }
}

function moonNak1(chart: ChartOutput): { nak: number; sign: number; lon: number; pada?: number } | null {
  const mo = chart.grahas.find((g) => g.id === 'Mo')
  if (!mo) return null
  const nak = (mo.nakshatraIndex >= 0 ? mo.nakshatraIndex : Math.floor((((mo.totalDegree % 360) + 360) % 360) / (360 / 27))) + 1
  const sign = mo.rashi || Math.floor((((mo.totalDegree % 360) + 360) % 360) / 30) + 1
  return { nak, sign, lon: mo.totalDegree, pada: mo.pada }
}

function buildPartnerAshtakoot(c: MCtx, selfChart: ChartOutput, partnerChart: ChartOutput): PartnerAshtakoot | null {
  const { boy, girl } = boyGirlCharts(selfChart, partnerChart)
  const bMo = moonNak1(boy)
  const gMo = moonNak1(girl)
  if (!bMo || !gMo) return null
  const raw = calculateAshtakoot(bMo.nak, bMo.sign, gMo.nak, gMo.sign, {
    boyMoonDegree: bMo.lon,
    girlMoonDegree: gMo.lon,
    boyPada: bMo.pada,
    girlPada: gMo.pada,
    ganaSchool: 'parampara',
  }, c.lang)
  const rows: PartnerKootaRow[] = KOOTA_ORDER.map((id) => {
    const k = raw[id as KootaKey]
    return {
      id,
      name: c.t(KOOTA[id].name),
      points: k.points,
      max: k.max,
      p1: k.p1,
      p2: k.p2,
      insight: k.insight,
      dosha: k.dosha,
      notes: k.notes ?? [],
    }
  })
  return {
    total: raw.total,
    band: raw.eligibility.band,
    bandLabel: raw.eligibility.label,
    bandDetail: raw.eligibility.detail,
    traditionallyAccepted: raw.eligibility.traditionallyAccepted,
    boyName: boy.meta.name || c.t(bi('Boy', 'वर')),
    girlName: girl.meta.name || c.t(bi('Girl', 'वधू')),
    rows,
    layers: raw.layers,
    disclaimer: raw.disclaimer,
    stageNote: c.t(bi(
      'Ashtakoot is stage 1 only (Moon and nakshatra). Below read D1/D9 and Venus–Mars; a score alone never decides.',
      'अष्टकूट केवल पहली सीढ़ी है (चंद्र और नक्षत्र)। नीचे लग्न–नवांश और शुक्र–मंगल पढ़ें; केवल अंक कभी निर्णय नहीं करते।',
    )),
  }
}

function deepTone(t: string): Tone {
  if (t === 'supportive' || t === 'pass') return 'pass'
  if (t === 'caution' || t === 'warn' || t === 'fail') return 'warn'
  return 'info'
}

function buildPartnerDeep(c: MCtx, selfChart: ChartOutput, partnerChart: ChartOutput): PartnerDeep {
  const deep = analyzeMilanDeep(selfChart, partnerChart, c.lang)
  const { boy, girl } = boyGirlCharts(selfChart, partnerChart)
  const extras = buildPartnerAnalytics(selfChart, partnerChart, {
    t: c.t, f: c.f, gName: c.gName, nakName: c.nakName, signName: c.signName, ord: c.ord, lang: c.lang,
  }, boy, girl)
  const findings: Finding[] = [
    ...deep.stage2.findings.map((f) => ({ tone: deepTone(f.tone), text: `${f.title}: ${f.detail}` })),
    ...deep.stage3.findings.map((f) => ({ tone: deepTone(f.tone), text: `${f.title}: ${f.detail}` })),
  ]
  return {
    summary: deep.overall.summary,
    stageLabel: deep.overall.stageLabel,
    chemistryScore: deep.stage3.chemistryScore,
    chemistryLabel: deep.stage3.chemistryLabel,
    priorities: deep.overall.priorities.slice(0, 7),
    findings,
    tara: extras.tara,
    nakshatra: extras.nakshatra,
    crossFindings: extras.crossFindings,
    manglik: extras.manglik,
    intimacy12: extras.intimacy12,
    longevity: deep.longevityYogas
      ? { summary: deep.longevityYogas.summary, tone: deepTone(deep.longevityYogas.tone) }
      : null,
    dashaPair: deep.dashaPair ? { summary: deep.dashaPair.summary } : null,
    varnamala: deep.varnamala
      ? { summary: deep.varnamala.summary, tone: deepTone(deep.varnamala.tone) }
      : null,
    houses: deep.stage2.houseAfflictions.map((h) => ({
      house: h.house,
      name: h.name,
      matched: h.matched,
      note: h.note,
    })),
  }
}

function buildPartner(c: MCtx, p: MCtx): PartnerReport {
  const links: Finding[] = []
  let bond = 0
  const add = (n: number, tone: Tone, x: Bi, v: Record<string, string | number> = {}) => { bond += n; links.push({ tone, text: c.f(x, v) }) }
  const hFrom = (sign: number, asc: number) => houseOf(sign, asc)
  const pl = hFrom(p.asc, c.asc), nl = hFrom(c.asc, p.asc)
  if (pl === 10) add(2, 'pass', bi('The partner\'s lagna is your 10th — they sit in your field of karma.', 'साथी का लग्न आपका दसवां — वे आपके कर्म क्षेत्र में बैठे।'))
  else if (pl === 7) add(2, 'pass', bi('The partner\'s lagna is your 7th.', 'साथी का लग्न आपका सातवां।'))
  else if ([1, 4].includes(pl)) add(1, 'pass', bi('The partner\'s lagna is your {h}.', 'साथी का लग्न आपका {h}।'), { h: c.ord(pl) })
  else if ([5, 9].includes(pl)) add(1, 'info', bi('The partner\'s lagna is in trine to yours ({h}).', 'साथी का लग्न आपसे त्रिकोण में ({h})।'), { h: c.ord(pl) })
  if (nl === 10) add(1.5, 'pass', bi('Your lagna is the partner\'s 10th.', 'आपका लग्न साथी का दसवां।'))
  if (c.rashi(c.lordOf(1)) === p.asc) add(2, 'pass', bi('Your lagna lord sits in the partner\'s lagna sign — your soul goes to them.', 'आपका लग्नेश साथी की लग्न राशि में — आपकी आत्मा उनकी ओर जाती है।'))
  if (p.rashi(p.lordOf(1)) === c.asc) add(2, 'pass', bi('The partner\'s lagna lord sits in your lagna sign.', 'साथी का लग्नेश आपकी लग्न राशि में।'))
  if (c.d9Asc === p.asc) add(1.5, 'pass', bi('Your D9 lagna is the partner\'s lagna.', 'आपका नवांश लग्न साथी का लग्न।'))
  if (p.d9Asc === c.asc) add(1.5, 'pass', bi('The partner\'s D9 lagna is your lagna.', 'साथी का नवांश लग्न आपका लग्न।'))
  const mm = hFrom(p.rashi('Mo'), c.rashi('Mo'))
  if (mm === 1) add(1, 'info', bi('Both Moons are in one sign.', 'दोनों चंद्र एक राशि में।'))
  else if (mm === 7) add(1, 'info', bi('The Moons face each other (1-7).', 'चंद्र आमने-सामने (1-7)।'))
  else if ([6, 8].includes(mm)) add(-0.5, 'warn', bi('The Moons are 6-8 from each other: emotional rhythms clash.', 'चंद्र एक-दूसरे से 6-8: भावनाओं की लय टकराती है।'))
  if (c.signOfHouse(7) === p.asc || c.signOfHouse(7) === p.rashi('Mo')) add(1, 'pass', bi('Your 7th sign is the partner\'s lagna or Moon.', 'आपकी सातवीं राशि साथी का लग्न या चंद्र।'))
  if (p.signOfHouse(7) === c.asc || p.signOfHouse(7) === c.rashi('Mo')) add(1, 'pass', bi('The partner\'s 7th sign is your lagna or Moon.', 'साथी की सातवीं राशि आपका लग्न या चंद्र।'))
  for (const [who, other, label] of [[c, p, bi('Your', 'आपका')], [p, c, bi('The partner\'s', 'साथी का')]] as const) {
    const ks = who.rashi('Ke')
    const target = ks === other.asc ? 1 : ks === other.signOfHouse(7) ? 7 : ks === other.signOfHouse(10) ? 10 : 0
    if (target) add(0.5, 'warn', bi('{w} Ketu falls on the other\'s {h}: Ketu is the one that cuts a debt when it is done.', '{w} केतु दूसरे के {h} भाव पर: ऋण पूरा होने पर उसे केतु ही काटता है।'), { w: c.t(label), h: c.ord(target) })
    const rs = who.rashi('Ra')
    if (rs === other.asc || rs === other.rashi('Ve')) add(0.5, 'info', bi('{w} Rahu falls on the other\'s lagna or Venus: a strong, hungry pull.', '{w} राहु दूसरे के लग्न या शुक्र पर: तेज, भूखा खिंचाव।'), { w: c.t(label) })
  }
  const selfRin = rinItems(c).length
  const partnerRinItems = rinItems(p)
  const ashtakoot = buildPartnerAshtakoot(c, c.chart, p.chart)
  const deep = buildPartnerDeep(c, c.chart, p.chart)
  return {
    name: p.chart.meta.name || '—',
    lagna: `${p.signName(p.asc)} · ${p.nakName(nakOf(p.ascLon))}`,
    moon: `${p.signName(p.rashi('Mo'))} · ${p.nakName(p.g('Mo')?.nakshatraIndex ?? 0)}`,
    links, bond: r1(bond), selfRin, partnerRin: partnerRinItems.length, partnerRinItems,
    text: c.t(bond >= 5
      ? bi('A strong karma bond: the souls are tied through lagna, lords and D9. Read both charts — the trouble in one often sits in the other.', 'मजबूत कर्म बंधन: लग्न, स्वामियों और नवांश से आत्माएं बंधी। दोनों कुंडलियां पढ़ें — एक की परेशानी अक्सर दूसरी में बैठी होती है।')
      : bond >= 2
        ? bi('A clear karma bond. Compare who carries a debt: the side with the debt feels "I cannot leave".', 'स्पष्ट कर्म बंधन। देखें ऋण कौन उठाता है: ऋण वाला पक्ष "मैं छोड़ नहीं पा रहा" महसूस करता है।')
        : bi('Only a light link between the charts; the bond may live in the dasha and transit rather than in the birth charts.', 'कुंडलियों के बीच हल्का संबंध; बंधन जन्म कुंडलियों के बजाय दशा और गोचर में हो सकता है।')),
    ashtakoot,
    deep,
  }
}

// ── Mars in marriage ──

const EXALT: Partial<Record<string, number>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 }
const debilSign = (id: string) => (EXALT[id] ? wrap(EXALT[id]! + 6) : 0)
const ownSign = (id: string, s: number) => SIGN_LORD[s as Rashi] === id
const RANK: Record<Level, number> = { weak: 0, balanced: 1, strong: 2 }
const MALEFIC_NODES = ['Sa', 'Ra', 'Ke'] as const

/** Dignity-only level of a planet in D9. */
function d9Level(c: MCtx, id: string): Level {
  const s = c.d9Rashi(id)
  if (!s || id === 'Ra' || id === 'Ke') return 'balanced'
  if (s === EXALT[id] || ownSign(id, s)) return 'strong'
  if (s === debilSign(id)) return 'weak'
  return 'balanced'
}
/** D9: the planet is debilitated, with a malefic, or in a dusthana. */
function d9Afflicted(c: MCtx, id: string): boolean {
  const s = c.d9Rashi(id)
  if (!s) return false
  return s === debilSign(id) || (['Sa', 'Ma', 'Ra', 'Ke'] as const).some((m) => m !== id && c.d9Rashi(m) === s) || [6, 8, 12].includes(c.d9House(id))
}

function marsHeat(c: MCtx, d9: boolean): number {
  const s = d9 ? c.d9Rashi('Ma') : c.rashi('Ma')
  if (!s) return 0
  let n = 0
  if (FIRE.has(s)) n += 2
  if (s === 10 || ownSign('Ma', s)) n += 2
  if (s === 4) n += 1
  for (const m of MALEFIC_NODES) {
    if (d9 ? c.d9Rashi(m) === s : c.rashi(m) === s) n += 1
    else if (!d9 && m === 'Sa' && c.aspects('Sa', s)) n += 1
  }
  const h = d9 ? c.d9House('Ma') : c.house('Ma')
  if ([1, 4, 7, 8, 12].includes(h)) n += 1
  if (d9 ? c.d9Rashi('Ju') === s : (c.conj('Ju', 'Ma') || c.aspects('Ju', s))) n -= 2
  return Math.max(0, Math.min(8, n))
}

function buildMars(c: MCtx): MarsReport {
  const s7 = c.signOfHouse(7), l7 = L7(c), l1 = c.lordOf(1)
  const d1Level = levelOf(c, 'Ma')
  const d9L = d9Level(c, 'Ma')
  const d1Heat = marsHeat(c, false), d9Heat = marsHeat(c, true)
  const el = ELEMENT_OF(c.rashi('Ma'))
  const findings: Finding[] = []

  const ties: string[] = []
  if (c.house('Ma') === 7) ties.push(c.t(bi('Mars sits in the 7th', 'मंगल सातवें में')))
  else if (c.aspects('Ma', s7)) ties.push(c.t(bi('Mars aspects the 7th', 'मंगल की सातवें पर दृष्टि')))
  if (l7 === 'Ma') ties.push(c.t(bi('Mars is the 7th lord', 'मंगल सप्तमेश है')))
  else if (c.linked('Ma', l7)) ties.push(c.f(bi('Mars is linked to the 7th lord ({p})', 'मंगल सप्तमेश ({p}) से जुड़ा'), { p: c.gName(l7) }))
  if (c.house('Ma') === 8) ties.push(c.t(bi('Mars sits in the 8th, the mangalya', 'मंगल आठवें, मांगल्य में')))
  if (ties.length) findings.push({ tone: 'warn', text: c.f(bi('Mars is tied to the marriage ({t}): karma — of this life or an earlier one — is tied to it, an incomplete struggle. Expect high attraction and fights to match.', 'मंगल विवाह से जुड़ा ({t}): कर्म — इस जन्म का या पिछले का — उससे बंधा, एक अधूरा संघर्ष। ऊंचा आकर्षण और उतने ही झगड़े।'), { t: ties.join('; ') }) })

  const fireEgo = FIRE.has(c.rashi('Ma')) && (c.house('Ma') === 7 || c.aspects('Ma', s7)) && l1 !== 'Ma' && RANK[d1Level] > RANK[levelOf(c, l1)]
  if (fireEgo) findings.push({ tone: 'fail', text: c.t(bi('A fire-sign Mars on the 7th, stronger than the lagna lord: an ego that needs no Sun — no compromise, bars set so high that no one is accepted.', 'सातवें पर अग्नि राशि का मंगल, लग्नेश से बली: ऐसा अहं जिसे सूर्य की जरूरत नहीं — न समझौता, पैमाने इतने ऊंचे कि कोई स्वीकार ही न हो।')) })
  if (c.house('Ma') === 8 && FIRE.has(c.rashi('Ma'))) findings.push({ tone: 'warn', text: c.t(bi('A fire-sign Mars in the 8th: psychological walls — trust comes hard, least of all to the partner.', 'आठवें में अग्नि राशि का मंगल: मानसिक दीवारें — भरोसा कठिन, साथी पर सबसे कम।')) })

  const transform = d1Heat <= 2 && d9Heat >= 4
  if (transform) findings.push({ tone: 'info', text: c.t(bi('A calm Mars in D1 and a fiery Mars in D9: struggle at the start, then transformation — behaviour can change overnight after the wedding.', 'D1 में शांत और नवांश में तेज मंगल: शुरुआत में संघर्ष, फिर रूपांतरण — शादी के बाद व्यवहार रातों-रात बदल सकता है।')) })
  else if (d1Heat >= 4 && d9Heat <= 1) findings.push({ tone: 'pass', text: c.t(bi('A hot Mars in D1 that cools in D9: the fire settles inside the marriage with time.', 'D1 में तेज मंगल जो नवांश में ठंडा: समय के साथ आग विवाह के भीतर शांत होती है।')) })

  const decisive = c.house('Ma') === 7 && (c.conj('Ma', 'Sa') || c.conj('Ma', 'Ra')) && levelOf(c, l7) === 'weak'
  if (decisive) findings.push({ tone: 'fail', text: c.t(bi('Mars in the 7th with Saturn or Rahu and a very weak 7th lord: here Mars is decisive — the war of "I" and "you" runs.', 'सातवें में शनि या राहु के साथ मंगल और बहुत दुर्बल सप्तमेश: यहां मंगल निर्णायक है — "मैं" और "तुम" की लड़ाई चलती है।')) })
  if (!ties.length && !fireEgo && !decisive) findings.push({ tone: 'pass', text: c.t(bi('Mars is not tied to the 7th, its lord or the 8th: it channels the energy of the marriage without owning it. Mars alone never stops or breaks a marriage.', 'मंगल सातवें, उसके स्वामी या आठवें से नहीं जुड़ा: वह विवाह की ऊर्जा को दिशा देता है, उसका स्वामी नहीं। अकेला मंगल न विवाह रोकता है न तोड़ता है।')) })
  const marsRun = [c.md, c.ad].findIndex((n) => n?.lord === 'Ma')
  if (marsRun >= 0) findings.push({ tone: 'info', text: c.f(bi('Mars\'s {l} is running: it tries to lead and dominate the marriage — well if Mars is good, badly if not.', 'मंगल की {l} चल रही है: वह विवाह में नेतृत्व और प्रभुत्व की कोशिश करता है — मंगल अच्छा हो तो अच्छे से, वरना बुरी तरह।'), { l: c.t(LEVEL[marsRun]!) }) })

  const combos: MarsReport['combos'] = []
  for (const id of ['Sa', 'Ra', 'Mo', 'Ve', 'Ke', 'Me', 'Su', 'Ju'] as const) {
    const how = c.conj('Ma', id) ? bi('conjunct', 'युति')
      : c.aspects('Ma', c.rashi(id)) && c.aspects(id, c.rashi('Ma')) ? bi('mutual aspect', 'परस्पर दृष्टि')
        : c.aspects('Ma', c.rashi(id)) ? bi('Mars aspects it', 'मंगल की दृष्टि')
          : c.aspects(id, c.rashi('Ma')) ? bi('it aspects Mars', 'मंगल पर दृष्टि') : null
    if (how && MARS_WITH[id]) combos.push({ id, name: c.gName(id), how: c.t(how), text: c.t(MARS_WITH[id]!) })
  }

  let saturn: MarsReport['saturn'] = null
  if (c.linked('Ma', 'Sa')) {
    const rm = RANK[d1Level], rs = RANK[levelOf(c, 'Sa')]
    const steer = rs > rm ? 'Sa' : rm > rs ? 'Ma' : 'even'
    const jupiter = c.linked('Ju', 'Ma') && c.linked('Ju', 'Sa')
    const text = [
      c.t(steer === 'Sa' ? bi('Saturn steers Mars: patience — understand, then move slowly. The fire becomes a marathon, not a sprint.', 'शनि मंगल को चलाता है: धैर्य — समझो, फिर धीरे बढ़ो। आग मैराथन बनती है, दौड़ नहीं।')
        : steer === 'Ma' ? bi('Mars steers Saturn: it drags Saturn running, and Saturn cannot run — issues keep coming for years; anger about the partner can stay pressed.', 'मंगल शनि को चलाता है: उसे दौड़ाता है, और शनि दौड़ नहीं पाता — वर्षों तक समस्याएं; साथी को लेकर गुस्सा दबा रह सकता है।')
          : bi('Mars and Saturn are evenly matched: speed and direction pull both ways — the balance decides between construction and a long struggle.', 'मंगल और शनि बराबर: गति और दिशा दोनों ओर खींचते हैं — संतुलन तय करता है कि निर्माण होगा या लंबा संघर्ष।')),
      jupiter ? c.t(bi('Jupiter touches both: an ethical base between them — tests from the early months, but the marriage holds.', 'गुरु दोनों को छूता है: बीच में नैतिक आधार — शुरुआती महीनों से परीक्षाएं, पर विवाह टिकता है।')) : '',
    ].filter(Boolean).join(' ')
    saturn = { steer, jupiter, text }
  }

  const mv = `${d1Level === 'weak' ? 'weak' : 'strong'}-${levelOf(c, 'Ve') === 'weak' ? 'weak' : 'strong'}`
  const venus = { key: mv, mars: d1Level, venus: levelOf(c, 'Ve'), name: c.t(MARS_VENUS[mv]!.name), text: c.t(MARS_VENUS[mv]!.text) }

  let sunVenus: string | null = null
  const sunFire = c.conj('Ma', 'Su') || c.aspects('Ma', c.rashi('Su')) || c.rashi('Su') === 1 || c.rashi('Su') === 8
  if (sunFire) {
    const ve = ELEMENT_OF(c.rashi('Ve'))
    sunVenus = c.t(ve === 'water' ? bi('Mars works on the Sun, and Venus sits in a water sign: the aggression is managed — anger like water on a hot pan, two seconds of sizzle and gone.', 'मंगल सूर्य पर काम करता है, और शुक्र जल राशि में: आक्रामकता संभल जाती है — गुस्सा गरम तवे पर पानी जैसा, दो सेकंड छन-छन और गायब।')
      : ve === 'fire' ? bi('Mars works on the Sun and Venus sits in a fire sign too: nothing cools the aggression — it has to be channelled consciously.', 'मंगल सूर्य पर काम करता है और शुक्र भी अग्नि राशि में: आक्रामकता को कुछ ठंडा नहीं करता — उसे सचेत होकर मोड़ना होगा।')
        : bi('Mars works on the Sun: two fire planets. Venus is neither water nor fire here, so read its strength before calling the native aggressive.', 'मंगल सूर्य पर काम करता है: दो अग्नि ग्रह। यहां शुक्र न जल में है न अग्नि में, इसलिए जातक को आक्रामक कहने से पहले उसका बल पढ़ें।'))
  }

  const lens = c.t(c.female
    ? (d1Level === 'weak' ? bi('In a woman\'s chart Mars is the capacity to take the partner\'s energy and divert it. A weak Mars tends to endure rather than divert — the marriage is carried, not lived; her realisation point is the turn.', 'स्त्री की कुंडली में मंगल साथी की ऊर्जा लेने और मोड़ने की क्षमता है। दुर्बल मंगल मोड़ने के बजाय सहता है — विवाह निभता है, जिया नहीं जाता; उसकी अनुभूति का बिंदु ही मोड़ है।')
      : bi('In a woman\'s chart Mars is the capacity to take the partner\'s energy and divert it — make it better, worse or balanced — and her inner strength in the relationship.', 'स्त्री की कुंडली में मंगल साथी की ऊर्जा लेने और मोड़ने की क्षमता है — उसे अच्छा, बुरा या संतुलित बनाना — और रिश्ते में उसकी भीतरी शक्ति।'))
    : (d1Level === 'weak' ? bi('In a man\'s chart Mars is his behaviour towards his wife and whether he can lead. A weak Mars leads poorly; the lead tends to pass to the partner.', 'पुरुष की कुंडली में मंगल पत्नी के प्रति उसका व्यवहार और नेतृत्व की क्षमता है। दुर्बल मंगल ठीक से नेतृत्व नहीं करता; नेतृत्व साथी के पास चला जाता है।')
      : bi('In a man\'s chart Mars is his behaviour towards his wife, his physical pattern, and whether he can lead.', 'पुरुष की कुंडली में मंगल पत्नी के प्रति उसका व्यवहार, शारीरिक ढंग, और नेतृत्व की क्षमता है।')))

  const text = c.f(bi('Mars is {l} in D1 ({w}) and {l9} in D9. In a {e} sign: {et}', 'मंगल D1 में {l} ({w}) और नवांश में {l9}। {e} तत्व की राशि में: {et}'), {
    l: c.t(LEVEL_NAME[d1Level]), w: place(c, 'Ma'), l9: c.t(LEVEL_NAME[d9L]), e: c.t(MARS_ELEMENT[el].name).toLowerCase(), et: c.t(MARS_ELEMENT[el].text),
  })
  return {
    d1: { level: d1Level, place: place(c, 'Ma'), heat: d1Heat },
    d9: { level: d9L, sign: c.signName(c.d9Rashi('Ma')), house: c.d9House('Ma'), heat: d9Heat },
    element: { id: el, name: c.t(MARS_ELEMENT[el].name), text: c.t(MARS_ELEMENT[el].text) },
    transform, ties, fireEgo, combos, saturn, venus, sunVenus, lens, findings, text,
  }
}

// ── The eight houses: balance and focus ──

function houseBalance(c: MCtx, h: number): { score: number; reasons: string[] } {
  const reasons: string[] = []
  let score = 0
  const L = c.lordOf(h)
  for (const p of c.occ(h)) {
    if (BENEFIC.has(p) && !(p === 'Mo' && c.moonWeak)) { score += 1; reasons.push(c.f(bi('{p} lives here', 'यहां {p}'), { p: c.gName(p) })) }
    else if (['Sa', 'Ma', 'Ra', 'Ke', 'Su'].includes(p) && !ownSign(p, c.signOfHouse(h)) && c.signOfHouse(h) !== EXALT[p]) { score -= 1; reasons.push(c.f(bi('{p} presses it', '{p} का दबाव'), { p: c.gName(p) })) }
  }
  const lh = c.house(L)
  if ([6, 8, 12].includes(lh) && lh !== h && !c.exaltedOrOwn(L)) { score -= 1; reasons.push(c.f(bi('its lord sits in the {h}', 'स्वामी {h} में'), { h: c.ord(lh) })) }
  else if ([1, 4, 5, 7, 9, 10].includes(lh) || c.exaltedOrOwn(L)) { score += 1; reasons.push(c.t(bi('its lord is well placed', 'स्वामी अच्छी स्थिति में'))) }
  const sv = c.sav(h)
  if (sv !== null && sv >= 28) { score += 1; reasons.push(c.f(bi('{n} bindus', '{n} बिंदु'), { n: sv })) }
  else if (sv !== null && sv < 25) { score -= 1; reasons.push(c.f(bi('only {n} bindus', 'केवल {n} बिंदु'), { n: sv })) }
  if (c.papakartari(c.signOfHouse(h))) { score -= 1; reasons.push(c.t(bi('hemmed by malefics', 'पाप कर्तरी'))) }
  return { score, reasons }
}

function buildHouseFocus(c: MCtx, rows: HouseRow[]): HouseFocus {
  const avg = (hs: number[]) => r1(hs.reduce((a, h) => a + (rows.find((r) => r.house === h)?.balance ?? 0), 0) / hs.length)
  const growth = avg([1, 5, 9]), bond = avg([4, 7, 8, 12])
  const lead: HouseFocus['lead'] = growth - bond >= 0.5 ? 'growth' : bond - growth >= 0.5 ? 'bond' : 'even'
  const off = rows.filter((r) => r.house !== 7 && r.tone === 'fail').map((r) => r.house)
  const text = [
    c.t(lead === 'growth' ? bi('The 1-5-9 triangle carries more weight: the couple puts its own growth first — "we" must grow.', '1-5-9 त्रिकोण भारी: जोड़ा अपने विकास को पहले रखता है — "हमें" बढ़ना है।')
      : lead === 'bond' ? bi('The 4-7-8-12 group carries more weight: the relationship comes first — the whole clan is carried along, and that brings more worry.', '4-7-8-12 समूह भारी: रिश्ता पहले — पूरा कुटुंब साथ चलता है, और उससे चिंता अधिक।')
        : bi('Growth (1-5-9) and the relationship (4-7-8-12) are evenly weighted.', 'विकास (1-5-9) और रिश्ता (4-7-8-12) बराबर।')),
    off.length ? c.f(bi('Out of balance: the {h} — trouble can start there even when the 7th is fine. A partner whose chart fills these gaps balances the match.', 'असंतुलित: {h} — सातवां ठीक होने पर भी परेशानी वहीं से शुरू हो सकती है। जिस साथी की कुंडली ये कमियां भरे, वह मिलान को संतुलित करता है।'), { h: off.map(c.ord).join(', ') })
      : c.t(bi('None of the marriage houses is badly out of balance.', 'विवाह का कोई भाव बुरी तरह असंतुलित नहीं।')),
  ].join(' ')
  return { growth, bond, lead, off, text }
}

// ── The activation cycle and the dasha lord ──

function layersOf(c: MCtx, id: GrahaId): Layer[] {
  const out: Layer[] = []
  const lordsOf = (hs: number[]) => hs.some((h) => c.lordOf(h) === id)
  if (id === c.lordOf(1) || id === 'Mo' || id === c.d9LordOf(1) || c.house(id) === 1) out.push('inner')
  if (lordsOf([5, 7, 2, 11]) || [5, 7, 2, 11].includes(c.house(id)) || id === (c.female ? 'Ju' : 'Ve')) out.push('manifest')
  if (id === 'Sa' || id === c.lordOf(8) || c.house(id) === 8) out.push('binding')
  return out
}

function dashaLordReport(c: MCtx, lord: GrahaId, at: Date, married: boolean): DashaLordReport {
  const findings: Finding[] = []
  const owns = (h: number) => c.lordOf(h) === lord
  const tied = (h: number) => c.house(lord) === h || owns(h) || c.aspects(lord, c.signOfHouse(h))
  const from7 = houseOf(c.rashi(lord), c.signOfHouse(7))
  if ([2, 11].includes(from7) || owns(8) || owns(5)) findings.push({ tone: 'pass', text: c.f(bi('{p} sits in or rules the 2nd or 11th from the 7th: whatever the planet, it keeps the relationship stable.', '{p} सातवें से दूसरे या ग्यारहवें में है या उनका स्वामी: ग्रह कोई भी हो, रिश्ते को स्थिर रखता है।'), { p: c.gName(lord) }) })
  const dus = [6, 8, 12].filter((h) => c.house(lord) === h || owns(h))
  if (dus.length) findings.push({ tone: 'warn', text: c.f(bi('{p} is tied to the {h}: struggles first, stability after — this is where Saturn\'s patience is needed.', '{p} {h} से जुड़ा: पहले संघर्ष, फिर स्थिरता — यहीं शनि के धैर्य की जरूरत।'), { p: c.gName(lord), h: dus.map(c.ord).join(', ') }) })
  if (c.d9Rashi(lord) && c.d9Rashi(lord) === EXALT[lord]) findings.push({ tone: 'pass', text: c.f(bi('{p} is exalted in D9: the quality of the marriage rises.', '{p} नवांश में उच्च: विवाह की गुणवत्ता बढ़ती है।'), { p: c.gName(lord) }) })
  if (tied(5) && tied(7)) findings.push({ tone: 'info', text: c.f(bi('{p} joins the 5th and the 7th: the chance of a love marriage rises.', '{p} पांचवें और सातवें को जोड़ता है: प्रेम विवाह की संभावना बढ़ती है।'), { p: c.gName(lord) }) })
  if (lord === 'Sa' || lord === 'Ra') findings.push({ tone: 'info', text: c.t(bi('A Saturn or Rahu period: the binding layer — stable marriages usually show one of them at the wedding.', 'शनि या राहु की अवधि: बंधन की परत — स्थिर विवाहों में शादी के समय प्रायः इनमें से एक मिलता है।')) })
  if (married) findings.push({ tone: 'info', text: c.t(bi('Marriage and divorce run on the same houses (1, 7, 8, 12): a separation, if any, can come in the very dasha of the wedding — match the periods down to the finest level.', 'विवाह और तलाक एक ही भावों (1, 7, 8, 12) पर चलते हैं: अलगाव, यदि हो, उसी दशा में आ सकता है जिसमें विवाह हुआ — अवधियों को सबसे बारीक स्तर तक मिलाएं।')) })
  if (!findings.length) findings.push({ tone: 'info', text: c.f(bi('{p} has no special tie to the 7th group: read it through the antardasha and transit.', '{p} का सातवें समूह से कोई विशेष संबंध नहीं: अंतर्दशा और गोचर से पढ़ें।'), { p: c.gName(lord) }) })
  return { lordId: lord, lord: c.gName(lord), at: ymd(at), married, findings }
}

function buildLayers(c: MCtx, marriedOn: Date | null): LayersReport {
  const names = { inner: c.t(LAYERS.inner.name), manifest: c.t(LAYERS.manifest.name), binding: c.t(LAYERS.binding.name) }
  const now: LayerRow[] = []
  ;[c.md, c.ad, c.pd].forEach((n, i) => {
    if (!n) return
    const lord = n.lord as GrahaId
    now.push({ level: c.t(LEVEL[i]!), lordId: lord, lord: c.gName(lord), start: ymd(toDate(n.start)!), end: ymd(toDate(n.end)!), layers: layersOf(c, lord) })
  })
  const lit = (['inner', 'manifest', 'binding'] as Layer[]).filter((l) => now.slice(0, 2).some((r) => r.layers.includes(l)))
  const next: LayersReport['next'] = []
  const until = c.at.getTime() + 15 * YEAR_MS
  for (const md of c.chart.dashas?.vimshottari ?? []) {
    for (const ad of md.children ?? []) {
      const as = toDate(ad.start), ae = toDate(ad.end)
      if (!as || !ae || ae <= c.at || as.getTime() > until || next.length >= 6) continue
      const age = ageAt(c, as)
      if (age > 60) continue
      const ls = [...new Set([...layersOf(c, md.lord as GrahaId), ...layersOf(c, ad.lord as GrahaId)])]
      if (ls.includes('manifest') && ls.length >= 2) next.push({ md: c.gName(md.lord), ad: c.gName(ad.lord), start: ymd(as), end: ymd(ae), age, layers: ls })
    }
  }
  let mdAt = (c.md?.lord ?? null) as GrahaId | null
  const at = marriedOn ?? c.at
  if (marriedOn) mdAt = (curNode(c.chart.dashas?.vimshottari, marriedOn)?.lord ?? null) as GrahaId | null
  const dashaLord = mdAt ? dashaLordReport(c, mdAt, at, !!marriedOn) : null
  const text = lit.length === 3
    ? c.t(bi('The running mahadasha and antardasha light all three layers — readiness, manifestation and binding. If the rest agrees, this is a marriage period.', 'चल रही महादशा और अंतर्दशा तीनों परतें जगाती हैं — तैयारी, प्रकट होना और बंधन। बाकी भी मेल खाए तो यह विवाह की अवधि है।'))
    : c.f(bi('Lit now: {l}. A wedding needs all three; when only some are lit, relationships can surface without turning into marriage.', 'अभी सक्रिय: {l}। शादी के लिए तीनों चाहिए; कुछ ही सक्रिय हों तो रिश्ते सामने आ सकते हैं पर विवाह में नहीं बदलते।'), { l: lit.map((l) => names[l]).join(', ') || '—' })
  return { now, lit, next, names, dashaLord, text }
}

// ── Parashara on the 7th ──

function buildBphs(c: MCtx): BphsReport {
  const l7 = L7(c), s7 = c.signOfHouse(7)
  const lord: Finding[] = []
  const lh = c.house(l7)
  const exOwn = c.exaltedOrOwn(l7)
  if (exOwn) lord.push({ tone: 'pass', text: c.f(bi('The 7th lord {p} is in its own or exaltation sign: full happiness through the partner.', 'सप्तमेश {p} स्वराशि या उच्च में: साथी से पूर्ण सुख।'), { p: c.gName(l7) }) })
  if ([6, 8, 12].includes(lh) && !exOwn) lord.push({ tone: 'warn', text: c.f(bi('The 7th lord sits in the {h} outside its own or exaltation sign — the verse says "the wife stays ill". Decode it: strain, care needed, less ease — not illness.', 'सप्तमेश स्वराशि या उच्च के बिना {h} में — श्लोक कहता है "पत्नी सदा रोगिणी"। इसे खोलें: तनाव, देखभाल की जरूरत, सहजता कम — बीमारी नहीं।'), { h: c.ord(lh) }) })
  if ([10, 11, 2, 7].includes(c.rashi(l7)) && c.aspectersOf(c.rashi(l7)).some((p) => BENEFIC.has(p) && p !== l7)) lord.push({ tone: 'info', text: c.f(bi('The 7th lord in {s} with a benefic aspect: the verse gives many ties{x}. Confirm with the 11th and D9 before saying it.', 'सप्तमेश {s} में शुभ दृष्टि के साथ: श्लोक अनेक संबंध देता है{x}। कहने से पहले ग्यारहवें और नवांश से पुष्टि करें।'), { s: c.signName(c.rashi(l7)), x: c.rashi(l7) === EXALT[l7] ? c.t(bi(' — more so as it is exalted', ' — उच्च होने से और अधिक')) : '' }) })
  if (!c.exaltedOrOwn(l7) && c.strong(l7) && c.aspectersOf(c.rashi(l7)).some((p) => BENEFIC.has(p) && p !== l7)) lord.push({ tone: 'pass', text: c.t(bi('A strong 7th lord with a benefic aspect: fortunate, prosperous, honoured.', 'शुभ दृष्टि के साथ बली सप्तमेश: भाग्यशाली, समृद्ध, सम्मानित।')) })
  const venusMal = (['Sa', 'Ma', 'Ra', 'Ke'] as const).filter((m) => c.conj(m, 'Ve') || c.aspects(m, c.rashi('Ve')))
  if (venusMal.length) lord.push({ tone: 'warn', text: c.f(bi('Venus is touched by {p}: the verse speaks of the partner\'s death. Never say it — read it as a heavy strain on the relationship and the partner.', 'शुक्र को {p} छूते हैं: श्लोक साथी की मृत्यु कहता है। इसे कभी न कहें — रिश्ते और साथी पर भारी दबाव के रूप में पढ़ें।'), { p: venusMal.map(c.gName).join(', ') }) })
  const seventh = c.occ(7).map((id) => ({ id, name: c.gName(id), tendency: c.t(SEVENTH_TENDENCY[id as keyof typeof SEVENTH_TENDENCY].tendency), text: c.t(SEVENTH_TENDENCY[id as keyof typeof SEVENTH_TENDENCY].bphs) }))
  const d9Seventh = c.d9Occ(7).map((id) => ({ id, name: c.gName(id), tendency: c.t(SEVENTH_TENDENCY[id as keyof typeof SEVENTH_TENDENCY].tendency) }))
  const findings: Finding[] = []
  const malOn7 = (['Sa', 'Ma', 'Ra', 'Ke'] as const).some((m) => c.rashi(m) === s7)
  const kamaOr12 = c.occ(12).some((p) => !BENEFIC.has(p)) || [3, 11].some((h) => c.occ(h).length >= 2)
  if (malOn7 && kamaOr12 && c.moonWeak) findings.push({ tone: 'info', text: c.t(bi('A malefic in the 7th, the 12th or a kama house active, and a weak Moon: an unconventional match — across community or tradition.', 'सातवें में पापी, बारहवां या काम भाव सक्रिय, और कमजोर चंद्र: परंपरा से हटकर संबंध — समाज या रीति के पार।')) })
  if (!seventh.length) findings.push({ tone: 'info', text: c.f(bi('The 7th is empty: the partner\'s tendency is read from its lord {p} and the aspects on the 7th.', 'सातवां खाली: साथी की प्रवृत्ति उसके स्वामी {p} और सातवें पर दृष्टियों से पढ़ें।'), { p: c.gName(l7) }) })
  const text = c.t(bi('Read each verse in three layers — the partner\'s psychology, the sexual dynamics and the karmic bond — and repeat it with D9. Shift the ages in the verses to today\'s maturity.', 'हर श्लोक तीन परतों में पढ़ें — साथी का मनोविज्ञान, यौन गतिशीलता और कार्मिक बंधन — और नवांश के साथ दोहराएं। श्लोकों की आयु को आज की परिपक्वता पर लाएं।'))
  return { lord, seventh, d9Seventh, findings, text }
}

// ── Karmic or soul tie ──

const RAHU_NAKS = new Set([5, 14, 23])
const SOFT_NAKS = new Set([16, 21, 26])

function buildKarmic(c: MCtx): KarmicReport {
  const karmic: Finding[] = []
  const soul: Finding[] = []
  const ve = c.g('Ve')
  const veNak = ve?.nakshatraIndex ?? -1
  const d9VeBad = d9Afflicted(c, 'Ve')
  if (RAHU_NAKS.has(veNak)) karmic.push({ tone: d9VeBad ? 'fail' : 'warn', text: c.f(bi('Venus in {n}, a Rahu nakshatra{x}: a relationship that comes to cut a karma — attraction, then confusion, then tears.', 'शुक्र {n} में, राहु का नक्षत्र{x}: कर्म काटने आया रिश्ता — आकर्षण, फिर उलझन, फिर आंसू।'), { n: c.nakName(veNak), x: d9VeBad ? c.t(bi(', and Venus is afflicted in D9', ', और नवांश में शुक्र पीड़ित')) : '' }) })
  if (c.d9House('Ve') === 8) karmic.push({ tone: 'warn', text: c.t(bi('Venus in the 8th of D9: however strong in D1, it brings karmic suffering into the marriage.', 'नवांश के आठवें में शुक्र: D1 में कितना भी बली हो, विवाह में कार्मिक पीड़ा लाता है।')) })
  if (c.lordOf(7) === c.lordOf(10)) karmic.push({ tone: 'info', text: c.f(bi('{p} rules both the 7th and the 10th: a karma bandhan — a marriage of duty.', '{p} सातवें और दसवें दोनों का स्वामी: कर्म बंधन — कर्तव्य का विवाह।'), { p: c.gName(c.lordOf(7)) }) })
  if (c.d9House(c.d9LordOf(1)) === 8) karmic.push({ tone: 'info', text: c.t(bi('The D9 lagna lord sits in the 8th of D9: a karmic link inside the marriage.', 'नवांश लग्नेश नवांश के आठवें में: विवाह के भीतर कार्मिक संबंध।')) })
  if (c.d9House(c.d9LordOf(7)) === 12) karmic.push({ tone: 'info', text: c.t(bi('The D9 7th lord sits in the 12th of D9: a karmic link through the partner.', 'नवांश सप्तमेश नवांश के बारहवें में: साथी के माध्यम से कार्मिक संबंध।')) })
  const veKe1 = c.conj('Ve', 'Ke'), veKe9 = c.d9Rashi('Ve') !== 0 && c.d9Rashi('Ve') === c.d9Rashi('Ke')
  if (veKe1 && veKe9) karmic.push({ tone: 'warn', text: c.t(bi('Venus with Ketu in D1 and again in D9: the pattern repeats — matches break from the other side, and the marriage, when it comes, transforms the life.', 'D1 में और फिर नवांश में शुक्र के साथ केतु: ढर्रा दोहराता है — रिश्ते दूसरी ओर से टूटते हैं, और विवाह जब आता है तो जीवन बदल देता है।')) })
  if (c.conj('Ve', 'Ra') && veKe9) karmic.push({ tone: 'warn', text: c.t(bi('Venus with Rahu in D1 but with Ketu in D9: a quick yes out of attraction, then distance — the trouble is acceptance, not the body.', 'D1 में शुक्र राहु के साथ पर नवांश में केतु के साथ: आकर्षण में जल्दी हां, फिर दूरी — परेशानी स्वीकार की है, शरीर की नहीं।')) })

  if (veNak === 16) soul.push({ tone: 'info', text: c.t(bi('Venus in Anuradha: a duty-based marriage — less romance, more commitment to obligations.', 'अनुराधा में शुक्र: कर्तव्य पर टिका विवाह — रोमांस कम, दायित्वों से प्रतिबद्धता अधिक।')) })
  else if (SOFT_NAKS.has(veNak)) soul.push({ tone: 'pass', text: c.f(bi('Venus in {n}, a soft nakshatra: it leans to a soul tie.', 'शुक्र {n} में, सौम्य नक्षत्र: आत्मिक बंधन की ओर झुकाव।'), { n: c.nakName(veNak) }) })
  if (d9Level(c, 'Ve') === 'strong' && !d9VeBad) soul.push({ tone: 'pass', text: c.t(bi('Venus is dignified and unafflicted in D9: the bond can mature into a soul tie.', 'नवांश में शुक्र गरिमामय और अपीड़ित: बंधन आत्मिक संबंध में परिपक्व हो सकता है।')) })
  const l7 = c.lordOf(7)
  if (c.house(l7) === 8 && (d9Level(c, l7) === 'strong' || [1, 4, 7, 10].includes(c.d9House(l7)))) soul.push({ tone: 'pass', text: c.t(bi('The 7th lord in the 8th improves in D9: the life of the marriage extends.', 'आठवें का सप्तमेश नवांश में सुधरता है: विवाह की आयु बढ़ती है।')) })
  const mv = houseOf(c.rashi('Ve'), c.rashi('Mo'))
  if ([1, 5, 9].includes(mv)) soul.push({ tone: 'pass', text: c.t(bi('The Moon and Venus are together or in trine: the emotional code of the marriage flows.', 'चंद्र और शुक्र साथ या त्रिकोण में: विवाह का भावनात्मक कोड सहज बहता है।')) })
  else if ([4, 7, 10].includes(mv)) karmic.push({ tone: 'info', text: c.t(bi('The Moon and Venus square or oppose each other: the emotional code of the marriage has friction to work through.', 'चंद्र और शुक्र केंद्र या विरोध में: विवाह के भावनात्मक कोड में घर्षण है जिसे सुलझाना होगा।')) })

  const exchanges: string[] = []
  const lordOfNak = (id: string) => { const g = c.g(id); return g ? NAK_LORDS[g.nakshatraIndex % 9] : null }
  for (let i = 0; i < NINE.length; i++) for (let j = i + 1; j < NINE.length; j++) {
    const a = NINE[i]!, b = NINE[j]!
    if (lordOfNak(a) === b && lordOfNak(b) === a) exchanges.push(`${c.gName(a)} ⇄ ${c.gName(b)}`)
  }
  if (exchanges.length) karmic.push({ tone: 'info', text: c.f(bi('Nakshatra exchange: {x} — look here first for a bond from a past life.', 'नक्षत्र परिवर्तन: {x} — पिछले जन्म के बंधन के लिए सबसे पहले यहीं देखें।'), { x: exchanges.join(', ') }) })

  const kc = karmic.filter((f) => f.tone !== 'info').length + karmic.length * 0.5
  const kind: KarmicReport['kind'] = kc >= 2 && kc > soul.length ? 'karmic' : soul.length && !karmic.length ? 'soul' : soul.length || karmic.length ? 'mixed' : 'open'
  const text = c.t(kind === 'karmic' ? bi('The karmic signs lead: the first strong relationship tends to be the one that cuts a karma. The lesson is taken, not the person; the soul tie can come after it.', 'कार्मिक संकेत आगे: पहला गहरा रिश्ता प्रायः वही होता है जो कर्म काटता है। सीख रहती है, व्यक्ति नहीं; आत्मिक बंधन उसके बाद आ सकता है।')
    : kind === 'soul' ? bi('The signs lean to a soul tie: wavelength and emotions can match — still confirm against both charts.', 'संकेत आत्मिक बंधन की ओर: तरंग और भावनाएं मिल सकती हैं — फिर भी दोनों कुंडलियों से पुष्टि करें।')
      : kind === 'mixed' ? bi('Karmic and soul signs both show: a relationship can begin karmic and mature, or feel like a soulmate and still be karmic.', 'कार्मिक और आत्मिक दोनों संकेत: रिश्ता कार्मिक शुरू होकर परिपक्व हो सकता है, या आत्मिक लगकर भी कार्मिक हो सकता है।')
        : bi('No strong karmic or soul marker in Venus, the nakshatras or D9.', 'शुक्र, नक्षत्रों या नवांश में कोई प्रबल कार्मिक या आत्मिक संकेत नहीं।'))
  return { kind, karmic, soul, exchanges, text }
}

// ── Hold, separate or end: the three energies ──


function energyRow(c: MCtx, id: EnergyId): EnergyRow {
  const a = c.planetAffl(id)
  const reasons = [...a.reasons]
  if (id === 'Mo' && c.moonWeak) reasons.unshift(c.t(bi('weak by paksha', 'पक्ष से दुर्बल')))
  const d9Bad = d9Afflicted(c, id)
  if (d9Bad) reasons.push(c.t(bi('afflicted in D9', 'नवांश में पीड़ित')))
  const level = levelOf(c, id)
  const d9 = d9Level(c, id)
  // Broken, not merely touched: heavy affliction, or affliction that D1 weakness and D9 both confirm.
  const imbalanced = a.score >= 3 || (a.score >= 2 && c.weak(id) && d9Bad) || (c.debil(id) && (a.score >= 2.5 || d9Bad))
  return { id, planet: c.gName(id), name: c.t(ENERGY[id].name), level, d9, imbalanced, reasons, holds: c.t(ENERGY[id].holds), breaks: c.t(ENERGY[id].breaks) }
}

function stageTone(findings: Finding[]): Tone {
  const bad = findings.filter((f) => f.tone === 'fail').length, good = findings.filter((f) => f.tone === 'pass').length
  return bad >= 2 ? 'fail' : bad === 0 && good >= 1 ? 'pass' : 'warn'
}

function buildBond(c: MCtx, marriedOn: Date | null): BondReport {
  const energies = ENERGY_ORDER.map((id) => energyRow(c, id))
  const imbalanced = energies.filter((e) => e.imbalanced).length
  const verdict: BondReport['verdict'] = (['holds', 'strain', 'separation', 'divorce'] as const)[imbalanced]!

  // Stage 1: the matrix of Venus, the Moon, Saturn, Jupiter (D1), whatever houses they hold.
  const s1: Finding[] = (['Ve', 'Mo', 'Sa', 'Ju'] as const).map((id) => {
    const l = levelOf(c, id)
    const row = energies.find((e) => e.id === id)
    const broken = row ? row.imbalanced : c.debil(id) || c.planetAffl(id).score >= 3
    return { tone: broken ? 'fail' : l === 'strong' ? 'pass' : 'warn', text: c.f(bi('{p}: {l} in D1 ({w}).', '{p}: D1 में {l} ({w})।'), { p: c.gName(id), l: c.t(LEVEL_NAME[l]), w: place(c, id) }) }
  })
  // Stage 2: the 7th house, its lord and Venus (D1).
  const l7 = L7(c)
  const s2: Finding[] = []
  const l7Level = levelOf(c, l7)
  s2.push({ tone: c.debil(l7) || c.planetAffl(l7).score >= 3 ? 'fail' : l7Level === 'strong' ? 'pass' : 'warn', text: c.f(bi('The 7th lord {p} is {l}, in the {h}.', 'सप्तमेश {p} {l}, {h} भाव में।'), { p: c.gName(l7), l: c.t(LEVEL_NAME[l7Level]), h: c.ord(c.house(l7)) }) })
  const h7 = c.houseAffl(7)
  s2.push({ tone: h7.score >= 2 ? 'fail' : h7.score >= 1 ? 'warn' : 'pass', text: h7.reasons.length ? c.f(bi('The 7th house: {r}.', 'सातवां भाव: {r}।'), { r: h7.reasons.slice(0, 3).join(', ') }) : c.t(bi('The 7th house carries no malefic pressure.', 'सातवें भाव पर कोई पापी दबाव नहीं।')) })
  if (l7 !== 'Ve') {
    const tie = c.linked('Ve', l7) || touches(c, 'Ve', c.signOfHouse(7))
    s2.push({ tone: tie ? 'pass' : 'info', text: c.t(tie ? bi('Venus is tied to the 7th or its lord: the rasa reaches the marriage.', 'शुक्र सातवें या उसके स्वामी से जुड़ा: रस विवाह तक पहुंचता है।') : bi('Venus stands apart from the 7th and its lord: the affection has to find its own way into the marriage.', 'शुक्र सातवें और उसके स्वामी से अलग: स्नेह को विवाह तक अपना रास्ता खुद बनाना है।')) })
  } else s2.push({ tone: 'info', text: c.t(bi('Venus itself rules the 7th: the marriage and its rasa rise and fall together.', 'शुक्र स्वयं सातवें का स्वामी: विवाह और उसका रस साथ चढ़ते-उतरते हैं।')) })
  if ([6, 8, 12].includes(c.house(l7))) s2.push({ tone: 'warn', text: c.f(bi('The 7th lord sits in the {h}: struggles first, stability after.', 'सप्तमेश {h} भाव में: पहले संघर्ष, फिर स्थिरता।'), { h: c.ord(c.house(l7)) }) })
  // Stage 3: the same in D9.
  const s3: Finding[] = []
  const d9Tone = (id: string): Tone => (d9Level(c, id) === 'weak' ? 'fail' : d9Afflicted(c, id) ? 'warn' : 'pass')
  const d9Say = (id: string) => c.t(LEVEL_NAME[d9Level(c, id)]) + (d9Afflicted(c, id) && d9Level(c, id) !== 'weak' ? c.t(bi(', afflicted', ', पीड़ित')) : '')
  const d7l = c.d9LordOf(7)
  s3.push({ tone: d9Tone(d7l), text: c.f(bi('D9 7th lord {p}: {l}, in the D9 {h}.', 'नवांश सप्तमेश {p}: {l}, नवांश के {h} भाव में।'), { p: c.gName(d7l), l: d9Say(d7l), h: c.ord(c.d9House(d7l)) }) })
  if (d7l !== 'Ve') s3.push({ tone: d9Tone('Ve'), text: c.f(bi('Venus in D9: {l}, in the {h}.', 'नवांश में शुक्र: {l}, {h} भाव में।'), { l: d9Say('Ve'), h: c.ord(c.d9House('Ve')) }) })
  const mal7 = c.d9Occ(7).filter((m) => ['Sa', 'Ma', 'Ra', 'Ke'].includes(m))
  if (mal7.length) s3.push({ tone: 'warn', text: c.f(bi('Malefics in the D9 7th: {p}.', 'नवांश के सातवें में पापी: {p}।'), { p: mal7.map(c.gName).join(', ') }) })
  const d1Bad = stageTone(s1) === 'fail' || stageTone(s2) === 'fail'
  const d9Good = stageTone(s3) === 'pass'
  if (d1Bad && d9Good) s3.push({ tone: 'pass', text: c.t(bi('D9 is better than D1: the marriage improves with time.', 'नवांश D1 से बेहतर: विवाह समय के साथ सुधरता है।')) })
  else if (!d1Bad && stageTone(s3) === 'fail') s3.push({ tone: 'warn', text: c.t(bi('D1 looks sound but D9 does not: the inner quality of the marriage needs care.', 'D1 ठीक दिखता है पर नवांश नहीं: विवाह की भीतरी गुणवत्ता को सावधानी चाहिए।')) })
  const stages: StageRow[] = [
    { stage: 1, chart: 'D1', tone: stageTone(s1), findings: s1 },
    { stage: 2, chart: 'D1', tone: stageTone(s2), findings: s2 },
    { stage: 3, chart: 'D9', tone: stageTone(s3), findings: s3 },
  ]

  // Support systems.
  const supports: SupportRow[] = (['Sa', 'Ju', 'Ma', 'Ra'] as const).map((id) => {
    let ok: boolean
    let why: string
    if (id === 'Ra') {
      const h = c.house('Ra')
      ok = [3, 6, 10, 11].includes(h) && !c.conj('Ra', 'Mo') && !c.conj('Ra', 'Ve')
      why = c.f(bi('in the {h}', '{h} भाव में'), { h: c.ord(h) })
    } else {
      const l = levelOf(c, id)
      ok = l !== 'weak' && !(id === 'Ma' && c.debil('Ma'))
      why = `${c.t(LEVEL_NAME[l])}, ${place(c, id)}`
    }
    return { id, planet: c.gName(id), ok, why, text: c.t(SUPPORT[id]) }
  })
  const threads = energies.filter((e) => !e.imbalanced).map((e) => c.t(THREADS[e.id]))
  const mo = energies[0]!, ve = energies[1]!
  const ju = levelOf(c, 'Ju')
  const spiritual = mo.imbalanced && ve.imbalanced && ju !== 'weak' && (ju === 'strong' || c.linked('Ju', 'Ve') || c.linked('Sa', 'Mo'))

  // Trigger planets on the 7th: the face, not the root.
  const triggers = (['Su', 'Me', 'Ma', 'Ra', 'Ke'] as const).filter((id) => linkedTo7(c, id)).map(c.gName)

  // The "other influence".
  const other: Finding[] = []
  const veNak = c.g('Ve')?.nakshatraIndex ?? -1
  if (c.conj('Ve', 'Ra') || RAHU_NAKS.has(veNak)) other.push({ tone: 'warn', text: c.f(bi('Venus {w}: an "other influence" can come to the partner — Rahu brings it by itself. Not a verdict on anyone; watch the Rahu periods.', 'शुक्र {w}: साथी के पास "दूसरा प्रभाव" आ सकता है — राहु उसे स्वयं लाता है। किसी पर फैसला नहीं; राहु की अवधियां देखें।'), { w: c.conj('Ve', 'Ra') ? c.t(bi('with Rahu', 'राहु के साथ')) : c.f(bi('in {n}, a Rahu nakshatra', '{n} में, राहु का नक्षत्र'), { n: c.nakName(veNak) }) }) })
  if (c.conj('Ve', 'Ma') || c.conj('Ve', 'Ra')) other.push({ tone: 'info', text: c.t(bi('Venus with Mars or Rahu repeats its action: it keeps trying to come back into a relationship, and a betrayal can come at some level — not always inside the marriage.', 'मंगल या राहु के साथ शुक्र अपनी क्रिया दोहराता है: बार-बार रिश्ते में लौटने की कोशिश, और किसी स्तर पर विश्वासघात आ सकता है — हमेशा विवाह के भीतर नहीं।')) })
  if (c.lordOf(3) === 'Mo' && c.house('Mo') === 10 && (['Ma', 'Me', 'Sa'] as const).some((m) => c.conj('Mo', m))) other.push({ tone: 'warn', text: c.t(bi('The Moon, ruling the 3rd, sits in the 10th with Mars, Mercury or Saturn: the workplace can be the setting of the other influence.', 'तीसरे का स्वामी चंद्र दसवें में मंगल, बुध या शनि के साथ: कार्यस्थल दूसरे प्रभाव का मंच बन सकता है।')) })

  // Transit now: Saturn tests, Jupiter brings wisdom.
  const transit: Finding[] = []
  const smp = scanTransits(c, c.at, c.at, 1)[0]
  let transitPress = false
  if (smp) {
    const mo1 = houseOf(smp.sa, c.rashi('Mo'))
    if ([12, 1, 2].includes(mo1)) { transitPress = true; transit.push({ tone: 'warn', text: c.t(bi('Saturn is passing over the natal Moon (sade sati): it audits the emotional energy now.', 'शनि जन्म चंद्र पर से गुजर रहा है (साढ़ेसाती): अभी भावनात्मक ऊर्जा का हिसाब ले रहा है।')) }) }
    if (touchSign('Sa', smp.sa, c.rashi('Ve'))) { transitPress = true; transit.push({ tone: 'warn', text: c.t(bi('Saturn\'s transit touches natal Venus: affection is being tested.', 'शनि का गोचर जन्म शुक्र को छूता है: स्नेह की परीक्षा।')) }) }
    if (touchSign('Sa', smp.sa, c.signOfHouse(7))) transit.push({ tone: 'info', text: c.t(bi('Saturn\'s transit touches the 7th: responsibility and a reality check in the relationship.', 'शनि का गोचर सातवें को छूता है: रिश्ते में जिम्मेदारी और सच्चाई की जांच।')) })
    const juHelp = (['Mo', 'Ve'] as const).filter((id) => touchSign('Ju', smp.ju, c.rashi(id)))
    if (juHelp.length || touchSign('Ju', smp.ju, c.signOfHouse(7))) transit.push({ tone: 'pass', text: c.f(bi('Jupiter\'s transit reaches {w}: wisdom is available — a time to talk and repair.', 'गुरु का गोचर {w} तक पहुंचता है: विवेक उपलब्ध — बात करने और सुधारने का समय।'), { w: [...juHelp.map(c.gName), ...(touchSign('Ju', smp.ju, c.signOfHouse(7)) ? [c.t(bi('the 7th', 'सातवें'))] : [])].join(', ') }) })
    if (!transit.length) transit.push({ tone: 'info', text: c.t(bi('Neither Saturn nor Jupiter touches the Moon, Venus or the 7th right now.', 'अभी शनि या गुरु चंद्र, शुक्र या सातवें को नहीं छूते।')) })
  }

  // Saturn's cycle through the marriage.
  let phases: PhaseRow[] | null = null
  let yearsMarried: number | null = null
  let phaseNow = false
  if (marriedOn) {
    yearsMarried = r1((c.at.getTime() - marriedOn.getTime()) / YEAR_MS)
    phases = SATURN_PHASES.map((p) => {
      const st = new Date(marriedOn.getTime() + p.from * YEAR_MS), en = new Date(marriedOn.getTime() + p.to * YEAR_MS)
      const current = st <= c.at && c.at < en
      if (current) phaseNow = true
      return { from: p.from, to: p.to, name: c.t(p.name), text: c.t(p.text), start: ymd(st), end: ymd(en), past: en <= c.at, current }
    })
  }

  // Pressure: a dasha trigger, a transit trigger and the life phase together.
  const imb = new Set(energies.filter((e) => e.imbalanced).map((e) => e.id as string))
  const dashaPress = [c.md, c.ad].some((n) => !!n && (imb.has(n.lord) || (['Ma', 'Ra'].includes(n.lord) && linkedTo7(c, n.lord))))
  const pressure = ((dashaPress ? 1 : 0) + (transitPress ? 1 : 0) + (phaseNow ? 1 : 0)) as BondReport['pressure']
  const okSupports = supports.filter((x) => x.ok).length

  const parts: string[] = []
  parts.push(c.t(verdict === 'holds' ? bi('Emotion, affection and stability all hold: struggles here become growth.', 'भावना, स्नेह और स्थिरता तीनों टिके हैं: यहां संघर्ष विकास बनते हैं।')
    : verdict === 'strain' ? bi('One of the three energies is imbalanced: strain, but the other two keep the marriage on its thread.', 'तीन में से एक ऊर्जा असंतुलित: दबाव, पर बाकी दो विवाह को डोर पर रखती हैं।')
      : verdict === 'separation' ? bi('Two of the three energies are imbalanced — the class pattern for separation. Everything now rests on the support systems and on free will.', 'तीन में से दो ऊर्जाएं असंतुलित — कक्षा में अलगाव का ढर्रा। अब सब कुछ सहारों और स्वतंत्र इच्छा पर टिका है।')
        : bi('All three energies are imbalanced — the class pattern for divorce. Read the supports and the timing before saying a word.', 'तीनों ऊर्जाएं असंतुलित — कक्षा में तलाक का ढर्रा। एक शब्द कहने से पहले सहारे और समय पढ़ें।')))
  if (spiritual) parts.push(c.t(bi('Jupiter can carry it as a spiritual marriage even with a weak Moon and Venus.', 'कमजोर चंद्र-शुक्र के बावजूद गुरु इसे आध्यात्मिक विवाह की तरह चला सकता है।')))
  if (imbalanced >= 2) parts.push(c.f(bi('{n} of 4 support systems stand.', '4 में से {n} सहारे खड़े हैं।'), { n: okSupports }))
  if (pressure === 3 && okSupports <= 1) parts.push(c.t(bi('Life phase, dasha and transit press together now with little support — the window to protect.', 'जीवन का चरण, दशा और गोचर अभी एक साथ दबा रहे हैं और सहारा कम — यही समय बचाने का है।')))
  if (triggers.length) parts.push(c.f(bi('{p} on the 7th trigger, not cause.', 'सातवें पर {p} ट्रिगर हैं, कारण नहीं।'), { p: triggers.join(', ') }))
  return { energies, imbalanced, verdict, stages, supports, threads, spiritual, triggers, other, transit, pressure, phases, yearsMarried, text: parts.join(' ') }
}

// ── Build ──

export function buildMarriageLab(chart: ChartOutput, opts: MarriageLabOptions = {}): MarriageLab {
  const lang = opts.lang ?? 'en'
  const now = opts.now ?? new Date()
  const at = opts.asOf ?? now
  const c = buildMCtx(chart, lang, at, now)

  const promise = buildPromise(c)
  const seventh = buildSeventh(c)
  const sav = buildSav(c)
  const prominence = buildProminence(c)
  const soul = buildSoul(c)
  const rin = buildRin(c)
  const vj = buildVJ(c)
  const moon = buildMoon(c, seventh)
  const types = buildTypes(c, moon)
  const saturnMoon = buildSaturnMoon(c)
  const checks = buildChecks(c)
  const jupiterKetu = buildJupiterKetu(c, vj.venus === 'weak', seventh, moon)
  const unmarried = buildUnmarried(c, seventh, jupiterKetu, moon, checks)
  const sigs = buildSignificators(c, prominence)
  const chalit = buildChalit(c)
  const navtara = buildNavtara(c, sigs)
  const platform = buildPlatform(c)
  const houses = buildHouses(c)
  const houseFocus = buildHouseFocus(c, houses)
  const mars = buildMars(c)
  const layers = buildLayers(c, opts.marriedOn ?? null)
  const bphs = buildBphs(c)
  const karmic = buildKarmic(c)
  const bond = buildBond(c, opts.marriedOn ?? null)
  const timing = buildTiming(c, sigs)
  const married = opts.marriedOn ? buildMarried(c, opts.marriedOn, sigs) : null
  const partner = opts.partner ? buildPartner(c, buildMCtx(opts.partner, lang, at, now)) : null
  const typeName = types.scores.find((x) => x.id === types.primary)!.name
  const top = prominence[0]!

  const headline: string[] = [
    promise.text,
    c.f(bi('The planet most prominent for marriage is {p} ({r}).', 'विवाह के लिए सबसे प्रमुख ग्रह {p} ({r})।'), { p: top.name, r: top.reasons.slice(0, 3).join(', ') }),
    types.text,
    `${vj.name}: ${vj.text}`,
    moon.text,
    mars.text,
  ]
  if (karmic.kind === 'karmic') headline.push(karmic.text)
  if (bond.imbalanced >= 2) headline.push(bond.text)
  if (rin.count) headline.push(rin.text)
  if (unmarried.level !== 'low') headline.push(unmarried.text)
  headline.push(timing.text)

  return {
    generatedAt: now.toISOString(),
    asOf: ymd(at),
    lang,
    overview: {
      lagna: `${c.signName(c.asc)} · ${c.nakName(nakOf(c.ascLon))}`,
      seventh: `${seventh.signName} · ${seventh.lord}`,
      venus: `${place(c, 'Ve')} · ${c.t(LEVEL_NAME[vj.venus])}`,
      jupiter: `${place(c, 'Ju')} · ${c.t(LEVEL_NAME[vj.jupiter])}`,
      moon: `${moon.signName} · ${moon.nakshatra}`,
      promise: promise.verdict,
      type: typeName,
      prominent: top.name,
      headline,
    },
    promise, houses, houseFocus, seventh, mars, layers, bphs, karmic, bond, sav, prominence, soul, rin, types, vj, moon, saturnMoon,
    checks, jupiterKetu, unmarried, nakEnergy: buildNakEnergy(c), chalit, navtara, platform, timing, married, partner,
    homework: HOMEWORK.map(c.t),
    library: buildMarriageLibrary(c),
  }
}

const prune = (nodes: DashaNode[] | undefined, depth: number): DashaNode[] =>
  (nodes ?? []).map((n) => ({ ...n, children: depth > 1 ? prune(n.children, depth - 1) : [] }))

function vargaCharts(chart: ChartOutput): MarriageLabView['charts'] {
  const out: MarriageLabView['charts'] = []
  for (const id of ['D1', 'D9'] as const) {
    const grahas = id === 'D1' ? chart.vargas?.D1 ?? chart.grahas : chart.vargas?.[id]
    if (!grahas?.length) continue
    out.push({ id, asc: (id === 'D1' ? chart.lagnas.ascRashi : chart.vargaLagnas?.[id] ?? chart.lagnas.ascRashi) as Rashi, grahas })
  }
  return out
}

export function marriageLabView(chart: ChartOutput, partner: ChartOutput | null = null): MarriageLabView {
  return {
    charts: vargaCharts(chart),
    partnerCharts: partner ? vargaCharts(partner) : [],
    moonNak: chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0,
    vimshottari: prune(chart.dashas?.vimshottari, 3),
  }
}

/** What /api/study/marriage returns. */
export type MarriageLabResponse = MarriageLab & { view: MarriageLabView }

export type { Nine }
