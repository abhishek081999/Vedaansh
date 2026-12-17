// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/rules/ctx.ts
//  Chart context for the rule tables of "Bharatiya Jyotish",
//  chapter 3 (book pages 386–519). Every rule of the chapter is a
//  data entry: its text (EN + HI) and, where the chart can decide
//  it, a test. Houses are whole signs from the lagna, as in the book.
//  Pure: no DB, no React.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, Rashi } from '@/types/astrology'
import type { EngineLang } from '../../lang'
import { BJ_GRAHAS, BJ_SEVEN, SIGN_LORD, bi, isBjGraha, type Bi, type BjGraha } from '../common'
import { GRAHA_NAMES } from '@/types/astrology'
import { GRAHA_HI } from '@/i18n/jyotish'
import { DEBIL_SIGN, EXALT_SIGN, FULL_ASPECTS, NATURAL_ENEMIES, NATURAL_FRIENDS } from '../planets'
import { bjChartFromOutput, bjDignity, bjTithi, isBrightMoon, type BjChart } from '../reading'
import type { BjDignity } from '../dignityResults'

// ── Rule and topic shapes ────────────────────────────────────

export interface BjRule {
  id: string
  text: Bi
  /** True when the chart shows the combination; absent when the chart cannot decide it. */
  test?: (x: RCtx) => boolean
  /** How the rule reads when it applies. */
  tone?: 'good' | 'bad' | 'mixed'
}

export interface BjTopic {
  id: string
  /** Section of the chapter the topic belongs to. */
  part: BjPart
  title: Bi
  /** Book pages, for the code only. */
  pages: string
  intro?: Bi
  /** Plain teaching (definitions, tables, methods) shown in full. */
  notes?: Bi[]
  rules: BjRule[]
  /** Chart-specific lines worked out from the topic's tables. */
  derive?: (x: RCtx) => Bi[]
}

export type BjPart = 'basics' | 'body' | 'birth' | 'arishta' | 'bhava' | 'yoga' | 'wealth' | 'career' | 'life' | 'women' | 'other'

// ── Chart context ────────────────────────────────────────────

export interface BjFullChart extends BjChart {
  gender?: 'male' | 'female' | 'other'
  /** Moon's nakshatra, 0 = Ashwini … 26 = Revati. */
  moonNak?: number
  /** Part of the Moon's nakshatra already run, 0–1. */
  moonNakRun?: number
  /** Moon's daily motion in degrees. */
  moonSpeed?: number
  /** Birth hour (local, 0–24) and sunrise / sunset hours, when known. */
  birthHour?: number
  sunriseHour?: number
  sunsetHour?: number
  /** Lagna degree within its sign, and the lagna's navamsha sign. */
  ascDegree?: number
  ascD9?: Rashi
  /** Lagna and planet signs in the hora (D2), saptamsha (D7) and dwadashamsha (D12) charts. */
  vargaCharts?: Partial<Record<'D2' | 'D5' | 'D7' | 'D12', { lagna?: Rashi; pos: Partial<Record<BjGraha, Rashi>> }>>
  /** Vimshottari lords running at the reading's "now", and at birth. */
  dasha?: { md?: BjGraha; ad?: BjGraha; birthMd?: BjGraha }
  /** Shadbala in rupas against each planet's minimum (the seven planets). */
  shadbala?: Partial<Record<BjGraha, { rupas: number; required: number }>>
  /** Antardashas from the running one onward (about 30 years), ISO dates. */
  periods?: BjPeriod[]
}

export interface BjPeriod { md: BjGraha; ad: BjGraha; start: string; end: string }

/** Antardashas that end after `at` and start within `years` of it. */
export function upcomingPeriods(nodes: DashaNode[] | undefined, at: Date, years = 30): BjPeriod[] {
  const t = at.getTime()
  const until = t + years * 365.25 * 864e5
  const out: BjPeriod[] = []
  for (const md of nodes ?? []) {
    for (const ad of md.children ?? []) {
      const s = new Date(ad.start).getTime()
      const e = new Date(ad.end).getTime()
      const m = asGraha(md.lord)
      const a = asGraha(ad.lord)
      if (e > t && s < until && m && a) out.push({ md: m, ad: a, start: new Date(s).toISOString(), end: new Date(e).toISOString() })
    }
  }
  return out
}

const asGraha = (id: string | undefined): BjGraha | undefined => (id && isBjGraha(id as BjGraha) ? (id as BjGraha) : undefined)

/** Mahadasha and antardasha lords running at `at` (Vimshottari). */
export function runningDasha(nodes: DashaNode[] | undefined, at: Date, birth?: Date): BjFullChart['dasha'] {
  if (!nodes?.length) return undefined
  const t = at.getTime()
  const inside = (n: DashaNode, ms: number) => new Date(n.start).getTime() <= ms && ms < new Date(n.end).getTime()
  const md = nodes.find((n) => inside(n, t))
  const ad = md?.children?.find((n) => inside(n, t))
  const b = birth?.getTime()
  const birthMd = b !== undefined && Number.isFinite(b) ? (nodes.find((n) => inside(n, b)) ?? nodes[0]) : nodes[0]
  return { md: asGraha(md?.lord), ad: asGraha(ad?.lord), birthMd: asGraha(birthMd?.lord) }
}

const hourOf = (d: Date | string | null | undefined, tz: string): number | undefined => {
  if (!d) return undefined
  const date = typeof d === 'string' ? new Date(d) : d
  if (Number.isNaN(date.getTime())) return undefined
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(date)
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? NaN)
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? NaN)
    return Number.isFinite(h) && Number.isFinite(m) ? (h % 24) + m / 60 : undefined
  } catch {
    return undefined
  }
}

export function bjFullChartFromOutput(chart: ChartOutput, now: Date = new Date()): BjFullChart {
  const base = bjChartFromOutput(chart)
  const mo = chart.grahas.find((g) => g.id === 'Mo')
  const nakSpan = 360 / 27
  const tz = chart.meta.timezone
  const [bh, bm] = (chart.meta.birthTime ?? '').split(':').map(Number)
  const gender = chart.meta.gender as string | undefined
  return {
    ...base,
    gender: gender === 'female' || gender === 'male' ? gender : gender ? 'other' : undefined,
    moonNak: mo ? Math.floor(mo.lonSidereal / nakSpan) % 27 : undefined,
    moonNakRun: mo ? (mo.lonSidereal % nakSpan) / nakSpan : undefined,
    moonSpeed: mo ? Math.abs(mo.speed) : undefined,
    birthHour: Number.isFinite(bh) ? bh + (Number.isFinite(bm) ? bm / 60 : 0) : undefined,
    sunriseHour: hourOf(chart.panchang?.sunrise, tz),
    sunsetHour: hourOf(chart.panchang?.sunset, tz),
    ascDegree: chart.lagnas.ascDegree % 30,
    ascD9: chart.vargaLagnas?.D9,
    vargaCharts: Object.fromEntries((['D2', 'D5', 'D7', 'D12'] as const).map((k) => {
      const pos: Partial<Record<BjGraha, Rashi>> = {}
      for (const r of chart.vargas?.[k] ?? []) if (isBjGraha(r.id)) pos[r.id] = r.rashi
      return [k, { lagna: chart.vargaLagnas?.[k], pos }]
    })),
    shadbala: Object.fromEntries(Object.entries(chart.shadbala?.planets ?? {})
      .filter(([id, p]) => isBjGraha(id as BjGraha) && Number.isFinite(p?.total) && Number.isFinite(p?.required) && p.required > 0)
      .map(([id, p]) => [id, { rupas: p.total, required: p.required }])),
    periods: upcomingPeriods(chart.dashas?.vimshottari, now),
    dasha: runningDasha(chart.dashas?.vimshottari, now, chart.dashas?.vimshottari?.[0] ? new Date(chart.dashas.vimshottari[0].start) : undefined),
  }
}

export const KENDRA = [1, 4, 7, 10]
export const TRIKONA = [1, 5, 9]
export const DUSTHANA = [6, 8, 12]
export const UPACHAYA = [3, 6, 10, 11]
export const PANAPHARA = [2, 5, 8, 11]
export const APOKLIMA = [3, 6, 9, 12]

const ALWAYS_MALEFIC: BjGraha[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']

export const FIRE_SIGNS: Rashi[] = [1, 5, 9]
export const EARTH_SIGNS: Rashi[] = [2, 6, 10]
export const AIR_SIGNS: Rashi[] = [3, 7, 11]
export const WATER_SIGNS: Rashi[] = [4, 8, 12]
export const MOVABLE: Rashi[] = [1, 4, 7, 10]
export const FIXED: Rashi[] = [2, 5, 8, 11]
export const DUAL: Rashi[] = [3, 6, 9, 12]

export interface RCtx {
  c: BjFullChart
  lang: EngineLang
  asc: Rashi
  /** Planets present in the chart. */
  all: BjGraha[]
  /** House (1–12) of a planet; 0 when missing. */
  h: (g: BjGraha) => number
  /** Sign of a planet. */
  s: (g: BjGraha) => Rashi
  deg: (g: BjGraha) => number
  /** Planet in any of the houses. */
  inH: (g: BjGraha, ...houses: number[]) => boolean
  /** Planet in any of the signs. */
  inS: (g: BjGraha, ...signs: Rashi[]) => boolean
  /** Sign on a house. */
  signOf: (house: number) => Rashi
  /** Lord of a house. */
  lord: (house: number) => BjGraha
  /** House where the lord of `house` sits. */
  lordIn: (house: number) => number
  /** Planets in a house. */
  occ: (house: number) => BjGraha[]
  /** House counted `n` from house `from` (n = 1 is the same house). */
  from: (from: number, n: number) => number
  /** House of `b` counted from `a` (a's house = 1). */
  rel: (a: BjGraha, b: BjGraha) => number
  /** Planet fully aspects a house (book's full aspects). */
  aspects: (g: BjGraha, house: number) => boolean
  /** Planets that fully aspect a house. */
  aspectors: (house: number) => BjGraha[]
  /** `a` fully aspects planet `b`. */
  aspectsP: (a: BjGraha, b: BjGraha) => boolean
  /** Two planets in one sign. */
  conj: (a: BjGraha, b: BjGraha) => boolean
  /** Two planets related: together, in each other's signs, or aspecting each other. */
  assoc: (a: BjGraha, b: BjGraha) => boolean
  /** Planet joined with or aspected by any of the list. */
  touched: (g: BjGraha, by: BjGraha[]) => boolean
  /** House joined or aspected by any of the list. */
  touchedH: (house: number, by: BjGraha[]) => boolean
  dignity: (g: BjGraha) => BjDignity
  exalted: (g: BjGraha) => boolean
  debil: (g: BjGraha) => boolean
  own: (g: BjGraha) => boolean
  friendSign: (g: BjGraha) => boolean
  enemySign: (g: BjGraha) => boolean
  /** Exalted, moolatrikona or own sign. */
  dignified: (g: BjGraha) => boolean
  /** Exalted, moolatrikona, own or friend's sign. */
  strong: (g: BjGraha) => boolean
  /** Debilitated, enemy's sign or combust. */
  weak: (g: BjGraha) => boolean
  combust: (g: BjGraha) => boolean
  retro: (g: BjGraha) => boolean
  isBen: (g: BjGraha) => boolean
  isMal: (g: BjGraha) => boolean
  benefics: BjGraha[]
  malefics: BjGraha[]
  /** Navamsha sign. */
  d9: (g: BjGraha) => Rashi | undefined
  /** Planet in its own navamsha. */
  ownD9: (g: BjGraha) => boolean
  /** Planets in a sign of a given lord. */
  inSignOf: (g: BjGraha, lord: BjGraha) => boolean
  /** Hemmed: malefics on both sides (the houses before and after). */
  hemmedMal: (g: BjGraha) => boolean
  hemmedBen: (g: BjGraha) => boolean
  tithi: number | null
  shukla: boolean
  brightMoon: boolean
  isDay: boolean
  female: boolean
  male: boolean
  moonNak?: number
  /** Running mahadasha / antardasha lords, and the mahadasha at birth. */
  md?: BjGraha
  ad?: BjGraha
  birthMd?: BjGraha
  /** Planets that rule both a kendra and a trikona (lagna counted as a kendra only when it also rules a trikona). */
  yogakarakas: BjGraha[]
  /** Atmakaraka (highest degree in its sign of the seven) and its navamsha sign. */
  atmakaraka?: BjGraha
  karakamsha?: Rashi
  /** Houses whose lord is `g`. */
  ruled: (g: BjGraha) => number[]
  /** Shayanadi avastha, 1 = shayana (sleeping) … 12 = nidra; undefined when birth time, sunrise or Moon nakshatra is unknown. */
  avastha: (g: BjGraha) => number | undefined
}

/** Shayanadi avasthas in order (remainder 1 … 12; a remainder of 0 counts as 12). */
export const AVASTHAS: Bi[] = [
  bi('Shayana (sleeping)', 'शयन'), bi('Upaveshana (sitting)', 'उपवेशन'), bi('Netrapani (hand to the eyes)', 'नेत्रपाणि'),
  bi('Prakashana (shining)', 'प्रकाशन'), bi('Gamana (going)', 'गमन'), bi('Agamana (coming)', 'आगमन'),
  bi('Sabha (in assembly)', 'सभा'), bi('Agama (arriving)', 'आगम'), bi('Bhojana (eating)', 'भोजन'),
  bi('Nrityalipsa (wishing to dance)', 'नृत्यलिप्सा'), bi('Kautuka (eager)', 'कौतुक'), bi('Nidra (asleep)', 'निद्रा'),
]

const AVASTHA_NUM: Record<BjGraha, number> = { Su: 1, Mo: 2, Ma: 3, Me: 4, Ju: 5, Ve: 6, Sa: 7, Ra: 8, Ke: 9 }

/**
 * Shayanadi avastha: (the planet's nakshatra number × its own number × the navamsha it has reached in its sign)
 * + the birth (Moon) nakshatra number + the running ghati of birth from sunrise + the lagna sign number;
 * the remainder by 12 is the state.
 */
export function shayanadiAvastha(c: BjFullChart, g: BjGraha): number | undefined {
  const p = c.grahas.find((x) => x.id === g)
  if (!p || c.moonNak === undefined || c.birthHour === undefined || c.sunriseHour === undefined) return undefined
  const nak = Math.floor((((p.lonSidereal % 360) + 360) % 360) / (360 / 27)) + 1
  const amsha = Math.min(9, Math.floor((p.degree % 30) / (30 / 9)) + 1)
  const ghati = Math.floor((((c.birthHour - c.sunriseHour) % 24 + 24) % 24) * 2.5) + 1
  const rem = (nak * AVASTHA_NUM[g] * amsha + (c.moonNak + 1) + ghati + c.ascRashi) % 12
  return rem === 0 ? 12 : rem
}

const wrap = (n: number) => ((((n - 1) % 12) + 12) % 12) + 1

export function buildRCtx(c: BjFullChart, lang: EngineLang): RCtx {
  const pos = new Map(c.grahas.map((g) => [g.id, g]))
  const all = BJ_GRAHAS.filter((g) => pos.has(g))
  const h = (g: BjGraha) => {
    const p = pos.get(g)
    return p ? wrap(p.rashi - c.ascRashi + 1) : 0
  }
  const s = (g: BjGraha) => (pos.get(g)?.rashi ?? 1) as Rashi
  const signOf = (house: number) => wrap(c.ascRashi + house - 1) as Rashi
  const lord = (house: number) => SIGN_LORD[signOf(house)]
  const occ = (house: number) => all.filter((g) => h(g) === house)
  const from = (f: number, n: number) => wrap(f + n - 1)
  const aspects = (g: BjGraha, house: number) => {
    const at = h(g)
    return at > 0 && FULL_ASPECTS[g].some((n) => from(at, n) === house)
  }
  const tithi = bjTithi(c)
  const bright = isBrightMoon(tithi)
  const benefic = new Set<BjGraha>(['Ju', 'Ve'])
  if (bright) benefic.add('Mo')
  const me = pos.get('Me')
  if (me) {
    const mates = c.grahas.filter((g) => g.id !== 'Me' && g.rashi === me.rashi).map((g) => g.id)
    const bad = mates.filter((id) => ALWAYS_MALEFIC.includes(id) || (id === 'Mo' && !bright)).length
    const good = mates.filter((id) => id === 'Ju' || id === 'Ve' || (id === 'Mo' && bright)).length
    if (bad <= good) benefic.add('Me')
  }
  const isBen = (g: BjGraha) => benefic.has(g)
  const isMal = (g: BjGraha) => !benefic.has(g)
  const dig = new Map<BjGraha, BjDignity>()
  for (const g of all) {
    const p = pos.get(g)!
    dig.set(g, bjDignity(g, p.rashi, p.degree))
  }
  const dignity = (g: BjGraha) => dig.get(g) ?? 'neutral'
  const conj = (a: BjGraha, b: BjGraha) => a !== b && h(a) > 0 && h(a) === h(b)
  const aspectsP = (a: BjGraha, b: BjGraha) => h(b) > 0 && aspects(a, h(b))
  const lordFriendOf = (g: BjGraha, lordG: BjGraha) => NATURAL_FRIENDS[g].includes(lordG)
  const x: RCtx = {
    c,
    lang,
    asc: c.ascRashi,
    all,
    h,
    s,
    deg: (g) => pos.get(g)?.degree ?? 0,
    inH: (g, ...houses) => houses.includes(h(g)),
    inS: (g, ...signs) => pos.has(g) && signs.includes(s(g)),
    signOf,
    lord,
    lordIn: (house) => h(lord(house)),
    occ,
    from,
    rel: (a, b) => (h(a) && h(b) ? wrap(h(b) - h(a) + 1) : 0),
    aspects,
    aspectors: (house) => all.filter((g) => aspects(g, house)),
    aspectsP,
    conj,
    assoc: (a, b) =>
      a !== b && (conj(a, b) || (pos.has(a) && pos.has(b) && SIGN_LORD[s(a)] === b && SIGN_LORD[s(b)] === a) || (aspectsP(a, b) && aspectsP(b, a))),
    touched: (g, by) => by.some((b) => b !== g && (conj(b, g) || aspectsP(b, g))),
    touchedH: (house, by) => by.some((b) => h(b) === house || aspects(b, house)),
    dignity,
    exalted: (g) => dignity(g) === 'exalted' || (pos.has(g) && EXALT_SIGN[g] === s(g)),
    debil: (g) => pos.has(g) && DEBIL_SIGN[g] === s(g),
    own: (g) => ['own', 'moolatrikona'].includes(dignity(g)),
    friendSign: (g) => dignity(g) === 'friend' || (pos.has(g) && lordFriendOf(g, SIGN_LORD[s(g)])),
    enemySign: (g) => dignity(g) === 'enemy' || (pos.has(g) && NATURAL_ENEMIES[g].includes(SIGN_LORD[s(g)])),
    dignified: (g) => ['exalted', 'moolatrikona', 'own'].includes(dignity(g)),
    strong: (g) => ['exalted', 'moolatrikona', 'own', 'friend'].includes(dignity(g)),
    weak: (g) => ['debilitated', 'enemy'].includes(dignity(g)) || (g !== 'Su' && !!pos.get(g)?.isCombust),
    combust: (g) => g !== 'Su' && !!pos.get(g)?.isCombust,
    retro: (g) => !!pos.get(g)?.isRetro,
    isBen,
    isMal,
    benefics: all.filter(isBen),
    malefics: all.filter(isMal),
    d9: (g) => c.d9?.[g],
    ownD9: (g) => {
      const r = c.d9?.[g]
      return !!r && SIGN_LORD[r] === g
    },
    inSignOf: (g, l) => pos.has(g) && SIGN_LORD[s(g)] === l,
    hemmedMal: (g) => {
      const at = h(g)
      if (!at) return false
      const prev = occ(from(at, 12)).filter((p) => p !== g)
      const next = occ(from(at, 2)).filter((p) => p !== g)
      return prev.some(isMal) && next.some(isMal)
    },
    hemmedBen: (g) => {
      const at = h(g)
      if (!at) return false
      const prev = occ(from(at, 12)).filter((p) => p !== g)
      const next = occ(from(at, 2)).filter((p) => p !== g)
      return prev.some(isBen) && next.some(isBen)
    },
    tithi,
    shukla: tithi !== null && tithi <= 15,
    brightMoon: bright,
    isDay: c.isDay,
    female: c.gender === 'female',
    male: c.gender === 'male',
    moonNak: c.moonNak,
    md: c.dasha?.md,
    ad: c.dasha?.ad,
    birthMd: c.dasha?.birthMd,
    yogakarakas: [],
    ruled: (g: BjGraha) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((hh) => lord(hh) === g),
    avastha: (g: BjGraha) => shayanadiAvastha(c, g),
  }
  x.yogakarakas = BJ_SEVEN.filter((g) => {
    const hs = x.ruled(g)
    return hs.some((hh) => [4, 7, 10].includes(hh)) && hs.some((hh) => [5, 9].includes(hh))
      || (hs.includes(1) && hs.some((hh) => [5, 9].includes(hh)))
  })
  const ak = BJ_SEVEN.filter((g) => pos.has(g)).sort((a, b2) => x.deg(b2) - x.deg(a))[0]
  x.atmakaraka = ak
  x.karakamsha = ak ? x.d9(ak) : undefined
  return x
}

// ── Small helpers the tables use ─────────────────────────────

/** Navamsha in its own, a natural friend's or its exaltation sign. */
export const goodD9 = (x: RCtx, g: BjGraha) => {
  const n = x.d9(g)
  if (!n) return false
  const l = SIGN_LORD[n]
  return l === g || EXALT_SIGN[g] === n || NATURAL_FRIENDS[g].includes(l)
}

/** Partial (quarter, half, three-quarter) aspect of a planet on a house: 3rd/10th, 5th/9th, 4th/8th from it. */
export const partialAspect = (x: RCtx, g: BjGraha, house: number) => {
  const at = x.h(g)
  if (!at) return false
  const d = ((house - at + 12) % 12) + 1
  return [3, 4, 5, 8, 9, 10].includes(d)
}

const TAJIKA_ORB: Partial<Record<BjGraha, number>> = { Su: 15, Mo: 12, Ma: 8, Me: 7, Ju: 9, Ve: 7, Sa: 9 }
const TAJIKA_SPEED: BjGraha[] = ['Mo', 'Me', 'Ve', 'Su', 'Ma', 'Ju', 'Sa']

/** Tajika ithasala: the faster planet, behind the slower in degree, applies to it within half their joint orb, by a Tajika aspect. */
export const ithasala = (x: RCtx, a: BjGraha, b: BjGraha) => {
  if (a === b || !x.h(a) || !x.h(b)) return false
  const [fast, slow] = TAJIKA_SPEED.indexOf(a) < TAJIKA_SPEED.indexOf(b) ? [a, b] : [b, a]
  if (TAJIKA_SPEED.indexOf(fast) < 0 || TAJIKA_SPEED.indexOf(slow) < 0) return false
  const d = ((x.h(slow) - x.h(fast) + 12) % 12) + 1
  if (![1, 3, 4, 5, 7, 9, 10, 11].includes(d)) return false
  const gap = x.deg(slow) - x.deg(fast)
  return gap >= 0 && gap <= ((TAJIKA_ORB[fast] ?? 0) + (TAJIKA_ORB[slow] ?? 0)) / 2
}

/** Every listed planet in the house. */
export const allIn = (x: RCtx, gs: BjGraha[], house: number) => gs.every((g) => x.h(g) === house)
/** Count of planets (seven or nine) in the houses. */
export const countIn = (x: RCtx, houses: number[], gs: BjGraha[] = BJ_SEVEN) => gs.filter((g) => houses.includes(x.h(g))).length
/** Any benefic in the houses. */
export const benIn = (x: RCtx, ...houses: number[]) => x.benefics.some((g) => houses.includes(x.h(g)))
/** Any malefic in the houses. */
export const malIn = (x: RCtx, ...houses: number[]) => x.malefics.some((g) => houses.includes(x.h(g)))
/** Benefic aspect or occupation of a house. */
export const benOn = (x: RCtx, house: number) => x.touchedH(house, x.benefics)
export const malOn = (x: RCtx, house: number) => x.touchedH(house, x.malefics)
/** House counted from the Moon. */
export const fromMoon = (x: RCtx, g: BjGraha) => x.rel('Mo', g)
export { isBjGraha, BJ_SEVEN, BJ_GRAHAS }
export type { BjGraha }

/** Planet name in both languages. */
export const N = (g: BjGraha): Bi => bi(GRAHA_NAMES[g], GRAHA_HI[g])
/** List of planet names in both languages. */
export const NL = (gs: BjGraha[]): Bi => bi(gs.map((g) => GRAHA_NAMES[g]).join(', '), gs.map((g) => GRAHA_HI[g]).join(', '))
