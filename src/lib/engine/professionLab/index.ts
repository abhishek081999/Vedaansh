// ─────────────────────────────────────────────────────────────
//  src/lib/engine/professionLab/index.ts
//  Advanced Profession lab (power users + admins).
//  buildProfessionLab(chart) reads a career the way the classes teach:
//  lagna → 10th → job or business → skills → income → supporting houses →
//  planet roles and combinations → D10 confirmation → dasha and transit.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type {
  AshtakavargaResult, AyanamshaMode, BhavaBalaResult, ChartOutput, DashaNode, GrahaData, GrahaId, NodeMode, Rashi, ShadbalaResult,
} from '@/types/astrology'
import type { VimsopakaBalaResult } from '@/lib/engine/vimsopaka'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { NODE_IDS, PLANET_IDS, dateToJD, getPlanetPosition, ketuLongitude } from '@/lib/engine/ephemeris'
import type { EngineLang } from '@/lib/engine/lang'
import { houseOf, toDate, wrap, ymd } from '@/lib/engine/remedyWorkbench/util'
import { DUSTHANA, KENDRA, TRIKONA, buildCtx, type MedCtx } from '@/lib/engine/medicalLab/ctx'
import {
  CASES, COMBOS, DEBIL, ELEMENT_STYLE, ENEMIES, EXALT, FRIENDS, HOUSE_THEME, MEDICAL_COMBOS, MEDICAL_ROLES, METHOD, MOOLA,
  GANA_INFO, HOUSE_FIELD, NAK_CAREER, NAK_GANA, NAK_GROUP_INFO, NAK_SPECIAL, NATURAL_BENEFIC, NINE, NOTES, OWN, PADA_STYLE, PLANET_NAK, PLANET_ROLE, PLANET_WORK, RECIPES, SIGN_ELEMENT, SIGN_INCOME, SIGN_SPECIAL, SIGN_STYLE, THEME_PAIR,
  bi, type Bi, type Combo, type ComboGroup, type Element, type NakGroup,
} from '@/lib/engine/professionLab/knowledge'
import { buildProfessionLibrary, type LibrarySection } from '@/lib/engine/professionLab/notesLibrary'
export type { LibrarySection, NoteBlock } from '@/lib/engine/professionLab/notesLibrary'

export type Tone = 'pass' | 'warn' | 'fail' | 'info'
export type Phase = 'entry' | 'growth' | 'break' | 'peak' | 'steady'
export type { ComboGroup, Element }

// ── Response types ──

export interface Finding { text: string; tone: Tone }

export interface StructureStep { id: string; title: string; houses: number[]; teaching: string; findings: Finding[] }

export interface PlanetRow {
  id: GrahaId
  name: string
  signName: string
  house: number
  degree: number
  nakshatra: string
  nakLord: string
  dignity: string
  dignityId: string
  retro: boolean
  combust: boolean
  rules: number[]
  /** 0–10 overall strength (dignity, shadbala, vimsopaka, placement, D10). */
  power: number
  /** Career weight: power plus links to the 10th, its lord, lagna and the D10. */
  roleScore: number
  rank: number
  role: string
  psychology: string
  domains: string
  d10: { signName: string; house: number; dignity: string; dignityId: string }
  functional: { nature: 'benefic' | 'malefic' | 'mixed' | 'neutral'; text: string; yogakaraka: boolean }
  rupas: number | null
  required: number | null
}

export interface ComboHit {
  id: string
  group: ComboGroup
  planets: string[]
  level: 'strong' | 'moderate' | 'weak'
  where: string
  fields: string
  note: string
  careerLink: boolean
  inD10: boolean
}

export interface WorkMode {
  job: number
  business: number
  verdict: 'job' | 'business' | 'job-then-business' | 'both'
  verdictText: string
  jobReasons: string[]
  businessReasons: string[]
  notes: string[]
}

export interface Check { id: string; label: string; tone: Tone; text: string }

export interface MedicalReport {
  score: number
  level: 'clear' | 'possible' | 'weak'
  text: string
  reasons: string[]
  branches: Finding[]
  combos: ComboHit[]
  nakshatra: string[]
  roles: { planet: string; role: string }[]
}

export interface D10Report {
  lagna: string
  lagnaStyle: string
  lagnaLord: string
  tenth: string
  tenthOccupants: string[]
  d1TenthLordInD10: string
  verdict: 'both-strong' | 'd1-strong' | 'd10-strong' | 'both-weak' | 'mixed'
  verdictText: string
  sun: string
  specialists: Finding[]
  bridge: string
  findings: Finding[]
}

export interface KarmaReport {
  layers: { id: 'prarabdha' | 'kriyamana' | 'sanchita'; title: string; text: string }[]
  alignment: { score: number; text: string; lords: { label: string; lord: string }[] }
  direction: { aligned: number; text: string; pairs: Finding[] }
  chain: { steps: string[]; final: string; text: string }
  themes: string[]
  badhaka: { house: number; lord: string; text: string }
}

export interface DualLord { planet: string; houses: { house: number; score: number; why: string[] }[]; first: number; text: string }

export interface TimelineRow {
  md: string
  ad: string
  mdId: string
  adId: string
  start: string
  end: string
  phase: Phase
  phases: Phase[]
  collapse: boolean
  current: boolean
  reasons: string[]
}

export interface TransitRow { id: GrahaId; name: string; signName: string; degree: number; fromLagna: number; fromMoon: number; notes: string[]; tone: Tone }

export interface Moment {
  date: string
  periods: { level: string; lord: string; lordId: string; start: string; end: string; phase: Phase; themes: string }[]
  transits: TransitRow[]
  triggers: string[]
  collapse: boolean
  phase: Phase
  text: string
}

export interface StrengthReport {
  planets: { id: string; name: string; rupas: number | null; required: number | null; pct: number | null; dignity: string; d10: string; vimsopaka: number | null; power: number }[]
  houses: { house: number; rupa: number | null; strong: boolean | null; sav: number | null; band: Tone; theme: string }[]
  tenthLordBav: { planet: string; bindus: number | null; tone: Tone } | null
  savTotal: number | null
  /** Ashtakavarga rules from the class: 10th vs 11th, the 6th's minimum, job or business by points. */
  rules: Check[]
}

/** One row of the three pillars: the planet says what, the house where, the sign how. */
export interface Pillar { id: string; name: string; why: string; skill: string; house: number; field: string; signName: string; how: string; work: string; study: string; note: string }

export interface NakRead {
  id: 'tenth' | 'moon' | 'rahu' | 'strong'
  role: string
  planet: string
  nakshatra: string
  lord: string
  pada: number
  padaSign: string
  gana: string
  group: string
  core: string
  style: string
  power: string
  fields: string
  padaStyle: string
  pitfall: string
  special: string[]
  caution: string
}

export interface NakLayer {
  reads: NakRead[]
  meet: Check
  /** Planet-in-nakshatra lines from class that this chart has. */
  specials: string[]
  table: { n: number; name: string; lord: string; gana: string; group: string; core: string; style: string; fields: string; here: string[] }[]
}

export interface ProfessionLab {
  generatedAt: string
  asOf: string
  lang: EngineLang
  overview: {
    lagna: string
    lagnaLord: string
    tenth: string
    tenthLord: string
    moon: string
    topRoles: { id: string; name: string; role: string; score: number }[]
    headline: string[]
  }
  structure: StructureStep[]
  planets: PlanetRow[]
  combos: ComboHit[]
  workMode: WorkMode
  avenues: Check[]
  hierarchy: { checks: Check[]; stage: string }
  indicators: Check[]
  signs: { rows: { planet: string; signName: string; style: string; element: string; why: string }[]; element: Element; elementText: string; tally: Record<Element, number>; special: Finding[] }
  d10: D10Report
  karma: KarmaReport
  functional: { duals: DualLord[]; conflict: string; notes: string[] }
  family: Check[]
  education: Check[]
  medical: MedicalReport
  timeline: TimelineRow[]
  loops: string[]
  /** Strong 8th (restarts), Jupiter (recovery), the planet that drops and lifts, job loss and relocation. */
  turns: Check[]
  /** 5th → 9th → Mars → 10th, Mars against Saturn, the recurring energy. */
  flow: Check[]
  /** Dharma as a profession: union, speech, renunciate or householder, income, temple. */
  dharma: Check[]
  /** Sectors by base planet and its energy level. */
  sectors: Check[]
  /** Book yogas that match (reference only). */
  classical: Check[]
  /** First earning, the 6th, relocation, the 3rd-lord period. */
  stages: Check[]
  /** What the 10th joins (2nd, 11th, 6th, 7th, 1st), government, fame, and the 10-6-2-11 sync. */
  tenthLinks: Check[]
  /** What each profession demands: pilot, cabin crew, chef, priest. */
  recipes: Check[]
  /** Planet (what), house (where), sign (how) for the 10th lord, the 10th, the lagna lord and the dominant role. */
  pillars: Pillar[]
  /** The nakshatras of the 10th lord, the Moon and Rahu (and the strongest lord): gana, group and pada. */
  nakshatras: NakLayer
  /** Likely professions: every signal pooled by field, strongest first. */
  professions: ProfessionVerdict
  moment: Moment
  strength: StrengthReport
  notes: { method: { title: string; text: string }[]; sections: { id: string; title: string; items: string[] }[]; cases: { title: string; text: string }[] }
  /** Notes library: key notes, mind maps, tables, every class teaching and the cases. */
  library: LibrarySection[]
}

export interface ProfessionLabView {
  charts: { id: 'D1' | 'D2' | 'D9' | 'D10' | 'D24'; asc: Rashi; grahas: GrahaData[] }[]
  moonNak: number
  vimshottari: DashaNode[]
  grahas: GrahaData[]
  ascRashi: Rashi
  shadbala: ShadbalaResult | null
  bhavaBala: BhavaBalaResult | null
  vimsopaka: VimsopakaBalaResult | null
  ashtakavarga: AshtakavargaResult | null
  currentMd: GrahaId | null
}

export interface ProfessionLabOptions {
  lang?: EngineLang
  now?: Date
  asOf?: Date | null
}

// ── Small tables ──

const DIGNITY: Record<string, Bi> = {
  exalted: bi('exalted', 'उच्च'), moolatrikona: bi('moolatrikona', 'मूलत्रिकोण'), own: bi('own sign', 'स्वराशि'),
  great_friend: bi('great friend', 'अधिमित्र'), friend: bi('friend', 'मित्र'), neutral: bi('neutral', 'सम'),
  enemy: bi('enemy', 'शत्रु'), great_enemy: bi('great enemy', 'अधिशत्रु'), debilitated: bi('debilitated', 'नीच'),
}
const DIG_PTS: Record<string, number> = { exalted: 3, moolatrikona: 2.5, own: 2, great_friend: 1.5, friend: 1, neutral: 0.5, enemy: 0, great_enemy: -0.5, debilitated: -1.5 }
const ELEMENT_NAME: Record<Element, Bi> = { fire: bi('fire', 'अग्नि'), earth: bi('earth', 'पृथ्वी'), air: bi('air', 'वायु'), water: bi('water', 'जल') }
const PHASE_NAME: Record<Phase, Bi> = { entry: bi('Entry', 'प्रवेश'), growth: bi('Growth', 'वृद्धि'), break: bi('Break', 'विराम'), peak: bi('Peak', 'शिखर'), steady: bi('Steady', 'स्थिर') }
const PHASE_HOUSES: Record<Exclude<Phase, 'steady'>, number[]> = { entry: [2, 6, 10], growth: [2, 5, 11], break: [6, 8, 12], peak: [10, 5] }
const PHASE_PLANETS: Record<Exclude<Phase, 'steady'>, string[]> = { entry: [], growth: ['Ju'], break: ['Ke'], peak: ['Sa', 'Su'] }
const SUN_NAKS = [2, 11, 20]
const NAK_LORDS: GrahaId[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me']
const nakLordOf = (i: number) => NAK_LORDS[((i % 27) + 27) % 27 % 9]!
const nakOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / (360 / 27)) % 27

const r1 = (n: number) => Math.round(n * 10) / 10
const r2 = (n: number) => Math.round(n * 100) / 100
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

/** Dignity of a planet in any sign (used for the D10 and other vargas). */
export function dignityIn(id: string, sign: number): string {
  if (EXALT[id as GrahaId] === sign) return 'exalted'
  if (DEBIL[id as GrahaId] === sign) return 'debilitated'
  if (MOOLA[id as GrahaId] === sign) return 'moolatrikona'
  if (OWN[id as GrahaId]?.includes(sign)) return 'own'
  const lord = SIGN_LORD[sign as Rashi]
  if (lord === id) return 'own'
  if (FRIENDS[id]?.includes(lord)) return 'friend'
  if (ENEMIES[id]?.includes(lord)) return 'enemy'
  return 'neutral'
}

// ── Context ──

interface PCtx extends MedCtx {
  power: (id: string) => number
  d10: (id: string) => { sign: number; house: number; dignity: string } | null
  d10Asc: number
  touches: (id: string) => number[]
  /** Houses a planet sits in (for Rahu and Ketu, also where their dispositor sits). */
  placed: (id: string) => number[]
  ruled: (id: string) => number[]
  linkedHouse: (id: string, h: number) => boolean
  tenLink: (id: string) => boolean
  md: DashaNode | null
  ad: DashaNode | null
  pd: DashaNode | null
}

const curNode = (nodes: DashaNode[] | undefined, at: Date) =>
  (nodes ?? []).find((n) => { const s = toDate(n.start), e = toDate(n.end); return s && e && s <= at && at < e }) ?? null

function buildPCtx(chart: ChartOutput, lang: EngineLang, at: Date): PCtx {
  const c = buildCtx(chart, lang)
  const d10Asc = c.vargaAsc('D10')
  const d10 = (id: string) => {
    const x = c.varga('D10', id)
    if (!x) return null
    return { sign: x.rashi, house: houseOf(x.rashi, d10Asc), dignity: dignityIn(id, x.rashi) }
  }
  const ruled = (id: string) => HOUSES.filter((h) => c.lordOf(h) === id)
  // Rahu and Ketu own no sign: they also act through their dispositor's houses.
  const own = (id: string) => [c.house(id), ...ruled(id)]
  const placed = (id: string) => [...new Set(['Ra', 'Ke'].includes(id) ? [c.house(id), c.house(SIGN_LORD[c.rashi(id) as Rashi])] : [c.house(id)])]
  const touches = (id: string) => [...new Set([...placed(id), ...own(id)])]
  /** Planet sits in, rules, or aspects the house. */
  const linkedHouse = (id: string, h: number) => c.house(id) === h || c.lordOf(h) === id || c.aspects(id, c.signOfHouse(h))
  const L10 = c.lordOf(10)
  const tenLink = (id: string) => linkedHouse(id, 10) || (id !== L10 && c.linked(id, L10))

  const cache = new Map<string, number>()
  const power = (id: string) => {
    const hit = cache.get(id)
    if (hit != null) return hit
    const p = c.g(id)
    if (!p) return 0
    let s = 5
    const dig = ['Ra', 'Ke'].includes(id) ? dignityIn(id, p.rashi) : p.dignity
    s += DIG_PTS[dig] ?? 0.5
    const sb = chart.shadbala?.planets?.[id]
    if (sb?.ratio != null) s += clamp((sb.ratio - 1) * 3, -2, 2)
    const vs = chart.vimsopaka?.planets?.[id]?.dashavarga
    if (vs != null) s += clamp((vs - 10) / 5, -2, 2)
    const h = c.house(id)
    if ([...KENDRA, ...TRIKONA].includes(h)) s += 1
    if (DUSTHANA.includes(h)) s -= ['Sa', 'Ma', 'Ra', 'Ke'].includes(id) ? 0.5 : 1
    if (p.isCombust && !['Su', 'Mo', 'Ra', 'Ke'].includes(id)) s -= 1
    const dd = d10(id)?.dignity
    if (dd === 'exalted' || dd === 'own' || dd === 'moolatrikona') s += 1
    else if (dd === 'debilitated') s -= 1
    const out = r1(clamp(s - 2.5, 0, 10))
    cache.set(id, out)
    return out
  }

  const md = curNode(chart.dashas?.vimshottari, at)
  const ad = curNode(md?.children, at)
  const pd = curNode(ad?.children, at)
  return { ...c, power, d10, d10Asc, touches, placed, ruled, linkedHouse, tenLink, md, ad, pd }
}

// ── Planets ──

function functionalOf(c: PCtx, id: string): PlanetRow['functional'] {
  const ruled = c.ruled(id)
  const tri = ruled.some((h) => h === 5 || h === 9) || (ruled.includes(1) && id !== 'Ra' && id !== 'Ke')
  const kendra = ruled.some((h) => [4, 7, 10].includes(h))
  const yogakaraka = kendra && ruled.some((h) => h === 5 || h === 9)
  const bad = ruled.some((h) => [3, 6, 8, 11].includes(h)) && !ruled.includes(1)
  const natural = NATURAL_BENEFIC.has(id)
  let nature: PlanetRow['functional']['nature'] = 'neutral'
  const parts: string[] = []
  if (yogakaraka) { nature = 'benefic'; parts.push(c.t(bi('Yoga karaka: rules a kendra and a trikona. Strong, it gives extraordinary success; weak, confusion.', 'योगकारक: केंद्र और त्रिकोण दोनों का स्वामी। बलवान हो तो असाधारण सफलता; कमज़ोर हो तो उलझन।'))) }
  else if (tri && bad) { nature = 'mixed'; parts.push(c.t(bi('Rules a trikona and a difficult house: mixed results, the activated house speaks first.', 'त्रिकोण और कठिन भाव का स्वामी: मिश्रित फल, जो भाव पहले सक्रिय हो वह पहले बोलता है।'))) }
  else if (tri) { nature = 'benefic'; parts.push(c.t(bi('Trikona lord: functional benefic.', 'त्रिकोण स्वामी: कार्यात्मक शुभ।'))) }
  else if (bad) { nature = 'malefic'; parts.push(c.t(bi('Rules a 3rd, 6th, 8th or 11th: functional malefic — short-term pain, long-term power.', '3रे, 6ठे, 8वें या 11वें का स्वामी: कार्यात्मक पाप — अल्पकालिक कष्ट, दीर्घकालिक शक्ति।'))) }
  if (kendra && !yogakaraka) parts.push(c.t(natural
    ? bi('Natural benefic owning a kendra: gives comfort, not growth.', 'केंद्र का स्वामी प्राकृतिक शुभ: आराम देता है, वृद्धि नहीं।')
    : bi('Natural malefic owning a kendra: no comfort, it pushes — then gives growth.', 'केंद्र का स्वामी प्राकृतिक पाप: आराम नहीं, धकेलता है — फिर वृद्धि देता है।')))
  if (!ruled.length) parts.push(c.t(bi('Owns no sign: acts through its sign lord, its house and its nakshatra lord.', 'किसी राशि का स्वामी नहीं: अपने राशीश, भाव और नक्षत्र स्वामी से काम करता है।')))
  const pw = c.power(id)
  parts.push(c.t(pw >= 6.5
    ? bi('Strong: its natural nature dominates.', 'बलवान: प्राकृतिक स्वभाव हावी।')
    : pw <= 4 ? bi('Weak: its functional role dominates.', 'कमज़ोर: कार्यात्मक भूमिका हावी।') : bi('Middling strength: nature and role share.', 'मध्यम बल: स्वभाव और भूमिका दोनों।')))
  return { nature, text: parts.join(' '), yogakaraka }
}

function roleScore(c: PCtx, id: string): number {
  let s = c.power(id)
  const L10 = c.lordOf(10), L1 = c.lordOf(1)
  if (c.house(id) === 10) s += 2
  else if (c.aspects(id, c.signOfHouse(10))) s += 1
  if (id === L10) s += 2
  else if (c.linked(id, L10)) s += 1
  if (c.house(id) === 1 || c.aspects(id, c.asc)) s += 0.5
  if (id === L1) s += 1
  const d = c.d10(id)
  if (d && (d.house === 1 || d.house === 10)) s += 1
  if (c.chart.karakas?.AmK === id) s += 1
  return r1(s)
}

function buildPlanets(c: PCtx): PlanetRow[] {
  const rows = NINE.filter((id) => c.g(id)).map((id) => {
    const p = c.g(id)!
    const d = c.d10(id)
    const sb = c.chart.shadbala?.planets?.[id]
    const dig = ['Ra', 'Ke'].includes(id) ? dignityIn(id, p.rashi) : p.dignity
    return {
      id, name: c.gName(id), signName: c.signName(p.rashi), house: c.house(id), degree: r2(p.degree),
      nakshatra: c.nakName(p.nakshatraIndex), nakLord: c.gName(nakLordOf(p.nakshatraIndex)),
      dignity: c.t(DIGNITY[dig] ?? DIGNITY.neutral), dignityId: dig,
      retro: !!p.isRetro && !['Ra', 'Ke'].includes(id), combust: !!p.isCombust && !['Su', 'Mo', 'Ra', 'Ke'].includes(id),
      rules: c.ruled(id), power: c.power(id), roleScore: roleScore(c, id), rank: 0,
      role: c.t(PLANET_ROLE[id].role), psychology: c.t(PLANET_ROLE[id].psychology), domains: c.t(PLANET_ROLE[id].domains),
      d10: d ? { signName: c.signName(d.sign), house: d.house, dignity: c.t(DIGNITY[d.dignity] ?? DIGNITY.neutral), dignityId: d.dignity } : { signName: '—', house: 0, dignity: '—', dignityId: 'neutral' },
      functional: functionalOf(c, id),
      rupas: sb && !['Ra', 'Ke'].includes(id) ? r2(sb.total) : null,
      required: sb && !['Ra', 'Ke'].includes(id) ? r2(sb.required) : null,
    } satisfies PlanetRow
  })
  const order = [...rows].sort((a, b) => b.roleScore - a.roleScore)
  order.forEach((r, i) => { r.rank = i + 1 })
  return rows
}

// ── Combinations ──

function matchCombo(c: PCtx, k: Combo): ComboHit | null {
  if (!k.planets.every((p) => c.g(p))) return null
  const ps = k.planets
  const sameSign = ps.every((p) => c.rashi(p) === c.rashi(ps[0]!))
  let pairsLinked = true
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (!(c.rashi(ps[i]!) === c.rashi(ps[j]!) || c.linked(ps[i]!, ps[j]!))) pairsLinked = false
  if (!sameSign && !pairsLinked) return null
  const h0 = c.house(ps[0]!)
  let houseOk = true
  let where = ''
  if (k.houses.length) {
    const inReq = sameSign && k.houses.includes(h0)
    const someIn = ps.some((p) => k.houses.includes(c.house(p)))
    const ruleIn = ps.some((p) => k.houses.some((h) => c.lordOf(h) === p))
    houseOk = inReq || someIn || (sameSign && k.houses.some((h) => ps.some((p) => c.aspects(p, c.signOfHouse(h))))) || ruleIn
    where = inReq
      ? c.f(bi('together in the {h} house', '{h} भाव में साथ'), { h: c.ord(h0) })
      : c.f(bi('linked; needs the {h}, tied by {how}', 'जुड़े; {h} चाहिए, संबंध {how} से'), {
        h: k.houses.map(c.ord).join(' / '),
        how: c.t(someIn ? bi('placement', 'स्थिति') : ruleIn ? bi('lordship', 'स्वामित्व') : houseOk ? bi('aspect', 'दृष्टि') : bi('nothing yet', 'अभी किसी से नहीं')),
      })
  } else {
    where = sameSign ? c.f(bi('together in the {h} house', '{h} भाव में साथ'), { h: c.ord(h0) }) : c.t(bi('linked by aspect or exchange', 'दृष्टि या परिवर्तन से जुड़े'))
  }
  const level: ComboHit['level'] = sameSign && houseOk && (!k.houses.length || k.houses.includes(h0)) ? 'strong' : houseOk ? 'moderate' : 'weak'
  const careerLink = ps.some((p) => c.tenLink(p) || p === c.lordOf(1))
  const d10s = ps.map((p) => c.d10(p)?.sign)
  const inD10 = d10s.every((s) => s != null && s === d10s[0])
  return { id: k.id, group: k.group, planets: ps.map(c.gName), level, where, fields: c.t(k.fields), note: c.t(k.note), careerLink, inD10 }
}

const LEVEL_RANK = { strong: 0, moderate: 1, weak: 2 }
function buildCombos(c: PCtx, list: Combo[]): ComboHit[] {
  return list.map((k) => matchCombo(c, k)).filter((x): x is ComboHit => !!x)
    .sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || Number(b.careerLink) - Number(a.careerLink))
}

// ── Job or business ──

function buildWorkMode(c: PCtx): WorkMode {
  const L6 = c.lordOf(6), L7 = c.lordOf(7), L10 = c.lordOf(10)
  const jobR: string[] = [], busR: string[] = [], notes: string[] = []
  let job = c.power(L6), bus = c.power(L7)
  jobR.push(c.f(bi('6th lord {p}: strength {s}/10', '6ठे का स्वामी {p}: बल {s}/10'), { p: c.gName(L6), s: c.power(L6) }))
  busR.push(c.f(bi('7th lord {p}: strength {s}/10', '7वें का स्वामी {p}: बल {s}/10'), { p: c.gName(L7), s: c.power(L7) }))
  if (c.house(L10) === 6 || c.house(L6) === 10) { job += 2; jobR.push(c.t(bi('6th and 10th lords exchange or meet — service shapes the karma', '6ठे और 10वें के स्वामी का संबंध — सेवा कर्म को आकार देती है'))) }
  else if (L6 !== L10 && c.linked(L6, L10)) { job += 1; jobR.push(c.t(bi('6th lord linked with the 10th lord', '6ठे का स्वामी दशमेश से जुड़ा'))) }
  if (c.house(L10) === 7 || c.house(L7) === 10) { bus += 2; busR.push(c.t(bi('7th and 10th lords exchange or meet — trade shapes the karma', '7वें और 10वें के स्वामी का संबंध — व्यापार कर्म को आकार देता है'))) }
  else if (L7 !== L10 && c.linked(L7, L10)) { bus += 1; busR.push(c.t(bi('7th lord linked with the 10th lord', '7वें का स्वामी दशमेश से जुड़ा'))) }
  if (c.linkedHouse('Sa', 6) || c.linkedHouse('Sa', 10)) { job += 0.5; jobR.push(c.t(bi('Saturn on the 6th or 10th — routine and structure', '6ठे या 10वें पर शनि — दिनचर्या और ढांचा'))) }
  if (c.linkedHouse('Me', 7) || c.linkedHouse('Me', 10) || c.linkedHouse('Me', 11)) { bus += 1; busR.push(c.t(bi('Mercury on the 7th, 10th or 11th — the trader\'s mind', '7वें, 10वें या 11वें पर बुध — व्यापारी का दिमाग'))) }
  if (c.linked(L7, c.lordOf(11)) || c.house(L7) === 11) { bus += 0.5; busR.push(c.t(bi('7th lord tied to the 11th — gains from trade', '7वें का स्वामी 11वें से जुड़ा — व्यापार से लाभ'))) }
  if (['Ma', 'Ra'].some((p) => [3, 7, 10].includes(c.house(p)))) { bus += 0.5; busR.push(c.t(bi('Mars or Rahu in the 3rd, 7th or 10th — appetite for risk', '3रे, 7वें या 10वें में मंगल या राहु — जोखिम की भूख'))) }
  if (c.occ(6).some((p) => ['Sa', 'Ma', 'Su'].includes(p))) { job += 0.5; jobR.push(c.t(bi('A malefic in the 6th beats competition', '6ठे में पाप ग्रह प्रतियोगिता जीतता है'))) }
  if (c.house(L7) === 8) {
    bus -= 1
    const moola = c.g(L7)?.nakshatraIndex === 18
    busR.push(c.t(moola
      ? bi('7th lord in the 8th in Moola — the first business fails badly, the second succeeds', '8वें में मूल नक्षत्र का सप्तमेश — पहला व्यापार बुरी तरह विफल, दूसरा सफल')
      : bi('7th lord in the 8th — sudden ups and downs in trade', '8वें में सप्तमेश — व्यापार में अचानक उतार-चढ़ाव')))
  }
  if (c.rashi('Sa') === 7) notes.push(c.t(bi('Saturn exalts in Libra (the 7th sign): work a job for three to seven years first, then business.', 'शनि तुला (7वीं राशि) में उच्च: पहले तीन से सात वर्ष नौकरी, फिर व्यापार।')))
  job = r1(job); bus = r1(bus)
  const seventhWeak = c.power(L7) < 4.5 || c.chart.bhavaBala?.houses?.[7]?.isStrong === false
  let verdict: WorkMode['verdict']
  if (Math.abs(job - bus) < 1) verdict = 'both'
  else if (bus > job) verdict = seventhWeak || c.rashi('Sa') === 7 ? 'job-then-business' : 'business'
  else verdict = 'job'
  if (verdict === 'job-then-business') notes.push(c.t(bi('The mindset leans to business but the 7th is not ready: a job first, then business. Some charts do well only with business in a family member\'s name — a counselling option.', 'मानसिकता व्यापार की ओर पर 7वां तैयार नहीं: पहले नौकरी, फिर व्यापार। कुछ कुंडलियां परिवार के सदस्य के नाम पर ही अच्छा करती हैं — परामर्श विकल्प।')))
  const verdictText = c.t({
    job: bi('Service leads: a job, with growth through competition and systems.', 'सेवा आगे: नौकरी, प्रतियोगिता और व्यवस्था से वृद्धि।'),
    business: bi('Trade leads: independent work, business or a practice of one\'s own.', 'व्यापार आगे: स्वतंत्र काम, व्यापार या अपनी प्रैक्टिस।'),
    'job-then-business': bi('A job first to build ground, then business.', 'पहले नौकरी से आधार, फिर व्यापार।'),
    both: bi('Job and business are close: a job with a parallel practice or consultancy suits.', 'नौकरी और व्यापार बराबर: नौकरी के साथ समानांतर प्रैक्टिस या परामर्श उपयुक्त।'),
  }[verdict])
  return { job, business: bus, verdict, verdictText, jobReasons: jobR, businessReasons: busR, notes }
}

// ── Structure (the method, step by step) ──

function digText(c: PCtx, id: string) {
  const p = c.g(id)
  const dig = p ? (['Ra', 'Ke'].includes(id) ? dignityIn(id, p.rashi) : p.dignity) : 'neutral'
  return c.t(DIGNITY[dig] ?? DIGNITY.neutral)
}
const toneOf = (pw: number): Tone => (pw >= 6.5 ? 'pass' : pw >= 4.5 ? 'info' : pw >= 3 ? 'warn' : 'fail')

function buildStructure(c: PCtx, mode: WorkMode, combos: ComboHit[]): StructureStep[] {
  const L1 = c.lordOf(1), L10 = c.lordOf(10)
  const F = (text: string, tone: Tone): Finding => ({ text, tone })
  const steps: Record<string, Finding[]> = {}
  steps.lagna = [
    F(c.f(bi('{s} lagna; lord {p} in the {h} ({d}), strength {w}/10 — the personality turns toward {t}.', '{s} लग्न; स्वामी {p} {h} भाव में ({d}), बल {w}/10 — व्यक्तित्व {t} की ओर।'), { s: c.signName(c.asc), p: c.gName(L1), h: c.ord(c.house(L1)), d: digText(c, L1), w: c.power(L1), t: c.t(HOUSE_THEME[c.house(L1)]!) }), toneOf(c.power(L1))),
  ]
  if (c.occ(1).length) steps.lagna.push(F(c.f(bi('In the lagna: {p}.', 'लग्न में: {p}।'), { p: c.occ(1).map(c.gName).join(', ') }), 'info'))
  if (L1 === L10 || c.linked(L1, L10)) steps.lagna.push(F(c.t(bi('Lagna lord and 10th lord are linked — the person and the work move together.', 'लग्नेश और दशमेश जुड़े — व्यक्ति और काम साथ चलते हैं।')), 'pass'))
  else steps.lagna.push(F(c.t(bi('Lagna lord and 10th lord are not linked — the work has to be chosen consciously.', 'लग्नेश और दशमेश नहीं जुड़े — काम सोच-समझकर चुनना होगा।')), 'warn'))

  const occ10 = c.occ(10), asp10 = c.aspectersOf(c.signOfHouse(10)).filter((p) => !occ10.includes(p))
  steps.karma = [
    F(c.f(bi('10th house {s}; lord {p} in the {h} ({d}), strength {w}/10 — karma runs through {t}.', '10वां भाव {s}; स्वामी {p} {h} भाव में ({d}), बल {w}/10 — कर्म {t} से होकर।'), { s: c.signName(c.signOfHouse(10)), p: c.gName(L10), h: c.ord(c.house(L10)), d: digText(c, L10), w: c.power(L10), t: c.t(HOUSE_THEME[c.house(L10)]!) }), toneOf(c.power(L10))),
    F(occ10.length ? c.f(bi('In the 10th: {p} — {r}.', '10वें में: {p} — {r}।'), { p: occ10.map(c.gName).join(', '), r: occ10.map((x) => c.t(PLANET_ROLE[x].role)).join('; ') }) : c.t(bi('The 10th is empty — read its lord and the planets aspecting it.', '10वां खाली — उसका स्वामी और दृष्टि डालने वाले ग्रह पढ़ें।')), 'info'),
  ]
  if (asp10.length) steps.karma.push(F(c.f(bi('Aspecting the 10th: {p}.', '10वें पर दृष्टि: {p}।'), { p: asp10.map(c.gName).join(', ') }), 'info'))
  if (DUSTHANA.includes(c.house(L10))) steps.karma.push(F(c.f(bi('10th lord in the {h}: the karma passes through {t} — read it as the field, not as a defect.', 'दशमेश {h} भाव में: कर्म {t} से गुज़रता है — इसे क्षेत्र पढ़ें, दोष नहीं।'), { h: c.ord(c.house(L10)), t: c.t(HOUSE_THEME[c.house(L10)]!) }), 'warn'))

  steps.mode = [
    F(c.f(bi('Job {j} against business {b}: {v}', 'नौकरी {j} बनाम व्यापार {b}: {v}'), { j: mode.job, b: mode.business, v: mode.verdictText }), 'info'),
    ...mode.notes.map((n) => F(n, 'warn' as Tone)),
  ]

  const L3 = c.lordOf(3), L5 = c.lordOf(5)
  steps.skill = [3, 5].map((h) => {
    const L = c.lordOf(h)
    const al = L === L10 || c.linked(L, L10) || c.linkedHouse(L, 10) || nakLordOf(c.g(L)?.nakshatraIndex ?? 0) === L10 || nakLordOf(c.g(L10)?.nakshatraIndex ?? 0) === L
    return F(c.f(bi('{h} lord {p} ({t}) in the {x}: {a}', '{h} भाव का स्वामी {p} ({t}) {x} भाव में: {a}'), {
      h: c.ord(h), p: c.gName(L), t: c.t(HOUSE_THEME[h]!), x: c.ord(c.house(L)),
      a: c.t(al ? bi('aligned with the 10th — the skill serves the work.', '10वें से मेल — कौशल काम की सेवा करता है।') : bi('not aligned with the 10th — skill and field may drift apart.', '10वें से मेल नहीं — कौशल और क्षेत्र अलग हो सकते हैं।')),
    }), al ? 'pass' : 'warn')
  })
  if (c.occ(3).length) steps.skill.push(F(c.f(bi('Hands and voice (3rd): {p}.', 'हाथ और आवाज़ (3रा): {p}।'), { p: c.occ(3).map(c.gName).join(', ') }), 'info'))
  void L3; void L5

  const L2 = c.lordOf(2), L11 = c.lordOf(11), L6 = c.lordOf(6)
  const firstIncome = c.linked(L2, L6) || c.linked(L2, L10) || [6, 10].includes(c.house(L2)) || L2 === L10 || L2 === L6
  steps.income = [
    F(c.f(bi('2nd lord {p} in the {h}, strength {w}/10; 11th lord {q} in the {k}, strength {v}/10.', '2रे का स्वामी {p} {h} भाव में, बल {w}/10; 11वें का स्वामी {q} {k} भाव में, बल {v}/10।'), { p: c.gName(L2), h: c.ord(c.house(L2)), w: c.power(L2), q: c.gName(L11), k: c.ord(c.house(L11)), v: c.power(L11) }), toneOf((c.power(L2) + c.power(L11)) / 2)),
    F(c.t(firstIncome ? bi('The 2nd is tied to the 6th or 10th — the first income comes from the work itself.', '2रा, 6ठे या 10वें से जुड़ा — पहली आय काम से ही।') : bi('The 2nd is not tied to the 6th or 10th — the first income waits for a dasha that joins them.', '2रा, 6ठे या 10वें से नहीं जुड़ा — पहली आय उस दशा की प्रतीक्षा करती है जो इन्हें जोड़े।')), firstIncome ? 'pass' : 'warn'),
  ]

  const L4 = c.lordOf(4), L9 = c.lordOf(9), L12 = c.lordOf(12)
  const leave = c.house(L4) === 12 || c.house(L12) === 4 || c.occ(4).some((p) => ['Ra', 'Ke', 'Sa'].includes(p))
  const foreign = c.linked(L12, L10) || c.linked(L9, L10) || c.house(L10) === 12 || c.house(L12) === 10 || [9, 12].includes(c.house('Ra'))
  steps.muscles = [
    F(c.t(leave ? bi('4th disturbed or its lord in the 12th — the work takes one away from the birthplace.', '4था विचलित या उसका स्वामी 12वें में — काम जन्मस्थान से दूर ले जाता है।') : bi('4th steady — work can grow near the birthplace.', '4था स्थिर — काम जन्मस्थान के पास बढ़ सकता है।')), leave ? 'warn' : 'info'),
    F(c.t(foreign ? bi('9th or 12th tied to the 10th (or Rahu in the 9th / 12th) — foreign links in the career.', '9वां या 12वां 10वें से जुड़ा (या 9वें / 12वें में राहु) — करियर में विदेशी संबंध।') : bi('No strong 9th–12th tie to the 10th — the career stays mostly home-based.', '9–12 का 10वें से प्रबल संबंध नहीं — करियर मुख्यतः देश में।')), foreign ? 'pass' : 'info'),
    F(c.f(bi('8th house: {p} — sudden turns and resets come from here.', '8वां भाव: {p} — अचानक मोड़ और नई शुरुआत यहीं से।'), { p: c.occ(8).length ? c.occ(8).map(c.gName).join(', ') : c.f(bi('empty, lord {q} in the {h}', 'खाली, स्वामी {q} {h} भाव में'), { q: c.gName(c.lordOf(8)), h: c.ord(c.house(c.lordOf(8))) }) }), 'info'),
  ]

  const strong = combos.filter((x) => x.level !== 'weak').slice(0, 4)
  steps.combos = strong.length
    ? strong.map((x) => F(`${x.planets.join(' + ')} — ${x.fields}`, x.level === 'strong' ? 'pass' : 'info'))
    : [F(c.t(bi('No taught combination is formed strongly; read the dominant planet\'s psychology.', 'कोई सिखाया गया योग प्रबल नहीं; प्रमुख ग्रह का मनोविज्ञान पढ़ें।')), 'info')]

  const d = c.d10(L10)
  steps.d10 = [F(d ? c.f(bi('D1 10th lord {p} sits in {s} in the D10 ({g}).', 'डी1 का दशमेश {p} डी10 में {s} में ({g})।'), { p: c.gName(L10), s: c.signName(d.sign), g: c.t(DIGNITY[d.dignity] ?? DIGNITY.neutral) }) : '—', d ? toneOf(DIG_PTS[d.dignity]! * 2 + 4) : 'info')]
  steps.timing = [F(c.md ? c.f(bi('Running {m} mahadasha{a}.', '{m} महादशा चल रही है{a}।'), { m: c.gName(c.md.lord), a: c.ad ? c.f(bi(', {x} antardasha', ', {x} अंतर्दशा'), { x: c.gName(c.ad.lord) }) : '' }) : '—', 'info')]

  return METHOD.map((m) => ({ id: m.id, title: c.t(m.title), houses: m.houses, teaching: c.t(m.text), findings: steps[m.id] ?? [] }))
}

// ── Avenues: speculation, foreign, government, sports ──

function buildAvenues(c: PCtx, at: Date): Check[] {
  const out: Check[] = []
  const L5 = c.lordOf(5), L8 = c.lordOf(8), L11 = c.lordOf(11), L10 = c.lordOf(10), L9 = c.lordOf(9), L12 = c.lordOf(12)
  const pairs: [string, string, number, number][] = [[L5, L8, 5, 8], [L5, L11, 5, 11], [L8, L11, 8, 11]]
  const links = pairs.filter(([a, b, ha, hb]) => a === b || c.linked(a, b) || c.house(a) === hb || c.house(b) === ha).length
  const meRa11 = c.house('Me') === 11 && c.house('Ra') === 11
  // The 9th joins the 5-8-11 rule in the later class: all four connected make it a sure line.
  const nineIn = [5, 8, 11].filter((h) => lordLink(c, 9, h))
  // Largest group of the 5th, 8th, 9th and 11th joined through their lords.
  const SPEC = [5, 8, 9, 11]
  const seenS = new Set<number>()
  let group = 0
  for (const start of SPEC) {
    if (seenS.has(start)) continue
    const stack = [start]; let size = 0
    seenS.add(start)
    while (stack.length) {
      const h = stack.pop()!; size++
      for (const o of SPEC) if (!seenS.has(o) && lordLink(c, h, o)) { seenS.add(o); stack.push(o) }
    }
    group = Math.max(group, size)
  }
  const allFour = group === 4
  const L1s = c.lordOf(1)
  const selfRisk = c.afflicted(L1s) || [8, 12].includes(c.house(L1s)) || (c.conj(L1s, 'Mo') && c.g('Mo')?.nakshatraIndex === 17)
  out.push({ id: 'speculation', label: c.t(bi('Speculation and trading', 'सट्टा और ट्रेडिंग')), tone: allFour || meRa11 ? 'pass' : group === 3 || links >= 2 ? 'info' : links === 1 || group === 2 ? 'warn' : 'fail',
    text: c.f(bi('{n} of 3 links among the 5th, 8th and 11th lords{m}; 9th lord joins: {g}. {v} Loss after profit is read in the same houses.{s}', '5, 8, 11 के स्वामियों में 3 में से {n} संबंध{m}; नवमेश से जुड़े: {g}। {v} लाभ के बाद हानि भी इन्हीं भावों में।{s}'), {
      n: links, m: meRa11 ? c.t(bi('; Mercury with Rahu in the 11th', '; 11वें में बुध-राहु')) : '',
      g: nineIn.length ? nineIn.map(c.ord).join(', ') : c.t(bi('none', 'कोई नहीं')),
      v: c.t(allFour ? bi('The 5th, 8th, 9th and 11th are all connected: a sure line.', '5, 8, 9 और 11 सब जुड़े: पक्की राह।') : group === 3 || links >= 2 ? bi('Three of the four meet: possible, but not sure.', 'चार में से तीन मिलते हैं: संभव, पर पक्का नहीं।') : bi('Not a line to depend on.', 'भरोसे की राह नहीं।')),
      s: group >= 3 && selfRisk ? c.t(bi(' The lagna lord is troubled: let others play (the 7th, the public) — playing oneself brings cases and infamy.', ' लग्नेश पीड़ित: दूसरों को खिलाएं (7वां, जनता) — खुद खेलना मुकदमे और बदनामी लाता है।')) : '',
    }) })

  const fx: string[] = []
  if (c.linked(L12, L10) || L12 === L10) fx.push(c.t(bi('12th lord linked with the 10th lord', '12वें का स्वामी दशमेश से जुड़ा')))
  if (c.linked(L9, L10) && L9 !== L10) fx.push(c.t(bi('9th lord linked with the 10th lord', '9वें का स्वामी दशमेश से जुड़ा')))
  if (c.house(L10) === 12 || c.house(L10) === 9) fx.push(c.f(bi('10th lord in the {h}', 'दशमेश {h} भाव में'), { h: c.ord(c.house(L10)) }))
  if ([1, 7, 9, 10, 12].includes(c.house('Ra'))) fx.push(c.f(bi('Rahu in the {h}', 'राहु {h} भाव में'), { h: c.ord(c.house('Ra')) }))
  out.push({ id: 'foreign', label: c.t(bi('Foreign work and settlement', 'विदेश में काम और बसना')), tone: fx.length >= 2 ? 'pass' : fx.length ? 'info' : 'warn', text: fx.length ? fx.join('; ') : c.t(bi('No 9th–12th tie to the career.', 'करियर से 9–12 का संबंध नहीं।')) })

  const gv: string[] = []
  if (c.linkedHouse('Su', 10)) gv.push(c.t(bi('Sun on the 10th', '10वें पर सूर्य')))
  if (c.linked('Su', L10) && L10 !== 'Su') gv.push(c.t(bi('Sun linked with the 10th lord', 'सूर्य दशमेश से जुड़ा')))
  if (SUN_NAKS.includes(c.g(L10)?.nakshatraIndex ?? -1)) gv.push(c.t(bi('10th lord in a Sun nakshatra', 'दशमेश सूर्य के नक्षत्र में')))
  if (L9 === L10 || c.linked(L9, L10) || c.house(L9) === 10 || c.house(L10) === 9) gv.push(c.t(bi('9th–10th link (dharma with karma)', '9–10 संबंध (धर्म के साथ कर्म)')))
  const ssm = ['Su', 'Sa', 'Ma'].filter((p) => c.tenLink(p))
  if (ssm.length >= 2) gv.push(c.f(bi('{p} tied to the 10th', '{p} 10वें से जुड़े'), { p: ssm.map(c.gName).join(', ') }))
  out.push({ id: 'government', label: c.t(bi('Government and authority', 'सरकार और अधिकार')), tone: gv.length >= 3 ? 'pass' : gv.length ? 'info' : 'warn', text: gv.length ? gv.join('; ') : c.t(bi('The Sun does not touch the career houses.', 'सूर्य करियर भावों को नहीं छूता।')) })

  const sp = c.linkedHouse('Ma', 3) || c.linkedHouse('Ma', 2)
  out.push({ id: 'sports', label: c.t(bi('Sports and physical work', 'खेल और शारीरिक काम')), tone: sp && (c.tenLink('Ma') || c.linkedHouse('Ma', 12)) ? 'pass' : sp ? 'info' : 'warn',
    text: c.t(sp ? bi('Mars works on the 2nd or 3rd; check it also reaches the 10th or 12th.', 'मंगल 2रे या 3रे पर; देखें 10वें या 12वें तक भी पहुंचता है।') : bi('Mars does not work on the 2nd or 3rd.', 'मंगल 2रे या 3रे पर नहीं।')) })

  const L4 = c.lordOf(4)
  const leave = c.house(L4) === 12 || c.house(L12) === 4 || c.occ(4).some((p) => ['Ra', 'Ke', 'Sa'].includes(p))
  out.push({ id: 'birthplace', label: c.t(bi('Stay or leave the birthplace', 'जन्मस्थान में रहें या छोड़ें')), tone: leave ? 'warn' : 'info',
    text: c.t(leave ? bi('Leaves the birthplace for work.', 'काम के लिए जन्मस्थान छोड़ता है।') : bi('Can build the career near the birthplace.', 'जन्मस्थान के पास करियर बना सकता है।')) })

  // Side business or a second income: Mercury on the 6th and 7th, Rahu triggers, Saturn supports.
  const me67 = c.linkedHouse('Me', 6) && c.linkedHouse('Me', 7)
  const meD10 = c.d10('Me')?.house === 10
  const raTrig = [2, 7, 11].includes(c.house('Ra'))
  const saSup = c.linkedHouse('Sa', 11) || c.linkedHouse('Sa', 2)
  const sideN = [me67, meD10, raTrig, saSup].filter(Boolean).length
  out.push({ id: 'side-income', label: c.t(bi('A job with a side business', 'नौकरी के साथ साइड बिज़नेस')), tone: (me67 || meD10) && sideN >= 2 ? 'pass' : sideN ? 'info' : 'warn',
    text: c.f(bi('Mercury on the 6th and 7th: {a}; Mercury in the D10 10th: {b}; Rahu in the 2nd, 7th or 11th (trigger): {r}; Saturn on the 11th or 2nd (support): {s}. A dual sign is not required — it shows in fire and earth signs too.', 'बुध 6ठे और 7वें पर: {a}; डी10 के 10वें में बुध: {b}; 2रे, 7वें या 11वें में राहु (ट्रिगर): {r}; 11वें या 2रे पर शनि (सहारा): {s}। द्विस्वभाव राशि ज़रूरी नहीं — अग्नि और पृथ्वी राशियों में भी दिखता है।'), {
      a: c.t(me67 ? bi('yes', 'हां') : bi('no', 'नहीं')), b: c.t(meD10 ? bi('yes', 'हां') : bi('no', 'नहीं')), r: c.t(raTrig ? bi('yes', 'हां') : bi('no', 'नहीं')), s: c.t(saSup ? bi('yes', 'हां') : bi('no', 'नहीं')),
    }) })

  // How many planets feed the wealth houses: many jobs or income channels.
  const DHANA = [2, 5, 9, 11]
  const feeders = NINE.filter((id) => c.g(id) && (DHANA.includes(c.house(id)) || c.ruled(id).some((h) => DHANA.includes(h) && DHANA.includes(c.house(id)))))
  const lordsIn = DHANA.map((h) => c.lordOf(h)).filter((l) => DHANA.includes(c.house(l)))
  const chan = [...new Set([...feeders, ...lordsIn])]
  out.push({ id: 'income-channels', label: c.t(bi('Planets on the wealth houses', 'धन भावों पर ग्रह')), tone: chan.length >= 4 ? 'info' : chan.length ? 'pass' : 'warn',
    text: c.f(bi('{n} planets sit on the 2nd, 5th, 9th or 11th ({p}). {v} The 2nd is the first income; lifetime finance also reads the 6th, 8th and 12th, plus windfalls, ancestral property and lineage wealth.', '{n} ग्रह 2, 5, 9 या 11 पर ({p})। {v} 2रा पहली आय है; जीवन भर का धन 6, 8 और 12 से भी, साथ में अचानक लाभ, पैतृक संपत्ति और वंश का धन।'), {
      n: chan.length, p: chan.length ? chan.map(c.gName).join(', ') : '—',
      v: c.t(chan.length >= 4 ? bi('Many channels: many jobs or works — which does not mean big money.', 'कई रास्ते: कई नौकरियां या काम — इसका अर्थ बड़ा धन नहीं।') : chan.length ? bi('A few clear channels of income.', 'आय के कुछ स्पष्ट रास्ते।') : bi('Income comes through effort more than placement.', 'आय स्थिति से अधिक प्रयास से।')),
    }) })

  // The 3rd: music, media, content and one's own business.
  const L3 = c.lordOf(3), occ3 = c.occ(3)
  const th: string[] = []
  if (occ3.length) th.push(c.f(bi('{p} in the 3rd', '3रे में {p}'), { p: occ3.map(c.gName).join(', ') }))
  if (c.tenLink(L3) || L3 === L10) th.push(c.f(bi('3rd lord {p} tied to the 10th', 'तृतीयेश {p} 10वें से जुड़ा'), { p: c.gName(L3) }))
  if (c.power(L3) >= 6) th.push(c.f(bi('3rd lord strong ({w}/10)', 'तृतीयेश बलवान ({w}/10)'), { w: c.power(L3) }))
  const ra3 = c.house('Ra') === 3
  out.push({ id: 'third', label: c.t(bi('The 3rd: music, media, content, own business', '3रा: संगीत, मीडिया, कंटेंट, अपना व्यापार')), tone: th.length >= 2 || ra3 ? 'pass' : th.length ? 'info' : 'warn',
    text: c.f(bi('{w}{r}. A career is read from the 3rd too, not only the 10th.', '{w}{r}। करियर 3रे से भी पढ़ा जाता है, केवल 10वें से नहीं।'), {
      w: th.join('; ') || c.t(bi('The 3rd is quiet', '3रा शांत')),
      r: ra3 ? c.t(bi('; Rahu in the 3rd — content creation', '; 3रे में राहु — कंटेंट निर्माण')) : '',
    }) })

  // Independent professional: earns by self, clients approach.
  const L1 = c.lordOf(1), L7 = c.lordOf(7)
  const self7 = c.house(L1) === 7 || c.house(L7) === 1 || c.linked(L1, L7) || L1 === L7
  const pr = c.power(L1) >= 6 && self7
  out.push({ id: 'practice', label: c.t(bi('Independent practice', 'स्वतंत्र प्रैक्टिस')), tone: pr ? 'pass' : self7 || c.power(L1) >= 6 ? 'info' : 'warn',
    text: c.f(bi('Lagna lord {p} {w}/10, 7th {s}. {v}', 'लग्नेश {p} {w}/10, 7वां {s}। {v}'), {
      p: c.gName(L1), w: c.power(L1), s: c.t(self7 ? bi('involved', 'शामिल') : bi('not involved', 'शामिल नहीं')),
      v: c.t(pr ? bi('Self-earning practice (lawyer, consultant, doctor\'s own clinic): clients come to you.', 'स्वयं की प्रैक्टिस (वकील, सलाहकार, अपना क्लिनिक): ग्राहक आपके पास आते हैं।')
        : bi('An independent practice needs a strong lagna lord with the 7th involved.', 'स्वतंत्र प्रैक्टिस के लिए बलवान लग्नेश और 7वां शामिल चाहिए।')),
    }) })

  // Land and property: Mars, Saturn and the Sun on the 4th; Ketu there for farmland.
  const four = c.signOfHouse(4)
  const on4 = (['Ma', 'Sa', 'Su'] as const).filter((p) => c.house(p) === 4 || c.aspects(p, four))
  const ke4 = c.house('Ke') === 4
  const delay = [c.md?.lord, c.ad?.lord].filter((l): l is GrahaId => !!l && ['Ju', 'Ke', 'Sa'].includes(l))
  const nextLand = [...new Set([...upcoming(c, 'Ma', at, 1), ...upcoming(c, L4, at, 1)])]
  out.push({ id: 'land', label: c.t(bi('Land and property', 'भूमि और संपत्ति')), tone: on4.includes('Ma') && on4.length >= 2 ? 'pass' : on4.length ? 'info' : 'warn',
    text: c.f(bi('On the 4th: {p}{k}. {v}{d}{n}', '4थे पर: {p}{k}। {v}{d}{n}'), {
      p: on4.length ? on4.map(c.gName).join(', ') : c.t(bi('none of Mars, Saturn, Sun', 'मंगल, शनि, सूर्य में से कोई नहीं')),
      k: ke4 ? c.t(bi('; Ketu in the 4th — farmland', '; 4थे में केतु — खेती की ज़मीन')) : '',
      v: c.t(on4.includes('Ma') && on4.length >= 2 ? bi('Land is promised.', 'भूमि का योग है।') : on4.length ? bi('Some promise of land; Mars must join for a plot.', 'भूमि का कुछ योग; प्लॉट के लिए मंगल का जुड़ना ज़रूरी।') : bi('Land is not a strong promise.', 'भूमि का प्रबल योग नहीं।')),
      d: delay.length ? c.f(bi(' Running {p}: delay.', ' {p} चल रहा: देर।'), { p: delay.map(c.gName).join(', ') }) : '',
      n: nextLand.length ? c.f(bi(' Mars or 4th-lord periods: {p}.', ' मंगल या चतुर्थेश की दशाएं: {p}।'), { p: nextLand.join('; ') }) : '',
    }) })
  out.push(...buildPolitics(c), ...buildBusinessChecks(c), ...buildMoneyRoles(c, at))
  return out
}

// ── Politics (houses first, then the Sun and Rahu) ──

const MALEFIC = ['Sa', 'Ma', 'Su', 'Ra', 'Ke']

/** How active a house is: occupants, a strong lord, its lord's tie to the 10th, the running dasha. */
function activity(c: PCtx, h: number): number {
  const L = c.lordOf(h)
  let s = c.occ(h).length
  if (c.power(L) >= 5.5) s += 1
  if (h !== 10 && lordLink(c, h, 10)) s += 1
  if ([c.md?.lord, c.ad?.lord].some((d) => d && (c.house(d) === h || c.lordOf(h) === d))) s += 1
  return s
}

function buildPolitics(c: PCtx): Check[] {
  const out: Check[] = []
  const HOUSES_P = [1, 4, 5, 7, 9, 10, 11]
  const strongH = HOUSES_P.filter((h) => c.power(c.lordOf(h)) >= 5.5)
  const su = c.linkedHouse('Su', 10) || c.linkedHouse('Su', 1) || c.tenLink('Su')
  const ra = c.linkedHouse('Ra', 10) || [1, 4, 7, 11].includes(c.house('Ra')) || c.conj('Ra', 'Su') || c.conj('Ra', c.lordOf(1))
  const sa10 = c.linkedHouse('Sa', 10)
  const broken = [8, 12].includes(c.house('Su')) && [8, 12].includes(c.house('Ra'))
  const extra: string[] = []
  if (sa10) extra.push(c.t(bi('Saturn on the 10th: comes back to win after a heavy defeat.', '10वें पर शनि: भारी हार के बाद भी फिर जीतता है।')))
  if (broken) extra.push(c.t(bi('The Sun and Rahu in the 8th and 12th: promises are made and not kept.', '8वें और 12वें में सूर्य और राहु: वादे किए जाते हैं, निभाए नहीं जाते।')))
  out.push({ id: 'politics', label: c.t(bi('Politics', 'राजनीति')), tone: strongH.length >= 4 && su && ra ? 'pass' : su || ra ? 'info' : 'warn',
    text: c.f(bi('Strong lords among the 1st, 4th, 5th, 7th, 9th, 10th and 11th: {h}. The Sun {s} the career; Rahu {r}. {x}', '1, 4, 5, 7, 9, 10, 11 में बलवान स्वामी: {h}। सूर्य करियर {s}; राहु {r}। {x}'), {
      h: strongH.length ? strongH.map(c.ord).join(', ') : c.t(bi('none', 'कोई नहीं')),
      s: c.t(su ? bi('touches', 'को छूता है') : bi('does not touch', 'को नहीं छूता')),
      r: c.t(ra ? bi('is on the career or with the Sun', 'करियर पर या सूर्य के साथ') : bi('stays away', 'दूर है')),
      x: extra.join(' ') || c.t(bi('Houses first, then the Sun, then Rahu; the Moon later for the psychology.', 'पहले भाव, फिर सूर्य, फिर राहु; मनोविज्ञान के लिए चंद्र बाद में।')),
    }) })
  const nat = [5, 9, 10, 11].reduce((a, h) => a + activity(c, h), 0)
  const loc = [2, 4, 6, 12].reduce((a, h) => a + activity(c, h), 0)
  out.push({ id: 'politics-level', label: c.t(bi('National or local politics', 'राष्ट्रीय या स्थानीय राजनीति')), tone: 'info',
    text: c.f(bi('Activity on the 5th, 9th, 10th, 11th (national): {n}; on the 2nd, 4th, 6th, 12th (local): {l}. {v}', '5, 9, 10, 11 (राष्ट्रीय) पर सक्रियता: {n}; 2, 4, 6, 12 (स्थानीय) पर: {l}। {v}'), {
      n: nat, l: loc,
      v: c.t(nat > loc + 1 ? bi('The national side is more active.', 'राष्ट्रीय पक्ष अधिक सक्रिय।') : loc > nat + 1 ? bi('The local side is more active — ward, municipal and community politics.', 'स्थानीय पक्ष अधिक सक्रिय — वार्ड, नगर और समुदाय की राजनीति।') : bi('Both sides are close.', 'दोनों पक्ष बराबर।')),
    }) })
  return out
}

// ── Business: traits, client acquisition, leaks and money flow ──

function buildBusinessChecks(c: PCtx): Check[] {
  const out: Check[] = []
  const L3 = c.lordOf(3), L7 = c.lordOf(7), L10 = c.lordOf(10), L11 = c.lordOf(11)
  const yes = (v: boolean) => c.t(v ? bi('yes', 'हां') : bi('no', 'नहीं'))

  const traits: [Bi, boolean][] = [
    [bi('Mars for risk and fight', 'जोखिम और लड़ाई के लिए मंगल'), c.power('Ma') >= 5],
    [bi('a steady Moon', 'स्थिर चंद्र'), !c.moonWeak && c.power('Mo') >= 4.5],
    [bi('a strong 3rd lord (courage, skill)', 'बलवान तृतीयेश (साहस, कौशल)'), c.power(L3) >= 5],
    [bi('a malefic in the 6th (competition)', '6ठे में पाप ग्रह (प्रतियोगिता)'), c.occ(6).some((p) => MALEFIC.includes(p))],
    [bi('Mercury for strategy and trade', 'रणनीति और व्यापार के लिए बुध'), c.power('Me') >= 5],
    [bi('Saturn for the grind', 'घिसाई के लिए शनि'), c.power('Sa') >= 5],
    [bi('a strong 7th lord (the market)', 'बलवान सप्तमेश (बाज़ार)'), c.power(L7) >= 5],
  ]
  const have = traits.filter(([, v]) => v), miss = traits.filter(([, v]) => !v)
  const L3L7 = lordLink(c, 3, 7)
  const wide = [4, 5, 7, 11].filter((h) => c.power(c.lordOf(h)) >= 5).length
  out.push({ id: 'business-traits', label: c.t(bi('What a business person needs', 'व्यापारी को क्या चाहिए')), tone: have.length >= 5 ? 'pass' : have.length >= 3 ? 'info' : 'warn',
    text: c.f(bi('Present: {h}. Missing: {m}. 3rd and 7th lords {l}; {w} of the 4th, 5th, 7th and 11th lords are strong — {v}', 'मौजूद: {h}। कमी: {m}। तृतीयेश और सप्तमेश {l}; 4, 5, 7, 11 के स्वामियों में {w} बलवान — {v}'), {
      h: have.map(([b]) => c.t(b)).join(', ') || '—', m: miss.map(([b]) => c.t(b)).join(', ') || '—', l: yesNo(c, L3L7), w: wide,
      v: c.t(wide >= 3 ? bi('room for a wide risk.', 'बड़े जोखिम की गुंजाइश।') : bi('keep the risk measured.', 'जोखिम नपा-तुला रखें।')),
    }) })

  const l711 = lordLink(c, 7, 11)
  const d11 = c.g(L11)?.dignity
  const bad11 = c.afflicted(L11) || d11 === 'debilitated' || DUSTHANA.includes(c.house(L11))
  out.push({ id: 'client-acquisition', label: c.t(bi('Client acquisition (7th and 11th)', 'ग्राहक प्राप्ति (7वां और 11वां)')), tone: l711 && !bad11 ? 'pass' : l711 ? 'info' : 'warn',
    text: c.f(bi('7th lord {a} and 11th lord {b}: {l}; the 11th lord is {s}. {v}', 'सप्तमेश {a} और एकादशेश {b}: {l}; एकादशेश {s}। {v}'), {
      a: c.gName(L7), b: c.gName(L11), l: yesNo(c, l711),
      s: c.t(bad11 ? bi('troubled', 'पीड़ित') : bi('clean', 'शुद्ध')),
      v: c.t(l711 && !bad11 ? bi('Leads come and convert.', 'ग्राहक आते हैं और सौदे बनते हैं।') : l711 ? bi('Leads come, but the conversion rate stays low.', 'ग्राहक आते हैं, पर सौदे कम बनते हैं।') : bi('Client acquisition is not strong; scaling a corporate-style business is hard.', 'ग्राहक प्राप्ति प्रबल नहीं; कॉर्पोरेट शैली का व्यापार बढ़ाना कठिन।')),
    }) })

  const leak10 = c.house(L10) === 12
  const side7 = c.house(L7) === 6
  out.push({ id: 'effort-leak', label: c.t(bi('Where the effort leaks', 'प्रयास कहां बहता है')), tone: leak10 || side7 ? 'warn' : 'pass',
    text: c.f(bi('10th lord in the 12th: {a}. 7th lord in the 6th (12th from the 7th): {b}. {v}', '12वें में दशमेश: {a}। 6ठे में सप्तमेश (7वें से 12वां): {b}। {v}'), {
      a: yes(leak10), b: yes(side7),
      v: [
        leak10 ? c.t(bi('Efforts leak away — ten pitches, one conversion.', 'प्रयास बह जाते हैं — दस प्रस्ताव, एक सौदा।')) : '',
        side7 ? c.t(bi('Business alone brings loss; a side business with the job brings learning, not profit.', 'अकेला व्यापार हानि देता है; नौकरी के साथ साइड बिज़नेस सीख देता है, मुनाफ़ा नहीं।')) : '',
      ].filter(Boolean).join(' ') || c.t(bi('Neither leak is in the chart.', 'कुंडली में दोनों में से कोई रिसाव नहीं।')),
    }) })

  const l211 = lordLink(c, 2, 11)
  const lakshmi = [[1, 5], [1, 9], [5, 9]].filter(([a, b]) => lordLink(c, a!, b!)).length
  // The 7th read as a lagna: its 2nd is the 8th, its 11th is the 5th.
  const bus2 = c.power(c.lordOf(8)), bus11 = c.power(c.lordOf(5))
  const busFlow = lordLink(c, 7, 8) || lordLink(c, 7, 5)
  out.push({ id: 'income-flow', label: c.t(bi('Money flow', 'धन का प्रवाह')), tone: l211 && lakshmi >= 1 ? 'pass' : l211 || lakshmi ? 'info' : 'warn',
    text: c.f(bi('2nd–11th lords {a}; {n} of 3 links among the Lakshmi houses 1, 5, 9 (5th lord {p5}/10, 9th lord {p9}/10). The 7th read as a lagna: its 2nd lord {b2}/10, its 11th lord {b11}/10, tied to the 7th lord: {f}.', '2–11 के स्वामी {a}; लक्ष्मी भाव 1, 5, 9 में 3 में से {n} संबंध (पंचमेश {p5}/10, नवमेश {p9}/10)। 7वें को लग्न मानकर: उसका द्वितीयेश {b2}/10, एकादशेश {b11}/10, सप्तमेश से जुड़ा: {f}।'), {
      a: yesNo(c, l211), n: lakshmi, p5: c.power(c.lordOf(5)), p9: c.power(c.lordOf(9)), b2: bus2, b11: bus11, f: yes(busFlow),
    }) })
  return out
}

// ── What the 10th joins ──

function buildTenthLinks(c: PCtx): Check[] {
  const out: Check[] = []
  const pair = (id: string, a: number, b: number, en: string, hi: string, onEn: string, onHi: string, missTone: Tone = 'info') => {
    const v = lordLink(c, a, b)
    out.push({ id, label: c.t(bi(en, hi)), tone: v ? 'pass' : missTone, text: c.f(bi('{a} and {b} lords {l}. {v}', '{a} और {b} के स्वामी {l}। {v}'), { a: c.ord(a), b: c.ord(b), l: yesNo(c, v), v: v ? c.t(bi(onEn, onHi)) : c.t(bi('This thread is not woven in.', 'यह धागा बुना नहीं गया।')) }) })
  }
  pair('ten-two', 10, 2, '10th + 2nd', '10वां + 2रा', 'Earning is skill-based.', 'कमाई कौशल पर आधारित।')
  pair('ten-eleven', 10, 11, '10th + 11th', '10वां + 11वां', 'Gains come multiplied.', 'लाभ गुणा होकर आता है।')
  pair('ten-six', 10, 6, '10th + 6th', '10वां + 6ठा', 'Service and a good work capacity; loans are part of the story.', 'सेवा और अच्छी कार्य क्षमता; ऋण भी कहानी का हिस्सा।')
  pair('ten-seven', 10, 7, '10th + 7th', '10वां + 7वां', 'Business comes into the karma.', 'व्यापार कर्म में आता है।')
  pair('ten-one', 10, 1, '10th + 1st', '10वां + 1ला', 'The career chases identity.', 'करियर पहचान के पीछे भागता है।')
  pair('two-eleven', 2, 11, '2nd + 11th', '2रा + 11वां', 'A good income.', 'अच्छी आय।')
  const g = lordLink(c, 5, 10), g11 = g && (lordLink(c, 5, 11) || lordLink(c, 10, 11))
  out.push({ id: 'five-ten', label: c.t(bi('5th + 10th (+ 11th)', '5वां + 10वां (+ 11वां)')), tone: g11 ? 'pass' : g ? 'info' : 'warn',
    text: c.t(g11 ? bi('Government chances are high, and the 11th joins: a high post.', 'सरकारी अवसर अधिक, और 11वां भी जुड़ा: ऊंचा पद।') : g ? bi('Government chances are high; the 11th does not join yet.', 'सरकारी अवसर अधिक; 11वां अभी नहीं जुड़ा।') : bi('The 5th and 10th lords are apart: no government pointer from this pair.', '5वें और 10वें के स्वामी अलग: इस जोड़ी से सरकारी संकेत नहीं।')) })
  const fame = [[5, 9], [9, 10], [5, 10]].filter(([a, b]) => lordLink(c, a!, b!)).length
  out.push({ id: 'fame', label: c.t(bi('5th, 9th, 10th: fame', '5, 9, 10: प्रसिद्धि')), tone: fame === 3 ? 'pass' : fame ? 'info' : 'warn',
    text: c.f(bi('{n} of 3 links. {v}', '3 में से {n} संबंध। {v}'), { n: fame, v: c.t(fame === 3 ? bi('Fame in whatever you do — job or business.', 'जो भी करें उसमें प्रसिद्धि — नौकरी हो या व्यापार।') : fame ? bi('Partly linked: recognition within a circle.', 'आंशिक संबंध: एक दायरे में पहचान।') : bi('Fame is not the theme.', 'प्रसिद्धि विषय नहीं।')) }) })
  const sync = [[10, 6], [10, 2], [10, 11], [6, 2], [6, 11], [2, 11]].filter(([a, b]) => lordLink(c, a!, b!)).length
  out.push({ id: 'sync', label: c.t(bi('10th, 6th, 2nd, 11th in sync', '10, 6, 2, 11 का तालमेल')), tone: sync >= 3 ? 'pass' : sync >= 2 ? 'info' : 'warn',
    text: c.f(bi('{n} of 6 links among the profession, job and income houses. {v}', 'पेशा, नौकरी और आय भावों में 6 में से {n} संबंध। {v}'), { n: sync, v: c.t(sync >= 3 ? bi('They talk to each other: the direction is clear.', 'ये आपस में बात करते हैं: दिशा स्पष्ट।') : sync >= 2 ? bi('Partly in sync.', 'आंशिक तालमेल।') : bi('Out of sync: confusion about the career can last a lifetime.', 'तालमेल नहीं: करियर को लेकर उलझन जीवन भर रह सकती है।')) }) })
  return out
}

// ── Money roles: Saturn and service, commission, loans, job before business, property ──

function buildMoneyRoles(c: PCtx, at: Date): Check[] {
  const out: Check[] = []

  const satTies = [6, 8, 12].filter((h) => c.linkedHouse('Sa', h))
  const satPw = c.power('Sa')
  const satGood = !satTies.length && satPw >= 5.5
  out.push({ id: 'saturn-service', label: c.t(bi('Saturn and service', 'शनि और सेवा')), tone: satGood ? 'pass' : satTies.length && satPw < 5.5 ? 'warn' : 'info',
    text: c.f(bi('Saturn {p}/10, {t}. {v}', 'शनि {p}/10, {t}। {v}'), {
      p: satPw,
      t: satTies.length ? c.f(bi('tied to the {h}', 'जुड़े भाव: {h}'), { h: satTies.map(c.ord).join(', ') }) : c.t(bi('free of the 6th, 8th and 12th', '6, 8 और 12 से मुक्त')),
      v: c.t(satGood ? bi('A good service provider: jobs hold.', 'अच्छा सेवा देने वाला: नौकरी टिकती है।') : bi('Service is a struggle; one\'s own work or self-employment suits better.', 'सेवा में संघर्ष; अपना काम या स्वरोज़गार बेहतर।')),
    }) })

  const juMoney = [2, 11].filter((h) => c.linkedHouse('Ju', h))
  const juPw = c.power('Ju')
  out.push({ id: 'commission', label: c.t(bi('Commission income', 'कमीशन की आय')), tone: juMoney.length && juPw >= 5.5 ? 'pass' : juMoney.length ? 'info' : 'warn',
    text: c.f(bi('Jupiter, the giver of commission: {p}/10, {t}. {v}', 'कमीशन देने वाला गुरु: {p}/10, {t}। {v}'), {
      p: juPw,
      t: juMoney.length ? c.f(bi('tied to the {h}', 'जुड़े भाव: {h}'), { h: juMoney.map(c.ord).join(', ') }) : c.t(bi('not tied to the 2nd or 11th', '2रे या 11वें से नहीं जुड़ा')),
      v: c.t(juMoney.length && juPw >= 5.5 ? bi('Commission-based work pays: agency, brokerage, advisory fees.', 'कमीशन वाला काम फलता है: एजेंसी, दलाली, सलाह शुल्क।') : juMoney.length ? bi('Commission comes, but Jupiter is not strong enough to live on it.', 'कमीशन आता है, पर उस पर टिकने लायक गुरु बलवान नहीं।') : bi('Commission is not the main income.', 'कमीशन मुख्य आय नहीं।')),
    }) })

  const L6 = c.lordOf(6), L8 = c.lordOf(8)
  const six = c.occ(6).length + (c.power(L6) >= 5.5 ? 1 : 0)
  const eight = c.occ(8).length + (c.power(L8) >= 5.5 ? 1 : 0)
  const roles: string[] = []
  if (lordLink(c, 6, 10) || c.tenLink(L6)) roles.push(c.t(bi('loan advisor (the 6th)', 'ऋण सलाहकार (6ठा)')))
  if (c.linkedHouse('Ju', 8)) roles.push(c.t(bi('bank, insurance or loan agent (the 8th with Jupiter)', 'बैंक, बीमा या ऋण एजेंट (गुरु के साथ 8वां)')))
  if (six && eight && (c.linkedHouse('Sa', 6) || c.linkedHouse('Sa', 8))) roles.push(c.t(bi('loan manager (the 6th, 8th and Saturn)', 'ऋण प्रबंधक (6ठा, 8वां और शनि)')))
  out.push({ id: 'loans', label: c.t(bi('Loans: taken and given', 'ऋण: लेना और देना')), tone: roles.length >= 2 ? 'pass' : 'info',
    text: c.f(bi('6th (loans taken): {a}. 8th (others\' money, loans given): {b}. Roles: {r}.', '6ठा (लिया ऋण): {a}। 8वां (दूसरों का धन, दिया ऋण): {b}। भूमिकाएं: {r}।'), {
      a: c.t(six >= 2 ? bi('active — borrowing comes easily', 'सक्रिय — ऋण आसानी से मिलता है') : six ? bi('some', 'कुछ') : bi('quiet', 'शांत')),
      b: c.t(eight >= 2 ? bi('strong — money of others flows through; bankers in good posts have this', 'बलवान — दूसरों का धन हाथ से गुज़रता है; अच्छे पद वाले बैंकरों में यही') : eight ? bi('some', 'कुछ') : bi('quiet', 'शांत')),
      r: roles.join('; ') || '—',
    }) })

  const score = (h: number) => c.occ(h).length + c.power(c.lordOf(h)) / 2
  const s6 = r1(score(6)), s7 = r1(score(7))
  const dashaOf = (h: number) => [c.md, c.ad].some((n) => !!n && (n.lord === c.lordOf(h) || c.house(n.lord) === h))
  const d6 = dashaOf(6), d7 = dashaOf(7)
  const next7 = upcoming(c, c.lordOf(7), at, 1)
  out.push({ id: 'job-first', label: c.t(bi('Job first or business now', 'पहले नौकरी या अभी व्यापार')), tone: s7 >= s6 && d7 ? 'pass' : 'info',
    text: c.f(bi('6th {a}, 7th {b}. {v}{n}', '6ठा {a}, 7वां {b}। {v}{n}'), {
      a: s6, b: s7,
      v: c.t(s6 > s7 && d6 ? bi('The 6th is stronger and its period runs: do a job first and start the business later.', '6ठा बलवान है और उसकी दशा चल रही है: पहले नौकरी, व्यापार बाद में।')
        : s7 >= s6 && d7 ? bi('The 7th is stronger and its period runs: a business can run now.', '7वां बलवान है और उसकी दशा चल रही है: अभी व्यापार चल सकता है।')
          : s6 > s7 ? bi('The 6th is stronger: a job suits; a business when a 7th-house period comes.', '6ठा बलवान: नौकरी उपयुक्त; व्यापार 7वें भाव की दशा आने पर।')
            : bi('The 7th is stronger: business suits, best started in a 7th-house period.', '7वां बलवान: व्यापार उपयुक्त, 7वें भाव की दशा में शुरू करना सबसे अच्छा।')),
      n: next7.length ? c.f(bi(' 7th-lord periods: {p}.', ' सप्तमेश की दशाएं: {p}।'), { p: next7.join('; ') }) : '',
    }) })

  const ma = c.power('Ma'), me = c.power('Me'), sa = c.power('Sa')
  const deal = ma >= 5 && me >= 5
  out.push({ id: 'property-deal', label: c.t(bi('Property dealing and construction', 'प्रॉपर्टी सौदा और निर्माण')), tone: deal && sa >= 5 ? 'pass' : deal ? 'info' : 'warn',
    text: c.f(bi('Mars {a}, Mercury {b}, Saturn {s}. {v}', 'मंगल {a}, बुध {b}, शनि {s}। {v}'), {
      a: ma, b: me, s: sa,
      v: c.t(deal && sa >= 5 ? bi('Dealing and construction both.', 'सौदा और निर्माण दोनों।') : deal ? bi('Dealing and brokerage only — Saturn is too weak for construction.', 'केवल सौदा और दलाली — निर्माण के लिए शनि कमज़ोर।') : bi('Mars and Mercury are not both good: property dealing is not a strong line.', 'मंगल और बुध दोनों अच्छे नहीं: प्रॉपर्टी का सौदा प्रबल राह नहीं।')),
    }) })
  return out
}

// ── Nakshatras: the 10th lord (blueprint), the Moon (satisfaction), Rahu (the unconventional) ──

const navSignOf = (lon: number) => (Math.floor((((lon % 360) + 360) % 360) / (30 / 9)) % 12) + 1

function nakRead(c: PCtx, id: NakRead['id'], planet: GrahaId, role: string): NakRead | null {
  const g = c.g(planet)
  if (!g) return null
  const n = g.nakshatraIndex
  const k = NAK_CAREER[n]!
  const gana = GANA_INFO[NAK_GANA[n]!]
  const nav = navSignOf(g.lonSidereal)
  const deb = (['Ra', 'Ke'].includes(planet) ? dignityIn(planet, g.rashi) : g.dignity) === 'debilitated'
  const h = c.house(planet)
  return {
    id, role, planet: c.gName(planet), nakshatra: c.nakName(n), lord: c.gName(nakLordOf(n)),
    pada: g.pada || Math.floor(((((g.lonSidereal % 360) + 360) % 360) % (360 / 27)) / (360 / 108)) + 1,
    padaSign: c.signName(nav), gana: c.t(gana.name), group: k.group ? c.t(NAK_GROUP_INFO[k.group].name) : '—',
    core: c.t(k.core), style: c.t(k.style), power: c.t(k.power), fields: c.t(k.fields), padaStyle: c.t(PADA_STYLE[nav]!),
    pitfall: c.f(bi('The {g} trap: {p}. Remedy: {f}.', '{g} गण का जाल: {p}। उपाय: {f}।'), { g: c.t(gana.name), p: c.t(gana.pitfall), f: c.t(gana.fix) }),
    special: PLANET_NAK.filter((x) => x.planet === planet && x.nak === n).map((x) => c.t(x.text)),
    caution: deb ? c.t([6, 11].includes(h)
      ? bi('Debilitated in the 6th or 11th: the energy turns into heavy competition — tire out or cross over.', '6ठे या 11वें में नीच: ऊर्जा भारी प्रतिस्पर्धा बनती है — थक जाएं या पार कर जाएं।')
      : bi('Debilitated: the nakshatra\'s energy runs on its other side.', 'नीच: नक्षत्र की ऊर्जा उलटी ओर चलती है।')) : '',
  }
}

function buildNakshatras(c: PCtx): NakLayer {
  const L10 = c.lordOf(10)
  const reads: NakRead[] = []
  const push = (r: NakRead | null) => { if (r) reads.push(r) }
  push(nakRead(c, 'tenth', L10, c.t(bi('The career blueprint (10th lord)', 'करियर का खाका (दशमेश)'))))
  push(nakRead(c, 'moon', 'Mo', c.t(bi('Satisfaction and passion (Moon)', 'संतोष और जुनून (चंद्र)'))))
  push(nakRead(c, 'rahu', 'Ra', c.t(bi('Sudden rise or fall, the unconventional (Rahu)', 'अचानक उत्थान या पतन, अपरंपरागत (राहु)'))))
  const LORD_HOUSES = [1, 5, 6, 9, 10]
  const strongest = [...new Set(LORD_HOUSES.map((h) => c.lordOf(h)))].sort((a, b) => c.power(b) - c.power(a))[0]
  if (strongest && strongest !== L10 && strongest !== 'Mo') {
    const hs = LORD_HOUSES.filter((h) => c.lordOf(h) === strongest)
    push(nakRead(c, 'strong', strongest, c.f(bi('The strongest of the 1st, 5th, 6th, 9th and 10th lords ({h} lord)', '1, 5, 6, 9 और 10 के स्वामियों में सबसे बलवान ({h} का स्वामी)'), { h: hs.map(c.ord).join(', ') })))
  }

  const three = (['tenth', 'moon', 'rahu'] as const).map((id) => reads.find((r) => r.id === id)).filter((r): r is NakRead => !!r)
  const naks = three.map((r) => c.g(r.id === 'tenth' ? L10 : r.id === 'moon' ? 'Mo' : 'Ra')!.nakshatraIndex)
  const count = <T,>(xs: T[]) => { const m = new Map<T, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1])[0] }
  const grp = count(naks.map((n) => NAK_CAREER[n]!.group).filter((g): g is NonNullable<typeof g> => !!g))
  const gan = count(naks.map((n) => NAK_GANA[n]!))
  const sharedGroup = grp && grp[1] >= 2 ? grp : null
  const sharedGana = gan && gan[1] >= 2 ? gan : null
  const meet: Check = {
    id: 'nak-meet', label: c.t(bi('Where the three meet', 'जहां तीनों मिलते हैं')), tone: sharedGroup ? 'pass' : 'info',
    text: c.f(bi('{a} {b} Read together: {f}.', '{a} {b} साथ पढ़ें: {f}।'), {
      a: sharedGroup ? c.f(bi('{n} of the three are {g}: {r}.', 'तीन में से {n} {g}: {r}।'), { n: sharedGroup[1], g: c.t(NAK_GROUP_INFO[sharedGroup[0]].name), r: c.t(NAK_GROUP_INFO[sharedGroup[0]].role) }) : c.t(bi('No group repeats.', 'कोई समूह नहीं दोहराता।')),
      b: sharedGana ? c.f(bi('{n} share the {g} gana ({t}).', '{n} का गण {g} ({t})।'), { n: sharedGana[1], g: c.t(GANA_INFO[sharedGana[0]].name), t: c.t(GANA_INFO[sharedGana[0]].theme) }) : c.t(bi('Each comes from a different gana.', 'हर एक अलग गण से।')),
      f: three.map((r) => `${r.planet} (${r.nakshatra}): ${r.fields}`).join(' · '),
    }),
  }

  const specials = NINE.flatMap((p) => PLANET_NAK.filter((x) => x.planet === p && x.nak === c.g(p)?.nakshatraIndex).map((x) => c.t(x.text)))
  const table = NAK_CAREER.map((k, i) => ({
    n: i + 1, name: c.nakName(i), lord: c.gName(nakLordOf(i)), gana: c.t(GANA_INFO[NAK_GANA[i]!].name),
    group: k.group ? c.t(NAK_GROUP_INFO[k.group].name) : '—', core: c.t(k.core), style: c.t(k.style), fields: c.t(k.fields),
    here: NINE.filter((p) => c.g(p)?.nakshatraIndex === i).map(c.gName),
  }))
  return { reads, meet, specials, table }
}

// ── Profession recipes ──

function recipeScore(c: PCtx, r: (typeof RECIPES)[number]) {
    let score = 0, max = 0
    const got: string[] = [], miss: string[] = []
    for (const p of r.parts) {
      max += p.weight
      let hit = 0
      if (p.link) {
        hit = lordLink(c, p.link[0], p.link[1]) ? 1 : 0
      } else if (p.planet) {
        if (!c.g(p.planet)) continue
        const placed = (!p.houses || p.houses.some((h) => c.linkedHouse(p.planet!, h)))
          && (!p.with || c.rashi(p.planet) === c.rashi(p.with) || c.linked(p.planet, p.with))
        if (placed) hit = c.power(p.planet) >= 4.5 ? 1 : 0.5
      } else if (p.signs) {
        const hs = p.houses ?? [10]
        const signs = [...hs.map((h) => c.signOfHouse(h)), ...(hs.includes(10) ? [c.rashi(c.lordOf(10))] : [])]
        if (signs.some((s) => p.signs!.includes(s))) hit = 1
      }
      score += hit * p.weight
      ;(hit ? got : miss).push(c.t(p.why) + (hit === 0.5 ? c.t(bi(' (weak)', ' (कमज़ोर)')) : ''))
    }
    return { pct: max ? score / max : 0, got, miss }
}

function buildRecipes(c: PCtx): Check[] {
  return RECIPES.map((r) => {
    const { pct, got, miss } = recipeScore(c, r)
    return {
      id: `recipe-${r.id}`, label: c.t(r.name), tone: (pct >= 0.7 ? 'pass' : pct >= 0.45 ? 'info' : 'warn') as Tone,
      text: c.f(bi('{p}% of the demand. Has: {g}. Lacks: {m}. {n}', 'मांग का {p}%। है: {g}। कमी: {m}। {n}'), { p: Math.round(pct * 100), g: got.join('; ') || '—', m: miss.join('; ') || '—', n: c.t(r.note) }),
    }
  })
}

// ── Likely professions: every signal of the lab, pooled by field ──

type Family = 'tech' | 'media' | 'finance' | 'business' | 'government' | 'law' | 'medicine' | 'engineering' | 'defence'
  | 'teaching' | 'arts' | 'hospitality' | 'research' | 'dharma' | 'land' | 'travel'

const FAMILY: Record<Family, { name: Bi; examples: Bi }> = {
  tech: { name: bi('Technology and software', 'तकनीक और सॉफ्टवेयर'), examples: bi('software, AI, data, digital marketing, cyber work', 'सॉफ्टवेयर, एआई, डेटा, डिजिटल मार्केटिंग, साइबर कार्य') },
  media: { name: bi('Media, writing and communication', 'मीडिया, लेखन और संचार'), examples: bi('journalism, content, publishing, advertising, public speaking', 'पत्रकारिता, कंटेंट, प्रकाशन, विज्ञापन, सार्वजनिक वक्तव्य') },
  finance: { name: bi('Finance, banking and accounts', 'वित्त, बैंकिंग और लेखा'), examples: bi('banking, accounts, audit, tax, insurance, the share market', 'बैंकिंग, लेखा, ऑडिट, कर, बीमा, शेयर बाज़ार') },
  business: { name: bi('Business, trade and sales', 'व्यापार, वाणिज्य और बिक्री'), examples: bi('own business, trading, sales, import-export, startups', 'अपना व्यापार, ट्रेडिंग, बिक्री, आयात-निर्यात, स्टार्टअप') },
  government: { name: bi('Government, administration and politics', 'सरकार, प्रशासन और राजनीति'), examples: bi('civil services, public sector, management, politics', 'सिविल सेवा, सरकारी क्षेत्र, प्रबंधन, राजनीति') },
  law: { name: bi('Law and judiciary', 'कानून और न्याय'), examples: bi('advocate, legal advisor, judiciary, compliance', 'वकील, कानूनी सलाहकार, न्यायपालिका, अनुपालन') },
  medicine: { name: bi('Medicine and healing', 'चिकित्सा और उपचार'), examples: bi('doctor, surgeon, nursing, pharmacy, ayurveda, therapy', 'डॉक्टर, सर्जन, नर्सिंग, फार्मेसी, आयुर्वेद, थेरेपी') },
  engineering: { name: bi('Engineering and technical work', 'इंजीनियरिंग और तकनीकी काम'), examples: bi('engineering, machinery, architecture, mining, repair', 'इंजीनियरिंग, मशीनरी, वास्तुकला, खनन, मरम्मत') },
  defence: { name: bi('Defence, police and security', 'रक्षा, पुलिस और सुरक्षा'), examples: bi('army, police, paramilitary, security, fire services', 'सेना, पुलिस, अर्धसैनिक बल, सुरक्षा, अग्निशमन') },
  teaching: { name: bi('Teaching, advisory and consulting', 'अध्यापन, परामर्श और सलाह'), examples: bi('teacher, professor, counsellor, consultant, trainer', 'शिक्षक, प्रोफेसर, परामर्शदाता, सलाहकार, प्रशिक्षक') },
  arts: { name: bi('Arts, entertainment and design', 'कला, मनोरंजन और डिज़ाइन'), examples: bi('film, music, fashion, design, performance', 'फिल्म, संगीत, फैशन, डिज़ाइन, प्रदर्शन') },
  hospitality: { name: bi('Food, hospitality and care', 'भोजन, आतिथ्य और देखभाल'), examples: bi('hotels, restaurants, food business, caregiving', 'होटल, रेस्तरां, भोजन व्यापार, देखभाल') },
  research: { name: bi('Research, investigation and occult', 'शोध, जांच और गूढ़ विद्या'), examples: bi('research, analysis, intelligence, astrology, forensics', 'शोध, विश्लेषण, गुप्तचर कार्य, ज्योतिष, फॉरेंसिक') },
  dharma: { name: bi('Dharma, spirituality and social service', 'धर्म, अध्यात्म और समाज सेवा'), examples: bi('priest, scripture, temple, NGO, social service', 'पुरोहित, कथा, मंदिर, स्वयंसेवी संस्था, समाज सेवा') },
  land: { name: bi('Land, construction and property', 'भूमि, निर्माण और संपत्ति'), examples: bi('real estate, construction, farming, property dealing', 'रियल एस्टेट, निर्माण, खेती, संपत्ति का कारोबार') },
  travel: { name: bi('Travel, aviation and work abroad', 'यात्रा, विमानन और विदेश में काम'), examples: bi('aviation, shipping, tourism, a foreign posting', 'विमानन, जहाज़रानी, पर्यटन, विदेश में नियुक्ति') },
}

const PLANET_FAM: Record<string, Family[]> = {
  Su: ['government', 'medicine'], Mo: ['hospitality', 'medicine', 'arts'], Ma: ['defence', 'engineering', 'land'],
  Me: ['media', 'finance', 'business', 'tech'], Ju: ['teaching', 'finance', 'law', 'dharma'], Ve: ['arts', 'hospitality', 'business'],
  Sa: ['engineering', 'land', 'law'], Ra: ['tech', 'travel', 'research'], Ke: ['research', 'dharma'],
}
const HOUSE_FAM: Record<number, Family[]> = {
  1: ['business'], 2: ['finance', 'hospitality'], 3: ['media', 'business'], 4: ['land', 'teaching', 'government'], 5: ['teaching', 'arts', 'finance'],
  6: ['medicine', 'law', 'government'], 7: ['business', 'law'], 8: ['research', 'finance'], 9: ['law', 'teaching', 'dharma', 'travel'],
  10: ['government'], 11: ['finance', 'business'], 12: ['travel', 'medicine', 'dharma'],
}
const COMBO_FAM: Record<ComboGroup, Family[]> = {
  tech: ['tech'], media: ['media', 'arts'], business: ['business', 'finance'], authority: ['government'],
  healing: ['medicine', 'dharma'], technical: ['engineering'], medical: ['medicine'],
}
const NAKGROUP_FAM: Record<NakGroup, Family[]> = {
  starter: ['business', 'medicine'], builder: ['finance', 'government', 'land'], analyser: ['research', 'business', 'arts'],
  destroyer: ['tech', 'research'], controller: ['government', 'research'], networker: ['business', 'government'],
  performer: ['arts', 'media'], strategist: ['government', 'teaching'], listener: ['media', 'teaching'],
}
const RECIPE_FAM: Record<string, Family[]> = {
  pilot: ['travel', 'defence'], 'cabin-crew': ['travel', 'hospitality'], chef: ['hospitality'], priest: ['dharma'],
  purohit: ['dharma'], seva: ['dharma'], astrologer: ['research', 'dharma'], vet: ['medicine'],
}
const SECTOR_FAM: Record<string, Family[]> = {
  medical: ['medicine'], government: ['government'], uniform: ['defence'], discipline: ['defence', 'government'],
  journalism: ['media'], it: ['tech'], guidance: ['finance', 'teaching'], moon: ['hospitality'],
}

export interface ProfessionPick {
  id: Family
  name: string
  /** 0–100, relative to the strongest field in this chart. */
  score: number
  level: 'strong' | 'likely' | 'possible'
  examples: string
  /** The signals behind it, strongest first. */
  why: string[]
}

export interface ProfessionVerdict { picks: ProfessionPick[]; mode: string; note: string }

function buildProfessions(c: PCtx, planets: PlanetRow[], combos: ComboHit[], sectors: Check[], workMode: WorkMode): ProfessionVerdict {
  const pts = new Map<Family, number>()
  const why = new Map<Family, { w: number; text: string }[]>()
  const give = (fams: Family[], w: number, text: string) => fams.forEach((f, i) => {
    const x = w * (i === 0 ? 1 : 0.6)
    pts.set(f, (pts.get(f) ?? 0) + x)
    why.set(f, [...(why.get(f) ?? []), { w: x, text }])
  })
  const L10 = c.lordOf(10)

  // The 10th lord, planets in the 10th and the dominant role: the skill.
  give(PLANET_FAM[L10] ?? [], 3, c.f(bi('10th lord {p}', 'दशमेश {p}'), { p: c.gName(L10) }))
  for (const p of c.occ(10)) give(PLANET_FAM[p] ?? [], 2.5, c.f(bi('{p} in the 10th', '10वें में {p}'), { p: c.gName(p) }))
  const top = [...planets].sort((a, b) => a.rank - b.rank)[0]
  if (top) give(PLANET_FAM[top.id] ?? [], 2, c.f(bi('dominant planet {p}', 'प्रमुख ग्रह {p}'), { p: top.name }))
  // Where the 10th lord sits: the field.
  give(HOUSE_FAM[c.house(L10)] ?? [], 2, c.f(bi('10th lord in the {h}', 'दशमेश {h} भाव में'), { h: c.ord(c.house(L10)) }))
  // Nakshatras: about 70% of the profession.
  const nakW: [string, number, Bi][] = [[L10, 2.5, bi('10th lord', 'दशमेश')], ['Mo', 1.5, bi('Moon', 'चंद्र')], ['Ra', 1.5, bi('Rahu', 'राहु')]]
  for (const [id, w, who] of nakW) {
    const n = c.g(id)?.nakshatraIndex
    const grp = n == null ? null : NAK_CAREER[n]?.group
    if (n != null && grp) give(NAKGROUP_FAM[grp], w, c.f(bi('{w} in {n} ({g})', '{w} {n} में ({g})'), { w: c.t(who), n: c.nakName(n), g: c.t(NAK_GROUP_INFO[grp].name) }))
  }
  // Combinations.
  for (const h of combos) {
    const def = COMBOS.find((x) => x.id === h.id)
    if (!def) continue
    const w = ({ strong: 3, moderate: 2, weak: 1 } as const)[h.level] * (h.careerLink ? 1 : 0.5) + (h.inD10 ? 0.5 : 0)
    give(COMBO_FAM[def.group], w, `${h.planets.join(' + ')}: ${h.fields}`)
  }
  // Profession recipes.
  for (const r of RECIPES) {
    const { pct } = recipeScore(c, r)
    if (pct >= 0.45) give(RECIPE_FAM[r.id] ?? [], pct * 4, c.f(bi('{n} recipe {p}%', '{n} का नुस्खा {p}%'), { n: c.t(r.name), p: Math.round(pct * 100) }))
  }
  // Sectors by base planet.
  for (const s of sectors) {
    const id = s.id.replace('sector-', '')
    if (s.tone === 'pass' || s.tone === 'info') give(SECTOR_FAM[id] ?? [], s.tone === 'pass' ? 2 : 1, s.label)
  }
  // D10: planets on the D10 lagna or 10th.
  for (const p of NINE) {
    const d = c.d10(p)
    if (d && (d.house === 10 || d.house === 1)) give(PLANET_FAM[p] ?? [], 1, c.f(bi('{p} in the D10 {h}', 'डी10 के {h} भाव में {p}'), { p: c.gName(p), h: c.ord(d.house) }))
  }

  const ranked = [...pts.entries()].sort((a, b) => b[1] - a[1])
  const max = ranked[0]?.[1] ?? 1
  const picks: ProfessionPick[] = ranked.slice(0, 6).map(([id, v]) => {
    const score = Math.round((v / max) * 100)
    const reasons = (why.get(id) ?? []).sort((a, b) => b.w - a.w).map((x) => x.text)
    return { id, name: c.t(FAMILY[id].name), score, level: score >= 75 ? 'strong' : score >= 50 ? 'likely' : 'possible', examples: c.t(FAMILY[id].examples), why: [...new Set(reasons)].slice(0, 5) }
  })
  return {
    picks,
    mode: workMode.verdictText,
    note: c.t(bi('A field, not a job title: the planet gives the skill, the nakshatra the behaviour, the house the field. Confirm with the D10 and the running dasha.', 'यह क्षेत्र है, पद नहीं: ग्रह कौशल देता है, नक्षत्र व्यवहार, भाव क्षेत्र। डी10 और चल रही दशा से पुष्टि करें।')),
  }
}

// ── Three pillars: planet (what), house (where), sign (how) ──

function buildPillars(c: PCtx, planets: PlanetRow[]): Pillar[] {
  const L1 = c.lordOf(1), L10 = c.lordOf(10)
  const top = [...planets].sort((a, b) => a.rank - b.rank)[0]?.id
  const picks: [string, Bi][] = [[L10, bi('10th lord', 'दशमेश')], ...c.occ(10).map((p): [string, Bi] => [p, bi('in the 10th', '10वें में')]), [L1, bi('lagna lord', 'लग्नेश')]]
  if (top) picks.push([top, bi('dominant role', 'प्रमुख भूमिका')])
  const seen = new Map<string, string[]>()
  for (const [id, why] of picks) if (c.g(id)) seen.set(id, [...(seen.get(id) ?? []), c.t(why)])
  return [...seen.entries()].map(([id, why]) => {
    const h = c.house(id), s = c.rashi(id)
    const w = PLANET_WORK[id as GrahaId]
    const nodes = !['Ra', 'Ke'].includes(id) && (c.conj(id, 'Ra') || c.conj(id, 'Ke'))
    return {
      id, name: c.gName(id), why: [...new Set(why)].join(', '),
      skill: c.t(w.skill), house: h, field: c.t(HOUSE_FIELD[h]!), signName: c.signName(s),
      how: `${c.t(SIGN_INCOME[s]!)}; ${c.t(SIGN_STYLE[s]!)}`,
      work: c.t(w.work), study: c.t(w.study),
      note: nodes ? c.t(bi('On the Rahu–Ketu axis: the energy is distorted or the results amplified.', 'राहु-केतु अक्ष पर: ऊर्जा विकृत या परिणाम बढ़े हुए।')) : '',
    }
  })
}

// ── Ashtakavarga rules for the career ──

function buildSavRules(c: PCtx): Check[] {
  if (!c.chart.ashtakavarga) return []
  const s = (h: number) => sav(c, h) ?? 0
  const s6 = s(6), s7 = s(7), s10 = s(10), s11 = s(11)
  const out: Check[] = []
  out.push({ id: 'work-pay', label: c.t(bi('Work against pay (10th vs 11th)', 'काम बनाम वेतन (10वां बनाम 11वां)')), tone: s11 >= s10 ? 'pass' : 'warn',
    text: c.f(bi('10th {a}, 11th {b}. {v}', '10वां {a}, 11वां {b}। {v}'), { a: s10, b: s11, v: c.t(s11 > s10 ? bi('You earn more than the work you put in.', 'जितना काम उससे अधिक कमाई।') : s11 < s10 ? bi('The income does not match the work.', 'काम के अनुसार आय नहीं मिलती।') : bi('Work and pay are level.', 'काम और वेतन बराबर।')) }) })
  out.push({ id: 'sixth-points', label: c.t(bi('The 6th: at least 24', '6ठा: कम से कम 24')), tone: s6 >= 24 ? 'pass' : 'warn',
    text: c.f(bi('The 6th has {n}. {v}', '6ठे में {n}। {v}'), { n: s6, v: c.t(s6 >= 40 ? bi('Forty or more is too good.', 'चालीस या अधिक बहुत अच्छा।') : s6 >= 24 ? bi('Enough for service and competition.', 'सेवा और प्रतियोगिता के लिए पर्याप्त।') : bi('Below the minimum: competition and service strain.', 'न्यूनतम से कम: प्रतियोगिता और सेवा में दबाव।')) }) })
  const S = 28
  const v = s10 >= S && s6 >= S && s7 >= S ? bi('10th, 6th and 7th all strong: a job and a business can run together.', '10, 6 और 7 सब बलवान: नौकरी और व्यापार साथ चल सकते हैं।')
    : s10 >= S && s6 >= S ? bi('10th and 6th strong: a job cannot be avoided.', '10वां और 6ठा बलवान: नौकरी से बच नहीं सकते।')
      : s10 >= S && s7 >= S ? bi('10th and 7th strong: business comes.', '10वां और 7वां बलवान: व्यापार आता है।')
        : bi('Neither pair crosses 28: read job and business from the lords.', 'कोई जोड़ी 28 पार नहीं: नौकरी और व्यापार स्वामियों से पढ़ें।')
  out.push({ id: 'job-business-points', label: c.t(bi('Job or business by points', 'अंकों से नौकरी या व्यापार')), tone: s10 >= S ? 'pass' : 'info',
    text: c.f(bi('10th {a}, 6th {b}, 7th {d}. {v}', '10वां {a}, 6ठा {b}, 7वां {d}। {v}'), { a: s10, b: s6, d: s7, v: c.t(v) }) })
  return out
}

// ── Hierarchy (bottom → middle → top) ──

function sav(c: PCtx, h: number) { return c.chart.ashtakavarga?.sav?.[c.signOfHouse(h) - 1] ?? null }

function buildHierarchy(c: PCtx): { checks: Check[]; stage: string } {
  const L10 = c.lordOf(10), L11 = c.lordOf(11), L2 = c.lordOf(2)
  const d10l = c.g(L10)
  const dp = d10l ? DIG_PTS[['Ra', 'Ke'].includes(L10) ? dignityIn(L10, d10l.rashi) : d10l.dignity] ?? 0.5 : 0.5
  const checks: Check[] = []
  checks.push({ id: 'dignity', label: c.t(bi('10th lord dignity', 'दशमेश की गरिमा')), tone: dp >= 1 ? 'pass' : dp >= 0.5 ? 'warn' : 'fail', text: c.f(bi('{p} is {d}.', '{p} {d} है।'), { p: c.gName(L10), d: digText(c, L10) }) })
  const bb = c.chart.bhavaBala?.houses?.[10]
  const s10 = sav(c, 10)
  const strong10 = bb?.isStrong || (s10 != null && s10 >= 28)
  checks.push({ id: 'tenth', label: c.t(bi('Strength of the 10th', '10वें का बल')), tone: strong10 ? 'pass' : s10 != null && s10 >= 25 ? 'warn' : 'fail',
    text: c.f(bi('Bhava bala {r} rupas; {s} ashtakavarga bindus.', 'भाव बल {r} रूप; {s} अष्टकवर्ग बिंदु।'), { r: bb ? r2(bb.totalRupa) : '—', s: s10 ?? '—' }) })
  const saAff = c.afflicted('Sa')
  checks.push({ id: 'saturn', label: c.t(bi('Saturn: career stability', 'शनि: करियर स्थिरता')), tone: saAff ? 'fail' : c.power('Sa') >= 6 ? 'pass' : 'warn',
    text: c.f(bi('Strength {w}/10{a}.', 'बल {w}/10{a}।'), { w: c.power('Sa'), a: saAff ? c.t(bi('; afflicted — changes before stability', '; पीड़ित — स्थिरता से पहले बदलाव')) : '' }) })
  const lords = [c.md?.lord, c.ad?.lord].filter(Boolean) as string[]
  const sup = lords.filter((l) => l === L10 || c.tenLink(l))
  checks.push({ id: 'dasha', label: c.t(bi('Dasha support', 'दशा का साथ')), tone: sup.length === 2 ? 'pass' : sup.length ? 'warn' : 'fail',
    text: lords.length ? c.f(bi('{s} of the running periods ({p}) touch the 10th.', 'चल रही दशाओं ({p}) में से {s} 10वें को छूती हैं।'), { s: sup.length, p: lords.map(c.gName).join(' / ') }) : '—' })
  const al11 = L11 === L10 || c.linked(L11, L10) || c.linked(L11, 'Sa') || c.linked(L11, L2) || [10, 2].includes(c.house(L11))
  checks.push({ id: 'eleventh', label: c.t(bi('11th aligned with 10th, Saturn or 2nd', '11वां 10वें, शनि या 2रे से मेल में')), tone: al11 && c.power(L11) >= 5 ? 'pass' : al11 ? 'warn' : 'fail',
    text: c.f(bi('11th lord {p} in the {h}, strength {w}/10.', '11वें का स्वामी {p} {h} भाव में, बल {w}/10।'), { p: c.gName(L11), h: c.ord(c.house(L11)), w: c.power(L11) }) })
  const pass = checks.filter((x) => x.tone === 'pass').length
  const stage = c.t(pass >= 4
    ? bi('The middle-to-top climb is supported: dignity, house, Saturn, dasha and gains line up.', 'बीच से शीर्ष की चढ़ाई समर्थित: गरिमा, भाव, शनि, दशा और लाभ मेल में।')
    : pass >= 2 ? bi('Bottom to middle comes easily; the top needs the right dasha and strong networking.', 'नीचे से बीच तक आसानी से; शीर्ष के लिए सही दशा और मज़बूत नेटवर्किंग चाहिए।')
      : bi('Growth stays in the middle band unless a supporting dasha arrives; effort and skill decide the rest.', 'सहायक दशा आए बिना वृद्धि बीच के स्तर पर; बाकी प्रयास और कौशल तय करते हैं।'))
  return { checks, stage }
}

// ── Invisible indicators ──

function buildIndicators(c: PCtx, planets: PlanetRow[]): Check[] {
  const out: Check[] = []
  const moonOk = !c.moonWeak && !c.afflicted('Mo')
  out.push({ id: 'moon', label: c.t(bi('Moon: satisfaction', 'चंद्र: संतोष')), tone: moonOk && c.power('Mo') >= 5 ? 'pass' : moonOk ? 'info' : 'warn',
    text: c.t(moonOk ? bi('The mind can enjoy the work.', 'मन काम का आनंद ले सकता है।') : bi('A weak or troubled Moon: money may come, satisfaction lags.', 'कमज़ोर या पीड़ित चंद्र: पैसा आ सकता है, संतोष पीछे।')) })
  const top = [...planets].sort((a, b) => a.rank - b.rank)
  const saTop3 = top.slice(0, 3).some((p) => p.id === 'Sa')
  const satNotes: string[] = []
  if (c.afflicted('Sa')) satNotes.push(c.t(bi('afflicted — job changes even without a 10th link', 'पीड़ित — 10वें से जुड़े बिना भी नौकरी बदलाव')))
  else if (c.power('Sa') >= 6.5) satNotes.push(c.t(bi('strong — long tenure in one field', 'बलवान — एक क्षेत्र में लंबा कार्यकाल')))
  if (saTop3) satNotes.push(c.t(bi('dominant — success after 35', 'प्रमुख — 35 के बाद सफलता')))
  if (KENDRA.includes(c.house('Sa'))) satNotes.push(c.t(bi('in a kendra — a sudden rise after 50', 'केंद्र में — 50 के बाद अचानक उत्थान')))
  out.push({ id: 'saturn', label: c.t(bi('Saturn: duration', 'शनि: अवधि')), tone: c.afflicted('Sa') ? 'warn' : 'info', text: satNotes.join('; ') || c.t(bi('average — read with the dasha', 'सामान्य — दशा के साथ पढ़ें')) })
  const strongest = [...planets].sort((a, b) => b.power - a.power)[0]
  if (strongest) {
    const active = [c.md?.lord, c.ad?.lord].includes(strongest.id)
    out.push({ id: 'parallel', label: c.t(bi('Strongest planet: parallel profession', 'सबसे बलवान ग्रह: समानांतर पेशा')), tone: active ? 'pass' : 'info',
      text: c.f(bi('{p} ({w}/10) gives {x}; {a}.', '{p} ({w}/10) देता है {x}; {a}।'), { p: strongest.name, w: strongest.power, x: c.t(PLANET_ROLE[strongest.id].parallel), a: c.t(active ? bi('active in the running dasha now', 'अभी चल रही दशा में सक्रिय') : bi('it switches on in its own dasha', 'अपनी दशा में सक्रिय होगा')) }) })
  }
  // Rahu across the career systems
  const A = c.chart.arudhas
  const raSign = c.rashi('Ra')
  const sys: string[] = []
  if (c.house('Ra') === 10) sys.push(c.t(bi('in the 10th', '10वें में')))
  if (c.aspects('Ra', c.signOfHouse(10))) sys.push(c.t(bi('aspects the 10th', '10वें पर दृष्टि')))
  if (c.conj('Ra', c.lordOf(10))) sys.push(c.t(bi('with the 10th lord', 'दशमेश के साथ')))
  if (c.conj('Ra', 'Su')) sys.push(c.t(bi('with the Sun', 'सूर्य के साथ')))
  if (c.conj('Ra', 'Sa')) sys.push(c.t(bi('with Saturn', 'शनि के साथ')))
  if (c.conj('Ra', c.lordOf(1))) sys.push(c.t(bi('with the lagna lord', 'लग्नेश के साथ')))
  const dRa = c.d10('Ra')
  if (dRa && (dRa.house === 1 || dRa.house === 10)) sys.push(c.t(bi('D10 lagna or 10th', 'डी10 लग्न या 10वां')))
  if (A?.AL === raSign) sys.push(c.t(bi('on the arudha lagna', 'आरूढ़ लग्न पर')))
  if (A?.A10 === raSign) sys.push(c.t(bi('on the A10', 'ए10 पर')))
  out.push({ id: 'rahu', label: c.t(bi('Rahu across the career systems', 'करियर तंत्रों में राहु')), tone: sys.length >= 4 ? 'pass' : sys.length >= 2 ? 'info' : 'warn',
    text: c.f(bi('{n} systems: {s}. {v}', '{n} तंत्र: {s}। {v}'), { n: sys.length, s: sys.join(', ') || '—', v: c.t(sys.length >= 4 ? bi('A creator in an unconventional field; politics is possible.', 'अपरंपरागत क्षेत्र में सर्जक; राजनीति संभव।') : bi('Rahu supports but does not lead the career.', 'राहु साथ देता है पर करियर का नेतृत्व नहीं करता।')) }) })
  // Today Rahu can overwrite the direction the Sun sets.
  const raP = c.power('Ra'), suP = c.power('Su')
  const raOn = c.tenLink('Ra') || sys.length >= 2
  const over = raOn && raP >= suP
  out.push({ id: 'rahu-override', label: c.t(bi('Rahu against the Sun: who sets the direction', 'राहु बनाम सूर्य: दिशा कौन तय करता है')), tone: over ? 'pass' : 'info',
    text: c.f(bi('Rahu {r}/10, Sun {s}/10; Rahu {o} the career. {v}', 'राहु {r}/10, सूर्य {s}/10; राहु करियर {o}। {v}'), {
      r: raP, s: suP, o: c.t(raOn ? bi('is on', 'पर है') : bi('is off', 'से दूर है')),
      v: c.t(over ? bi('Rahu can overwrite the classical direction: where the Sun points to government, expect technology or a new-age field.', 'राहु शास्त्रीय दिशा बदल सकता है: जहां सूर्य सरकार दिखाए, वहां तकनीक या नए दौर का क्षेत्र मानें।') : bi('The Sun\'s direction holds; Rahu adds to it.', 'सूर्य की दिशा बनी रहती है; राहु उसमें जोड़ता है।')),
    }) })
  const saP = c.power('Sa')
  const legacy = saP >= 6.5 && !c.afflicted('Sa')
  out.push({ id: 'saturn-legacy', label: c.t(bi('Saturn: struggle, then monopoly', 'शनि: पहले संघर्ष, फिर एकाधिकार')), tone: legacy ? 'pass' : 'info',
    text: c.f(bi('Saturn {w}/10. {v}', 'शनि {w}/10। {v}'), { w: saP, v: c.t(legacy ? bi('Early struggle, later dominance: a legacy builder.', 'शुरू में संघर्ष, बाद में प्रभुत्व: विरासत बनाने वाला।') : bi('Delay without the later monopoly; build depth step by step.', 'बाद के एकाधिकार के बिना देर; कदम-दर-कदम गहराई बनाएं।')) }) })
  return out
}

// ── Signs and elements ──

function buildSigns(c: PCtx): ProfessionLab['signs'] {
  const L1 = c.lordOf(1), L10 = c.lordOf(10)
  const picks: { id: string; why: Bi }[] = [
    ...c.occ(10).map((id) => ({ id, why: bi('in the 10th', '10वें में') })),
    { id: L10, why: bi('10th lord', 'दशमेश') }, { id: L1, why: bi('lagna lord', 'लग्नेश') }, { id: 'Mo', why: bi('Moon', 'चंद्र') },
  ]
  const seen = new Set<string>()
  const rows = picks.filter((p) => c.g(p.id) && !seen.has(p.id) && seen.add(p.id)).map((p) => ({
    planet: c.gName(p.id), signName: c.signName(c.rashi(p.id)), style: c.t(SIGN_STYLE[c.rashi(p.id)]!),
    element: c.t(ELEMENT_NAME[SIGN_ELEMENT(c.rashi(p.id))]), why: c.t(p.why),
  }))
  const tally: Record<Element, number> = { fire: 0, earth: 0, air: 0, water: 0 }
  tally[SIGN_ELEMENT(c.signOfHouse(10))] += 2
  tally[SIGN_ELEMENT(c.rashi(L10))] += 2
  tally[SIGN_ELEMENT(c.asc)] += 1
  tally[SIGN_ELEMENT(c.rashi(L1))] += 1
  tally[SIGN_ELEMENT(c.rashi('Mo'))] += 1
  tally[SIGN_ELEMENT(c.d10Asc)] += 1
  const element = (Object.keys(tally) as Element[]).sort((a, b) => tally[b] - tally[a])[0]!
  const special = SIGN_SPECIAL.filter((s) => c.rashi(s.planet) === s.sign).map((s) => ({ text: c.t(s.text), tone: (c.tenLink(s.planet) ? 'pass' : 'info') as Tone }))
  return { rows, element, elementText: c.t(ELEMENT_STYLE[element]), tally, special }
}

// ── D10 ──

function buildD10(c: PCtx): D10Report {
  const L10 = c.lordOf(10)
  const dAsc = c.d10Asc
  const dLL = SIGN_LORD[dAsc as Rashi]
  const d10tenth = wrap(dAsc + 9)
  const d10Occ = NINE.filter((id) => c.d10(id)?.sign === d10tenth)
  const dl = c.d10(L10)
  const d1Strong = c.power(L10) >= 5.5
  const d10Pts = dl ? DIG_PTS[dl.dignity] ?? 0.5 : 0.5
  const d10Strong = d10Pts >= 1 || (dl != null && [1, 4, 7, 10, 5, 9].includes(dl.house) && d10Pts >= 0.5)
  const d10Weak = d10Pts <= 0 || (dl != null && DUSTHANA.includes(dl.house) && d10Pts < 1)
  const d1Weak = c.power(L10) < 4
  const verdict: D10Report['verdict'] = d1Strong && d10Strong ? 'both-strong' : d1Strong && d10Weak ? 'd1-strong' : d1Weak && d10Strong ? 'd10-strong' : d1Weak && d10Weak ? 'both-weak' : 'mixed'
  const verdictText = c.t({
    'both-strong': bi('D1 and D10 agree: the promise is confirmed — steady recognition.', 'डी1 और डी10 सहमत: वादा पुष्ट — स्थिर पहचान।'),
    'd1-strong': bi('D1 strong, D10 weak: the field is right but the work brings struggle.', 'डी1 बलवान, डी10 कमज़ोर: क्षेत्र सही पर काम में संघर्ष।'),
    'd10-strong': bi('D1 weak, D10 strong: early struggle, later success and a good rise.', 'डी1 कमज़ोर, डी10 बलवान: पहले संघर्ष, बाद में सफलता और अच्छा उत्थान।'),
    'both-weak': bi('Both weak: an unstable career; changing the industry may be needed.', 'दोनों कमज़ोर: अस्थिर करियर; उद्योग बदलना पड़ सकता है।'),
    mixed: bi('Mixed: D1 and D10 neither confirm nor deny — the dasha decides.', 'मिश्रित: डी1 और डी10 न पुष्टि करते न खंडन — दशा तय करती है।'),
  }[verdict])
  const sun = c.d10('Su')
  const sunText = sun
    ? c.f(bi('Sun in the D10 {h} ({d}): {x}', 'डी10 में सूर्य {h} भाव ({d}): {x}'), { h: c.ord(sun.house), d: c.t(DIGNITY[sun.dignity] ?? DIGNITY.neutral), x: c.t(DIG_PTS[sun.dignity]! >= 1 || KENDRA.includes(sun.house) ? bi('real authority — team, a voice that is heard.', 'वास्तविक अधिकार — टीम, सुनी जाने वाली आवाज़।') : DIG_PTS[sun.dignity]! <= 0 ? bi('authority is limited or contested.', 'अधिकार सीमित या विवादित।') : bi('moderate authority.', 'मध्यम अधिकार।')) })
    : '—'
  const specialists: Finding[] = (['Ma', 'Me', 'Ve'] as const).map((id) => {
    const d = c.d10(id)
    const pts = d ? DIG_PTS[d.dignity] ?? 0.5 : 0.5
    const strong = pts >= 1 || (d != null && [1, 10].includes(d.house))
    const label = { Ma: bi('Mars: surgery, technical execution', 'मंगल: शल्य, तकनीकी क्रियान्वयन'), Me: bi('Mercury: diagnosis, analysis, data', 'बुध: निदान, विश्लेषण, डेटा'), Ve: bi('Venus: aesthetics, cosmetics, design', 'शुक्र: सौंदर्य, कॉस्मेटिक, डिज़ाइन') }[id]
    return { text: c.f(bi('{l} — {s} in the D10 {h}.', '{l} — डी10 में {s}, {h} भाव।'), { l: c.t(label), s: d ? c.t(DIGNITY[d.dignity] ?? DIGNITY.neutral) : '—', h: d ? c.ord(d.house) : '—' }), tone: strong ? 'pass' : pts < 0 ? 'fail' : 'info' }
  })
  const bridgeH = houseOf(d10tenth, c.asc)
  const findings: Finding[] = []
  if (d10Occ.length) findings.push({ text: c.f(bi('In the D10 10th: {p} — {r}', 'डी10 के 10वें में: {p} — {r}'), { p: d10Occ.map(c.gName).join(', '), r: d10Occ.map((x) => c.t(PLANET_ROLE[x].d10)).join(' ') }), tone: 'info' })
  const dLagOcc = NINE.filter((id) => c.d10(id)?.sign === dAsc)
  if (dLagOcc.length) findings.push({ text: c.f(bi('In the D10 lagna: {p} — {r}', 'डी10 लग्न में: {p} — {r}'), { p: dLagOcc.map(c.gName).join(', '), r: dLagOcc.map((x) => c.t(PLANET_ROLE[x].d10)).join(' ') }), tone: 'info' })
  findings.push({ text: c.t(bi('The D10 6th is daily work struggle, not the job.', 'डी10 का 6ठा रोज़ का कार्य संघर्ष है, नौकरी नहीं।')), tone: 'info' })
  return {
    lagna: c.signName(dAsc), lagnaStyle: c.t(SIGN_STYLE[dAsc]!),
    lagnaLord: c.d10(dLL) ? c.f(bi('{p} in the D10 {h}', '{p} डी10 के {h} भाव में'), { p: c.gName(dLL), h: c.ord(c.d10(dLL)!.house) }) : c.gName(dLL),
    tenth: c.signName(d10tenth), tenthOccupants: d10Occ.map(c.gName),
    d1TenthLordInD10: dl ? c.f(bi('{p}: {s}, {h} house, {d}', '{p}: {s}, {h} भाव, {d}'), { p: c.gName(L10), s: c.signName(dl.sign), h: c.ord(dl.house), d: c.t(DIGNITY[dl.dignity] ?? DIGNITY.neutral) }) : '—',
    verdict, verdictText, sun: sunText, specialists,
    bridge: c.f(bi('The D10 10th sign ({s}) falls in the D1 {h} house — the career environment draws on {t}.', 'डी10 की 10वीं राशि ({s}) डी1 के {h} भाव में — कार्य वातावरण {t} से जुड़ता है।'), { s: c.signName(d10tenth), h: c.ord(bridgeH), t: c.t(HOUSE_THEME[bridgeH]!) }),
    findings,
  }
}

// ── Karma ──

function finalDispositor(c: PCtx, start: string): { steps: string[]; final: string[] } {
  const steps: string[] = [start]
  let cur = start
  for (let i = 0; i < 10; i++) {
    const nxt = SIGN_LORD[c.rashi(cur) as Rashi]
    if (nxt === cur) return { steps, final: [cur] }
    const at = steps.indexOf(nxt)
    if (at >= 0) return { steps, final: steps.slice(at) }
    steps.push(nxt)
    cur = nxt
  }
  return { steps, final: [cur] }
}

function buildKarma(c: PCtx): KarmaReport {
  const L1 = c.lordOf(1), L10 = c.lordOf(10)
  const moonNak = c.g('Mo')?.nakshatraIndex ?? 0
  const l10Nak = c.g(L10)?.nakshatraIndex ?? 0
  const d10ten = SIGN_LORD[wrap(c.d10Asc + 9) as Rashi]
  const AK = c.chart.karakas?.AK
  const kmSign = AK ? c.varga('D9', AK)?.rashi : undefined
  const km10 = kmSign ? SIGN_LORD[wrap(kmSign + 9) as Rashi] : undefined
  const layers: KarmaReport['layers'] = [
    { id: 'prarabdha', title: c.t(bi('Prarabdha — the fixed pattern', 'प्रारब्ध — निश्चित पैटर्न')), text: c.f(bi('D1 10th ({s}) with its lord {p} in the {h}: whatever the job, this pattern of {t} repeats.', 'डी1 का 10वां ({s}) और उसका स्वामी {p} {h} भाव में: नौकरी कोई भी हो, {t} का यह पैटर्न दोहराता है।'), { s: c.signName(c.signOfHouse(10)), p: c.gName(L10), h: c.ord(c.house(L10)), t: c.t(HOUSE_THEME[c.house(L10)]!) }) },
    { id: 'kriyamana', title: c.t(bi('Kriyamana — the present action', 'क्रियमाण — वर्तमान कर्म')), text: c.f(bi('D10 lagna {s} ({x}); D10 10th lord {p}.', 'डी10 लग्न {s} ({x}); डी10 का दशमेश {p}।'), { s: c.signName(c.d10Asc), x: c.t(SIGN_STYLE[c.d10Asc]!), p: c.gName(d10ten) }) },
    { id: 'sanchita', title: c.t(bi('Sanchita — the hidden talent', 'संचित — छिपी प्रतिभा')), text: c.f(bi('Moon in {m} (lord {ml}) and the 10th lord in {n} (lord {nl}): the stored talent works through {r1} and {r2}.', 'चंद्र {m} (स्वामी {ml}) और दशमेश {n} (स्वामी {nl}) में: संचित प्रतिभा {r1} और {r2} से।'), { m: c.nakName(moonNak), ml: c.gName(nakLordOf(moonNak)), n: c.nakName(l10Nak), nl: c.gName(nakLordOf(l10Nak)), r1: c.t(PLANET_ROLE[nakLordOf(moonNak)].role), r2: c.t(PLANET_ROLE[nakLordOf(l10Nak)].role) }) },
  ]
  const lords = [
    { label: c.t(bi('D1 10th lord', 'डी1 दशमेश')), id: L10 as string },
    { label: c.t(bi('D10 10th lord', 'डी10 दशमेश')), id: d10ten as string },
    ...(km10 ? [{ label: c.t(bi('10th lord from karakamsha', 'कारकांश से दशमेश')), id: km10 as string }] : []),
  ]
  const agree = (a: string, b: string) => a === b || c.linked(a, b) || (FRIENDS[a]?.includes(b) && FRIENDS[b]?.includes(a))
  let score = 0
  for (let i = 0; i < lords.length; i++) for (let j = i + 1; j < lords.length; j++) if (agree(lords[i]!.id, lords[j]!.id)) score++
  const alignText = c.t(score >= 3 || (lords.length === 2 && score === 1)
    ? bi('D1, D10 and karakamsha agree — the person can become distinguished in the field.', 'डी1, डी10 और कारकांश सहमत — व्यक्ति क्षेत्र में विशिष्ट बन सकता है।')
    : score >= 1 ? bi('Partly aligned — success with periodic confusion.', 'आंशिक मेल — समय-समय की उलझन के साथ सफलता।')
      : bi('Not aligned — life runs with periodic confusion; a change of industry may be needed.', 'मेल नहीं — जीवन समय-समय की उलझन के साथ; उद्योग बदलना पड़ सकता है।'))

  const trio = [{ id: L1, n: bi('lagna lord', 'लग्नेश') }, { id: L10, n: bi('10th lord', 'दशमेश') }, { id: 'Mo', n: bi('Moon', 'चंद्र') }]
  const pairs: Finding[] = []
  let aligned = 0
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const a = trio[i]!, b = trio[j]!
    const ok = a.id === b.id || c.linked(a.id, b.id) || SIGN_ELEMENT(c.rashi(a.id)) === SIGN_ELEMENT(c.rashi(b.id))
    if (ok) aligned++
    pairs.push({ text: c.f(bi('{a} ({p}) and {b} ({q}): {r}', '{a} ({p}) और {b} ({q}): {r}'), { a: c.t(a.n), p: c.gName(a.id), b: c.t(b.n), q: c.gName(b.id), r: c.t(ok ? bi('in step', 'मेल में') : bi('pulling apart', 'अलग दिशा')) }), tone: ok ? 'pass' : 'warn' })
  }
  const directionText = c.t(aligned === 3 ? bi('All three aligned: nothing stops success.', 'तीनों मेल में: सफलता को कोई नहीं रोकता।') : aligned === 2 ? bi('Mostly aligned: a clear direction with some doubt.', 'अधिकतर मेल: कुछ संदेह के साथ स्पष्ट दिशा।') : bi('Clash: confusion and quick career shifts until the lesson is learnt.', 'टकराव: सबक सीखने तक उलझन और जल्दी करियर बदलाव।'))

  const disp = SIGN_LORD[c.rashi(L10) as Rashi]
  const nl = nakLordOf(c.g(L10)?.nakshatraIndex ?? 0)
  const dl = c.ad?.lord ?? c.md?.lord
  const steps = [
    c.f(bi('10th lord {p}', 'दशमेश {p}'), { p: c.gName(L10) }),
    c.f(bi('dispositor {p} ({h})', 'राशीश {p} ({h})'), { p: c.gName(disp), h: c.ord(c.house(disp)) }),
    c.f(bi('nakshatra lord {p} ({h})', 'नक्षत्र स्वामी {p} ({h})'), { p: c.gName(nl), h: c.ord(c.house(nl)) }),
    ...(dl ? [c.f(bi('dasha lord {p} ({h})', 'दशा स्वामी {p} ({h})'), { p: c.gName(dl), h: c.ord(c.house(dl)) })] : []),
  ]
  const fd = finalDispositor(c, L10)
  const final = fd.final.map(c.gName).join(' ↔ ')
  const chainText = c.f(bi('Final dispositor: {f}. The last planet of the chain colours the whole career — {r}.', 'अंतिम राशीश: {f}। श्रृंखला का अंतिम ग्रह पूरे करियर को रंगता है — {r}।'), { f: final, r: fd.final.map((x) => c.t(PLANET_ROLE[x as GrahaId].role)).join(' / ') })

  const themes: string[] = []
  const r10 = c.ruled(L10)
  if (r10.length === 2) themes.push(c.f(bi('Dual-sign 10th: lord {p} balances {t}.', 'द्वि-स्वामी 10वां: स्वामी {p} संतुलित करता है {t}।'), { p: c.gName(L10), t: c.t(THEME_PAIR(r10[0]!, r10[1]!)) }))
  for (const id of c.occ(10)) {
    const r = c.ruled(id)
    if (r.length === 2) themes.push(c.f(bi('{p} in the 10th brings {t}.', '10वें में {p} लाता है {t}।'), { p: c.gName(id), t: c.t(THEME_PAIR(r[0]!, r[1]!)) }))
    else if (r.length === 1) themes.push(c.f(bi('{p} in the 10th brings {t} into the work.', '10वें में {p} काम में {t} लाता है।'), { p: c.gName(id), t: c.t(HOUSE_THEME[r[0]!]!) }))
  }
  if (!themes.length) themes.push(c.t(bi('A single theme of karma (Cancer or Leo 10th, no dual lords in it).', 'कर्म का एक ही विषय (कर्क या सिंह 10वां, उसमें द्वि-स्वामी ग्रह नहीं)।')))

  const bh = [1, 4, 7, 10].includes(c.asc) ? 11 : [2, 5, 8, 11].includes(c.asc) ? 9 : 7
  const BL = c.lordOf(bh)
  const bTouch = BL === L10 || c.linked(BL, L10) || c.linkedHouse(BL, 10)
  const badhaka = { house: bh, lord: c.gName(BL), text: c.f(bi('Badhaka house {h}, lord {p} in the {x}. {r}', 'बाधक भाव {h}, स्वामी {p} {x} भाव में। {r}'), { h: c.ord(bh), p: c.gName(BL), x: c.ord(c.house(BL)), r: c.t(bTouch ? bi('It touches the career: expect a checkpoint that redirects — a new start or approach after blockage.', 'यह करियर को छूता है: एक चेकपॉइंट की अपेक्षा जो दिशा बदले — रुकावट के बाद नई शुरुआत या तरीका।') : bi('It does not touch the career directly.', 'यह करियर को सीधे नहीं छूता।')) }) }

  return {
    layers,
    alignment: { score, text: alignText, lords: lords.map((l) => ({ label: l.label, lord: c.gName(l.id) })) },
    direction: { aligned, text: directionText, pairs },
    chain: { steps, final, text: chainText },
    themes, badhaka,
  }
}

// ── Functional: dual lordship ──

function buildFunctional(c: PCtx): ProfessionLab['functional'] {
  const duals: DualLord[] = []
  const dashaLords = [c.md?.lord, c.ad?.lord].filter(Boolean) as string[]
  for (const id of ['Ma', 'Me', 'Ju', 'Ve', 'Sa'] as GrahaId[]) {
    const hs = c.ruled(id)
    if (hs.length !== 2) continue
    const rows = hs.map((h) => {
      const s = c.signOfHouse(h)
      const why: string[] = []
      let score = 0
      if (MOOLA[id] === s) { score += 2; why.push(c.t(bi('moolatrikona sign', 'मूलत्रिकोण राशि'))) }
      if (c.house(id) === h) { score += 2; why.push(c.t(bi('sits in it', 'उसमें बैठा'))) }
      if (c.aspects(id, s)) { score += 1; why.push(c.t(bi('aspects it', 'दृष्टि'))) }
      const rel = houseOf(s, c.rashi(id))
      if (rel === 5 || rel === 9) { score += 1; why.push(c.f(bi('{h} from the planet', 'ग्रह से {h}'), { h: c.ord(rel) })) }
      const nl = nakLordOf(c.g(id)?.nakshatraIndex ?? 0)
      if (c.house(nl) === h) { score += 1; why.push(c.t(bi('its nakshatra lord sits there', 'उसका नक्षत्र स्वामी वहां'))) }
      if (dashaLords.some((d) => d !== id && c.house(d) === h)) { score += 1; why.push(c.t(bi('the running dasha lord sits there', 'चल रही दशा का स्वामी वहां'))) }
      return { house: h, score, why }
    })
    const first = rows[0]!.score >= rows[1]!.score ? rows[0]!.house : rows[1]!.house
    const tie = rows[0]!.score === rows[1]!.score
    duals.push({ planet: c.gName(id), houses: rows, first, text: c.t(tie ? bi('Both houses activate together, with different intensity.', 'दोनों भाव साथ सक्रिय, अलग तीव्रता से।') : bi('This house activates first.', 'यह भाव पहले सक्रिय होता है।')) })
  }
  const L10 = c.lordOf(10)
  const karakas = ['Su', 'Me', 'Ju', 'Sa'].filter((k) => k !== L10)
  const best = karakas.sort((a, b) => c.power(b) - c.power(a))[0]!
  const conflict = c.f(bi('10th lord {p} ({w}/10) against the strongest 10th karaka {k} ({v}/10): {r}', 'दशमेश {p} ({w}/10) बनाम सबसे बलवान 10वें का कारक {k} ({v}/10): {r}'), {
    p: c.gName(L10), w: c.power(L10), k: c.gName(best), v: c.power(best),
    r: c.t(c.power(L10) >= c.power(best) ? bi('the lord wins — the house\'s own lord sets the direction.', 'स्वामी जीतता है — भाव का अपना स्वामी दिशा तय करता है।') : bi('the karaka wins — the natural significator shapes the career.', 'कारक जीतता है — प्राकृतिक कारक करियर को आकार देता है।')),
  })
  const notes = (NOTES.find((n) => n.id === 'functional')?.items ?? []).slice(0, 4).map(c.t)
  return { duals, conflict, notes }
}

// ── Family and education ──

function buildFamily(c: PCtx): Check[] {
  const L5 = c.lordOf(5), L9 = c.lordOf(9), L10 = c.lordOf(10)
  const link = (a: number, b: number) => {
    const A = c.lordOf(a), B = c.lordOf(b)
    return A === B || c.linked(A, B) || c.house(A) === b || c.house(B) === a
  }
  const l910 = link(9, 10), l105 = link(10, 5), l95 = link(9, 5)
  const n = [l910, l105, l95].filter(Boolean).length
  const out: Check[] = []
  out.push({ id: 'lineage', label: c.t(bi('9th, 10th, 5th: lineage', '9, 10, 5: वंश परंपरा')), tone: n === 3 ? 'pass' : n >= 1 ? 'info' : 'warn',
    text: c.f(bi('9–10 {a}, 10–5 {b}, 9–5 {d}. {v}', '9–10 {a}, 10–5 {b}, 9–5 {d}। {v}'), {
      a: c.t(l910 ? bi('linked', 'जुड़े') : bi('apart', 'अलग')), b: c.t(l105 ? bi('linked', 'जुड़े') : bi('apart', 'अलग')), d: c.t(l95 ? bi('linked', 'जुड़े') : bi('apart', 'अलग')),
      v: c.t(n === 3 ? bi('Strong family karma — whether the profession itself carries on is read in the family line below.', 'प्रबल पारिवारिक कर्म — पेशा स्वयं आगे चलता है या नहीं, यह नीचे परिवार की धारा में पढ़ें।') : n >= 1 ? bi('Takes something of the family karma but walks a line of its own.', 'पारिवारिक कर्म का कुछ अंश लेता है पर अपनी राह चलता है।') : bi('Breaks the lineage — an independent path.', 'वंश परंपरा तोड़ता है — स्वतंत्र राह।')),
    }) })
  const L1 = c.lordOf(1)
  const ex910 = (c.house(L9) === 10 && c.house(L10) === 9) || (L9 !== L10 && c.house(L9) === 9 && c.house(L10) === 9) || (L9 === L10 && [9, 10].includes(c.house(L9)))
  const tie = (h: number) => { const H = c.lordOf(h); return [L9, L10].some((x) => x === H || c.linked(x, H) || c.house(x) === h) || [9, 10].includes(c.house(H)) }
  const t2 = tie(2), t8 = tie(8), t12 = tie(12)
  const lineV = !ex910
    ? (c.house(L1) === 9 ? bi('No 9–10 exchange and they do not sit together in the 9th; the lagna lord in the 9th gives the father\'s backing, not his line.', '9–10 का राशि परिवर्तन नहीं और वे साथ 9वें में नहीं; लग्नेश 9वें में पिता का सहारा देता है, उसकी धारा नहीं।')
      : bi('No 9–10 exchange and they do not sit together in the 9th: not the family line.', '9–10 का राशि परिवर्तन नहीं और वे साथ 9वें में नहीं: परिवार की धारा नहीं।'))
    : t8 ? bi('9th and 10th lords meet, but the 8th joins: the line breaks.', 'नवमेश और दशमेश मिलते हैं, पर 8वां जुड़ता है: धारा टूटती है।')
      : t12 ? bi('9th and 10th lords meet with the 12th: carries the family line, but with loss.', 'नवमेश और दशमेश मिलते हैं, 12वें के साथ: परिवार की धारा चलती है, पर हानि के साथ।')
        : t2 ? bi('9th and 10th lords meet with the 2nd: carries the family profession and its income.', 'नवमेश और दशमेश मिलते हैं, 2रे के साथ: परिवार का पेशा और उसकी आय आगे ले जाता है।')
          : bi('9th and 10th lords meet: continues the family line.', 'नवमेश और दशमेश मिलते हैं: परिवार की धारा आगे ले जाता है।')
  out.push({ id: 'lineage-line', label: c.t(bi('Family line: carried, broken or lost', 'परिवार की धारा: चली, टूटी या हानि')), tone: !ex910 ? 'info' : t8 ? 'warn' : t12 ? 'warn' : 'pass',
    text: ex910 ? c.f(bi('{v} Ties — 2nd: {a}, 8th: {b}, 12th: {d}.', '{v} संबंध — 2रा: {a}, 8वां: {b}, 12वां: {d}।'), {
      v: c.t(lineV), a: c.t(t2 ? bi('yes', 'हां') : bi('no', 'नहीं')), b: c.t(t8 ? bi('yes', 'हां') : bi('no', 'नहीं')), d: c.t(t12 ? bi('yes', 'हां') : bi('no', 'नहीं')),
    }) : c.t(lineV) })
  if (c.house(L10) === 9) out.push({ id: 'father-karma', label: c.t(bi('10th lord in the 9th: the father\'s karma', 'दशमेश 9वें में: पिता का कर्म')), tone: 'info',
    text: c.t(bi('One\'s own karma takes on the psychology of the father\'s work — not necessarily the same profession.', 'अपना कर्म पिता के काम की मानसिकता अपनाता है — ज़रूरी नहीं कि वही पेशा हो।')) })
  const juSa = (c.aspects('Ju', c.rashi('Sa')) && c.aspects('Sa', c.rashi('Ju'))) || c.conj('Ju', 'Sa')
  const juSaLords = ['Ju', 'Sa'].some((x) => c.ruled(x).some((h) => h === 5 || h === 8))
  if (juSa && juSaLords) {
    const mDisp = SIGN_LORD[c.rashi('Ma') as Rashi]
    out.push({ id: 'ju-sa', label: c.t(bi('Jupiter and Saturn: break and renunciation', 'गुरु और शनि: विच्छेद और संन्यास')), tone: 'warn',
      text: c.f(bi('Jupiter and Saturn meet while ruling the 5th or 8th: the lineage breaks and a pull toward renunciation opens. Confirm with Mars ({m}, {mh}) and its sign lord {d} ({dh}) — they also show why the home is left.', 'गुरु और शनि 5वें या 8वें के स्वामी होकर मिलते हैं: वंश टूटता है और संन्यास का खिंचाव खुलता है। मंगल ({m}, {mh}) और उसकी राशि के स्वामी {d} ({dh}) से पुष्टि करें — वे घर छोड़ने का कारण भी दिखाते हैं।'), {
        m: c.signName(c.rashi('Ma')), mh: c.ord(c.house('Ma')), d: c.gName(mDisp), dh: c.ord(c.house(mDisp)),
      }) })
  }
  if (c.house(L9) === 8 && c.house(L10) === 8) out.push({ id: 'same-field', label: c.t(bi('9th and 10th lords in the 8th', '8वें में नवमेश और दशमेश')), tone: 'info', text: c.t(bi('The same field as the family, but not the exact line.', 'परिवार जैसा ही क्षेत्र, पर ठीक वही धारा नहीं।')) })
  const sun = c.tenLink('Su')
  out.push({ id: 'father', label: c.t(bi('Sun and the father\'s blessing', 'सूर्य और पिता का आशीर्वाद')), tone: sun ? 'pass' : 'info',
    text: c.t(sun ? bi('The Sun touches the career: the father\'s word or blessing can open the door.', 'सूर्य करियर को छूता है: पिता का शब्द या आशीर्वाद द्वार खोल सकता है।') : bi('The Sun stays away from the career houses.', 'सूर्य करियर भावों से दूर।')) })
  out.push({ id: 'children', label: c.t(bi('5th: what children bring', '5वां: संतान क्या लाती है')), tone: c.power(L5) >= 5.5 ? 'pass' : 'info',
    text: c.f(bi('5th lord {p} in the {h}, strength {w}/10 — read it for how children affect the career, and in the parents\' charts for the child\'s line.', '5वें का स्वामी {p} {h} भाव में, बल {w}/10 — इससे संतान का करियर पर प्रभाव, और माता-पिता की कुंडली में संतान की धारा पढ़ें।'), { p: c.gName(L5), h: c.ord(c.house(L5)), w: c.power(L5) }) })
  out.push(buildNameStars(c))
  return out
}

// ── A child's name: the stars to take the sound from (profession class, part 11) ──

const BAD_TARA: Record<number, Bi> = { 3: bi('Vipat', 'विपत'), 5: bi('Pratyari', 'प्रत्यरि'), 7: bi('Naidhana', 'नैधन') }

function buildNameStars(c: PCtx): Check {
  const janma = c.g('Mo')?.nakshatraIndex ?? 0
  const taraOf = (n: number) => (((n - janma) % 27) + 27) % 27 % 9 + 1
  const strongest = NINE.filter((p) => c.g(p)).sort((a, b) => c.power(b) - c.power(a))[0] ?? 'Mo'
  const L9 = c.lordOf(9), L11 = c.lordOf(11)
  const src: { who: string; p: GrahaId }[] = [
    { who: c.t(bi('Moon (birth star)', 'चंद्र (जन्म नक्षत्र)')), p: 'Mo' },
    { who: c.f(bi('strongest planet {p}', 'सबसे बलवान ग्रह {p}'), { p: c.gName(strongest) }), p: strongest },
    { who: c.f(bi('9th lord {p}', 'नवमेश {p}'), { p: c.gName(L9) }), p: L9 },
    { who: c.f(bi('11th lord {p}', 'एकादशेश {p}'), { p: c.gName(L11) }), p: L11 },
  ]
  const ok: string[] = [], bad: string[] = []
  for (const s of src) {
    const n = c.g(s.p)?.nakshatraIndex
    if (n == null) continue
    const tara = taraOf(n)
    const row = `${s.who}: ${c.nakName(n)}`
    if (BAD_TARA[tara]) bad.push(`${row} (${c.t(BAD_TARA[tara]!)})`)
    else ok.push(row)
  }
  return {
    id: 'child-name', label: c.t(bi('A child\'s name: which stars', 'संतान का नाम: कौन से नक्षत्र')), tone: bad.length ? 'info' : 'pass',
    text: c.f(bi('Take the sound from: {o}. {b}Read with the 9th (luck, dharma, the future) and the 11th (gains). A name star must not be the 3rd, 5th or 7th tara from the birth star.', 'ध्वनि यहां से लें: {o}। {b}9वें (भाग्य, धर्म, भविष्य) और 11वें (लाभ) के साथ पढ़ें। नाम का नक्षत्र जन्म नक्षत्र से 3रा, 5वां या 7वां तारा न हो।'), {
      o: ok.join('; ') || '—',
      b: bad.length ? c.f(bi('Avoid: {x}. ', 'न लें: {x}। '), { x: bad.join('; ') }) : '',
    }),
  }
}

function buildEducation(c: PCtx): Check[] {
  const label: Record<number, Bi> = { 2: bi('2nd: values from home', '2रा: घर के संस्कार'), 4: bi('4th: schooling', '4था: स्कूली शिक्षा'), 5: bi('5th: graduation (root)', '5वां: स्नातक (जड़)'), 9: bi('9th: post-graduation, courses', '9वां: स्नातकोत्तर, पाठ्यक्रम') }
  const out: Check[] = [2, 4, 5, 9].map((h) => {
    const L = c.lordOf(h)
    return { id: `h${h}`, label: c.t(label[h]!), tone: toneOf(c.power(L)), text: c.f(bi('Lord {p} in the {x}, strength {w}/10{o}.', 'स्वामी {p} {x} भाव में, बल {w}/10{o}।'), { p: c.gName(L), x: c.ord(c.house(L)), w: c.power(L), o: c.occ(h).length ? c.f(bi('; in it {q}', '; उसमें {q}'), { q: c.occ(h).map(c.gName).join(', ') }) : '' }) }
  })
  const L12 = c.lordOf(12), L9 = c.lordOf(9), L5 = c.lordOf(5)
  const abroad = c.linked(L12, L5) || c.linked(L12, L9) || c.house(L5) === 12 || c.house(L9) === 12
  out.push({ id: 'abroad', label: c.t(bi('Study abroad', 'विदेश में पढ़ाई')), tone: abroad ? 'pass' : 'info',
    text: c.f(bi('{a} The 7th (lord {p}, strength {w}/10) shows whether studies outside are completed.', '{a} 7वां (स्वामी {p}, बल {w}/10) दिखाता है कि बाहर की पढ़ाई पूरी होगी या नहीं।'), { a: c.t(abroad ? bi('12th joins the 5th or 9th — studies abroad are shown.', '12वां 5वें या 9वें से जुड़ा — विदेश में पढ़ाई दिखती है।') : bi('No 12th link to the 5th or 9th.', '5वें या 9वें से 12वें का संबंध नहीं।')), p: c.gName(c.lordOf(7)), w: c.power(c.lordOf(7)) }) })
  if (c.g('Me')?.isRetro) out.push({ id: 'mercury', label: c.t(bi('Retrograde Mercury', 'वक्री बुध')), tone: 'warn', text: c.t(bi('Admission comes, completion takes effort.', 'प्रवेश मिलता है, पूरा करने में मेहनत।')) })
  return out
}

// ── Medical line ──

function buildMedical(c: PCtx): MedicalReport {
  const reasons: string[] = []
  let score = 0
  const add = (n: number, x: Bi, v: Record<string, string | number> = {}) => { score += n; reasons.push(c.f(x, v)) }
  const L10 = c.lordOf(10)
  const med = [6, 8, 12]
  const sunH = med.concat(10).filter((h) => c.linkedHouse('Su', h))
  if (sunH.length) add(2, bi('Sun touches the {h}', 'सूर्य {h} को छूता है'), { h: sunH.map(c.ord).join(', ') })
  const l10m = med.filter((h) => c.house(L10) === h || c.linked(L10, c.lordOf(h)))
  if (l10m.length) add(2, bi('10th lord tied to the {h}', 'दशमेश {h} से जुड़ा'), { h: l10m.map(c.ord).join(', ') })
  const dl = med.filter((h) => c.house(c.lordOf(h)) === 10)
  if (dl.length) add(1.5, bi('the {h} lord sits in the 10th', '{h} का स्वामी 10वें में'), { h: dl.map(c.ord).join(', ') })
  if (['Mo', 'Ju'].some((p) => c.linkedHouse(p, 6))) add(1, bi('Moon or Jupiter on the 6th — care and healing', '6ठे पर चंद्र या गुरु — देखभाल और उपचार'))
  if (c.linkedHouse('Ma', 8)) add(1, bi('Mars on the 8th — surgery', '8वें पर मंगल — शल्य'))
  if (c.linkedHouse('Me', 5) || c.linkedHouse('Me', 6)) add(0.75, bi('Mercury on the 5th or 6th — diagnosis', '5वें या 6ठे पर बुध — निदान'))
  if (['Ke'].some((p) => [8, 12].includes(c.house(p)))) add(0.75, bi('Ketu in the 8th or 12th — precision', '8वें या 12वें में केतु — सटीकता'))
  if (c.linkedHouse(c.lordOf(3), 10) || c.linked(c.lordOf(3), L10)) add(0.5, bi('3rd (the hand) tied to the 10th', '3रा (हाथ) 10वें से जुड़ा'))
  score = r1(score)
  const level: MedicalReport['level'] = score >= 6 ? 'clear' : score >= 3.5 ? 'possible' : 'weak'
  const text = c.t({
    clear: bi('A clear medical line: the Sun and the 10th are tied to the healing houses.', 'स्पष्ट चिकित्सा रेखा: सूर्य और 10वां उपचार भावों से जुड़े।'),
    possible: bi('A possible medical or health-care line; confirm with the dasha and D10.', 'संभावित चिकित्सा या स्वास्थ्य सेवा रेखा; दशा और डी10 से पुष्टि करें।'),
    weak: bi('No strong medical line; read the specialisations only as tendencies.', 'प्रबल चिकित्सा रेखा नहीं; विशेषज्ञताएं केवल प्रवृत्ति की तरह पढ़ें।'),
  }[level])
  const branch = (id: string, b: Bi): Finding => ({ text: c.f(bi('{p} ({w}/10): {b}', '{p} ({w}/10): {b}'), { p: c.gName(id), w: c.power(id), b: c.t(b) }), tone: c.power(id) >= 6 ? 'pass' : c.power(id) >= 4 ? 'info' : 'warn' })
  const branches: Finding[] = [
    branch('Ma', bi('surgery — no surgeon without Mars', 'शल्य — मंगल के बिना सर्जन नहीं')),
    branch('Me', bi('diagnosis — reports and analysis', 'निदान — रिपोर्ट और विश्लेषण')),
    branch('Ju', bi('healing and consultation', 'उपचार और परामर्श')),
    branch('Ra', bi('modern specialisation and machines', 'आधुनिक विशेषज्ञता और मशीनें')),
  ]
  const dMa = c.d10('Ma')
  if (dMa?.dignity === 'debilitated') branches.push({ text: c.t(bi('Mars debilitated in the D10: a surgeon who struggles to operate — diagnosis or medicine suits better.', 'डी10 में नीच मंगल: ऑपरेशन में संघर्ष करने वाला सर्जन — निदान या मेडिसिन बेहतर।')), tone: 'warn' })
  const nak: string[] = []
  for (const s of NAK_SPECIAL) {
    const all = s.planets.every((p) => c.g(p)?.nakshatraIndex === s.nak)
    if (all) nak.push(c.t(s.text))
  }
  return {
    score, level, text, reasons, branches, combos: buildCombos(c, MEDICAL_COMBOS), nakshatra: nak,
    roles: NINE.filter((id) => c.tenLink(id) || med.some((h) => c.linkedHouse(id, h) && c.house(id) === h)).map((id) => ({ planet: c.gName(id), role: c.t(MEDICAL_ROLES[id]) })),
  }
}

// ── Timing ──

function phasesOf(c: PCtx, ids: string[], weights: number[]): { primary: Phase; all: Phase[] } {
  const score: Record<Exclude<Phase, 'steady'>, number> = { entry: 0, growth: 0, break: 0, peak: 0 }
  ids.forEach((id, i) => {
    // Placement speaks before ownership: a house the planet sits in counts in full, a house it rules at three quarters.
    const pl = c.placed(id), ow = c.ruled(id)
    for (const ph of Object.keys(score) as (keyof typeof score)[]) {
      if (PHASE_HOUSES[ph].some((h) => pl.includes(h))) score[ph] += weights[i]!
      else if (PHASE_HOUSES[ph].some((h) => ow.includes(h))) score[ph] += weights[i]! * 0.75
      if (PHASE_PLANETS[ph].includes(id)) score[ph] += weights[i]!
    }
  })
  const order: (keyof typeof score)[] = ['peak', 'growth', 'entry', 'break']
  const all = order.filter((p) => score[p] > 0).sort((a, b) => score[b] - score[a])
  return { primary: all[0] ?? 'steady', all: all.length ? all : ['steady'] }
}

const collapseOf = (c: PCtx, ids: string[]) => {
  const t = new Set(ids.flatMap((id) => c.touches(id)))
  return t.has(6) && t.has(8) && t.has(12)
}

function buildTimeline(c: PCtx, at: Date): TimelineRow[] {
  const from = new Date(at.getTime() - 12 * 365.25 * 86_400_000)
  const to = new Date(at.getTime() + 15 * 365.25 * 86_400_000)
  const rows: TimelineRow[] = []
  for (const md of c.chart.dashas?.vimshottari ?? []) {
    for (const ad of md.children ?? []) {
      const s = toDate(ad.start), e = toDate(ad.end)
      if (!s || !e || e < from || s > to) continue
      const ph = phasesOf(c, [md.lord, ad.lord], [0.6, 1])
      const reasons: string[] = []
      for (const id of [ad.lord, md.lord]) {
        const t = c.touches(id).sort((a, b) => a - b)
        reasons.push(c.f(bi('{p}: {h}', '{p}: {h}'), { p: c.gName(id), h: t.map(c.ord).join(', ') }))
      }
      if (ad.lord === c.lordOf(10) || md.lord === c.lordOf(10)) reasons.push(c.t(bi('10th lord period', 'दशमेश की दशा')))
      rows.push({
        md: c.gName(md.lord), ad: c.gName(ad.lord), mdId: md.lord, adId: ad.lord, start: ymd(s), end: ymd(e),
        phase: ph.primary, phases: ph.all, collapse: collapseOf(c, [md.lord, ad.lord]), current: s <= at && at < e, reasons,
      })
    }
  }
  return rows
}

// ── Drops, lifts and resets ──

/** Upcoming antardashas (from the as-of date) where the lord is the MD or AD lord. */
function upcoming(c: PCtx, id: string, at: Date, n = 2): string[] {
  const out: string[] = []
  for (const md of c.chart.dashas?.vimshottari ?? []) {
    for (const ad of md.children ?? []) {
      const e = toDate(ad.end), s = toDate(ad.start)
      if (!s || !e || e <= at) continue
      if (md.lord !== id && ad.lord !== id) continue
      out.push(`${c.gName(md.lord)} / ${c.gName(ad.lord)} (${ymd(s)} → ${ymd(e)})`)
      if (out.length >= n) return out
    }
  }
  return out
}

function buildTurns(c: PCtx, at: Date): Check[] {
  const out: Check[] = []
  const L8 = c.lordOf(8), L10 = c.lordOf(10)

  // Strong 8th: full restarts and repeated pivots.
  const why8: string[] = []
  let s8 = 0
  const occ8 = c.occ(8)
  if (occ8.length) { s8 += occ8.length >= 2 ? 2 : 1; why8.push(c.f(bi('{p} in the 8th', '8वें में {p}'), { p: occ8.map(c.gName).join(', ') })) }
  if (c.power(L8) >= 6) { s8 += 1; why8.push(c.f(bi('8th lord {p} strong ({w}/10)', '8वें का स्वामी {p} बलवान ({w}/10)'), { p: c.gName(L8), w: c.power(L8) })) }
  if (c.chart.bhavaBala?.houses?.[8]?.isStrong) { s8 += 1; why8.push(c.t(bi('8th bhava bala strong', '8वें का भाव बल बलवान'))) }
  const sv8 = sav(c, 8)
  if (sv8 != null && sv8 >= 28) { s8 += 1; why8.push(c.f(bi('{n} bindus in the 8th', '8वें में {n} बिंदु'), { n: sv8 })) }
  if (L8 === L10 || c.linked(L8, L10) || c.house(L10) === 8) { s8 += 1.5; why8.push(c.t(bi('8th tied to the 10th lord', '8वां दशमेश से जुड़ा'))) }
  const reset = s8 >= 3.5
  out.push({
    id: 'eighth', label: c.t(bi('Strong 8th: restarts and pivots', 'बलवान 8वां: नई शुरुआत और दिशा बदलना')), tone: reset ? 'warn' : s8 >= 2 ? 'info' : 'pass',
    text: c.f(bi('{w}. {v}', '{w}। {v}'), {
      w: why8.join('; ') || c.t(bi('The 8th is quiet', '8वां शांत')),
      v: c.t(reset
        ? bi('A full reset or repeated pivots are part of the career; each restart brings a new form of the same karma.', 'पूरी नई शुरुआत या बार-बार दिशा बदलना करियर का हिस्सा; हर शुरुआत उसी कर्म का नया रूप लाती है।')
        : s8 >= 2 ? bi('Occasional sudden turns, not a pattern of restarts.', 'कभी-कभी अचानक मोड़, बार-बार नई शुरुआत का पैटर्न नहीं।') : bi('No pull toward restarting from zero.', 'शून्य से फिर शुरू करने का खिंचाव नहीं।')),
    }),
  })

  // Jupiter: reviving a fallen business or career in the same field.
  const juLinks = [7, 10, 11].filter((h) => c.linkedHouse('Ju', h))
  if (c.linked('Ju', L10) && L10 !== 'Ju') juLinks.push(0)
  const juOk = c.power('Ju') >= 5 && !c.afflicted('Ju')
  const next = upcoming(c, 'Ju', at)
  out.push({
    id: 'jupiter', label: c.t(bi('Jupiter: recovery in the same field', 'गुरु: उसी क्षेत्र में पुनरुद्धार')), tone: juOk && juLinks.length ? 'pass' : juOk || juLinks.length ? 'info' : 'warn',
    text: c.f(bi('Jupiter {w}/10{a}, touching {l}. {v}{n}', 'गुरु {w}/10{a}, {l} को छूता। {v}{n}'), {
      w: c.power('Ju'), a: c.afflicted('Ju') ? c.t(bi(' and afflicted', ' और पीड़ित')) : '',
      l: juLinks.length ? juLinks.map((h) => (h === 0 ? c.t(bi('the 10th lord', 'दशमेश')) : c.ord(h))).join(', ') : c.t(bi('none of the 7th, 10th, 11th or 10th lord', '7, 10, 11 या दशमेश में से कोई नहीं')),
      v: c.t(juOk && juLinks.length
        ? bi('A fall can be recovered in the same business — Jupiter\'s periods bring the revival.', 'गिरावट से उसी व्यापार में उबरा जा सकता है — गुरु की दशाएं पुनरुद्धार लाती हैं।')
        : bi('Recovery in the same line is hard; a change of field or approach works better.', 'उसी राह में उबरना कठिन; क्षेत्र या तरीका बदलना बेहतर।')),
      n: next.length ? c.f(bi(' Next Jupiter periods: {p}.', ' अगली गुरु दशाएं: {p}।'), { p: next.join('; ') }) : '',
    }),
  })

  // The planet that drops and lifts: tied to the career, and to both a loss house and a gain house.
  const loss = [6, 8, 12], gain = [2, 5, 10, 11]
  const cands = NINE.filter((id) => c.g(id)).map((id) => {
    const t = c.touches(id)
    const l = loss.filter((h) => t.includes(h)), g = gain.filter((h) => t.includes(h))
    const score = (l.length && g.length ? l.length + g.length : 0) + (id === L10 ? 2 : c.tenLink(id) ? 1 : 0)
    return { id, l, g, score }
  }).filter((x) => x.l.length && x.g.length).sort((a, b) => b.score - a.score)
  const L4 = c.lordOf(4)
  const now = [c.md, c.ad, c.pd].filter((n): n is DashaNode => !!n)
  const hurt = now.filter((n) => c.touches(n.lord).some((h) => h === 8 || h === 12))
  const marakaHouses = [2, 7].filter((h) => c.ruled(L4).includes(h) || c.house(L4) === h)
  out.push({
    id: 'job-loss', label: c.t(bi('Job loss and where the next job is', 'नौकरी जाना और अगली नौकरी कहां')), tone: hurt.length >= 2 ? 'warn' : hurt.length ? 'info' : 'pass',
    text: c.f(bi('{h} {m}', '{h} {m}'), {
      h: hurt.length
        ? c.f(hurt.length === 1
          ? bi('The running {p} period touches the 8th or 12th: a break or loss of job is possible now.', 'चल रही {p} दशा 8वें या 12वें को छूती है: अभी नौकरी में विराम या हानि संभव।')
          : bi('The running {p} periods touch the 8th or 12th: a break or loss of job is possible now.', 'चल रही {p} दशाएं 8वें या 12वें को छूती हैं: अभी नौकरी में विराम या हानि संभव।'), { p: hurt.map((n) => c.gName(n.lord)).join(', ') })
        : c.t(bi('The running periods do not touch the 8th or 12th.', 'चल रही दशाएं 8वें या 12वें को नहीं छूतीं।')),
      m: marakaHouses.length
        ? c.f(bi('The 4th lord {p} acts as a maraka ({hs}): the next job comes away from home — relocate to search.', 'चतुर्थेश {p} मारक ({hs}): अगली नौकरी घर से दूर — स्थान बदलकर खोजें।'), { p: c.gName(L4), hs: marakaHouses.map(c.ord).join(', ') })
        : c.f(bi('The 4th lord {p} is not a maraka.', 'चतुर्थेश {p} मारक नहीं।'), { p: c.gName(L4) }),
    }),
  })
  const dl = cands[0]
  out.push(dl
    ? {
      id: 'drop-lift', label: c.t(bi('The planet that drops and lifts', 'गिराने और उठाने वाला ग्रह')), tone: 'info',
      text: c.f(bi('{p} touches the {l} (fall) and the {g} (rise){k}: the same planet that causes a drop brings the recovery. Read its periods first, and work back from past events to confirm.{n}', '{p} {l} (गिरावट) और {g} (उत्थान) को छूता है{k}: जो ग्रह गिराता है वही उबारता है। पहले इसकी दशाएं पढ़ें, और पिछली घटनाओं से उल्टा मिलाकर पुष्टि करें।{n}'), {
        p: c.gName(dl.id), l: dl.l.map(c.ord).join(', '), g: dl.g.map(c.ord).join(', '),
        k: dl.id === L10 ? c.t(bi(', and it is the 10th lord', ', और यह दशमेश है')) : c.tenLink(dl.id) ? c.t(bi(', and it is tied to the 10th', ', और यह 10वें से जुड़ा')) : '',
        n: (() => { const u = upcoming(c, dl.id, at); return u.length ? c.f(bi(' Next periods: {p}.', ' अगली दशाएं: {p}।'), { p: u.join('; ') }) : '' })(),
      }),
    }
    : { id: 'drop-lift', label: c.t(bi('The planet that drops and lifts', 'गिराने और उठाने वाला ग्रह')), tone: 'pass', text: c.t(bi('No planet joins a loss house with a gain house — falls and rises come from different planets.', 'कोई ग्रह हानि भाव को लाभ भाव से नहीं जोड़ता — गिरावट और उत्थान अलग ग्रहों से।')) })
  return out
}

// ── Karma circuit: 5th → 9th → Mars → 10th, Mars against Saturn, the recurring energy ──

/** Lords of houses a and b are the same, linked, or sit in each other's house. */
function lordLink(c: PCtx, a: number, b: number): boolean {
  const A = c.lordOf(a), B = c.lordOf(b)
  return A === B || c.linked(A, B) || c.house(A) === b || c.house(B) === a
}
const yesNo = (c: PCtx, v: boolean) => c.t(v ? bi('linked', 'जुड़े') : bi('apart', 'अलग'))

function buildFlow(c: PCtx): Check[] {
  const out: Check[] = []
  const L1 = c.lordOf(1), L5 = c.lordOf(5), L9 = c.lordOf(9), L10 = c.lordOf(10)

  const l59 = lordLink(c, 5, 9), l910 = lordLink(c, 9, 10)
  const maOn = c.tenLink('Ma') || c.linked('Ma', L9) || L9 === 'Ma'
  const n = [l59, maOn, l910].filter(Boolean).length
  out.push({
    id: 'circuit', label: c.t(bi('Karma circuit: 5th → 9th → Mars → 10th', 'कर्म परिपथ: 5वां → 9वां → मंगल → 10वां')), tone: n === 3 ? 'pass' : n ? 'info' : 'warn',
    text: c.f(bi('5th–9th {a}; Mars {m} the 9th lord or the 10th; 9th–10th {b}. {v}', '5–9 {a}; मंगल नवमेश या 10वें से {m}; 9–10 {b}। {v}'), {
      a: yesNo(c, l59), b: yesNo(c, l910), m: c.t(maOn ? bi('reaches', 'जुड़ता') : bi('does not reach', 'नहीं जुड़ता')),
      v: c.t(n === 3
        ? bi('Stored past karma passes the filter of destiny and Mars pushes it into the work: the karma is clear and gets done.', 'संचित कर्म भाग्य की छलनी से गुज़रता है और मंगल उसे काम में धकेलता है: कर्म स्पष्ट है और होता है।')
        : n ? bi('Part of the circuit runs; find where it breaks — that is where the delay or confusion sits.', 'परिपथ का कुछ भाग चलता है; देखें कहां टूटता है — देर या उलझन वहीं है।')
          : bi('The circuit is open: the karma is found through effort and other houses, not handed down.', 'परिपथ खुला है: कर्म प्रयास और दूसरे भावों से मिलता है, विरासत में नहीं।')),
    }),
  })

  const ma = c.power('Ma'), sa = c.power('Sa')
  let tone: Tone = 'info'
  let v: Bi
  if (ma < 4.5 && sa >= 6) { tone = 'warn'; v = bi('Weak Mars, strong Saturn: plans the whole framework but struggles to start and act; once started, finishes before getting up.', 'कमज़ोर मंगल, बलवान शनि: पूरा ढांचा योजना में बनाता है पर शुरू करने और करने में कठिनाई; एक बार शुरू किया तो पूरा करके ही उठता है।') }
  else if (ma < 4.5 && sa < 4.5) { tone = 'warn'; v = bi('Mars and Saturn both weak: planning and execution both take time.', 'मंगल और शनि दोनों कमज़ोर: योजना और क्रियान्वयन दोनों में समय लगता है।') }
  else if (ma < 4.5) { tone = 'warn'; v = bi('Mars is weak: the person knows the goal and the destination but does not move — focus without effort.', 'मंगल कमज़ोर: लक्ष्य और मंज़िल पता है पर कदम नहीं उठता — ध्यान है, प्रयास नहीं।') }
  else if (ma >= 6 && sa < 5) { tone = 'warn'; v = bi('Strong Mars, weak Saturn: starts fast and succeeds, but the success does not last.', 'बलवान मंगल, कमज़ोर शनि: तेज़ी से शुरू करता है और सफल होता है, पर सफलता टिकती नहीं।') }
  else if (ma >= 5.5 && sa >= 5.5) { tone = 'pass'; v = bi('Mars starts and Saturn finishes: action and a lasting outcome.', 'मंगल शुरू करता है और शनि पूरा कराता है: कार्रवाई और टिकाऊ परिणाम।') }
  else v = bi('Mars and Saturn are average: results come at the pace of effort.', 'मंगल और शनि सामान्य: परिणाम प्रयास की गति से आते हैं।')
  const timid = c.house('Su') === 1 && ma < 5
  out.push({
    id: 'mars-saturn', label: c.t(bi('Mars starts, Saturn finishes', 'मंगल शुरू करता है, शनि पूरा कराता है')), tone,
    text: c.f(bi('Mars {m}/10, Saturn {s}/10. {v}{x}', 'मंगल {m}/10, शनि {s}/10। {v}{x}'), {
      m: ma, s: sa, v: c.t(v) + (c.conj('Ma', 'Sa') ? c.t(bi(' Joined together they also delay: work starts, results come late.', ' साथ बैठकर ये देर भी कराते हैं: काम शुरू होता है, परिणाम देर से।')) : ''),
      x: timid ? c.t(bi(' The Sun in the lagna with a weak Mars: confident outside, timid inside — needs a clear brief and reassurance.', ' लग्न में सूर्य और कमज़ोर मंगल: बाहर से आत्मविश्वासी, भीतर से डरपोक — स्पष्ट निर्देश और भरोसा चाहिए।')) : '',
    }),
  })

  // The recurring energy across the lords of 1, 5, 9, 10.
  const lords = [L1, L5, L9, L10]
  const scored = NINE.filter((id) => c.g(id)).map((id) => {
    let s = lords.filter((l) => l === id).length
    for (const l of lords) if (l !== id && (c.linked(id, l) || c.conj(id, l))) s += 0.5
    return { id, s }
  }).sort((a, b) => b.s - a.s || c.power(b.id) - c.power(a.id))
  const top = scored[0]!
  out.push({
    id: 'pattern', label: c.t(bi('The recurring energy (1, 5, 9, 10)', 'बार-बार आने वाली ऊर्जा (1, 5, 9, 10)')), tone: top.s >= 2 ? 'pass' : 'info',
    text: c.f(bi('Lords of the 1st, 5th, 9th and 10th: {l}. The energy that repeats is {p} — {d}. Read the karma field through it, then check the Sun, Mars and Saturn.', '1, 5, 9, 10 के स्वामी: {l}। बार-बार आने वाली ऊर्जा {p} — {d}। कर्म क्षेत्र इसी से पढ़ें, फिर सूर्य, मंगल और शनि देखें।'), {
      l: lords.map(c.gName).join(', '), p: c.gName(top.id), d: c.t(PLANET_ROLE[top.id].domains).replace(/[.।]\s*$/, ''),
    }),
  })

  if (c.linked('Su', 'Sa') || c.conj('Su', 'Sa')) {
    out.push({ id: 'boss-system', label: c.t(bi('Sun (boss) meets Saturn (system)', 'सूर्य (बॉस) और शनि (तंत्र) का मिलन')), tone: 'info',
      text: c.t(bi('Work runs through hierarchy and rules; friction with bosses or the system is part of the story, and so is a place inside a big structure.', 'काम पदानुक्रम और नियमों से चलता है; बॉस या तंत्र से टकराव कहानी का हिस्सा है, और बड़े ढांचे में जगह भी।')) })
  }
  return out
}

// ── Dharma as a profession ──

function buildDharma(c: PCtx): Check[] {
  const out: Check[] = []
  const L1 = c.lordOf(1), L2 = c.lordOf(2), L5 = c.lordOf(5), L7 = c.lordOf(7), L9 = c.lordOf(9), L10 = c.lordOf(10), L11 = c.lordOf(11), L12 = c.lordOf(12)

  const un: string[] = []
  if (c.house(L1) === 9) un.push(c.t(bi('lagna lord in the 9th', 'लग्नेश 9वें में')))
  if (c.house(L10) === 9 && L10 !== L1) un.push(c.t(bi('10th lord in the 9th', 'दशमेश 9वें में')))
  if (c.house(L9) === 10) un.push(c.t(bi('9th lord in the 10th', 'नवमेश 10वें में')))
  if (c.house(L9) === 11 && c.house(L11) === 1) un.push(c.t(bi('9th lord in the 11th and 11th lord in the lagna', 'नवमेश 11वें में और एकादशेश लग्न में')))
  if (c.house(L5) === 10) un.push(c.t(bi('5th lord in the 10th', 'पंचमेश 10वें में')))
  if (L10 !== 'Ju' && c.linked('Ju', L10)) un.push(c.t(bi('Jupiter on the 10th lord', 'दशमेश पर गुरु')))
  if (c.house('Ju') === 9 || c.house('Ju') === 10) un.push(c.f(bi('Jupiter in the {h}', 'गुरु {h} भाव में'), { h: c.ord(c.house('Ju')) }))
  const strongUnion = un.length >= 3
  out.push({
    id: 'union', label: c.t(bi('Dharma meets karma', 'धर्म और कर्म का मिलन')), tone: strongUnion ? 'pass' : un.length ? 'info' : 'warn',
    text: c.f(bi('{w}. {v}', '{w}। {v}'), {
      w: un.join('; ') || c.t(bi('No 9th–10th meeting', '9–10 का मिलन नहीं')),
      v: c.t(strongUnion
        ? bi('Dharma and karma meet again and again: priestly work, scripture, temple, ashram or teaching of dharma is a real profession here. Read the Sun as the soul and mantra and Rahu as maya.', 'धर्म और कर्म बार-बार मिलते हैं: पुरोहित कर्म, शास्त्र, मंदिर, आश्रम या धर्म की शिक्षा यहां वास्तविक पेशा है। सूर्य को आत्मा और मंत्र, राहु को माया पढ़ें।')
        : un.length ? bi('Dharma colours the work but is not the work itself.', 'धर्म काम को रंग देता है पर स्वयं काम नहीं।') : bi('Read the career through the usual houses.', 'करियर सामान्य भावों से पढ़ें।')),
    }),
  })

  const sp: string[] = []
  if (c.house(L5) === 10 && (c.conj(L5, 'Su') || c.conj(L5, 'Me') || L5 === 'Su' || L5 === 'Me')) sp.push(c.t(bi('5th lord in the 10th with the Sun or Mercury', 'पंचमेश 10वें में सूर्य या बुध के साथ')))
  if (c.conj('Su', 'Me') && (c.tenLink('Su') || [9, 11, 2].includes(c.house('Su')))) sp.push(c.t(bi('Sun with Mercury on a dharma or income house', 'धर्म या आय भाव पर सूर्य-बुध')))
  if (c.linked(L2, L9) || c.linked(L2, L10) || L2 === L9) sp.push(c.t(bi('2nd lord tied to the 9th or 10th lord', 'द्वितीयेश नवमेश या दशमेश से जुड़ा')))
  if (c.linkedHouse('Ju', 3) || c.linkedHouse('Ju', 2)) sp.push(c.t(bi('Jupiter on the 2nd or 3rd', '2रे या 3रे पर गुरु')))
  out.push({
    id: 'speech', label: c.t(bi('Earning by the spoken word', 'वाणी से कमाई')), tone: sp.length >= 2 ? 'pass' : sp.length ? 'info' : 'warn',
    text: c.f(bi('{w}. {v}', '{w}। {v}'), {
      w: sp.join('; ') || c.t(bi('Speech is not tied to the career', 'वाणी करियर से नहीं जुड़ी')),
      v: c.t(sp.length >= 2 ? bi('The work keeps the person speaking — mantra, discourse, katha, teaching or counsel.', 'काम व्यक्ति को बोलते रखता है — मंत्र, प्रवचन, कथा, अध्यापन या परामर्श।') : bi('Speech supports the work but does not carry it.', 'वाणी काम का साथ देती है पर उसे नहीं चलाती।')),
    }),
  })

  const ren: string[] = []
  if (c.conj('Ju', 'Ke')) ren.push(c.f(bi('Jupiter with Ketu{r}', 'गुरु केतु के साथ{r}'), { r: c.g('Ju')?.isRetro ? c.t(bi(', retrograde', ', वक्री')) : '' }))
  if (c.house('Mo') === 12 || c.house('Ju') === 12) ren.push(c.t(bi('Moon or Jupiter in the 12th', '12वें में चंद्र या गुरु')))
  if (c.aspects('Ju', c.rashi('Sa')) && c.aspects('Sa', c.rashi('Ju'))) ren.push(c.t(bi('Jupiter and Saturn aspect each other', 'गुरु और शनि की परस्पर दृष्टि')))
  const tri = [L1, L5, L9, L12]
  let triLinks = 0
  for (let i = 0; i < tri.length; i++) for (let j = i + 1; j < tri.length; j++) if (tri[i] === tri[j] || c.linked(tri[i]!, tri[j]!)) triLinks++
  if (triLinks >= 3) ren.push(c.f(bi('lords of 1, 5, 9 and 12 linked ({n} ties)', '1, 5, 9, 12 के स्वामी जुड़े ({n} संबंध)'), { n: triLinks }))
  if (c.house(L10) === 12) ren.push(c.t(bi('10th lord in the 12th', 'दशमेश 12वें में')))

  const home: string[] = []
  const saSign = c.rashi('Sa')
  if (c.house('Sa') === 2 && (EXALT.Sa === saSign || OWN.Sa?.includes(saSign))) home.push(c.t(bi('Saturn strong in the 2nd', '2रे में बलवान शनि')))
  if ((c.linked(L2, L9) || c.linked(L11, L9)) && Math.max(c.power(L2), c.power(L11)) >= 6) home.push(c.t(bi('2nd or 11th lord strong and tied to the 9th lord', 'द्वितीयेश या एकादशेश बलवान और नवमेश से जुड़ा')))
  if (c.house('Ve') === 11) home.push(c.t(bi('Venus in the 11th', '11वें में शुक्र')))
  if (c.power(L7) >= 6) home.push(c.f(bi('7th lord {p} strong', 'सप्तमेश {p} बलवान'), { p: c.gName(L7) }))

  const renounce = ren.length >= 3 && ren.length > home.length
  out.push({
    id: 'renounce', label: c.t(bi('Renunciate or householder', 'संन्यासी या गृहस्थ')), tone: renounce ? 'warn' : ren.length ? 'info' : 'pass',
    text: c.f(bi('Pull away: {r}. Pull to the home: {h}. {v}', 'संसार से दूर का खिंचाव: {r}। गृहस्थी का खिंचाव: {h}। {v}'), {
      r: ren.join('; ') || '—', h: home.join('; ') || '—',
      v: c.t(renounce
        ? bi('The renunciate pull is strong — such a chart may write nothing but renunciation; the dasha of the dominant planet can trigger leaving home.', 'संन्यास का खिंचाव प्रबल — ऐसी कुंडली में संन्यास के सिवा कुछ न लिखा हो सकता है; प्रमुख ग्रह की दशा घर छोड़ने का ट्रिगर बन सकती है।')
        : ren.length && strongUnion ? bi('A householder who earns through dharma, not a renunciate.', 'संन्यासी नहीं, धर्म से कमाने वाला गृहस्थ।')
          : ren.length ? bi('Some pull toward spirituality, held by worldly ties.', 'आध्यात्म की ओर कुछ खिंचाव, जिसे सांसारिक बंधन थामे हैं।') : bi('No renunciate pull.', 'संन्यास का खिंचाव नहीं।')),
    }),
  })

  const inc: string[] = []
  if ([2, 11].includes(c.house(L9))) inc.push(c.f(bi('9th lord in the {h}', 'नवमेश {h} भाव में'), { h: c.ord(c.house(L9)) }))
  if ([2, 11].includes(c.house(L12)) && L12 !== L9) inc.push(c.f(bi('12th lord in the {h}', 'द्वादशेश {h} भाव में'), { h: c.ord(c.house(L12)) }))
  if (c.linked(L2, L5) || L2 === L5) inc.push(c.t(bi('2nd lord tied to the 5th lord (followers)', 'द्वितीयेश पंचमेश से जुड़ा (अनुयायी)')))
  if ((c.house(L1) === 11 || c.house(L10) === 11) && c.house(L1) === c.house(L10)) inc.push(c.t(bi('lagna and 10th lords together in the 11th (community service)', 'लग्नेश और दशमेश साथ 11वें में (समाज सेवा)')))
  out.push({
    id: 'dharma-income', label: c.t(bi('Income from dharma', 'धर्म से आय')), tone: inc.length >= 2 ? 'pass' : inc.length ? 'info' : 'warn',
    text: c.f(bi('{w}. {v}', '{w}। {v}'), {
      w: inc.join('; ') || c.t(bi('The 9th and 12th do not feed the income houses', '9वां और 12वां आय भावों को नहीं जोड़ते')),
      v: c.t(inc.length >= 2 ? bi('Money can come through dharma: rituals and their fees, temple salary, followers, and foreign patrons when the 12th joins.', 'धन धर्म से आ सकता है: अनुष्ठान और दक्षिणा, मंदिर का वेतन, अनुयायी, और 12वां जुड़े तो विदेशी यजमान।') : inc.length ? bi('One channel of income through dharma or followers is open; it is not the main source.', 'धर्म या अनुयायियों से आय का एक रास्ता खुला है; यह मुख्य स्रोत नहीं।') : bi('Income does not run through dharma.', 'आय धर्म से नहीं चलती।')),
    }),
  })

  const full = c.house('Ju') === 9 && c.house('Su') === 3 && c.house('Ma') === 3
  const part = !full && c.conj('Su', 'Ma') && c.aspects('Ju', c.rashi('Su'))
  out.push({
    id: 'temple', label: c.t(bi('Temple yoga', 'मंदिर योग')), tone: full ? 'pass' : part ? 'info' : 'warn',
    text: c.t(full
      ? bi('Jupiter in the 9th aspects the Sun and Mars in the 3rd: builds a temple, small or large.', '9वें में गुरु की दृष्टि 3रे में सूर्य-मंगल पर: मंदिर बनवाता है, छोटा हो या बड़ा।')
      : part ? bi('Jupiter aspects the Sun with Mars, but not from the 9th onto the 3rd: support for a temple or shrine rather than building one.', 'गुरु की दृष्टि सूर्य-मंगल पर, पर 9वें से 3रे पर नहीं: मंदिर बनवाने से अधिक उसमें सहयोग।')
        : bi('Not present: needs Jupiter in the 9th and the Sun with Mars in the 3rd.', 'उपस्थित नहीं: 9वें में गुरु और 3रे में सूर्य-मंगल चाहिए।')),
  })
  return out
}

// ── Sectors by base planet, and book yogas ──

interface Sector { id: string; base: GrahaId[]; name: Bi; top: Bi; mid: Bi; low: Bi }
const SECTORS: Sector[] = [
  { id: 'medical', base: ['Su'], name: bi('Medical (Sun, with the Moon or Mars)', 'चिकित्सा (सूर्य, चंद्र या मंगल के साथ)'), top: bi('specialist, surgeon, head of a hospital', 'विशेषज्ञ, सर्जन, अस्पताल प्रमुख'), mid: bi('practising doctor, Ayurveda or homoeopathy', 'चिकित्सक, आयुर्वेद या होम्योपैथी'), low: bi('pharmacy, paramedical, hospital support', 'फार्मेसी, पैरामेडिकल, अस्पताल सहायता') },
  { id: 'government', base: ['Su'], name: bi('Government and bureaucracy (Sun)', 'सरकार और नौकरशाही (सूर्य)'), top: bi('senior administrator or director', 'वरिष्ठ प्रशासक या निदेशक'), mid: bi('officer in the middle grades', 'मध्य श्रेणी का अधिकारी'), low: bi('clerical government post', 'सरकारी लिपिक पद') },
  { id: 'uniform', base: ['Ma'], name: bi('Police, army, navy, air force (Mars)', 'पुलिस, सेना, नौसेना, वायुसेना (मंगल)'), top: bi('army officer, police chief, commissioned ranks', 'सेना अधिकारी, पुलिस प्रमुख, कमीशंड पद'), mid: bi('police, navy or air force ranks', 'पुलिस, नौसेना या वायुसेना के पद'), low: bi('paramilitary, security, guard duty', 'अर्धसैनिक, सुरक्षा, पहरेदारी') },
  { id: 'discipline', base: ['Sa'], name: bi('Uniform for discipline (Saturn)', 'अनुशासन की वर्दी (शनि)'), top: bi('runs a system: operations and administration', 'तंत्र चलाता है: संचालन और प्रशासन'), mid: bi('disciplined service with rules and a uniform', 'नियम और वर्दी वाली अनुशासित सेवा'), low: bi('routine duty or labour in a uniform', 'वर्दी में नियमित ड्यूटी या श्रम') },
  { id: 'journalism', base: ['Me'], name: bi('Journalism and writing (Mercury)', 'पत्रकारिता और लेखन (बुध)'), top: bi('editor, anchor, author', 'संपादक, एंकर, लेखक'), mid: bi('reporter or writer on a desk', 'रिपोर्टर या डेस्क लेखक'), low: bi('copy, typing, data entry', 'नकल, टाइपिंग, डेटा प्रविष्टि') },
  { id: 'it', base: ['Me', 'Ra'], name: bi('IT and software (Mercury with Rahu)', 'आईटी और सॉफ़्टवेयर (बुध-राहु)'), top: bi('architect, founder, product or AI lead', 'आर्किटेक्ट, संस्थापक, उत्पाद या एआई प्रमुख'), mid: bi('developer or analyst', 'डेवलपर या विश्लेषक'), low: bi('support and operations', 'सहायता और संचालन') },
  { id: 'guidance', base: ['Ju'], name: bi('Banking, teaching, counselling (Jupiter)', 'बैंकिंग, अध्यापन, परामर्श (गुरु)'), top: bi('bank head, professor, senior advisor', 'बैंक प्रमुख, प्राध्यापक, वरिष्ठ सलाहकार'), mid: bi('bank officer, teacher, counsellor', 'बैंक अधिकारी, शिक्षक, परामर्शदाता'), low: bi('clerk, tutor, sale of financial products', 'लिपिक, ट्यूटर, वित्तीय उत्पादों की बिक्री') },
  { id: 'moon', base: ['Mo'], name: bi('Food, farming, chemistry (Moon)', 'भोजन, खेती, रसायन (चंद्र)'), top: bi('farm or food-business owner, chemical engineer, researcher', 'फार्म या खाद्य व्यवसाय का मालिक, रासायनिक इंजीनियर, शोधकर्ता'), mid: bi('restaurant, chemist shop, dairy', 'रेस्टोरेंट, केमिस्ट दुकान, डेयरी'), low: bi('kitchen, field or shop work', 'रसोई, खेत या दुकान का काम') },
]

function buildSectors(c: PCtx): Check[] {
  const L1 = c.lordOf(1), L10 = c.lordOf(10)
  return SECTORS.filter((s) => s.base.every((id) => c.g(id))).map((s) => {
    const w = r1(s.base.reduce((a, id) => a + c.power(id), 0) / s.base.length)
    const onCareer = s.base.some((id) => id === L1 || id === L10 || c.conj(id, L1) || c.conj(id, L10) || [1, 10].includes(c.house(id)) || c.aspects(id, c.signOfHouse(10)))
    const pair = s.base.length < 2 || c.conj(s.base[0]!, s.base[1]!) || c.linked(s.base[0]!, s.base[1]!)
    const lvl = w >= 7 ? s.top : w >= 5 ? s.mid : s.low
    const score = (onCareer ? 1 : 0) + (pair ? 0.5 : 0) + w / 10
    return {
      score,
      check: {
        id: `sector-${s.id}`, label: c.t(s.name), tone: (onCareer && pair && w >= 5 ? 'pass' : onCareer ? 'info' : 'warn') as Tone,
        text: c.f(bi('{p} {w}/10, {o}{x}. Energy points to: {l}.', '{p} {w}/10, {o}{x}। ऊर्जा इस ओर: {l}।'), {
          p: s.base.map(c.gName).join(' + '), w,
          o: c.t(onCareer ? bi('on the career', 'करियर पर') : bi('away from the career', 'करियर से दूर')),
          x: s.base.length > 1 && !pair ? c.t(bi(', the two are not linked', ', दोनों जुड़े नहीं')) : '',
          l: c.t(lvl),
        }),
      },
    }
  }).sort((a, b) => b.score - a.score).map((x) => x.check)
}

function buildClassical(c: PCtx): Check[] {
  const out: Check[] = []
  const h = (id: string) => c.house(id)
  const hit = (id: string, en: string, hi: string, why: Bi) => out.push({ id, label: c.t(bi(en, hi)), tone: 'info', text: c.t(why) })
  if (c.asc === 6 && h('Ju') === 3 && h('Sa') === 3 && h('Ve') === 4) hit('book-physician', 'Successful physician', 'सफल चिकित्सक', bi('Virgo lagna, Jupiter and Saturn in the 3rd, Venus in the 4th aspecting the 10th.', 'कन्या लग्न, गुरु-शनि 3रे में, शुक्र 4थे में 10वें पर दृष्टि।'))
  if (c.asc === 8 && h('Su') === 7 && h('Ma') === 7 && h('Me') === 7) hit('book-doctor', 'Medical practitioner', 'चिकित्सक', bi('Scorpio lagna, the 10th lord Sun in the 7th with Mars and the 8th lord Mercury.', 'वृश्चिक लग्न, दशमेश सूर्य 7वें में मंगल और अष्टमेश बुध के साथ।'))
  if (c.asc === 10 && h('Ve') === 7 && h('Me') === 7 && h('Mo') === 7 && c.aspects('Ju', c.signOfHouse(7))) hit('book-film', 'Famous film star', 'प्रसिद्ध फिल्म सितारा', bi('Capricorn lagna, the 10th lord Venus with the 9th lord Mercury and the 7th lord Moon in the 7th, aspected by Jupiter.', 'मकर लग्न, दशमेश शुक्र नवमेश बुध और सप्तमेश चंद्र के साथ 7वें में, गुरु की दृष्टि।'))
  if (c.conj('Ma', 'Ve')) hit('book-ma-ve', 'Mars with Venus', 'मंगल-शुक्र', bi('Vehicles and driving, or lower-grade work.', 'वाहन और ड्राइविंग, या निम्न श्रेणी का काम।'))
  if (c.conj('Me', 'Ju')) hit('book-me-ju', 'Mercury with Jupiter', 'बुध-गुरु', bi('A minister or an industrialist.', 'मंत्री या उद्योगपति।'))
  if (c.conj('Ju', 'Mo')) hit('book-ju-mo', 'Jupiter with the Moon', 'गुरु-चंद्र', bi('Journalism.', 'पत्रकारिता।'))
  if (c.conj('Me', 'Sa')) hit('book-me-sa', 'Mercury with Saturn', 'बुध-शनि', bi('Broking, postal service, library, books, ceramics, utensils and toys.', 'दलाली, डाक सेवा, पुस्तकालय, किताबें, चीनी मिट्टी, बर्तन और खिलौने।'))
  return out
}

// ── Career stages: first earning, the 6th, relocation, the 3rd ──

function buildStages(c: PCtx, at: Date): Check[] {
  const out: Check[] = []
  const birth = toDate(c.chart.meta?.birthDate)
  if (birth) {
    const from = new Date(birth.getTime()); from.setFullYear(from.getFullYear() + 16)
    let hit: { md: string; ad: string; s: Date; e: Date } | null = null
    for (const md of c.chart.dashas?.vimshottari ?? []) {
      for (const ad of md.children ?? []) {
        const s = toDate(ad.start), e = toDate(ad.end)
        if (!s || !e || e <= from) continue
        if (c.touches(md.lord).includes(2) || c.touches(ad.lord).includes(2)) { hit = { md: md.lord, ad: ad.lord, s: s < from ? from : s, e }; break }
      }
      if (hit) break
    }
    if (hit) {
      const age = Math.floor((hit.s.getTime() - birth.getTime()) / (365.25 * 864e5))
      out.push({ id: 'first-earning', label: c.t(bi('First earning (2nd activated)', 'पहली कमाई (2रा सक्रिय)')), tone: 'info',
        text: c.f(bi('{p} ({s} → {e}), from about age {a}: the 2nd wakes up and the first earning starts. Then come initiation, process, validating the skills (an early struggle even in a family business) and finally manifestation.', '{p} ({s} → {e}), लगभग {a} वर्ष से: 2रा जागता है और पहली कमाई शुरू होती है। फिर आते हैं आरंभ, प्रक्रिया, कौशल की पुष्टि (पारिवारिक व्यापार में भी शुरुआती संघर्ष) और अंत में प्रकटीकरण।'), {
          p: `${c.gName(hit.md)} / ${c.gName(hit.ad)}`, s: ymd(hit.s), e: ymd(hit.e), a: age,
        }) })
    }
  }

  const L6 = c.lordOf(6)
  const exit6 = c.touches(L6).some((h) => h === 8 || h === 12)
  const n6 = upcoming(c, L6, at)
  out.push({ id: 'sixth', label: c.t(bi('6th: promotion, suspension, termination', '6ठा: पदोन्नति, निलंबन, बर्खास्तगी')), tone: exit6 ? 'warn' : c.power(L6) >= 5.5 ? 'pass' : 'info',
    text: c.f(bi('6th lord {p} {w}/10{x}. The 6th is the 9th from the 10th — the destiny of the job: promotions, suspension, termination and premature retirement are timed by its periods.{n}', 'षष्ठेश {p} {w}/10{x}। 6ठा 10वें से 9वां है — नौकरी का भाग्य: पदोन्नति, निलंबन, बर्खास्तगी और समय से पहले सेवानिवृत्ति इसकी दशाओं से।{n}'), {
      p: c.gName(L6), w: c.power(L6),
      x: exit6 ? c.t(bi(', touching the 8th or 12th — a forced exit (made to resign, not fired) is possible', ', 8वें या 12वें को छूता — मजबूरी में नौकरी छोड़ना (निकाला नहीं, छोड़ने पर विवश) संभव')) : '',
      n: n6.length ? c.f(bi(' Next 6th-lord periods: {p}.', ' अगली षष्ठेश दशाएं: {p}।'), { p: n6.join('; ') }) : '',
    }) })

  const L4 = c.lordOf(4), L9 = c.lordOf(9), L10 = c.lordOf(10)
  const reloc = [L9, L10].some((x) => x === L4 || c.linked(x, L4)) || [9, 10].includes(c.house(L4)) || c.house(L9) === 4 || c.house(L10) === 4
  const s10 = c.signOfHouse(10)
  const mode = [1, 4, 7, 10].includes(s10) ? bi('Movable 10th sign: transfers and changes come easily', 'चर राशि का 10वां: तबादले और बदलाव आसानी से') : [2, 5, 8, 11].includes(s10) ? bi('Fixed 10th sign: tends to stay put', 'स्थिर राशि का 10वां: टिके रहने की प्रवृत्ति') : bi('Dual 10th sign: changes come in pairs or by choice', 'द्विस्वभाव राशि का 10वां: बदलाव दोहरे या अपनी पसंद से')
  out.push({ id: 'relocate', label: c.t(bi('Job change with relocation', 'स्थान बदलकर नौकरी बदलना')), tone: reloc ? 'warn' : 'info',
    text: c.f(bi('{r} {m}.', '{r} {m}।'), {
      r: c.t(reloc ? bi('The 4th is tied to the 9th or 10th: a job change also means leaving the city.', '4था 9वें या 10वें से जुड़ा: नौकरी बदलने के साथ शहर भी छूटता है।') : bi('The 4th is not tied to the 9th or 10th: job changes need not move the home.', '4था 9वें या 10वें से नहीं जुड़ा: नौकरी बदलने पर घर बदलना ज़रूरी नहीं।')),
      m: c.t(mode),
    }) })

  const L3 = c.lordOf(3)
  const running3 = [c.md, c.ad].some((n) => n?.lord === L3)
  const n3 = upcoming(c, L3, at, 1)
  out.push({ id: 'third-period', label: c.t(bi('3rd-lord period: business luck and the father', 'तृतीयेश दशा: व्यापार का भाग्य और पिता')), tone: running3 ? 'warn' : 'info',
    text: c.f(bi('3rd lord {p}{r}. The 3rd is the 9th from the 7th — the fortune of a business — and the 7th from the 9th, so its periods are tense for the father: effort, hobbies and travel rise, keep an eye on him.{n}', 'तृतीयेश {p}{r}। 3रा 7वें से 9वां है — व्यापार का भाग्य — और 9वें से 7वां, इसलिए इसकी दशाएं पिता के लिए तनाव भरी: प्रयास, शौक और यात्राएं बढ़ती हैं, उनका ध्यान रखें।{n}'), {
      p: c.gName(L3), r: running3 ? c.t(bi(' — running now', ' — अभी चल रही')) : '',
      n: !running3 && n3.length ? c.f(bi(' Next: {p}.', ' अगली: {p}।'), { p: n3.join('; ') }) : '',
    }) })
  return out
}

// ── Mars in detail, the halves of the chart, responsibility ──

const LUNAR = [1, 2, 3, 4, 5], SOLAR = [7, 8, 9, 10, 11]

function buildMarsChecks(c: PCtx): Check[] {
  const out: Check[] = []
  const ids = NINE.filter((id) => c.g(id))
  const inH = (hs: number[]) => ids.filter((id) => hs.includes(c.house(id)))
  const lun = inH(LUNAR), sol = inH(SOLAR), cut = inH([6, 12]), low = inH([1, 2, 3, 4, 5, 6]), up = inH([7, 8, 9, 10, 11, 12])
  const lean = sol.length >= lun.length + 3 ? bi('The chart leans to the solar (brighter) side.', 'कुंडली सौर (उजले) भाग की ओर झुकी है।') : lun.length >= sol.length + 3 ? bi('The chart leans to the lunar (darker) side.', 'कुंडली चांद्र (गहरे) भाग की ओर झुकी है।') : bi('The two sides are close to balanced.', 'दोनों भाग लगभग संतुलित।')
  const names = (xs: string[]) => xs.length ? xs.map(c.gName).join(', ') : '—'
  out.push({ id: 'halves', label: c.t(bi('Solar and lunar, upper and lower halves', 'सौर-चांद्र, ऊपरी-निचला भाग')), tone: 'info',
    text: c.f(bi('Lunar side (1–5): {l}. Solar side (7–11): {s}. On the cut (6, 12): {k}. Lower half (1–6): {a} planets; upper half (7–12): {b}. {v} Career breaks and failures are read from these halves when the alignment is off.', 'चांद्र भाग (1–5): {l}। सौर भाग (7–11): {s}। कटान पर (6, 12): {k}। निचला भाग (1–6): {a} ग्रह; ऊपरी भाग (7–12): {b}। {v} जब मेल न हो, करियर के विराम और विफलताएं इन्हीं भागों से पढ़ी जाती हैं।'), {
      l: names(lun), s: names(sol), k: names(cut), a: low.length, b: up.length, v: c.t(lean),
    }) })

  if (c.g('Ma')) {
    const h = c.house('Ma'), nak = c.g('Ma')!.nakshatraIndex, w = c.power('Ma')
    const parts: string[] = []
    const HOUSE: Partial<Record<number, Bi>> = {
      10: bi('Mars in the 10th: the profession itself is the battlefield.', '10वें में मंगल: पेशा ही रणभूमि है।'),
      6: bi('Mars in the 6th: competition and service.', '6ठे में मंगल: प्रतिस्पर्धा और सेवा।'),
      8: bi('Mars in the 8th: research and hidden work.', '8वें में मंगल: शोध और छिपा काम।'),
      3: bi('Mars in the 3rd: effort, risk, media — speech turns harsh if Mars is not balanced.', '3रे में मंगल: प्रयास, जोखिम, मीडिया — मंगल संतुलित न हो तो वाणी कठोर।'),
    }
    parts.push(c.t(HOUSE[h] ?? bi('The house of Mars sets the battlefield; the planet stays the same, the field changes.', 'मंगल का भाव रणभूमि तय करता है; ग्रह वही, क्षेत्र बदलता है।')))
    if (nak === 2) parts.push(c.t(bi('Krittika Mars: cutting, surgery, discipline and control; often hired for emergencies and fights, and changes place every year or two.', 'कृत्तिका का मंगल: काटना, शल्य, अनुशासन और नियंत्रण; अक्सर आपात और संघर्ष की स्थिति में रखा जाता है, और हर एक-दो साल में जगह बदलता है।')))
    else if (nak === 1) parts.push(c.t(bi('Bharani Mars: a post of discipline or control.', 'भरणी का मंगल: अनुशासन या नियंत्रण का पद।')))
    else parts.push(c.f(bi('Mars in {n}: the planet gives the category, its nakshatra the specialisation.', '{n} में मंगल: ग्रह श्रेणी देता है, उसका नक्षत्र विशेषज्ञता।'), { n: c.nakName(nak) }))
    if (c.conj('Ma', 'Me') && c.conj('Ma', 'Su')) parts.push(c.t(bi('Mars with Mercury and the Sun: engineering, coding or trading.', 'मंगल, बुध और सूर्य साथ: इंजीनियरिंग, कोडिंग या ट्रेडिंग।')))
    if (LUNAR.includes(h)) parts.push(c.t(bi('On the lunar side Mars is cautious — a strategist more than a fighter.', 'चांद्र भाग में मंगल सतर्क — योद्धा से अधिक रणनीतिकार।')))
    if (w >= 6.5) parts.push(c.t(bi('A strong Mars gives survival instinct and composure — see the person in survival roles; it also brings high energy with high stress.', 'बलवान मंगल अस्तित्व की प्रवृत्ति और संयम देता है — व्यक्ति को अस्तित्व वाली भूमिकाओं में देखें; साथ में ऊंची ऊर्जा और ऊंचा तनाव।')))
    out.push({ id: 'mars-role', label: c.t(bi('Mars: the battlefield of the career', 'मंगल: करियर की रणभूमि')), tone: w >= 5.5 ? 'pass' : 'info', text: parts.join(' ') })
  }

  const soft = (id: string) => c.weak(id) || c.afflicted(id) || c.power(id) < 4.5
  const both = soft('Mo') && soft('Me')
  out.push({ id: 'responsibility', label: c.t(bi('Moon and Mercury: carrying responsibility', 'चंद्र और बुध: ज़िम्मेदारी निभाना')), tone: both ? 'warn' : 'pass',
    text: c.f(bi('Moon {m}/10, Mercury {e}/10. {v}', 'चंद्र {m}/10, बुध {e}/10। {v}'), {
      m: c.power('Mo'), e: c.power('Me'),
      v: c.t(both ? bi('Both are weak or afflicted: responsibility may be taken but is hard to complete — of a spouse, children, a home or a post.', 'दोनों कमज़ोर या पीड़ित: ज़िम्मेदारी ली तो जाती है पर पूरी करना कठिन — जीवनसाथी, बच्चे, घर या पद की।') : bi('At least one of them holds: responsibility can be carried.', 'इनमें से कम से कम एक संभला है: ज़िम्मेदारी निभाई जा सकती है।')),
    }) })
  return out
}

function buildLoops(c: PCtx): string[] {
  const out: string[] = []
  const mds = c.chart.dashas?.vimshottari ?? []
  for (const h of [5, 6, 8, 9, 10, 12]) {
    let run: DashaNode[] = []
    const flush = () => {
      if (run.length < 2) { run = []; return }
      const s = toDate(run[0]!.start), e = toDate(run[run.length - 1]!.end)
      const yrs = s && e ? (e.getTime() - s.getTime()) / (365.25 * 86_400_000) : 0
      if (yrs >= 30) out.push(c.f(bi('{y} years of mahadashas ({l}) tied to the {h} house ({t}) — a karmic loop; it breaks when the pattern stops repeating.', '{h} भाव ({t}) से जुड़ी {y} वर्ष की महादशाएं ({l}) — कार्मिक चक्र; पैटर्न दोहराना बंद होने पर टूटता है।'), { y: Math.round(yrs), l: run.map((n) => c.gName(n.lord)).join(' → '), h: c.ord(h), t: c.t(HOUSE_THEME[h]!) }))
      run = []
    }
    for (const md of mds) {
      if (c.touches(md.lord).includes(h)) run.push(md)
      else flush()
    }
    flush()
  }
  return out
}

function transitLon(jd: number, id: GrahaId, ayan: AyanamshaMode, nodeMode: NodeMode): { lon: number; speed: number } {
  if (id === 'Ke') { const r = getPlanetPosition(jd, NODE_IDS[nodeMode] ?? NODE_IDS.true, true, false, false, ayan); return { lon: ketuLongitude(r.longitude), speed: r.speed ?? 0 } }
  const pid = id === 'Ra' ? NODE_IDS[nodeMode] ?? NODE_IDS.true : PLANET_IDS[id as Exclude<GrahaId, 'Ke'>]
  const r = getPlanetPosition(jd, pid, true, false, false, ayan)
  return { lon: r.longitude, speed: r.speed ?? 0 }
}

function buildMoment(c: PCtx, at: Date): Moment {
  const lvl = [bi('Mahadasha', 'महादशा'), bi('Antardasha', 'अंतर्दशा'), bi('Pratyantar', 'प्रत्यंतर')]
  const nodes = [c.md, c.ad, c.pd].filter(Boolean) as DashaNode[]
  const periods = nodes.map((n, i) => ({
    level: c.t(lvl[i]!), lord: c.gName(n.lord), lordId: n.lord, start: ymd(toDate(n.start)), end: ymd(toDate(n.end)),
    phase: phasesOf(c, [n.lord], [1]).primary,
    themes: c.touches(n.lord).sort((a, b) => a - b).map((h) => c.t(HOUSE_THEME[h]!)).join('; '),
  }))
  const ph = phasesOf(c, nodes.map((n) => n.lord), [0.6, 1, 0.5].slice(0, nodes.length))
  const collapse = nodes.length >= 2 && collapseOf(c, nodes.map((n) => n.lord))

  const ayan = (c.chart.meta.settings?.ayanamsha ?? 'lahiri') as AyanamshaMode
  const nodeMode = (c.chart.meta.settings?.nodeMode ?? 'true') as NodeMode
  const jd = dateToJD(at)
  const moonSign = c.rashi('Mo')
  const A = c.chart.arudhas
  const L10 = c.lordOf(10)
  const triggers: string[] = []
  const transits: TransitRow[] = []
  const pos: Partial<Record<string, number>> = {}
  for (const id of NINE) {
    try { pos[id] = transitLon(jd, id, ayan, nodeMode).lon } catch { /* ephemeris unavailable */ }
  }
  for (const id of ['Sa', 'Ju', 'Ra', 'Ke', 'Ma'] as GrahaId[]) {
    const lon = pos[id]
    if (lon == null) continue
    const sign = Math.floor(lon / 30) + 1
    const fl = houseOf(sign, c.asc), fm = houseOf(sign, moonSign)
    const notes: string[] = []
    let tone: Tone = 'info'
    if (fl === 10 || fm === 10) { notes.push(c.t(bi('over the 10th (from lagna or Moon)', '10वें पर (लग्न या चंद्र से)'))); tone = id === 'Ju' ? 'pass' : 'warn' }
    if (sign === c.rashi(L10)) { notes.push(c.t(bi('over the natal 10th lord', 'जन्म के दशमेश पर'))); if (tone === 'info') tone = 'warn' }
    if (A?.A10 === sign) { notes.push(c.t(bi('activates the A10 (arudha of karma)', 'ए10 (कर्म का आरूढ़) सक्रिय'))); triggers.push(c.f(bi('{p} on the A10', '{p} ए10 पर'), { p: c.gName(id) })) }
    if (A?.A8 === sign) { notes.push(c.t(bi('activates the A8', 'ए8 सक्रिय'))); triggers.push(c.f(bi('{p} on the A8', '{p} ए8 पर'), { p: c.gName(id) })) }
    if (id !== 'Ju' && [6, 8, 12].includes(fl)) { notes.push(c.f(bi('{h} from lagna', 'लग्न से {h}'), { h: c.ord(fl) })); tone = 'warn' }
    if (id === 'Ju' && [2, 5, 11].includes(fl)) { notes.push(c.t(bi('growth houses (2, 5, 11)', 'वृद्धि भाव (2, 5, 11)'))); tone = 'pass' }
    for (const n of Array.from(new Set([L10, 'Su', 'Sa']))) {
      const g = c.g(n)
      if (!g) continue
      const d = Math.abs(((lon - g.lonSidereal + 540) % 360) - 180)
      if (d <= 1) { const s = c.f(bi('within 1° of natal {p}', 'जन्म के {p} से 1° के भीतर'), { p: c.gName(n) }); notes.push(s); triggers.push(`${c.gName(id)} — ${s}`); tone = 'warn' }
    }
    transits.push({ id, name: c.gName(id), signName: c.signName(sign), degree: r2(lon % 30), fromLagna: fl, fromMoon: fm, notes, tone })
  }
  for (const n of nodes.slice(0, 2)) {
    if (n.lord === 'Mo') continue
    const lon = pos[n.lord]
    const natal = c.g(n.lord)?.nakshatraIndex
    if (lon != null && natal != null && nakOf(lon) === natal) triggers.push(c.f(bi('Dasha lord {p} is transiting its own natal nakshatra ({n}) — a career shift can come with little warning.', 'दशा स्वामी {p} अपने जन्म नक्षत्र ({n}) से गोचर कर रहा है — करियर बदलाव बिना चेतावनी आ सकता है।'), { p: c.gName(n.lord), n: c.nakName(natal) }))
  }
  if (A?.A10 && nodes.some((n) => c.rashi(n.lord) === A.A10 || c.aspects(n.lord, A.A10))) triggers.push(c.t(bi('A running dasha lord works on the A10 — the profession\'s image is active.', 'चल रही दशा का स्वामी ए10 पर — पेशे की छवि सक्रिय।')))
  const text = c.f(bi('{p} phase{c}.', '{p} चरण{c}।'), { p: c.t(PHASE_NAME[ph.primary]), c: collapse ? c.t(bi(' — and the 6th, 8th and 12th are active together: guard against job loss or a business collapse', ' — और 6, 8, 12 साथ सक्रिय: नौकरी जाने या व्यापार ढहने से सावधान')) : '' })
  return { date: ymd(at), periods, transits, triggers, collapse, phase: ph.primary, text }
}

// ── Strength summary ──

function buildStrength(c: PCtx): StrengthReport {
  const planets = NINE.filter((id) => c.g(id)).map((id) => {
    const sb = c.chart.shadbala?.planets?.[id]
    const node = ['Ra', 'Ke'].includes(id)
    const d = c.d10(id)
    return {
      id, name: c.gName(id),
      rupas: sb && !node ? r2(sb.total) : null, required: sb && !node ? r2(sb.required) : null,
      pct: sb && !node && sb.required ? Math.round((sb.total / sb.required) * 100) : null,
      dignity: digText(c, id), d10: d ? c.t(DIGNITY[d.dignity] ?? DIGNITY.neutral) : '—',
      vimsopaka: c.chart.vimsopaka?.planets?.[id]?.dashavarga != null ? r1(c.chart.vimsopaka.planets[id]!.dashavarga) : null,
      power: c.power(id),
    }
  })
  const houses = [1, 2, 3, 5, 6, 7, 9, 10, 11, 12].map((h) => {
    const bb = c.chart.bhavaBala?.houses?.[h]
    const s = sav(c, h)
    return { house: h, rupa: bb ? r2(bb.totalRupa) : null, strong: bb ? bb.isStrong : null, sav: s, band: (s == null ? 'info' : s >= 28 ? 'pass' : s >= 25 ? 'warn' : 'fail') as Tone, theme: c.t(HOUSE_THEME[h]!) }
  })
  const L10 = c.lordOf(10)
  const bav = c.chart.ashtakavarga?.bav?.[L10]?.bindus?.[c.signOfHouse(10) - 1]
  return {
    planets, houses,
    tenthLordBav: c.chart.ashtakavarga ? { planet: c.gName(L10), bindus: bav ?? null, tone: bav == null ? 'info' : bav >= 5 ? 'pass' : bav >= 4 ? 'info' : 'warn' } : null,
    savTotal: c.chart.ashtakavarga?.savTotal ?? null,
    rules: buildSavRules(c),
  }
}

// ── Main ──

export function buildProfessionLab(chart: ChartOutput, opts: ProfessionLabOptions = {}): ProfessionLab {
  const lang = opts.lang ?? 'en'
  const now = opts.now ?? new Date()
  const at = opts.asOf ?? now
  const c = buildPCtx(chart, lang, at)
  const L1 = c.lordOf(1), L10 = c.lordOf(10)

  const planets = buildPlanets(c)
  const combos = buildCombos(c, COMBOS)
  const workMode = buildWorkMode(c)
  const d10 = buildD10(c)
  const karma = buildKarma(c)
  const moment = buildMoment(c, at)
  const medical = buildMedical(c)
  const sectors = buildSectors(c)
  const professions = buildProfessions(c, planets, combos, sectors, workMode)
  const top = [...planets].sort((a, b) => a.rank - b.rank).slice(0, 3)

  const headline: string[] = []
  headline.push(c.f(bi('Dominant roles: {r}.', 'प्रमुख भूमिकाएं: {r}।'), { r: top.map((p) => `${p.name} (${p.role})`).join(', ') }))
  if (professions.picks.length) headline.push(c.f(bi('Likely fields: {f}.', 'संभावित क्षेत्र: {f}।'), { f: professions.picks.slice(0, 3).map((p) => p.name).join(', ') }))
  headline.push(workMode.verdictText)
  headline.push(karma.direction.text)
  headline.push(d10.verdictText)
  const strongCombo = combos.find((x) => x.level === 'strong' && x.careerLink) ?? combos.find((x) => x.level === 'strong')
  if (strongCombo) headline.push(c.f(bi('Strongest combination: {p} — {f}.', 'सबसे प्रबल योग: {p} — {f}।'), { p: strongCombo.planets.join(' + '), f: strongCombo.fields }))
  if (medical.level !== 'weak') headline.push(medical.text)
  headline.push(c.f(bi('Now: {t}', 'अभी: {t}'), { t: moment.text }))

  return {
    generatedAt: now.toISOString(),
    asOf: ymd(at),
    lang,
    overview: {
      lagna: `${c.signName(c.asc)} · ${c.nakName(nakOf(c.ascLon))}`,
      lagnaLord: `${c.gName(L1)} · ${c.ord(c.house(L1))}`,
      tenth: c.signName(c.signOfHouse(10)),
      tenthLord: `${c.gName(L10)} · ${c.ord(c.house(L10))}`,
      moon: c.g('Mo') ? `${c.signName(c.rashi('Mo'))} · ${c.nakName(c.g('Mo')!.nakshatraIndex)}` : '—',
      topRoles: top.map((p) => ({ id: p.id, name: p.name, role: p.role, score: p.roleScore })),
      headline,
    },
    structure: buildStructure(c, workMode, combos),
    planets,
    combos,
    workMode,
    avenues: buildAvenues(c, at),
    hierarchy: buildHierarchy(c),
    indicators: buildIndicators(c, planets),
    signs: buildSigns(c),
    d10,
    karma,
    functional: buildFunctional(c),
    family: buildFamily(c),
    education: buildEducation(c),
    medical,
    timeline: buildTimeline(c, at),
    loops: buildLoops(c),
    turns: buildTurns(c, at),
    flow: [...buildFlow(c), ...buildMarsChecks(c)],
    stages: buildStages(c, at),
    tenthLinks: buildTenthLinks(c),
    recipes: buildRecipes(c),
    pillars: buildPillars(c, planets),
    nakshatras: buildNakshatras(c),
    professions,
    dharma: buildDharma(c),
    sectors,
    classical: buildClassical(c),
    moment,
    strength: buildStrength(c),
    notes: {
      method: METHOD.map((m) => ({ title: c.t(m.title), text: c.t(m.text) })),
      sections: NOTES.map((s) => ({ id: s.id, title: c.t(s.title), items: s.items.map(c.t) })),
      cases: CASES.map((x) => ({ title: c.t(x.title), text: c.t(x.text) })),
    },
    library: buildProfessionLibrary(c),
  }
}

const prune = (nodes: DashaNode[] | undefined, depth: number): DashaNode[] =>
  (nodes ?? []).map((n) => ({ ...n, children: depth > 1 ? prune(n.children, depth - 1) : [] }))

export function professionLabView(chart: ChartOutput, at: Date = new Date()): ProfessionLabView {
  const ids = ['D1', 'D2', 'D9', 'D10', 'D24'] as const
  const charts: ProfessionLabView['charts'] = []
  for (const id of ids) {
    const grahas = id === 'D1' ? chart.vargas?.D1 ?? chart.grahas : chart.vargas?.[id]
    if (!grahas?.length) continue
    charts.push({ id, asc: (id === 'D1' ? chart.lagnas.ascRashi : chart.vargaLagnas?.[id] ?? chart.lagnas.ascRashi) as Rashi, grahas })
  }
  return {
    charts,
    moonNak: chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0,
    vimshottari: prune(chart.dashas?.vimshottari, 3),
    grahas: chart.grahas,
    ascRashi: chart.lagnas.ascRashi,
    shadbala: chart.shadbala ?? null,
    bhavaBala: chart.bhavaBala ?? null,
    vimsopaka: chart.vimsopaka ?? null,
    ashtakavarga: chart.ashtakavarga ?? null,
    currentMd: (curNode(chart.dashas?.vimshottari, at)?.lord ?? null) as GrahaId | null,
  }
}

/** What /api/study/profession returns. */
export type ProfessionLabResponse = ProfessionLab & { view: ProfessionLabView }
