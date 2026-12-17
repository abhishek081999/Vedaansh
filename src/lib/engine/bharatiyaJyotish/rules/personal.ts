// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/rules/personal.ts
//  The chapter read as one person's chart: a brief, the met rules sorted
//  by life area with the result first and the reason under it, the
//  running dasha, and everything said about each planet. Built from the
//  checked topics; the full reference stays as it is.
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '../../lang'
import { BJ_GRAHAS, bi, pick, signName, type Bi, type BjGraha } from '../common'
import { DIGNITY_LABEL } from '../dignityResults'
import { DUSTHANA, KENDRA, TRIKONA, N, type BjPeriod, type RCtx } from './ctx'
import type { BjTopicOut } from './index'

export type BjAreaId = 'self' | 'wealth' | 'career' | 'marriage' | 'children' | 'learning' | 'family' | 'health' | 'fortune'
export type BjTone = 'good' | 'bad' | 'mixed'

/** Life areas, in display order, and the topics each draws on. Danger-to-life and longevity topics stay in the reference only. */
export const BJ_AREAS: { id: BjAreaId; title: Bi; topics: string[]; houses: number[]; karakas: BjGraha[] }[] = [
  { id: 'self', title: bi('Self and body', 'स्वयं और शरीर'), topics: ['body-build', 'looks', 'limbs', 'marks', 'lagna-lord', 'twelve-lagnas', 'varga-charts'], houses: [1], karakas: ['Su'] },
  { id: 'wealth', title: bi('Wealth', 'धन'), topics: ['wealth', 'money-misc', 'second-lord', 'labha', 'eleventh-lord', 'vyaya', 'twelfth-lord'], houses: [2, 11], karakas: ['Ju'] },
  { id: 'career', title: bi('Career and status', 'कर्म और पद'), topics: ['karma', 'tenth-lord', 'livelihood', 'raja-yoga', 'named-raja'], houses: [10], karakas: ['Su', 'Sa'] },
  { id: 'marriage', title: bi('Marriage', 'विवाह'), topics: ['marriage', 'wives', 'marriage-time', 'seventh-lord', 'women'], houses: [7], karakas: ['Ve'] },
  { id: 'children', title: bi('Children', 'संतान'), topics: ['children', 'fifth-lord'], houses: [5], karakas: ['Ju'] },
  { id: 'learning', title: bi('Mind and learning', 'बुद्धि और विद्या'), topics: ['intellect', 'adoption-learning'], houses: [4, 5], karakas: ['Me'] },
  { id: 'family', title: bi('Home, parents and siblings', 'घर, माता-पिता और भाई-बहन'), topics: ['home', 'fourth-lord', 'siblings', 'third-lord', 'comfort'], houses: [3, 4], karakas: ['Mo', 'Ma'] },
  { id: 'health', title: bi('Health and rivals', 'स्वास्थ्य और शत्रु'), topics: ['disease', 'sixth-lord', 'enemies', 'eyes', 'deaf-mute'], houses: [1, 6], karakas: ['Su'] },
  { id: 'fortune', title: bi('Fortune, dharma and yogas', 'भाग्य, धर्म और योग'), topics: ['bhagya', 'ninth-lord', 'named-yogas', 'nabhasa'], houses: [9], karakas: ['Ju'] },
]

const DASHA_TOPICS = ['dasha-general', 'antardasha', 'dasha-sign']

export interface BjLine {
  id: string
  /** What the rule says will happen, in plain words. */
  result: string
  /** The placement that makes it so; null when the rule is only a placement. */
  because: string | null
  tone: BjTone
  /** Title of the topic the line comes from. */
  topic: string
}

export type BjBand = 'strong' | 'moderate' | 'weak'

export interface BjArea {
  id: BjAreaId
  title: string
  lines: BjLine[]
  counts: Record<BjTone, number>
  /** How well the area's houses, lords and karaka are placed. */
  strength: { band: BjBand; score: number; factors: string[] }
  /** Coming antardashas whose lords rule, occupy or signify the area (up to three). */
  windows: BjWindow[]
}

export interface BjWindow {
  md: string
  ad: string
  start: string
  end: string
  /** 'both': mahadasha and antardasha lords both tied to the area; 'ad': the antardasha lord only. */
  weight: 'both' | 'ad'
}

export interface BjPlanetView {
  id: BjGraha
  name: string
  sign: string
  house: number
  /** Shadbala in rupas against the minimum, when known. */
  shadbala: { rupas: number; required: number } | null
  /** Dignity id (exalted … debilitated, neutral) and its label. */
  dignity: string
  dignityLabel: string
  tone: BjTone
  lines: BjLine[]
}

export interface BjPersonal {
  lagna: string
  moon: string
  dasha: { md: string; ad: string | null; lines: BjLine[]; notes: string[]; activates: BjAreaId[] } | null
  brief: Record<BjTone, BjLine[]>
  counts: Record<BjTone, number>
  areas: BjArea[]
  planets: BjPlanetView[]
}

// ── Splitting a rule into result and reason ──────────────────

// Words that mark the condition side of a rule (a placement, not a result).
const COND_EN = /\b(lords?|house|houses|in the|sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu|lagna|aspect\w*|kendra|trikona|navamsha|exalted|debilitated|benefics?|malefics?)\b|\d/i
const COND_HI = /(ेश|भाव|सूर्य|चंद्र|मंगल|बुध|गुरु|शुक्र|शनि|राहु|केतु|लग्न|दृष्ट|युत|नवांश|उच्च|नीच|शुभग्रह|पापग्रह|\d)/u
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const trimEnd = (s: string) => s.trim().replace(/[.।]+$/u, '').trim()

/**
 * "Condition: result." → result + because. A one-word lead ("Blocks:",
 * "Bankrupt:") is a label: when nothing else splits, the label is the result.
 * Hindi rules often read "… हो तो …" in place of a colon.
 */
export function splitRule(text: string, lang: EngineLang): { result: string; because: string | null } {
  let rest = text.trim()
  let label: string | null = null
  const lead = /^([^\s:]+):\s+/u.exec(rest)
  if (lead) {
    label = lead[1]
    rest = rest.slice(lead[0].length)
  }
  // A rule with several conditions ("if X: A; if Y: B") stays whole.
  const colons = rest.split(': ').length - 1
  const tos = rest.split(' तो ').length - 1
  if (colons > 1 || (colons === 0 && tos > 1)) return { result: trimEnd(label ? `${label}: ${rest}` : rest), because: null }
  let at = rest.indexOf(': ')
  let sep = 2
  if (at < 0 && lang === 'hi') {
    at = rest.indexOf(' तो ')
    sep = 4
  }
  // "Label: condition; but …: cancelled" — the label is the result, the rest its reason.
  if (label && at > 0 && /;|परंतु|किंतु/u.test(rest.slice(0, at))) return { result: label, because: trimEnd(rest) }
  if (at > 0 && at < rest.length - sep - 1) {
    const before = trimEnd(rest.slice(0, at))
    const after = trimEnd(rest.slice(at + sep))
    // "Result: condition" — the side with no placement in it is the result.
    const cond = lang === 'hi' ? COND_HI : COND_EN
    if (!cond.test(before) && cond.test(after)) return { result: cap(before), because: after }
    return { result: cap(after), because: before }
  }
  if (label) return { result: label, because: trimEnd(rest) }
  return { result: trimEnd(rest), because: null }
}

// Rules the book lists under one heading, each a bare placement: the heading is their result.
const LIST_RESULT: [RegExp, Bi][] = [
  [/^dh\d+$/, bi('A wealth yoga', 'धन योग')],
  [/^dr\d+$/, bi('A yoga of want (daridra)', 'दारिद्र योग')],
  [/^sb[2-7]$/, bi('Happiness from siblings', 'भाई-बहनों का सुख')],
  [/^in[2-5]$/, bi('A sharp, learned mind', 'बुद्धिमान और विद्वान')],
  [/^cy(2|7|9|10|11|12)$/, bi('Children are born', 'संतान योग')],
  [/^my([2-9]|1[0-2])$/, bi('A yoga for marriage', 'विवाह योग')],
  [/^ey[1-9]$/, bi('Strain on the eyes', 'नेत्र पीड़ा')],
]

// Lord-in-house topics: their rules read "In the 2nd: …"; the lord goes back in front.
const LORD_OF: Record<string, Bi> = {
  'lagna-lord': bi('The lagna lord', 'लग्नेश'), 'second-lord': bi('The 2nd lord', 'द्वितीयेश'), 'third-lord': bi('The 3rd lord', 'तृतीयेश'),
  'fourth-lord': bi('The 4th lord', 'चतुर्थेश'), 'fifth-lord': bi('The 5th lord', 'पंचमेश'), 'sixth-lord': bi('The 6th lord', 'षष्ठेश'),
  'seventh-lord': bi('The 7th lord', 'सप्तमेश'), 'ninth-lord': bi('The 9th lord', 'नवमेश'), 'tenth-lord': bi('The 10th lord', 'दशमेश'),
  'eleventh-lord': bi('The 11th lord', 'एकादशेश'), 'twelfth-lord': bi('The 12th lord', 'द्वादशेश'),
}

// Named-yoga topics: "Name: condition. Result."
const NAMED = new Set(['nabhasa', 'named-yogas', 'named-raja'])

function namedSplit(text: string): { result: string; because: string } | null {
  const c = text.indexOf(': ')
  if (c <= 0) return null
  const rest = text.slice(c + 2)
  const m = /[.।]\s+/u.exec(rest)
  if (!m) return null
  return { result: `${text.slice(0, c)}: ${trimEnd(rest.slice(m.index + m[0].length))}`, because: trimEnd(rest.slice(0, m.index)) }
}

function line(t: BjTopicOut, r: BjTopicOut['rules'][number], lang: EngineLang): BjLine {
  const L = (b: Bi) => pick(b, lang)
  let split = (NAMED.has(t.id) && namedSplit(r.text)) || splitRule(r.text, lang)
  const list = LIST_RESULT.find(([re]) => re.test(r.id))
  if (!split.because && list) split = { result: L(list[1]), because: split.result }
  const lord = LORD_OF[t.id]
  if (lord && split.because) {
    const b = split.because
    split = { ...split, because: lang === 'hi' ? `${L(lord)} ${b}` : `${L(lord)} ${b[0].toLowerCase()}${b.slice(1)}` }
  }
  return { id: r.id, ...split, tone: r.tone, topic: t.title }
}

const met = (t: BjTopicOut | undefined, lang: EngineLang) => (t ? t.rules.filter((r) => r.applies === true).map((r) => line(t, r, lang)) : [])

const countOf = (lines: BjLine[]): Record<BjTone, number> => ({
  good: lines.filter((l) => l.tone === 'good').length,
  bad: lines.filter((l) => l.tone === 'bad').length,
  mixed: lines.filter((l) => l.tone === 'mixed').length,
})

// Which areas the brief draws its top lines from first.
const BRIEF_ORDER: Record<BjTone, BjAreaId[]> = {
  good: ['career', 'wealth', 'fortune', 'learning', 'marriage', 'children', 'self', 'family', 'health'],
  bad: ['health', 'marriage', 'wealth', 'family', 'children', 'career', 'learning', 'fortune', 'self'],
  mixed: ['marriage', 'children', 'career', 'wealth', 'family', 'learning', 'fortune', 'self', 'health'],
}

/**
 * One line per area first, then a second round, until `n` lines. Strengths
 * come first from the strongest areas, cautions from the weakest.
 */
function pickBrief(areas: BjArea[], tone: BjTone, n = 3): BjLine[] {
  const score = (id: BjAreaId) => areas.find((v) => v.id === id)?.strength.score ?? 0
  const order = tone === 'mixed' ? BRIEF_ORDER[tone] : [...BRIEF_ORDER[tone]].sort((a, b) => (tone === 'good' ? score(b) - score(a) : score(a) - score(b)))
  // Only lines that state a result: a bare placement says little on its own.
  const pools = order.map((id) => areas.find((a) => a.id === id)?.lines.filter((l) => l.tone === tone && l.because && !LIST_RESULT.some(([re]) => re.test(l.id))) ?? [])
  const out: BjLine[] = []
  for (let round = 0; out.length < n && pools.some((p) => p.length > round); round++) {
    for (const p of pools) if (p[round] && out.length < n) out.push(p[round])
  }
  return out
}

const GOOD_DIG = ['exalted', 'moolatrikona', 'own', 'friend']
const BAD_DIG = ['enemy', 'debilitated']

/** Lines of the basics part about one planet: its sign, house, dignity, its aspects, conjunctions and strengths. */
function planetLines(g: BjGraha, byId: Map<string, BjTopicOut>, lang: EngineLang): BjLine[] {
  const own = (id: string) => {
    const t = byId.get(id)
    return t ? t.rules.filter((r) => r.applies === true && r.id.split('-').includes(g)).map((r) => line(t, r, lang)) : []
  }
  return [
    ...own('planet-in-sign'), ...own('planet-in-house'), ...own('dignity'), ...own('strength-aspect'),
    ...own('yuti-2'), ...own('yuti-3'), ...own('yuti-4-6'), ...own('planet-aspect'),
  ]
}

// ── Strength of an area ──────────────────────────────────────

const DIG_SCORE: Record<string, number> = { exalted: 2, moolatrikona: 1.75, own: 1.5, friend: 0.5, neutral: 0, enemy: -0.5, debilitated: -2 }
const SEVEN: BjGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const UPACHAYA = [3, 6, 10, 11]

interface Factor { v: number; text: Bi }

function planetFactors(x: RCtx, g: BjGraha, who: Bi): Factor[] {
  const out: Factor[] = []
  const d = x.dignity(g)
  const dv = DIG_SCORE[d] ?? 0
  if (dv !== 0) out.push({ v: dv, text: bi(`${who.en} ${DIGNITY_LABEL[d].en}`, `${who.hi} ${DIGNITY_LABEL[d].hi}`) })
  const sb = x.c.shadbala?.[g]
  if (sb && SEVEN.includes(g)) {
    const r = sb.rupas / sb.required
    const v = r >= 1.2 ? 1 : r >= 1 ? 0.4 : r < 0.8 ? -1 : -0.4
    out.push({ v, text: bi(`${who.en}: shadbala ${sb.rupas.toFixed(2)} rupas, needs ${sb.required.toFixed(2)}`, `${who.hi}: षड्बल ${sb.rupas.toFixed(2)} रूप, आवश्यक ${sb.required.toFixed(2)}`) })
  }
  if (x.combust(g)) out.push({ v: -1, text: bi(`${who.en} combust`, `${who.hi} अस्त`) })
  return out
}

const ORD = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`

function houseFactors(x: RCtx, h: number): Factor[] {
  const out: Factor[] = []
  const lord = x.lord(h)
  const who = bi(`The ${ORD(h)} lord ${N(lord).en}`, `भाव ${h} का स्वामी ${N(lord).hi}`)
  out.push(...planetFactors(x, lord, who))
  const at = x.h(lord)
  if (at && (KENDRA.includes(at) || TRIKONA.includes(at))) out.push({ v: 0.5, text: bi(`${who.en} in house ${at}, a kendra or trikona`, `${who.hi} केंद्र/त्रिकोण (भाव ${at}) में`) })
  else if (at && DUSTHANA.includes(at) && at !== h) out.push({ v: -1, text: bi(`${who.en} in house ${at}, a dusthana`, `${who.hi} दुःस्थान (भाव ${at}) में`) })
  for (const g of x.occ(h)) {
    if (x.isBen(g)) out.push({ v: 0.5, text: bi(`${N(g).en}, a benefic, in house ${h}`, `शुभग्रह ${N(g).hi} भाव ${h} में`) })
    else if (x.isMal(g) && !UPACHAYA.includes(h)) out.push({ v: -0.5, text: bi(`${N(g).en}, a malefic, in house ${h}`, `पापग्रह ${N(g).hi} भाव ${h} में`) })
  }
  if (x.aspects('Ju', h) && x.h('Ju') !== h) out.push({ v: 0.5, text: bi(`Jupiter aspects house ${h}`, `भाव ${h} पर गुरु की दृष्टि`) })
  if (x.aspects('Sa', h) && x.h('Sa') !== h && !UPACHAYA.includes(h)) out.push({ v: -0.5, text: bi(`Saturn aspects house ${h}`, `भाव ${h} पर शनि की दृष्टि`) })
  return out
}

/**
 * A score per area: the houses' lords and occupants plus half the karaka's
 * own standing (weighted 0.6), and the balance of good against caution rules
 * the chart meets there (up to ±2), so the band agrees with the area's lines.
 */
export function areaStrength(x: RCtx, houses: number[], karakas: BjGraha[], lang: EngineLang, counts?: Record<BjTone, number>): BjArea['strength'] {
  const perHouse = houses.map((h) => houseFactors(x, h))
  const kar = karakas.flatMap((g) => planetFactors(x, g, bi(`Karaka ${N(g).en}`, `कारक ${N(g).hi}`)).map((f) => ({ ...f, v: f.v / 2 })))
  const sum = (fs: Factor[]) => fs.reduce((n, f) => n + f.v, 0)
  const placement = perHouse.reduce((n, fs) => n + sum(fs), 0) / houses.length + sum(kar) / Math.max(1, karakas.length)
  const balance = counts && counts.good + counts.bad > 0 ? (counts.good - counts.bad) / (counts.good + counts.bad) : 0
  const score = +(placement * 0.6 + balance * 2).toFixed(2)
  const band: BjBand = score >= 1 ? 'strong' : score >= -0.5 ? 'moderate' : 'weak'
  const factors = [...perHouse.flat(), ...kar].sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 4).map((f) => pick(f.text, lang))
  return { band, score, factors }
}

// ── Timing ───────────────────────────────────────────────────

/** Planets tied to an area: lords and occupants of its houses, and its karakas. */
export function areaPlanets(x: RCtx, houses: number[], karakas: BjGraha[]): Set<BjGraha> {
  return new Set<BjGraha>([...houses.map((h) => x.lord(h)), ...houses.flatMap((h) => x.occ(h)), ...karakas])
}

/** Coming antardashas tied to an area: both lords if any, else the antardasha lord alone. */
export function areaWindows(periods: BjPeriod[], tied: Set<BjGraha>, lang: EngineLang, max = 3): BjWindow[] {
  const L = (b: Bi) => pick(b, lang)
  const both = periods.filter((p) => tied.has(p.md) && tied.has(p.ad))
  const from = both.length ? both : periods.filter((p) => tied.has(p.ad))
  return from.slice(0, max).map((p) => ({ md: L(N(p.md)), ad: L(N(p.ad)), start: p.start, end: p.end, weight: both.length ? 'both' : 'ad' }))
}

/** Areas the running period stirs: tied to both lords, else to the antardasha lord. */
function activated(tiedBy: Map<BjAreaId, Set<BjGraha>>, md: BjGraha, ad: BjGraha | undefined): BjAreaId[] {
  const ids = [...tiedBy.keys()]
  const both = ids.filter((id) => tiedBy.get(id)!.has(md) && (ad === undefined || tiedBy.get(id)!.has(ad)))
  return both.length || ad === undefined ? both : ids.filter((id) => tiedBy.get(id)!.has(ad))
}

export function buildPersonal(x: RCtx, topics: BjTopicOut[], lang: EngineLang): BjPersonal {
  const L = (b: Bi) => pick(b, lang)
  const byId = new Map(topics.map((t) => [t.id, t]))

  const periods = x.c.periods ?? []
  // A woman's chart takes Jupiter as the karaka of marriage.
  const karakasOf = (a: (typeof BJ_AREAS)[number]): BjGraha[] => (a.id === 'marriage' && x.female ? ['Ju'] : a.karakas)
  const tiedBy = new Map(BJ_AREAS.map((a) => [a.id, areaPlanets(x, a.houses, karakasOf(a))]))
  const areas = BJ_AREAS.map((a): BjArea => {
    const lines = a.topics.flatMap((id) => met(byId.get(id), lang))
    const counts = countOf(lines)
    return {
      id: a.id, title: L(a.title), lines, counts,
      strength: areaStrength(x, a.houses, karakasOf(a), lang, counts),
      windows: areaWindows(periods, tiedBy.get(a.id)!, lang),
    }
  })
  const all = areas.flatMap((a) => a.lines)

  const dasha = x.md === undefined ? null : {
    md: L(N(x.md)),
    ad: x.ad === undefined ? null : L(N(x.ad)),
    lines: DASHA_TOPICS.flatMap((id) => met(byId.get(id), lang)),
    notes: byId.get('dasha-general')?.derived ?? [],
    activates: activated(tiedBy, x.md, x.ad),
  }

  const planets = BJ_GRAHAS.filter((g) => x.h(g) > 0).map((g): BjPlanetView => {
    const d = x.dignity(g)
    return {
      id: g,
      name: L(N(g)),
      sign: signName(x.s(g), lang),
      house: x.h(g),
      shadbala: x.c.shadbala?.[g] ?? null,
      dignity: d,
      dignityLabel: L(DIGNITY_LABEL[d]),
      tone: GOOD_DIG.includes(d) ? 'good' : BAD_DIG.includes(d) ? 'bad' : 'mixed',
      lines: planetLines(g, byId, lang),
    }
  })

  return {
    lagna: signName(x.signOf(1), lang),
    moon: signName(x.s('Mo'), lang),
    dasha,
    brief: { good: pickBrief(areas, 'good'), bad: pickBrief(areas, 'bad'), mixed: pickBrief(areas, 'mixed') },
    counts: countOf(all),
    areas,
    planets,
  }
}
