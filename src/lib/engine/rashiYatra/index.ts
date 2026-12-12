// ─────────────────────────────────────────────────────────────
//  src/lib/engine/rashiYatra/index.ts
//  Rashi Yatra lab (power users + admins). buildRashiYatraLab(chart)
//  reads the chart the way the class teaches: the twelve rashis as
//  mental and emotional life stages on the Kalapurusha's seven-year
//  age arc (0–84) → the stage running at the person's age → the
//  planets in each stage → how every planet delivers through its
//  sign's stage → the classical yogas taught in the same class
//  (Dhan, Raja with the Rahu–Ketu principles, Neech Bhang, Vipreet,
//  Moon yogas) → the notes library.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import type { EngineLang } from '@/lib/engine/lang'
import { buildCtx, type MedCtx } from '@/lib/engine/medicalLab/ctx'
import { houseOf, toDate, ymd } from '@/lib/engine/remedyWorkbench/util'
import { detectYogas, type YogaResult } from '@/lib/engine/yogas'
import { yogaDescriptionHi, yogaEffectHi, yogaNameHi } from '@/lib/engine/locale/yogas.hi'
import {
  ARCS, ARC_END, ARC_ORDER, NINE, PHASE_NAME, PLANET_GIVES, STAGES, WHY_SEVEN, YEARS_PER_SIGN, YOGA_GENERAL, YOGA_GROUP, YOGA_GROUP_ORDER,
  bi, type ArcId, type Bi, type Phase, type Stage, type YogaGroupId,
} from '@/lib/engine/rashiYatra/knowledge'
import { buildRashiYatraLibrary, type LibrarySection } from '@/lib/engine/rashiYatra/notesLibrary'
export type { LibrarySection, NoteBlock } from '@/lib/engine/rashiYatra/notesLibrary'
export type { ArcId, Phase, YogaGroupId }

export type Tone = 'pass' | 'warn' | 'fail' | 'info'
/** Where a stage sits against the person's age: already lived, running now, or still ahead. */
export type TimeState = 'past' | 'current' | 'future'

// ── Response types ──

export interface PlanetChip { id: GrahaId; name: string }

export interface StageRef {
  rashi: number
  signName: string
  title: string
  ageFrom: number
  ageTo: number
  phase: Phase
  phaseName: string
  arc: ArcId
  arcName: string
  mind: string
  soul: string
  theme: string
}

export interface StageCard extends StageRef {
  tendencies: string[]
  delivery: string
  house: number
  planets: PlanetChip[]
  isCurrentAgeBand: boolean
  isLagna: boolean
  isMoon: boolean
  time: TimeState
  tone: Tone
}

export interface AgeBand extends StageRef { time: TimeState; tone: Tone; planets: PlanetChip[] }

export interface ArcSummary {
  id: ArcId
  name: string
  word: string
  text: string
  signs: number[]
  ageFrom: number
  ageTo: number
  planets: PlanetChip[]
  current: boolean
}

export interface AgeArc { age: number; beyondArc: boolean; bands: AgeBand[]; whySeven: string[]; arcs: ArcSummary[] }

export interface PlanetDelivery {
  id: GrahaId
  name: string
  rashi: number
  signName: string
  house: number
  stage: string
  ageFrom: number
  ageTo: number
  gives: string
  mind: string
  soul: string
  delivery: string
  read: string
  dignity: string | null
  retro: boolean
  matchesNow: boolean
  time: TimeState
  tone: Tone
  note: string
}

export interface YogaItem {
  id: string
  name: string
  sanskrit: string
  strength: 'strong' | 'moderate' | 'weak'
  description: string
  effect: string
  planets: string[]
  houses: number[]
  caution: boolean
}
export interface YogaGroup { id: YogaGroupId; title: string; intro: string; rules: string[]; items: YogaItem[] }

export type PathStepId = 'stages' | 'ageArc' | 'delivery' | 'yogas' | 'notes'
export interface PathStep { id: PathStepId; hint: string }

export interface RashiYatraOverview {
  age: number
  beyondArc: boolean
  currentStage: StageRef & { yearsIn: number; yearsLeft: number }
  currentArc: ArcSummary
  lagna: StageRef
  moon: StageRef & { nakshatra: string }
  birthDasha: string | null
  headline: string[]
  path: PathStep[]
}

export interface RashiYatraLab {
  generatedAt: string
  asOf: string
  lang: EngineLang
  overview: RashiYatraOverview
  stages: StageCard[]
  ageArc: AgeArc
  delivery: PlanetDelivery[]
  yogas: { groups: YogaGroup[]; teaching: string[] }
  /** Notes library: the class teaching as mind maps, tables, lists and callouts. */
  library: LibrarySection[]
}

export interface RashiYatraLabView { grahas: GrahaData[]; ascRashi: Rashi; moonNak: number }

export interface RashiYatraLabOptions {
  lang?: EngineLang
  now?: Date
  asOf?: Date | null
}

// ── Small helpers ──

const DIGNITY: Record<string, Bi> = {
  exalted: bi('exalted', 'उच्च'), moolatrikona: bi('moolatrikona', 'मूलत्रिकोण'), own: bi('own sign', 'स्वराशि'),
  great_friend: bi('great friend', 'अधिमित्र'), friend: bi('friend', 'मित्र'),
  enemy: bi('enemy', 'शत्रु'), great_enemy: bi('great enemy', 'अधिशत्रु'), debilitated: bi('debilitated', 'नीच'),
}
const YEAR_MS = 365.2425 * 86_400_000
const r1 = (n: number) => Math.round(n * 10) / 10
const STRENGTH_RANK: Record<YogaItem['strength'], number> = { strong: 0, moderate: 1, weak: 2 }

interface YCtx extends MedCtx {
  at: Date
  birth: Date
  age: number
  beyondArc: boolean
  /** Rashi of the age band running at `at` (1–12). */
  current: number
}

function buildYCtx(chart: ChartOutput, lang: EngineLang, at: Date): YCtx {
  const c = buildCtx(chart, lang)
  const birth = new Date((chart.meta.julianDay - 2440587.5) * 86_400_000)
  const age = Math.max(0, r1((at.getTime() - birth.getTime()) / YEAR_MS))
  const beyondArc = age >= ARC_END
  const current = beyondArc ? 12 : Math.min(12, Math.floor(age / YEARS_PER_SIGN) + 1)
  return { ...c, at, birth, age, beyondArc, current }
}

const timeOf = (c: YCtx, r: number): TimeState => (r === c.current ? 'current' : r < c.current ? 'past' : 'future')
const toneOf = (c: YCtx, r: number): Tone => (r === c.current ? 'pass' : r === c.current + 1 && !c.beyondArc ? 'warn' : 'info')
const chips = (c: YCtx, r: number): PlanetChip[] => c.inSign(r).map((id) => ({ id, name: c.gName(id) }))

function ref(c: YCtx, s: Stage): StageRef {
  return {
    rashi: s.rashi, signName: c.signName(s.rashi), title: c.t(s.title), ageFrom: s.ageFrom, ageTo: s.ageTo,
    phase: s.phase, phaseName: c.t(PHASE_NAME[s.phase]), arc: s.arc, arcName: c.t(ARCS[s.arc].name),
    mind: c.t(s.mind), soul: c.t(s.soul), theme: c.t(s.theme),
  }
}

const stageOf = (r: number) => STAGES[r - 1]!

// ── Stages ──

function buildStages(c: YCtx): StageCard[] {
  const moon = c.rashi('Mo')
  return STAGES.map((s): StageCard => ({
    ...ref(c, s),
    tendencies: s.tendencies.map(c.t),
    delivery: c.t(s.delivery),
    house: houseOf(s.rashi, c.asc),
    planets: chips(c, s.rashi),
    isCurrentAgeBand: s.rashi === c.current,
    isLagna: s.rashi === c.asc,
    isMoon: s.rashi === moon,
    time: timeOf(c, s.rashi),
    tone: toneOf(c, s.rashi),
  }))
}

// ── Age arc ──

function buildArcs(c: YCtx): ArcSummary[] {
  return ARC_ORDER.map((id): ArcSummary => {
    const A = ARCS[id]
    return {
      id, name: c.t(A.name), word: c.t(A.word), text: c.t(A.text), signs: A.signs,
      ageFrom: stageOf(A.signs[0]!).ageFrom, ageTo: stageOf(A.signs[A.signs.length - 1]!).ageTo,
      planets: A.signs.flatMap((r) => chips(c, r)),
      current: A.signs.includes(c.current),
    }
  })
}

function buildAgeArc(c: YCtx, arcs: ArcSummary[]): AgeArc {
  return {
    age: c.age,
    beyondArc: c.beyondArc,
    bands: STAGES.map((s): AgeBand => ({ ...ref(c, s), time: timeOf(c, s.rashi), tone: toneOf(c, s.rashi), planets: chips(c, s.rashi) })),
    whySeven: WHY_SEVEN.map(c.t),
    arcs,
  }
}

// ── Delivery ──

function buildDelivery(c: YCtx): PlanetDelivery[] {
  return NINE.filter((id) => c.g(id)).map((id): PlanetDelivery => {
    const p = c.g(id)!
    const s = stageOf(p.rashi)
    const time = timeOf(c, s.rashi)
    const name = c.gName(id)
    const nodes = id === 'Ra' || id === 'Ke'
    const dig = !nodes && p.dignity !== 'neutral' ? DIGNITY[p.dignity] : undefined
    const vars = { p: name, s: c.signName(s.rashi), st: c.t(s.title), a: s.ageFrom, b: s.ageTo, h: c.ord(houseOf(s.rashi, c.asc)), g: c.t(PLANET_GIVES[id]) }
    const note = time === 'current'
      ? c.f(bi('{s} is the sign of the current age band: {p}\'s themes are live now.', '{s} वर्तमान आयु खंड की राशि है: {p} के विषय अभी सक्रिय हैं।'), vars)
      : time === 'past'
        ? c.f(bi('A stage already lived ({a}–{b}): {p}\'s lesson here was met early and now works in the background.', 'पहले जी चुकी अवस्था ({a}–{b}): यहां {p} का पाठ जल्दी मिला और अब पृष्ठभूमि में काम करता है।'), vars)
        : c.f(bi('A stage still ahead ({a}–{b}): the lens reads {p}\'s lesson here as one that ripens with age.', 'आगे की अवस्था ({a}–{b}): यह दृष्टि यहां {p} के पाठ को आयु के साथ पकने वाला मानती है।'), vars)
    return {
      id, name, rashi: s.rashi, signName: c.signName(s.rashi), house: houseOf(s.rashi, c.asc),
      stage: c.t(s.title), ageFrom: s.ageFrom, ageTo: s.ageTo,
      gives: c.t(PLANET_GIVES[id]), mind: c.t(s.mind), soul: c.t(s.soul), delivery: c.t(s.delivery),
      read: c.f(bi('{p} carries {g}. In {s} ("{st}"), in the {h} house, these arrive the way that stage lives.', '{p} {g} का कारक है। {s} ("{st}") में, {h} भाव में, ये उसी ढंग से आते हैं जैसे वह अवस्था जीती है।'), vars),
      dignity: dig ? c.t(dig) : null,
      retro: !nodes && !!p.isRetro,
      matchesNow: time === 'current',
      time, tone: toneOf(c, s.rashi), note,
    }
  })
}

// ── Yogas ──

const LUNAR = /^(Gajakesari|Sunapha|Anapha|Durudhara|Kemadruma|Amala|Shakata|Chandra Adhi|Chandra-Mangala) Yoga$/

function groupOf(y: YogaResult): YogaGroupId | null {
  if (y.name === 'Neecha Bhanga Raja Yoga') return 'neecha'
  if (LUNAR.test(y.name) || y.category === 'lunar') return 'lunar'
  switch (y.category) {
    case 'dhana': return 'dhana'
    case 'raja': return 'raja'
    case 'viparita': return 'viparita'
    case 'special': case 'mahapurusha': case 'parivartana': return 'special'
    case 'malefic': return y.name === 'Daridra Yoga' ? 'dhana' : y.name === 'Raja Bhanga Yoga' ? 'raja' : null
    default: return null
  }
}

/** Rahu–Ketu Raja yoga by the class's three principles (conjunction with the lords). */
function rahuKetuRaja(c: YCtx): YogaItem[] {
  const kendraLords = new Set<string>([1, 4, 7, 10].map(c.lordOf))
  const trikonaLords = new Set<string>([1, 5, 9].map(c.lordOf))
  const out: YogaItem[] = []
  for (const node of ['Ra', 'Ke'] as const) {
    if (!c.g(node)) continue
    const h = c.house(node)
    const withNode = c.inSign(c.rashi(node)).filter((x) => x !== 'Ra' && x !== 'Ke')
    const kL = withNode.filter((x) => kendraLords.has(x))
    const tL = withNode.filter((x) => trikonaLords.has(x))
    const inK = [1, 4, 7, 10].includes(h), inT = [1, 5, 9].includes(h)
    let why: string | null = null
    const v = { n: c.gName(node), h: c.ord(h) }
    if (inT && kL.length) why = c.f(bi('{n} in a trikona (the {h}) with the kendra lord {l} — principle one.', '{n} त्रिकोण ({h} भाव) में केंद्रेश {l} के साथ — पहला सिद्धांत।'), { ...v, l: kL.map(c.gName).join(', ') })
    else if (inK && tL.length) why = c.f(bi('{n} in a kendra (the {h}) with the trikona lord {l} — principle two.', '{n} केंद्र ({h} भाव) में त्रिकोणेश {l} के साथ — दूसरा सिद्धांत।'), { ...v, l: tL.map(c.gName).join(', ') })
    else if (!inK && !inT && kL.length && tL.length) why = c.f(bi('{n} in the {h}, outside kendra and trikona, joined with the kendra lord {k} and the trikona lord {l} — principle three.', '{n} {h} भाव में, केंद्र और त्रिकोण से बाहर, केंद्रेश {k} और त्रिकोणेश {l} के साथ — तीसरा सिद्धांत।'), { ...v, k: kL.map(c.gName).join(', '), l: tL.map(c.gName).join(', ') })
    if (!why) continue
    const lords = [...new Set([...kL, ...tL])]
    out.push({
      id: `rk-${node}`,
      name: c.f(bi('Rahu–Ketu Raja Yoga ({n})', 'राहु–केतु राज योग ({n})'), v),
      sanskrit: 'राहु–केतु राज योग',
      strength: lords.length >= 2 ? 'strong' : 'moderate',
      description: why,
      effect: c.t(bi('The node takes on the power of the lords it joins and gives rise in its dasha, often suddenly or through unconventional means.', 'राहु-केतु जिन स्वामियों के साथ है उनकी शक्ति लेते हैं और अपनी दशा में उन्नति देते हैं, प्रायः अचानक या अपरंपरागत तरीके से।')),
      planets: [node, ...lords].map(c.gName),
      houses: [h],
      caution: false,
    })
  }
  return out
}

function buildYogas(c: YCtx): { groups: YogaGroup[]; teaching: string[] } {
  const found = detectYogas(c.chart.grahas, c.chart.lagnas, { gender: c.chart.meta.gender })
  const items: Record<YogaGroupId, YogaItem[]> = { dhana: [], raja: [], neecha: [], viparita: [], lunar: [], special: [] }
  found.forEach((y, i) => {
    const g = groupOf(y)
    if (!g) return
    items[g].push({
      id: `${i}-${y.name}-${y.planets.join('-')}`,
      name: c.hi ? yogaNameHi(y.name) : y.name,
      sanskrit: y.sanskrit,
      strength: y.strength,
      description: c.hi ? yogaDescriptionHi(y.description) : y.description,
      effect: c.hi ? yogaEffectHi(y.name, y.effect) : y.effect,
      planets: y.planets.map(c.gName),
      houses: y.houses,
      caution: y.category === 'malefic',
    })
  })
  items.raja.push(...rahuKetuRaja(c))
  const groups = YOGA_GROUP_ORDER.map((id): YogaGroup => ({
    id,
    title: c.t(YOGA_GROUP[id].title),
    intro: c.t(YOGA_GROUP[id].intro),
    rules: YOGA_GROUP[id].rules.map(c.t),
    items: items[id].sort((a, b) => Number(a.caution) - Number(b.caution) || STRENGTH_RANK[a.strength] - STRENGTH_RANK[b.strength]),
  }))
  return { groups, teaching: YOGA_GENERAL.map(c.t) }
}

// ── Overview ──

function birthDasha(c: YCtx): GrahaId | null {
  const n = (c.chart.dashas?.vimshottari ?? []).find((x) => { const s = toDate(x.start), e = toDate(x.end); return s && e && s <= c.birth && c.birth < e })
  return (n?.lord ?? null) as GrahaId | null
}

function buildOverview(c: YCtx, stages: StageCard[], arcs: ArcSummary[], delivery: PlanetDelivery[], yogas: YogaGroup[], library: LibrarySection[]): RashiYatraOverview {
  const cur = stageOf(c.current)
  const curRef = ref(c, cur)
  const arc = arcs.find((a) => a.current)!
  const lagna = ref(c, stageOf(c.asc))
  const moonR = c.rashi('Mo')
  const moon = { ...ref(c, stageOf(moonR)), nakshatra: c.nakName(c.g('Mo')?.nakshatraIndex ?? 0) }
  const bd = birthDasha(c)
  const live = stages[c.current - 1]!.planets
  const yogaCount = yogas.reduce((n, g) => n + g.items.length, 0)
  const by = (t: TimeState) => delivery.filter((d) => d.time === t).length

  const headline: string[] = []
  headline.push(c.beyondArc
    ? c.f(bi('Age {age}: past the 84-year arc. The journey has reached the exit portal; the class reads this time as Pisces continuing — surrender, compassion, readiness.', 'आयु {age}: 84 वर्ष के चाप से आगे। यात्रा मुक्ति के द्वार तक पहुंच चुकी; कक्षा इस समय को मीन का विस्तार पढ़ती है — समर्पण, करुणा, तैयारी।'), { age: c.age })
    : c.f(bi('Age {age}: the {s} stage ({a}–{b}), "{st}". The mind says {m} The soul says {so}', 'आयु {age}: {s} अवस्था ({a}–{b}), "{st}"। मन कहता है {m} आत्मा कहती है {so}'), { age: c.age, st: curRef.title, s: curRef.signName, a: cur.ageFrom, b: cur.ageTo, m: curRef.mind, so: curRef.soul }))
  headline.push(c.f(bi('Arc: {n} — {w}.', 'चाप: {n} — {w}।'), { n: arc.name, w: arc.word }))
  headline.push(live.length
    ? c.f(bi('{p} sit in {s}, the sign of the current age band: their themes are live now.', '{p} {s} में हैं, जो वर्तमान आयु खंड की राशि है: उनके विषय अभी सक्रिय हैं।'), { p: live.map((x) => x.name).join(', '), s: curRef.signName })
    : c.f(bi('No planet sits in {s}; the stage works through its lord {l}, in the {h} house.', '{s} में कोई ग्रह नहीं; यह अवस्था अपने स्वामी {l} से काम करती है, जो {h} भाव में है।'), { s: curRef.signName, l: c.gName(c.lordOf(houseOf(c.current, c.asc))), h: c.ord(c.house(c.lordOf(houseOf(c.current, c.asc)))) }))
  headline.push(c.f(bi('Lagna in {s} ("{st}"): the life is lived through this stage — {t}', 'लग्न {s} में ("{st}"): जीवन इसी अवस्था से जिया जाता है — {t}'), { s: lagna.signName, st: lagna.title, t: lagna.theme }))
  headline.push(c.f(bi('Moon in {s} ({n}), "{st}": the mind\'s home is this stage — it keeps saying {m}', 'चंद्र {s} ({n}) में, "{st}": मन का घर यही अवस्था है — वह बार-बार कहता है {m}'), { s: moon.signName, n: moon.nakshatra, st: moon.title, m: moon.mind }))
  const heavy = [...arcs].sort((a, b) => b.planets.length - a.planets.length)[0]!
  headline.push(c.f(bi('Most planets ({k} of {all}) sit in signs {f}–{l} — {n}; the chart leans to {w}.', 'सबसे अधिक ग्रह ({all} में से {k}) राशि {f}–{l} में हैं — {n}; कुंडली {w} की ओर झुकी है।'), { n: heavy.name, k: heavy.planets.length, all: delivery.length, w: heavy.word, f: heavy.signs[0]!, l: heavy.signs[heavy.signs.length - 1]! }))
  if (bd) headline.push(c.f(bi('Born in the {l} mahadasha with the Moon in {n}: the first lessons arrive through {g}.', '{l} की महादशा में जन्म, चंद्र {n} में: पहले पाठ {g} से आते हैं।'), { l: c.gName(bd), n: moon.nakshatra, g: c.t(PLANET_GIVES[bd as keyof typeof PLANET_GIVES]) }))
  headline.push(c.f(bi('{n} classical yogas in the taught groups. A yoga is a promise; the dasha decides when it speaks.', 'सिखाए गए समूहों में {n} शास्त्रीय योग। योग एक वचन है; कब बोलेगा यह दशा तय करती है।'), { n: yogaCount }))

  const occupied = stages.filter((s) => s.planets.length).length
  const path: PathStep[] = [
    { id: 'stages', hint: c.f(bi('{s} now · {n} of 12 signs occupied', 'अभी {s} · 12 में से {n} राशियों में ग्रह'), { s: curRef.signName, n: occupied }) },
    { id: 'ageArc', hint: c.f(bi('{age} years · band {a}–{b}', '{age} वर्ष · खंड {a}–{b}'), { age: c.age, a: cur.ageFrom, b: cur.ageTo }) },
    { id: 'delivery', hint: c.f(bi('{p} lived · {c} now · {f} ahead', '{p} बीती · {c} अभी · {f} आगे'), { p: by('past'), c: by('current'), f: by('future') }) },
    { id: 'yogas', hint: c.f(bi('{n} yogas in {g} groups', '{g} समूहों में {n} योग'), { n: yogaCount, g: yogas.filter((g) => g.items.length).length }) },
    { id: 'notes', hint: c.f(bi('{n} sections', '{n} खंड'), { n: library.length }) },
  ]

  return {
    age: c.age,
    beyondArc: c.beyondArc,
    currentStage: { ...curRef, yearsIn: r1(Math.max(0, c.age - cur.ageFrom)), yearsLeft: r1(Math.max(0, cur.ageTo - c.age)) },
    currentArc: arc,
    lagna,
    moon,
    birthDasha: bd ? c.gName(bd) : null,
    headline,
    path,
  }
}

// ── Build ──

export function buildRashiYatraLab(chart: ChartOutput, opts: RashiYatraLabOptions = {}): RashiYatraLab {
  const lang = opts.lang ?? 'en'
  const now = opts.now ?? new Date()
  const at = opts.asOf ?? now
  const c = buildYCtx(chart, lang, at)

  const stages = buildStages(c)
  const arcs = buildArcs(c)
  const delivery = buildDelivery(c)
  const yogas = buildYogas(c)
  const library = buildRashiYatraLibrary(c)

  return {
    generatedAt: now.toISOString(),
    asOf: ymd(at),
    lang,
    overview: buildOverview(c, stages, arcs, delivery, yogas.groups, library),
    stages,
    ageArc: buildAgeArc(c, arcs),
    delivery,
    yogas,
    library,
  }
}

export function rashiYatraLabView(chart: ChartOutput): RashiYatraLabView {
  return {
    grahas: chart.vargas?.D1 ?? chart.grahas,
    ascRashi: chart.lagnas.ascRashi,
    moonNak: chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0,
  }
}

/** What /api/study/rashi-yatra returns. */
export type RashiYatraLabResponse = RashiYatraLab & { view: RashiYatraLabView }
