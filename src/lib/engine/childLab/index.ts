// ─────────────────────────────────────────────────────────────
//  src/lib/engine/childLab/index.ts
//  Child (Santaan) lab (power users + admins). buildChildLab(chart)
//  reads a chart the way the classes teach: the promise in four
//  layers (D1, D9, D7, the Moon chart) → the soul of the child (three
//  kinds, the 5th's occupants and lord, nakshatra agendas, karmic
//  signatures) → each child in D7 → fertility (beej / kshetra sphuta,
//  the planets of the body, male and female combinations) → blessing,
//  curse and spirit yogas with remedies → adoption → timing (dasha +
//  Jupiter transit + the Moon), with an optional spouse chart.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { AyanamshaMode, ChartOutput, DashaNode, GrahaData, GrahaId, NodeMode, Rashi } from '@/types/astrology'
import { NODE_IDS, PLANET_IDS, dateToJD, getPlanetPosition, ketuLongitude } from '@/lib/engine/ephemeris'
import type { EngineLang } from '@/lib/engine/lang'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { D10, D12, D16, D2, D3, D30, D60, D7, D9 } from '@/lib/engine/vargas'
import { aspectsSign, houseOf, toDate, wrap, ymd } from '@/lib/engine/remedyWorkbench/util'
import { buildCtx, type MedCtx } from '@/lib/engine/medicalLab/ctx'
import {
  ADOPT_AGE, ADOPT_NAK, ADOPT_REASON, AGE_FLAVOUR, CHILD_HOUSES, CHILD_KIND, CHILD_TYPE, D7_PARTS, DEBIL, EXALT, FACTOR,
  FEMALE_NAK, FERTILITY_ROLE, HOMEWORK, IN_FIFTH, L5_IN, LAYER, NAK_CHILD, NAK_GROUP_NAME, OWN, RAHU_NAKS, REMEDY, YOGA,
  bi, type Bi, type ChildKind, type ChildTypeId, type FactorId, type LayerId, type NakGroup, type Nine, type YogaId,
} from '@/lib/engine/childLab/knowledge'
import { buildChildLibrary, type LibrarySection } from '@/lib/engine/childLab/notesLibrary'
export type { LibrarySection, NoteBlock } from '@/lib/engine/childLab/notesLibrary'
export type { ChildKind, ChildTypeId, NakGroup }

export type Tone = 'pass' | 'warn' | 'fail' | 'info'
export type Gender = 'male' | 'female' | 'unknown'
export type Verdict = 'strong' | 'good' | 'delayed' | 'heavy'

// ── Response types ──

export interface Finding { text: string; tone: Tone }
export interface Check { id: string; label: string; tone: Tone; text: string }

export interface FactorRow { id: FactorId; name: string; role: string; place: string; tone: Tone; findings: Finding[] }
export interface LayerRow { id: LayerId; name: string; role: string; tone: Tone; findings: Finding[] }
export interface PromiseReport { verdict: Verdict; verdictName: string; text: string; points: number; factors: FactorRow[]; layers: LayerRow[]; chain: Finding[]; delay: Finding[] }

export interface NakRow { source: string; nakshatra: string; group: NakGroup; groupName: string; agenda: string; parent: string; hidden: string; rahu: boolean }
export interface TypeScore { id: ChildTypeId; name: string; score: number; reasons: string[] }
export interface SoulReport {
  type: ChildTypeId
  typeName: string
  typeText: string
  scores: TypeScore[]
  occupants: { id: GrahaId; name: string; text: string }[]
  lord: { name: string; house: number; place: string; text: string }
  naks: NakRow[]
  karmic: Finding[]
  lineage: Finding[]
}

export interface ChildRow {
  n: number
  house: number
  signName: string
  lord: string
  lordPlace: string
  part: string
  occupants: string[]
  score: number
  kind: ChildKind
  kindName: string
  kindText: string
  reasons: Finding[]
}
export interface ChildrenReport { lagna: string; rows: ChildRow[]; links: Finding[]; flags: Finding[] }

export interface SphutaReport {
  kind: 'beej' | 'kshetra'
  name: string
  formula: string
  lon: number
  signName: string
  degree: string
  nakshatra: string
  pada: number
  lord: string
  lordPlace: string
  d9: string
  d7: string
  tone: Tone
  findings: Finding[]
}
export interface RoleRow { id: Nine; name: string; role: string; read: string; place: string; tone: Tone }
export interface FertilityReport { gender: Gender; sphuta: SphutaReport[]; roles: RoleRow[]; male: Check[]; female: Check[]; karmic: Check[]; d9: Finding[] }

export interface YogaRow { id: YogaId; name: string; met: boolean; near: boolean; conds: { label: string; ok: boolean }[] }
export interface YogaReport { blessing: YogaRow[]; curse: YogaRow[]; spirit: YogaRow[]; text: string }
export interface RemedyRow { id: Nine; name: string; why: string; text: string }

export interface AgeWindow { label: string; from: number; to: number | null; flavour: string }
export interface AdoptionReport {
  tone: Tone
  text: string
  core: { label: string; ok: boolean }[]
  coreMet: number
  checks: Check[]
  reason: string | null
  windows: AgeWindow[]
  gender: { lean: 'male' | 'female' | 'mixed'; text: string; votes: string[] }
}

export interface TimingWindow { start: string; end: string; ageFrom: number; ageTo: number; md: string; ad: string; score: number; strong: boolean; moon: boolean; reasons: string[]; current: boolean; past: boolean }
export interface TransitRow { id: GrahaId; name: string; signName: string; fromLagna: number; fromMoon: number; note: string }
export interface Moment { periods: { level: string; lord: string; start: string; end: string; role: string | null }[]; transits: TransitRow[]; text: string }
export interface TimingReport { windows: TimingWindow[]; moment: Moment; significators: { id: GrahaId; name: string; role: string }[]; text: string }

export interface PartnerReport {
  name: string
  gender: Gender
  verdict: Verdict
  verdictName: string
  fifth: string
  jupiter: string
  typeName: string
  sphuta: SphutaReport[]
  checks: Check[]
  couple: Finding[]
}

export interface ChildLab {
  generatedAt: string
  asOf: string
  lang: EngineLang
  gender: Gender
  overview: { lagna: string; fifth: string; fifthLord: string; jupiter: string; moon: string; d7Lagna: string; verdict: Verdict; verdictName: string; type: string; headline: string[] }
  promise: PromiseReport
  soul: SoulReport
  children: ChildrenReport
  fertility: FertilityReport
  yogas: YogaReport
  remedies: RemedyRow[]
  adoption: AdoptionReport
  timing: TimingReport
  partner: PartnerReport | null
  homework: string[]
  library: LibrarySection[]
}

export interface VargaChart { id: 'D1' | 'D9' | 'D7'; asc: Rashi; grahas: GrahaData[] }
export interface ChildLabView {
  charts: VargaChart[]
  partnerCharts: VargaChart[]
  moonNak: number
  vimshottari: DashaNode[]
  grahas: GrahaData[]
  ascRashi: Rashi
  currentMd: GrahaId | null
}

export interface ChildLabOptions {
  lang?: EngineLang
  now?: Date
  asOf?: Date | null
  partner?: ChartOutput | null
}

// ── Context ──

interface CCtx extends MedCtx {
  at: Date
  birth: Date
  md: DashaNode | null
  ad: DashaNode | null
  pd: DashaNode | null
  ayan: AyanamshaMode
  nodeMode: NodeMode
  gender: Gender
  d7asc: number
  d9asc: number
  d7: (id: string) => number
  d9: (id: string) => number
}

const NINE: Nine[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const HARD = ['Sa', 'Ma', 'Ra', 'Ke']
const LEVEL: Bi[] = [bi('Mahadasha', 'महादशा'), bi('Antardasha', 'अंतर्दशा'), bi('Pratyantar', 'प्रत्यंतर')]
const YEAR_MS = 365.2425 * 86_400_000
const NAK_SPAN = 360 / 27
const norm = (x: number) => ((x % 360) + 360) % 360
const nakOf = (lon: number) => Math.floor(norm(lon) / NAK_SPAN) % 27
const r1 = (n: number) => Math.round(n * 10) / 10

const curNode = (nodes: DashaNode[] | undefined, at: Date) =>
  (nodes ?? []).find((n) => { const s = toDate(n.start), e = toDate(n.end); return s && e && s <= at && at < e }) ?? null

function genderOf(chart: ChartOutput): Gender {
  const g = chart.meta.gender
  return g === 'female' ? 'female' : g === 'male' ? 'male' : 'unknown'
}

function buildCCtx(chart: ChartOutput, lang: EngineLang, at: Date): CCtx {
  const c = buildCtx(chart, lang)
  const md = curNode(chart.dashas?.vimshottari, at)
  const ad = curNode(md?.children, at)
  const pd = curNode(ad?.children, at)
  const birth = new Date((chart.meta.julianDay - 2440587.5) * 86_400_000)
  const lon = (id: string) => c.g(id)?.lonSidereal ?? 0
  const d7asc = chart.vargaLagnas?.D7 ?? D7(c.ascLon)
  const d9asc = chart.vargaLagnas?.D9 ?? D9(c.ascLon)
  return {
    ...c, at, birth, md, ad, pd,
    ayan: (chart.meta.settings?.ayanamsha ?? 'lahiri') as AyanamshaMode,
    nodeMode: (chart.meta.settings?.nodeMode ?? 'true') as NodeMode,
    gender: genderOf(chart),
    d7asc, d9asc,
    d7: (id) => c.varga('D7', id)?.rashi ?? D7(lon(id)),
    d9: (id) => c.varga('D9', id)?.rashi ?? D9(lon(id)),
  }
}

function transitLon(jd: number, id: GrahaId, ayan: AyanamshaMode, nodeMode: NodeMode): number {
  if (id === 'Ke') return ketuLongitude(getPlanetPosition(jd, NODE_IDS[nodeMode] ?? NODE_IDS.true, true, false, false, ayan).longitude)
  const pid = id === 'Ra' ? NODE_IDS[nodeMode] ?? NODE_IDS.true : PLANET_IDS[id as Exclude<GrahaId, 'Ke'>]
  return getPlanetPosition(jd, pid, true, false, false, ayan).longitude
}

const transitSign = (c: CCtx, id: GrahaId, at: Date): number | null => {
  try { return Math.floor(transitLon(dateToJD(at), id, c.ayan, c.nodeMode) / 30) + 1 } catch { return null }
}

const ageAt = (c: CCtx, d: Date) => r1((d.getTime() - c.birth.getTime()) / YEAR_MS)

/** Dignity of a planet in a sign, from the sign alone (used for vargas). */
function dignityIn(id: string, sign: number): 'exalted' | 'own' | 'debilitated' | 'other' {
  const n = id as Nine
  if (EXALT[n] === sign) return 'exalted'
  if (DEBIL[n] === sign) return 'debilitated'
  if (OWN[n]?.includes(sign)) return 'own'
  return 'other'
}

const DIG_NAME: Record<'exalted' | 'own' | 'debilitated', Bi> = { exalted: bi('exalted', 'उच्च'), own: bi('own sign', 'स्वराशि'), debilitated: bi('debilitated', 'नीच') }

function place(c: CCtx, id: string): string {
  const p = c.g(id)
  if (!p) return '—'
  const bits = [c.signName(p.rashi), c.f(bi('{h} house', '{h} भाव'), { h: c.ord(c.house(id)) }), c.nakName(p.nakshatraIndex)]
  const d = dignityIn(id, p.rashi)
  if (d !== 'other' && !['Ra', 'Ke'].includes(id)) bits.push(c.t(DIG_NAME[d]))
  if (p.isRetro && !['Ra', 'Ke'].includes(id)) bits.push(c.t(bi('retrograde', 'वक्री')))
  if (p.isCombust && !['Su', 'Mo', 'Ra', 'Ke'].includes(id)) bits.push(c.t(bi('combust', 'अस्त')))
  return bits.join(' · ')
}

const dms = (x: number) => {
  const d = Math.floor(x)
  const m = Math.floor((x - d) * 60)
  return `${d}°${String(m).padStart(2, '0')}′`
}

const toneOf = (score: number): Tone => (score < 1 ? 'pass' : score < 2.5 ? 'warn' : 'fail')
const TONE_PTS: Record<Tone, number> = { pass: 1, warn: 0, fail: -1, info: 0 }
const BENEFIC = new Set(['Ju', 'Ve', 'Me'])
const MALE_OF = (p: string) => HARD.includes(p) || p === 'Su'

/** Benefic influence on a sign: Jupiter, Venus or Mercury in it, or Jupiter's aspect. */
const beneficOn = (c: CCtx, s: number) => c.inSign(s).some((p) => BENEFIC.has(p)) || c.jupiterOn(s)
const maleficOn = (c: CCtx, s: number) => c.inSign(s).some((p) => HARD.includes(p)) || HARD.some((m) => c.aspects(m, s))
/** A planet "strong enough" for a rule that asks for a strong planet. */
const strongish = (c: CCtx, id: string) => c.strong(id) || ((c.ratio(id) ?? 0) >= 1 && !c.weak(id) && !c.afflicted(id))

// ── The promise ──

function buildFactors(c: CCtx): FactorRow[] {
  const rows: FactorRow[] = []
  const push = (id: FactorId, place: string, score: number, findings: Finding[]) =>
    rows.push({ id, name: c.t(FACTOR[id].name), role: c.t(FACTOR[id].role), place, tone: toneOf(score), findings })

  // 5th house
  {
    const s = c.signOfHouse(5)
    const a = c.houseAffl(5)
    const findings: Finding[] = [
      ...a.reasons.map((text) => ({ text, tone: 'warn' as Tone })),
      ...a.relief.map((text) => ({ text, tone: 'pass' as Tone })),
    ]
    for (const p of c.occ(5)) findings.push({ text: c.t(IN_FIFTH[p as Nine]), tone: 'info' })
    if (!c.occ(5).length) findings.push({ text: c.t(bi('No planet sits in the 5th: read its lord and aspects.', '5वें में कोई ग्रह नहीं: उसका स्वामी और दृष्टियां पढ़ें।')), tone: 'info' })
    const occ = c.occ(5).map(c.gName).join(', ')
    push('h5', `${c.signName(s)}${occ ? ` · ${occ}` : ''}`, a.score, findings)
  }
  // 5th lord
  {
    const L = c.lordOf(5)
    const h = c.house(L)
    const a = c.planetAffl(L)
    let score = a.score
    const findings: Finding[] = [{ text: c.t(L5_IN[h]!), tone: [6, 8, 12].includes(h) ? 'warn' : [1, 5, 9, 4, 10].includes(h) ? 'pass' : 'info' }]
    if ([6, 8, 12].includes(h)) score += 1
    if ([1, 4, 5, 7, 9, 10].includes(h)) score -= 0.5
    if (c.exaltedOrOwn(L)) { score -= 1; findings.push({ text: c.t(bi('Dignified: the platform is firm.', 'गरिमा में: मंच मजबूत।')), tone: 'pass' }) }
    if (c.debil(L)) findings.push({ text: c.t(bi('Debilitated: the story completes only with effort.', 'नीच: कहानी प्रयास से ही पूरी होती है।')), tone: 'warn' })
    for (const r of a.reasons) if (r !== c.t(bi('debilitated', 'नीच'))) findings.push({ text: r, tone: 'warn' })
    for (const r of a.relief) findings.push({ text: r, tone: 'pass' })
    push('l5', `${c.gName(L)} · ${place(c, L)}`, Math.max(0, score), findings)
  }
  // Jupiter
  {
    const a = c.planetAffl('Ju')
    let score = a.score
    const findings: Finding[] = a.reasons.map((text) => ({ text, tone: 'warn' as Tone }))
    if (c.strong('Ju')) { score -= 1; findings.push({ text: c.t(bi('Strong Jupiter: the verdict on a new soul is "yes".', 'बलवान गुरु: नई आत्मा पर निर्णय "हां"।')), tone: 'pass' }) }
    else if (c.weak('Ju')) { score += 0.5; findings.push({ text: c.t(bi('Weak Jupiter: strong desire, weaker result — effort and help needed.', 'कमजोर गुरु: तीव्र इच्छा, कमजोर फल — प्रयास और सहायता चाहिए।')), tone: 'warn' }) }
    if (c.linked('Ju', c.lordOf(5)) && c.lordOf(5) !== 'Ju') findings.push({ text: c.t(bi('Jupiter is linked to the 5th lord.', 'गुरु 5वें स्वामी से जुड़ा है।')), tone: 'pass' })
    if (c.jupiterOn(c.signOfHouse(5))) findings.push({ text: c.t(bi('Jupiter sits in or aspects the 5th.', 'गुरु 5वें में बैठा है या उसे देखता है।')), tone: 'pass' })
    if (c.conj('Ju', 'Su')) findings.push({ text: c.t(bi('The Sun burns Jupiter: delay, not denial.', 'सूर्य गुरु को जलाता है: देरी, निषेध नहीं।')), tone: 'warn' })
    if (c.conj('Ju', 'Ra')) findings.push({ text: c.t(bi('Jupiter with Rahu: an intelligent but confused child; unusual routes.', 'गुरु राहु साथ: बुद्धिमान पर उलझी संतान; असामान्य रास्ते।')), tone: 'warn' })
    if (c.gender === 'female') findings.push({ text: c.t(bi('In a woman\'s chart Jupiter carries both husband and child.', 'स्त्री की कुंडली में गुरु पति और संतान दोनों है।')), tone: 'info' })
    push('Ju', place(c, 'Ju'), Math.max(0, score), findings)
  }
  // Moon
  {
    const a = c.planetAffl('Mo')
    let score = a.score
    const findings: Finding[] = a.reasons.map((text) => ({ text, tone: 'warn' as Tone }))
    if (c.moonWeak) { score += 0.5; findings.push({ text: c.t(bi('Weak in light or debilitated: conception and the cycle need care.', 'प्रकाश में कमजोर या नीच: गर्भधारण और चक्र को देखभाल चाहिए।')), tone: 'warn' }) }
    else findings.push({ text: c.t(c.waxing ? bi('Waxing Moon: readiness grows.', 'शुक्ल पक्ष का चंद्र: तैयारी बढ़ती है।') : bi('Waning but bright enough.', 'कृष्ण पक्ष, पर पर्याप्त प्रकाश।')), tone: 'pass' })
    if (c.linked('Mo', 'Sa')) findings.push({ text: c.t(bi('Saturn with or aspecting the Moon: delay is certain.', 'शनि चंद्र के साथ या उसे देखता: देरी निश्चित।')), tone: 'warn' })
    for (const r of a.relief) findings.push({ text: r, tone: 'pass' })
    push('Mo', place(c, 'Mo'), score, findings)
  }
  // Venus
  {
    const a = c.planetAffl('Ve')
    const findings: Finding[] = a.reasons.map((text) => ({ text, tone: 'warn' as Tone }))
    if (c.conj('Ve', 'Ke')) findings.push({ text: c.t(bi('Venus with Ketu: release of the seed or ovum; relationship karma.', 'शुक्र केतु साथ: बीज या अंडाणु का छूटना; रिश्तों का कर्म।')), tone: 'warn' })
    if (!a.reasons.length) findings.push({ text: c.t(bi('Venus is free of affliction: the seed is supported.', 'शुक्र पीड़ा से मुक्त: बीज को सहारा।')), tone: 'pass' })
    for (const r of a.relief) findings.push({ text: r, tone: 'pass' })
    push('Ve', place(c, 'Ve'), a.score, findings)
  }
  // Mars
  {
    const a = c.planetAffl('Ma')
    const findings: Finding[] = a.reasons.map((text) => ({ text, tone: 'warn' as Tone }))
    if (c.house('Ma') === 8) findings.push({ text: c.t(bi('Mars in the 8th: miscarriage, caesarean or surgery to watch.', '8वें में मंगल: गर्भपात, सिजेरियन या शल्य पर ध्यान।')), tone: 'warn' })
    if (c.conj('Ma', 'Sa')) findings.push({ text: c.t(bi('Mars with Saturn: fibroids, cysts, blockages.', 'मंगल शनि साथ: फाइब्रॉइड, गांठ, अवरोध।')), tone: 'warn' })
    if (!a.reasons.length) findings.push({ text: c.t(bi('Mars is free of affliction: the womb and blood are supported.', 'मंगल पीड़ा से मुक्त: गर्भ और रक्त को सहारा।')), tone: 'pass' })
    push('Ma', place(c, 'Ma'), a.score, findings)
  }
  return rows
}

function buildLayers(c: CCtx, factors: FactorRow[]): LayerRow[] {
  const rows: LayerRow[] = []
  const push = (id: LayerId, pts: number, findings: Finding[]) =>
    rows.push({ id, name: c.t(LAYER[id].name), role: c.t(LAYER[id].role), tone: pts >= 1 ? 'pass' : pts >= -1 ? 'warn' : 'fail', findings })

  // D1
  {
    const pass = factors.filter((f) => f.tone === 'pass').length
    const fail = factors.filter((f) => f.tone === 'fail').length
    push('D1', pass - fail - 1, [{ text: c.f(bi('{p} of {n} factors clear, {f} heavy.', '{n} में से {p} कारक साफ, {f} भारी।'), { p: pass, n: factors.length, f: fail }), tone: 'info' }])
  }
  // D9
  {
    const f: Finding[] = []
    let pts = 0
    const L = c.lordOf(5)
    const s = c.d9(L)
    const dg = dignityIn(L, s)
    const h = houseOf(s, c.d9asc)
    f.push({ text: c.f(bi('The D1 5th lord {p} sits in {s} in D9 — the {h} from the D9 lagna.', 'D1 का 5वां स्वामी {p} D9 में {s} में — D9 लग्न से {h}।'), { p: c.gName(L), s: c.signName(s), h: c.ord(h) }), tone: 'info' })
    if (dg === 'exalted' || dg === 'own') { pts++; f.push({ text: c.t(bi('Dignified in D9: the promise is confirmed.', 'D9 में गरिमा: वादा पक्का।')), tone: 'pass' }) }
    if (dg === 'debilitated') { pts--; f.push({ text: c.t(bi('Debilitated in D9: the promise weakens.', 'D9 में नीच: वादा कमजोर।')), tone: 'warn' }) }
    if ([6, 8, 12].includes(h)) { pts--; f.push({ text: c.t(bi('In a dusthana of D9.', 'D9 के दुःस्थान में।')), tone: 'warn' }) }
    const s5 = wrap(c.d9asc + 4)
    const in5 = NINE.filter((p) => c.d9(p) === s5)
    const mal = in5.filter((p) => HARD.includes(p)), ben = in5.filter((p) => BENEFIC.has(p))
    if (mal.length) { pts -= mal.length * 0.5; f.push({ text: c.f(bi('Malefics in the D9 5th: {p}.', 'D9 के 5वें में पाप ग्रह: {p}।'), { p: mal.map(c.gName).join(', ') }), tone: 'warn' }) }
    if (ben.length) { pts++; f.push({ text: c.f(bi('Benefics in the D9 5th: {p}.', 'D9 के 5वें में शुभ ग्रह: {p}।'), { p: ben.map(c.gName).join(', ') }), tone: 'pass' }) }
    const jd = dignityIn('Ju', c.d9('Ju'))
    if (jd === 'exalted' || jd === 'own') { pts++; f.push({ text: c.f(bi('Jupiter is {d} in D9.', 'D9 में गुरु {d}।'), { d: c.t(DIG_NAME[jd]) }), tone: 'pass' }) }
    if (jd === 'debilitated') { pts--; f.push({ text: c.t(bi('Jupiter is debilitated in D9.', 'D9 में गुरु नीच।')), tone: 'warn' }) }
    push('D9', pts, f)
  }
  // D7
  {
    const f: Finding[] = []
    let pts = 0
    const L = SIGN_LORD[c.d7asc as Rashi]
    const h = houseOf(c.d7(L), c.d7asc)
    f.push({ text: c.f(bi('D7 lagna {s}; its lord {p} in the D7 {h}.', 'D7 लग्न {s}; उसका स्वामी {p} D7 के {h} में।'), { s: c.signName(c.d7asc), p: c.gName(L), h: c.ord(h) }), tone: 'info' })
    if ([6, 8, 12].includes(h)) { pts--; f.push({ text: c.t(bi('The D7 lagna lord in a dusthana: the blueprint is strained.', 'D7 लग्नेश दुःस्थान में: नक्शे पर दबाव।')), tone: 'warn' }) }
    else if ([1, 4, 5, 7, 9, 10].includes(h)) { pts++; f.push({ text: c.t(bi('The D7 lagna lord in a kendra or trikona.', 'D7 लग्नेश केंद्र या त्रिकोण में।')), tone: 'pass' }) }
    const jh = houseOf(c.d7('Ju'), c.d7asc)
    const jd = dignityIn('Ju', c.d7('Ju'))
    if ([1, 5, 9].includes(jh)) { pts++; f.push({ text: c.f(bi('Jupiter in the D7 {h}: blessing on the children.', 'D7 के {h} में गुरु: संतान पर आशीर्वाद।'), { h: c.ord(jh) }), tone: 'pass' }) }
    if ([6, 8, 12].includes(jh)) { pts--; f.push({ text: c.f(bi('Jupiter in the D7 {h}.', 'D7 के {h} में गुरु।'), { h: c.ord(jh) }), tone: 'warn' }) }
    if (jd === 'debilitated') { pts--; f.push({ text: c.t(bi('Jupiter debilitated in D7.', 'D7 में गुरु नीच।')), tone: 'warn' }) }
    if (jd === 'exalted' || jd === 'own') { pts++; f.push({ text: c.f(bi('Jupiter is {d} in D7.', 'D7 में गुरु {d}।'), { d: c.t(DIG_NAME[jd]) }), tone: 'pass' }) }
    for (const n of ['Ra', 'Ke'] as const) {
      const nh = houseOf(c.d7(n), c.d7asc)
      if (nh === 1 || nh === 5) { pts -= 0.5; f.push({ text: c.f(bi('{p} in the D7 {h}.', 'D7 के {h} में {p}।'), { p: c.gName(n), h: c.ord(nh) }), tone: 'warn' }) }
    }
    if (houseOf(c.d7('Ma'), c.d7asc) === 5) { pts -= 0.5; f.push({ text: c.t(bi('Mars in the D7 5th troubles the children.', 'D7 के 5वें में मंगल संतान को परेशान करता है।')), tone: 'warn' }) }
    push('D7', pts, f)
  }
  // Moon chart
  {
    const f: Finding[] = []
    let pts = 0
    const ms = c.rashi('Mo')
    const s5 = wrap(ms + 4)
    const L = SIGN_LORD[s5 as Rashi]
    const lh = houseOf(c.rashi(L), ms)
    f.push({ text: c.f(bi('5th from the Moon: {s}, lord {p} in the {h} from the Moon.', 'चंद्र से 5वां: {s}, स्वामी {p} चंद्र से {h} में।'), { s: c.signName(s5), p: c.gName(L), h: c.ord(lh) }), tone: 'info' })
    const mal = c.inSign(s5).filter((p) => HARD.includes(p))
    if (mal.length) { pts -= mal.length * 0.5; f.push({ text: c.f(bi('Malefics in it: {p}.', 'उसमें पाप ग्रह: {p}।'), { p: mal.map(c.gName).join(', ') }), tone: 'warn' }) }
    if (c.jupiterOn(s5)) { pts++; f.push({ text: c.t(bi('Jupiter on the 5th from the Moon: the mind is ready.', 'चंद्र से 5वें पर गुरु: मन तैयार।')), tone: 'pass' }) }
    if ([6, 8, 12].includes(lh)) { pts--; f.push({ text: c.t(bi('Its lord in a dusthana from the Moon.', 'उसका स्वामी चंद्र से दुःस्थान में।')), tone: 'warn' }) }
    if (c.moonWeak) { pts--; f.push({ text: c.t(bi('The Moon itself is weak: readiness and rhythm need support.', 'चंद्र स्वयं कमजोर: तैयारी और लय को सहारा चाहिए।')), tone: 'warn' }) }
    else pts += 0.5
    push('moon', pts, f)
  }
  return rows
}

function buildDelay(c: CCtx): Finding[] {
  const out: Finding[] = []
  const s5 = c.signOfHouse(5)
  const L = c.lordOf(5)
  if (c.linked('Sa', 'Mo')) out.push({ text: c.t(bi('Saturn and the Moon are linked: delay is certain, not denial.', 'शनि और चंद्र जुड़े: देरी निश्चित, निषेध नहीं।')), tone: 'warn' })
  if (c.inSign(s5).includes('Sa')) out.push({ text: c.t(c.g('Sa')?.isRetro && c.occ(5).length === 1 ? bi('A retrograde Saturn alone in the 5th: a mild delay.', '5वें में अकेला वक्री शनि: हल्की देरी।') : bi('Saturn in the 5th: delay and a karmic child.', '5वें में शनि: देरी और कर्म की संतान।')), tone: 'warn' })
  else if (c.aspects('Sa', s5)) out.push({ text: c.t(bi('Saturn aspects the 5th: slow but steady.', 'शनि 5वें को देखता है: धीमा पर स्थिर।')), tone: 'warn' })
  if (L !== 'Sa' && c.linked('Sa', L)) out.push({ text: c.t(bi('Saturn presses the 5th lord.', 'शनि 5वें स्वामी पर दबाव डालता है।')), tone: 'warn' })
  if (c.linked('Sa', 'Ju')) out.push({ text: c.t(bi('Saturn on Jupiter: the karaka waits.', 'गुरु पर शनि: कारक प्रतीक्षा करता है।')), tone: 'warn' })
  if (c.inSign(s5).includes('Ra')) out.push({ text: c.t(bi('Rahu in the 5th: unusual routes — IVF or a surprise.', '5वें में राहु: असामान्य रास्ते — आईवीएफ या अचानक।')), tone: 'warn' })
  if (c.conj('Su', 'Ju') || c.conj('Su', 'Mo')) out.push({ text: c.t(bi('The Sun on Jupiter or the Moon: delay, not denial.', 'गुरु या चंद्र पर सूर्य: देरी, निषेध नहीं।')), tone: 'warn' })
  return out
}

const VERDICT: Record<Verdict, { name: Bi; text: Bi }> = {
  strong: { name: bi('A clear promise', 'स्पष्ट वादा'), text: bi('The 5th, its lord and the karakas mostly support children; D9 and D7 agree. Timing is the main question.', '5वां, उसका स्वामी और कारक अधिकतर संतान का साथ देते हैं; D9 और D7 सहमत हैं। मुख्य प्रश्न समय का है।') },
  good: { name: bi('Promise with effort', 'प्रयास के साथ वादा'), text: bi('The promise is there with some pressure on it: the right dasha, care and remedies carry it.', 'वादा है, कुछ दबाव के साथ: सही दशा, देखभाल और उपाय उसे पूरा करते हैं।') },
  delayed: { name: bi('Delay — time and help', 'देरी — समय और सहायता'), text: bi('Several factors are pressed: expect delay, take medical help early and use remedies. Delay is not denial.', 'कई कारक दबे हैं: देरी की संभावना, जल्दी चिकित्सा सहायता लें और उपाय करें। देरी निषेध नहीं है।') },
  heavy: { name: bi('Heavy karma — medical routes', 'भारी कर्म — चिकित्सा मार्ग'), text: bi('Most factors are heavy. Read the fertility and yoga tabs, look at adoption and IVF, and never declare denial: medicine and muhurta open doors.', 'अधिकतर कारक भारी हैं। प्रजनन और योग टैब पढ़ें, गोद लेना और आईवीएफ देखें, और कभी निषेध घोषित न करें: चिकित्सा और मुहूर्त द्वार खोलते हैं।') },
}

function buildPromise(c: CCtx): PromiseReport {
  const factors = buildFactors(c)
  const layers = buildLayers(c, factors)
  const delay = buildDelay(c)
  let points = 0
  for (const f of factors) points += TONE_PTS[f.tone] * (f.id === 'Ju' || f.id === 'l5' ? 1.5 : 1)
  for (const l of layers) if (l.id !== 'D1') points += TONE_PTS[l.tone]
  points = r1(points)
  let verdict: Verdict = points >= 5 ? 'strong' : points >= 2 ? 'good' : points >= -1.5 ? 'delayed' : 'heavy'
  if (verdict === 'strong' && delay.length >= 2) verdict = 'good'
  const chain: Finding[] = [1, 5, 9].map((h) => {
    const a = c.houseAffl(h)
    const L = c.lordOf(h)
    const tone: Tone = a.score >= 2.5 ? 'fail' : a.score >= 1 ? 'warn' : 'pass'
    const name = h === 1 ? bi('1st — the self', '1ला — स्वयं') : h === 5 ? bi('5th — sanchit karma', '5वां — संचित कर्म') : bi('9th — sanchit punya', '9वां — संचित पुण्य')
    return { tone, text: c.f(bi('{n}: lord {p} in the {h}{r}.', '{n}: स्वामी {p} {h} में{r}।'), { n: c.t(name), p: c.gName(L), h: c.ord(c.house(L)), r: a.reasons.length ? ` — ${a.reasons.slice(0, 2).join(', ')}` : '' }) }
  })
  return { verdict, verdictName: c.t(VERDICT[verdict].name), text: c.t(VERDICT[verdict].text), points, factors, layers, chain, delay }
}

// ── The soul of the child ──

function nakRow(c: CCtx, source: string, idx: number): NakRow {
  const n = NAK_CHILD[idx]!
  return { source, nakshatra: c.nakName(idx), group: n.group, groupName: c.t(NAK_GROUP_NAME[n.group]), agenda: c.t(n.agenda), parent: c.t(n.parent), hidden: c.t(n.hidden), rahu: RAHU_NAKS.includes(idx) }
}

function buildSoul(c: CCtx): SoulReport {
  const L = c.lordOf(5)
  const s5 = c.signOfHouse(5)
  const occ = c.occ(5)
  const naks: NakRow[] = [nakRow(c, c.t(bi('5th house (the lagna degree carried into it) — the karma', '5वां भाव (लग्न का अंश उसमें) — कर्म')), nakOf(c.ascLon + 120))]
  naks.push(nakRow(c, c.f(bi('5th lord {p} — how it is channelled', '5वां स्वामी {p} — कैसे बहता है'), { p: c.gName(L) }), c.g(L)?.nakshatraIndex ?? 0))
  for (const p of occ) naks.push(nakRow(c, c.f(bi('{p} in the 5th', '5वें में {p}'), { p: c.gName(p) }), c.g(p)?.nakshatraIndex ?? 0))
  if (L !== 'Ju') naks.push(nakRow(c, c.t(bi('Jupiter — the jiva karaka', 'गुरु — जीव कारक')), c.g('Ju')?.nakshatraIndex ?? 0))
  const d7L = SIGN_LORD[c.d7asc as Rashi]
  if (d7L !== L) naks.push(nakRow(c, c.f(bi('D7 lagna lord {p} — which child carries it', 'D7 लग्नेश {p} — कौन सी संतान उठाती है'), { p: c.gName(d7L) }), c.g(d7L)?.nakshatraIndex ?? 0))

  // Three kinds
  const sc: Record<ChildTypeId, { score: number; reasons: string[] }> = { rin: { score: 0, reasons: [] }, dharmik: { score: 0, reasons: [] }, moksha: { score: 0, reasons: [] } }
  const add = (id: ChildTypeId, n: number, x: Bi, v: Record<string, string | number> = {}) => { sc[id].score += n; sc[id].reasons.push(c.f(x, v)) }
  const pairs: [string, string][] = [['Ke', 'Ju'], ['Su', 'Ju'], ['Sa', 'Ra']]
  for (const [a, b] of pairs) {
    if (!c.linked(a, b)) continue
    const touches = [a, b].some((p) => c.house(p) === 5 || p === L || c.conj(p, L))
    add('moksha', touches ? 2 : 1, bi('{a}–{b} linked{t}', '{a}–{b} जुड़े{t}'), { a: c.gName(a), b: c.gName(b), t: touches ? c.t(bi(' and touching the 5th', ' और 5वें को छूते')) : '' })
  }
  if (occ.includes('Ke')) add('moksha', 1, bi('Ketu in the 5th', '5वें में केतु'))
  const lh = c.house(L)
  if (lh === 6) add('rin', 2, bi('5th lord in the 6th', '5वां स्वामी 6ठे में'))
  if (lh === 8 || lh === 12) add('rin', 1, bi('5th lord in the {h}', '5वां स्वामी {h} में'), { h: c.ord(lh) })
  if (occ.includes('Sa')) add('rin', 1, bi('Saturn in the 5th', '5वें में शनि'))
  if (occ.includes('Ra')) add('rin', 1, bi('Rahu in the 5th', '5वें में राहु'))
  if (c.house(c.lordOf(6)) === 5) add('rin', 1, bi('6th lord in the 5th', '6ठे का स्वामी 5वें में'))
  const debtNaks = naks.slice(0, 2 + occ.length).filter((n) => n.group === 'debt')
  if (debtNaks.length) add('rin', debtNaks.length * 0.5, bi('heavy-debt nakshatra: {n}', 'भारी ऋण नक्षत्र: {n}'), { n: [...new Set(debtNaks.map((n) => n.nakshatra))].join(', ') })
  if (c.jupiterOn(s5)) add('dharmik', 1, bi('Jupiter on the 5th', '5वें पर गुरु'))
  if ([1, 5, 9, 10].includes(lh)) add('dharmik', 1, bi('5th lord in the {h}', '5वां स्वामी {h} में'), { h: c.ord(lh) })
  if (c.linked(L, c.lordOf(9)) && L !== c.lordOf(9)) add('dharmik', 1, bi('5th lord linked to the 9th lord', '5वां स्वामी 9वें स्वामी से जुड़ा'))
  if (c.strong(L)) add('dharmik', 1, bi('a strong 5th lord', 'बलवान 5वां स्वामी'))
  const blessNaks = naks.slice(0, 2 + occ.length).filter((n) => n.group === 'blessing')
  if (blessNaks.length) add('dharmik', blessNaks.length * 0.5, bi('blessing nakshatra: {n}', 'आशीर्वाद नक्षत्र: {n}'), { n: [...new Set(blessNaks.map((n) => n.nakshatra))].join(', ') })
  const order: ChildTypeId[] = ['dharmik', 'rin', 'moksha']
  const best = [...order].sort((a, b) => sc[b].score - sc[a].score)[0]!
  const type: ChildTypeId = sc[best].score > 0 ? best : 'dharmik'

  const karmic: Finding[] = []
  if (c.conj('Ve', 'Ke')) karmic.push({ tone: 'warn', text: c.t(bi('Venus–Ketu: relationship karma behind the child.', 'शुक्र–केतु: संतान के पीछे रिश्तों का कर्म।')) })
  if (c.linked('Mo', 'Sa')) karmic.push({ tone: 'warn', text: c.t(bi('Moon–Saturn: emotional pain carried forward.', 'चंद्र–शनि: आगे चला भावनात्मक दर्द।')) })
  if (c.conj('Ma', 'Ke')) karmic.push({ tone: 'warn', text: c.t(bi('Mars–Ketu: the karma of a past pregnancy loss.', 'मंगल–केतु: पिछले गर्भपात का कर्म।')) })
  for (const r of naks.filter((n) => n.rahu)) karmic.push({ tone: 'warn', text: c.f(bi('{s} in a Rahu nakshatra ({n}): the lesson comes ten times over.', '{s} राहु के नक्षत्र ({n}) में: पाठ दस गुना आता है।'), { s: r.source, n: r.nakshatra }) })
  if (!karmic.length) karmic.push({ tone: 'pass', text: c.t(bi('No karmic-infertility signature from class.', 'कक्षा का कोई कार्मिक बांझपन योग नहीं।')) })

  const lineage: Finding[] = []
  const fourth5 = [c.signOfHouse(4), s5]
  if (fourth5.some((s) => c.inSign(s).includes('Ra'))) lineage.push({ tone: 'warn', text: c.t(bi('Rahu on the 4th or 5th: a matri shaap hint.', '4थे या 5वें पर राहु: मातृ शाप का संकेत।')) })
  if ([4, 5].some((h) => nakOf(c.ascLon + (h - 1) * 30) === 18 || c.occ(h).some((p) => c.g(p)?.nakshatraIndex === 18))) lineage.push({ tone: 'warn', text: c.t(bi('Moola on the 4th or 5th: a matri shaap hint.', '4थे या 5वें पर मूल: मातृ शाप का संकेत।')) })
  if (c.house(c.lordOf(6)) === 4) lineage.push({ tone: 'warn', text: c.t(bi('6th lord in the 4th: a matri shaap hint.', '6ठे का स्वामी 4थे में: मातृ शाप का संकेत।')) })
  if ([c.lordOf(4), L].some((p) => c.house(p) === 6 || c.conj(p, c.lordOf(6)))) lineage.push({ tone: 'warn', text: c.t(bi('The 4th or 5th lord tied to the 6th.', '4थे या 5वें का स्वामी 6ठे से बंधा।')) })
  if (c.houseAffl(9).score >= 2 && c.afflicted('Su')) lineage.push({ tone: 'warn', text: c.t(bi('An afflicted 9th and Sun: pitru karma — the lineage may be closing or asking for tarpan.', 'पीड़ित 9वां और सूर्य: पितृ कर्म — वंश बंद हो रहा हो या तर्पण मांगता हो।')) })
  if (!lineage.length) lineage.push({ tone: 'pass', text: c.t(bi('No lineage-blockage hint from class.', 'कक्षा का कोई वंश अवरोध संकेत नहीं।')) })

  return {
    type, typeName: c.t(CHILD_TYPE[type].name), typeText: c.t(CHILD_TYPE[type].text),
    scores: order.map((id) => ({ id, name: c.t(CHILD_TYPE[id].name), score: r1(sc[id].score), reasons: sc[id].reasons })),
    occupants: occ.map((p) => ({ id: p, name: c.gName(p), text: c.t(IN_FIFTH[p as Nine]) })),
    lord: { name: c.gName(L), house: lh, place: place(c, L), text: c.t(L5_IN[lh]!) },
    naks, karmic, lineage,
  }
}

// ── Children in D7 ──

function d7Part(c: CCtx, id: string): string {
  const p = c.g(id)
  if (!p) return ''
  const deg = ((p.lonSidereal % 30) + 30) % 30
  const i = Math.min(6, Math.floor(deg / (30 / 7)))
  const idx = p.rashi % 2 === 1 ? i : 6 - i
  const part = D7_PARTS[idx]!
  return `${c.t(part.name)} — ${c.t(part.nature)}`
}

function buildChildren(c: CCtx): ChildrenReport {
  const d7sign = (id: string) => c.d7(id)
  const inD7 = (s: number) => NINE.filter((p) => d7sign(p) === s)
  const rows = CHILD_HOUSES.map((h, i): ChildRow => {
    const s = wrap(c.d7asc + h - 1)
    const L = SIGN_LORD[s as Rashi]
    const lh = houseOf(d7sign(L), c.d7asc)
    const occ: string[] = inD7(s)
    const reasons: Finding[] = []
    let score = 0
    for (const p of occ) {
      if (BENEFIC.has(p) || (p === 'Mo' && c.waxing)) { score += 1; reasons.push({ tone: 'pass', text: c.f(bi('{p} sits in it', '{p} उसमें बैठा'), { p: c.gName(p) }) }) }
      else if (HARD.includes(p)) { score -= 1; reasons.push({ tone: 'warn', text: c.f(bi('{p} sits in it', '{p} उसमें बैठा'), { p: c.gName(p) }) }) }
    }
    if ([8, 12].includes(lh)) { score -= 1; reasons.push({ tone: 'warn', text: c.f(bi('its lord falls in the D7 {h}', 'उसका स्वामी D7 के {h} में'), { h: c.ord(lh) }) }) }
    if ([SIGN_LORD[wrap(c.d7asc + 7) as Rashi], SIGN_LORD[wrap(c.d7asc + 11) as Rashi]].some((x) => occ.includes(x))) { score -= 0.5; reasons.push({ tone: 'warn', text: c.t(bi('the D7 8th or 12th lord sits in it', 'D7 के 8वें या 12वें का स्वामी उसमें')) }) }
    const dg = dignityIn(L, d7sign(L))
    if (dg === 'exalted' || dg === 'own') { score += 1; reasons.push({ tone: 'pass', text: c.f(bi('its lord is {d}', 'उसका स्वामी {d}'), { d: c.t(DIG_NAME[dg]) }) }) }
    if (dg === 'debilitated') { score -= 1; reasons.push({ tone: 'warn', text: c.t(bi('its lord is debilitated', 'उसका स्वामी नीच')) }) }
    const lp = c.g(L)
    if (lp?.isRetro && !['Ra', 'Ke'].includes(L)) { score -= 0.5; reasons.push({ tone: 'warn', text: c.t(bi('its lord is retrograde', 'उसका स्वामी वक्री')) }) }
    if (lp?.isCombust && !['Su', 'Mo', 'Ra', 'Ke'].includes(L)) { score -= 0.5; reasons.push({ tone: 'warn', text: c.t(bi('its lord is combust', 'उसका स्वामी अस्त')) }) }
    const pressure = HARD.filter((m) => !occ.includes(m) && aspectsSign(m, d7sign(m), s))
    if (!pressure.length) { score += 1; reasons.push({ tone: 'pass', text: c.t(bi('no malefic aspect on it', 'उस पर कोई पाप दृष्टि नहीं')) }) }
    else if (pressure.length === 1) { score -= 0.5; reasons.push({ tone: 'warn', text: c.f(bi('{p} aspects it — mild', '{p} की दृष्टि — हल्का'), { p: c.gName(pressure[0]!) }) }) }
    else { score -= 1.5; reasons.push({ tone: 'warn', text: c.f(bi('{p} aspect it — heavy', '{p} की दृष्टि — भारी'), { p: pressure.map(c.gName).join(', ') }) }) }
    if (!occ.includes('Ju') && aspectsSign('Ju', d7sign('Ju'), s)) { score += 1; reasons.push({ tone: 'pass', text: c.t(bi('Jupiter aspects it', 'गुरु की दृष्टि')) }) }
    else if (occ.includes('Ju')) reasons.push({ tone: 'pass', text: c.t(bi('Jupiter\'s own blessing', 'गुरु का अपना आशीर्वाद')) })
    score = r1(score)
    const nodes = occ.some((p) => p === 'Ra' || p === 'Ke')
    const kind: ChildKind = score >= 2 ? 'blessing' : (nodes || lh === 8) ? 'transform' : score >= 0 ? 'neutral' : 'debt'
    return {
      n: i + 1, house: h, signName: c.signName(s), lord: c.gName(L),
      lordPlace: c.f(bi('{s}, D7 {h}', '{s}, D7 {h}'), { s: c.signName(d7sign(L)), h: c.ord(lh) }),
      part: d7Part(c, L), occupants: occ.map(c.gName), score, kind, kindName: c.t(CHILD_KIND[kind].name), kindText: c.t(CHILD_KIND[kind].text), reasons,
    }
  })

  const links: Finding[] = []
  const L5 = c.lordOf(5)
  const d7L = SIGN_LORD[c.d7asc as Rashi]
  const d75L = SIGN_LORD[wrap(c.d7asc + 4) as Rashi]
  if (d7L === L5) links.push({ tone: 'pass', text: c.f(bi('The D1 5th lord {p} also rules the D7 lagna: the 5th\'s karma runs straight into the first child.', 'D1 का 5वां स्वामी {p} D7 लग्न का भी स्वामी: 5वें का कर्म सीधे पहली संतान में।'), { p: c.gName(L5) }) })
  const n5 = c.g(L5)?.nakshatraIndex
  for (const p of new Set([d7L, d75L])) {
    if (p === L5 || n5 == null) continue
    if (c.g(p)?.nakshatraIndex === n5) links.push({ tone: 'info', text: c.f(bi('{p} (D7 key) shares the nakshatra {n} with the 5th lord: a direct past-life link.', '{p} (D7 कुंजी) 5वें स्वामी के साथ {n} नक्षत्र में: पिछले जन्म का सीधा संबंध।'), { p: c.gName(p), n: c.nakName(n5) }) })
  }
  for (const p of NINE) {
    if (c.d7(p) === c.rashi(p) && c.d9(p) === c.rashi(p)) links.push({ tone: 'info', text: c.f(bi('{p} holds the same sign in D1, D9 and D7: its theme repeats in every child.', '{p} D1, D9 और D7 में एक ही राशि में: उसका विषय हर संतान में दोहराता है।'), { p: c.gName(p) }) })
  }

  const flags: Finding[] = []
  const at = (p: string) => houseOf(c.d7(p), c.d7asc)
  if (at('Ra') === 1 && at('Me') === 1) flags.push({ tone: 'warn', text: c.t(bi('Rahu with Mercury in the D7 lagna: trouble through the children.', 'D7 लग्न में राहु बुध: संतान से परेशानी।')) })
  if (at('Ma') === 5) flags.push({ tone: 'warn', text: c.t(bi('Mars in the D7 5th.', 'D7 के 5वें में मंगल।')) })
  if (at('Ke') === 1) flags.push({ tone: 'warn', text: c.t(bi('Ketu in the D7 lagna: separation from a child.', 'D7 लग्न में केतु: संतान से अलगाव।')) })
  if (at('Ra') === 1) flags.push({ tone: 'warn', text: c.t(bi('Rahu in the D7 lagna: non-traditional routes — IVF, a surprise child.', 'D7 लग्न में राहु: अपरंपरागत रास्ते — आईवीएफ, अचानक संतान।')) })
  if ([1, 5, 9].includes(at('Ju'))) flags.push({ tone: 'pass', text: c.f(bi('Jupiter in the D7 {h}.', 'D7 के {h} में गुरु।'), { h: c.ord(at('Ju')) }) })

  return { lagna: `${c.signName(c.d7asc)} · ${c.gName(d7L)}`, rows, links, flags }
}

// ── Fertility ──

function buildSphuta(c: CCtx, kind: 'beej' | 'kshetra'): SphutaReport {
  const ids = kind === 'beej' ? ['Su', 'Ve', 'Ju'] : ['Mo', 'Ma', 'Ju']
  const lons = ids.map((id) => c.g(id)?.lonSidereal ?? 0)
  const sum = lons.reduce((a, b) => a + b, 0)
  const lon = norm(sum)
  const sign = Math.floor(lon / 30) + 1
  const deg = lon % 30
  const nak = nakOf(lon)
  const pada = Math.floor((lon % NAK_SPAN) / (NAK_SPAN / 4)) + 1
  const lord = SIGN_LORD[sign as Rashi]
  const d9 = D9(lon), d7 = D7(lon)
  const odd = sign % 2 === 1, d9odd = d9 % 2 === 1
  const findings: Finding[] = []
  let pts = 0
  const wantOdd = kind === 'beej'
  if (odd === wantOdd) { pts++; findings.push({ tone: 'pass', text: c.t(wantOdd ? bi('In an odd sign: the seed is strong (classical).', 'विषम राशि में: बीज बलवान (शास्त्रीय)।') : bi('In an even sign: the field is fertile (classical).', 'सम राशि में: क्षेत्र उपजाऊ (शास्त्रीय)।')) }) }
  else { pts--; findings.push({ tone: 'warn', text: c.t(wantOdd ? bi('In an even sign: the seed is weaker (classical).', 'सम राशि में: बीज कमजोर (शास्त्रीय)।') : bi('In an odd sign: the field is weaker (classical).', 'विषम राशि में: क्षेत्र कमजोर (शास्त्रीय)।')) }) }
  if (d9odd === wantOdd) { pts++; findings.push({ tone: 'pass', text: c.t(bi('Its navamsha agrees.', 'उसका नवमांश सहमत।')) }) }
  else { pts--; findings.push({ tone: 'warn', text: c.t(bi('Its navamsha disagrees.', 'उसका नवमांश असहमत।')) }) }
  if (c.jupiterOn(sign)) { pts++; findings.push({ tone: 'pass', text: c.t(bi('Jupiter sits in or aspects its sign: life is supported.', 'गुरु उसकी राशि में या दृष्टि: जीवन को सहारा।')) }) }
  const mal = c.inSign(sign).filter((p) => HARD.includes(p))
  if (mal.length) { pts--; findings.push({ tone: 'warn', text: c.f(bi('Malefics in its sign: {p}.', 'उसकी राशि में पाप ग्रह: {p}।'), { p: mal.map(c.gName).join(', ') }) }) }
  if ([6, 8, 12].includes(c.house(lord))) { pts--; findings.push({ tone: 'warn', text: c.f(bi('Its lord {p} sits in the {h}.', 'उसका स्वामी {p} {h} में।'), { p: c.gName(lord), h: c.ord(c.house(lord)) }) }) }
  else if (c.strong(lord)) { pts++; findings.push({ tone: 'pass', text: c.f(bi('Its lord {p} is strong.', 'उसका स्वामी {p} बलवान।'), { p: c.gName(lord) }) }) }
  const d7h = houseOf(d7, c.d7asc)
  if ([6, 8, 12].includes(d7h)) { pts--; findings.push({ tone: 'warn', text: c.f(bi('In D7 it falls in the {h} from the D7 lagna.', 'D7 में यह D7 लग्न से {h} में।'), { h: c.ord(d7h) }) }) }
  else if ([1, 5, 9].includes(d7h)) { pts++; findings.push({ tone: 'pass', text: c.f(bi('In D7 it falls in the {h}: the blueprint welcomes it.', 'D7 में यह {h} में: नक्शा स्वागत करता है।'), { h: c.ord(d7h) }) }) }
  const formula = `${ids.map((id, i) => `${c.gName(id)} ${dms(lons[i]!)}`).join(' + ')} = ${dms(sum)}${sum >= 360 ? ` → ${dms(lon)}` : ''}`
  return {
    kind, name: c.t(kind === 'beej' ? bi('Beej sphuta — the seed', 'बीज स्फुट — बीज') : bi('Kshetra sphuta — the field', 'क्षेत्र स्फुट — क्षेत्र')),
    formula, lon: r1(lon), signName: c.signName(sign), degree: dms(deg), nakshatra: c.nakName(nak), pada,
    lord: c.gName(lord), lordPlace: place(c, lord), d9: c.signName(d9), d7: c.signName(d7),
    tone: pts >= 2 ? 'pass' : pts >= 0 ? 'warn' : 'fail', findings,
  }
}

function sphutaFor(c: CCtx): SphutaReport[] {
  if (c.gender === 'male') return [buildSphuta(c, 'beej')]
  if (c.gender === 'female') return [buildSphuta(c, 'kshetra')]
  return [buildSphuta(c, 'beej'), buildSphuta(c, 'kshetra')]
}

function maleChecks(c: CCtx): Check[] {
  const out: Check[] = []
  const add = (id: string, ok: boolean, label: Bi, text: Bi, tone: Tone = 'warn') => { if (ok) out.push({ id, label: c.t(label), tone, text: c.t(text) }) }
  add('m-2-8-12', (c.house('Ra') === 2 || c.house('Sa') === 2) && c.house('Me') === 8 && c.house('Mo') === 12, bi('Rahu/Saturn 2nd, Mercury 8th, Moon 12th', 'राहु/शनि 2रे, बुध 8वें, चंद्र 12वें'), bi('A classic combination for weak potency.', 'कमजोर पौरुष का शास्त्रीय योग।'), 'fail')
  add('m-ve-ma', c.conj('Ve', 'Ma') && [1, 8].includes(c.rashi('Ve')), bi('Venus–Mars in Aries or Scorpio', 'मेष या वृश्चिक में शुक्र–मंगल'), bi('Heat in the seed; desire high, quality low.', 'बीज में ताप; इच्छा अधिक, गुणवत्ता कम।'))
  add('m-8-ve-ma', c.house('Ve') === 8 && c.house('Ma') === 8 && (c.inHouse('Sa', [8]) || c.inHouse('Ra', [8]) || c.inHouse('Ke', [8]) || c.aspects('Sa', c.signOfHouse(8))), bi('Venus and Mars afflicted in the 8th', '8वें में पीड़ित शुक्र मंगल'), bi('Testicular or sperm trouble.', 'अंडकोष या शुक्राणु की समस्या।'), 'fail')
  add('m-sa-me', c.conj('Sa', 'Me'), bi('Saturn–Mercury', 'शनि–बुध'), bi('Erectile weakness.', 'शिथिलता।'))
  add('m-mo-ra', c.conj('Mo', 'Ra'), bi('Moon–Rahu', 'चंद्र–राहु'), bi('Premature release; anxiety.', 'शीघ्र स्खलन; चिंता।'))
  add('m-sa-mo', c.conj('Sa', 'Mo') && [2, 4, 7, 8, 12].includes(c.house('Mo')), bi('Saturn–Moon in 2/4/7/8/12', '2/4/7/8/12 में शनि–चंद्र'), bi('Fear-based impotence — the mind blocks the body.', 'डर से उपजी नपुंसकता — मन शरीर को रोकता है।'))
  add('m-ve-weak', c.afflicted('Ve') || c.debil('Ve') || !!c.g('Ve')?.isCombust, bi('Venus afflicted', 'पीड़ित शुक्र'), bi('The seed itself needs support.', 'बीज को ही सहारा चाहिए।'))
  add('m-su-weak', c.afflicted('Su') || c.debil('Su'), bi('Sun afflicted', 'पीड़ित सूर्य'), bi('Vitality of the seed is low.', 'बीज का तेज कम।'))
  if (!out.length) out.push({ id: 'm-none', label: c.t(bi('No male combination from class', 'कक्षा का कोई पुरुष योग नहीं')), tone: 'pass', text: c.t(bi('Venus and the Sun carry the seed without a class combination against them.', 'शुक्र और सूर्य बिना किसी विरोधी योग के बीज संभालते हैं।')) })
  return out
}

function femaleChecks(c: CCtx): Check[] {
  const out: Check[] = []
  const add = (id: string, ok: boolean, label: Bi, text: Bi, tone: Tone = 'warn') => { if (ok) out.push({ id, label: c.t(label), tone, text: c.t(text) }) }
  add('f-mo-sa', c.conj('Mo', 'Sa'), bi('Moon–Saturn', 'चंद्र–शनि'), bi('Hormonal imbalance; delay.', 'हार्मोन असंतुलन; देरी।'))
  add('f-mo-ra', c.conj('Mo', 'Ra'), bi('Moon–Rahu', 'चंद्र–राहु'), bi('Irregular cycle; false-pregnancy signs.', 'अनियमित चक्र; झूठी गर्भावस्था के लक्षण।'))
  add('f-mo-ke', c.conj('Mo', 'Ke'), bi('Moon–Ketu', 'चंद्र–केतु'), bi('Eggs not forming or not released.', 'अंडे न बनना या न छूटना।'))
  add('f-ve-ke', c.conj('Ve', 'Ke'), bi('Venus–Ketu', 'शुक्र–केतु'), bi('Ovum release trouble; miscarriage.', 'अंडाणु छूटने की समस्या; गर्भपात।'))
  add('f-sa-ma', c.conj('Sa', 'Ma'), bi('Saturn–Mars', 'शनि–मंगल'), bi('Fibroids, cysts, blockage.', 'फाइब्रॉइड, गांठ, अवरोध।'), 'fail')
  add('f-ma-ra', c.conj('Ma', 'Ra'), bi('Mars–Rahu', 'मंगल–राहु'), bi('Surgery.', 'शल्य।'))
  add('f-ma-8', c.house('Ma') === 8, bi('Mars in the 8th', '8वें में मंगल'), bi('Miscarriage, caesarean or surgery.', 'गर्भपात, सिजेरियन या शल्य।'))
  add('f-ma-4', c.linked('Ma', c.lordOf(4)) && c.houseAffl(4).score >= 2, bi('Mars on an afflicted 4th', 'पीड़ित 4थे पर मंगल'), bi('Uterus and implantation need care.', 'गर्भाशय और प्रत्यारोपण को देखभाल चाहिए।'))
  add('f-sa-5', c.inSign(c.signOfHouse(5)).includes('Sa') || c.aspects('Sa', c.signOfHouse(5)), bi('Saturn on the 5th', '5वें पर शनि'), bi('Tube blockage or PCOS to rule out.', 'नलिका अवरोध या पीसीओएस की जांच।'))
  add('f-5', c.houseAffl(5).score >= 2.5, bi('An afflicted 5th', 'पीड़ित 5वां'), bi('Conception itself is pressed.', 'गर्भधारण स्वयं दबा है।'), 'fail')
  add('f-8', c.houseAffl(8).score >= 2.5 && c.linked(c.lordOf(8), c.lordOf(5)), bi('An afflicted 8th tied to the 5th', '5वें से बंधा पीड़ित 8वां'), bi('Repeated miscarriage to watch.', 'बार-बार गर्भपात पर ध्यान।'), 'fail')
  add('f-ju', c.weak('Ju'), bi('Weak Jupiter', 'कमजोर गुरु'), bi('Foetal growth needs support month by month.', 'भ्रूण की बढ़त को महीने दर महीने सहारा चाहिए।'))
  add('f-ra-5', c.inSign(c.signOfHouse(5)).includes('Ra') || c.conj('Ra', c.lordOf(5)), bi('Rahu on the 5th or its lord', '5वें या उसके स्वामी पर राहु'), bi('IVF and unusual routes; false pregnancy.', 'आईवीएफ और असामान्य रास्ते; झूठी गर्भावस्था।'))
  for (const id of ['Mo', 'Ve', 'Ma'] as const) {
    const n = c.g(id)?.nakshatraIndex
    const t = n != null ? FEMALE_NAK[n] : undefined
    if (t) out.push({ id: `f-nak-${id}`, label: c.f(bi('{p} in {n}', '{n} में {p}'), { p: c.gName(id), n: c.nakName(n!) }), tone: 'warn', text: c.t(t) })
  }
  if (!out.length) out.push({ id: 'f-none', label: c.t(bi('No female combination from class', 'कक्षा का कोई स्त्री योग नहीं')), tone: 'pass', text: c.t(bi('Moon, Venus, Mars and Jupiter carry the cycle, ovum, womb and life without a class combination against them.', 'चंद्र, शुक्र, मंगल और गुरु बिना विरोधी योग के चक्र, अंडाणु, गर्भ और जीवन संभालते हैं।')) })
  return out
}

function karmicChecks(c: CCtx): Check[] {
  const out: Check[] = []
  if (c.conj('Ve', 'Ke')) out.push({ id: 'k-ve-ke', label: c.t(bi('Venus–Ketu', 'शुक्र–केतु')), tone: 'warn', text: c.t(bi('Relationship karma.', 'रिश्तों का कर्म।')) })
  if (c.linked('Mo', 'Sa')) out.push({ id: 'k-mo-sa', label: c.t(bi('Moon–Saturn', 'चंद्र–शनि')), tone: 'warn', text: c.t(bi('Emotional pain carried forward.', 'आगे चला भावनात्मक दर्द।')) })
  if (c.conj('Ma', 'Ke')) out.push({ id: 'k-ma-ke', label: c.t(bi('Mars–Ketu', 'मंगल–केतु')), tone: 'warn', text: c.t(bi('A past pregnancy loss returns.', 'पिछला गर्भपात लौटता है।')) })
  return out
}

function buildFertility(c: CCtx): FertilityReport {
  const roles = FERTILITY_ROLE.map((r): RoleRow => ({
    id: r.id, name: c.gName(r.id), role: c.t(r.role),
    read: c.gender === 'male' ? c.t(r.male) : c.gender === 'female' ? c.t(r.female) : `${c.t(r.male)} / ${c.t(r.female)}`,
    place: place(c, r.id), tone: toneOf(c.planetAffl(r.id).score),
  }))
  const d9: Finding[] = []
  for (const id of ['Mo', 'Ve', 'Ma', 'Ju', 'Su'] as const) {
    const dg = dignityIn(id, c.d9(id))
    if (dg === 'debilitated') d9.push({ tone: 'warn', text: c.f(bi('{p} is debilitated in D9: the body gives way here.', 'D9 में {p} नीच: शरीर यहां हारता है।'), { p: c.gName(id) }) })
    else if (dg !== 'other') d9.push({ tone: 'pass', text: c.f(bi('{p} is {d} in D9.', 'D9 में {p} {d}।'), { p: c.gName(id), d: c.t(DIG_NAME[dg]) }) })
  }
  return {
    gender: c.gender, sphuta: sphutaFor(c), roles,
    male: c.gender === 'female' ? [] : maleChecks(c),
    female: c.gender === 'male' ? [] : femaleChecks(c),
    karmic: karmicChecks(c), d9,
  }
}

// ── Yogas ──

function buildYogas(c: CCtx): YogaReport {
  const H = (id: string, ...hs: number[]) => hs.includes(c.house(id))
  const L = (h: number) => c.lordOf(h)
  const cond = (en: string, hi: string, ok: boolean) => ({ label: c.t(bi(en, hi)), ok })
  const row = (id: YogaId, conds: { label: string; ok: boolean }[], any = false): YogaRow => {
    const met = any ? conds.some((x) => x.ok) : conds.every((x) => x.ok)
    const miss = conds.filter((x) => !x.ok).length
    return { id, name: c.t(YOGA[id]), met, near: !met && !any && conds.length >= 3 && miss === 1, conds }
  }
  const s5 = c.signOfHouse(5)
  const L5 = L(5), L1 = L(1), L2 = L(2), L9 = L(9)
  const benOnP = (id: string) => ['Ju', 'Ve'].some((b) => b !== id && c.conj(id, b)) || (id !== 'Ju' && c.aspects('Ju', c.rashi(id)))
  const ju = c.g('Ju')?.lonSidereal ?? 0
  const VARGA10 = [c.rashi('Ju'), D2(ju), D3(ju), D7(ju), D9(ju), D10(ju), D12(ju), D16(ju), D30(ju), D60(ju)]
  const juGood = VARGA10.filter((s) => { const d = dignityIn('Ju', s); return d === 'own' || d === 'exalted' }).length
  const navLord = (id: string) => SIGN_LORD[c.d9(id) as Rashi]
  const linkOrSame = (a: string, b: string) => a === b || c.linked(a, b)

  const blessing: YogaRow[] = [
    row('b1', [cond('Benefic on the 5th or its lord', '5वें या उसके स्वामी पर शुभ', beneficOn(c, s5) || benOnP(L5)), cond('No hard malefic in the 5th', '5वें में कोई कठोर पाप ग्रह नहीं', !c.occ(5).some((p) => HARD.includes(p)))]),
    row('b2', [cond('Benefic on the 5th', '5वें पर शुभ', beneficOn(c, s5)), cond('Benefic on the 5th lord', '5वें स्वामी पर शुभ', benOnP(L5) || L5 === 'Ju'), cond('Jupiter unafflicted', 'गुरु अपीड़ित', !c.afflicted('Ju'))]),
    row('b3', [cond('Lagna lord in the 5th', 'लग्नेश 5वें में', H(L1, 5)), cond('Lagna lord strong', 'लग्नेश बलवान', strongish(c, L1)), cond('Jupiter strong', 'गुरु बलवान', strongish(c, 'Ju'))]),
    row('b4', [cond('Jupiter is the 5th lord', 'गुरु 5वें का स्वामी', L5 === 'Ju'), cond('Jupiter strong', 'गुरु बलवान', strongish(c, 'Ju')), cond('Linked to the lagna lord', 'लग्नेश से जुड़ा', linkOrSame('Ju', L1))]),
    row('b5', [cond(`Jupiter own or exalted in ${juGood} of 10 vargas (needs 4)`, `दस में से ${juGood} वर्गों में गुरु स्वराशि या उच्च (4 चाहिए)`, juGood >= 4)]),
    row('b6', [cond('Lagna lord and 5th lord linked', 'लग्नेश और 5वां स्वामी जुड़े', linkOrSame(L1, L5))]),
    row('b7', [cond('Lagna lord in a kendra', 'लग्नेश केंद्र में', H(L1, 1, 4, 7, 10)), cond('5th lord in a kendra', '5वां स्वामी केंद्र में', H(L5, 1, 4, 7, 10)), cond('2nd lord strong', '2रे का स्वामी बलवान', strongish(c, L2))]),
    row('b8', [cond('Navamsha lord of the lagna lord in a kendra or trikona', 'लग्नेश का नवमांश स्वामी केंद्र या त्रिकोण में', H(navLord(L1), 1, 4, 5, 7, 9, 10))]),
    row('b9', [cond('Lagna lord in the 7th', 'लग्नेश 7वें में', H(L1, 7)), cond('9th lord in the 7th', '9वें का स्वामी 7वें में', H(L9, 7)), cond('2nd lord in the lagna', '2रे का स्वामी लग्न में', H(L2, 1))]),
    row('b10', [cond('7th lord\'s navamsha lord linked to the 1st, 9th or 2nd lord', '7वें स्वामी का नवमांश स्वामी 1ले, 9वें या 2रे स्वामी से जुड़ा', [L1, L9, L2].some((x) => linkOrSame(navLord(L(7)), x)))]),
  ]

  const debils = NINE.filter((p) => c.debil(p))
  const curse: YogaRow[] = [
    row('c1', [cond('Rahu in Sagittarius or Pisces', 'धनु या मीन में राहु', [9, 12].includes(c.rashi('Ra'))), cond('Jupiter in the 5th', '5वें में गुरु', H('Ju', 5)), cond('Saturn in the 5th', '5वें में शनि', H('Sa', 5)), cond('Mars in the 5th', '5वें में मंगल', H('Ma', 5)), cond('9th lord in the 8th', '9वें का स्वामी 8वें में', H(L9, 8))]),
    row('c2', [cond('9th lord in the 5th', '9वें का स्वामी 5वें में', H(L9, 5)), cond('Jupiter with Rahu', 'गुरु राहु साथ', c.conj('Ju', 'Ra')), cond('Mars in the 8th', '8वें में मंगल', H('Ma', 8))]),
    row('c3', [cond('9th lord debilitated', '9वें का स्वामी नीच', c.debil(L9)), cond('12th lord in the 5th', '12वें का स्वामी 5वें में', H(L(12), 5)), cond('Rahu with or aspecting it', 'राहु साथ या दृष्टि', c.conj(L(12), 'Ra') || c.aspects('Ra', c.rashi(L(12))))]),
    row('c4', [cond('Jupiter debilitated', 'गुरु नीच', c.rashi('Ju') === 10), cond('Rahu in the 1st or 5th', 'राहु 1ले या 5वें में', H('Ra', 1, 5)), cond('5th lord in 6/8/12', '5वां स्वामी 6/8/12 में', H(L5, 6, 8, 12))]),
    row('c5', [cond('Leo or Scorpio lagna', 'सिंह या वृश्चिक लग्न', [5, 8].includes(c.asc)), cond('Jupiter in the 8th', '8वें में गुरु', H('Ju', 8))]),
    row('c6', [cond('5th lord in the 8th', '5वां स्वामी 8वें में', H(L5, 8)), cond('Sun in the 8th', '8वें में सूर्य', H('Su', 8)), cond('Moon in the 8th', '8वें में चंद्र', H('Mo', 8))]),
    row('c7', [cond('Jupiter in a Saturn navamsha', 'गुरु शनि के नवमांश में', [10, 11].includes(c.d9('Ju'))), cond('Saturn in the 12th', '12वें में शनि', H('Sa', 12)), cond('Mars in the 12th', '12वें में मंगल', H('Ma', 12)), cond('5th lord in the 12th', '5वां स्वामी 12वें में', H(L5, 12))]),
    row('c8', [cond('Jupiter and Saturn in the lagna with Rahu in the 9th', 'लग्न में गुरु शनि और 9वें में राहु', H('Ju', 1) && H('Sa', 1) && H('Ra', 9)), cond('Jupiter with Rahu in the 12th', '12वें में गुरु राहु', H('Ju', 12) && H('Ra', 12))], true),
  ]

  const gul = c.chart.upagrahas?.Gulika ?? c.chart.upagrahas?.Maandi
  const spirit: YogaRow[] = [
    row('s1', [cond('Saturn in the 5th', '5वें में शनि', H('Sa', 5)), cond('Sun in the 5th', '5वें में सूर्य', H('Su', 5)), cond('Weak Moon in the 7th', '7वें में कमजोर चंद्र', H('Mo', 7) && c.moonWeak), cond('Rahu in the lagna', 'लग्न में राहु', H('Ra', 1)), cond('Jupiter in the 12th', '12वें में गुरु', H('Ju', 12))]),
    row('s2', [cond('Saturn is the 5th lord', 'शनि 5वें का स्वामी', L5 === 'Sa'), cond('Saturn in the 8th', '8वें में शनि', H('Sa', 8)), cond('Mars in the lagna', 'लग्न में मंगल', H('Ma', 1)), cond('Jupiter in the 8th', '8वें में गुरु', H('Ju', 8))]),
    row('s3', [cond('A malefic in the lagna', 'लग्न में पाप ग्रह', c.occ(1).some((p) => [...HARD, 'Su'].includes(p))), cond('Sun in the 12th', '12वें में सूर्य', H('Su', 12)), cond('Saturn, Mercury or Mars in the 5th', '5वें में शनि, बुध या मंगल', ['Sa', 'Me', 'Ma'].some((p) => H(p, 5))), cond('5th lord in the 8th', '5वां स्वामी 8वें में', H(L5, 8))]),
    row('s4', [cond('Rahu in the lagna', 'लग्न में राहु', H('Ra', 1)), cond('Saturn in the 5th', '5वें में शनि', H('Sa', 5)), cond('Jupiter in the 8th', '8वें में गुरु', H('Ju', 8))]),
    row('s5', [cond('Rahu in the lagna', 'लग्न में राहु', H('Ra', 1)), cond('Saturn with the Moon', 'शनि चंद्र साथ', c.conj('Sa', 'Mo')), cond('Jupiter or Venus linked to them', 'गुरु या शुक्र उनसे जुड़े', ['Ju', 'Ve'].some((b) => c.linked(b, 'Sa') && c.linked(b, 'Mo'))), cond('Lagna lord in the 8th', 'लग्नेश 8वें में', H(L1, 8))]),
    row('s6', [cond('Jupiter debilitated', 'गुरु नीच', c.debil('Ju')), cond('5th lord debilitated', '5वां स्वामी नीच', c.debil(L5)), cond('Aspected by a debilitated planet', 'नीच ग्रह की दृष्टि', debils.some((d) => d !== 'Ju' && d !== L5 && (c.aspects(d, c.rashi('Ju')) || c.aspects(d, c.rashi(L5)))))]),
    row('s7', [cond('Saturn in the 1st', '1ले में शनि', H('Sa', 1)), cond('Rahu in the 5th', '5वें में राहु', H('Ra', 5)), cond('Sun in the 8th', '8वें में सूर्य', H('Su', 8)), cond('Mars in the 12th', '12वें में मंगल', H('Ma', 12))]),
    row('s8', [cond('7th lord in 6/8/12', '7वें का स्वामी 6/8/12 में', H(L(7), 6, 8, 12)), cond('Moon in the 5th', '5वें में चंद्र', H('Mo', 5)), cond('Saturn in the lagna', 'लग्न में शनि', H('Sa', 1)), cond('Gulika in the lagna', 'लग्न में गुलिक', !!gul && gul.rashi === c.asc)]),
    row('s9', [cond('Saturn in the 5th', '5वें में शनि', H('Sa', 5)), cond('Venus in the 5th', '5वें में शुक्र', H('Ve', 5)), cond('8th lord in the 5th', '8वें का स्वामी 5वें में', H(L(8), 5)), cond('Jupiter in the 8th', '8वें में गुरु', H('Ju', 8))]),
  ]
  const nb = blessing.filter((y) => y.met).length
  const nc = curse.filter((y) => y.met).length + spirit.filter((y) => y.met).length
  const text = c.f(bi('{b} of 10 blessing yogas hold; {c} curse or spirit yogas match every condition.', '10 में से {b} आशीर्वाद योग; {c} शाप या प्रेत योग हर शर्त पर मिलते हैं।'), { b: nb, c: nc })
  return { blessing, curse, spirit, text }
}

function buildRemedies(c: CCtx): RemedyRow[] {
  const why = new Map<Nine, string[]>()
  const add = (id: string, x: Bi, v: Record<string, string | number> = {}) => {
    const k = id as Nine
    if (!why.has(k)) why.set(k, [])
    why.get(k)!.push(c.f(x, v))
  }
  const s5 = c.signOfHouse(5)
  const L5 = c.lordOf(5)
  for (const p of c.occ(5)) if (HARD.includes(p) || p === 'Su') add(p, bi('sits in the 5th', '5वें में बैठा'))
  for (const p of HARD) if (!c.inSign(s5).includes(p as GrahaId) && c.aspects(p, s5)) add(p, bi('aspects the 5th', '5वें को देखता'))
  for (const p of NINE) if (p !== L5 && MALE_OF(p) && c.conj(p, L5)) add(p, bi('sits with the 5th lord', '5वें स्वामी के साथ'))
  if (c.afflicted(L5)) add(L5, bi('the 5th lord is afflicted', '5वां स्वामी पीड़ित'))
  if (c.moonWeak || c.afflicted('Mo')) add('Mo', bi('the Moon is weak or afflicted', 'चंद्र कमजोर या पीड़ित'))
  if (c.afflicted('Ve')) add('Ve', bi('Venus is afflicted', 'शुक्र पीड़ित'))
  add('Ju', bi('the karaka of children — always', 'संतान का कारक — हमेशा'))
  const order: Nine[] = ['Ju', 'Mo', 'Ve', 'Ma', 'Me', 'Sa', 'Ra', 'Ke', 'Su']
  return order.filter((id) => why.has(id)).map((id) => ({ id, name: c.gName(id), why: why.get(id)!.join('; '), text: c.t(REMEDY[id]) }))
}

// ── Adoption ──

function buildAdoption(c: CCtx): AdoptionReport {
  const L5 = c.lordOf(5), L9 = c.lordOf(9), L8 = c.lordOf(8)
  const s9 = c.signOfHouse(9), s5 = c.signOfHouse(5)
  const strong9 = c.strong(L9) || c.jupiterOn(s9) || c.occ(9).some((p) => BENEFIC.has(p))
  const core = [
    { label: c.t(bi('An afflicted 5th', 'पीड़ित 5वां')), ok: c.houseAffl(5).score >= 2 },
    { label: c.t(bi('5th lord in 6/8/12', '5वां स्वामी 6/8/12 में')), ok: [6, 8, 12].includes(c.house(L5)) },
    { label: c.t(bi('A weak Jupiter', 'कमजोर गुरु')), ok: c.weak('Ju') || c.afflicted('Ju') },
    { label: c.t(bi('A strong 9th', 'बलवान 9वां')), ok: strong9 },
  ]
  const coreMet = core.filter((x) => x.ok).length
  const checks: Check[] = []
  const add = (id: string, ok: boolean, label: Bi, text: Bi, tone: Tone = 'warn') => { if (ok) checks.push({ id, label: c.t(label), tone, text: c.t(text) }) }
  add('a-9-8-5', c.linked(L9, L8) && (c.linked(L9, L5) || c.linked(L8, L5)), bi('9th joined to the 8th and the 5th', '9वां 8वें और 5वें से जुड़ा'), bi('Adoption or step-parenting.', 'गोद लेना या सौतेला रिश्ता।'))
  add('a-sa-ra', c.occ(5).includes('Sa') && (c.occ(5).includes('Ra') || c.aspects('Ra', s5)) && c.afflicted('Mo') && c.aspects('Ju', s9), bi('Saturn and Rahu on the 5th, afflicted Moon, Jupiter on the 9th', '5वें पर शनि और राहु, पीड़ित चंद्र, 9वें पर गुरु'), bi('Classic adoption pattern.', 'गोद लेने का शास्त्रीय ढर्रा।'))
  add('a-5-9-ra', L5 !== L9 && c.linked(L5, L9) && (c.linked('Ra', L5) || c.linked('Ra', L9)), bi('5th and 9th lords linked with Rahu', '5वें और 9वें स्वामी राहु के साथ जुड़े'), bi('A non-biological child.', 'गैर-जैविक संतान।'))
  add('a-ke5-ju9', c.house('Ke') === 5 && c.house('Ju') === 9, bi('Ketu in the 5th, Jupiter in the 9th', '5वें में केतु, 9वें में गुरु'), bi('A lucky adopted child.', 'भाग्यशाली गोद ली संतान।'), 'pass')
  add('a-ra5-ju9', c.house('Ra') === 5 && c.house('Ju') === 9, bi('Rahu in the 5th, Jupiter in the 9th', '5वें में राहु, 9वें में गुरु'), bi('A child of another caste or country.', 'दूसरी जाति या देश की संतान।'), 'info')
  add('a-sa-mo-9', c.conj('Sa', 'Mo') && (c.house('Mo') === 9 || c.linked('Mo', L9)), bi('Saturn–Moon with the 9th', '9वें के साथ शनि–चंद्र'), bi('Raising another\'s child.', 'दूसरे की संतान पालना।'), 'info')
  add('a-mo-4-9', [4, 9].includes(c.house('Mo')) && c.linked('Mo', c.house('Mo') === 4 ? L9 : c.lordOf(4)), bi('Moon joining the 4th and 9th', 'चंद्र 4थे और 9वें को जोड़ता'), bi('A relative\'s child.', 'रिश्तेदार की संतान।'), 'info')
  const n9 = c.g(L9)?.nakshatraIndex, n5 = c.g(L5)?.nakshatraIndex
  add('a-same-nak', L5 !== L9 && n9 != null && n9 === n5, bi('5th and 9th lords in the same nakshatra', '5वें और 9वें स्वामी एक ही नक्षत्र में'), bi('The adopted child was your biological child in a past life.', 'गोद ली संतान पिछले जन्म में आपकी जैविक संतान थी।'), 'info')
  const jn = c.g('Mo')?.nakshatraIndex ?? 0
  const nh = ADOPT_NAK[jn]
  if (nh) checks.push({ id: 'a-janma', label: c.f(bi('Janma nakshatra {n}', 'जन्म नक्षत्र {n}'), { n: c.nakName(jn) }), tone: 'info', text: c.t(nh) })
  // D7
  const d7h = (p: string) => houseOf(c.d7(p), c.d7asc)
  const d7L = SIGN_LORD[c.d7asc as Rashi]
  add('a-d7-l12', d7h(d7L) === 12, bi('D7 lagna lord in the D7 12th', 'D7 लग्नेश D7 के 12वें में'), bi('A non-biological child.', 'गैर-जैविक संतान।'))
  add('a-d7-ke1', d7h('Ke') === 1, bi('Ketu in the D7 lagna', 'D7 लग्न में केतु'), bi('Separation.', 'अलगाव।'))
  add('a-d7-ra1', d7h('Ra') === 1, bi('Rahu in the D7 lagna', 'D7 लग्न में राहु'), bi('Non-traditional routes or IVF.', 'अपरंपरागत रास्ते या आईवीएफ।'), 'info')
  const d75 = wrap(c.d7asc + 4), d79 = wrap(c.d7asc + 8)
  const d7weak5 = NINE.some((p) => c.d7(p) === d75 && HARD.includes(p)) || [6, 8, 12].includes(d7h(SIGN_LORD[d75 as Rashi]))
  const d7strong9 = NINE.some((p) => c.d7(p) === d79 && BENEFIC.has(p)) || ['own', 'exalted'].includes(dignityIn(SIGN_LORD[d79 as Rashi], c.d7(SIGN_LORD[d79 as Rashi])))
  add('a-d7-5-9', d7weak5 && d7strong9, bi('Weak D7 5th, strong D7 9th', 'कमजोर D7 5वां, बलवान D7 9वां'), bi('Confirms adoption.', 'गोद लेने की पुष्टि।'))
  add('a-d7-ju9', d7h('Ju') === 9, bi('Jupiter in the D7 9th', 'D7 के 9वें में गुरु'), bi('A lucky adopted child.', 'भाग्यशाली गोद ली संतान।'), 'pass')
  add('a-d7-sa', ['own', 'exalted'].includes(dignityIn('Sa', c.d7('Sa'))), bi('Strong Saturn in D7', 'D7 में बलवान शनि'), bi('Responsibility for a child.', 'संतान की जिम्मेदारी।'), 'info')
  // D9
  const d9h = (p: string) => houseOf(c.d9(p), c.d9asc)
  add('a-d9-mo4', d9h('Mo') === 4, bi('Moon in the D9 4th', 'D9 के 4थे में चंद्र'), bi('Raising and nurturing a child of the heart.', 'मन की संतान को पालना।'), 'info')
  add('a-d9-ke5', d9h('Ke') === 5, bi('Ketu in the D9 5th', 'D9 के 5वें में केतु'), bi('Detachment from the biological route.', 'जैविक मार्ग से विरक्ति।'), 'info')
  add('a-d9-sa9', d9h('Sa') === 9, bi('Saturn in the D9 9th', 'D9 के 9वें में शनि'), bi('Adoption late in life.', 'जीवन में देर से गोद लेना।'), 'info')
  add('a-d9-ju12', c.d9('Ju') === 12, bi('Jupiter in Pisces in D9', 'D9 में मीन का गुरु'), bi('A spiritual adoption.', 'आध्यात्मिक गोद लेना।'), 'info')
  const d95L = SIGN_LORD[wrap(c.d9asc + 4) as Rashi]
  const rs = ADOPT_REASON[c.d9(d95L)]
  const reason = rs ? c.f(bi('D9 5th lord {p} in {s}: {t}', 'D9 का 5वां स्वामी {p} {s} में: {t}'), { p: c.gName(d95L), s: c.signName(c.d9(d95L)), t: c.t(rs) }) : null

  // Age windows
  const windows: AgeWindow[] = []
  const flav = (from: number) => c.t(AGE_FLAVOUR.find((a) => from >= a.from && (a.to == null || from < a.to))?.text ?? AGE_FLAVOUR[0]!.text)
  const wpush = (label: string, from: number, to: number | null) => windows.push({ label, from, to, flavour: flav(from) })
  if (c.linked('Sa', L9) || c.occ(9).includes('Sa')) wpush(c.t(bi('Saturn with the 9th', '9वें के साथ शनि')), 34, 40)
  if (c.linked('Ra', L9) || c.occ(9).includes('Ra')) wpush(c.t(bi('Rahu with the 9th', '9वें के साथ राहु')), 36, 42)
  if (c.house('Ke') === 5) wpush(c.t(bi('Ketu in the 5th', '5वें में केतु')), 32, null)
  if (c.house('Ju') === 9) wpush(c.t(bi('Jupiter in the 9th', '9वें में गुरु')), 30, 36)
  if (c.conj('Sa', 'Mo')) { wpush(c.t(bi('Saturn–Moon (first)', 'शनि–चंद्र (पहला)')), 24, 30); wpush(c.t(bi('Saturn–Moon (later)', 'शनि–चंद्र (बाद में)')), 35, null) }
  const lordWin = ADOPT_AGE[L9 as Nine]
  if (lordWin && lordWin.from > 0) wpush(c.f(bi('9th lord {p}', '9वें का स्वामी {p}'), { p: c.gName(L9) }), lordWin.from, lordWin.to)

  // Gender lean
  const votes: string[] = []
  let m = 0, f = 0
  const vote = (label: Bi, s: number) => { const male = s % 2 === 1; if (male) m++; else f++; votes.push(`${c.t(label)}: ${c.signName(s)} — ${c.t(male ? bi('male', 'पुरुष') : bi('female', 'स्त्री'))}`) }
  vote(bi('9th house', '9वां भाव'), s9)
  vote(bi('9th lord', '9वें का स्वामी'), c.rashi(L9))
  vote(bi('Jupiter', 'गुरु'), c.rashi('Ju'))
  vote(bi('D7 9th', 'D7 का 9वां'), d79)
  let lean: 'male' | 'female' | 'mixed' = m > f ? 'male' : f > m ? 'female' : 'mixed'
  if (lean === 'mixed') {
    const ju = (c.strong('Ju') ? 1 : 0) - (c.weak('Ju') ? 1 : 0)
    const ve = (c.strong('Ve') ? 1 : 0) - (c.weak('Ve') ? 1 : 0)
    if (ju > ve) lean = 'male'
    else if (ve > ju) lean = 'female'
    votes.push(c.t(bi('Tie: Jupiter (male) vs Venus (female) by strength.', 'बराबरी: बल से गुरु (पुरुष) बनाम शुक्र (स्त्री)।')))
  }
  const LEAN: Record<typeof lean, Bi> = { male: bi('Leans to a boy.', 'पुत्र की ओर झुकाव।'), female: bi('Leans to a girl.', 'पुत्री की ओर झुकाव।'), mixed: bi('No clear lean.', 'कोई स्पष्ट झुकाव नहीं।') }

  const signals = checks.filter((x) => x.tone === 'warn').length
  const tone: Tone = coreMet === 4 ? 'fail' : coreMet >= 3 || signals >= 3 ? 'warn' : 'info'
  const text = c.t(coreMet === 4
    ? bi('All four classic conditions hold: the biological route is pressed and the 9th is strong — adoption is clearly shown. Rule the biological child out first.', 'चारों शास्त्रीय शर्तें मिलती हैं: जैविक मार्ग दबा और 9वां बलवान — गोद लेना साफ दिखता है। पहले जैविक संतान को परखें।')
    : coreMet >= 3 || signals >= 3 ? bi('Several adoption signs show; read them with the promise before saying anything.', 'गोद लेने के कई संकेत हैं; कुछ कहने से पहले उन्हें वादे के साथ पढ़ें।')
      : bi('Adoption is not the main story of this chart; the signs below are colour only.', 'गोद लेना इस कुंडली की मुख्य कहानी नहीं; नीचे के संकेत केवल रंग हैं।'))
  return { tone, text, core, coreMet, checks, reason, windows, gender: { lean, text: c.t(LEAN[lean]), votes } }
}

// ── Timing ──

const ROLE: Record<string, Bi> = {
  l5: bi('5th lord', '5वां स्वामी'), ju: bi('Jupiter — karaka', 'गुरु — कारक'), occ: bi('in the 5th', '5वें में'),
  l9: bi('9th lord', '9वें का स्वामी'), l1: bi('lagna lord', 'लग्नेश'), d7: bi('D7 lagna lord', 'D7 लग्नेश'), mo: bi('the Moon', 'चंद्र'),
}

function significators(c: CCtx): Map<GrahaId, { w: number; roles: string[] }> {
  const m = new Map<GrahaId, { w: number; roles: string[] }>()
  const add = (id: GrahaId, w: number, role: string) => {
    const x = m.get(id) ?? { w: 0, roles: [] }
    x.w = Math.max(x.w, w)
    x.roles.push(c.t(ROLE[role]!))
    m.set(id, x)
  }
  add(c.lordOf(5), 3, 'l5')
  add('Ju', 3, 'ju')
  for (const p of c.occ(5)) add(p, 2, 'occ')
  add(c.lordOf(9), 2, 'l9')
  add(c.lordOf(1), 1, 'l1')
  add(SIGN_LORD[c.d7asc as Rashi], 1, 'd7')
  return m
}

function moonTouch(c: CCtx, id: string) {
  return id === 'Mo' || c.conj(id, 'Mo') || SIGN_LORD[c.rashi('Mo') as Rashi] === id
}

function buildTiming(c: CCtx): TimingReport {
  const sig = significators(c)
  const s5 = c.signOfHouse(5), s9 = c.signOfHouse(9)
  const l5s = c.rashi(c.lordOf(5))
  const months: { t: Date; md: DashaNode; ad: DashaNode; score: number; moon: boolean; reasons: string[] }[] = []
  const start = c.birth.getTime() + 18 * YEAR_MS
  const stop = c.birth.getTime() + 50 * YEAR_MS
  for (let t = start; t <= stop; t += 30.4375 * 86_400_000) {
    const d = new Date(t)
    const md = curNode(c.chart.dashas?.vimshottari, d)
    const ad = curNode(md?.children, d)
    if (!md || !ad) continue
    const wm = sig.get(md.lord as GrahaId)?.w ?? 0
    const wa = sig.get(ad.lord as GrahaId)?.w ?? 0
    const ds = wm + wa
    if (ds < 3) continue
    const js = transitSign(c, 'Ju', d)
    if (js == null) break
    let ju = 0
    const reasons: string[] = []
    if (js === s5 || aspectsSign('Ju', js, s5)) { ju += 2; reasons.push(c.t(js === s5 ? bi('Jupiter transits the 5th', 'गुरु 5वें से गोचर') : bi('Jupiter aspects the 5th', 'गुरु 5वें को देखता'))) }
    if (js === s9 || js === c.asc) { ju += 1; reasons.push(c.t(js === s9 ? bi('Jupiter transits the 9th', 'गुरु 9वें से गोचर') : bi('Jupiter transits the lagna', 'गुरु लग्न से गोचर'))) }
    if (js === l5s || aspectsSign('Ju', js, l5s)) { ju += 1; reasons.push(c.t(bi('Jupiter on the natal 5th lord', 'जन्म 5वें स्वामी पर गुरु'))) }
    if (!ju) continue
    const ss = transitSign(c, 'Sa', d)
    let sa = 0
    if (ss != null && (ss === s5 || aspectsSign('Sa', ss, s5))) { sa = 1; reasons.push(c.t(bi('Saturn also touches the 5th', 'शनि भी 5वें को छूता'))) }
    const moon = moonTouch(c, md.lord) || moonTouch(c, ad.lord)
    if (moon) reasons.push(c.t(bi('the Moon is involved', 'चंद्र जुड़ा है')))
    months.push({ t: d, md, ad, score: ds + ju + sa + (moon ? 1 : 0), moon, reasons })
  }
  const windows: TimingWindow[] = []
  type Acc = { s: Date; e: Date; md: DashaNode; ad: DashaNode; score: number; moon: boolean; reasons: Set<string> }
  let cur: Acc | null = null
  const flush = () => {
    if (!cur) return
    const e = new Date(cur.e.getTime() + 30 * 86_400_000)
    windows.push({
      start: ymd(cur.s), end: ymd(e), ageFrom: ageAt(c, cur.s), ageTo: ageAt(c, e),
      md: c.gName(cur.md.lord), ad: c.gName(cur.ad.lord), score: cur.score, strong: cur.score >= 8 && cur.moon, moon: cur.moon,
      reasons: [...cur.reasons], current: cur.s <= c.at && c.at < e, past: e <= c.at,
    })
    cur = null
  }
  for (const mo of months) {
    const c0: Acc | null = cur
    if (c0 && mo.md === c0.md && mo.ad === c0.ad && mo.t.getTime() - c0.e.getTime() < 40 * 86_400_000) {
      c0.e = mo.t
      c0.score = Math.max(c0.score, mo.score)
      c0.moon = c0.moon || mo.moon
      for (const r of mo.reasons) c0.reasons.add(r)
    } else {
      flush()
      cur = { s: mo.t, e: mo.t, md: mo.md, ad: mo.ad, score: mo.score, moon: mo.moon, reasons: new Set(mo.reasons) }
    }
  }
  flush()

  // The moment
  const nodes = [c.md, c.ad, c.pd].filter(Boolean) as DashaNode[]
  const periods = nodes.map((n, i) => ({
    level: c.t(LEVEL[i]!), lord: c.gName(n.lord), start: ymd(toDate(n.start)), end: ymd(toDate(n.end)),
    role: sig.get(n.lord as GrahaId)?.roles.join(', ') ?? (moonTouch(c, n.lord) ? c.t(ROLE.mo!) : null),
  }))
  const transits: TransitRow[] = []
  const moon = c.rashi('Mo')
  for (const id of ['Ju', 'Sa', 'Ra'] as GrahaId[]) {
    const s = transitSign(c, id, c.at)
    if (s == null) continue
    const fl = houseOf(s, c.asc), fm = houseOf(s, moon)
    const notes: string[] = []
    if (s === s5) notes.push(c.t(bi('over the 5th', '5वें पर')))
    else if (aspectsSign(id, s, s5)) notes.push(c.t(bi('aspecting the 5th', '5वें को देखता')))
    if (s === s9) notes.push(c.t(bi('over the 9th', '9वें पर')))
    if (fl === 1) notes.push(c.t(bi('over the lagna', 'लग्न पर')))
    if (fm === 5) notes.push(c.t(bi('5th from the Moon', 'चंद्र से 5वां')))
    if (s === l5s) notes.push(c.t(bi('over the natal 5th lord', 'जन्म 5वें स्वामी पर')))
    transits.push({ id, name: c.gName(id), signName: c.signName(s), fromLagna: fl, fromMoon: fm, note: notes.join('; ') })
  }
  const live = windows.find((w) => w.current)
  const next = windows.find((w) => !w.past && !w.current)
  const text = live
    ? c.f(bi('A supporting window is open now: {m}–{a} until {e}.', 'अभी सहायक खिड़की खुली है: {m}–{a}, {e} तक।'), { m: live.md, a: live.ad, e: live.end })
    : next ? c.f(bi('Next supporting window: {m}–{a} from {s} (age {g}).', 'अगली सहायक खिड़की: {m}–{a}, {s} से (उम्र {g})।'), { m: next.md, a: next.ad, s: next.start, g: next.ageFrom })
      : c.t(bi('No later window between ages 18 and 50 combines dasha and Jupiter.', '18 से 50 की उम्र में आगे कोई खिड़की दशा और गुरु को साथ नहीं लाती।'))
  const momentText = periods.length
    ? c.f(bi('{m} with {a}{r}.', '{m} में {a}{r}।'), { m: periods[0]!.lord, a: periods[1]?.lord ?? '—', r: periods[1]?.role ? ` — ${periods[1].role}` : '' })
    : c.t(bi('No running dasha found.', 'चालू दशा नहीं मिली।'))
  return {
    windows: windows.slice(0, 40),
    moment: { periods, transits, text: momentText },
    significators: [...sig.entries()].map(([id, x]) => ({ id, name: c.gName(id), role: x.roles.join(', ') })),
    text,
  }
}

// ── Partner ──

function buildPartner(self: CCtx, p: CCtx, selfPromise: PromiseReport): PartnerReport {
  const promise = buildPromise(p)
  const soul = buildSoul(p)
  const checks = [...(p.gender === 'female' ? [] : maleChecks(p)), ...(p.gender === 'male' ? [] : femaleChecks(p)), ...karmicChecks(p)]
  const couple: Finding[] = []
  const rank: Record<Verdict, number> = { strong: 3, good: 2, delayed: 1, heavy: 0 }
  const a = rank[selfPromise.verdict], b = rank[promise.verdict]
  couple.push({ tone: a >= 2 && b >= 2 ? 'pass' : 'warn', text: self.f(bi('Your promise: {a}. Partner\'s promise: {b}.', 'आपका वादा: {a}। साथी का वादा: {b}।'), { a: selfPromise.verdictName, b: promise.verdictName }) })
  if (a !== b) couple.push({ tone: 'info', text: self.t(a > b ? bi('The partner\'s chart carries more of the weight: read their fertility first.', 'साथी की कुंडली अधिक भार उठाती है: पहले उनकी प्रजनन क्षमता पढ़ें।') : bi('Your chart carries more of the weight: read your own fertility first.', 'आपकी कुंडली अधिक भार उठाती है: पहले अपनी प्रजनन क्षमता पढ़ें।')) })
  const sharedL5 = self.g(self.lordOf(5))?.nakshatraIndex
  if (sharedL5 != null && sharedL5 === p.g(p.lordOf(5))?.nakshatraIndex) couple.push({ tone: 'info', text: self.t(bi('Both 5th lords sit in the same nakshatra: one child-karma shared by two.', 'दोनों 5वें स्वामी एक ही नक्षत्र में: एक संतान कर्म, दो में बंटा।')) })
  if (self.rashi('Ju') === p.rashi('Mo') || p.rashi('Ju') === self.rashi('Mo')) couple.push({ tone: 'pass', text: self.t(bi('One partner\'s Jupiter falls on the other\'s Moon: blessing on conception.', 'एक साथी का गुरु दूसरे के चंद्र पर: गर्भधारण पर आशीर्वाद।')) })
  return {
    name: p.chart.meta.name, gender: p.gender, verdict: promise.verdict, verdictName: promise.verdictName,
    fifth: `${p.signName(p.signOfHouse(5))} · ${p.gName(p.lordOf(5))} → ${p.ord(p.house(p.lordOf(5)))}`,
    jupiter: place(p, 'Ju'), typeName: soul.typeName, sphuta: sphutaFor(p), checks, couple,
  }
}

// ── Build ──

export function buildChildLab(chart: ChartOutput, opts: ChildLabOptions = {}): ChildLab {
  const lang = opts.lang ?? 'en'
  const now = opts.now ?? new Date()
  const at = opts.asOf ?? now
  const c = buildCCtx(chart, lang, at)

  const promise = buildPromise(c)
  const soul = buildSoul(c)
  const children = buildChildren(c)
  const fertility = buildFertility(c)
  const yogas = buildYogas(c)
  const adoption = buildAdoption(c)
  const timing = buildTiming(c)
  const partner = opts.partner ? buildPartner(c, buildCCtx(opts.partner, lang, at), promise) : null

  const L5 = c.lordOf(5)
  const headline: string[] = [
    `${promise.verdictName}: ${promise.text}`,
    c.f(bi('5th lord {p}. {t}', '5वां स्वामी {p}। {t}'), { p: c.gName(L5), t: soul.lord.text }),
    c.f(bi('Most likely kind of child: {t}', 'संतान का संभावित प्रकार: {t}'), { t: soul.typeName }),
  ]
  const first = children.rows[0]
  if (first) headline.push(c.f(bi('First child (D7 lagna, {s}): {k}.', 'पहली संतान (D7 लग्न, {s}): {k}।'), { s: first.signName, k: first.kindName }))
  if (promise.delay.length) headline.push(promise.delay[0]!.text)
  for (const s of fertility.sphuta) headline.push(c.f(bi('{n}: {s} {d}, {k}.', '{n}: {s} {d}, {k}।'), { n: s.name, s: s.signName, d: s.degree, k: s.nakshatra }))
  const metBad = [...yogas.curse, ...yogas.spirit].filter((y) => y.met)
  if (metBad.length) headline.push(c.f(bi('Karmic yoga to remedy: {y}.', 'उपाय योग्य कर्म योग: {y}।'), { y: metBad.map((y) => y.name).join('; ') }))
  if (adoption.coreMet >= 3) headline.push(adoption.text)
  headline.push(timing.text)

  return {
    generatedAt: now.toISOString(),
    asOf: ymd(at),
    lang,
    gender: c.gender,
    overview: {
      lagna: `${c.signName(c.asc)} · ${c.nakName(nakOf(c.ascLon))}`,
      fifth: `${c.signName(c.signOfHouse(5))}${c.occ(5).length ? ` · ${c.occ(5).map(c.gName).join(', ')}` : ''}`,
      fifthLord: `${c.gName(L5)} · ${c.f(bi('{h} house', '{h} भाव'), { h: c.ord(c.house(L5)) })}`,
      jupiter: place(c, 'Ju'),
      moon: place(c, 'Mo'),
      d7Lagna: children.lagna,
      verdict: promise.verdict,
      verdictName: promise.verdictName,
      type: soul.typeName,
      headline,
    },
    promise, soul, children, fertility, yogas,
    remedies: buildRemedies(c),
    adoption, timing, partner,
    homework: HOMEWORK.map(c.t),
    library: buildChildLibrary(c),
  }
}

const prune = (nodes: DashaNode[] | undefined, depth: number): DashaNode[] =>
  (nodes ?? []).map((n) => ({ ...n, children: depth > 1 ? prune(n.children, depth - 1) : [] }))

function vargaCharts(chart: ChartOutput): VargaChart[] {
  const out: VargaChart[] = []
  for (const id of ['D1', 'D9', 'D7'] as const) {
    const grahas = id === 'D1' ? chart.vargas?.D1 ?? chart.grahas : chart.vargas?.[id]
    if (!grahas?.length) continue
    out.push({ id, asc: (id === 'D1' ? chart.lagnas.ascRashi : chart.vargaLagnas?.[id] ?? chart.lagnas.ascRashi) as Rashi, grahas })
  }
  return out
}

export function childLabView(chart: ChartOutput, partner: ChartOutput | null = null, at: Date = new Date()): ChildLabView {
  return {
    charts: vargaCharts(chart),
    partnerCharts: partner ? vargaCharts(partner) : [],
    moonNak: chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0,
    vimshottari: prune(chart.dashas?.vimshottari, 3),
    grahas: chart.grahas,
    ascRashi: chart.lagnas.ascRashi,
    currentMd: (curNode(chart.dashas?.vimshottari, at)?.lord ?? null) as GrahaId | null,
  }
}

/** What /api/study/child returns. */
export type ChildLabResponse = ChildLab & { view: ChildLabView }

export type { Nine }
