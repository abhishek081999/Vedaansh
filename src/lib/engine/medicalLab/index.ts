// ─────────────────────────────────────────────────────────────
//  src/lib/engine/medicalLab/index.ts
//  Advanced Medical Astrology lab (power users + admins).
//  buildMedicalLab(chart) reads the natal chart the way the classes
//  teach: five factors (planet, nakshatra, house, sign, dasha), karma
//  nakshatras, mukha zones, 22nd drekkana, 64th navamsha, balarishta,
//  classical combinations, organ systems, and timing by dasha + transit.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import type { AyanamshaMode, NodeMode } from '@/types/astrology'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { NODE_IDS, PLANET_IDS, dateToJD, getPlanetPosition, ketuLongitude } from '@/lib/engine/ephemeris'
import type { EngineLang } from '@/lib/engine/lang'
import { houseOf, toDate, ymd } from '@/lib/engine/remedyWorkbench/util'
import {
  AYURVEDA, CANCER_NOTES, CASES, CHAKRAS, CHILD_KARMA, COUNSEL, HOUSE_BODY, LIFESTYLE, METHOD, NAK_MUKHA,
  NAK_SYSTEMS, PERSPECTIVE, PLANET_BODY, SIGN_BODY, SPECIAL_POINTS, SYSTEMS, VANASPATI, MUKHA_TEXT,
  bi, tithiLordOf, type Bi, type Mukha, type SystemId,
} from '@/lib/engine/medicalLab/knowledge'
import { DUSTHANA, KENDRA, NINE, TRIKONA, buildCtx, type MedCtx } from '@/lib/engine/medicalLab/ctx'
import { RULE_COUNT, RULE_GROUPS, runRules, type RuleGroup, type RuleHit } from '@/lib/engine/medicalLab/rules'
import {
  balarishta, criticalDegrees, gulikaReport, karmaPoints, mukhaReport, nakOf, specialPoints,
  type Balarishta, type CriticalDegree, type GulikaReport, type KarmaPoint, type MukhaReport, type SpecialPoint,
} from '@/lib/engine/medicalLab/special'
import { buildNotesLibrary, type NoteSection } from '@/lib/engine/medicalLab/notesLibrary'
import { gradeSystem, type RecoveryReport, type Severity, type SeverityReport, type VargaConfirm } from '@/lib/engine/medicalLab/grade'

export type { NoteBlock, NoteSection } from '@/lib/engine/medicalLab/notesLibrary'
export type { RecoveryReport, Severity, SeverityReport, VargaConfirm }
export type { RuleGroup, RuleHit, Balarishta, CriticalDegree, GulikaReport, KarmaPoint, MukhaReport, SpecialPoint, SystemId, Mukha }
export { RULE_GROUPS }

export type Level = 'low' | 'watch' | 'high'

// ── Response types ──

export interface PlanetHealth {
  id: GrahaId
  name: string
  sign: number
  signName: string
  house: number
  degree: number
  nakshatra: string
  nakshatraIndex: number
  pada: number
  mukha: Mukha
  mukhaName: string
  dignity: string
  dignityId: string
  retro: boolean
  combust: boolean
  gandanta: boolean
  mrityu: boolean
  affliction: number
  reasons: string[]
  relief: string[]
  strength: 'strong' | 'weak' | 'mixed'
  ratio: number | null
  rules: number[]
  roles: string[]
  karakaBody: string
  karakaLogic: string
  houseBody: string
  signBody: string
  nakSystems: SystemId[]
  vargas: { D3: string; D9: string; D27: string; D30: string; D6: string }
}

export interface SystemReport {
  id: SystemId
  name: string
  diseases: string
  logic: string
  houses: number[]
  karakas: string[]
  score: number
  level: Level
  reasons: string[]
  protection: string[]
  rules: string[]
  active: boolean
  treatment: boolean
  /** Health perspective reversal: exalted = comfort and late diagnosis, debilitated = fight, 1-5-9 = treatment. */
  perspective: string[]
  severity: SeverityReport
  vargaConfirm: VargaConfirm
  recovery: RecoveryReport
}

export interface TimelineRow {
  md: string
  ad: string
  mdId: string
  adId: string
  start: string
  end: string
  score: number
  level: Level
  current: boolean
  reasons: string[]
  systems: SystemId[]
}

export interface TransitRow {
  id: GrahaId
  name: string
  signName: string
  degree: number
  nakshatra: string
  retro: boolean
  fromLagna: number
  fromMoon: number
  notes: string[]
  tone: 'warn' | 'good' | 'info'
}

export interface PeriodRead { level: string; lord: string; lordId: string; start: string; end: string; reasons: string[]; score: number }

export interface Moment {
  date: string
  periods: PeriodRead[]
  transits: TransitRow[]
  saturn: string | null
  tithi: { number: number; name: string; sensitive: boolean; note: string }
  /** Birth tithi lord: afflicted lord + weak Moon + active dasha = the event is triggered. */
  tithiLord: { lord: string; lordId: string; afflicted: boolean; trigger: boolean; note: string } | null
  hits: string[]
  yogini: string | null
  chara: string | null
  verdict: Level
  verdictText: string
}

export interface DoshaReport {
  prakriti: { vata: number; pitta: number; kapha: number }
  imbalance: { vata: number; pitta: number; kapha: number }
  dominant: 'vata' | 'pitta' | 'kapha'
  aggravated: 'vata' | 'pitta' | 'kapha'
  text: string
}

export interface ChakraReport { id: string; name: string; place: string; planets: string[]; effect: string; score: number; state: 'open' | 'mixed' | 'blocked' }

export interface HouseHealth { house: number; signName: string; lord: string; lordHouse: number; body: string; role: string; occupants: string[]; score: number; reasons: string[]; relief: string[]; dusthanaLink: string[]; nakshatra: string }

export interface MedicalLab {
  generatedAt: string
  asOf: string
  lang: EngineLang
  overview: {
    lagna: string
    moon: string
    sixthLord: string
    eighthLord: string
    vitality: Level
    vitalityText: string
    resistance: number
    focus: { id: SystemId; name: string; level: Level }[]
    protections: string[]
    headline: string[]
  }
  karma: KarmaPoint[]
  planets: PlanetHealth[]
  houses: HouseHealth[]
  systems: SystemReport[]
  rules: RuleHit[]
  ruleTotals: { risk: number; protect: number; checked: number }
  mukha: MukhaReport
  special: SpecialPoint[]
  critical: CriticalDegree[]
  gulika: GulikaReport | null
  balarishta: Balarishta
  dosha: DoshaReport
  chakras: ChakraReport[]
  timeline: TimelineRow[]
  moment: Moment
  /** Every class teaching, in sections of tables, mind maps and lists. */
  library: NoteSection[]
  notes: { method: string[]; perspective: string[]; counsel: string[]; child: string[]; special: string[]; cancer: string[]; ayurveda: string[]; vanaspati: string[]; lifestyle: string[]; cases: { title: string; text: string }[] }
}

export interface MedicalLabView {
  charts: { id: 'D1' | 'D3' | 'D6' | 'D9' | 'D27' | 'D30'; asc: Rashi; grahas: GrahaData[] }[]
  moonNak: number
  vimshottari: DashaNode[]
}

export interface MedicalLabOptions {
  lang?: EngineLang
  now?: Date
  /** Moment to read dasha and transits for (defaults to now). */
  asOf?: Date | null
}

// ── Small tables ──

const DIGNITY: Record<string, Bi> = {
  exalted: bi('exalted', 'उच्च'), moolatrikona: bi('moolatrikona', 'मूलत्रिकोण'), own: bi('own sign', 'स्वराशि'),
  great_friend: bi('great friend', 'अधिमित्र'), friend: bi('friend', 'मित्र'), neutral: bi('neutral', 'सम'),
  enemy: bi('enemy', 'शत्रु'), great_enemy: bi('great enemy', 'अधिशत्रु'), debilitated: bi('debilitated', 'नीच'),
}

const DOSHA_OF: Record<string, 'vata' | 'pitta' | 'kapha'> = { Sa: 'vata', Me: 'vata', Ra: 'vata', Su: 'pitta', Ma: 'pitta', Ke: 'pitta', Mo: 'kapha', Ju: 'kapha', Ve: 'kapha' }
const SIGN_DOSHA: Record<number, 'vata' | 'pitta' | 'kapha'> = { 1: 'pitta', 5: 'pitta', 9: 'pitta', 3: 'vata', 7: 'vata', 11: 'vata', 4: 'kapha', 8: 'kapha', 12: 'kapha', 2: 'kapha', 6: 'vata', 10: 'vata' }
const DOSHA_NAME: Record<string, Bi> = { vata: bi('Vata', 'वात'), pitta: bi('Pitta', 'पित्त'), kapha: bi('Kapha', 'कफ') }

const TITHI_NAME: Bi[] = [
  bi('Pratipada', 'प्रतिपदा'), bi('Dwitiya', 'द्वितीया'), bi('Tritiya', 'तृतीया'), bi('Chaturthi', 'चतुर्थी'), bi('Panchami', 'पंचमी'),
  bi('Shashthi', 'षष्ठी'), bi('Saptami', 'सप्तमी'), bi('Ashtami', 'अष्टमी'), bi('Navami', 'नवमी'), bi('Dashami', 'दशमी'),
  bi('Ekadashi', 'एकादशी'), bi('Dwadashi', 'द्वादशी'), bi('Trayodashi', 'त्रयोदशी'), bi('Chaturdashi', 'चतुर्दशी'),
]

const SHORT_SIGN: Record<string, number> = { Ar: 1, Ta: 2, Ge: 3, Cn: 4, Le: 5, Vi: 6, Li: 7, Sc: 8, Sg: 9, Cp: 10, Aq: 11, Pi: 12 }
const YOGINI_HI: Record<string, string> = { Mangala: 'मंगला', Pingala: 'पिंगला', Dhanya: 'धान्या', Bhramari: 'भ्रामरी', Bhadrika: 'भद्रिका', Ulka: 'उल्का', Siddha: 'सिद्धा', Sankata: 'संकटा' }
const YOGINI_EN: Record<string, string> = { Mo: 'Mangala', Su: 'Pingala', Ju: 'Dhanya', Ma: 'Bhramari', Me: 'Bhadrika', Sa: 'Ulka', Ve: 'Siddha', Ra: 'Sankata' }

const round1 = (n: number) => Math.round(n * 10) / 10
const r2 = (n: number) => Math.round(n * 100) / 100

// ── Planet table ──

function planetRoles(c: MedCtx, id: string, special: SpecialPoint[]): string[] {
  const roles: string[] = []
  const ruled = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((h) => c.lordOf(h) === id)
  const label: Record<number, Bi> = {
    1: bi('lagna lord — the body', 'लग्नेश — शरीर'), 6: bi('6th lord — disease', '6ठे का स्वामी — रोग'),
    8: bi('8th lord — chronic / sudden', '8वें का स्वामी — पुराना / अचानक'), 12: bi('12th lord — hospital, loss', '12वें का स्वामी — अस्पताल, हानि'),
    2: bi('2nd lord — maraka', '2रे का स्वामी — मारक'), 7: bi('7th lord — maraka', '7वें का स्वामी — मारक'),
  }
  for (const h of ruled) if (label[h]) roles.push(c.t(label[h]))
  for (const p of special) if (p.primary && p.lord === id) roles.push(c.f(bi('lord of the {x}', '{x} का स्वामी'), { x: p.label }))
  return roles
}

function buildPlanets(c: MedCtx, special: SpecialPoint[]): PlanetHealth[] {
  return NINE.filter((id) => c.g(id)).map((id) => {
    const p = c.g(id)!
    const a = c.planetAffl(id)
    const h = c.house(id)
    const vs = (v: string) => { const x = c.varga(v, id); return x ? c.signName(x.rashi) : '—' }
    return {
      id, name: c.gName(id), sign: p.rashi, signName: c.signName(p.rashi), house: h, degree: r2(p.degree),
      nakshatra: c.nakName(p.nakshatraIndex), nakshatraIndex: p.nakshatraIndex, pada: p.pada,
      mukha: NAK_MUKHA[p.nakshatraIndex], mukhaName: c.t(MUKHA_TEXT[NAK_MUKHA[p.nakshatraIndex]].name),
      dignity: c.t(DIGNITY[p.dignity] ?? DIGNITY.neutral), dignityId: p.dignity,
      retro: !!p.isRetro && !['Ra', 'Ke'].includes(id), combust: !!p.isCombust && !['Su', 'Mo', 'Ra', 'Ke'].includes(id),
      gandanta: !!p.gandanta?.isGandanta, mrityu: !!p.mrityuBhaga?.isMrityuBhaga,
      affliction: a.score, reasons: a.reasons, relief: a.relief,
      strength: c.strong(id) && a.score < 2 ? 'strong' : c.weak(id) || a.score >= 3 ? 'weak' : 'mixed',
      ratio: c.ratio(id) != null ? r2(c.ratio(id)!) : null,
      rules: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => c.lordOf(x) === id),
      roles: planetRoles(c, id, special),
      karakaBody: c.t(PLANET_BODY[id].body), karakaLogic: c.t(PLANET_BODY[id].logic),
      houseBody: c.t(HOUSE_BODY[h].body), signBody: c.t(SIGN_BODY[p.rashi]),
      nakSystems: NAK_SYSTEMS[p.nakshatraIndex],
      vargas: { D3: vs('D3'), D9: vs('D9'), D27: vs('D27'), D30: vs('D30'), D6: vs('D6') },
    }
  })
}

function buildHouses(c: MedCtx): HouseHealth[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => {
    const a = c.houseAffl(h)
    const L = c.lordOf(h)
    return {
      house: h, signName: c.signName(c.signOfHouse(h)), lord: c.gName(L), lordHouse: c.house(L),
      body: c.t(HOUSE_BODY[h].body), role: c.t(HOUSE_BODY[h].role),
      occupants: c.occ(h).map(c.gName), score: a.score, reasons: a.reasons, relief: a.relief, dusthanaLink: c.dusthanaLink(h),
      nakshatra: c.nakName(nakOf(c.ascLon + (h - 1) * 30)),
    }
  })
}

// ── Organ systems ──

function buildSystems(c: MedCtx, hits: RuleHit[], karma: KarmaPoint[], activeLords: string[]): SystemReport[] {
  const dashaLords = [...activeLords].reverse()
  const out: SystemReport[] = []
  const karmaSys = new Map<SystemId, string[]>()
  for (const k of karma) if (k.id !== 'dasha') for (const s of k.systems) karmaSys.set(s, [...(karmaSys.get(s) ?? []), k.label])
  for (const s of SYSTEMS) {
    if (s.gender === 'female' && !c.female) continue
    const reasons: string[] = []
    const protection: string[] = []
    let score = 0
    let dusthana = false
    s.houses.forEach((h, i) => {
      const a = c.houseAffl(h)
      const w = i === 0 ? 1 : 0.6
      if (a.score > 0) {
        score += a.score * w
        if (a.score >= 1.5) reasons.push(c.f(bi('{h} house: {r}', '{h} भाव: {r}'), { h: c.ord(h), r: a.reasons.slice(0, 3).join(', ') }))
      }
      const dl = c.dusthanaLink(h)
      if (dl.length) { dusthana = true; score += 0.5 * w; reasons.push(c.f(bi('{h} house tied to a dusthana: {r}', '{h} भाव दुःस्थान से जुड़ा: {r}'), { h: c.ord(h), r: dl.join(', ') })) }
      if (DUSTHANA.includes(h)) dusthana = true
      if (c.jupiterOn(c.signOfHouse(h))) protection.push(c.f(bi('Jupiter protects the {h}', 'गुरु {h} भाव की रक्षा करता है'), { h: c.ord(h) }))
    })
    const kar = s.karakas.filter((k) => c.g(k))
    let kSum = 0
    for (const k of kar) {
      const a = c.planetAffl(k)
      kSum += a.score
      if (a.score >= 2) reasons.push(c.f(bi('karaka {p} afflicted: {r}', 'कारक {p} पीड़ित: {r}'), { p: c.gName(k), r: a.reasons.slice(0, 3).join(', ') }))
      if (DUSTHANA.includes(c.house(k)) && a.score >= 1) dusthana = true
      // Health perspective: a strong karaka is not counted as protection (see grade.ts perspective()).
    }
    score += kar.length ? (kSum / kar.length) * 1.2 : 0
    for (const sg of s.signs) {
      const mal = c.inSign(sg).filter((x) => ['Sa', 'Ma', 'Ra', 'Ke'].includes(x))
      if (mal.length && !c.jupiterOn(sg)) { score += 0.5 * mal.length; reasons.push(c.f(bi('{p} in {s} (the body sign of this system)', '{p} {s} में (इस तंत्र की राशि)'), { p: mal.map(c.gName).join(', '), s: c.signName(sg) })) }
    }
    const ruleNames: string[] = []
    for (const r of hits) {
      if (r.system !== s.id) continue
      ruleNames.push(r.name)
      if (r.tone === 'risk') { score += r.weight; dusthana = dusthana || r.weight >= 2 }
      else protection.push(r.name)
    }
    const ks = karmaSys.get(s.id)
    if (ks) { score += 0.4 * ks.length; reasons.push(c.f(bi('karma nakshatra points here: {r}', 'कर्म नक्षत्र यहां संकेत करते हैं: {r}'), { r: ks.join(', ') })) }
    score -= Math.min(2, protection.length * 0.5)
    score = Math.max(0, round1(score))
    const houseLords = s.houses.map((h) => c.lordOf(h))
    const active = activeLords.some((l) => s.karakas.includes(l) || (houseLords as string[]).includes(l))
    const grade = gradeSystem(c, { kb: s, score, dusthana, hits: hits.filter((r) => r.system === s.id), karma, active, dashaLords })
    score = round1(score + grade.perspective.scoreAdj)
    const sev = grade.severity.level
    let level: Level = score >= 7.5 && dusthana ? 'high' : score >= 3.5 ? 'watch' : 'low'
    if (sev === 'critical' || (sev === 'severe' && level === 'low')) level = sev === 'critical' ? 'high' : 'watch'
    const treatment = houseLords.some((l) => TRIKONA.includes(c.house(l)))
    out.push({
      id: s.id, name: c.t(s.name), diseases: c.t(s.diseases), logic: c.t(s.logic), houses: s.houses,
      karakas: s.karakas.map(c.gName), score, level, reasons, protection: [...new Set(protection)], rules: ruleNames, active, treatment,
      perspective: grade.perspective.notes, severity: grade.severity, vargaConfirm: grade.vargas, recovery: grade.recovery,
    })
  }
  return out.sort((a, b) => b.score - a.score)
}

// ── Dasha risk ──

interface LordRisk { score: number; reasons: string[] }

function lordRisk(c: MedCtx, id: string, special: SpecialPoint[]): LordRisk {
  const reasons: string[] = []
  let score = 0
  if (!c.g(id)) return { score: 0, reasons }
  const add = (n: number, x: Bi, v: Record<string, string | number> = {}) => { score += n; reasons.push(c.f(x, v)) }
  const ruled = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((h) => c.lordOf(h) === id)
  if (ruled.includes(6)) add(2, bi('rules the 6th (disease)', '6ठे (रोग) का स्वामी'))
  if (ruled.includes(8)) add(2, bi('rules the 8th (chronic, sudden)', '8वें (पुराना, अचानक) का स्वामी'))
  if (ruled.includes(12)) add(1, bi('rules the 12th (hospital)', '12वें (अस्पताल) का स्वामी'))
  if (ruled.includes(2) || ruled.includes(7)) add(0.75, bi('maraka lord', 'मारक स्वामी'))
  for (const p of special) if (p.primary && p.lord === id) add(2, bi('lord of the {x}', '{x} का स्वामी'), { x: p.label })
  for (const p of special) if (p.primary && c.rashi(id) === p.sign) add(1, bi('sits in the {x} sign', '{x} की राशि में बैठा'), { x: p.label })
  if (DUSTHANA.includes(c.house(id))) add(1, bi('placed in the {h}', '{h} भाव में स्थित'), { h: c.ord(c.house(id)) })
  const a = c.planetAffl(id)
  if (a.score >= 2) add(Math.min(2, a.score * 0.5), bi('afflicted ({r})', 'पीड़ित ({r})'), { r: a.reasons.slice(0, 3).join(', ') })
  if (c.g(id)?.mrityuBhaga?.isMrityuBhaga) add(1, bi('in mrityu bhaga', 'मृत्यु भाग में'))
  const gk = c.chart.upagrahas?.Gulika
  if (gk && (gk.rashi === c.rashi(id) || SIGN_LORD[gk.rashi as Rashi] === id)) add(0.75, bi('carries Gulika', 'गुलिक का वाहक'))
  if (c.exaltedOrOwn(id) && ruled.some((h) => DUSTHANA.includes(h))) add(0.5, bi('{d} and rules a dusthana — comfort and ignorance, the trouble is taken lightly', '{d} और दुःस्थान का स्वामी — आराम और लापरवाही, समस्या हल्के में'), { d: c.t(c.g(id)?.dignity === 'exalted' ? bi('exalted', 'उच्च') : bi('own sign', 'स्वराशि')) })
  if (c.debil(id) && ruled.some((h) => DUSTHANA.includes(h))) reasons.push(c.t(bi('debilitated — gives the will to fight the illness', 'नीच — रोग से लड़ने की शक्ति देता है')))
  if (id === c.lordOf(1) && c.strong(id)) { score -= 1; reasons.push(c.t(bi('strong lagna lord — protects', 'बलवान लग्नेश — रक्षा करता है'))) }
  if (id === 'Ju' && c.strong('Ju') && !c.afflicted('Ju')) { score -= 1; reasons.push(c.t(bi('strong Jupiter — healing', 'बलवान गुरु — उपचार'))) }
  if (ruled.some((h) => TRIKONA.includes(h)) && [...KENDRA, ...TRIKONA].includes(c.house(id)) && !ruled.some((h) => [6, 8].includes(h))) { score -= 0.5; reasons.push(c.t(bi('trikona lord well placed — treatment comes', 'त्रिकोण स्वामी सुस्थित — इलाज मिलता है'))) }
  return { score: Math.max(0, round1(score)), reasons }
}

function lordSystems(c: MedCtx, id: string): SystemId[] {
  return SYSTEMS.filter((s) => (!s.gender || c.female) && (s.karakas.includes(id) || c.lordOf(s.houses[0]) === id)).map((s) => s.id)
}

function buildTimeline(c: MedCtx, special: SpecialPoint[], now: Date): TimelineRow[] {
  const from = new Date(now.getTime() - 2 * 365.25 * 86_400_000)
  const to = new Date(now.getTime() + 12 * 365.25 * 86_400_000)
  const cache = new Map<string, LordRisk>()
  const risk = (id: string) => { if (!cache.has(id)) cache.set(id, lordRisk(c, id, special)); return cache.get(id)! }
  const rows: TimelineRow[] = []
  for (const md of c.chart.dashas?.vimshottari ?? []) {
    for (const ad of md.children ?? []) {
      const s = toDate(ad.start), e = toDate(ad.end)
      if (!s || !e || e < from || s > to) continue
      const m = risk(md.lord), a = risk(ad.lord)
      let score = m.score * 0.6 + a.score
      const reasons = [...a.reasons.map((r) => `${c.gName(ad.lord)}: ${r}`), ...m.reasons.slice(0, 3).map((r) => `${c.gName(md.lord)}: ${r}`)]
      const rel = houseOf(c.rashi(ad.lord), c.rashi(md.lord))
      if (md.lord !== ad.lord && [6, 8, 12].includes(rel)) { score += 1; reasons.push(c.f(bi('{a} sits {h} from {m} (6-8 / 2-12 relation)', '{a}, {m} से {h} स्थान पर (षडाष्टक / द्विर्द्वादश)'), { a: c.gName(ad.lord), m: c.gName(md.lord), h: c.ord(rel) })) }
      score = round1(score)
      rows.push({
        md: c.gName(md.lord), ad: c.gName(ad.lord), mdId: md.lord, adId: ad.lord, start: ymd(s), end: ymd(e),
        score, level: score >= 6 ? 'high' : score >= 3.5 ? 'watch' : 'low', current: s <= now && now < e,
        reasons, systems: [...new Set([...lordSystems(c, ad.lord), ...lordSystems(c, md.lord)])].slice(0, 6),
      })
    }
  }
  return rows
}

// ── Transits ──

function transitLon(jd: number, id: GrahaId, ayan: AyanamshaMode, nodeMode: NodeMode): { lon: number; speed: number } {
  if (id === 'Ke') { const r = getPlanetPosition(jd, NODE_IDS[nodeMode] ?? NODE_IDS.true, true, false, false, ayan); return { lon: ketuLongitude(r.longitude), speed: r.speed ?? 0 } }
  const pid = id === 'Ra' ? NODE_IDS[nodeMode] ?? NODE_IDS.true : PLANET_IDS[id as Exclude<GrahaId, 'Ke'>]
  const r = getPlanetPosition(jd, pid, true, false, false, ayan)
  return { lon: r.longitude, speed: r.speed ?? 0 }
}

function buildMoment(c: MedCtx, special: SpecialPoint[], at: Date): Moment {
  const periods: PeriodRead[] = []
  const lvlName = [bi('Mahadasha', 'महादशा'), bi('Antardasha', 'अंतर्दशा'), bi('Pratyantar', 'प्रत्यंतर')]
  let nodes = c.chart.dashas?.vimshottari
  for (let i = 0; i < 3 && nodes?.length; i++) {
    const n = nodes.find((x) => { const s = toDate(x.start), e = toDate(x.end); return s && e && s <= at && at < e })
    if (!n) break
    const r = lordRisk(c, n.lord, special)
    periods.push({ level: c.t(lvlName[i]), lord: c.gName(n.lord), lordId: n.lord, start: ymd(toDate(n.start)), end: ymd(toDate(n.end)), reasons: r.reasons, score: r.score })
    nodes = n.children
  }

  const ayan = (c.chart.meta.settings?.ayanamsha ?? 'lahiri') as AyanamshaMode
  const nodeMode = (c.chart.meta.settings?.nodeMode ?? 'true') as NodeMode
  const jd = dateToJD(at)
  const moonSign = c.rashi('Mo')
  const transits: TransitRow[] = []
  const hits: string[] = []
  const pos: Partial<Record<GrahaId, number>> = {}
  for (const id of ['Sa', 'Ju', 'Ra', 'Ke', 'Ma', 'Su', 'Mo'] as GrahaId[]) {
    let t: { lon: number; speed: number }
    try { t = transitLon(jd, id, ayan, nodeMode) } catch { continue }
    pos[id] = t.lon
    if (id === 'Su' || id === 'Mo') continue
    const sign = Math.floor(t.lon / 30) + 1
    const fl = houseOf(sign, c.asc), fm = houseOf(sign, moonSign)
    const notes: string[] = []
    let tone: TransitRow['tone'] = 'info'
    if (id !== 'Ju' && (DUSTHANA.includes(fl) || fl === 1)) { notes.push(c.f(bi('{h} from lagna', 'लग्न से {h}'), { h: c.ord(fl) })); tone = 'warn' }
    if (id !== 'Ju' && [1, 8].includes(fm)) { notes.push(c.f(bi('{h} from the Moon', 'चंद्र से {h}'), { h: c.ord(fm) })); tone = 'warn' }
    if (id === 'Ju' && ([1, 5, 9].includes(fl) || [1, 5, 9].includes(fm))) { notes.push(c.t(bi('trines the lagna or Moon — healing support', 'लग्न या चंद्र से त्रिकोण — उपचार में सहायता'))); tone = 'good' }
    for (const p of special) if (p.primary && p.sign === sign) { notes.push(c.f(bi('over the {x} sign', '{x} की राशि पर'), { x: p.label })); if (id !== 'Ju') tone = 'warn' }
    for (const n of NINE) {
      const g = c.g(n)
      if (!g) continue
      const d = Math.abs(((t.lon - g.lonSidereal + 540) % 360) - 180)
      if (d <= 1) { const s = c.f(bi('within 1° of natal {p}', 'जन्म के {p} से 1° के भीतर'), { p: c.gName(n) }); notes.push(s); hits.push(`${c.gName(id)} — ${s}`); if (id !== 'Ju') tone = 'warn' }
    }
    const dAsc = Math.abs(((t.lon - c.ascLon + 540) % 360) - 180)
    if (dAsc <= 1) { const s = c.t(bi('within 1° of the lagna degree', 'लग्न अंश से 1° के भीतर')); notes.push(s); hits.push(`${c.gName(id)} — ${s}`) }
    transits.push({ id, name: c.gName(id), signName: c.signName(sign), degree: r2(t.lon % 30), nakshatra: c.nakName(nakOf(t.lon)), retro: t.speed < 0 && !['Ra', 'Ke'].includes(id), fromLagna: fl, fromMoon: fm, notes, tone })
  }

  const satSign = pos.Sa != null ? Math.floor(pos.Sa / 30) + 1 : null
  let saturn: string | null = null
  if (satSign) {
    const fm = houseOf(satSign, moonSign)
    if ([12, 1, 2].includes(fm)) saturn = c.f(bi('Sade Sati — {p} phase (Saturn {h} from the Moon): long, slow pressure on mind and body', 'साढ़ेसाती — {p} चरण (शनि चंद्र से {h}): मन और शरीर पर लंबा, धीमा दबाव'), { p: c.t(fm === 12 ? bi('rising', 'आरंभिक') : fm === 1 ? bi('peak', 'शिखर') : bi('setting', 'अंतिम')), h: c.ord(fm) })
    else if (fm === 8) saturn = c.t(bi('Ashtama Shani — Saturn 8th from the Moon: chronic trouble surfaces', 'अष्टम शनि — शनि चंद्र से 8वां: पुराने कष्ट उभरते हैं'))
    else if (fm === 4) saturn = c.t(bi('Kantaka Shani — Saturn 4th from the Moon: peace of mind and chest to watch', 'कंटक शनि — शनि चंद्र से 4था: मन की शांति और छाती पर नज़र'))
  }

  let tithi: Moment['tithi'] = { number: 0, name: '', sensitive: false, note: '' }
  if (pos.Su != null && pos.Mo != null) {
    const n = Math.floor((((pos.Mo - pos.Su) % 360) + 360) % 360 / 12) + 1
    const inPaksha = ((n - 1) % 15) + 1
    const name = n === 30 ? c.t(bi('Amavasya', 'अमावस्या')) : n === 15 ? c.t(bi('Purnima', 'पूर्णिमा')) : `${c.t(n <= 15 ? bi('Shukla', 'शुक्ल') : bi('Krishna', 'कृष्ण'))} ${c.t(TITHI_NAME[inPaksha - 1])}`
    const rikta = [4, 9, 14].includes(inPaksha) || n === 30
    const natal = c.chart.panchang?.tithi?.number
    const ret = natal === n
    tithi = {
      number: n, name, sensitive: rikta || ret,
      note: ret ? c.t(bi('Tithi return — the birth tithi repeats; a sensitive day for the body', 'तिथि वापसी — जन्म तिथि दोहराती है; शरीर के लिए संवेदनशील दिन')) : rikta ? c.t(bi('Rikta / Amavasya tithi — energy is low; avoid starting treatment, rest more', 'रिक्ता / अमावस्या तिथि — ऊर्जा कम; इलाज शुरू करने से बचें, अधिक आराम')) : c.t(bi('Ordinary tithi for health', 'स्वास्थ्य के लिए सामान्य तिथि')),
    }
  }

  const cur = (sys: 'yogini' | 'chara') => {
    let ns = c.chart.dashas?.[sys]
    const parts: string[] = []
    for (let i = 0; i < 2 && ns?.length; i++) {
      const n = ns.find((x) => { const s = toDate(x.start), e = toDate(x.end); return s && e && s <= at && at < e })
      if (!n) break
      if (sys === 'chara') parts.push(c.signName(SHORT_SIGN[n.lord] ?? 1))
      else { const y = YOGINI_EN[n.lord] ?? n.label ?? n.lord; parts.push(c.hi ? `${YOGINI_HI[y] ?? ''} (${c.gName(n.lord)})` : `${y} (${c.gName(n.lord)})`) }
      ns = n.children
    }
    return parts.length ? parts.join(' / ') : null
  }

  let tithiLord: Moment['tithiLord'] = null
  const birthTithi = c.chart.panchang?.tithi?.number
  if (birthTithi) {
    const tl = tithiLordOf(birthTithi)
    const afflicted = c.afflicted(tl) || c.weak(tl)
    const moonWeak = c.moonWeak || c.afflicted('Mo')
    const dashaOn = periods.some((p) => p.lordId === tl) || periods.slice(1).some((p) => p.score >= 3.5)
    const trigger = afflicted && moonWeak && dashaOn
    tithiLord = {
      lord: c.gName(tl), lordId: tl, afflicted, trigger,
      note: trigger
        ? c.f(bi('Birth tithi lord {p} is afflicted, the Moon is weak and the dasha is active — the event is triggered in this period.', 'जन्म तिथि स्वामी {p} पीड़ित, चंद्र कमज़ोर और दशा सक्रिय — इस अवधि में घटना ट्रिगर होती है।'), { p: c.gName(tl) })
        : afflicted
          ? c.f(bi('Birth tithi lord {p} is afflicted; it triggers only when the Moon is weak and the dasha is active together.', 'जन्म तिथि स्वामी {p} पीड़ित; यह तभी ट्रिगर करता है जब चंद्र कमज़ोर और दशा सक्रिय साथ हों।'), { p: c.gName(tl) })
          : c.f(bi('Birth tithi lord {p} is not afflicted — no tithi trigger.', 'जन्म तिथि स्वामी {p} पीड़ित नहीं — तिथि से कोई ट्रिगर नहीं।'), { p: c.gName(tl) }),
    }
  }

  const pScore = (periods[0]?.score ?? 0) * 0.4 + (periods[1]?.score ?? 0) + (periods[2]?.score ?? 0) * 0.5
  const warn = transits.filter((t) => t.tone === 'warn').length + (saturn ? 1 : 0)
  const total = pScore + warn * 0.6 + hits.length * 0.5 + (tithiLord?.trigger ? 1 : 0)
  const verdict: Level = total >= 7 ? 'high' : total >= 4 ? 'watch' : 'low'
  const verdictText = c.t({
    high: bi('Sensitive period: dasha and transit agree on health pressure. Advise check-ups and care — never fear.', 'संवेदनशील अवधि: दशा और गोचर दोनों स्वास्थ्य दबाव पर सहमत। जांच और देखभाल की सलाह दें — डर कभी नहीं।'),
    watch: bi('Watch period: some triggers are active. Routine check-ups and discipline in food and sleep.', 'सावधानी की अवधि: कुछ ट्रिगर सक्रिय। नियमित जांच और भोजन व नींद में अनुशासन।'),
    low: bi('Calm period for health: no strong trigger from dasha and transit together.', 'स्वास्थ्य के लिए शांत अवधि: दशा और गोचर से साथ में कोई प्रबल ट्रिगर नहीं।'),
  }[verdict])

  return { date: ymd(at), periods, transits, saturn, tithi, tithiLord, hits, yogini: cur('yogini'), chara: cur('chara'), verdict, verdictText }
}

// ── Dosha and chakras ──

function buildDosha(c: MedCtx): DoshaReport {
  const pr = { vata: 0, pitta: 0, kapha: 0 }
  const im = { vata: 0, pitta: 0, kapha: 0 }
  pr[SIGN_DOSHA[c.asc]] += 3
  pr[DOSHA_OF[c.lordOf(1)]] += 2
  pr[SIGN_DOSHA[c.rashi('Mo')]] += 2
  for (const x of c.occ(1)) pr[DOSHA_OF[x]] += 1
  for (const id of NINE) {
    const a = c.planetAffl(id).score
    if (a >= 2) im[DOSHA_OF[id]] += a >= 3.5 ? 2 : 1
    if (c.house(id) === 6) im[DOSHA_OF[id]] += 1
  }
  const pct = (o: typeof pr) => {
    const t = o.vata + o.pitta + o.kapha || 1
    return { vata: Math.round((o.vata / t) * 100), pitta: Math.round((o.pitta / t) * 100), kapha: Math.round((o.kapha / t) * 100) }
  }
  const top = (o: typeof pr) => (Object.keys(o) as (keyof typeof pr)[]).sort((a, b) => o[b] - o[a])[0]
  const dominant = top(pr), aggravated = top(im)
  const advice: Record<string, Bi> = {
    vata: bi('dryness, gas, joint pain, anxiety, nerve trouble — warm, oily, regular routine', 'रूखापन, गैस, जोड़ दर्द, चिंता, नसों की परेशानी — गर्म, स्निग्ध, नियमित दिनचर्या'),
    pitta: bi('acidity, inflammation, skin heat, liver, BP — cooling food, no anger, no late nights', 'एसिडिटी, सूजन, त्वचा में गर्मी, लीवर, बीपी — ठंडा भोजन, क्रोध नहीं, देर रात नहीं'),
    kapha: bi('mucus, weight, sugar, sluggish digestion, fluid retention — light food, exercise, early rising', 'बलगम, वज़न, शुगर, सुस्त पाचन, पानी रुकना — हल्का भोजन, व्यायाम, जल्दी उठना'),
  }
  return {
    prakriti: pct(pr), imbalance: pct(im), dominant, aggravated,
    text: c.f(bi('Constitution leans {d}; the afflictions push {a} out of balance: {x}.', 'प्रकृति {d} की ओर; पीड़ाएं {a} को असंतुलित करती हैं: {x}।'), { d: c.t(DOSHA_NAME[dominant]), a: c.t(DOSHA_NAME[aggravated]), x: c.t(advice[aggravated]) }),
  }
}

function buildChakras(c: MedCtx): ChakraReport[] {
  return CHAKRAS.map((k) => {
    const ps = k.planets.filter((p) => c.g(p))
    const s = ps.length ? ps.reduce((a, p) => a + c.planetAffl(p).score - (c.strong(p) ? 0.5 : 0), 0) / ps.length : 0
    const score = Math.max(0, round1(s))
    return { id: k.id, name: c.t(k.name), place: c.t(k.place), planets: ps.map(c.gName), effect: c.t(k.effect), score, state: score >= 2.5 ? 'blocked' : score >= 1 ? 'mixed' : 'open' }
  })
}

// ── Main ──

export function buildMedicalLab(chart: ChartOutput, opts: MedicalLabOptions = {}): MedicalLab {
  const lang = opts.lang ?? 'en'
  const now = opts.now ?? new Date()
  const at = opts.asOf ?? now
  const c = buildCtx(chart, lang)

  const special = specialPoints(c)
  const curMd = (chart.dashas?.vimshottari ?? []).find((n) => { const s = toDate(n.start), e = toDate(n.end); return s && e && s <= at && at < e })
  const curAd = curMd?.children?.find((n) => { const s = toDate(n.start), e = toDate(n.end); return s && e && s <= at && at < e })
  const karma = karmaPoints(c, curAd?.lord ?? curMd?.lord ?? null)
  const rules = runRules(c)
  const planets = buildPlanets(c, special)
  const systems = buildSystems(c, rules, karma, [curMd?.lord, curAd?.lord].filter(Boolean) as string[])
  const moment = buildMoment(c, special, at)
  const bal = balarishta(c, now)

  const l1 = c.lordOf(1)
  let res = 5
  if (c.strong(l1)) res += 1.5
  if (c.weak(l1)) res -= 1.5
  res -= Math.min(2, c.planetAffl(l1).score * 0.5)
  if (c.moonWeak) res -= 1
  if (c.afflicted('Mo')) res -= 1
  if (c.strong('Su')) res += 0.5
  if (c.weak('Su')) res -= 0.5
  if (c.jupiterOn(c.asc)) res += 1.5
  res -= Math.min(2, c.houseAffl(1).score * 0.5)
  if (DUSTHANA.includes(c.house(c.lordOf(6)))) res += 0.5
  const resistance = Math.max(0, Math.min(10, round1(res)))
  const vitality: Level = resistance >= 6.5 ? 'low' : resistance >= 4 ? 'watch' : 'high'

  const protections = rules.filter((r) => r.tone === 'protect').map((r) => r.name)
  const focus = systems.filter((s) => s.level !== 'low').slice(0, 5).map((s) => ({ id: s.id, name: s.name, level: s.level }))
  const headline: string[] = []
  const mukha = mukhaReport(c)
  headline.push(mukha.sunNote)
  const lk = karma.find((k) => k.id === 'lagna')
  if (lk) headline.push(c.f(bi('Lagna in {n} ({d}): the body\'s karma points to {b}.', 'लग्न {n} ({d}) में: शरीर का कर्म {b} की ओर।'), { n: lk.nakshatra, d: lk.deity, b: lk.external.slice(0, 3).join(', ') }))
  const mk = karma.find((k) => k.id === 'moon')
  if (mk) headline.push(c.f(bi('Moon in {n}: mental karma through {b}.', 'चंद्र {n} में: मानसिक कर्म {b} के माध्यम से।'), { n: mk.nakshatra, b: mk.internal.slice(0, 3).join(', ') }))
  const grave = systems.filter((s) => s.severity.level === 'severe' || s.severity.level === 'critical')
  if (grave.length) headline.push(c.f(bi('On the severity ladder: {s}.', 'गंभीरता की सीढ़ी पर: {s}।'), { s: grave.map((s) => `${s.name} (${c.t(s.severity.level === 'critical' ? bi('life-threatening', 'प्राणघातक') : bi('severe', 'गंभीर'))})`).join(', ') }))
  if (focus.length) headline.push(c.f(bi('Systems to watch: {s}.', 'जिन तंत्रों पर नज़र रखनी है: {s}।'), { s: focus.map((f) => f.name).join(', ') }))
  const lit = rules.filter((r) => r.literal)
  if (lit.length) headline.push(c.f(bi('Literal combinations present: {s}.', 'शाब्दिक फल देने वाले योग: {s}।'), { s: lit.map((r) => r.name).join(', ') }))

  const vitalityText = c.t({
    low: bi('Good resistance: the body recovers well; illnesses tend to be short.', 'अच्छा प्रतिरोध: शरीर अच्छे से उबरता है; रोग अक्सर कम समय के।'),
    watch: bi('Average resistance: health follows lifestyle and dasha — prevention matters.', 'सामान्य प्रतिरोध: स्वास्थ्य जीवनशैली और दशा के अनुसार — बचाव ज़रूरी।'),
    high: bi('Low resistance: the body needs steady care; recovery is slower.', 'कम प्रतिरोध: शरीर को लगातार देखभाल चाहिए; रिकवरी धीमी।'),
  }[vitality])

  const T = (xs: Bi[]) => xs.map(c.t)
  return {
    generatedAt: now.toISOString(),
    asOf: ymd(at),
    lang,
    overview: {
      lagna: `${c.signName(c.asc)} · ${c.nakName(nakOf(c.ascLon))}`,
      moon: c.g('Mo') ? `${c.signName(c.rashi('Mo'))} · ${c.nakName(c.g('Mo')!.nakshatraIndex)}` : '—',
      sixthLord: `${c.gName(c.lordOf(6))} · ${c.ord(c.house(c.lordOf(6)))}`,
      eighthLord: `${c.gName(c.lordOf(8))} · ${c.ord(c.house(c.lordOf(8)))}`,
      vitality, vitalityText, resistance, focus, protections, headline,
    },
    karma,
    planets,
    houses: buildHouses(c),
    systems,
    rules,
    ruleTotals: { risk: rules.filter((r) => r.tone === 'risk').length, protect: protections.length, checked: RULE_COUNT },
    mukha,
    special,
    critical: criticalDegrees(c),
    gulika: gulikaReport(c),
    balarishta: bal,
    dosha: buildDosha(c),
    chakras: buildChakras(c),
    timeline: buildTimeline(c, special, at),
    moment,
    library: buildNotesLibrary(c),
    notes: {
      method: T(METHOD), perspective: T(PERSPECTIVE), counsel: T(COUNSEL), child: T(CHILD_KARMA), special: T(SPECIAL_POINTS),
      cancer: T(CANCER_NOTES), ayurveda: T(AYURVEDA), vanaspati: T(VANASPATI), lifestyle: T(LIFESTYLE),
      cases: CASES.map((x) => ({ title: c.t(x.title), text: c.t(x.text) })),
    },
  }
}

const prune = (nodes: DashaNode[] | undefined, depth: number): DashaNode[] =>
  (nodes ?? []).map((n) => ({ ...n, children: depth > 1 ? prune(n.children, depth - 1) : [] }))

export function medicalLabView(chart: ChartOutput): MedicalLabView {
  const ids = ['D1', 'D3', 'D6', 'D9', 'D27', 'D30'] as const
  const charts: MedicalLabView['charts'] = []
  for (const id of ids) {
    const grahas = id === 'D1' ? chart.vargas?.D1 ?? chart.grahas : chart.vargas?.[id]
    if (!grahas?.length) continue
    charts.push({ id, asc: (id === 'D1' ? chart.lagnas.ascRashi : chart.vargaLagnas?.[id] ?? chart.lagnas.ascRashi) as Rashi, grahas })
  }
  return { charts, moonNak: chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0, vimshottari: prune(chart.dashas?.vimshottari, 3) }
}


/** For tests. */
export const _internal = { tithiLordOf }

/** What /api/study/medical returns. */
export type MedicalLabResponse = MedicalLab & { view: MedicalLabView }
