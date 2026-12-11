// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaTiming.ts
//  Kāla nirṇaya: timing of events in prashna, from the book chapter
//  "Timing of events" (ch. 16, pp. 369–385,
//  docs/research/prashna-timing-extract.md). Six methods:
//    1. the classical combinations that carry a time (enemy, money,
//       patient, rain, lost property, return of a person, peace);
//    2. the planet signifying the event (karyesh or the Lagna navamsha
//       lord) times its navamsha count;
//    3. the reduced Vimshottari dasha (120 years → 360 days) from the Moon;
//    4. the trisphuta dasha (same periods, from Lagna + Moon + Mandi);
//    5. transits (the Moon over the Lagna, its lord, the karyesh and the
//       karya bhava; lords reaching their houses; fresh sign entries);
//    6. the Tajik model: closest contact, Table I (house × sign) and
//       Table II (two planets × Lagna), degrees read as units.
//  Every timing is a pointer to be checked against the others. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { DEEPTAMSA, checkTajikaAspect } from './tajika'
import { mookStrength, nakshatraLord } from './prashnaMook'
import { navamshaSign } from './prashnaTheft'
import { mobilityOf, riseOf, type Mobility } from './prashnaPrinciples'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type TimingTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface TimingItem { id: string; text: string; tone?: TimingTone }
export type TimingGroupId =
  | 'enemy' | 'money' | 'patient' | 'rain' | 'lost' | 'return' | 'peace'
  | 'karyesh' | 'tajik' | 'dasha' | 'trisphuta' | 'transit'
export interface TimingGroup { id: TimingGroupId; title: string; items: TimingItem[] }

export interface TimingChart {
  ascRashi: Rashi
  /** Sidereal ascendant, 0–360. */
  ascDegree: number
  grahas: GrahaData[]
  /** Navamsha sign of each planet. */
  d9?: Partial<Record<GrahaId, Rashi>>
  /** House of the matter asked about (the karya bhava), 1–12. Default 1. */
  karyaHouse?: number
  /** Lunar fortnight at the query (rain rules). */
  paksha?: 'shukla' | 'krishna'
  /** Sidereal longitude of Mandi, for the trisphuta dasha. */
  mandiLon?: number
  /** Moment of the query, epoch ms: lets the engine give calendar dates. */
  atMs?: number
}

/** Table I units: days, weeks, months, years, and inordinate delay. */
export type TimeUnit = 'D' | 'W' | 'M' | 'Y' | 'X'
/** Table II results. */
export type TimeResult = 'now' | 'D' | 'W' | 'M' | 'Y' | 'delay' | 'inordinate' | 'indefinite' | 'status-quo'

export interface TajikTiming {
  /** Whose contact: the Lagna lord or the karyesh. */
  role: 'lagna-lord' | 'karyesh'
  a: GrahaId
  b: GrahaId
  /** Degrees between them in their signs. */
  gap: number
  /** Applying (future), separating (past), or within a few minutes (present). */
  kind: 'ithsala' | 'ishraf' | 'purna'
  when: 'past' | 'present' | 'future'
  withinOrb: boolean
  /** A planet in the contact is retrograde (some texts triple the time). */
  retro: boolean
  unitA: TimeUnit
  unitB: TimeUnit
  lagna: Mobility
  result: TimeResult
  /** Approximate days (degrees read in the result's unit), when it is a unit. */
  days?: number
  /** Calendar date (epoch ms) when atMs was given. */
  dateMs?: number
}

export interface DashaPeriod {
  maha: GrahaId
  antar: GrahaId
  /** Days from the query (0 = the query; the year is 360 days). */
  startDay: number
  endDay: number
  startMs?: number
  endMs?: number
}

export interface TimingWindow {
  id: string
  method: 'combination' | 'karyesh' | 'tajik' | 'dasha' | 'trisphuta' | 'transit'
  text: string
  /** Days from the query (negative: in the past). */
  days?: number
  dateMs?: number
  when: 'past' | 'present' | 'future'
}

export interface TimingReading {
  groups: TimingGroup[]
  karyesh: GrahaId
  karyaHouse: number
  tajik: TajikTiming[]
  /** Reduced Vimshottari periods over the year from the query, in order. */
  dasha: DashaPeriod[]
  /** Trisphuta dasha periods, when Mandi is given. */
  trisphuta?: DashaPeriod[]
  /** The computed timings in one list, nearest first (past ones last). */
  windows: TimingWindow[]
}

// ── Tables ────────────────────────────────────────────────────

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const SEVEN: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const KENDRA = [1, 4, 7, 10]
const PANAPHARA = [2, 5, 8, 11]
const TRIKONA = [1, 5, 9]
const WATERY = new Set<number>([4, 8, 12])
const DAY_MS = 86_400_000
/** Mean daily motion, for planets whose speed is not usable, and for the nodes in the author's model (between Jupiter and Saturn). */
const MEAN: Record<GrahaId, number> = { Su: 0.9856, Mo: 13.176, Ma: 0.524, Me: 1.383, Ju: 0.083, Ve: 1.602, Sa: 0.034, Ra: 0.053, Ke: 0.053 } as Record<GrahaId, number>

/** Period each planet signifies (in days), for the karyesh method. */
export const PLANET_PERIOD: Record<GrahaId, { days: number; label: T }> = {
  Su: { days: 180, label: t('one ayana (6 months)', 'एक अयन (6 महीने)') },
  Mo: { days: 48 / 1440, label: t('one muhurta (48 minutes)', 'एक मुहूर्त (48 मिनट)') },
  Ma: { days: 1, label: t('one day and night', 'एक अहोरात्र') },
  Me: { days: 60, label: t('one season (2 months)', 'एक ऋतु (2 महीने)') },
  Ju: { days: 30, label: t('one month', 'एक महीना') },
  Ve: { days: 15, label: t('one paksha (15 days)', 'एक पक्ष (15 दिन)') },
  Sa: { days: 365, label: t('one year', 'एक वर्ष') },
  Ra: { days: 240, label: t('8 months', '8 महीने') },
  Ke: { days: 90, label: t('3 months', '3 महीने') },
} as Record<GrahaId, { days: number; label: T }>

/** Vimshottari order and years; the reduced dasha gives each planet years × 3 days. */
export const VIM_ORDER: GrahaId[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me']
export const VIM_YEARS: Record<string, number> = { Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17 }
const NAK = 360 / 27

/** Table I: house type × sign mobility. */
export function tableOne(house: number, sign: Rashi): TimeUnit {
  const col = { movable: 0, fixed: 1, dual: 2 }[mobilityOf(sign)]
  const row = KENDRA.includes(house) ? 0 : PANAPHARA.includes(house) ? 1 : 2
  return ([['D', 'W', 'M'], ['W', 'M', 'Y'], ['M', 'Y', 'X']] as TimeUnit[][])[row][col]
}

const RANK: Record<TimeUnit, number> = { D: 0, W: 1, M: 2, Y: 3, X: 4 }
/** Table II: two planets' units × the rising Lagna (columns movable, dual, fixed). */
const TABLE_TWO: Record<string, [TimeResult, TimeResult, TimeResult]> = {
  DD: ['now', 'D', 'W'], DW: ['D', 'W', 'M'], DM: ['W', 'M', 'Y'], DY: ['M', 'Y', 'delay'],
  WW: ['D', 'W', 'M'], WM: ['W', 'M', 'Y'], WY: ['M', 'Y', 'inordinate'],
  MM: ['W', 'M', 'Y'], MY: ['M', 'Y', 'indefinite'],
  YY: ['M', 'Y', 'status-quo'],
}
export function tableTwo(a: TimeUnit, b: TimeUnit, lagna: Mobility): TimeResult {
  if (a === 'X' || b === 'X') return lagna === 'movable' ? 'Y' : 'inordinate'
  const key = [a, b].sort((x, y) => RANK[x] - RANK[y]).join('')
  return TABLE_TWO[key][lagna === 'movable' ? 0 : lagna === 'dual' ? 1 : 2]
}
const UNIT_DAYS: Partial<Record<TimeResult, number>> = { D: 1, W: 7, M: 30, Y: 365 }

const UNIT_T: Record<TimeUnit, T> = { D: t('days', 'दिन'), W: t('weeks', 'सप्ताह'), M: t('months', 'महीने'), Y: t('years', 'वर्ष'), X: t('inordinate delay', 'अत्यधिक विलंब') }
const RESULT_T: Record<TimeResult, T> = {
  now: t('immediate', 'तत्काल'), D: t('days', 'दिन'), W: t('weeks', 'सप्ताह'), M: t('months', 'महीने'), Y: t('years', 'वर्ष'),
  delay: t('delay', 'विलंब'), inordinate: t('inordinate delay', 'अत्यधिक विलंब'), indefinite: t('indefinite delay', 'अनिश्चित विलंब'), 'status-quo': t('status quo', 'यथास्थिति'),
}
export const unitLabel = (u: TimeUnit, lang: EngineLang = 'en') => (lang === 'hi' ? UNIT_T[u].hi : UNIT_T[u].en)
export const resultLabel = (r: TimeResult, lang: EngineLang = 'en') => (lang === 'hi' ? RESULT_T[r].hi : RESULT_T[r].en)

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const norm = (x: number) => ((x % 360) + 360) % 360
const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`
const dm = (deg: number) => { const d = Math.floor(deg); const m = Math.round((deg - d) * 60); return m === 60 ? `${d + 1}°00′` : `${d}°${String(m).padStart(2, '0')}′` }

/** A span in days, as words: hours, days, weeks, months, years. */
export function spanText(days: number, lang: EngineLang = 'en'): string {
  const hi = lang === 'hi'
  const d = Math.abs(days)
  if (d < 1) { const h = Math.max(1, Math.round(d * 24)); return hi ? `${h} घंटे` : `${h} hour${h === 1 ? '' : 's'}` }
  if (d < 45) { const n = Math.round(d); return hi ? `${n} दिन` : `${n} day${n === 1 ? '' : 's'}` }
  if (d < 365) { const m = Math.floor(d / 30), r = Math.round(d - m * 30); return hi ? `${m} महीने${r ? ` ${r} दिन` : ''}` : `${m} month${m === 1 ? '' : 's'}${r ? ` ${r} day${r === 1 ? '' : 's'}` : ''}` }
  const y = Math.floor(d / 365), m = Math.round((d - y * 365) / 30.4)
  return hi ? `${y} वर्ष${m ? ` ${m} महीने` : ''}` : `${y} year${y === 1 ? '' : 's'}${m ? ` ${m} month${m === 1 ? '' : 's'}` : ''}`
}

/** Reduced Vimshottari periods over 360 days from a starting longitude (the Moon, or the trisphuta). */
export function reducedDasha(lon: number, atMs?: number): DashaPeriod[] {
  const idx = Math.floor(norm(lon) / NAK)
  const elapsedFrac = (norm(lon) - idx * NAK) / NAK
  const first = nakshatraLord(idx)
  const start = VIM_ORDER.indexOf(first)
  const elapsed = VIM_YEARS[first] * 3 * elapsedFrac
  const out: DashaPeriod[] = []
  let cursor = -elapsed
  for (let i = 0; i < 9; i++) {
    const maha = VIM_ORDER[(start + i) % 9]
    const mDays = VIM_YEARS[maha] * 3
    const a0 = VIM_ORDER.indexOf(maha)
    for (let j = 0; j < 9; j++) {
      const antar = VIM_ORDER[(a0 + j) % 9]
      const len = mDays * VIM_YEARS[antar] / 120
      const s = cursor, e = cursor + len
      cursor = e
      // Before the query: the elapsed part of the first dasha closes the year.
      const pieces: Array<[number, number]> = e <= 0 ? [[s + 360, e + 360]] : s < 0 ? [[0, e], [s + 360, 360]] : [[s, e]]
      for (const [ps, pe] of pieces) {
        out.push({ maha, antar, startDay: ps, endDay: pe, ...(atMs != null ? { startMs: atMs + ps * DAY_MS, endMs: atMs + pe * DAY_MS } : {}) })
      }
    }
  }
  return out.sort((x, y) => x.startDay - y.startDay)
}

// ── Reading ───────────────────────────────────────────────────

export function readTiming(c: TimingChart, lang: EngineLang = 'en'): TimingReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = norm(c.ascDegree)
  const ascDeg = ascLon % 30
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), me = G.get('Me'), ju = G.get('Ju'), ve = G.get('Ve'), sa = G.get('Sa')
  const elong = su && mo ? norm(mo.lonSidereal - su.lonSidereal) : 90
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && (elong < 12 || elong > 348))
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const inH = (h: number) => nine.filter(x => house(x) === h)
  const onSign = (s: Rashi) => nine.filter(x => x.rashi === s || aspects(x, s))
  const tied = (a: GrahaData, b: GrahaData) => a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi)
  const speedOf = (g: GrahaData) => (g.id === 'Ra' || g.id === 'Ke' ? MEAN[g.id] : g.speed)
  const orbOf = (a: GrahaId, b: GrahaId) => ((DEEPTAMSA[a] ?? DEEPTAMSA[b] ?? 9) + (DEEPTAMSA[b] ?? DEEPTAMSA[a] ?? 9)) / 2
  /** Tajik contact: aspecting signs, the degree gap, applying or separating. Nodes move as slow direct planets (the author's model). */
  const contact = (a: GrahaData, b: GrahaData) => {
    if ((a.id === 'Ra' && b.id === 'Ke') || (a.id === 'Ke' && b.id === 'Ra')) return null
    if (checkTajikaAspect(a.rashi, b.rashi) === 'neutral') return null
    const [f, sl] = Math.abs(speedOf(a)) >= Math.abs(speedOf(b)) ? [a, b] : [b, a]
    const gap = Math.abs(f.degree - sl.degree)
    const applying = (sl.degree - f.degree) * (speedOf(f) - speedOf(sl)) > 0
    return { gap, applying, withinOrb: gap <= orbOf(a.id, b.id) }
  }
  type Contact = NonNullable<ReturnType<typeof contact>>
  const near = (a?: GrahaData, b?: GrahaData) => { if (!a || !b) return null; const k = contact(a, b); return k && k.withinOrb ? k : null }
  const kh = Math.min(12, Math.max(1, Math.round(c.karyaHouse ?? 1)))
  const karyaSign = nth(asc, kh)
  const ll = gl(1), ky = gl(kh)
  const karyesh = lordH(kh)
  const groups: TimingGroup[] = []
  const windows: TimingWindow[] = []
  const group = (id: TimingGroupId, title: T) => { const g: TimingGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  const at = (days: number) => (c.atMs != null ? { dateMs: c.atMs + days * DAY_MS } : {})
  const win = (id: string, method: TimingWindow['method'], text: string, days?: number) => windows.push({ id, method, text, ...(days != null ? { days, ...at(days) } : {}), when: days == null ? 'future' : days < -0.02 ? 'past' : days < 0.05 ? 'present' : 'future' })
  const hName = (h: number) => L(`${h}${h === 1 ? 'st' : h === 2 ? 'nd' : h === 3 ? 'rd' : 'th'}`, `${h}`)

  // ── 1. Classical combinations with a time ──
  // Enemy
  {
    const en = group('enemy', t('Arrival of an enemy', 'शत्रु का आगमन'))
    const push = (id: string, tone: TimingTone, e: string, h: string, w?: string, days?: number) => { en.push({ id, tone, text: L(e, h) }); if (w) win(`enemy-${id}`, 'combination', w, days) }
    if (mobilityOf(asc) === 'movable') {
      const inL = inH(1).filter(x => ['Su', 'Sa', 'Me', 'Ve'].includes(x.id))
      const retro = inL.filter(x => x.id !== 'Su' && x.isRetro), direct = inL.filter(x => x.id === 'Su' || !x.isRetro)
      if (direct.length) push('quick', 'bad', `${direct.map(x => N(x.id, lang)).join(', ')} in a movable Lagna: the enemy arrives quickly.`, `चर लग्न में ${direct.map(x => N(x.id, lang)).join(', ')}: शत्रु शीघ्र आता है।`, L('Enemy: quick arrival', 'शत्रु: शीघ्र आगमन'))
      if (retro.length) push('no-arrival', 'good', `${retro.map(x => N(x.id, lang)).join(', ')} retrograde in the Lagna: the enemy does not come.`, `लग्न में वक्री ${retro.map(x => N(x.id, lang)).join(', ')}: शत्रु नहीं आता।`)
    }
    const in4 = inH(4).filter(x => ['Me', 'Ju', 'Ve'].includes(x.id))
    if (in4.length) push('soon-4', 'bad', `${in4.map(x => N(x.id, lang)).join(', ')} in the 4th: the enemy comes soon.`, `चौथे में ${in4.map(x => N(x.id, lang)).join(', ')}: शत्रु शीघ्र आता है।`, L('Enemy: soon', 'शत्रु: शीघ्र'))
    if (mo) {
      const mh = house(mo)
      const between = nine.filter(x => x.id !== 'Mo' && house(x) > 1 && house(x) < mh)
      if (mh > 1 && !between.length) push('lagna-moon', 'neutral', `No planet between the Lagna and the Moon (${hName(mh)} house): the enemy within ${mh} days.`, `लग्न और चंद्र (${mh}वाँ भाव) के बीच कोई ग्रह नहीं: शत्रु ${mh} दिन में।`, L(`Enemy: within ${mh} days`, `शत्रु: ${mh} दिन में`), mh)
      if (mobilityOf(asc) === 'fixed' && mobilityOf(mo.rashi) === 'dual' && inH(6).some(isBen)) push('grief', 'good', 'Fixed Lagna, the Moon in a dual sign and benefics in the 6th: the enemy comes to grief at once.', 'स्थिर लग्न, द्विस्वभाव राशि में चंद्र और छठे में शुभ ग्रह: शत्रु तुरंत पराजित।', L('Enemy comes to grief: immediately', 'शत्रु की पराजय: तत्काल'), 0)
    }
  }
  // Money
  {
    const mn = group('money', t('Gain of money', 'धन लाभ'))
    const push = (id: string, e: string, h: string) => { mn.push({ id, tone: 'good', text: L(e, h) }); win(`money-${id}`, 'combination', L('Money: immediate gain', 'धन: तत्काल लाभ'), 0) }
    const l2 = gl(2)
    if (ll && mo && l2) {
      const three = [ll, mo, l2].filter((x, i, a) => a.findIndex(y => y.id === x.id) === i)
      const good = three.every(x => KENDRA.includes(house(x)) || TRIKONA.includes(house(x)))
      const linked = three.every(x => three.every(y => x.id === y.id || tied(x, y)))
      if (three.length > 1 && good && linked) push('ll-mo-2l', 'Lagna lord, Moon and 2nd lord linked in kendras or trikonas: immediate gain.', 'लग्नेश, चंद्र और द्वितीयेश केंद्र या त्रिकोण में जुड़े: तत्काल लाभ।')
    }
    if (ll && strength(ll) > 0 && onSign(asc).some(isBen) && !onSign(asc).some(isMal)) push('ll-strong', 'A strong Lagna lord with only benefics on the Lagna: immediate gain.', 'बली लग्नेश और लग्न पर केवल शुभ प्रभाव: तत्काल लाभ।')
    if (mo && su && [4, 7].includes(house(mo)) && house(su) === 10 && inH(1).some(isBen)) push('mo-su', 'The Moon in the 4th or 7th, the Sun in the 10th and a benefic in the Lagna: immediate gain.', 'चंद्र चौथे या सातवें, सूर्य दसवें और लग्न में शुभ ग्रह: तत्काल लाभ।')
    if (ju && house(ju) === 1) push('ju-1', 'Jupiter in the Lagna: immediate gain.', 'गुरु लग्न में: तत्काल लाभ।')
  }
  // Patient
  {
    const pt = group('patient', t('Danger to a patient', 'रोगी को संकट'))
    const malIn = (h: number) => inH(h).some(isMal)
    const push = (id: string, e: string, h: string, days: number) => { pt.push({ id, tone: 'bad', text: L(e, h) }); win(`patient-${id}`, 'combination', L(`Patient: critical within ${days} days`, `रोगी: ${days} दिन में संकट`), days) }
    if (su && house(su) === 3 && malIn(10)) push('su-3', 'The Sun in the 3rd and a malefic in the 10th: critical within 10 days.', 'तीसरे में सूर्य और दसवें में पाप ग्रह: 10 दिन में संकट।', 10)
    if (ju && ve && house(ju) === 3 && house(ve) === 3) push('ju-ve-3', 'Jupiter and Venus in the 3rd: critical within a week.', 'तीसरे में गुरु और शुक्र: एक सप्ताह में संकट।', 7)
    if (malIn(1) && malIn(4) && malIn(8)) push('mal-1-4-8', 'Malefics in the Lagna, 4th and 8th: critical within 8 days.', 'लग्न, चौथे और आठवें में पाप ग्रह: 8 दिन में संकट।', 8)
    if (malIn(1) && malIn(2)) push('mal-1-2', 'Malefics in the Lagna and 2nd: critical within a fortnight.', 'लग्न और दूसरे में पाप ग्रह: एक पक्ष में संकट।', 15)
    if (malIn(2) && malIn(8) && malIn(10)) push('mal-2-8-10', 'Malefics in the 2nd, 8th and 10th: critical within 3 days.', 'दूसरे, आठवें और दसवें में पाप ग्रह: 3 दिन में संकट।', 3)
    if (malIn(10) && malIn(7)) push('mal-10-7', 'Malefics in the 10th and the 7th (10th from the 10th): critical within 10 days.', 'दसवें और सातवें (दसवें से दसवाँ) में पाप ग्रह: 10 दिन में संकट।', 10)
    {
      const grave = (id: string, e: string, h: string) => pt.push({ id, tone: 'bad', text: L(e, h) })
      const nodes = (['Ra', 'Ke'] as GrahaId[]).map(n => G.get(n)).filter((x): x is GrahaData => !!x)
      if (ll && KENDRA.includes(house(ll))) {
        const nd = nodes.filter(n => near(ll, n))
        if (nd.length) grave('d-ll-node', `Grave sign: Lagna lord ${N(ll.id, lang)} in a kendra in close contact with ${nd.map(x => N(x.id, lang)).join(', ')}.`, `गंभीर संकेत: केंद्र में लग्नेश ${N(ll.id, lang)} का ${nd.map(x => N(x.id, lang)).join(', ')} से निकट संबंध।`)
      }
      const l12 = gl(12)
      if (mo && l12 && l12.id !== 'Mo' && l12.isRetro && !KENDRA.includes(house(mo)) && KENDRA.includes(house(l12)) && near(mo, l12)?.applying) grave('d-mo-12l', `Grave sign: the Moon, outside the kendras, applies to the retrograde 12th lord ${N(l12.id, lang)} in a kendra.`, `गंभीर संकेत: केंद्र से बाहर चंद्र का केंद्र में वक्री द्वादशेश ${N(l12.id, lang)} से इत्थशाल।`)
      const l7 = gl(7)
      if (ll && l7 && ll.id !== l7.id && ll.rashi === nth(l7.rashi, 4)) grave('d-ll-4-7l', `Grave sign: Lagna lord ${N(ll.id, lang)} is 4th from the 7th lord ${N(l7.id, lang)}.`, `गंभीर संकेत: लग्नेश ${N(ll.id, lang)} सप्तमेश ${N(l7.id, lang)} से चौथे।`)
      const l8 = gl(8)
      if (ll && l8 && ll.id !== l8.id && strength(ll) < strength(l8)) grave('d-ll-weak', `Grave sign: Lagna lord ${N(ll.id, lang)} is weaker than the 8th lord ${N(l8.id, lang)}.`, `गंभीर संकेत: लग्नेश ${N(ll.id, lang)} अष्टमेश ${N(l8.id, lang)} से निर्बल।`)
      if (sa?.isRetro && mo && su) {
        const onG = (x: GrahaData) => sa.rashi === x.rashi || aspects(sa, x.rashi) || !!near(sa, x)
        if ((sa.rashi === asc || aspects(sa, asc)) && onG(mo) && onG(su)) grave('d-sa-retro', 'Grave sign: the Lagna, Moon and Sun all under retrograde Saturn.', 'गंभीर संकेत: लग्न, चंद्र और सूर्य तीनों वक्री शनि के प्रभाव में।')
      }
      const rk = mo ? nine.filter(x => x.isRetro && x.id !== 'Ra' && x.id !== 'Ke' && x.id !== 'Mo' && KENDRA.includes(house(x)) && near(mo, x)?.applying) : []
      if (rk.length) grave('d-retro-kendra-mo', `Grave sign: retrograde ${rk.map(x => N(x.id, lang)).join(', ')} in a kendra in ithsala with the Moon.`, `गंभीर संकेत: केंद्र में वक्री ${rk.map(x => N(x.id, lang)).join(', ')} का चंद्र से इत्थशाल।`)
    }
    if (pt.length) pt.push({ id: 'counsel', tone: 'neutral', text: L('Classical "death" timings: read them as critical periods needing care, only for a patient\'s query, never as an announcement.', 'शास्त्रीय "मृत्यु" समय: इन्हें सावधानी के संकट काल के रूप में पढ़ें, केवल रोगी के प्रश्न में, कभी घोषणा के रूप में नहीं।') })
  }
  // Rain
  {
    const rn = group('rain', t('Rain', 'वर्षा'))
    const wb = nine.filter(x => isBen(x) && [1, 2, 3, 4, 7, 10].includes(house(x)) && WATERY.has(x.rashi))
    if (wb.length && c.paksha === 'shukla') { rn.push({ id: 'ben-water', tone: 'good', text: L(`Benefics (${wb.map(x => N(x.id, lang)).join(', ')}) in watery signs in 1, 2, 3, 4, 7 or 10 in the bright half: rain.`, `शुक्ल पक्ष में 1, 2, 3, 4, 7 या 10 में जल राशि में शुभ ग्रह (${wb.map(x => N(x.id, lang)).join(', ')}): वर्षा।`) }); win('rain-ben', 'combination', L('Rain shown', 'वर्षा का संकेत'), 0) }
    if (mo && house(mo) === 1 && WATERY.has(mo.rashi)) { rn.push({ id: 'mo-water', tone: 'good', text: L('The Moon in a watery sign in the Lagna: rain.', 'लग्न में जल राशि का चंद्र: वर्षा।') }); win('rain-mo', 'combination', L('Rain shown', 'वर्षा का संकेत'), 0) }
    if (ve && sa && su && mo) {
      const pairs: Array<[boolean, string, string]> = [
        [ve.rashi === nth(su.rashi, 7) && sa.rashi === nth(mo.rashi, 7), 'Venus 7th from the Sun and Saturn 7th from the Moon', 'शुक्र सूर्य से सातवें और शनि चंद्र से सातवें'],
        [house(ve) === 4 && house(sa) === 8, 'Venus in the 4th and Saturn in the 8th', 'शुक्र चौथे और शनि आठवें'],
        [house(ve) === 2 && house(sa) === 3, 'Venus in the 2nd and Saturn in the 3rd', 'शुक्र दूसरे और शनि तीसरे'],
      ]
      for (const [ok, e, h] of pairs) if (ok) rn.push({ id: 'advent', tone: 'good', text: L(`${e}: the rainy season sets in.`, `${h}: वर्षा ऋतु का आरंभ।`) })
    }
  }
  // Lost property
  {
    const ls = group('lost', t('Recovery of lost property', 'खोई वस्तु की प्राप्ति'))
    const push = (id: string, tone: TimingTone, e: string, h: string, w: string) => { ls.push({ id, tone, text: L(e, h) }); win(`lost-${id}`, 'combination', w) }
    if (elong > 165 && elong < 195 && riseOf(asc) === 'shirsho' && onSign(asc).some(isBen)) push('full-moon', 'good', 'Full Moon, a shirshodaya Lagna under benefics: recovered soon.', 'पूर्ण चंद्र, शुभ प्रभाव में शीर्षोदय लग्न: शीघ्र प्राप्ति।', L('Lost article: soon', 'खोई वस्तु: शीघ्र'))
    const b11 = inH(11).filter(x => isBen(x) && strength(x) > 0)
    if (b11.length) push('ben-11', 'good', `Strong benefic ${b11.map(x => N(x.id, lang)).join(', ')} in the 11th: recovered soon.`, `ग्यारहवें में बली शुभ ${b11.map(x => N(x.id, lang)).join(', ')}: शीघ्र प्राप्ति।`, L('Lost article: soon', 'खोई वस्तु: शीघ्र'))
    const b235 = nine.filter(x => isBen(x) && [2, 3, 5].includes(house(x)))
    if (b235.length) push('ben-235', 'good', `Benefics in the 2nd, 3rd or 5th (${b235.map(x => N(x.id, lang)).join(', ')}): recovered soon.`, `दूसरे, तीसरे या पाँचवें में शुभ ग्रह (${b235.map(x => N(x.id, lang)).join(', ')}): शीघ्र प्राप्ति।`, L('Lost article: soon', 'खोई वस्तु: शीघ्र'))
    if (mobilityOf(asc) === 'dual') push('dual', 'mixed', 'Dual sign rising: after a long time.', 'द्विस्वभाव लग्न: लंबे समय बाद।', L('Lost article: after a long time', 'खोई वस्तु: लंबे समय बाद'))
  }
  // Return of a person
  {
    const rt = group('return', t('Return of a person', 'व्यक्ति की वापसी'))
    const push = (id: string, tone: TimingTone, e: string, h: string, w?: string, days?: number) => { rt.push({ id, tone, text: L(e, h) }); if (w) win(`return-${id}`, 'combination', w, days) }
    for (const x of inH(4)) push(`in4-${x.id}`, 'neutral', `${N(x.id, lang)} has gone ${dm(x.degree)} into the 4th: about ${Math.round(x.degree)} days.`, `${N(x.id, lang)} चौथे में ${dm(x.degree)} आगे: लगभग ${Math.round(x.degree)} दिन।`, L(`Return: about ${Math.round(x.degree)} days (${N(x.id, lang)} in the 4th)`, `वापसी: लगभग ${Math.round(x.degree)} दिन (${N(x.id, lang)} चौथे में)`), Math.round(x.degree))
    for (const x of inH(3).filter(y => y.id !== 'Ra' && y.id !== 'Ke' && !y.isRetro)) { const d = Math.round(30 - x.degree); push(`to4-${x.id}`, 'neutral', `${N(x.id, lang)} needs ${dm(30 - x.degree)} to reach the 4th: about ${d} days.`, `${N(x.id, lang)} को चौथे तक ${dm(30 - x.degree)} चाहिए: लगभग ${d} दिन।`, L(`Return: about ${d} days (${N(x.id, lang)} to the 4th)`, `वापसी: लगभग ${d} दिन (${N(x.id, lang)} चौथे तक)`), d) }
    {
      const best = [...nine].filter(x => x.id !== 'Ra' && x.id !== 'Ke').sort((a, b) => strength(b) - strength(a))[0]
      if (best) {
        const nv = c.d9?.[best.id] ?? navamshaSign(best.lonSidereal)
        const mult = { movable: 1, fixed: 2, dual: 3 }[mobilityOf(nv)]
        const months = house(best) * mult
        push('strongest', 'neutral', `Strongest planet ${N(best.id, lang)} in the ${hName(house(best))} house, in a ${mobilityOf(nv)} navamsha (${S(nv, lang)}): ${house(best)}${mult > 1 ? ` × ${mult}` : ''} = ${months} months.`, `सबसे बली ${N(best.id, lang)} ${house(best)}वें भाव में, ${mobilityOf(nv) === 'movable' ? 'चर' : mobilityOf(nv) === 'fixed' ? 'स्थिर' : 'द्विस्वभाव'} नवांश (${S(nv, lang)}) में: ${house(best)}${mult > 1 ? ` × ${mult}` : ''} = ${months} महीने।`, L(`Return: ${months} months (strongest planet)`, `वापसी: ${months} महीने (सबसे बली ग्रह)`), months * 30)
      }
    }
    const l7 = gl(7)
    if (l7 && l7.id !== 'Su' && l7.id !== 'Mo') push('l7-retro', 'neutral', l7.isRetro ? `7th lord ${N(l7.id, lang)} is already retrograde.` : `When 7th lord ${N(l7.id, lang)} turns retrograde: the return.`, l7.isRetro ? `सप्तमेश ${N(l7.id, lang)} पहले से वक्री।` : `जब सप्तमेश ${N(l7.id, lang)} वक्री हो: वापसी।`)
    const jv = [ju, ve].filter((x): x is GrahaData => !!x)
    if (jv.some(x => [2, 3].includes(house(x)))) push('ju-ve-23', 'good', 'Jupiter or Venus in the 2nd or 3rd: soon.', 'गुरु या शुक्र दूसरे या तीसरे में: शीघ्र।', L('Return: soon', 'वापसी: शीघ्र'))
    if (nine.filter(x => x.id !== 'Ra' && x.id !== 'Ke').every(x => [2, 3, 5].includes(house(x)))) push('all-235', 'good', 'All planets in the 2nd, 3rd and 5th: early return.', 'सभी ग्रह दूसरे, तीसरे, पाँचवें में: शीघ्र वापसी।', L('Return: early', 'वापसी: शीघ्र'))
    if (jv.length === 2 && jv.every(x => [2, 3, 5].includes(house(x)))) push('ju-ve-235', 'good', 'Jupiter and Venus in the 2nd, 3rd or 5th: very soon.', 'गुरु और शुक्र दूसरे, तीसरे या पाँचवें में: बहुत शीघ्र।', L('Return: very soon', 'वापसी: बहुत शीघ्र'))
    if (ju && KENDRA.includes(house(ju)) && (inH(6).length || inH(7).length)) push('6-7-ju', 'good', 'A planet in the 6th or 7th and Jupiter in a kendra: soon.', 'छठे या सातवें में ग्रह और केंद्र में गुरु: शीघ्र।', L('Return: soon', 'वापसी: शीघ्र'))
    if (me && ve && TRIKONA.includes(house(me)) && TRIKONA.includes(house(ve))) push('me-ve-tri', 'good', 'Mercury and Venus in trikonas: quick return.', 'बुध और शुक्र त्रिकोण में: शीघ्र वापसी।', L('Return: quick', 'वापसी: शीघ्र'))
    {
      const occ = [...nine].filter(x => x.id !== 'Ra' && x.id !== 'Ke').sort((a, b) => house(a) - house(b))[0]
      if (occ) {
        const n = house(occ), days = occ.isRetro ? n : n * 12
        push('first-occupied', 'neutral', `First occupied sign from the Lagna is the ${hName(n)} (${N(occ.id, lang)}, ${occ.isRetro ? 'retrograde' : 'direct'}): ${n}${occ.isRetro ? '' : ' × 12'} = ${days} days.`, `लग्न से पहली युत राशि ${n}वीं (${N(occ.id, lang)}, ${occ.isRetro ? 'वक्री' : 'मार्गी'}): ${n}${occ.isRetro ? '' : ' × 12'} = ${days} दिन।`, L(`Return: ${days} days (first occupied sign)`, `वापसी: ${days} दिन (पहली युत राशि)`), days)
      }
    }
    if (ju && ve && house(ju) === 4 && house(ve) === 4) push('ju-ve-4', 'good', 'Jupiter and Venus in the 4th: immediate return.', 'गुरु और शुक्र चौथे में: तत्काल वापसी।', L('Return: immediate', 'वापसी: तत्काल'), 0)
    if (me && ve) {
      const from = [asc, ...(mo ? [mo.rashi] : [])]
      if (from.some(f => [nth(f, 2), nth(f, 12)].every(s => s === me.rashi || s === ve.rashi) && me.rashi !== ve.rashi)) push('me-ve-2-12', 'bad', 'Mercury and Venus in the 2nd and 12th from the Lagna or Moon: not in the near future.', 'लग्न या चंद्र से दूसरे और बारहवें में बुध और शुक्र: निकट भविष्य में नहीं।', L('Return: not in the near future', 'वापसी: निकट भविष्य में नहीं'))
    }
  }
  // Peace
  {
    const pc = group('peace', t('Peace treaty', 'संधि'))
    const biped = (g: GrahaData) => [3, 6, 7, 11].includes(g.rashi) || (g.rashi === 9 && g.degree < 15)
    const b = nine.filter(x => isBen(x) && [11, 12, 1].includes(house(x)) && biped(x))
    if (b.length) { pc.push({ id: 'biped', tone: 'good', text: L(`Benefics in the 11th, 12th or Lagna in biped signs (${b.map(x => N(x.id, lang)).join(', ')}): peace soon.`, `11, 12 या लग्न में द्विपद राशि में शुभ ग्रह (${b.map(x => N(x.id, lang)).join(', ')}): शीघ्र संधि।`) }); win('peace-biped', 'combination', L('Peace: soon', 'संधि: शीघ्र')) }
    const b410 = nine.filter(x => isBen(x) && [4, 10].includes(house(x)))
    if (b410.length) { pc.push({ id: 'ben-4-10', tone: 'good', text: L(`Benefics in the 4th or 10th (${b410.map(x => N(x.id, lang)).join(', ')}): peace soon.`, `चौथे या दसवें में शुभ ग्रह (${b410.map(x => N(x.id, lang)).join(', ')}): शीघ्र संधि।`) }); win('peace-4-10', 'combination', L('Peace: soon', 'संधि: शीघ्र')) }
  }

  // ── 2. Planet signifying the event ──
  {
    const kg = group('karyesh', t('Planet signifying the event', 'कार्य सूचक ग्रह'))
    const navNo = (lon: number) => Math.floor((norm(lon) % 30) / (30 / 9)) + 1
    const lagnaNavLord = lordOf(navamshaSign(ascLon))
    const cands: Array<{ role: T; g: GrahaData }> = []
    if (ky) cands.push({ role: t(`karyesh (${ord(kh)} lord)`, `कार्येश (${kh}वें का स्वामी)`), g: ky })
    const lnl = G.get(lagnaNavLord)
    if (lnl) cands.push({ role: t('Lagna navamsha lord', 'लग्न नवांश स्वामी'), g: lnl })
    const res = cands.map(o => ({ ...o, n: navNo(o.g.lonSidereal), per: PLANET_PERIOD[o.g.id] }))
    res.forEach((o, i) => {
      const days = o.n * o.per.days
      const isK = i === 0 && !!ky
      kg.push({ id: isK ? 'karyesh' : 'navamsha-lord', tone: 'neutral', text: L(`${P(o.role, lang)} ${N(o.g.id, lang)} is in its ${hName(o.n)} navamsha; it signifies ${P(o.per.label, lang)}: ${o.n} × that = ${spanText(days, lang)}.`, `${P(o.role, lang)} ${N(o.g.id, lang)} अपने ${o.n}वें नवांश में; यह ${P(o.per.label, lang)} दर्शाता है: ${o.n} × = ${spanText(days, lang)}।`) })
      win(isK ? 'karyesh-period' : 'navamsha-lord-period', 'karyesh', L(`${N(o.g.id, lang)} (${P(o.role, lang)}): ${spanText(days, lang)}`, `${N(o.g.id, lang)} (${P(o.role, lang)}): ${spanText(days, lang)}`), days)
    })
    if (res.length === 2 && res[0].g.id !== res[1].g.id) {
      const s0 = strength(res[0].g), s1 = strength(res[1].g)
      const pick = s0 === s1 ? null : s0 > s1 ? res[0] : res[1]
      kg.push({ id: 'stronger', tone: 'neutral', text: pick ? L(`The stronger of the two is ${N(pick.g.id, lang)}: prefer its period. The author notes this needs more testing.`, `दोनों में बली ${N(pick.g.id, lang)}: उसकी अवधि को प्राथमिकता दें। लेखक के अनुसार इसमें और परीक्षण चाहिए।`) : L('Both are equally strong: weigh the two periods together.', 'दोनों समान बली: दोनों अवधियों को साथ तौलें।') })
    }
  }

  // ── 6. Tajik model (computed before dasha so its windows come early) ──
  const tajik: TajikTiming[] = []
  {
    const tg = group('tajik', t('Tajik timing (Tables I and II)', 'ताजिक समय (तालिका I और II)'))
    const lagnaMob = mobilityOf(asc)
    const hType = (g: GrahaData) => (KENDRA.includes(house(g)) ? L('kendra', 'केंद्र') : PANAPHARA.includes(house(g)) ? L('panaphara', 'पणफर') : L('apoklima', 'आपोक्लिम'))
    const mobT = (sg: Rashi) => ({ movable: L('movable', 'चर'), fixed: L('fixed', 'स्थिर'), dual: L('dual', 'द्विस्वभाव') })[mobilityOf(sg)]
    const U: Partial<Record<TimeUnit, number>> = { D: 1, W: 7, M: 30, Y: 365 }
    const time = (role: TajikTiming['role'], a: GrahaData, b: GrahaData, k: Contact): TajikTiming => {
      const kind: TajikTiming['kind'] = k.gap < 0.1 ? 'purna' : k.applying ? 'ithsala' : 'ishraf'
      const when: TajikTiming['when'] = kind === 'purna' ? 'present' : kind === 'ithsala' ? 'future' : 'past'
      const ua = tableOne(house(a), a.rashi), ub = tableOne(house(b), b.rashi)
      const result = tableTwo(ua, ub, lagnaMob)
      const unitDays = UNIT_DAYS[result]
      const days = result === 'now' || kind === 'purna' ? 0 : unitDays != null ? k.gap * unitDays : undefined
      const signed = days == null ? undefined : when === 'past' ? -days : days
      const retro = [a, b].some(x => x.isRetro && x.id !== 'Ra' && x.id !== 'Ke')
      return { role, a: a.id, b: b.id, gap: k.gap, kind, when, withinOrb: k.withinOrb, retro, unitA: ua, unitB: ub, lagna: lagnaMob, result, ...(signed != null ? { days: signed, ...at(signed) } : {}) }
    }
    const ago = (x: TajikTiming) => (x.when === 'past' ? L(' ago', ' पहले') : '')
    const resText = (x: TajikTiming) => x.days == null ? resultLabel(x.result, lang) : x.when === 'present' ? L('now (the contact is exact)', 'अभी (संबंध सटीक)') : `${dm(x.gap)} ${L('as', 'को')} ${resultLabel(x.result, lang)} = ${spanText(x.days, lang)}${ago(x)}`
    const kindT = (x: TajikTiming) => x.kind === 'purna' ? L('a purna (exact) contact: the present', 'पूर्ण (सटीक) संबंध: वर्तमान') : x.kind === 'ithsala' ? L('an ithsala: a future event', 'इत्थशाल: भावी घटना') : L('an ishraf: a past event (sometimes a future misfortune)', 'इशराफ: बीती घटना (कभी भावी अशुभ)')
    /** The open questions and the plain Table I reading, as alternatives. */
    const alts = (x: TajikTiming): string[] => {
      const out: string[] = []
      if (x.when === 'present') return out
      const da = U[x.unitA], db = U[x.unitB]
      if (x.unitA === x.unitB && da != null) out.push(L(`Both give ${unitLabel(x.unitA, lang)}: if the Lagna should not be applied then (an open question), read ${spanText(x.gap * da, lang)}${ago(x)}.`, `दोनों ${unitLabel(x.unitA, lang)} देते हैं: यदि तब लग्न लागू न हो (खुला प्रश्न), तो ${spanText(x.gap * da, lang)}${ago(x)}।`))
      else if (da != null && db != null) out.push(L(`Table I alone: ${spanText(x.gap * da, lang)} or ${spanText(x.gap * db, lang)}${ago(x)}.`, `केवल तालिका I: ${spanText(x.gap * da, lang)} या ${spanText(x.gap * db, lang)}${ago(x)}।`))
      if (x.retro && x.days != null) out.push(L(`A retrograde planet takes part: some texts triple the time, ${spanText(x.days * 3, lang)}${ago(x)}.`, `वक्री ग्रह शामिल: कुछ ग्रंथ समय तिगुना करते हैं, ${spanText(x.days * 3, lang)}${ago(x)}।`))
      return out
    }
    const contactsOf = (x: GrahaData) => nine.filter(y => y.id !== x.id).map(y => ({ y, k: contact(x, y) })).filter((o): o is { y: GrahaData; k: Contact } => !!o.k).sort((p, q) => p.k.gap - q.k.gap)
    const roles: Array<{ role: TajikTiming['role']; g?: GrahaData; label: T }> = [
      { role: 'lagna-lord', g: ll, label: t('Lagna lord', 'लग्नेश') },
      ...(ky && ky.id !== ll?.id ? [{ role: 'karyesh' as const, g: ky, label: t(`karyesh (${ord(kh)} lord)`, `कार्येश (${kh}वें का स्वामी)`) }] : []),
    ]
    const shown = new Set<string>()
    const key = (a: GrahaId, b: GrahaId) => [a, b].sort().join('-')
    for (const r of roles) {
      if (!r.g) continue
      const list = contactsOf(r.g)
      if (!list.length) { tg.push({ id: `${r.role}-none`, tone: 'neutral', text: L(`${P(r.label, lang)} ${N(r.g.id, lang)} has no Tajik contact with any planet.`, `${P(r.label, lang)} ${N(r.g.id, lang)} का किसी ग्रह से ताजिक संबंध नहीं।`) }); continue }
      const a = r.g, b = list[0].y
      const x = time(r.role, a, b, list[0].k)
      tajik.push(x); shown.add(key(a.id, b.id))
      tg.push({ id: `${r.role}-tajik`, tone: 'neutral', text: L(
        `${P(r.label, lang)} ${N(a.id, lang)} (${dm(a.degree)}, ${hType(a)}, ${mobT(a.rashi)}: ${unitLabel(x.unitA, lang)}) is closest to ${N(b.id, lang)} (${dm(b.degree)}, ${hType(b)}, ${mobT(b.rashi)}: ${unitLabel(x.unitB, lang)}), ${dm(x.gap)} apart: ${kindT(x)}${x.withinOrb ? '' : ', beyond the usual orb'}. ${unitLabel(x.unitA, lang)} + ${unitLabel(x.unitB, lang)} with a ${mobT(asc)} Lagna gives ${resultLabel(x.result, lang)}: ${resText(x)}.`,
        `${P(r.label, lang)} ${N(a.id, lang)} (${dm(a.degree)}, ${hType(a)}, ${mobT(a.rashi)}: ${unitLabel(x.unitA, lang)}) का निकटतम ${N(b.id, lang)} (${dm(b.degree)}, ${hType(b)}, ${mobT(b.rashi)}: ${unitLabel(x.unitB, lang)}) से, ${dm(x.gap)} दूर: ${kindT(x)}${x.withinOrb ? '' : ', सामान्य दीप्तांश से बाहर'}। ${mobT(asc)} लग्न के साथ ${unitLabel(x.unitA, lang)} + ${unitLabel(x.unitB, lang)} = ${resultLabel(x.result, lang)}: ${resText(x)}।`) })
      alts(x).forEach((txt, i) => tg.push({ id: `${r.role}-alt-${i}`, tone: 'neutral', text: txt }))
      win(`tajik-${r.role}`, 'tajik', L(`Tajik, ${P(r.label, lang)} ${N(a.id, lang)} – ${N(b.id, lang)}: ${resText(x)}`, `ताजिक, ${P(r.label, lang)} ${N(a.id, lang)} – ${N(b.id, lang)}: ${resText(x)}`), x.days)
      // Further contacts within orb: each times matters of its own karakatwa and lordship.
      for (const o of list.slice(1).filter(o => o.k.withinOrb).slice(0, 2)) {
        const y = time(r.role, a, o.y, o.k); shown.add(key(a.id, o.y.id))
        tg.push({ id: `${r.role}-also-${o.y.id}`, tone: 'neutral', text: L(`Also ${N(a.id, lang)} – ${N(o.y.id, lang)} (${unitLabel(y.unitA, lang)} + ${unitLabel(y.unitB, lang)}, ${y.kind}): ${resText(y)}, for the matters ${N(o.y.id, lang)} rules or signifies.`, `साथ ही ${N(a.id, lang)} – ${N(o.y.id, lang)} (${unitLabel(y.unitA, lang)} + ${unitLabel(y.unitB, lang)}, ${y.kind === 'purna' ? 'पूर्ण' : y.kind === 'ithsala' ? 'इत्थशाल' : 'इशराफ'}): ${resText(y)}, ${N(o.y.id, lang)} के स्वामित्व और कारकत्व के विषयों के लिए।`) })
        win(`tajik-${r.role}-${o.y.id}`, 'tajik', L(`Tajik, ${N(a.id, lang)} – ${N(o.y.id, lang)}: ${resText(y)}`, `ताजिक, ${N(a.id, lang)} – ${N(o.y.id, lang)}: ${resText(y)}`), y.days)
      }
    }
    // Any two planets: the closest contacts elsewhere in the chart (within 1°).
    for (let i = 0; i < nine.length; i++) for (let j = i + 1; j < nine.length; j++) {
      const a = nine[i], b = nine[j]
      if (shown.has(key(a.id, b.id))) continue
      const k = contact(a, b)
      if (!k || k.gap > 1) continue
      const y = time('lagna-lord', a, b, k)
      const lords = (g: GrahaData) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(h => lordH(h) === g.id).join(L(', ', ', '))
      tg.push({ id: `pair-${a.id}-${b.id}`, tone: 'neutral', text: L(`${N(a.id, lang)}${lords(a) ? ` (lord of ${lords(a)})` : ''} – ${N(b.id, lang)}${lords(b) ? ` (lord of ${lords(b)})` : ''}, ${dm(k.gap)} apart: ${resText(y)}.`, `${N(a.id, lang)}${lords(a) ? ` (${lords(a)} का स्वामी)` : ''} – ${N(b.id, lang)}${lords(b) ? ` (${lords(b)} का स्वामी)` : ''}, ${dm(k.gap)} दूर: ${resText(y)}।`) })
      win(`tajik-pair-${a.id}-${b.id}`, 'tajik', L(`Tajik, ${N(a.id, lang)} – ${N(b.id, lang)}: ${resText(y)}`, `ताजिक, ${N(a.id, lang)} – ${N(b.id, lang)}: ${resText(y)}`), y.days)
    }
    tg.push({ id: 'note', tone: 'neutral', text: L('Each planet times matters of its own karaka and lordship, and a contact that is not the closest may still give its own time. When the two planets give different units, the event may come in either. The nodes are counted with a mean motion between Jupiter and Saturn, as the author does.', 'हर ग्रह अपने कारकत्व और स्वामित्व के विषयों का समय देता है, और निकटतम न होते हुए भी कोई संबंध अपना समय दे सकता है। दो ग्रह भिन्न इकाई दें तो घटना किसी में भी आ सकती है। लेखक की तरह राहु-केतु की मध्यम गति गुरु और शनि के बीच मानी गई है।') })
  }

  // ── 3. Reduced Vimshottari dasha ──
  const dasha = mo ? reducedDasha(mo.lonSidereal, c.atMs) : []
  const dashaGroup = (id: 'dasha' | 'trisphuta', title: T, list: DashaPeriod[], from: T) => {
    const dg = group(id, title)
    const now = list.find(p => p.startDay <= 0.0001 && p.endDay > 0)
    if (now) {
      const bad = [MALEFIC.has(now.maha), MALEFIC.has(now.antar)].filter(Boolean).length
      dg.push({ id: 'now', tone: bad === 2 ? 'bad' : bad ? 'mixed' : 'good', text: L(`From ${P(from, lang)}: at the query the ${N(now.maha, lang)}–${N(now.antar, lang)} period runs for ${spanText(now.endDay, lang)} more.`, `${P(from, lang)} से: प्रश्न के समय ${N(now.maha, lang)}–${N(now.antar, lang)} अवधि ${spanText(now.endDay, lang)} और चलेगी।`) })
    }
    for (const g of [ll, ky].filter((x, i, a): x is GrahaData => !!x && a.findIndex(y => y?.id === x.id) === i)) {
      const next = list.find(p => p.startDay > 0.0001 && (p.maha === g.id && p.antar === g.id))
      const nextM = list.find(p => p.startDay > 0.0001 && p.maha === g.id)
      const pick = next ?? nextM
      if (pick) {
        const role = g.id === ll?.id ? L('Lagna lord', 'लग्नेश') : L('karyesh', 'कार्येश')
        dg.push({ id: `next-${g.id}`, tone: 'neutral', text: L(`${role} ${N(g.id, lang)}'s ${next ? 'own sub-period' : 'period'} begins in ${spanText(pick.startDay, lang)}: a likely time.`, `${role} ${N(g.id, lang)} की ${next ? 'स्वयं की अंतर्दशा' : 'दशा'} ${spanText(pick.startDay, lang)} में आरंभ: संभावित समय।`) })
        win(`${id}-${g.id}`, id, L(`${id === 'dasha' ? 'Reduced dasha' : 'Trisphuta dasha'}: ${N(pick.maha, lang)}–${N(pick.antar, lang)} (${role})`, `${id === 'dasha' ? 'लघु दशा' : 'त्रिस्फुट दशा'}: ${N(pick.maha, lang)}–${N(pick.antar, lang)} (${role})`), pick.startDay)
      }
    }
    return dg
  }
  if (mo) dashaGroup('dasha', t('Reduced Vimshottari dasha (one year)', 'लघु विंशोत्तरी दशा (एक वर्ष)'), dasha, t('the Moon', 'चंद्र'))

  // ── 4. Trisphuta dasha ──
  let trisphuta: DashaPeriod[] | undefined
  if (mo && c.mandiLon != null) {
    const tsLon = norm(ascLon + mo.lonSidereal + c.mandiLon)
    trisphuta = reducedDasha(tsLon, c.atMs)
    const dg = dashaGroup('trisphuta', t('Trisphuta dasha', 'त्रिस्फुट दशा'), trisphuta, t('the trisphuta', 'त्रिस्फुट'))
    dg.unshift({ id: 'lon', tone: 'neutral', text: L(`Trisphuta (Lagna + Moon + Mandi) = ${S((Math.floor(tsLon / 30) + 1) as Rashi, lang)} ${dm(tsLon % 30)}, in the star of ${N(nakshatraLord(Math.floor(tsLon / NAK)), lang)}.`, `त्रिस्फुट (लग्न + चंद्र + मांदी) = ${S((Math.floor(tsLon / 30) + 1) as Rashi, lang)} ${dm(tsLon % 30)}, ${N(nakshatraLord(Math.floor(tsLon / NAK)), lang)} के नक्षत्र में।`) })
  }

  // ── 5. Transits ──
  {
    const tr = group('transit', t('Transits', 'गोचर'))
    if (mo) {
      const v = mo.speed > 0 ? mo.speed : MEAN.Mo
      const daysTo = (lon: number) => norm(lon - mo.lonSidereal) / v
      const sinceLon = (lon: number) => norm(mo.lonSidereal - lon) / v
      const push = (id: string, e: string, h: string, w: string, days: number) => { tr.push({ id, tone: 'neutral', text: L(e, h) }); win(id, 'transit', w, days) }
      const lagnaStart = (asc - 1) * 30
      if (mo.rashi !== asc) { const d = daysTo(lagnaStart); push('mo-lagna', `The Moon enters the Lagna (${S(asc, lang)}) in ${spanText(d, lang)}.`, `चंद्र ${spanText(d, lang)} में लग्न (${S(asc, lang)}) में आता है।`, L('Moon enters the Lagna', 'चंद्र लग्न में'), d) }
      if (ll && ll.id !== 'Mo') { const d = daysTo(ll.lonSidereal); push('mo-ll', `The Moon reaches the Lagna lord ${N(ll.id, lang)} in ${spanText(d, lang)}.`, `चंद्र ${spanText(d, lang)} में लग्नेश ${N(ll.id, lang)} पर पहुँचता है।`, L(`Moon over the Lagna lord ${N(ll.id, lang)}`, `चंद्र लग्नेश ${N(ll.id, lang)} पर`), d) }
      if (kh !== 1) {
        if (mo.rashi !== karyaSign) { const d = daysTo((karyaSign - 1) * 30); push('mo-karya', `The Moon enters the karya bhava (${hName(kh)}, ${S(karyaSign, lang)}) in ${spanText(d, lang)}.`, `चंद्र ${spanText(d, lang)} में कार्य भाव (${kh}वाँ, ${S(karyaSign, lang)}) में आता है।`, L(`Moon enters the ${hName(kh)} house`, `चंद्र ${kh}वें भाव में`), d) }
        if (ky && ky.id !== 'Mo' && ky.id !== ll?.id) { const d = daysTo(ky.lonSidereal); push('mo-karyesh', `The Moon reaches the karyesh ${N(ky.id, lang)} in ${spanText(d, lang)}.`, `चंद्र ${spanText(d, lang)} में कार्येश ${N(ky.id, lang)} पर पहुँचता है।`, L(`Moon over the karyesh ${N(ky.id, lang)}`, `चंद्र कार्येश ${N(ky.id, lang)} पर`), d) }
      }
      const s4 = nth(asc, 4)
      if (mo.rashi !== s4) { const d = daysTo((s4 - 1) * 30); push('mo-4', `The Moon reaches the 4th (${S(s4, lang)}) in ${spanText(d, lang)}: return of a missing person; with an early cure, the end of an illness.`, `चंद्र ${spanText(d, lang)} में चौथे (${S(s4, lang)}) में: खोए व्यक्ति की वापसी; शीघ्र आरोग्य के योग हों तो रोग का अंत।`, L('Moon reaches the 4th', 'चंद्र चौथे में'), d) }
      const l4 = gl(4)
      if (l4 && l4.id !== 'Mo') { const d = daysTo(l4.lonSidereal); push('mo-4l', `The Moon reaches the 4th lord ${N(l4.id, lang)} in ${spanText(d, lang)}: the end of an illness, if a cure is shown.`, `चंद्र ${spanText(d, lang)} में चतुर्थेश ${N(l4.id, lang)} पर: आरोग्य के योग हों तो रोग का अंत।`, L(`Moon over the 4th lord ${N(l4.id, lang)}`, `चंद्र चतुर्थेश ${N(l4.id, lang)} पर`), d) }
      const l6 = gl(6)
      if (l6 && l6.id !== 'Mo') { const d = sinceLon(l6.lonSidereal); if (d <= 27.5) push('mo-6l-past', `The Moon crossed the 6th lord ${N(l6.id, lang)} ${spanText(d, lang)} ago: when an illness would have begun.`, `चंद्र ${spanText(d, lang)} पहले षष्ठेश ${N(l6.id, lang)} पर था: रोग का संभावित आरंभ।`, L(`Moon crossed the 6th lord ${N(l6.id, lang)} (onset)`, `चंद्र षष्ठेश ${N(l6.id, lang)} पर (आरंभ)`), -d) }
    }
    const reach = (g: GrahaData | undefined, sign: Rashi, id: string, role: T, what: T) => {
      if (!g || g.rashi === sign) return
      const v = g.speed > 0 ? g.speed : null
      if (!v) { tr.push({ id, tone: 'neutral', text: L(`${P(role, lang)} ${N(g.id, lang)} is retrograde: it reaches ${P(what, lang)} only after turning direct.`, `${P(role, lang)} ${N(g.id, lang)} वक्री: मार्गी होने के बाद ही ${P(what, lang)} में पहुँचेगा।`) }); return }
      const d = norm((sign - 1) * 30 - g.lonSidereal) / v
      if (d > 3 * 365) return
      tr.push({ id, tone: 'neutral', text: L(`${P(role, lang)} ${N(g.id, lang)} reaches ${P(what, lang)} in about ${spanText(d, lang)} at its present speed: the time the matter fructifies.`, `${P(role, lang)} ${N(g.id, lang)} वर्तमान गति से लगभग ${spanText(d, lang)} में ${P(what, lang)} में पहुँचता है: कार्य सिद्धि का समय।`) })
      win(id, 'transit', L(`${P(role, lang)} ${N(g.id, lang)} reaches ${P(what, lang)}`, `${P(role, lang)} ${N(g.id, lang)} ${P(what, lang)} में`), d)
    }
    reach(ll, asc, 'll-lagna', t('Lagna lord', 'लग्नेश'), t('the Lagna', 'लग्न'))
    if (kh !== 1 && ky) reach(ky, karyaSign, 'karyesh-karya', t('Karyesh', 'कार्येश'), t(`the ${ord(kh)} house`, `${kh}वें भाव`))
    for (const g of nine.filter(x => x.id !== 'Mo' && x.id !== 'Ra' && x.id !== 'Ke' && x.degree < 3 && x.speed > 0)) {
      const d = (30 - g.degree) / g.speed
      tr.push({ id: `fresh-${g.id}`, tone: 'mixed', text: L(`${N(g.id, lang)} has just entered ${S(g.rashi, lang)} (${dm(g.degree)}): whatever it causes here lasts while it stays, about ${spanText(d, lang)}.`, `${N(g.id, lang)} अभी ${S(g.rashi, lang)} में आया (${dm(g.degree)}): यहाँ इसका प्रभाव इसके रहने तक, लगभग ${spanText(d, lang)}।`) })
    }
    if (sa) tr.push({ id: 'saturn', tone: 'neutral', text: L(`Saturn transits the ${hName(house(sa))} house: its matters are in focus.`, `शनि ${house(sa)}वें भाव में गोचर: उसके विषय केंद्र में।`) })
    tr.push({ id: 'method', tone: 'neutral', text: L('Find a broad band with the other methods, then pin it by the Moon over the Lagna, its lord, the karyesh or the karya bhava. Look at transits before, during and after the query.', 'अन्य विधियों से मोटा समय निकालें, फिर लग्न, लग्नेश, कार्येश या कार्य भाव पर चंद्र से सटीक करें। प्रश्न से पहले, दौरान और बाद के गोचर देखें।') })
  }

  windows.sort((a, b) => {
    const pa = a.days == null ? 1e9 : a.days < -0.02 ? 1e10 - a.days : a.days
    const pb = b.days == null ? 1e9 : b.days < -0.02 ? 1e10 - b.days : b.days
    return pa - pb
  })
  return { groups, karyesh, karyaHouse: kh, tajik, dasha, ...(trisphuta ? { trisphuta } : {}), windows }
}

// ── Reference ─────────────────────────────────────────────────

export interface TimingSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'methods', title: t('Six ways to time an event', 'घटना के समय की छह विधियाँ'),
    points: [
      t('Planetary combinations that carry a time; the planet signifying the event; the reduced Vimshottari dasha; the trisphuta dasha; transits; and the Tajik model. Timing is the hardest part of prashna: use several methods and look for agreement.', 'समय बताने वाले ग्रह योग; कार्य सूचक ग्रह; लघु विंशोत्तरी दशा; त्रिस्फुट दशा; गोचर; और ताजिक विधि। समय प्रश्न का सबसे कठिन भाग है: कई विधियाँ अपनाएँ और सहमति देखें।'),
      t('A prashna looks about a year ahead; beyond that, use the birth chart.', 'प्रश्न लगभग एक वर्ष आगे देखता है; उससे आगे जन्म कुंडली देखें।'),
    ],
  },
  {
    id: 'planet-period', title: t('Period signified by each planet', 'प्रत्येक ग्रह की अवधि'),
    rows: (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as GrahaId[]).map(g => ({ term: t(GRAHA_NAMES[g] ?? g, GRAHA_HI[g] ?? g), text: PLANET_PERIOD[g].label })),
    points: [
      t('Multiply by the navamsha the karyesh (or the Lagna navamsha lord) occupies in its sign: Jupiter in its 4th navamsha gives 4 months; Mercury in its 6th, 12 months. Prefer the stronger of the two.', 'कार्येश (या लग्न नवांश स्वामी) अपनी राशि के जिस नवांश में हो उससे गुणा करें: गुरु चौथे नवांश में 4 महीने; बुध छठे में 12 महीने। दोनों में बली को प्राथमिकता दें।'),
    ],
  },
  {
    id: 'dasha', title: t('Reduced and trisphuta dashas', 'लघु और त्रिस्फुट दशा'),
    rows: VIM_ORDER.map(g => ({ term: t(GRAHA_NAMES[g] ?? g, GRAHA_HI[g] ?? g), text: t(`${VIM_YEARS[g]} years → ${VIM_YEARS[g] * 3} days`, `${VIM_YEARS[g]} वर्ष → ${VIM_YEARS[g] * 3} दिन`) })),
    points: [
      t('120 years become one year of 360 days: each planet\'s years × 3 days, in Vimshottari order, sub-periods in proportion. The balance comes from the Moon\'s star; the part already passed closes the year.', '120 वर्ष 360 दिन का एक वर्ष बनते हैं: प्रत्येक ग्रह के वर्ष × 3 दिन, विंशोत्तरी क्रम में, अंतर्दशाएँ अनुपात में। शेष चंद्र नक्षत्र से; बीता भाग वर्ष के अंत में आता है।'),
      t('Trisphuta dasha: the same periods, with the balance from Lagna + Moon + Mandi.', 'त्रिस्फुट दशा: वही अवधियाँ, शेष लग्न + चंद्र + मांदी से।'),
    ],
  },
  {
    id: 'dasha-table', title: t('Reduced dasha: every sub-period', 'लघु दशा: प्रत्येक अंतर्दशा'),
    rows: VIM_ORDER.map(m => {
      const a0 = VIM_ORDER.indexOf(m)
      const parts = VIM_ORDER.map((_, j) => VIM_ORDER[(a0 + j) % 9]).map(a => {
        const d = VIM_YEARS[m] * 3 * VIM_YEARS[a] / 120
        let dd = Math.floor(d), hh = Math.round((d - dd) * 24)
        if (hh === 24) { dd += 1; hh = 0 }
        return { a, dd, hh }
      })
      return {
        term: t(`${GRAHA_NAMES[m] ?? m} (${VIM_YEARS[m] * 3} days)`, `${GRAHA_HI[m] ?? m} (${VIM_YEARS[m] * 3} दिन)`),
        text: t(parts.map(p => `${GRAHA_NAMES[p.a] ?? p.a} ${p.dd}d ${String(p.hh).padStart(2, '0')}h`).join(' · '), parts.map(p => `${GRAHA_HI[p.a] ?? p.a} ${p.dd} दि ${String(p.hh).padStart(2, '0')} घं`).join(' · ')),
      }
    }),
  },
  {
    id: 'grave', title: t('Grave indicators (patient)', 'गंभीर संकेत (रोगी)'),
    points: [
      t('From the chapter\'s first case: the Lagna lord in a kendra in close contact with Rahu or Ketu; the Moon outside the kendras applying to a retrograde 12th lord in a kendra; the Lagna lord 4th from the 7th lord; the Lagna lord weaker than the 8th lord; the Lagna, Moon and Sun all under retrograde Saturn; a retrograde planet in a kendra applying to the Moon.', 'अध्याय के पहले उदाहरण से: केंद्र में लग्नेश का राहु या केतु से निकट संबंध; केंद्र से बाहर चंद्र का केंद्र में वक्री द्वादशेश से इत्थशाल; लग्नेश सप्तमेश से चौथे; लग्नेश अष्टमेश से निर्बल; लग्न, चंद्र और सूर्य तीनों वक्री शनि के प्रभाव में; केंद्र में वक्री ग्रह का चंद्र से इत्थशाल।'),
      t('These describe a critical illness. Use them only for a patient, weigh them with the rest of the chart, and never announce a death.', 'ये गंभीर रोग दर्शाते हैं। केवल रोगी के लिए, शेष कुंडली के साथ तौलकर प्रयोग करें, और कभी मृत्यु की घोषणा न करें।'),
      t('Onset and recovery in that case: illness began when the Moon crossed the 6th lord, two days before; recovery needed the Moon to reach the far-off 4th lord. The reduced dasha of the afflicted 12th lord Saturn was running.', 'उस उदाहरण में आरंभ और आरोग्य: रोग दो दिन पहले चंद्र के षष्ठेश पर आने से आरंभ हुआ; आरोग्य के लिए चंद्र को दूर स्थित चतुर्थेश तक पहुँचना था। पीड़ित द्वादशेश शनि की लघु दशा चल रही थी।'),
    ],
  },
  {
    id: 'transit', title: t('Transit rules', 'गोचर नियम'),
    points: [
      t('The Lagna lord or karyesh over the Lagna or karya bhava: the event ripens. The 7th lord turning retrograde, or the Moon reaching the 4th: a missing person returns.', 'लग्नेश या कार्येश का लग्न या कार्य भाव पर गोचर: घटना पकती है। सप्तमेश का वक्री होना, या चंद्र का चौथे में आना: खोया व्यक्ति लौटता है।'),
      t('Illness began when the Moon crossed the 6th lord; it ends when the Moon crosses the 4th or its lord, if a cure is shown.', 'रोग तब आरंभ हुआ जब चंद्र षष्ठेश पर था; आरोग्य के योग हों तो चंद्र के चौथे या चतुर्थेश पर आने पर समाप्त।'),
      t('A planet fresh in a sign that causes trouble keeps it up while it stays there. Saturn brings its house into focus. Always pin the time by the Moon.', 'राशि में नया आया ग्रह जो कष्ट दे, वह वहाँ रहने तक बना रहता है। शनि अपने भाव को केंद्र में लाता है। समय सदा चंद्र से सटीक करें।'),
    ],
  },
  {
    id: 'table-one', title: t('Tajik Table I: house × sign', 'ताजिक तालिका I: भाव × राशि'),
    rows: [
      { term: t('Kendra', 'केंद्र'), text: t('movable days · fixed weeks · dual months', 'चर दिन · स्थिर सप्ताह · द्विस्वभाव महीने') },
      { term: t('Panaphara', 'पणफर'), text: t('movable weeks · fixed months · dual years', 'चर सप्ताह · स्थिर महीने · द्विस्वभाव वर्ष') },
      { term: t('Apoklima', 'आपोक्लिम'), text: t('movable months · fixed years · dual inordinate delay', 'चर महीने · स्थिर वर्ष · द्विस्वभाव अत्यधिक विलंब') },
    ],
    points: [
      t('Take the closest Tajik contact of the Lagna lord, and of the karyesh, with any planet. An ishraf is past, an exact contact present, an ithsala future. Read each planet\'s unit from its house and sign; the degrees between them count that many units (1° = 1 unit).', 'लग्नेश और कार्येश का किसी भी ग्रह से निकटतम ताजिक संबंध लें। इशराफ बीता, सटीक संबंध वर्तमान, इत्थशाल भावी। प्रत्येक ग्रह की इकाई उसके भाव और राशि से; उनके बीच के अंश उतनी इकाइयाँ (1° = 1 इकाई)।'),
    ],
  },
  {
    id: 'table-two', title: t('Tajik Table II: two planets × Lagna', 'ताजिक तालिका II: दो ग्रह × लग्न'),
    rows: Object.entries(TABLE_TWO).map(([k, v]) => ({
      term: t(k.split('').join(' + '), k.split('').map(u => ({ D: 'दि', W: 'स', M: 'म', Y: 'व' })[u] ?? u).join(' + ')),
      text: t(`movable ${RESULT_T[v[0]].en} · dual ${RESULT_T[v[1]].en} · fixed ${RESULT_T[v[2]].en}`, `चर ${RESULT_T[v[0]].hi} · द्विस्वभाव ${RESULT_T[v[1]].hi} · स्थिर ${RESULT_T[v[2]].hi}`),
    })),
    points: [
      t('D, W, M, Y are days, weeks, months, years. Here a fixed Lagna gives a longer time than a dual one, the reverse of Table I: the author\'s finding, still under research, along with whether to apply it when both planets give the same unit and whether a retrograde planet triples the time.', 'D, W, M, Y अर्थात् दिन, सप्ताह, महीने, वर्ष। यहाँ स्थिर लग्न द्विस्वभाव से लंबा समय देता है, तालिका I के उलट: लेखक की खोज, अभी शोधाधीन, साथ ही यह कि दोनों ग्रह एक इकाई दें तो लागू करें या नहीं, और वक्री ग्रह समय तिगुना करता है या नहीं।'),
    ],
  },
  {
    id: 'examples', title: t('The chapter\'s examples', 'अध्याय के उदाहरण'),
    points: [
      t('Lagna lord Mars in the 10th (kendra, movable: days) and 10th lord Saturn in the 8th (panaphara, fixed: months), 3° apart, movable Lagna: days + months gives weeks, so about 3 weeks.', 'लग्नेश मंगल दसवें (केंद्र, चर: दिन) और दशमेश शनि आठवें (पणफर, स्थिर: महीने), 3° दूर, चर लग्न: दिन + महीने = सप्ताह, अतः लगभग 3 सप्ताह।'),
      t('A patient: Lagna lord Jupiter and 7th lord Mercury both at 16°41′ in dual kendras, dual Lagna: no gap, so now. He went into a coma within the hour.', 'एक रोगी: लग्नेश गुरु और सप्तमेश बुध दोनों 16°41′ पर द्विस्वभाव केंद्रों में, द्विस्वभाव लग्न: कोई अंतर नहीं, अतः अभी। एक घंटे में वह अचेत हुए।'),
      t('Heart ailment: Jupiter 22°43′ separating from Ketu 22°04′, both dual kendras (months), dual Lagna: 0°39′ of a month, about 20 days ago, as confirmed.', 'हृदय रोग: गुरु 22°43′ केतु 22°04′ से अलग होता, दोनों द्विस्वभाव केंद्र (महीने), द्विस्वभाव लग्न: 0°39′ महीना, लगभग 20 दिन पहले, जैसा पुष्ट हुआ।'),
      t('A missing boy: 8th lord Moon 26°59′ (apoklima, fixed: years) separating from Jupiter 16°04′ (kendra, dual: months), dual Lagna: years, 10°55′ = about 10 years 11 months ago, when he ran away.', 'खोया बालक: अष्टमेश चंद्र 26°59′ (आपोक्लिम, स्थिर: वर्ष) गुरु 16°04′ (केंद्र, द्विस्वभाव: महीने) से अलग होता, द्विस्वभाव लग्न: वर्ष, 10°55′ = लगभग 10 वर्ष 11 महीने पहले, जब वह भागा।'),
    ],
  },
]

export function timingSections(lang: EngineLang = 'en'): TimingSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
