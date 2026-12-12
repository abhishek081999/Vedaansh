// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/diagnose.ts
//  Remedy Workbench: walks a chart through the class method before any
//  remedy is suggested —
//    1. Promise (dharma trikona blessings)   2. Capability (5th / 9th)
//    3. Activation & timing (dasha)          4. Karma origin (natal vs prashna)
//    5. Guna fit
//  then the personal deity layers, the target planets for the focus and
//  their planet / devata / avatar level remedies.
//  Pure: no DB / React. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { NAKSHATRA_LORDS, NAKSHATRA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_DEITY_HI, NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import { NAKSHATRA_DEITY } from '@/lib/engine/nakshatraAdvanced'
import { SIGN_LORD } from '@/lib/engine/nakshatraSystem'
import { fill, type EngineLang } from '@/lib/engine/lang'
import {
  ADITYAS, ARIES_KB, BEEJ_MEANINGS, BELPATRA_RULES, DIRECTION_KB, ELEMENT_KB, GUNA_REMEDY, PLANET_KB, PRE_REMEDY_QUESTIONS,
  PRINCIPLES, REMEDY_GRAHAS, REMEDY_LEVELS, REMEDY_OBJECTIVES, SANKAT_FORMS, SIGN_ELEMENT, SOURCES, VARGA_LAYERS, VERIFY_METHOD, YUGA_TIMING,
  bi, pick, type AriesElementId, type Bi, type DirectionId, type Element, type Guna,
  type RemedyGraha, type RemedyKind,
} from '@/lib/engine/remedyWorkbench/knowledge'
import {
  DEITY_HIERARCHY, DEITY_LEVEL_KB, DEITY_PRINCIPLES, EMPTY_SIGN_NOTE, GURU_CHANNELS, GURU_TEACHINGS, KULA_RULES, LEVEL_ORDER,
  MAHAVIDYA_NOTE, MULTI_PLANET_NOTE, PANCHAYATAN, PLANET_FORM_QUALITY, REMEDY_PURPOSES, REMEDY_STEPS, SIGN_DOMAINS,
  SIGN_PLANET_FORMS, SITUATIONAL_REMEDIES, SWARUPAS, VENUS_KETU_SCORPIO, WORSHIP_GUNAS, type DeityLevelId,
} from '@/lib/engine/remedyWorkbench/deities'
import {
  CASE_REMEDIES, COUNSEL, QUICK_REMEDIES, buildMantraDesk, buildRemedyWindows, caseLessons,
  type TransitAt, type WorkbenchMantra, type WorkbenchRemedyWindows,
} from '@/lib/engine/remedyWorkbench/mantra'
import type { MantraDayLimbs } from '@/lib/engine/remedyWorkbench/mantraMuhurta'
import { buildGemDesk, type WorkbenchGems } from '@/lib/engine/remedyWorkbench/gems'
import { buildProblemDesk, type WorkbenchProblems } from '@/lib/engine/remedyWorkbench/problems'
import { buildNotes, type WorkbenchNotes } from '@/lib/engine/remedyWorkbench/notes'
import {
  BODY_MAP, CLIENT_RULES, COMING_TOPICS, FESTIVAL_REMEDIES, GANESHA_FORMS, HEALTH_CASES, HEALTH_READING, HEALTH_VARGAS,
  NADIS, REMEDY_AREAS, REMEDY_LADDER, SANKALPA_RULES, SHRAPS,
  buildUpay, type WorkbenchUpay,
} from '@/lib/engine/remedyWorkbench/upay'
import { MANTRA_TEXT_GROUPS } from '@/lib/engine/remedyWorkbench/texts'
import {
  ASPECTS, DUSTHANA, NODES, ORD, OWNISH, PLANET_NAME, currentNode, houseOf, toDate, wrap, ymd,
  type ChartCtx, type GateStatus,
} from '@/lib/engine/remedyWorkbench/util'

export type { GateStatus } from '@/lib/engine/remedyWorkbench/util'

export const REMEDY_FOCUSES = ['general', 'health', 'marriage', 'children', 'career', 'finance', 'spiritual', 'past_karma'] as const
export type RemedyFocus = (typeof REMEDY_FOCUSES)[number]

export type VerdictId = 'give' | 'balance' | 'wait' | 'endure' | 'counsel'

export interface WorkbenchGate {
  id: 'promise' | 'capability' | 'activation' | 'karma' | 'guna'
  title: string
  status: GateStatus
  summary: string
  notes: string[]
}

export interface WorkbenchRemedy { kind: RemedyKind; text: string; when?: string }

export interface WorkbenchTarget {
  id: RemedyGraha
  name: string
  roles: string[]
  house: number
  sign: string
  nakshatra: string
  nakshatraDeity: string
  dignity: string
  retro: boolean
  activated: boolean
  afflicted: boolean
  afflictions: string[]
  /** Sign dispositor (body → material problems) and nakshatra lord (soul). */
  body: string
  soul: string
  guna: Guna
  gunaLabel: string
  gunaFamily: string
  element: string
  signElement: string
  beej: string
  levels: { graha: string; devata: string; avatar: string; avatarWhy: string }
  deities: { jaimini: string; parashara: string; adhi: string; pratyadhi: string }
  practice: { direction: string; dikpala: string; time: string; japa: number; samidha: string; minDays: number }
  gem: { name: string; allowed: boolean; note: string }
  weakSigns: string
  behaviour: string
  remedies: WorkbenchRemedy[]
  avoid: string[]
}

export interface WorkbenchDeityForm { planet: string; form: string; /** True when this sign × planet pair was not taught and is derived. */ derived: boolean }

export interface WorkbenchDeityLayer {
  id: DeityLevelId
  label: string
  /** Main deity / form for this level; null when it cannot be read from the chart. */
  deity: string | null
  how: string
  basis: string | null
  /** Sign read for this level and its spiritual field. */
  sign: string | null
  domain: string | null
  forms: WorkbenchDeityForm[]
  notes: string[]
}

export interface WorkbenchGuru {
  diksha: 'supported' | 'mentor'
  summary: string
  notes: string[]
  channels: { planet: string; how: string }[]
}

export interface WorkbenchDasha {
  md: { lord: string; name: string; start: string; end: string } | null
  ad: { lord: string; name: string; start: string; end: string } | null
  pd: { lord: string; name: string; start: string; end: string } | null
  platform: boolean
  nextWindow: { lords: string; start: string; reason: string } | null
}

export interface KarmaMatch { label: string; matched: boolean }

export interface WorkbenchAriesElement {
  id: AriesElementId
  role: string
  name: string
  represents: string
  disturbed: string
  remedy: string
  focus: boolean
  focusBy: string[]
}

export interface RemedyWorkbench {
  focus: RemedyFocus
  focusLabel: string
  verdict: { id: VerdictId; title: string; summary: string }
  gates: WorkbenchGate[]
  dasha: WorkbenchDasha
  karma: { verdict: 'this_life' | 'past_life' | 'mixed'; label: string; note: string; matches: KarmaMatch[]; prashnaAt: string } | null
  deityLayers: WorkbenchDeityLayer[]
  guru: WorkbenchGuru
  devi: { paksha: 'shukla' | 'krishna'; form: string; note: string }
  targets: WorkbenchTarget[]
  elements: { counts: Record<'fire' | 'earth' | 'air' | 'water', number>; dominant: string; beej: string; note: string }
  lessons: string[]
  /** The Sun's Aditya at birth and in the current solar month (12 Adityas, one per Sankranti). */
  aditya: { natal: WorkbenchAditya; current: WorkbenchAditya | null; note: string }
  aries: WorkbenchAriesElement[] | null
  /** Mantra fitness, sadhana yogas, upasana, deity-name akshara, start days. */
  mantra: WorkbenchMantra
  /** When remedies start to work. */
  windows: WorkbenchRemedyWindows
  /** Which gems this lagna may wear, how, and which clash. */
  gems: WorkbenchGems
  /** Remedies by problem area, giving rules, doshas, addiction, minimum days per house. */
  problems: WorkbenchProblems
  /** Every remedy teaching from the classes, by topic. */
  notes: WorkbenchNotes
  /** Roots, baths and daan for the nine grahas. */
  upay: WorkbenchUpay
  /** Mantra and stotra texts from the classes; `heard` = unclear in the recording, confirm first. */
  texts: { id: string; title: string; items: { name: string; text: string; note: string | null; heard: boolean }[] }[]
  reference: {
    checklist: string[]
    levels: { label: string; works: string }[]
    objectives: string[]
    principles: string[]
    directions: { id: DirectionId; label: string; dikpala: string; use: string }[]
    beej: { beej: string; meaning: string }[]
    elementBeej: { element: string; beej: string; tools: string }[]
    yuga: { time: string; yuga: string; sign: string }[]
    vargaLayers: { range: string; label: string }[]
    gunas: { label: string; family: string; effect: string }[]
    avatars: { planet: string; avatar: string; devata: string }[]
    hierarchy: string[]
    levelOrder: string
    purposes: string[]
    steps: string[]
    deityPrinciples: string[]
    signDomains: { sign: string; domain: string; deities: string; taught: boolean }[]
    signForms: { sign: string; planet: string; form: string }[]
    panchayatan: { deity: string; element: string; form: string }[]
    kulaRules: string[]
    swarupas: { deity: string; level: string; form: string }[]
    guruChannels: { planet: string; how: string }[]
    guruTeachings: string[]
    worshipGunas: { guna: string; worship: string; use: string }[]
    situational: string[]
    mahavidya: string
    adityas: { sign: string; month: string; aditya: string }[]
    belpatra: string[]
    sources: string[]
    verify: string
    quick: string[]
    cases: { problem: string; reason: string; remedy: string }[]
    counsel: string[]
    ganesha: string[]
    festival: string[]
    areas: string[]
    clientRules: string[]
    nadis: string[]
    shraps: string[]
    ladder: string[]
    healthCases: { who: string; problem: string; planets: string; dasha: string; outlook: string }[]
    comingTopics: string[]
    sankalpa: string[]
    healthReading: string[]
    healthVargas: string[]
    bodyMap: { planet: string; body: string }[]
  }
}

export interface WorkbenchAditya { sign: string; month: string; name: string }

export interface WorkbenchOptions {
  focus: RemedyFocus
  lang: EngineLang
  now: Date
  /** Chart for the moment of the question (prashna / gochar) to compare with the birth chart. */
  prashna?: ChartOutput | null
  /** Moment the prashna was cast for (defaults to `now`). */
  prashnaAt?: Date
  /** Sidereal sign (1–12) the Sun is in at `now`, for the current month's Aditya. Falls back to the prashna chart's Sun. */
  currentSunRashi?: number | null
  /** The person has already done many random remedies or wears gems: balance first. */
  priorRemedies?: boolean
  /** Panchang limbs at sunrise for today and the coming days (route computes them), to pick a mantra start day. */
  mantraDays?: MantraDayLimbs[] | null
  /** Sidereal Jupiter / Saturn signs on a date, for the double-transit check on the 9th. */
  transitAt?: TransitAt
}

// ── Focus definitions ────────────────────────────────────────

interface FocusDef { label: Bi; houses: number[]; karakas: RemedyGraha[]; chara?: 'AK' | 'AmK' | 'DK' | 'PK'; note: Bi }

const FOCUS: Record<RemedyFocus, FocusDef> = {
  general: { label: bi('General', 'सामान्य'), houses: [1, 9], karakas: [], note: bi('Lagna, 9th (dharma / luck) and the running dasha.', 'लग्न, 9वां (धर्म / भाग्य) और चल रही दशा।') },
  health: { label: bi('Health', 'स्वास्थ्य'), houses: [6, 8, 12], karakas: ['Su', 'Mo'], note: bi('6/8/12 only activate a disease; the planet giving it may sit anywhere — follow the dasha planet, its nakshatra deity, and D3 / D30.', '6/8/12 केवल रोग को सक्रिय करते हैं; रोग देने वाला ग्रह कहीं भी हो सकता है — दशा ग्रह, उसके नक्षत्र देवता, और D3 / D30 देखें।') },
  marriage: { label: bi('Marriage', 'विवाह'), houses: [7], karakas: ['Ve'], chara: 'DK', note: bi('7th house + Darakaraka + their nakshatras → Gauri / Parvati / Lakshmi / Rati / Kamadeva / Shiva / Vishnu.', '7वां भाव + दारकारक + उनके नक्षत्र → गौरी / पार्वती / लक्ष्मी / रति / कामदेव / शिव / विष्णु।') },
  children: { label: bi('Children', 'संतान'), houses: [5], karakas: ['Ju'], chara: 'PK', note: bi('5th house, then Jupiter, then both nakshatras → Santan Gopal / Shiva / Naga / Vishnu / Bhairava.', '5वां भाव, फिर गुरु, फिर दोनों के नक्षत्र → संतान गोपाल / शिव / नाग / विष्णु / भैरव।') },
  career: { label: bi('Career', 'करियर'), houses: [10], karakas: ['Su'], chara: 'AmK', note: bi('10th house, 10th lord, Amatyakaraka, then the dasha and its devata (karma devata).', '10वां भाव, दशमेश, अमात्यकारक, फिर दशा और उसके देवता (कर्म देवता)।') },
  finance: { label: bi('Finance', 'धन'), houses: [2, 11], karakas: ['Ju', 'Me'], note: bi('2nd and 11th; finance remedies face North (Kubera).', '2रा और 11वां; धन के उपाय उत्तर मुख (कुबेर)।') },
  spiritual: { label: bi('Spiritual growth', 'आध्यात्मिक उन्नति'), houses: [9, 12], karakas: [], chara: 'AK', note: bi('Atmakaraka, Karakamsha, then Ishta devata → sadhana.', 'आत्मकारक, कारकांश, फिर इष्ट देवता → साधना।') },
  past_karma: { label: bi('Past-life karma', 'पूर्व जन्म के कर्म'), houses: [5, 9, 12], karakas: ['Su', 'Ju'], note: bi('1-5-9 show past karma and punya; confirm with prashna, D12 and D30 (D6 only with an exact birth time).', '1-5-9 पूर्व कर्म और पुण्य दिखाते हैं; प्रश्न, D12 और D30 से पुष्टि करें (D6 केवल सटीक जन्म समय पर)।') },
}

// ── Helpers ──────────────────────────────────────────────────

const isRemedyGraha = (id: string): id is RemedyGraha => (REMEDY_GRAHAS as string[]).includes(id)
const signOfHouse = (house: number, asc: number) => wrap(asc + house - 1) as Rashi

const DIGNITY: Record<string, Bi> = {
  exalted: bi('Exalted', 'उच्च'), moolatrikona: bi('Moolatrikona', 'मूलत्रिकोण'), own: bi('Own sign', 'स्वराशि'),
  great_friend: bi('Great friend', 'अधिमित्र'), friend: bi('Friend', 'मित्र'), neutral: bi('Neutral', 'सम'),
  enemy: bi('Enemy', 'शत्रु'), great_enemy: bi('Great enemy', 'अधिशत्रु'), debilitated: bi('Debilitated', 'नीच'),
}

const GUNA_LABEL: Record<Guna, Bi> = { sattva: GUNA_REMEDY.sattva.label, rajas: GUNA_REMEDY.rajas.label, tamas: GUNA_REMEDY.tamas.label }

const KARAKA_LABEL: Record<string, Bi> = {
  AK: bi('Atmakaraka', 'आत्मकारक'), AmK: bi('Amatyakaraka', 'अमात्यकारक'), DK: bi('Darakaraka', 'दारकारक'), PK: bi('Putrakaraka', 'पुत्रकारक'),
}

// ── Main ─────────────────────────────────────────────────────

export function buildRemedyWorkbench(chart: ChartOutput, opts: WorkbenchOptions): RemedyWorkbench {
  const { lang, now, focus } = opts
  const hi = lang === 'hi'
  const t = (x: Bi) => pick(lang, x)
  const def = FOCUS[focus]

  const asc = chart.lagnas.ascRashi
  const grahas = new Map<RemedyGraha, GrahaData>()
  for (const g of chart.grahas) if (isRemedyGraha(g.id)) grahas.set(g.id, g)
  const gName = (id: string) => (hi ? GRAHA_HI[id as GrahaId] ?? id : PLANET_NAME[id] ?? id)
  const signName = (r: number) => (hi ? RASHI_HI[r as Rashi] : RASHI_NAMES[r as Rashi])
  const nakName = (i: number) => (hi ? NAKSHATRA_HI[i] : NAKSHATRA_NAMES[i]) ?? ''
  const nakDeity = (i: number) => (hi ? NAKSHATRA_DEITY_HI[i] : NAKSHATRA_DEITY[i]) ?? ''
  const house = (id: RemedyGraha) => houseOf(grahas.get(id)?.rashi ?? asc, asc)
  const lordOf = (h: number) => SIGN_LORD[signOfHouse(h, asc)] as RemedyGraha

  const afflictionsOf = (id: RemedyGraha): string[] => {
    const g = grahas.get(id)
    if (!g) return []
    const out: string[] = []
    const h = house(id)
    if (DUSTHANA.has(h)) out.push(fill(t(bi('In the {h} house (dusthana)', '{h} भाव (दुःस्थान) में')), { h: ORD(h, hi) }))
    if (g.dignity === 'debilitated') out.push(t(bi('Debilitated', 'नीच का')))
    if (g.dignity === 'enemy' || g.dignity === 'great_enemy') out.push(t(bi('In an enemy sign', 'शत्रु राशि में')))
    if (g.isCombust && id !== 'Su') out.push(t(bi('Combust', 'अस्त')))
    if (!NODES.has(id)) {
      const withNode = ['Ra', 'Ke'].filter(n => grahas.get(n as RemedyGraha)?.rashi === g.rashi)
      if (withNode.length) out.push(fill(t(bi('With {n}', '{n} के साथ')), { n: withNode.map(gName).join(', ') }))
    }
    if (g.gandanta?.severity && g.gandanta.severity !== 'none') out.push(t(bi('Gandanta', 'गंडांत')))
    return out
  }
  const isAfflicted = (id: RemedyGraha) => afflictionsOf(id).length > 0

  // ── Dasha ──
  const vim = chart.dashas?.vimshottari ?? []
  const md = currentNode(vim, now)
  const ad = currentNode(md?.children, now)
  const pd = currentNode(ad?.children, now)
  const running = new Set<string>([md?.lord, ad?.lord, pd?.lord].filter(Boolean) as string[])
  const platform = Boolean(md && ad && md.lord === ad.lord)
  const node = (n: DashaNode | null) => (n ? { lord: n.lord, name: gName(n.lord), start: ymd(toDate(n.start)), end: ymd(toDate(n.end)) } : null)

  // ── Targets ──
  const roles = new Map<RemedyGraha, { score: number; roles: string[] }>()
  const add = (id: string | null | undefined, score: number, role: string) => {
    if (!id || !isRemedyGraha(id)) return
    const cur = roles.get(id) ?? { score: 0, roles: [] }
    cur.score += score
    if (!cur.roles.includes(role)) cur.roles.push(role)
    roles.set(id, cur)
  }
  if (md) add(md.lord, 3, t(bi('Mahadasha lord', 'महादशा स्वामी')))
  if (ad) add(ad.lord, 3, t(bi('Antardasha lord', 'अंतर्दशा स्वामी')))
  for (const h of def.houses) {
    add(lordOf(h), 2, fill(t(bi('Lord of {h}', '{h} भाव का स्वामी')), { h: ORD(h, hi) }))
    for (const [id] of grahas) if (house(id) === h) add(id, 1, fill(t(bi('Sits in {h}', '{h} भाव में स्थित')), { h: ORD(h, hi) }))
  }
  for (const k of def.karakas) add(k, 2, t(bi('Natural karaka', 'नैसर्गिक कारक')))
  if (def.chara) add(chart.karakas?.[def.chara] as string | undefined, 2, t(KARAKA_LABEL[def.chara]!))
  if (focus === 'general') add(lordOf(1), 2, t(bi('Lagna lord', 'लग्नेश')))
  for (const [id, r] of roles) if (isAfflicted(id)) r.score += 1

  const ranked = [...roles.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, 4)
  const targetIds = new Set(ranked.map(([id]) => id))

  const targets: WorkbenchTarget[] = ranked.map(([id, r]) => {
    const g = grahas.get(id)!
    const kb = PLANET_KB[id]
    const h = house(id)
    const afflictions = afflictionsOf(id)
    const signEl = SIGN_ELEMENT(g.rashi)
    const gemBlocked = DUSTHANA.has(h)
    const remedies: WorkbenchRemedy[] = kb.remedies.map(x => ({ kind: x.kind, text: t(x.text), when: x.when ? t(x.when) : undefined }))
    if (NODES.has(id)) {
      remedies.unshift({
        kind: 'puja',
        text: fill(t(bi('Read the remedy from {p}\'s nakshatra deity: {d} ({n})', '{p} के नक्षत्र देवता से उपाय तय करें: {d} ({n})')), { p: gName(id), d: nakDeity(g.nakshatraIndex), n: nakName(g.nakshatraIndex) }),
      })
    }
    return {
      id,
      name: gName(id),
      roles: r.roles,
      house: h,
      sign: signName(g.rashi),
      nakshatra: nakName(g.nakshatraIndex),
      nakshatraDeity: nakDeity(g.nakshatraIndex),
      dignity: t(DIGNITY[g.dignity] ?? bi(g.dignity, g.dignity)),
      retro: g.isRetro,
      activated: running.has(id),
      afflicted: afflictions.length > 0,
      afflictions,
      body: gName(SIGN_LORD[g.rashi]),
      soul: gName(NAKSHATRA_LORDS[g.nakshatraIndex] ?? id),
      guna: kb.guna,
      gunaLabel: t(GUNA_LABEL[kb.guna]),
      gunaFamily: kb.guna === 'tamas'
        ? t(bi('Behavioural / karmic correction first, then rajasic daan and seva — never tantra', 'पहले व्यवहार / कार्मिक सुधार, फिर राजसिक दान और सेवा — तंत्र कभी नहीं'))
        : t(GUNA_REMEDY[kb.guna].family),
      element: t(ELEMENT_KB[kb.element].label),
      signElement: t(ELEMENT_KB[signEl].label),
      beej: t(ELEMENT_KB[signEl].beej),
      levels: {
        graha: fill(t(bi('{p}: physical — japa, havan, daan', '{p}: शारीरिक — जप, हवन, दान')), { p: gName(id) }),
        devata: t(kb.devata),
        avatar: t(kb.avatar),
        avatarWhy: t(kb.avatarWhy),
      },
      deities: { jaimini: t(kb.jaimini), parashara: t(kb.parashara), adhi: t(kb.adhi), pratyadhi: t(kb.pratyadhi) },
      practice: {
        direction: t(DIRECTION_KB[kb.direction].label),
        dikpala: t(DIRECTION_KB[kb.direction].dikpala),
        time: t(kb.timeOfDay),
        japa: kb.japa,
        samidha: t(kb.samidha),
        minDays: 90,
      },
      gem: {
        name: t(kb.gem),
        allowed: !gemBlocked,
        note: gemBlocked
          ? fill(t(bi('No gem: {p} sits in the {h} house — a gem strengthens the disease / enemy house.', 'रत्न नहीं: {p} {h} भाव में है — रत्न रोग / शत्रु भाव को बल देगा।')), { p: gName(id), h: ORD(h, hi) })
          : t(bi('Only for health issues, and only after checking the yoga; gems filter, they do not strengthen.', 'केवल स्वास्थ्य समस्या में, योग जांचने के बाद; रत्न छानते हैं, बल नहीं देते।')),
      },
      weakSigns: t(kb.weakSigns),
      behaviour: t(kb.behaviour),
      remedies,
      avoid: kb.avoid.map(t),
    }
  })

  // ── Gate 1: promise (dharma trikona) ──
  const L1 = lordOf(1), L5 = lordOf(5), L9 = lordOf(9)
  const trikonaAfflicted = [L1, L5, L9].filter(isAfflicted)
  const ninthDisp = grahas.get(L9) ? (SIGN_LORD[grahas.get(L9)!.rashi] as RemedyGraha) : null
  const ninthDispOwn = ninthDisp ? OWNISH.has(grahas.get(ninthDisp)?.dignity ?? '') : false
  const L8 = lordOf(8)
  const eighthActive = [1, 5, 9].includes(house(L8)) || [...grahas.keys()].filter(id => house(id) === 8).length >= 2
  const uniqueTrikona = [...new Set([L1, L5, L9])]
  const allTrikonaAfflicted = uniqueTrikona.every(isAfflicted)
  const promiseStatus: GateStatus = allTrikonaAfflicted && !ninthDispOwn && !eighthActive ? 'fail' : trikonaAfflicted.length >= 2 ? 'warn' : 'pass'
  const promiseNotes: string[] = [
    fill(t(bi('Lagna lord {a} in {ha}, 5th lord {b} in {hb}, 9th lord {c} in {hc}.', 'लग्नेश {a} {ha} भाव में, पंचमेश {b} {hb} भाव में, नवमेश {c} {hc} भाव में।')), {
      a: gName(L1), ha: house(L1), b: gName(L5), hb: house(L5), c: gName(L9), hc: house(L9),
    }),
  ]
  if (ninthDisp) {
    promiseNotes.push(ninthDispOwn
      ? fill(t(bi('Small hope: the 9th lord\'s dispositor {d} is strong in its own / exalted sign — occult and spiritual help can work.', 'छोटी आशा: नवमेश के राशि स्वामी {d} अपनी / उच्च राशि में बली — ओकल्ट और आध्यात्मिक सहायता काम कर सकती है।')), { d: gName(ninthDisp) })
      : fill(t(bi('9th lord\'s dispositor {d} is not in its own sign.', 'नवमेश के राशि स्वामी {d} अपनी राशि में नहीं।')), { d: gName(ninthDisp) }))
  }
  if (eighthActive) promiseNotes.push(t(bi('8th house is active (8th lord in a trikona or a busy 8th) — spiritual remedies and alternative medicine can be taken up.', '8वां भाव सक्रिय (अष्टमेश त्रिकोण में या 8वें में कई ग्रह) — आध्यात्मिक उपाय और वैकल्पिक चिकित्सा ली जा सकती है।')))
  if (DUSTHANA.has(house(L9))) promiseNotes.push(fill(t(bi('9th lord in a dusthana: the devata of {p} ({d}) has been ignored — luck is blocked until that connection is renewed.', 'नवमेश दुःस्थान में: {p} के देवता ({d}) की उपेक्षा हुई है — वह संबंध नवीकृत होने तक भाग्य अवरुद्ध।')), { p: gName(L9), d: t(PLANET_KB[L9].devata) }))
  const gatePromise: WorkbenchGate = {
    id: 'promise',
    title: t(bi('1 · Promise — do blessings fructify?', '1 · वचन — क्या पुण्य फलित हो रहे हैं?')),
    status: promiseStatus,
    summary: promiseStatus === 'fail'
      ? t(bi('Lagna, 5th and 9th lords are all afflicted with no supporting window. Past punya is not fructifying in this life — counsel and buy time instead of prescribing.', 'लग्नेश, पंचमेश, नवमेश तीनों पीड़ित और कोई सहारा नहीं। पूर्व पुण्य इस जन्म में फलित नहीं — उपाय देने के बजाय समझाएं और समय निकालें।'))
      : promiseStatus === 'warn'
        ? t(bi('Dharma trikona is partly afflicted — remedy is possible only through the supporting window below.', 'धर्म त्रिकोण आंशिक रूप से पीड़ित — नीचे बताए सहारे से ही उपाय संभव।'))
        : t(bi('Dharma trikona supports remedies.', 'धर्म त्रिकोण उपाय का समर्थन करता है।')),
    notes: promiseNotes,
  }

  // ── Gate 2: capability (5th / 9th = mantra and puja) ──
  const capWeak = [L5, L9].filter(id => DUSTHANA.has(house(id)))
  const maleficsIn = [...grahas.keys()].filter(id => ['Sa', 'Ra', 'Ke', 'Ma'].includes(id) && [5, 9].includes(house(id)))
  const capStatus: GateStatus = capWeak.length === 2 ? 'fail' : capWeak.length || maleficsIn.length ? 'warn' : 'pass'
  const gateCapability: WorkbenchGate = {
    id: 'capability',
    title: t(bi('2 · Capability — can this person do puja?', '2 · क्षमता — क्या व्यक्ति पूजा कर पाएगा?')),
    status: capStatus,
    summary: capStatus === 'pass'
      ? t(bi('5th and 9th (mantra / puja) are free — mantra and puja can be given.', '5वां और 9वां (मंत्र / पूजा) मुक्त — मंत्र और पूजा दी जा सकती है।'))
      : t(bi('Devotion will be hard to sustain. Motivate first; start with behaviour, daan or a short practice. Never give a mantra to someone who is not capable of it.', 'भक्ति टिकाना कठिन होगा। पहले प्रेरित करें; व्यवहार, दान या छोटे अभ्यास से शुरू करें। जो सक्षम न हो उसे मंत्र कभी न दें।')),
    notes: [
      ...capWeak.map(id => fill(t(bi('{p} (lord of {h}) sits in the {x} house.', '{p} ({h} भाव के स्वामी) {x} भाव में।')), { p: gName(id), h: id === L5 && id === L9 ? '5, 9' : id === L5 ? ORD(5, hi) : ORD(9, hi), x: ORD(house(id), hi) })),
      ...maleficsIn.map(id => fill(t(bi('{p} occupies the {h} house.', '{p} {h} भाव में स्थित।')), { p: gName(id), h: ORD(house(id), hi) })),
    ],
  }

  // ── Gate 3: activation & timing ──
  const activeTargets = targets.filter(x => x.activated)
  let nextWindow: WorkbenchDasha['nextWindow'] = null
  if (platform && md && ad) {
    const after = (md.children ?? []).find(c => (toDate(c.start)?.getTime() ?? 0) >= (toDate(ad.end)?.getTime() ?? Infinity))
    nextWindow = {
      lords: `${gName(md.lord)} – ${gName(after?.lord ?? md.lord)}`,
      start: ymd(toDate(ad.end)),
      reason: t(bi('Same-planet antardasha builds the platform; results start after it ends.', 'उसी ग्रह की अंतर्दशा मंच बनाती है; परिणाम उसके समाप्त होने के बाद।')),
    }
  } else if (!activeTargets.length) {
    outer: for (const m of vim) {
      if ((toDate(m.end)?.getTime() ?? 0) <= now.getTime()) continue
      for (const a of m.children ?? []) {
        const s = toDate(a.start)
        if (!s || s.getTime() <= now.getTime()) continue
        if (targetIds.has(a.lord as RemedyGraha) || targetIds.has(m.lord as RemedyGraha)) {
          nextWindow = { lords: `${gName(m.lord)} – ${gName(a.lord)}`, start: ymd(s), reason: t(bi('First period that activates a target planet.', 'पहली अवधि जो लक्षित ग्रह को सक्रिय करती है।')) }
          break outer
        }
      }
    }
  }
  const actStatus: GateStatus = platform ? 'warn' : activeTargets.length ? 'pass' : 'fail'
  const gateActivation: WorkbenchGate = {
    id: 'activation',
    title: t(bi('3 · Activation — is the time right?', '3 · सक्रियता — क्या समय सही है?')),
    status: actStatus,
    summary: platform
      ? t(bi('Same planet runs mahadasha and antardasha — the hardest stretch. This usually has to be endured; remedy from the next window.', 'महादशा और अंतर्दशा एक ही ग्रह की — सबसे कठिन दौर। प्रायः इसे भोगना पड़ता है; अगली खिड़की से उपाय।'))
      : activeTargets.length
        ? fill(t(bi('Activated through the dasha: {p}. A remedy can take hold now.', 'दशा से सक्रिय: {p}। अभी उपाय असर कर सकता है।')), { p: activeTargets.map(x => x.name).join(', ') })
        : t(bi('No target planet is running — a remedy now would be zero. Wait for the window.', 'कोई लक्षित ग्रह नहीं चल रहा — अभी उपाय शून्य होगा। खिड़की की प्रतीक्षा करें।')),
    notes: [
      md ? fill(t(bi('Running: {a}{b}{c}.', 'चल रही दशा: {a}{b}{c}।')), { a: gName(md.lord), b: ad ? ` – ${gName(ad.lord)}` : '', c: pd ? ` – ${gName(pd.lord)}` : '' }) : t(bi('Dasha unavailable.', 'दशा उपलब्ध नहीं।')),
      ...(nextWindow ? [fill(t(bi('Next window: {l} from {d}.', 'अगली खिड़की: {l}, {d} से।')), { l: nextWindow.lords, d: nextWindow.start })] : []),
      t(bi('People usually come near the peak of a long dasha, when it is about to turn — then time, not the remedy, does the work. Say so honestly.', 'लोग प्रायः लंबी दशा के शिखर पर आते हैं, जब वह मुड़ने वाली हो — तब उपाय नहीं, समय काम करता है। ईमानदारी से बताएं।')),
    ],
  }

  // ── Gate 4: karma origin (natal vs prashna) ──
  let karma: RemedyWorkbench['karma'] = null
  let gateKarma: WorkbenchGate
  const P = opts.prashna
  if (P) {
    const pAsc = P.lagnas.ascRashi
    const pG = new Map<string, GrahaData>()
    for (const g of P.grahas) pG.set(g.id, g)
    const natalKeySigns = new Set<number>([asc, grahas.get('Mo')?.rashi ?? 0, md ? grahas.get(md.lord as RemedyGraha)?.rashi ?? 0 : 0, ad ? grahas.get(ad.lord as RemedyGraha)?.rashi ?? 0 : 0])
    const matches: KarmaMatch[] = []
    matches.push({ label: fill(t(bi('Prashna lagna ({s}) falls on a key natal sign (lagna, Moon or dasha lords)', 'प्रश्न लग्न ({s}) जन्म कुंडली की मुख्य राशि (लग्न, चंद्र या दशा स्वामी) पर')), { s: signName(pAsc) }), matched: natalKeySigns.has(pAsc) })
    for (const slow of ['Sa', 'Ra', 'Ke', 'Ju'] as const) {
      const r = pG.get(slow)?.rashi
      matches.push({ label: fill(t(bi('Transit {p} in {s} sits on a key natal sign', 'गोचर {p} {s} में, जन्म की मुख्य राशि पर')), { p: gName(slow), s: r ? signName(r) : '—' }), matched: Boolean(r && natalKeySigns.has(r)) })
    }
    const nMoon = grahas.get('Mo'), pMoon = pG.get('Mo')
    matches.push({ label: t(bi('Moon weak (debilitated / enemy / dusthana) in both charts', 'दोनों कुंडलियों में चंद्र कमजोर (नीच / शत्रु / दुःस्थान)')), matched: Boolean(nMoon && pMoon && weakMoon(nMoon, asc) && weakMoon(pMoon, pAsc)) })
    const malIn = (gs: Iterable<GrahaData>, a: number, h: number) => [...gs].some(g => ['Sa', 'Ma', 'Ra', 'Ke'].includes(g.id) && houseOf(g.rashi, a) === h)
    const compareHouses = [...new Set([...def.houses.filter(x => x !== 1), 6, 8])].slice(0, 3)
    for (const h of compareHouses) {
      matches.push({ label: fill(t(bi('The {h} house is under malefics in both charts', 'दोनों कुंडलियों में {h} भाव पाप ग्रहों के प्रभाव में')), { h: ORD(h, hi) }), matched: malIn(grahas.values(), asc, h) && malIn(pG.values(), pAsc, h) })
    }
    const bothWeak = REMEDY_GRAHAS.filter(id => {
      const a = grahas.get(id)?.dignity, b = pG.get(id)?.dignity
      const weak = (d?: string) => d === 'debilitated' || d === 'enemy' || d === 'great_enemy'
      return weak(a) && weak(b)
    })
    matches.push({ label: bothWeak.length ? fill(t(bi('Same planet weak in both: {p}', 'दोनों में एक ही ग्रह कमजोर: {p}')), { p: bothWeak.map(gName).join(', ') }) : t(bi('Same planet weak in both charts', 'दोनों कुंडलियों में एक ही ग्रह कमजोर')), matched: bothWeak.length > 0 })

    const score = matches.filter(m => m.matched).length
    const verdict = score >= 4 ? 'this_life' : score <= 1 ? 'past_life' : 'mixed'
    const at = opts.prashnaAt ?? now
    karma = {
      verdict,
      label: t(verdict === 'this_life' ? bi('This life\'s karma', 'इस जन्म के कर्म') : verdict === 'past_life' ? bi('Past-life karma', 'पूर्व जन्म के कर्म') : bi('Mixed — read case by case', 'मिश्रित — केस अनुसार पढ़ें')),
      note: t(verdict === 'this_life'
        ? bi('Birth chart and prashna show the same problem: it must be experienced. A remedy cannot cut it; delayed, it returns doubled. Counsel and time the relief.', 'जन्म कुंडली और प्रश्न एक ही समस्या दिखाते हैं: इसे भोगना होगा। उपाय इसे काट नहीं सकता; टालने पर दुगना लौटता है। समझाएं और राहत का समय बताएं।')
        : verdict === 'past_life'
          ? bi('The charts disagree: the root is past karma. Some reduction is possible with the right remedy at the right time.', 'कुंडलियां मेल नहीं खातीं: मूल पूर्व कर्म है। सही समय पर सही उपाय से कुछ कमी संभव।')
          : bi('Partial match. Read both charts by hand before deciding.', 'आंशिक मेल। निर्णय से पहले दोनों कुंडलियां स्वयं पढ़ें।')),
      matches,
      prashnaAt: at.toISOString(),
    }
    gateKarma = {
      id: 'karma',
      title: t(bi('4 · Karma origin — this life or past life?', '4 · कर्म का स्रोत — इस जन्म का या पिछले जन्म का?')),
      status: verdict === 'this_life' ? 'warn' : verdict === 'past_life' ? 'pass' : 'info',
      summary: `${karma.label}: ${score}/${matches.length}`,
      notes: [karma.note],
    }
  } else {
    gateKarma = {
      id: 'karma',
      title: t(bi('4 · Karma origin — this life or past life?', '4 · कर्म का स्रोत — इस जन्म का या पिछले जन्म का?')),
      status: 'info',
      summary: t(bi('Cast a prashna (the moment of the question) to compare with the birth chart.', 'जन्म कुंडली से तुलना के लिए प्रश्न कुंडली (प्रश्न का क्षण) बनाएं।')),
      notes: [],
    }
  }

  // ── Gate 5: guna fit ──
  const top = targets[0]
  const gateGuna: WorkbenchGate = {
    id: 'guna',
    title: t(bi('5 · Guna — which family of remedy fits?', '5 · गुण — कौन सा उपाय-परिवार उपयुक्त?')),
    status: 'info',
    summary: top ? fill(t(bi('{p} is {g}: {f}.', '{p} {g} है: {f}।')), { p: top.name, g: top.gunaLabel, f: top.gunaFamily }) : '—',
    notes: [
      t(bi('Sattva → mantra and puja (permanent). Rajas → daan and karma (temporary). Tamas → tantra (adds to bad karma) — avoid.', 'सत्व → मंत्र और पूजा (स्थायी)। रजस → दान और कर्म (अस्थायी)। तमस → तंत्र (पाप बढ़ाता है) — बचें।')),
      t(bi('A sattvic remedy for a tamasic planet like Saturn increases the delay.', 'शनि जैसे तामसिक ग्रह के लिए सात्विक उपाय विलंब बढ़ाता है।')),
    ],
  }

  // ── Verdict ──
  let verdict: RemedyWorkbench['verdict']
  if (promiseStatus === 'fail') {
    verdict = { id: 'counsel', title: t(bi('Counsel — do not prescribe', 'परामर्श — उपाय न दें')), summary: t(bi('Blessings are not fructifying. Like a lawyer buying time, guide them through the small good windows instead of giving a remedy.', 'पुण्य फलित नहीं हो रहे। वकील की तरह समय लेकर, उपाय देने के बजाय छोटी अच्छी खिड़कियों से मार्गदर्शन करें।')) }
  } else if (platform || karma?.verdict === 'this_life') {
    verdict = { id: 'endure', title: t(bi('Endure now, remedy later', 'अभी भोगें, उपाय बाद में')), summary: nextWindow ? fill(t(bi('This has to be lived through. Start the remedy from {d} ({l}).', 'इसे भोगना होगा। उपाय {d} ({l}) से शुरू करें।')), { d: nextWindow.start, l: nextWindow.lords }) : t(bi('This has to be lived through; time the remedy for the next favourable sub-period.', 'इसे भोगना होगा; उपाय अगली अनुकूल अवधि में दें।')) }
  } else if (!activeTargets.length) {
    verdict = { id: 'wait', title: t(bi('Wait for activation', 'सक्रियता की प्रतीक्षा')), summary: nextWindow ? fill(t(bi('Nothing is activated yet. Window: {l} from {d}.', 'अभी कुछ सक्रिय नहीं। खिड़की: {l}, {d} से।')), { l: nextWindow.lords, d: nextWindow.start }) : t(bi('Nothing is activated yet.', 'अभी कुछ सक्रिय नहीं।')) }
  } else {
    verdict = { id: 'give', title: t(bi('Remedy can be given', 'उपाय दिया जा सकता है')), summary: fill(t(bi('Targeted remedy for {p}, through its devata, at the right direction and time, for at least 90 days.', '{p} के लिए लक्षित उपाय, उसके देवता द्वारा, सही दिशा और समय में, कम से कम 90 दिन।')), { p: activeTargets.map(x => x.name).join(', ') }) }
  }

  // ── Balance first (past random remedies / gems) ──
  if (opts.priorRemedies && verdict.id === 'give') {
    verdict = {
      id: 'balance',
      title: t(bi('Balance first, then the targeted remedy', 'पहले संतुलन, फिर लक्षित उपाय')),
      summary: fill(t(bi('Past random remedies or gems have disturbed the energy. Remove stones not tied to the running dasha lord, give a balancing practice first, and only when calm returns start the remedy for {p}.', 'पहले के अंधाधुंध उपायों या रत्नों ने ऊर्जा बिगाड़ी है। चल रही दशा के स्वामी से न जुड़े रत्न उतरवाएं, पहले संतुलन की साधना दें, और शांति लौटने पर ही {p} का उपाय शुरू करें।')), { p: activeTargets.map(x => x.name).join(', ') }),
    }
  }

  // ── Deity levels: the sign gives the field, the planet the form ──
  const moon = grahas.get('Mo')
  const ak = chart.karakas?.AK as RemedyGraha | undefined
  const d9 = (chart.vargas?.D9 ?? chart.vargas?.d9 ?? []) as GrahaData[]
  const d1 = chart.grahas
  const akD9 = ak ? d9.find(g => g.id === ak)?.rashi : undefined
  const akD1 = ak ? grahas.get(ak)?.rashi : undefined
  const ratio = (id: RemedyGraha) => chart.shadbala?.planets?.[id]?.ratio
  const DIGNITY_SCORE: Record<string, number> = { exalted: 3, moolatrikona: 2.5, own: 2, great_friend: 1.5, friend: 1, neutral: 0, enemy: -1, great_enemy: -1.5, debilitated: -2 }
  const strongest = (ids: RemedyGraha[]) => [...ids].sort((a, b) => {
    const ra = ratio(a), rb = ratio(b)
    if (ra != null && rb != null && ra !== rb) return rb - ra
    return (DIGNITY_SCORE[grahas.get(b)?.dignity ?? 'neutral'] ?? 0) - (DIGNITY_SCORE[grahas.get(a)?.dignity ?? 'neutral'] ?? 0)
  })[0]
  const occupantsOf = (list: GrahaData[], sign: number) =>
    list.filter(g => isRemedyGraha(g.id) && g.rashi === sign).map(g => g.id as RemedyGraha)
  const aspectersOf = (list: GrahaData[], sign: number) =>
    list.filter(g => isRemedyGraha(g.id) && g.rashi !== sign && (ASPECTS[g.id] ?? [7]).includes(wrap(sign - g.rashi + 1))).map(g => g.id as RemedyGraha)

  type SignRead = { sign: string; domain: string; deity: string; forms: WorkbenchDeityForm[]; notes: string[] }
  const readSign = (sign: number, list: GrahaData[], only?: RemedyGraha[]): SignRead => {
    const dom = SIGN_DOMAINS[sign - 1]!
    const occ = only ?? occupantsOf(list, sign)
    const forms: WorkbenchDeityForm[] = occ.map(p => {
      const taught = SIGN_PLANET_FORMS[sign]?.[p]
      return {
        planet: gName(p),
        form: taught ? t(taught) : fill(t(bi('{d} — in the {q}', '{d} — {q} में')), { d: t(dom.deities), q: t(PLANET_FORM_QUALITY[p]) }),
        derived: !taught,
      }
    })
    const notes: string[] = []
    if (!dom.taught) notes.push(t(bi('This sign was only summarised in class — confirm the form at the nakshatra level.', 'यह राशि कक्षा में केवल संक्षेप में आई — रूप की पुष्टि नक्षत्र स्तर पर करें।')))
    let deity = t(dom.deities)
    if (!occ.length) {
      notes.push(t(EMPTY_SIGN_NOTE))
      const asp = aspectersOf(list, sign)
      const lord = SIGN_LORD[sign as Rashi] as RemedyGraha
      const lordPos = list.find(g => g.id === lord)?.rashi
      const lordNak = grahas.get(lord)?.nakshatraIndex
      notes.push(fill(t(bi('Aspects: {a}. Lord {l} in {s}{n}.', 'दृष्टि: {a}। स्वामी {l} {s} में{n}।')), {
        a: asp.length ? asp.map(gName).join(', ') : '—',
        l: gName(lord),
        s: lordPos ? signName(lordPos) : '—',
        n: lordNak != null ? fill(t(bi(', nakshatra {k} ({d})', ', नक्षत्र {k} ({d})')), { k: nakName(lordNak), d: nakDeity(lordNak) }) : '',
      }))
    } else {
      const top = occ.length > 1 ? strongest(occ) : occ[0]!
      deity = forms[occ.indexOf(top)]!.form
      if (occ.length > 1) {
        notes.push(t(MULTI_PLANET_NOTE))
        notes.push(fill(t(bi('Strongest here: {p}.', 'यहां सबसे बलवान: {p}।')), { p: gName(top) }))
      }
    }
    if (sign === 8 && occ.includes('Ve') && occ.includes('Ke')) notes.push(t(VENUS_KETU_SCORPIO))
    return { sign: signName(sign), domain: t(dom.domain), deity, forms, notes }
  }
  const level = (id: DeityLevelId, read: SignRead | null, basis: string | null, extra: string[] = [], deityOverride?: string | null): WorkbenchDeityLayer => ({
    id,
    label: t(DEITY_LEVEL_KB[id].label),
    how: t(DEITY_LEVEL_KB[id].how),
    deity: deityOverride !== undefined ? deityOverride : read?.deity ?? null,
    basis,
    sign: read?.sign ?? null,
    domain: read?.domain ?? null,
    forms: read?.forms ?? [],
    notes: [...(read?.notes ?? []), ...extra],
  })

  const ishtaSign = akD9 ? wrap(akD9 + 11) : null
  const dharmaSign = akD9 ? wrap(akD9 + 8) : null
  const atmaSign = akD1 ? wrap(akD1 + 11) : null
  const kkBasis = (target: number, nth: string) => fill(t(bi('Karakamsha {k} ({a} in D9) → {n} is {s}', 'कारकांश {k} (नवांश में {a}) → {n} {s}')), { k: signName(akD9!), a: gName(ak!), n: nth, s: signName(target) })

  const L10 = lordOf(10)
  const amk = chart.karakas?.AmK as string | undefined
  const ninthSign = signOfHouse(9, asc)
  const guruPlanets = (['Ju', 'Ke', 'Sa', 'Ra'] as RemedyGraha[]).filter(p => {
    const g = grahas.get(p)
    return g && (g.rashi === ninthSign || (ASPECTS[p] ?? [7]).includes(wrap(ninthSign - g.rashi + 1)) || p === L9)
  })
  const guruChannels = guruPlanets.map(p => ({ planet: gName(p), how: t(GURU_CHANNELS[p]!) }))

  // Diksha yoga vs jnana yoga
  const sameOrAspect = (a: RemedyGraha, b: RemedyGraha) => {
    if (a === b) return true
    const ga = grahas.get(a), gb = grahas.get(b)
    if (!ga || !gb) return false
    if (ga.rashi === gb.rashi) return true
    const aspects = (x: GrahaData, y: GrahaData) => (ASPECTS[x.id] ?? [7]).includes(wrap(y.rashi - x.rashi + 1))
    return aspects(ga, gb) || aspects(gb, ga)
  }
  const fifthSign = signOfHouse(5, asc)
  const jup = grahas.get('Ju')
  const ninthToJupiter = sameOrAspect(L9, 'Ju')
  const fifthLink = sameOrAspect(L5, L9) || sameOrAspect(L5, 'Ju') || house(L9) === 5 || house('Ju') === 5
    || Boolean(jup && (ASPECTS.Ju ?? [7]).includes(wrap(fifthSign - jup.rashi + 1)))
  const dikshaNotes: string[] = []
  dikshaNotes.push(fill(t(bi('9th lord {l} {c} Jupiter; 5th (mantra, bhakti) {f} to that chain.', 'नवमेश {l} गुरु से {c}; 5वां (मंत्र, भक्ति) इस कड़ी से {f}।')), {
    l: gName(L9),
    c: ninthToJupiter ? t(bi('is connected to', 'जुड़ा है')) : t(bi('is not connected to', 'नहीं जुड़ा')),
    f: fifthLink ? t(bi('is linked', 'जुड़ा है')) : t(bi('is not linked', 'नहीं जुड़ा')),
  }))
  if (house('Su') === 9) dikshaNotes.push(t(bi('Sun in the 9th: the purpose is raj dharma — leadership and truth — not renunciation.', 'सूर्य 9वें में: उद्देश्य राज धर्म — नेतृत्व और सत्य — त्याग नहीं।')))
  if (L9 === 'Me') dikshaNotes.push(t(bi('9th lord Mercury: knowledge is transmitted, not initiation.', 'नवमेश बुध: ज्ञान मिलता है, दीक्षा नहीं।')))
  if (grahas.get(L5)?.isCombust && L5 !== 'Su') dikshaNotes.push(fill(t(bi('5th lord {p} is combust: mantra, siddhi and bhakti lose direction.', 'पंचमेश {p} अस्त: मंत्र, सिद्धि और भक्ति की दिशा कमजोर।')), { p: gName(L5) }))
  if (jup?.isRetro) dikshaNotes.push(t(bi('Jupiter retrograde: guidance comes after much wandering, through many teachers.', 'गुरु वक्री: मार्गदर्शन बहुत भटकने के बाद, कई शिक्षकों से।')))
  const dikshaOk = ninthToJupiter && fifthLink
  const guru: WorkbenchGuru = {
    diksha: dikshaOk ? 'supported' : 'mentor',
    summary: dikshaOk
      ? t(bi('Diksha yoga: a formal guru and initiation are supported (9th lord → Jupiter → 5th).', 'दीक्षा योग: औपचारिक गुरु और दीक्षा संभव (नवमेश → गुरु → पंचम)।'))
      : t(bi('Jnana yoga, not diksha: a mentor-like figure and knowledge will come; formal initiation is not shown.', 'ज्ञान योग, दीक्षा नहीं: मार्गदर्शक जैसा व्यक्ति और ज्ञान मिलेगा; औपचारिक दीक्षा नहीं दिखती।')),
    notes: dikshaNotes,
    channels: guruChannels,
  }

  const afflictingRunning = [ad?.lord, md?.lord].find(l => l && isRemedyGraha(l) && (isAfflicted(l) || ['Sa', 'Ra', 'Ke', 'Ma'].includes(l))) as RemedyGraha | undefined
  const sankatFrom = afflictingRunning ?? targets[0]?.id
  const mdLord = md && isRemedyGraha(md.lord) ? md.lord : null
  const mdG = mdLord ? grahas.get(mdLord) : undefined
  const raksha6 = readSign(signOfHouse(6, asc), d1)
  const raksha8 = readSign(signOfHouse(8, asc), d1)
  const rakshaRead: SignRead = {
    sign: `${raksha6.sign} · ${raksha8.sign}`,
    domain: `${raksha6.domain} · ${raksha8.domain}`,
    deity: `${raksha6.deity} · ${raksha8.deity}`,
    forms: [...raksha6.forms, ...raksha8.forms],
    notes: [...raksha6.notes, ...raksha8.notes].filter((v, i, a) => a.indexOf(v) === i),
  }
  const houseBasis = (h: number, lord: RemedyGraha) => fill(t(bi('{h} house {s}; lord {l} in the {lh}', '{h} भाव {s}; स्वामी {l} {lh} भाव में')), { h: ORD(h, hi), s: signName(signOfHouse(h, asc)), l: gName(lord), lh: ORD(house(lord), hi) })

  const deityLayers: WorkbenchDeityLayer[] = [
    level('ishta', ishtaSign ? readSign(ishtaSign, d9) : null, ishtaSign ? kkBasis(ishtaSign, t(bi('12th', '12वां'))) : null),
    level('atma', atmaSign ? readSign(atmaSign, d1) : null, atmaSign ? fill(t(bi('Atmakaraka {a} in {k} (D1) → 12th is {s}', 'आत्मकारक {a} {k} में (D1) → 12वां {s}')), { a: gName(ak!), k: signName(akD1!), s: signName(atmaSign) }) : null),
    level('dharma', dharmaSign ? readSign(dharmaSign, d9) : null, dharmaSign ? kkBasis(dharmaSign, t(bi('9th', '9वां'))) : null),
    level('guru', readSign(ninthSign, d1), houseBasis(9, L9), [guru.summary]),
    level('palan', readSign(signOfHouse(10, asc), d1), `${houseBasis(10, L10)}${amk ? fill(t(bi('; Amatyakaraka {a}', '; अमात्यकारक {a}')), { a: gName(amk) }) : ''}`),
    level('kula', null, null, [t(KULA_RULES[0]!), t(KULA_RULES[5]!)]),
    level('gram', null, null),
    level('sthan', null, null),
    level('upasya', readSign(fifthSign, d1), houseBasis(5, L5)),
    level('raksha', rakshaRead, fill(t(bi('6th {a} and 8th {b}', '6ठा {a} और 8वां {b}')), { a: raksha6.sign, b: raksha8.sign })),
    level('dasha', mdG ? readSign(mdG.rashi, d1, [mdLord!]) : null, mdG ? fill(t(bi('Mahadasha lord {p} in {s}, nakshatra {n} ({d})', 'महादशा स्वामी {p} {s} में, नक्षत्र {n} ({d})')), { p: gName(mdLord!), s: signName(mdG.rashi), n: nakName(mdG.nakshatraIndex), d: nakDeity(mdG.nakshatraIndex) }) : null),
    level('sankat', null, sankatFrom ? fill(t(bi('From {p}', '{p} से')), { p: gName(sankatFrom) }) : null, [], sankatFrom ? t(SANKAT_FORMS[sankatFrom]) : null),
    level('janma', null, moon ? fill(t(bi('Moon in {n}', 'चंद्र {n} में')), { n: nakName(moon.nakshatraIndex) }) : null, [], moon ? nakDeity(moon.nakshatraIndex) : null),
  ]

  const paksha: 'shukla' | 'krishna' = chart.panchang?.tithi?.paksha ?? (moon?.isWaxingMoon === false ? 'krishna' : 'shukla')
  const devi = {
    paksha,
    form: t(paksha === 'shukla' ? bi('Nurturing Devi — Durga / Gauri', 'पोषक देवी — दुर्गा / गौरी') : bi('Fierce Devi — Kali', 'उग्र देवी — काली')),
    note: t(paksha === 'shukla'
      ? bi('Shukla paksha Moon: a fierce (Krishna-paksha) Devi remedy would be more than this person can bear.', 'शुक्ल पक्ष का चंद्र: उग्र (कृष्ण पक्ष) देवी का उपाय यह व्यक्ति सह नहीं पाएगा।')
      : bi('Krishna paksha Moon: the Devi remedy takes the fierce form.', 'कृष्ण पक्ष का चंद्र: देवी उपाय उग्र रूप में।')),
  }

  // ── Elements ──
  const counts = { fire: 0, earth: 0, air: 0, water: 0 }
  for (const g of grahas.values()) counts[SIGN_ELEMENT(g.rashi)]++
  counts[SIGN_ELEMENT(asc)]++
  const dominant = (Object.entries(counts) as [Exclude<Element, 'ether'>, number][]).sort((a, b) => b[1] - a[1])[0]![0]
  const elements = {
    counts,
    dominant: t(ELEMENT_KB[dominant].label),
    beej: t(ELEMENT_KB[dominant].beej),
    note: t(bi('Match the beej to the element of the problem: a water problem given a fire beej grows. When sign, dasha and transit share one sign, work from that sign\'s element; otherwise from the planet\'s nakshatra deity.', 'बीज को समस्या के तत्व से मिलाएं: जल की समस्या में अग्नि बीज देने से समस्या बढ़ती है। जब राशि, दशा और गोचर एक ही राशि पर हों तो उसी राशि के तत्व से; अन्यथा ग्रह के नक्षत्र देवता से।')),
  }

  // ── Shared reading context for the mantra / timing modules ──
  const ctx: ChartCtx = {
    chart, lang, hi, now, t, asc, grahas, gName, signName, nakName, house, lordOf,
    signOfHouse: (h: number) => signOfHouse(h, asc),
    occupants: (h: number) => [...grahas.keys()].filter(id => house(id) === h),
    ratio, md, ad, vim,
  }
  const mantra = buildMantraDesk(ctx, opts.mantraDays)
  const windows = buildRemedyWindows(ctx, opts.transitAt)
  const gems = buildGemDesk(ctx)
  const problems = buildProblemDesk(ctx)
  const notes = buildNotes(ctx)
  // The target card follows the gem desk: lordship first, then placement (3/6/8/12, 8th from its own house).
  for (const tg of targets) {
    const row = gems.rows.find(r => r.id === tg.id)
    if (!row) continue
    tg.gem.allowed = row.status === 'wear' || (row.status === 'dasha' && row.dashaNow)
    tg.gem.note = row.why.join(' ')
  }

  // ── Lessons (chart-specific rules from class) ──
  const lessons: string[] = [t(def.note)]
  if (moon && [6, 8].includes(house('Mo'))) lessons.push(fill(t(bi('Moon in the {h}: give the Devi by paksha — {f} — not a plain Shiva abhishek.', 'चंद्र {h} भाव में: पक्ष अनुसार देवी दें — {f} — केवल शिव अभिषेक नहीं।')), { h: ORD(house('Mo'), hi), f: devi.form }))
  const sun = grahas.get('Su')
  if (sun?.rashi === 1) lessons.push(t(bi('Sun in Aries: if ego and anger show, Aryaman is disturbed — do not give Surya arghya; awaken Aryaman (father, promises, hospitality).', 'मेष का सूर्य: अहंकार और क्रोध दिखे तो अर्यमा विचलित — सूर्य अर्घ्य न दें; अर्यमा जगाएं (पिता, वचन, अतिथि सत्कार)।')))
  for (const tg of targets) {
    const g = grahas.get(tg.id)!
    if (g.dignity === 'exalted' && (DUSTHANA.has(tg.house) || [lordOf(6), lordOf(8)].includes(tg.id))) {
      lessons.push(fill(t(bi('{p} is exalted but tied to 6/8/12 — an exalted planet can be the one giving the disease.', '{p} उच्च का है पर 6/8/12 से जुड़ा — उच्च ग्रह ही रोग देने वाला हो सकता है।')), { p: tg.name }))
    }
  }
  if (targets.some(x => NODES.has(x.id))) lessons.push(t(bi('Rahu / Ketu are not planets: a mantra, daan or anushthan alone will not work. Read their nakshatra deity (e.g. Ardra → Rudra, Swati → Vayu, Shatabhisha → Varuna) and demand karmic correction.', 'राहु / केतु ग्रह नहीं हैं: केवल मंत्र, दान या अनुष्ठान काम नहीं करेगा। उनके नक्षत्र देवता पढ़ें (जैसे आर्द्रा → रुद्र, स्वाति → वायु, शतभिषा → वरुण) और कार्मिक सुधार करवाएं।')))
  if (targets.some(x => x.id === 'Sa')) lessons.push(t(bi('Saturn involved: discipline first — give 15 days of discipline and watch. Face South, behaviour before mantra.', 'शनि शामिल: पहले अनुशासन — 15 दिन अनुशासन और फिर देखें। दक्षिण मुख, मंत्र से पहले व्यवहार।')))
  if (focus === 'health' || focus === 'past_karma') lessons.push(t(bi('Protection and longevity: read the Kota Chakra (Nakshatra lab) — the fort\'s protector, gate and guardian. Protective stars such as Abhijit or Pushya there mean the person is saved.', 'रक्षा और आयु: कोट चक्र (नक्षत्र लैब) पढ़ें — कोट रक्षक, कोट द्वार और कोटपाल। वहां अभिजित या पुष्य जैसे रक्षक नक्षत्र हों तो व्यक्ति बचता है।')))
  if (focus === 'health') lessons.push(t(bi('Health: read D1 with D3 and D30 (D6 only with a second-exact birth time). Ask about water, sleep, mother and memory before a Moon remedy.', 'स्वास्थ्य: D1 के साथ D3 और D30 पढ़ें (D6 केवल सेकंड-सटीक जन्म समय पर)। चंद्र उपाय से पहले जल, नींद, माता और स्मृति के बारे में पूछें।')))
  if (house(lordOf(6)) === 8 && house(L9) === 8) lessons.push(t(bi('6th and 9th lords together in the 8th: divine force, not gemstones, supports this chart — spiritual remedies and alternative medicine.', '6ठे और 9वें के स्वामी साथ 8वें में: रत्न नहीं, दैवी शक्ति इस कुंडली का सहारा — आध्यात्मिक उपाय और वैकल्पिक चिकित्सा।')))
  lessons.push(t(bi('Pick one or two devatas. Doing all nine planets creates energy conflict; reliance on remedies for everything is itself a loss.', 'एक या दो देवता चुनें। नौ के नौ ग्रहों के उपाय ऊर्जा टकराव बनाते हैं; हर बात पर उपाय की निर्भरता स्वयं हानि है।')))

  // ── Checks from the deity classes ──
  const runningLords = [md?.lord, ad?.lord].filter((l): l is RemedyGraha => Boolean(l && isRemedyGraha(l)))
  const L12 = lordOf(12)
  const twelfthRunner = runningLords.find(l => l === L12 || house(l) === 12)
  if (twelfthRunner) lessons.push(fill(t(bi('{p} runs the 12th-house energy now: the Ishta is at work — ego gets hurt, surrender is forced. The more it is resisted, the more it hurts.', '{p} अभी 12वें भाव की ऊर्जा चला रहा है: इष्ट काम पर हैं — अहंकार को चोट, समर्पण अनिवार्य। जितना विरोध, उतनी पीड़ा।')), { p: gName(twelfthRunner) }))

  const scorpioOr8 = new Set([8, signOfHouse(8, asc)])
  const nodeWith = (id: RemedyGraha) => ['Ra', 'Ke'].some(n => grahas.get(n as RemedyGraha)?.rashi === grahas.get(id)?.rashi)
  const ugraSignature = [...scorpioOr8].some(sg => occupantsOf(d1, sg).includes('Ma') && occupantsOf(d1, sg).some(p => NODES.has(p))) || nodeWith('Ve')
  if (ugraSignature) lessons.push(t(bi('Ugra / Mahavidya signature (8th or Scorpio with Mars and a node, or Venus on the Rahu–Ketu axis): read it to understand the chart only — never give a Mahavidya remedy.', 'उग्र / महाविद्या संकेत (8वें या वृश्चिक में मंगल और राहु/केतु, या शुक्र राहु–केतु अक्ष पर): केवल कुंडली समझने के लिए पढ़ें — महाविद्या उपाय कभी न दें।')))

  const bandhanHouses = [2, 6, 8, 12].filter(h => occupantsOf(d1, signOfHouse(h, asc)).length > 0)
  if (bandhanHouses.length === 4) {
    lessons.push(fill(t(bi('Bandhan yoga: the 2nd, 6th, 8th and 12th are all occupied{l} — the chart is bound. Watch the dasha that ties these houses together (confinement, legal trouble).', 'बंधन योग: 2, 6, 8 और 12 चारों भरे हैं{l} — कुंडली बंधी है। इन भावों को जोड़ने वाली दशा पर ध्यान दें (बंधन, कानूनी परेशानी)।')), {
      l: occupantsOf(d1, asc).length ? t(bi(', and the 1st too', ', और 1ला भी')) : '',
    }))
  } else if (bandhanHouses.length === 3) {
    lessons.push(t(bi('Three of 2/6/8/12 are occupied: a partial bandhan pattern — weigh which planets they are and how they behave.', '2/6/8/12 में से तीन भरे हैं: आंशिक बंधन — कौन से ग्रह हैं और कैसा व्यवहार है, यह तौलें।')))
  }

  const d9Lagna = chart.vargaLagnas?.D9
  const pastSadhana: string[] = []
  if (house(L5) === 9) pastSadhana.push(t(bi('5th lord in the 9th', 'पंचमेश 9वें में')))
  if (d9Lagna && d9.find(g => g.id === 'Ke')?.rashi === wrap(d9Lagna + 4)) pastSadhana.push(t(bi('Ketu in the 5th of D9', 'नवांश में केतु 5वें में')))
  if (grahas.get('Ju')?.rashi === grahas.get('Ke')?.rashi) pastSadhana.push(t(bi('Jupiter with Ketu', 'गुरु के साथ केतु')))
  if (pastSadhana.length) lessons.push(fill(t(bi('Past-life sadhana indicators: {l}. Read D1 with D9 to see what was left unfinished.', 'पूर्व जन्म की साधना के संकेत: {l}। अधूरा क्या रहा यह D1 के साथ D9 में देखें।')), { l: pastSadhana.join(', ') }))

  if (focus === 'general') lessons.push(t(bi('Several problems at once: look for the one deity level whose awakening covers all of them instead of one remedy per problem.', 'एक साथ कई समस्याएं: हर समस्या का अलग उपाय नहीं, वह एक देवता स्तर खोजें जिसके जागने से सब सधें।')))
  if (opts.priorRemedies) lessons.push(t(bi('Earlier random remedies or gems: tell the person why you are balancing first. Strength returns, then intuition, then the specific remedy.', 'पहले के अंधाधुंध उपाय या रत्न: व्यक्ति को बताएं कि पहले संतुलन क्यों। पहले शक्ति लौटती है, फिर अंतर्ज्ञान, फिर विशेष उपाय।')))

  lessons.push(...caseLessons(ctx, focus))

  // ── The Sun's Aditya (changes every Sankranti) ──
  const adityaOf = (r: number): WorkbenchAditya => ({ sign: signName(r), month: t(ADITYAS[r - 1].month), name: t(ADITYAS[r - 1].name) })
  const curSun = opts.currentSunRashi ?? opts.prashna?.grahas.find(g => g.id === 'Su')?.rashi ?? null
  const aditya = {
    natal: adityaOf(sun?.rashi ?? 1),
    current: curSun && curSun >= 1 && curSun <= 12 ? adityaOf(curSun) : null,
    note: t(bi('The Sun has 12 forms, one per solar month. A Sun remedy that suits one month does not suit another: read the Aditya with the Sun\'s sign, house, nakshatra and element before choosing it.', 'सूर्य के 12 रूप हैं, हर सौर मास का एक। एक मास में ठीक सूर्य उपाय दूसरे में ठीक नहीं: उपाय चुनने से पहले सूर्य की राशि, भाव, नक्षत्र और तत्व के साथ आदित्य पढ़ें।')),
  }

  // ── Aries micro-analysis ──
  const inAries = REMEDY_GRAHAS.filter(id => grahas.get(id)?.rashi === 1)
  const lagnaAries = asc === 1
  const aries = inAries.length || lagnaAries
    ? ARIES_KB.map(e => {
        const by = e.planets.filter(p => (p === 'Lagna' ? lagnaAries : inAries.includes(p)))
        return {
          id: e.id, role: t(e.role), name: t(e.name), represents: t(e.represents), disturbed: t(e.disturbed), remedy: t(e.remedy),
          focus: by.length > 0,
          focusBy: by.map(p => (p === 'Lagna' ? t(bi('Lagna', 'लग्न')) : gName(p))),
        }
      })
    : null
  if (aries && inAries.includes('Su') && inAries.includes('Ma') && lagnaAries) {
    lessons.push(t(bi('Sun, Mars and Lagna all in Aries: if confidence and willpower collapse, Hanuman upasana works instantly (Punjikasthali).', 'सूर्य, मंगल और लग्न तीनों मेष में: आत्मविश्वास और इच्छाशक्ति टूटे तो हनुमान उपासना तुरंत फल देती है (पुंजिकस्थली)।')))
  }

  return {
    focus,
    focusLabel: t(def.label),
    verdict,
    gates: [gatePromise, gateCapability, gateActivation, gateKarma, gateGuna],
    dasha: { md: node(md), ad: node(ad), pd: node(pd), platform, nextWindow },
    karma,
    deityLayers,
    guru,
    devi,
    targets,
    elements,
    lessons,
    aditya,
    aries,
    mantra,
    windows,
    gems,
    problems,
    notes,
    upay: buildUpay(t, gName),
    texts: MANTRA_TEXT_GROUPS.map(g => ({
      id: g.id,
      title: t(g.title),
      items: g.items.map(x => ({ name: t(x.name), text: x.text, note: x.note ? t(x.note) : null, heard: Boolean(x.heard) })),
    })),
    reference: {
      checklist: PRE_REMEDY_QUESTIONS.map(t),
      levels: REMEDY_LEVELS.map(l => ({ label: t(l.label), works: t(l.works) })),
      objectives: REMEDY_OBJECTIVES.map(t),
      principles: PRINCIPLES.map(t),
      directions: (Object.keys(DIRECTION_KB) as DirectionId[]).map(id => ({ id, label: t(DIRECTION_KB[id].label), dikpala: t(DIRECTION_KB[id].dikpala), use: t(DIRECTION_KB[id].use) })),
      beej: BEEJ_MEANINGS.map(b => ({ beej: t(b.beej), meaning: t(b.meaning) })),
      elementBeej: (Object.keys(ELEMENT_KB) as Element[]).map(e => ({ element: t(ELEMENT_KB[e].label), beej: t(ELEMENT_KB[e].beej), tools: t(ELEMENT_KB[e].tools) })),
      yuga: YUGA_TIMING.map(y => ({ time: t(y.time), yuga: t(y.yuga), sign: t(y.sign) })),
      vargaLayers: VARGA_LAYERS.map(v => ({ range: v.range, label: t(v.label) })),
      gunas: (['sattva', 'rajas', 'tamas'] as Guna[]).map(g => ({ label: t(GUNA_REMEDY[g].label), family: t(GUNA_REMEDY[g].family), effect: t(GUNA_REMEDY[g].effect) })),
      avatars: [
        ...REMEDY_GRAHAS.map(id => ({ planet: gName(id), avatar: t(PLANET_KB[id].avatar), devata: t(PLANET_KB[id].devata) })),
        { planet: t(bi('Lagna', 'लग्न')), avatar: t(bi('Kalki (the coming avatar)', 'कल्कि (आने वाला अवतार)')), devata: '—' },
      ],
      adityas: ADITYAS.map((a, i) => ({ sign: signName(i + 1), month: t(a.month), aditya: t(a.name) })),
      belpatra: BELPATRA_RULES.map(t),
      hierarchy: DEITY_HIERARCHY.map(t),
      levelOrder: t(LEVEL_ORDER),
      purposes: REMEDY_PURPOSES.map(t),
      steps: REMEDY_STEPS.map(t),
      deityPrinciples: DEITY_PRINCIPLES.map(t),
      signDomains: SIGN_DOMAINS.map((d, i) => ({ sign: signName(i + 1), domain: t(d.domain), deities: t(d.deities), taught: d.taught })),
      signForms: Object.entries(SIGN_PLANET_FORMS).flatMap(([sg, forms]) =>
        REMEDY_GRAHAS.filter(p => forms?.[p]).map(p => ({ sign: signName(Number(sg)), planet: gName(p), form: t(forms![p]!) }))),
      panchayatan: PANCHAYATAN.map(x => ({ deity: t(x.deity), element: t(x.element), form: t(x.form) })),
      kulaRules: KULA_RULES.map(t),
      swarupas: SWARUPAS.map(x => ({ deity: t(x.deity), level: t(x.level), form: t(x.form) })),
      guruChannels: (Object.keys(GURU_CHANNELS) as RemedyGraha[]).map(p => ({ planet: gName(p), how: t(GURU_CHANNELS[p]!) })),
      guruTeachings: GURU_TEACHINGS.map(t),
      worshipGunas: WORSHIP_GUNAS.map(x => ({ guna: t(x.guna), worship: t(x.worship), use: t(x.use) })),
      situational: SITUATIONAL_REMEDIES.map(t),
      mahavidya: t(MAHAVIDYA_NOTE),
      sources: SOURCES.map(t),
      verify: t(VERIFY_METHOD),
      quick: QUICK_REMEDIES.map(t),
      cases: CASE_REMEDIES.map(c => ({ problem: t(c.problem), reason: t(c.reason), remedy: t(c.remedy) })),
      counsel: COUNSEL.map(t),
      ganesha: GANESHA_FORMS.map(t),
      festival: FESTIVAL_REMEDIES.map(t),
      areas: REMEDY_AREAS.map(t),
      clientRules: CLIENT_RULES.map(t),
      nadis: NADIS.map(t),
      shraps: SHRAPS.map(t),
      ladder: REMEDY_LADDER.map(t),
      healthCases: HEALTH_CASES.map(c => ({ who: t(c.who), problem: t(c.problem), planets: t(c.planets), dasha: t(c.dasha), outlook: t(c.outlook) })),
      comingTopics: COMING_TOPICS.map(t),
      sankalpa: SANKALPA_RULES.map(t),
      healthReading: HEALTH_READING.map(t),
      healthVargas: HEALTH_VARGAS.map(t),
      bodyMap: BODY_MAP.map(b => ({ planet: gName(b.id), body: t(b.body) })),
    },
  }
}

function weakMoon(g: GrahaData, asc: number): boolean {
  return g.dignity === 'debilitated' || g.dignity === 'enemy' || g.dignity === 'great_enemy' || DUSTHANA.has(houseOf(g.rashi, asc))
}
