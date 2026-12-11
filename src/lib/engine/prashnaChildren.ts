// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaChildren.ts
//  Santāna praśna: children, from the book chapter "Children" (ch. 11,
//  pp. 287–307, docs/research/prashna-children-extract.md). Reads the cast
//  chart for: promise of progeny, when conception comes, pregnancy or not,
//  the sex of the child (and daughters), early or delayed children, twins,
//  the number of children, the parents and the child at delivery, healthy
//  children, attendants at the birth, troubles in pregnancy, the mode and
//  time of delivery, denial, adoption, difficulties, curses, and the
//  causes of infertility in either partner (beeja and kshetra sphuta).
//  Every rule is a pointer; the verdicts are tallies. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, tajikaLink } from './tajika'
import { mookStrength, nakshatraLord } from './prashnaMook'
import { navamshaSign } from './prashnaTheft'
import { isNocturnal, mobilityOf, riseOf } from './prashnaPrinciples'
import { calcArudha } from './arudhas'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type ChildrenTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface ChildrenItem { id: string; text: string; tone?: ChildrenTone }
export type ChildrenGroupId =
  | 'promise' | 'conceive' | 'pregnancy' | 'sex' | 'pace' | 'twins' | 'number' | 'parents' | 'childLoss'
  | 'healthy' | 'attendants' | 'troubles' | 'delivery' | 'timing' | 'denial' | 'adoption' | 'difficulty'
  | 'curses' | 'infertility' | 'saptamsha'
export interface ChildrenGroup { id: ChildrenGroupId; title: string; items: ChildrenItem[] }

export interface ChildrenChart {
  ascRashi: Rashi
  /** Sidereal ascendant, 0–360. */
  ascDegree: number
  grahas: GrahaData[]
  /** Navamsha sign of each planet. */
  d9?: Partial<Record<GrahaId, Rashi>>
  /** Saptamsha (D7) sign of each planet, and the D7 Lagna. */
  d7?: Partial<Record<GrahaId, Rashi>>
  d7Asc?: Rashi
  /** Asked between sunrise and sunset. */
  isDay?: boolean
  /** Asked after midday (between solar noon and sunset, or at night). */
  afterNoon?: boolean
  /** Lunar fortnight and tithi (1–30) at the query. */
  paksha?: 'shukla' | 'krishna'
  tithi?: number
  /** Lord of the planetary hora running at the query. */
  horaLord?: GrahaId
  /** Sidereal longitude of Mandi. */
  mandiLon?: number
  /** Who asks: the man (beeja sphuta) or the woman (kshetra sphuta). */
  querist?: 'male' | 'female'
  /** The astrologer's breath at the query. */
  breath?: 'left' | 'right'
}

export type ChildSex = 'male' | 'female' | 'unclear'

export interface ChildrenReading {
  groups: ChildrenGroup[]
  /** Promise of progeny, by tally. */
  promise: { verdict: 'promised' | 'doubtful' | 'denied'; for: number; against: number }
  /** Signs of a present pregnancy against the chapter's no-pregnancy rules. */
  pregnancy: { verdict: 'indicated' | 'mixed' | 'not-indicated'; signs: number; against: number }
  /** Sex of the child: the 5th lord first, then the 5th house, then Saturn, then the majority. */
  sex: { verdict: ChildSex; by: 'fifth-lord' | 'fifth-house' | 'saturn' | 'majority' | 'none'; male: number; female: number }
  /** Early or delayed gain of a child. */
  pace: 'early' | 'delayed' | 'open'
  /** The child and mother through the pregnancy, by tally. */
  safety: { verdict: 'safe' | 'mixed' | 'risky'; for: number; against: number }
  /** Combinations for death of a parent or of the child. Never alone. */
  grave: number
  twins: boolean
  /** Beeja (Jupiter + Sun + Venus) and kshetra (Jupiter + Moon + Mars) sphutas. */
  beeja?: { lon: number; sign: Rashi; strong: boolean }
  kshetra?: { lon: number; sign: Rashi; strong: boolean }
  /** Age of the pregnancy in months by Venus, and by the Lagna's navamshas. */
  months?: { venus: number; lagna: number; remaining: number }
}

// ── Basic tables ──────────────────────────────────────────────

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const MALE = new Set<GrahaId>(['Su', 'Ma', 'Ju'])
const FEMALE = new Set<GrahaId>(['Mo', 'Ve'])
const KENDRA = [1, 4, 7, 10]
const GOOD_HOUSE = [1, 2, 4, 5, 7, 9, 10, 11]
const APOKLIMA = [3, 6, 9, 12]
const DUSTHANA = [6, 8, 12]
const DEBIL: Partial<Record<GrahaId, Rashi>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
const EXALT: Partial<Record<GrahaId, Rashi>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 }
/** Planets strong by day and by night (Mercury both). */
const DAY_STRONG = new Set<GrahaId>(['Su', 'Ju', 'Ve', 'Me'])
const NIGHT_STRONG = new Set<GrahaId>(['Mo', 'Ma', 'Sa', 'Me'])
/** Lords of the ten months of pregnancy ('L' is the Lagna lord). */
const MONTH_LORD: Array<GrahaId | 'L'> = ['Ve', 'Ma', 'Ju', 'Su', 'Mo', 'Sa', 'Me', 'L', 'Su', 'Mo']
const ORD_T = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th']

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')
const norm = (x: number) => ((x % 360) + 360) % 360
const signOf = (lon: number) => (Math.floor(norm(lon) / 30) + 1) as Rashi
const isOdd = (r: Rashi) => r % 2 === 1
const DUAL = new Set<Rashi>([3, 6, 9, 12] as Rashi[])
const gender = (g: GrahaId): 'male' | 'female' | 'neuter' => (MALE.has(g) ? 'male' : FEMALE.has(g) ? 'female' : 'neuter')

/** Beeja sphuta: Jupiter + Sun + Venus. Kshetra sphuta: Jupiter + Moon + Mars. */
export function sphutas(grahas: GrahaData[]): { beeja?: number; kshetra?: number } {
  const L = (id: GrahaId) => grahas.find(g => g.id === id)?.lonSidereal
  const ju = L('Ju'), su = L('Su'), ve = L('Ve'), mo = L('Mo'), ma = L('Ma')
  return {
    ...(ju != null && su != null && ve != null ? { beeja: norm(ju + su + ve) } : {}),
    ...(ju != null && mo != null && ma != null ? { kshetra: norm(ju + mo + ma) } : {}),
  }
}

/** Lagna in the Sun's hora: first half of an odd sign or second half of an even one. */
export const lagnaHora = (r: Rashi, deg: number): 'Su' | 'Mo' => ((isOdd(r) ? deg < 15 : deg >= 15) ? 'Su' : 'Mo')

// ── Reading ───────────────────────────────────────────────────

export function readChildren(c: ChildrenChart, lang: EngineLang = 'en'): ChildrenReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = norm(c.ascDegree)
  const ascDeg = ascLon % 30
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const seven = nine.filter(g => TAJIKA_SEVEN.includes(g.id))
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ma = G.get('Ma'), me = G.get('Me'), ju = G.get('Ju'), ve = G.get('Ve'), sa = G.get('Sa'), ra = G.get('Ra'), ke = G.get('Ke')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const d9 = (g: GrahaData): Rashi => c.d9?.[g.id] ?? navamshaSign(g.lonSidereal)
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const onSign = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && (x.rashi === sign || aspects(x, sign)))
  const aspOnly = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && x.rashi !== sign && aspects(x, sign))
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const link = (a?: GrahaData, b?: GrahaData) => (a && b && a.id !== b.id && TAJIKA_SEVEN.includes(a.id) && TAJIKA_SEVEN.includes(b.id) ? tajikaLink(a, b) : null)
  const ith = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ithasala'
  const exchange = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && lordOf(a.rashi) === b.id && lordOf(b.rashi) === a.id
  const malOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isMal)
  const benOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isBen)
  const signH = (h: number) => nth(asc, h)
  const inSign = (s: Rashi) => nine.filter(x => x.rashi === s)
  const inH = (h: number) => inSign(signH(h))
  const malOnSign = (s: Rashi, except?: GrahaId) => onSign(s, except).filter(isMal)
  const benOnSign = (s: Rashi, except?: GrahaId) => onSign(s, except).filter(isBen)
  const papaKartari = (s: Rashi) => inSign(nth(s, 12)).some(isMal) && inSign(nth(s, 2)).some(isMal)
  const shubhaKartari = (s: Rashi) => inSign(nth(s, 12)).some(isBen) && inSign(nth(s, 2)).some(isBen)
  const exalted = (g: GrahaData) => EXALT[g.id] === g.rashi
  const debil = (g: GrahaData) => DEBIL[g.id] === g.rashi
  const ownOrExalt = (g: GrahaData) => exalted(g) || lordOf(g.rashi) === g.id
  const afflicted = (g: GrahaData) => debil(g) || g.isCombust || nine.some(x => x.id !== g.id && x.rashi === g.rashi && isMal(x)) || malOn(g).length >= 2
  const weak = (g: GrahaData) => debil(g) || g.isCombust || DUSTHANA.includes(house(g)) || strength(g) < 0
  const inNodeAxis = (g: GrahaData) => !!ra && g.id !== 'Ra' && g.id !== 'Ke' && (g.rashi === ra.rashi || g.rashi === nth(ra.rashi, 7))
  /** A weak lord of 3, 6, 8 or 12 placed in one of them does no harm (the chapter's Illustration 4). */
  const vip = (g?: GrahaData) => !!g && [3, 6, 8, 12].some(h => lordH(h) === g.id) && [3, 6, 8, 12].includes(house(g)) && (debil(g) || weak(g))
  const VIP = t(' But as the weak lord of a dusthana placed in one, it does no harm here (viparita).', ' पर दुःस्थान का निर्बल स्वामी दुःस्थान में होने से यहाँ हानि नहीं (विपरीत)।')
  /** Softened rule: shown, not counted. */
  const soft = (items: ChildrenItem[], id: string, en: string, h: string) => items.push({ id, tone: 'mixed', text: L(en, h) + P(VIP, lang) })
  const mandiSign = c.mandiLon != null ? signOf(c.mandiLon) : null
  const ll = gl(1), l5 = gl(5), l6 = gl(6), l7 = gl(7), l8 = gl(8), l9 = gl(9), l10 = gl(10), l12 = gl(12)
  const groups: ChildrenGroup[] = []
  const group = (id: ChildrenGroupId, title: T) => { const g: ChildrenGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  let pro = 0, con = 0, pSigns = 0, pAgainst = 0, sPro = 0, sCon = 0, grave = 0, male = 0, female = 0
  /** p: promise tally; q: pregnancy signs; s: safety tally; g: grave (safety); n: none. */
  type Bucket = 'p' | 'q' | 's' | 'g' | 'n'
  const mk = (items: ChildrenItem[]) => (id: string, tone: ChildrenTone, en: string, h: string, b: Bucket = 'p', w = 1) => {
    items.push({ id, tone, text: L(en, h) })
    if (b === 'p') { if (tone === 'good') pro += w; else if (tone === 'bad') con += w }
    if (b === 'q') { if (tone === 'good') pSigns += w; else if (tone === 'bad') pAgainst += w }
    if (b === 's') { if (tone === 'good') sPro += w; else if (tone === 'bad') sCon += w }
    if (b === 'g') { grave++; sCon += w }
  }
  const H = (n: number) => L(`${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`, `${n}`)
  const sp = sphutas(nine)
  const bs = sp.beeja != null ? { lon: sp.beeja, sign: signOf(sp.beeja), nav: navamshaSign(sp.beeja) } : null
  const ks = sp.kshetra != null ? { lon: sp.kshetra, sign: signOf(sp.kshetra), nav: navamshaSign(sp.kshetra) } : null

  // ── 1. Promise for progeny ──
  const pr = group('promise', t('Promise of progeny', 'संतान का वचन'))
  const pp = mk(pr)
  if (ll && house(ll) === 5) pp('ll-5', 'good', `Lagna lord ${N(ll.id, lang)} in the 5th: children are promised.`, `लग्नेश ${N(ll.id, lang)} पंचम में: संतान का वचन।`)
  if (mo && house(mo) === 5 && ll?.id !== 'Mo') pp('mo-5', 'good', 'The Moon in the 5th: children are promised.', 'चंद्र पंचम में: संतान का वचन।')
  if (l5 && house(l5) === 1) pp('l5-1', 'good', `5th lord ${N(l5.id, lang)} in the Lagna: children are promised.`, `पंचमेश ${N(l5.id, lang)} लग्न में: संतान का वचन।`)
  if (l5) {
    for (const x of [ll, mo].filter((y): y is GrahaData => !!y && y.id !== l5.id)) {
      const k = x.id === ll?.id ? 'll' : 'mo'
      if (k === 'mo' && x.id === ll?.id) continue
      const who = k === 'll' ? L(`Lagna lord ${N(x.id, lang)}`, `लग्नेश ${N(x.id, lang)}`) : L('The Moon', 'चंद्र')
      if (ith(x, l5)) pp(`${k}-ith-l5`, 'good', `${who} in ithsala with the 5th lord ${N(l5.id, lang)}: progeny promised.`, `${who} का पंचमेश ${N(l5.id, lang)} से इत्थशाल: संतान का वचन।`)
      else if (pac(x, l5) && !DUSTHANA.includes(house(x)) && !DUSTHANA.includes(house(l5))) pp(`${k}-rel-l5`, 'good', `${who} and the 5th lord ${N(l5.id, lang)} are related by position or aspect in good houses: progeny promised.`, `${who} और पंचमेश ${N(l5.id, lang)} शुभ भावों में स्थिति या दृष्टि से जुड़े: संतान का वचन।`)
    }
  }
  if (ju) {
    const onH = ju.rashi === signH(5) || aspects(ju, signH(5))
    const onL = !!l5 && l5.id !== 'Ju' && (ju.rashi === l5.rashi || aspects(ju, l5.rashi))
    if (onH || onL) pp('ju-5', 'good', `Jupiter, the karaka of children, bears on the ${[onH ? L('5th house', 'पंचम भाव') : '', onL ? L('5th lord', 'पंचमेश') : ''].filter(Boolean).join(L(' and ', ' और '))}: the author always finds the promise present.`, `संतान कारक गुरु का ${[onH ? 'पंचम भाव' : '', onL ? 'पंचमेश' : ''].filter(Boolean).join(' और ')} पर प्रभाव: लेखक के अनुभव में वचन सदा रहता है।`, 'p', 2)
    else pp('ju-not-5', 'mixed', 'Jupiter bears on neither the 5th house nor the 5th lord.', 'गुरु का न पंचम भाव पर प्रभाव न पंचमेश पर।', 'n')
  }
  if (ll) {
    const lx = G.get(lordOf(nth(ll.rashi, 5)))
    if (ll.isCombust && lx?.isCombust) pp('beeja-combust', 'bad', `Lagna lord ${N(ll.id, lang)} and ${N(lx.id, lang)}, the 5th lord from it, both combust: the seed (beeja) is weak; the promise may be absent on the man's side.`, `लग्नेश ${N(ll.id, lang)} और उससे पंचमेश ${N(lx.id, lang)} दोनों अस्त: बीज निर्बल; पुरुष पक्ष से वचन न हो।`, 'p', 2)
  }
  if (l5 && l8 && l5.id === l8.id) mk(pr)('l5-is-l8', 'bad', `${N(l5.id, lang)} rules both the 5th and the 8th: the author finds such queries doubtful of fulfilment.`, `${N(l5.id, lang)} पंचम और अष्टम दोनों का स्वामी: लेखक के अनुभव में ऐसे प्रश्नों की पूर्ति संदिग्ध।`, 's')
  const arudha = calcArudha(asc, nine.map(g => ({ id: g.id, rashi: g.rashi })))
  const al = G.get(lordOf(arudha))
  if (al) {
    const ax = G.get(lordOf(nth(al.rashi, 9)))
    if (al.isCombust && ax?.isCombust) pp('kshetra-combust', 'bad', `The Arudha lord ${N(al.id, lang)} and ${N(ax.id, lang)}, the 9th lord from it, both combust: the field (kshetra) is weak; the promise may be absent on the woman's side.`, `आरूढ़ेश ${N(al.id, lang)} और उससे नवमेश ${N(ax.id, lang)} दोनों अस्त: क्षेत्र निर्बल; स्त्री पक्ष से वचन न हो।`, 'p', 2)
  }

  // ── 2. When will I conceive ──
  const cv = group('conceive', t('When will I conceive', 'गर्भ कब'))
  const cp = mk(cv)
  const goodSigns = [1, 4, 5, 7, 9, 10, 11].map(h => signH(h))
  if (ma && ve) {
    // Mean motion step: a guide only (Venus keeps near the Sun).
    let day = -1
    for (let d = 0; d <= 3 * 365; d++) {
      const mL = norm(ma.lonSidereal + 0.524 * d), vL = norm(ve.lonSidereal + 0.9856 * d)
      if (signOf(mL) === signOf(vL) && goodSigns.includes(signOf(mL))) { day = d; break }
    }
    const nowTogether = ma.rashi === ve.rashi && goodSigns.includes(ma.rashi)
    cp('ma-ve', nowTogether ? 'good' : 'neutral', nowTogether
      ? `Mars (blood) and Venus (seed) are together now in ${S(ma.rashi, lang)}, a good sign of the chart: conception is near.`
      : day > 0 ? `Conception comes when Mars (blood) and Venus (seed) transit a good sign of the chart together (Lagna, kendras, trikonas, 11th). By mean motion the next such meeting is in about ${Math.round(day / 30)} months: a rough guide, check the ephemeris.` : 'Conception comes when Mars (blood) and Venus (seed) transit a good sign of the chart together; no such meeting within three years by mean motion.',
    nowTogether
      ? `मंगल (रक्त) और शुक्र (बीज) अभी ${S(ma.rashi, lang)} में साथ, कुंडली की शुभ राशि: गर्भ निकट।`
      : day > 0 ? `गर्भ तब होता है जब मंगल (रक्त) और शुक्र (बीज) साथ में कुंडली की शुभ राशि (लग्न, केंद्र, त्रिकोण, एकादश) में गोचर करें। मध्यम गति से अगला मिलन लगभग ${Math.round(day / 30)} महीने में: मोटा अनुमान, पंचांग से जाँचें।` : 'गर्भ तब होता है जब मंगल (रक्त) और शुक्र (बीज) साथ में कुंडली की शुभ राशि में गोचर करें; मध्यम गति से तीन वर्ष में ऐसा मिलन नहीं।', 'n')
  }
  const hora = lagnaHora(asc, ascDeg)
  const horaName = N(hora, lang)
  if (c.breath) {
    const match = (hora === 'Su' && c.breath === 'left') || (hora === 'Mo' && c.breath === 'right')
    cp('hora-breath', match ? 'good' : 'neutral', match
      ? `Lagna in the ${horaName}'s hora with the astrologer's breath in the ${c.breath} nostril: a child soon.`
      : `Lagna in the ${horaName}'s hora, breath in the ${c.breath} nostril: the "soon" pairing (Sun's hora with the left, Moon's with the right) is not met.`,
    match
      ? `लग्न ${horaName} की होरा में और ज्योतिषी का श्वास ${c.breath === 'left' ? 'बाईं' : 'दाईं'} नासिका में: शीघ्र संतान।`
      : `लग्न ${horaName} की होरा में, श्वास ${c.breath === 'left' ? 'बाईं' : 'दाईं'} नासिका में: "शीघ्र" का मेल (सूर्य होरा के साथ बायाँ, चंद्र होरा के साथ दायाँ) नहीं।`)
  } else cp('hora', 'neutral', `Lagna in the ${horaName}'s hora: a child soon if the astrologer's breath flows through the ${hora === 'Su' ? 'left' : 'right'} nostril.`, `लग्न ${horaName} की होरा में: ज्योतिषी का श्वास ${hora === 'Su' ? 'बाईं' : 'दाईं'} नासिका में हो तो शीघ्र संतान।`, 'n')

  // ── 3. Pregnancy ──
  const pg = group('pregnancy', t('Is she pregnant', 'क्या गर्भ है'))
  const qp = (id: string, tone: ChildrenTone, en: string, h: string) => mk(pg)(id, tone, en, h, 'q')
  const ben5 = inH(5).filter(isBen), ben11 = inH(11).filter(isBen)
  if (ben5.length && ben11.length) qp('ben-5-11', 'good', `Benefics in the 5th (${list(ben5.map(x => x.id), lang)}) and the 11th (${list(ben11.map(x => x.id), lang)}).`, `पंचम (${list(ben5.map(x => x.id), lang)}) और एकादश (${list(ben11.map(x => x.id), lang)}) में शुभ ग्रह।`)
  if (me && house(me) === 1) qp('me-1', 'good', 'Mercury in the Lagna.', 'बुध लग्न में।')
  if (mobilityOf(asc) === 'fixed') {
    const occ = inH(1).filter(isBen), asp = aspOnly(asc).filter(isBen)
    if (occ.length && asp.length) qp('fixed-ben', 'good', `Fixed Lagna occupied (${list(occ.map(x => x.id), lang)}) and aspected (${list(asp.map(x => x.id), lang)}) by benefics.`, `स्थिर लग्न में शुभ ग्रह (${list(occ.map(x => x.id), lang)}) और शुभ दृष्टि (${list(asp.map(x => x.id), lang)})।`)
  }
  const ownNav = [su, mo, ma, ve].filter((x): x is GrahaData => !!x && lordOf(d9(x)) === x.id)
  if (ownNav.length >= 2) qp('own-nav', 'good', `${list(ownNav.map(x => x.id), lang)} in ${ownNav.length > 1 ? 'their' : 'its'} own navamsha (the Sun, Moon, Mars and Venus show pregnancy so).`, `${list(ownNav.map(x => x.id), lang)} स्व नवांश में (सूर्य, चंद्र, मंगल, शुक्र ऐसे गर्भ दिखाते हैं)।`)
  {
    const pair = c.querist === 'male' ? [su, ve] : c.querist === 'female' ? [mo, ma] : []
    const hit = pair.filter((x): x is GrahaData => !!x && [3, 6, 10, 11].includes(house(x)) && (lordOf(x.rashi) === x.id || lordOf(d9(x)) === x.id))
    if (pair.length && hit.length === 2) qp('upachaya-own', 'good', `${list(hit.map(x => x.id), lang)} in own sign or navamsha in upachayas, for a ${c.querist === 'male' ? 'man' : 'woman'} asking.`, `${list(hit.map(x => x.id), lang)} उपचय में स्वराशि या स्व नवांश में, ${c.querist === 'male' ? 'पुरुष' : 'स्त्री'} के प्रश्न में।`)
  }
  if (ll && mo && house(ll) === 5 && house(mo) === 5 && ll.id !== 'Mo') qp('ll-mo-5', 'good', 'Lagna lord and the Moon in the 5th.', 'लग्नेश और चंद्र पंचम में।')
  if (ra && (ra.rashi === asc || ra.rashi === arudha)) qp('ra-1', 'good', `Rahu in the ${ra.rashi === asc ? L('Lagna', 'लग्न') : L('Arudha', 'आरूढ़')}.`, `राहु ${ra.rashi === asc ? 'लग्न' : 'आरूढ़'} में।`)
  if (l5 && riseOf(l5.rashi) === 'shirsho') qp('l5-shirsho', 'good', `5th lord ${N(l5.id, lang)} in a shirshodaya sign (${S(l5.rashi, lang)}).`, `पंचमेश ${N(l5.id, lang)} शीर्षोदय राशि (${S(l5.rashi, lang)}) में।`)
  if (ve && (ve.rashi === asc || ve.rashi === signH(5) || aspects(ve, asc) || aspects(ve, signH(5)))) qp('ve-1-5', 'good', 'Venus in or aspecting the Lagna or the 5th.', 'शुक्र लग्न या पंचम में या उन पर दृष्टि।')
  if (mo) {
    const withB = inSign(mo.rashi).filter(x => x.id !== 'Mo' && isBen(x))
    if (withB.length) {
      const sx = withB.some(x => x.id === 'Ju') ? L(' With Jupiter: a son.', ' गुरु के साथ: पुत्र।') : withB.some(x => x.id === 'Ve') ? L(' With Venus: a daughter.', ' शुक्र के साथ: पुत्री।') : ''
      qp('mo-ben', 'good', `The Moon with benefics (${list(withB.map(x => x.id), lang)}).${sx}`, `चंद्र शुभ ग्रहों (${list(withB.map(x => x.id), lang)}) के साथ।${sx}`)
    }
  }
  // No pregnancy
  if (l5) {
    const pseudo = (sign: Rashi): GrahaData => ({ ...l5, rashi: sign, degree: ascDeg, lonSidereal: (sign - 1) * 30 + ascDeg })
    for (const x of [ll, mo].filter((y): y is GrahaData => !!y && y.id !== l5.id && TAJIKA_SEVEN.includes(y.id) && APOKLIMA.includes(house(y)))) {
      if (!(aspects(l5, x.rashi) || l5.rashi === x.rashi)) continue
      const hit = [asc, signH(5)].find(s => tajikaLink(x, pseudo(s)).type === 'ithasala')
      if (hit) qp(`no-${x.id}`, 'bad', `${x.id === 'Mo' ? L('The Moon', 'चंद्र') : L(`Lagna lord ${N(x.id, lang)}`, `लग्नेश ${N(x.id, lang)}`)} in an apoklima, in ithsala with the ${hit === asc ? L('Lagna degree', 'लग्न अंश') : L('5th-house point', 'पंचम बिंदु')} and under the 5th lord's aspect: no pregnancy.`, `${x.id === 'Mo' ? 'चंद्र' : `लग्नेश ${N(x.id, lang)}`} आपोक्लिम में, ${hit === asc ? 'लग्न अंश' : 'पंचम बिंदु'} से इत्थशाल और पंचमेश की दृष्टि: गर्भ नहीं।`)
    }
    if (mobilityOf(d9(l5)) === 'fixed') qp('l5-fixed-nav', 'bad', `5th lord ${N(l5.id, lang)} in a fixed navamsha (${S(d9(l5), lang)}): no pregnancy.`, `पंचमेश ${N(l5.id, lang)} स्थिर नवांश (${S(d9(l5), lang)}) में: गर्भ नहीं।`)
  }
  if (!pSigns) pg.push({ id: 'no-signs', tone: 'bad', text: L('None of the ten signs of pregnancy is present: for a "is she pregnant" query, the answer is no.', 'गर्भ के दस संकेतों में कोई नहीं: "क्या गर्भ है" प्रश्न का उत्तर नहीं।') })

  // ── 4. Sex of the child ──
  const sx = group('sex', t('Sex of the child', 'संतान का लिंग'))
  const sg = (id: string, s: 'male' | 'female' | 'none', en: string, h: string, w = 1) => {
    sx.push({ id, tone: 'neutral', text: L(en, h) })
    if (s === 'male') male += w; else if (s === 'female') female += w
  }
  const four = [{ id: 'L' as const, sign: asc, nav: navamshaSign(ascLon) }, ...[ju, su, mo].filter((x): x is GrahaData => !!x).map(x => ({ id: x.id, sign: x.rashi, nav: d9(x) }))]
  const oo = four.filter(x => isOdd(x.sign) && isOdd(x.nav)), ee = four.filter(x => !isOdd(x.sign) && !isOdd(x.nav))
  const fourName = (x: { id: GrahaId | 'L' }) => (x.id === 'L' ? L('Lagna', 'लग्न') : N(x.id, lang))
  if (oo.length || ee.length) sg('four', oo.length > ee.length ? 'male' : ee.length > oo.length ? 'female' : 'none', `Of the Lagna, Jupiter, Sun and Moon: ${oo.length ? `${oo.map(fourName).join(', ')} in odd sign and navamsha (male)` : 'none in odd sign and navamsha'}; ${ee.length ? `${ee.map(fourName).join(', ')} in even sign and navamsha (female)` : 'none in even sign and navamsha'}.`, `लग्न, गुरु, सूर्य, चंद्र में: ${oo.length ? `${oo.map(fourName).join(', ')} विषम राशि और नवांश में (पुरुष)` : 'कोई विषम राशि-नवांश में नहीं'}; ${ee.length ? `${ee.map(fourName).join(', ')} सम राशि और नवांश में (स्त्री)` : 'कोई सम राशि-नवांश में नहीं'}।`)
  if (ju && su && isOdd(ju.rashi) && isOdd(su.rashi)) sg('ju-su-odd', 'male', 'Jupiter and the Sun in odd signs: a son.', 'गुरु और सूर्य विषम राशि में: पुत्र।')
  {
    const ev = [mo, ve, ma].filter((x): x is GrahaData => !!x && !isOdd(x.rashi))
    if (ev.length === 3) sg('mo-ve-ma-even', 'female', 'The Moon, Venus and Mars in even signs: a daughter.', 'चंद्र, शुक्र और मंगल सम राशि में: पुत्री।')
  }
  if (ju && ve && isOdd(ju.rashi) && isOdd(ve.rashi) && strength(ju) >= 0 && strength(ve) >= 0) sg('ju-ve-odd', 'male', 'Strong Jupiter and Venus in odd signs: a son.', 'बली गुरु और शुक्र विषम राशि में: पुत्र।')
  if (ju && ma && mo && [ju, ma, mo].every(x => !isOdd(x.rashi))) sg('ju-ma-mo-even', 'female', 'Jupiter, Mars and the Moon in even signs: a daughter.', 'गुरु, मंगल और चंद्र सम राशि में: पुत्री।')
  if (mo) {
    const mates = seven.filter(x => x.id !== 'Mo' && ith(mo, x))
    const m = mates.find(x => MALE.has(x.id)), f = mates.find(x => x.id === 'Ve')
    if (isOdd(mo.rashi) && m) sg('mo-ith-male', 'male', `The Moon in an odd sign in ithsala with ${N(m.id, lang)}, a male planet: a son.`, `विषम राशि का चंद्र पुरुष ग्रह ${N(m.id, lang)} से इत्थशाल में: पुत्र।`)
    if (!isOdd(mo.rashi) && f) sg('mo-ith-female', 'female', 'The Moon in an even sign in ithsala with Venus: a daughter.', 'सम राशि का चंद्र शुक्र से इत्थशाल में: पुत्री।')
  }
  {
    const pl = nine.filter(x => x.id !== 'Ra' && x.id !== 'Ke')
    const od = pl.filter(x => isOdd(x.rashi)).length, ev = pl.length - od
    sg('majority', od > ev ? 'male' : ev > od ? 'female' : 'none', `${od} of the seven planets in odd signs, ${ev} in even: the majority leans to a ${od > ev ? 'son' : ev > od ? 'daughter' : 'neither'}.`, `सात ग्रहों में ${od} विषम राशि में, ${ev} सम में: बहुमत ${od > ev ? 'पुत्र' : ev > od ? 'पुत्री' : 'किसी ओर नहीं'} की ओर।`)
  }
  if (ll && l5) {
    const bothOdd = isOdd(house(ll) as Rashi) && isOdd(house(l5) as Rashi), bothEven = !isOdd(house(ll) as Rashi) && !isOdd(house(l5) as Rashi)
    if (bothOdd || bothEven) sg('ll-l5-houses', bothOdd ? 'male' : 'female', `Lagna lord and 5th lord both in ${bothOdd ? 'odd' : 'even'} houses: a ${bothOdd ? 'son' : 'daughter'}.`, `लग्नेश और पंचमेश दोनों ${bothOdd ? 'विषम' : 'सम'} भावों में: ${bothOdd ? 'पुत्र' : 'पुत्री'}।`)
  }
  if (isOdd(asc) && benOnSign(asc).length && [su, ma, ju].some(x => x && strength(x) > 0 && (x.rashi === asc || aspects(x, asc)))) sg('odd-lagna', 'male', 'An odd sign rising, under benefics and strong male planets: a son.', 'विषम लग्न, शुभ ग्रहों और बली पुरुष ग्रहों के प्रभाव में: पुत्र।')
  if (!isOdd(asc) && [mo, ve].some(x => x && strength(x) > 0 && (x.rashi === asc || aspects(x, asc)))) sg('even-lagna', 'female', 'An even sign rising under strong female planets: a daughter.', 'सम लग्न, बली स्त्री ग्रहों के प्रभाव में: पुत्री।')
  if (c.horaLord) {
    const hg = gender(c.horaLord), hp = G.get(c.horaLord)
    if (hp && hg === 'male' && isOdd(hp.rashi)) sg('hora-male', 'male', `Hora lord ${N(c.horaLord, lang)}, a male planet in a male sign: a son.`, `होरा स्वामी ${N(c.horaLord, lang)}, पुरुष राशि में पुरुष ग्रह: पुत्र।`)
    else if (hp && hg === 'female' && !isOdd(hp.rashi)) sg('hora-female', 'female', `Hora lord ${N(c.horaLord, lang)}, a female planet in a female sign: a daughter.`, `होरा स्वामी ${N(c.horaLord, lang)}, स्त्री राशि में स्त्री ग्रह: पुत्री।`)
  }
  if (c.afterNoon && c.paksha === 'krishna' && c.tithi != null && c.tithi >= 23) sg('krishna-pm', 'female', 'Asked after midday between the dark-half ashtami and the new Moon: a daughter.', 'कृष्ण अष्टमी से अमावस्या के बीच दोपहर बाद प्रश्न: पुत्री।')
  // Confirmatory tests: the 5th lord, the 5th house, Saturn.
  let fl: ChildSex = 'unclear'
  if (l5) {
    let gd = gender(l5.id) as 'male' | 'female' | 'neuter'
    let why = ''
    if (gd === 'male' && debil(l5)) { gd = 'female'; why = L(', but debilitated, so female', ', पर नीच, अतः स्त्री') }
    else if (gd === 'female' && exalted(l5)) { gd = 'male'; why = L(', but exalted, so male', ', पर उच्च, अतः पुरुष') }
    const nl = nakshatraLord(l5.nakshatraIndex), ng = gender(nl)
    const by = gd !== 'neuter' ? gd : ng
    if (by !== 'neuter') fl = by
    sg('l5-sex', by === 'neuter' ? 'none' : by, `Confirmation by the 5th lord: ${N(l5.id, lang)} is a ${gender(l5.id)} planet${why}; it sits in a star of ${N(nl, lang)} (${ng}). Leans to a ${by === 'male' ? 'son' : by === 'female' ? 'daughter' : 'neither'}.`, `पंचमेश से पुष्टि: ${N(l5.id, lang)} ${gender(l5.id) === 'male' ? 'पुरुष' : gender(l5.id) === 'female' ? 'स्त्री' : 'नपुंसक'} ग्रह${why}; ${N(nl, lang)} के नक्षत्र (${ng === 'male' ? 'पुरुष' : ng === 'female' ? 'स्त्री' : 'नपुंसक'}) में। झुकाव ${by === 'male' ? 'पुत्र' : by === 'female' ? 'पुत्री' : 'किसी ओर नहीं'}।`, 2)
  }
  let fh: ChildSex = 'unclear'
  {
    const occ = inH(5), asp = aspOnly(signH(5))
    let m = 0, f = 0
    const parts: string[] = []
    for (const x of occ) {
      const gd = gender(x.id) === 'neuter' ? gender(nakshatraLord(x.nakshatraIndex)) : gender(x.id)
      if (gd === 'male') m += 2; else if (gd === 'female') f += 2
      parts.push(gender(x.id) === 'neuter' ? L(`${N(x.id, lang)} in a star of ${N(nakshatraLord(x.nakshatraIndex), lang)}`, `${N(x.id, lang)} ${N(nakshatraLord(x.nakshatraIndex), lang)} के नक्षत्र में`) : N(x.id, lang))
    }
    for (const x of asp) { if (MALE.has(x.id)) m++; else if (FEMALE.has(x.id)) f++ }
    fh = m > f ? 'male' : f > m ? 'female' : 'unclear'
    if (occ.length || asp.length) sg('h5-sex', 'none', `The 5th house: ${occ.length ? `holds ${parts.join(', ')}` : 'empty'}${asp.length ? `; aspected by ${list(asp.map(x => x.id), lang)}` : ''}. Male against female influence ${m}:${f}, occupants counting double.`, `पंचम भाव: ${occ.length ? `${parts.join(', ')}` : 'रिक्त'}${asp.length ? `; दृष्टि ${list(asp.map(x => x.id), lang)}` : ''}। पुरुष बनाम स्त्री प्रभाव ${m}:${f}, स्थित ग्रह दोहरे।`)
    if (fh === 'male') male++; else if (fh === 'female') female++
  }
  let fs: ChildSex = 'unclear'
  if (sa) {
    const h = house(sa)
    fs = h === 1 ? 'female' : h % 2 ? 'male' : 'female'
    sg('saturn', fs, `Saturn in the ${H(h)} house${h === 1 ? ' (the Lagna, the noted exception)' : ''}: a ${fs === 'male' ? 'son' : 'daughter'}. The author finds this one excellent in practice.`, `शनि ${H(h)} भाव में${h === 1 ? ' (लग्न, बताया गया अपवाद)' : ''}: ${fs === 'male' ? 'पुत्र' : 'पुत्री'}। लेखक इसे व्यवहार में उत्तम पाते हैं।`, 2)
  }
  const sexBy: ChildrenReading['sex']['by'] = fl !== 'unclear' ? 'fifth-lord' : fh !== 'unclear' ? 'fifth-house' : fs !== 'unclear' ? 'saturn' : male !== female ? 'majority' : 'none'
  const sexV: ChildSex = sexBy === 'fifth-lord' ? fl : sexBy === 'fifth-house' ? fh : sexBy === 'saturn' ? fs : sexBy === 'majority' ? (male > female ? 'male' : 'female') : 'unclear'
  // Daughters
  if (mo && house(mo) === 5) sx.push({ id: 'daughters-mo', tone: 'neutral', text: L('The Moon in the 5th: many daughters.', 'चंद्र पंचम में: अनेक पुत्रियाँ।') })
  if (ju && house(ju) === 5 && exalted(ju)) sx.push({ id: 'daughters-ju', tone: 'neutral', text: L('Exalted Jupiter in the 5th (in the Moon\'s Cancer): daughters.', 'पंचम में उच्च गुरु (चंद्र की कर्क में): पुत्रियाँ।') })
  {
    const all = [ve, mo, l5].filter((x, i, a): x is GrahaData => !!x && a.findIndex(y => y?.id === x.id) === i)
    const ev = all.filter(x => !isOdd(x.rashi) || !isOdd(d9(x)))
    if (all.length && ev.length === all.length) sx.push({ id: 'daughters-even', tone: 'neutral', text: L(`${list(ev.map(x => x.id), lang)} in even signs or navamshas: many daughters.`, `${list(ev.map(x => x.id), lang)} सम राशि या नवांश में: अनेक पुत्रियाँ।`) })
  }

  // ── 5. Early or delayed ──
  const pc = group('pace', t('Children early or delayed', 'शीघ्र या विलंब से संतान'))
  const ppc = mk(pc)
  let pace: ChildrenReading['pace'] = 'open'
  if (ll && l5 && ll.id !== l5.id) {
    const early = house(ll) === 5 || house(l5) === 1 || (ll.rashi === l5.rashi && GOOD_HOUSE.includes(house(ll)))
    const others = seven.filter(x => x.id !== ll.id && x.id !== l5.id)
    const lk = link(ll, l5)
    const nakta = !lk || lk.type === 'none' ? others.find(x => { const a = tajikaLink(x, ll), b = tajikaLink(x, l5); return a.type === 'ithasala' && b.type === 'ithasala' && a.fast === x.id && b.fast === x.id }) : undefined
    if (early) { pace = 'early'; ppc('early', 'good', 'Lagna lord and 5th lord meet (Lagna lord in the 5th, the 5th lord in the Lagna, or together in a good house): a child early.', 'लग्नेश और पंचमेश का मेल (लग्नेश पंचम में, पंचमेश लग्न में, या शुभ भाव में साथ): शीघ्र संतान।') }
    else if (lk?.type === 'ithasala') { pace = 'early'; ppc('ith', 'good', `Lagna lord and 5th lord in ithsala${lk.daysAtCurrentSpeed != null ? `, perfecting in about ${lk.daysAtCurrentSpeed} days` : ''}: a child soon.`, `लग्नेश और पंचमेश में इत्थशाल${lk.daysAtCurrentSpeed != null ? `, लगभग ${lk.daysAtCurrentSpeed} दिन में पूर्ण` : ''}: शीघ्र संतान।`) }
    else if (nakta) { pace = 'delayed'; ppc('nakta', 'mixed', `Lagna lord and 5th lord joined only through ${N(nakta.id, lang)} (nakta yoga): a child, but with delay.`, `लग्नेश और पंचमेश केवल ${N(nakta.id, lang)} द्वारा जुड़े (नक्त योग): संतान, पर विलंब से।`) }
    else ppc('no-tie', 'neutral', 'Lagna lord and 5th lord have no direct tie: no early sign.', 'लग्नेश और पंचमेश का सीधा संबंध नहीं: शीघ्रता का संकेत नहीं।', 'n')
  } else if (ll && l5) { pace = 'early'; ppc('same', 'good', `${N(ll.id, lang)} rules both the Lagna and the 5th: the querist and the child are joined.`, `${N(ll.id, lang)} लग्न और पंचम दोनों का स्वामी: प्रश्नकर्ता और संतान जुड़े।`) }

  // ── 6. Twins ──
  const tw = group('twins', t('Twins', 'जुड़वाँ'))
  let twins = false
  const dualL = mobilityOf(asc) === 'dual'
  if (dualL && inH(1).some(isBen)) { twins = true; tw.push({ id: 'dual-ben', tone: 'neutral', text: L(`Dual Lagna occupied by benefics (${list(inH(1).filter(isBen).map(x => x.id), lang)}): twins.`, `द्विस्वभाव लग्न में शुभ ग्रह (${list(inH(1).filter(isBen).map(x => x.id), lang)}): जुड़वाँ।`) }) }
  if (me) {
    const hits = [mo, ve, ma].filter((x): x is GrahaData => !!x && (DUAL.has(x.rashi) || DUAL.has(d9(x))) && aspects(me, x.rashi) && x.rashi !== me.rashi)
    if (hits.length) {
      twins = true
      const signs = hits.map(x => (DUAL.has(x.rashi) ? x.rashi : d9(x)))
      const od = signs.some(isOdd), ev = signs.some(s => !isOdd(s))
      const kind = od && ev ? L('a boy and a girl', 'एक पुत्र और एक पुत्री') : od ? L('two sons', 'दो पुत्र') : L('two daughters', 'दो पुत्रियाँ')
      tw.push({ id: 'dual-me', tone: 'neutral', text: L(`${list(hits.map(x => x.id), lang)} in a dual sign or navamsha under Mercury's aspect (the key rule): twins, ${kind}.`, `${list(hits.map(x => x.id), lang)} द्विस्वभाव राशि या नवांश में बुध की दृष्टि सहित (मुख्य नियम): जुड़वाँ, ${kind}।`) })
    }
    if (dualL && (me.rashi === asc || aspects(me, asc) || me.rashi === signH(5) || aspects(me, signH(5)))) { twins = true; tw.push({ id: 'dual-me-lagna', tone: 'neutral', text: L('Dual Lagna with Mercury in or aspecting the Lagna or 5th: twins.', 'द्विस्वभाव लग्न और बुध लग्न या पंचम में या उन पर दृष्टि: जुड़वाँ।') }) }
  }
  if (!twins) tw.push({ id: 'none', tone: 'neutral', text: L('No twin combination.', 'जुड़वाँ का कोई योग नहीं।') })

  // ── 7. Number of children ──
  const nb = group('number', t('Number of children', 'संतान संख्या'))
  {
    const asp = onSign(signH(5)).filter(x => strength(x) > 0 && (MALE.has(x.id) || FEMALE.has(x.id)))
    const m = asp.filter(x => MALE.has(x.id)), f = asp.filter(x => FEMALE.has(x.id))
    nb.push({ id: 'strong-on-5', tone: 'neutral', text: L(`Strong planets on the 5th: ${m.length} male${m.length ? ` (${list(m.map(x => x.id), lang)})` : ''}, ${f.length} female${f.length ? ` (${list(f.map(x => x.id), lang)})` : ''}: as many sons and daughters.`, `पंचम पर बली ग्रह: ${m.length} पुरुष${m.length ? ` (${list(m.map(x => x.id), lang)})` : ''}, ${f.length} स्त्री${f.length ? ` (${list(f.map(x => x.id), lang)})` : ''}: उतने पुत्र और पुत्रियाँ।`) })
  }
  if (l5) {
    const gained = Math.floor((l5.lonSidereal % 30) / (30 / 9)) + 1
    nb.push({ id: 'l5-navamshas', tone: 'neutral', text: L(`5th lord ${N(l5.id, lang)} is in the ${H(gained)} navamsha of its sign: ${gained} by the classical count, which the author warns rarely holds in an age of family planning.`, `पंचमेश ${N(l5.id, lang)} अपनी राशि के ${gained}वें नवांश में: शास्त्रीय गणना से ${gained}, जो लेखक के अनुसार परिवार नियोजन के युग में कम लागू होती है।`) })
    const chain: GrahaId[] = []
    let cur = nakshatraLord(l5.nakshatraIndex)
    while (!chain.includes(cur) && chain.length < 9) { chain.push(cur); const gg = G.get(cur); if (!gg) break; cur = nakshatraLord(gg.nakshatraIndex) }
    nb.push({ id: 'star-chain', tone: 'neutral', text: L(`Star-lord chain from the 5th lord: ${list(chain, lang)}, then a repeat. ${chain.length} planets: read as the number of children.`, `पंचमेश से नक्षत्र स्वामी श्रृंखला: ${list(chain, lang)}, फिर दोहराव। ${chain.length} ग्रह: संतान संख्या के रूप में पढ़ें।`) })
  }
  {
    const lim = [asc, ...(mo ? [mo.rashi] : [])].filter(f => [2, 5, 6, 8].includes(nth(f, 5)) && malOnSign(nth(f, 5)).length)
    if (lim.length) nb.push({ id: 'limited', tone: 'mixed', text: L(`The 5th from the ${lim.map(f => (f === asc ? 'Lagna' : 'Moon')).join(' and ')} falls in Taurus, Leo, Virgo or Scorpio under malefics: few children, if the birth chart agrees.`, `${lim.map(f => (f === asc ? 'लग्न' : 'चंद्र')).join(' और ')} से पंचम वृष, सिंह, कन्या या वृश्चिक में पाप प्रभाव सहित: कम संतान, यदि जन्म कुंडली सहमत हो।`) })
  }

  // ── 8. Death of mother or father ──
  const pa = group('parents', t('Mother and father at the birth', 'प्रसव में माता और पिता'))
  const pap = mk(pa)
  if (mo) {
    const lagnaPK = papaKartari(asc), moonPK = papaKartari(mo.rashi)
    const benL = benOnSign(asc).length > 0, benM = benOn(mo).length > 0
    if (lagnaPK && moonPK && !benL && !benM) pap('pk-both', 'bad', 'Lagna and Moon both hemmed by malefics with no benefic aspect: danger to the mother at childbirth. Counsel care, never a fixed outcome.', 'लग्न और चंद्र दोनों पाप कर्तरी में, शुभ दृष्टि नहीं: प्रसव में माता को संकट। सावधानी का परामर्श दें, निश्चित परिणाम नहीं।', 'g')
    else if ((lagnaPK || moonPK) && (benL !== benM)) pap('pk-one', 'mixed', 'Hemming by malefics eased by a benefic aspect on one of the Lagna and Moon: the risk is reduced.', 'पाप कर्तरी, पर लग्न या चंद्र में से एक पर शुभ दृष्टि: जोखिम कम।', 's')
    if (benL && benM) pap('safe', 'good', 'Benefics bear on both the Lagna and the Moon: safe delivery for mother and child.', 'लग्न और चंद्र दोनों पर शुभ प्रभाव: माता और संतान का सुरक्षित प्रसव।', 's', 2)
  }
  const triple = (g?: GrahaData) => {
    if (!g) return [] as GrahaId[]
    return ['Ma', 'Sa', 'Ra', 'Ke'].map(id => G.get(id as GrahaId)).filter((x): x is GrahaData => !!x && x.id !== g.id && (x.rashi === g.rashi || aspects(x, g.rashi))).map(x => x.id)
  }
  for (const [g, who, whoH] of [[mo, 'mother', 'माता'], [su, 'father', 'पिता']] as const) {
    if (!g) continue
    const tr = triple(g)
    const all3 = tr.includes('Ma') && tr.includes('Sa') && (tr.includes('Ra') || tr.includes('Ke'))
    const k = g.id === 'Mo' ? 'mo' : 'su'
    if (all3) pap(`${k}-3`, 'bad', `${N(g.id, lang)}, karaka of the ${who}, under Mars, Saturn and a node together: grave danger to the ${who} during the pregnancy.`, `${whoH} का कारक ${N(g.id, lang)} मंगल, शनि और राहु/केतु तीनों के प्रभाव में: गर्भकाल में ${whoH} को गंभीर संकट।`, 'g')
    else if (tr.length === 1) pap(`${k}-1`, 'mixed', `${N(g.id, lang)} under ${N(tr[0], lang)} alone: the ${who} may fall ill during the pregnancy.`, `${N(g.id, lang)} केवल ${N(tr[0], lang)} के प्रभाव में: गर्भकाल में ${whoH} अस्वस्थ हो सकते हैं।`, 's')
  }

  // ── 9. Death of the child ──
  const cl = group('childLoss', t('Danger to the child', 'संतान को संकट'))
  const clp = (id: string, en: string, h: string) => mk(cl)(id, 'bad', en, h, 'g')
  if (ve && ju && house(ve) === 8 && house(ju) === 8) clp('ve-ju-8', 'Venus and Jupiter in the 8th: danger to the child after birth.', 'शुक्र और गुरु आठवें में: जन्म के बाद संतान को संकट।')
  if (ju && weak(ju) && (papaKartari(ju.rashi) || malOn(ju).length >= 2)) mk(cl)('ju-weak', 'bad', 'Jupiter, karaka of children, weak and hemmed or under malefics: loss of children is shown.', 'संतान कारक गुरु निर्बल और पाप कर्तरी या पाप प्रभाव में: संतान हानि का संकेत।', 's')
  if (ve && su && house(ve) === 8 && house(su) === 8 && inH(8).some(x => x.id !== 'Su' && isMal(x)) && papaKartari(asc)) clp('ve-su-8', 'Venus and the Sun in the 8th with malefics, and the Lagna hemmed by malefics.', 'शुक्र और सूर्य आठवें में पाप ग्रहों सहित, और लग्न पाप कर्तरी में।')
  if (l12 && isMal(l12) && l12.isCombust && APOKLIMA.includes(house(l12)) && inSign(l12.rashi).some(x => x.id !== l12.id && isMal(x))) clp('l12-combust', `A malefic, combust 12th lord ${N(l12.id, lang)} in an apoklima with malefics: danger to the newborn or a stillbirth.`, `पापी, अस्त द्वादशेश ${N(l12.id, lang)} आपोक्लिम में पाप ग्रहों सहित: नवजात को संकट या मृत जन्म।`)
  if (ma && sa && house(ma) === 1 && house(sa) === 1) clp('ma-sa-1', 'Mars and Saturn in the Lagna: danger to the child in the womb.', 'मंगल और शनि लग्न में: गर्भस्थ संतान को संकट।')
  if (mo && [1, 8, 10, 11].includes(mo.rashi)) {
    const by = [ma, sa].filter((x): x is GrahaData => !!x && (x.rashi === mo.rashi || aspects(x, mo.rashi)))
    if (by.length && (vip(mo) || by.every(x => vip(x)))) soft(cl, 'mo-ma-sa-sign', `The Moon in a sign of Mars or Saturn, under ${list(by.map(x => x.id), lang)}: classically a danger to the child in the womb.`, `चंद्र मंगल या शनि की राशि में, ${list(by.map(x => x.id), lang)} के प्रभाव में: शास्त्रानुसार गर्भस्थ संतान को संकट।`)
    else if (by.length) clp('mo-ma-sa-sign', `The Moon in a sign of Mars or Saturn, under ${list(by.map(x => x.id), lang)}: danger to the child in the womb.`, `चंद्र मंगल या शनि की राशि में, ${list(by.map(x => x.id), lang)} के प्रभाव में: गर्भस्थ संतान को संकट।`)
  }
  if (l5 && l8 && l5.id !== l8.id && (exchange(l5, l8) || ((debil(l5) || l5.isCombust) && malOn(l5).length)) && !benOnSign(signH(5)).length) clp('l5-l8', `5th lord ${exchange(l5, l8) ? 'in exchange with the 8th lord' : 'debilitated or combust under malefics'}, no benefic on the 5th: repeated loss of children.`, `पंचमेश ${exchange(l5, l8) ? 'का अष्टमेश से परिवर्तन' : 'नीच या अस्त, पाप प्रभाव में'}, पंचम पर कोई शुभ नहीं: बार-बार संतान हानि।`)
  if (ju) {
    const tr = triple(ju)
    if (tr.includes('Ma') && tr.includes('Sa') && (tr.includes('Ra') || tr.includes('Ke'))) clp('ju-3', 'Jupiter under Mars, Saturn and a node together: danger to the child in the womb.', 'गुरु मंगल, शनि और राहु/केतु तीनों के प्रभाव में: गर्भस्थ संतान को संकट।')
  }

  // ── 10. Healthy, long-lived children ──
  const hl = group('healthy', t('Healthy, long-lived children', 'स्वस्थ, दीर्घायु संतान'))
  const hlp = (id: string, en: string, h: string) => mk(hl)(id, 'good', en, h, 's')
  {
    const lg = [l5, mo, ...nine.filter(isBen)].filter((x, i, a): x is GrahaData => !!x && a.findIndex(y => y?.id === x.id) === i && house(x) === 1 && ownOrExalt(x))
    if (lg.length) hlp('lagna-own', `${list(lg.map(x => x.id), lang)} in the Lagna in own or exaltation sign.`, `${list(lg.map(x => x.id), lang)} लग्न में स्वराशि या उच्च।`)
  }
  {
    const on5 = [l5, mo, ...nine.filter(isBen)].filter((x, i, a): x is GrahaData => !!x && a.findIndex(y => y?.id === x.id) === i && (x.rashi === signH(5) || aspects(x, signH(5))))
    if (on5.length) hlp('on-5', `${list(on5.map(x => x.id), lang)} in or aspecting the 5th.`, `${list(on5.map(x => x.id), lang)} पंचम में या उस पर दृष्टि।`)
  }
  {
    const k = [l12, mo].filter((x, i, a): x is GrahaData => !!x && a.findIndex(y => y?.id === x.id) === i && KENDRA.includes(house(x)) && aspOnly(x.rashi, x.id).some(isBen))
    if (k.length) hlp('kendra-ben', `${list(k.map(x => x.id), lang)} in a kendra under benefic aspect.`, `${list(k.map(x => x.id), lang)} केंद्र में शुभ दृष्टि सहित।`)
  }
  if (c.paksha === 'shukla' && mo && house(mo) === 12 && !inSign(mo.rashi).some(x => x.id !== 'Mo' && isMal(x))) hlp('shukla-mo-12', 'Asked in the bright half with the Moon in the 12th among benefics: the child in the womb will live.', 'शुक्ल पक्ष में प्रश्न, चंद्र बारहवें में शुभ ग्रहों सहित: गर्भस्थ संतान जीवित रहेगी।')
  if (l5 && shubhaKartari(signH(5)) && (l5.rashi === signH(5) || aspects(l5, signH(5)))) hlp('h5-shubha', '5th house hemmed by benefics and held or aspected by its lord.', 'पंचम शुभ कर्तरी में और अपने स्वामी से युत या दृष्ट।')
  if (l5 && strength(l5) > 0 && !DUSTHANA.includes(house(l5)) && benOn(l5).length) hlp('l5-strong', `A strong 5th lord ${N(l5.id, lang)} outside the 6th, 8th and 12th, under benefic influence.`, `बली पंचमेश ${N(l5.id, lang)} 6, 8, 12 से बाहर, शुभ प्रभाव में।`)

  // ── 11. Attendants at the birth ──
  const at = group('attendants', t('Attendants at the birth', 'प्रसव के समय सहायक'))
  if (mo) {
    const span = (mo.rashi - asc + 12) % 12
    const between = nine.filter(x => x.id !== 'Mo' && x.id !== 'Ra' && x.id !== 'Ke' && (() => { const d = (x.rashi - asc + 12) % 12; return d > 0 && d < span })())
    at.push({ id: 'lagna-moon', tone: 'neutral', text: L(`Planets between the Lagna and the Moon: ${between.length}${between.length ? ` (${list(between.map(x => x.id), lang)})` : ''}: so many attendants.`, `लग्न और चंद्र के बीच ग्रह: ${between.length}${between.length ? ` (${list(between.map(x => x.id), lang)})` : ''}: उतने सहायक।`) })
  }
  {
    const pl = nine.filter(x => x.id !== 'Ra' && x.id !== 'Ke')
    const below = pl.filter(x => house(x) <= 6), above = pl.length - below.length
    at.push({ id: 'halves', tone: 'neutral', text: L(`${below.length} planets below the horizon (houses 1–6): attendants in the labour room; ${above} above it: well-wishers outside.`, `${below.length} ग्रह क्षितिज के नीचे (भाव 1–6): प्रसव कक्ष में सहायक; ${above} ऊपर: बाहर शुभचिंतक।`) })
  }

  // ── 12. Troubles in pregnancy ──
  const tr = group('troubles', t('Troubles in pregnancy', 'गर्भकाल की कठिनाइयाँ'))
  const trp = mk(tr)
  {
    const bad = MONTH_LORD.map((m, i) => ({ i, g: m === 'L' ? ll : G.get(m) })).filter((o): o is { i: number; g: GrahaData } => !!o.g && (weak(o.g) || afflicted(o.g)))
    trp('months', bad.length ? 'mixed' : 'good', bad.length
      ? `Weak or afflicted month lords: ${bad.map(o => `${ORD_T[o.i]} (${N(o.g.id, lang)})`).join(', ')}. Take extra care in those months; the depth of affliction decides how serious.`
      : 'All ten month lords are free of weakness and affliction.',
    bad.length
      ? `निर्बल या पीड़ित मास स्वामी: ${bad.map(o => `${o.i + 1}वाँ (${N(o.g.id, lang)})`).join(', ')}। उन महीनों में विशेष सावधानी; पीड़ा की गहराई गंभीरता तय करती है।`
      : 'दसों मास स्वामी निर्बलता और पीड़ा से मुक्त।', 's')
  }
  if (ma && house(ma) === 8 && vip(ma)) soft(tr, 'ma-8', 'Mars in the 8th: classically abortion or miscarriage.', 'मंगल आठवें में: शास्त्रानुसार गर्भपात।')
  else if (ma && house(ma) === 8) trp('ma-8', 'bad', 'Mars in the 8th: the chapter reads abortion or miscarriage, whatever else the chart shows.', 'मंगल आठवें में: अध्याय गर्भपात पढ़ता है, कुंडली में और कुछ भी हो।', 'g')
  if (ma && [1, 5].includes(house(ma))) {
    const w = [sa, ra].filter((x): x is GrahaData => !!x && (x.rashi === ma.rashi || (x.id === 'Sa' && ith(ma, x))))
    if (w.length) {
      const juA = !!ju && (aspects(ju, ma.rashi) || ju.rashi === ma.rashi)
      trp('ma-1-5', juA ? 'mixed' : 'bad', `Mars in the ${H(house(ma))} with ${list(w.map(x => x.id), lang)}: problems at childbirth. ${juA ? 'Jupiter\'s aspect: the pregnancy goes on in spite of them.' : 'No aspect of Jupiter: it may end in miscarriage.'}`, `मंगल ${house(ma)}वें में ${list(w.map(x => x.id), lang)} के साथ: प्रसव में कठिनाई। ${juA ? 'गुरु की दृष्टि: कठिनाइयों के बाद भी गर्भ चलेगा।' : 'गुरु की दृष्टि नहीं: गर्भपात हो सकता है।'}`, 's')
    }
  }
  if (sa && ma && ju && house(sa) === 1 && house(ma) === 8 && KENDRA.includes(house(ju))) trp('sa-ma-ju', 'bad', 'Saturn in the Lagna, Mars in the 8th and Jupiter in a kendra: abortion.', 'शनि लग्न में, मंगल आठवें, गुरु केंद्र में: गर्भपात।', 'g')
  {
    const which = c.querist === 'male' ? bs : c.querist === 'female' ? ks : null
    if (which) {
      const mal = malOnSign(which.sign)
      if (mal.length) trp('sphuta-mal', 'bad', `The ${c.querist === 'male' ? 'beeja' : 'kshetra'} sphuta (${S(which.sign, lang)}) under malefics (${list(mal.map(x => x.id), lang)}): difficulties at childbirth.`, `${c.querist === 'male' ? 'बीज' : 'क्षेत्र'} स्फुट (${S(which.sign, lang)}) पाप प्रभाव (${list(mal.map(x => x.id), lang)}) में: प्रसव में कठिनाई।`, 's')
    }
  }
  if (ma) {
    const tied = [ll, l5, mo, ju].filter((x, i, a): x is GrahaData => !!x && x.id !== 'Ma' && a.findIndex(y => y?.id === x.id) === i && ith(ma, x))
    if (tied.length) {
      const en = `Mars, karaka of miscarriage, in close ithsala with ${list(tied.map(x => x.id), lang)}: danger to the pregnancy; the gap in degrees times it.`, h = `गर्भपात कारक मंगल का ${list(tied.map(x => x.id), lang)} से निकट इत्थशाल: गर्भ को संकट; अंशों का अंतर समय बताता है।`
      if (vip(ma)) soft(tr, 'ma-ith', en, h); else trp('ma-ith', 'bad', en, h, 's')
    }
  }
  if (ve && ma && pac(ve, ma) && vip(ma)) soft(tr, 've-ma', 'Venus and Mars joined or in mutual aspect: classically abortion.', 'शुक्र और मंगल युत या परस्पर दृष्टि में: शास्त्रानुसार गर्भपात।')
  else if (ve && ma && pac(ve, ma)) {
    const lk = link(ve, ma)
    const how = lk?.type === 'ithasala' ? (lk.aspect === 'friendly' ? L(' A friendly ithsala: by choice.', ' मित्र इत्थशाल: इच्छा से।') : lk.aspect === 'hostile' ? L(' A hostile ithsala: accidental, not by choice.', ' शत्रु इत्थशाल: आकस्मिक, इच्छा से नहीं।') : '') : ''
    trp('ve-ma', 'bad', `Venus and Mars joined or in mutual aspect: abortion is shown.${how}`, `शुक्र और मंगल युत या परस्पर दृष्टि में: गर्भपात का संकेत।${how}`, 's')
  }
  if (ma && ju && ju.rashi === nth(ma.rashi, 4) && vip(ma)) soft(tr, 'ma-4-ju', 'Mars aspects Jupiter by its 4th aspect: classically repeated losses.', 'मंगल की चौथी दृष्टि गुरु पर: शास्त्रानुसार बार-बार हानि।')
  else if (ma && ju && ju.rashi === nth(ma.rashi, 4)) trp('ma-4-ju', 'bad', 'Mars aspects Jupiter by its 4th aspect: repeated losses from a gynaecological cause.', 'मंगल की चौथी दृष्टि गुरु पर: स्त्री रोग कारण से बार-बार हानि।', 's')

  // ── 13. Mode of delivery ──
  const dl = group('delivery', t('Mode of delivery', 'प्रसव का प्रकार'))
  if (ma) {
    const targets: Array<{ s: Rashi; n: T }> = [
      { s: signH(5), n: t('the 5th', 'पंचम') },
      ...(l5 && l5.id !== 'Ma' ? [{ s: l5.rashi, n: t('the 5th lord', 'पंचमेश') }] : []),
      ...(ju ? [{ s: ju.rashi, n: t('Jupiter', 'गुरु') }, { s: nth(ju.rashi, 5), n: t('the 5th from Jupiter', 'गुरु से पंचम') }] : []),
    ]
    let level = 0
    const hits: string[] = []
    for (const x of targets) {
      const d = houseFrom(ma.rashi, x.s)
      const lv = d === 1 || d === 7 ? 1 : d === 4 ? 2 : d === 8 ? 3 : 0
      if (lv) { level = Math.max(level, lv); hits.push(P(x.n, lang)) }
    }
    const danger = [ma, l5, ju, l8].filter((x, i, a): x is GrahaData => !!x && a.findIndex(y => y?.id === x.id) === i).some(x => [sa, ra, ke].some(y => y && y.id !== x.id && (y.rashi === x.rashi || aspects(y, x.rashi))) || house(x) === 8)
    const kind = [t('', ''), t('a mild intervention (forceps)', 'हल्का हस्तक्षेप (फोरसेप्स)'), t('a caesarean section', 'शल्य प्रसव'), t('surgery with risk', 'जोखिम सहित शल्य')][level]
    dl.push({ id: 'mars', tone: level ? (level === 3 || danger ? 'bad' : 'mixed') : 'good', text: level
      ? L(`Mars ${level === 1 ? 'joins or aspects by its 7th' : level === 2 ? 'aspects by its 4th' : 'aspects by its 8th'} ${hits.join(', ')}: ${P(kind, lang)}.${danger ? ' Saturn, the nodes or the 8th add to the risk.' : ''}`, `मंगल की ${level === 1 ? 'युति या सातवीं दृष्टि' : level === 2 ? 'चौथी दृष्टि' : 'आठवीं दृष्टि'} ${hits.join(', ')} पर: ${P(kind, lang)}।${danger ? ' शनि, राहु-केतु या आठवाँ जोखिम बढ़ाते हैं।' : ''}`)
      : L('Mars bears on none of the 5th, its lord, Jupiter or the 5th from Jupiter: a normal delivery.', 'मंगल का पंचम, पंचमेश, गुरु या गुरु से पंचम पर प्रभाव नहीं: सामान्य प्रसव।') })
  }

  // ── 14. Time of delivery ──
  const tm = group('timing', t('Age of pregnancy and time of delivery', 'गर्भ की आयु और प्रसव का समय'))
  let months: ChildrenReading['months']
  {
    const gone = Math.floor(ascDeg / (30 / 9))
    const vm = ve ? (house(ve) >= 9 ? houseFrom(signH(5), ve.rashi) : house(ve)) : 0
    months = { venus: vm, lagna: gone, remaining: 9 - gone }
    tm.push({ id: 'lagna-nav', tone: 'neutral', text: L(`${gone} navamshas of the Lagna have passed: ${gone} months gone, in the ${H(gone + 1)} month; ${9 - gone} navamshas remain to delivery.`, `लग्न के ${gone} नवांश बीते: ${gone} महीने बीते, ${gone + 1}वाँ महीना चल रहा; प्रसव तक ${9 - gone} नवांश शेष।`) })
    if (ve) tm.push({ id: 'venus', tone: 'neutral', text: L(`Venus is ${H(vm)} from the ${house(ve) >= 9 ? '5th (it is in the 9th or beyond)' : 'Lagna'}: about ${vm} months pregnant. The author prefers this count.`, `शुक्र ${house(ve) >= 9 ? 'पंचम (वह नवम या आगे है)' : 'लग्न'} से ${vm}वाँ: लगभग ${vm} महीने का गर्भ। लेखक यही गणना पसंद करते हैं।`) })
  }
  if (c.isDay != null) {
    const diurnal = !isNocturnal(asc)
    const byQuery = c.isDay && diurnal ? 'day' : !c.isDay && !diurnal ? 'night' : null
    let when: 'day' | 'night' | null = byQuery
    let why = ''
    if (!when && ll) {
      const d = (DAY_STRONG.has(ll.id) ? 1 : 0) + (isNocturnal(ll.rashi) ? 0 : 1) + (c.horaLord && DAY_STRONG.has(c.horaLord) ? 1 : 0)
      const n = (NIGHT_STRONG.has(ll.id) ? 1 : 0) + (isNocturnal(ll.rashi) ? 1 : 0) + (c.horaLord && NIGHT_STRONG.has(c.horaLord) ? 1 : 0)
      when = d > n ? 'day' : n > d ? 'night' : null
      why = L(' (the query and Lagna disagree; decided by the Lagna lord, its sign and the hora lord)', ' (प्रश्न और लग्न में मतभेद; लग्नेश, उसकी राशि और होरा स्वामी से निर्णय)')
    }
    tm.push({ id: 'day-night', tone: 'neutral', text: when ? L(`Birth by ${when}${why}.`, `जन्म ${when === 'day' ? 'दिन' : 'रात'} में${why}।`) : L('Day or night birth: the pointers are evenly split.', 'दिन या रात में जन्म: संकेत बराबर बँटे।') })
  }
  if (ll) {
    const best = seven.filter(x => x.id !== ll.id).map(x => ({ x, lk: tajikaLink(ll, x) })).filter(o => o.lk.type === 'ithasala').sort((a, b) => a.lk.gap - b.lk.gap)[0]
    if (best) tm.push({ id: 'll-ith', tone: 'neutral', text: L(`Lagna lord's closest ithsala is with ${N(best.x.id, lang)}, ${best.lk.gap}° apart${best.lk.daysAtCurrentSpeed != null ? ` (about ${best.lk.daysAtCurrentSpeed} days at present speeds)` : ''}. Convert the degrees by house and sign type, as in the chapter's examples.`, `लग्नेश का निकटतम इत्थशाल ${N(best.x.id, lang)} से, ${best.lk.gap}° दूर${best.lk.daysAtCurrentSpeed != null ? ` (वर्तमान गति से लगभग ${best.lk.daysAtCurrentSpeed} दिन)` : ''}। अंशों को भाव और राशि प्रकार से बदलें, जैसे अध्याय के उदाहरणों में।`) })
  }

  // ── 15. No children (beeja and kshetra) ──
  const dn = group('denial', t('Beeja, kshetra and denial', 'बीज, क्षेत्र और निषेध'))
  const dnp = mk(dn)
  let beeja: ChildrenReading['beeja'], kshetra: ChildrenReading['kshetra']
  if (bs) {
    const bh = houseFrom(asc, bs.sign)
    const strong = isOdd(bs.sign) && isOdd(bs.nav) && GOOD_HOUSE.includes(bh) && benOnSign(bs.sign).length > 0
    beeja = { lon: bs.lon, sign: bs.sign, strong }
    const parts = [isOdd(bs.sign) ? L('odd sign', 'विषम राशि') : L('even sign', 'सम राशि'), isOdd(bs.nav) ? L('odd navamsha', 'विषम नवांश') : L('even navamsha', 'सम नवांश'), L(`${H(bh)} house`, `${bh}वाँ भाव`), benOnSign(bs.sign).length ? L(`benefics ${list(benOnSign(bs.sign).map(x => x.id), lang)}`, `शुभ ${list(benOnSign(bs.sign).map(x => x.id), lang)}`) : L('no benefic', 'कोई शुभ नहीं')]
    dnp('beeja', strong ? 'good' : isOdd(bs.sign) ? 'mixed' : 'bad', `Beeja sphuta (Jupiter + Sun + Venus) ${S(bs.sign, lang)} ${(bs.lon % 30).toFixed(0)}°: ${parts.join(', ')}. ${strong ? 'The seed is strong.' : isOdd(bs.sign) ? 'Partly strong.' : 'An even sign: the seed lacks strength to fertilize.'}`, `बीज स्फुट (गुरु + सूर्य + शुक्र) ${S(bs.sign, lang)} ${(bs.lon % 30).toFixed(0)}°: ${parts.join(', ')}। ${strong ? 'बीज बली।' : isOdd(bs.sign) ? 'आंशिक बल।' : 'सम राशि: बीज में निषेचन का बल नहीं।'}`)
  }
  if (ks) {
    const kh = houseFrom(asc, ks.sign)
    const strong = !isOdd(ks.sign) && !isOdd(ks.nav) && benOnSign(ks.sign).length > 0
    kshetra = { lon: ks.lon, sign: ks.sign, strong }
    const parts = [isOdd(ks.sign) ? L('odd sign', 'विषम राशि') : L('even sign', 'सम राशि'), isOdd(ks.nav) ? L('odd navamsha', 'विषम नवांश') : L('even navamsha', 'सम नवांश'), L(`${H(kh)} house`, `${kh}वाँ भाव`), benOnSign(ks.sign).length ? L(`benefics ${list(benOnSign(ks.sign).map(x => x.id), lang)}`, `शुभ ${list(benOnSign(ks.sign).map(x => x.id), lang)}`) : L('no benefic', 'कोई शुभ नहीं')]
    dnp('kshetra', strong ? 'good' : !isOdd(ks.sign) ? 'mixed' : 'bad', `Kshetra sphuta (Jupiter + Moon + Mars) ${S(ks.sign, lang)} ${(ks.lon % 30).toFixed(0)}°: ${parts.join(', ')}. ${strong ? 'The field is strong.' : !isOdd(ks.sign) ? 'Partly strong.' : 'An odd sign: the field lacks strength to sustain growth.'}`, `क्षेत्र स्फुट (गुरु + चंद्र + मंगल) ${S(ks.sign, lang)} ${(ks.lon % 30).toFixed(0)}°: ${parts.join(', ')}। ${strong ? 'क्षेत्र बली।' : !isOdd(ks.sign) ? 'आंशिक बल।' : 'विषम राशि: क्षेत्र में वृद्धि संभालने का बल नहीं।'}`)
  }
  {
    const three = [ju, l5, l7].filter((x, i, a): x is GrahaData => !!x && a.findIndex(y => y?.id === x.id) === i)
    if (three.length && three.every(x => weak(x) && (malOn(x).length || inSign(x.rashi).some(y => y.id !== x.id && isMal(y))))) dnp('ju-l5-l7', 'bad', `Jupiter, the 5th lord and the 7th lord all weak and under malefics: no children shown.`, 'गुरु, पंचमेश और सप्तमेश सभी निर्बल और पाप प्रभाव में: संतान का निषेध।', 'p', 2)
  }
  if (l5 && debil(l5) && DUSTHANA.includes(house(l5)) && malOn(l5).length && inH(5).some(isMal)) dnp('l5-debil', 'bad', `Debilitated 5th lord ${N(l5.id, lang)} in the ${H(house(l5))} under malefics, and a malefic in the 5th: denial.`, `नीच पंचमेश ${N(l5.id, lang)} ${house(l5)}वें में पाप प्रभाव सहित, और पंचम में पाप ग्रह: निषेध।`, 'p', 2)
  {
    const from = [asc, ...(mo ? [mo.rashi] : []), ...(ju ? [ju.rashi] : [])]
    if (from.every(f => inSign(nth(f, 5)).some(isMal) && !benOnSign(nth(f, 5)).length)) dnp('three-5ths', 'bad', 'The 5th from the Lagna, the Moon and Jupiter all hold malefics with no benefic: denial.', 'लग्न, चंद्र और गुरु तीनों से पंचम में पाप ग्रह, कोई शुभ नहीं: निषेध।', 'p', 2)
  }

  // ── 16. Adoption ──
  const ad = group('adoption', t('Children by adoption', 'गोद द्वारा संतान'))
  const mandi5 = mandiSign != null && mandiSign === signH(5)
  if (inH(5).some(isMal) && mandi5) ad.push({ id: 'mal-mandi-5', tone: 'bad', text: L('Malefics with Mandi in the 5th: past-life karma bars the promise; propitiation is advised.', 'पंचम में पाप ग्रह मांदी सहित: पूर्व कर्म वचन रोकते हैं; उपाय की सलाह।') }), con++
  if ([3, 6, 10, 11].includes(signH(5)) && sa && house(sa) === 5 && mandi5) ad.push({ id: 'adopt-sa-mandi', tone: 'mixed', text: L('The 5th in a sign of Mercury or Saturn, holding Saturn and Mandi: a child may come by adoption.', 'पंचम बुध या शनि की राशि में, शनि और मांदी सहित: संतान गोद से हो सकती है।') })
  if (l9 && house(l9) === 8 && ju && [1, 9].includes(house(ju)) && !weak(ju)) ad.push({ id: 'adopt-l9-8', tone: 'mixed', text: L(`9th lord ${N(l9.id, lang)} in the 8th, with Jupiter well placed in the ${H(house(ju))} aspecting the 5th: a child comes, perhaps by adoption.`, `नवमेश ${N(l9.id, lang)} आठवें में, और गुरु ${house(ju)}वें में सुस्थित होकर पंचम पर दृष्टि: संतान आएगी, संभवतः गोद से।`) })
  if (!ad.length) ad.push({ id: 'none', tone: 'neutral', text: mandiSign == null ? L('No adoption combination (Mandi not available, so its rules are not checked).', 'गोद का कोई योग नहीं (मांदी उपलब्ध नहीं, उसके नियम नहीं जाँचे)।') : L('No adoption combination.', 'गोद का कोई योग नहीं।') })

  // ── 17. Difficulties in getting children ──
  const df = group('difficulty', t('Difficulties in getting children', 'संतान प्राप्ति में कठिनाई'))
  const dfp = (id: string, tone: ChildrenTone, en: string, h: string) => mk(df)(id, tone, en, h, 'n')
  {
    const s5 = signH(5), mal = malOnSign(s5)
    if (papaKartari(s5) || mal.length) dfp('h5', 'bad', `The 5th house ${papaKartari(s5) ? 'hemmed by malefics' : ''}${papaKartari(s5) && mal.length ? L(' and ', ' और ') : ''}${mal.length ? L(`under ${list(mal.map(x => x.id), lang)}`, `${list(mal.map(x => x.id), lang)} के प्रभाव में`) : ''}: difficulty.`, `पंचम भाव ${papaKartari(s5) ? 'पाप कर्तरी में' : ''}${papaKartari(s5) && mal.length ? ' और ' : ''}${mal.length ? `${list(mal.map(x => x.id), lang)} के प्रभाव में` : ''}: कठिनाई।`)
  }
  if (l5) {
    const why: string[] = []
    if (malOn(l5).length || inSign(l5.rashi).some(y => y.id !== l5.id && isMal(y))) why.push(L('under malefics', 'पाप प्रभाव में'))
    if (DUSTHANA.includes(house(l5))) why.push(L(`in the ${H(house(l5))}`, `${house(l5)}वें में`))
    if (debil(l5)) why.push(L('debilitated', 'नीच'))
    if (l5.isCombust) why.push(L('combust', 'अस्त'))
    if (why.length) dfp('l5', 'bad', `5th lord ${N(l5.id, lang)} ${why.join(', ')}: difficulty.`, `पंचमेश ${N(l5.id, lang)} ${why.join(', ')}: कठिनाई।`)
  }
  {
    const nodes = [ra, ke].filter((x): x is GrahaData => !!x && house(x) === 5)
    if (nodes.length && !aspOnly(signH(5)).some(isBen)) dfp('node-5', 'bad', `${N(nodes[0].id, lang)} in the 5th with no benefic aspect: difficulty.`, `${N(nodes[0].id, lang)} पंचम में, कोई शुभ दृष्टि नहीं: कठिनाई।`)
  }
  {
    const refs = [{ s: ju?.rashi, n: t('Jupiter', 'गुरु') }, { s: mo?.rashi, n: t('the Moon', 'चंद्र') }, { s: bs?.sign, n: t('the beeja sphuta', 'बीज स्फुट') }, { s: ks?.sign, n: t('the kshetra sphuta', 'क्षेत्र स्फुट') }]
      .filter((r): r is { s: Rashi; n: T } => r.s != null)
      .filter(r => { const f = nth(r.s, 5); const lf = G.get(lordOf(f)); return malOnSign(f).length > 0 && !!lf && (malOn(lf).length > 0 || inSign(lf.rashi).some(y => y.id !== lf.id && isMal(y))) })
    if (refs.length) dfp('from-refs', 'bad', `Counted from ${refs.map(r => P(r.n, lang)).join(', ')}, both the 5th and its lord are under malefics.`, `${refs.map(r => P(r.n, lang)).join(', ')} से गिनने पर पंचम और उसका स्वामी दोनों पाप प्रभाव में।`)
  }
  if (!df.length) df.push({ id: 'none', tone: 'good', text: L('No marked difficulty from the 5th house or its lord.', 'पंचम भाव या स्वामी से कोई विशेष कठिनाई नहीं।') })

  // ── 18. Curses (the chapter's karmic reading) ──
  const cu = group('curses', t('Karmic causes (curses)', 'कर्म कारण (शाप)'))
  const cuN = (id: string, en: string, h: string) => cu.push({ id, tone: 'mixed', text: L(en, h) })
  if (ra && mandiSign != null && (ra.rashi === mandiSign)) {
    const on5 = [signH(5), ...(l5 ? [l5.rashi] : [])].includes(ra.rashi)
    cuN('ra-mandi', `Rahu with Mandi${on5 ? ' on the 5th or its lord' : ''}: a curse from past deeds (shrapa)${on5 ? ' bearing on children' : ''}.`, `राहु मांदी के साथ${on5 ? ' पंचम या पंचमेश पर' : ''}: पूर्व कर्मों का शाप${on5 ? ', संतान पर प्रभाव' : ''}।`)
  }
  if (l5 && l10 && DUSTHANA.includes(house(l5)) && DUSTHANA.includes(house(l10)) && malOn(l5).length && malOn(l10).length) cuN('l5-l10', '5th and 10th lords in dusthanas under malefics: past deeds of mind or body weigh on children.', 'पंचमेश और दशमेश दुःस्थान में पाप प्रभाव सहित: मन या शरीर के पूर्व कर्म संतान पर भारी।')
  if (mandi5 && l6 && afflicted(l6) && [ll, l5, ju].some(x => x && (weak(x) || afflicted(x)))) cuN('enemies', 'Mandi in the 5th with an afflicted 6th lord and a weak Lagna lord, 5th lord or Jupiter: the chapter reads ill will or black magic by enemies.', 'पंचम में मांदी, पीड़ित षष्ठेश, और निर्बल लग्नेश, पंचमेश या गुरु: अध्याय शत्रुओं का द्वेष या अभिचार पढ़ता है।')
  if (l5 && malOnSign(signH(5)).length && afflicted(l5) && !benOnSign(signH(5)).length && !benOn(l5).length) cuN('divine', '5th house and lord afflicted with no benefic influence: the chapter reads divine displeasure; propitiate the deities.', 'पंचम भाव और स्वामी पीड़ित, कोई शुभ प्रभाव नहीं: अध्याय दैवी अप्रसन्नता पढ़ता है; देवताओं का पूजन करें।')
  {
    const s59 = [signH(5), signH(9)]
    const satOn = !!sa && s59.includes(sa.rashi), mandiOn = mandiSign != null && s59.includes(mandiSign)
    if (satOn || mandiOn) {
      const mother = !!mo && afflicted(mo) && malOnSign(signH(4)).length > 0
      const father = !!su && afflicted(su) && malOnSign(signH(9)).length > 0
      cuN('ancestors', `${[satOn ? L('Saturn', 'शनि') : '', mandiOn ? L('Mandi', 'मांदी') : ''].filter(Boolean).join(L(' and ', ' और '))} in the 5th or 9th: ${mother ? 'with the 4th and Moon afflicted, a mother\'s curse; ' : ''}${father ? 'with the 9th and Sun afflicted, a father\'s curse; ' : ''}the ancestors' displeasure.`, `${[satOn ? 'शनि' : '', mandiOn ? 'मांदी' : ''].filter(Boolean).join(' और ')} पंचम या नवम में: ${mother ? 'चौथा और चंद्र पीड़ित, माता का शाप; ' : ''}${father ? 'नवम और सूर्य पीड़ित, पिता का शाप; ' : ''}पितरों की अप्रसन्नता।`)
    }
  }
  if (ra && (house(ra) === 5 || (l5 && l5.rashi === ra.rashi)) && !onSign(ra.rashi, 'Ra').some(x => x.id !== 'Ke' && isBen(x))) cuN('serpent', `Rahu ${house(ra) === 5 ? 'in the 5th' : 'with the 5th lord'} with no benefic influence: the chapter reads a serpent curse; it advises wearing a serpent replica as propitiation.`, `राहु ${house(ra) === 5 ? 'पंचम में' : 'पंचमेश के साथ'}, कोई शुभ प्रभाव नहीं: अध्याय सर्प शाप पढ़ता है; उपाय के रूप में सर्प प्रतिमा धारण की सलाह।`)
  if (!cu.length) cu.push({ id: 'none', tone: 'neutral', text: mandiSign == null ? L('No curse combination (Mandi not available; its rules not checked).', 'कोई शाप योग नहीं (मांदी उपलब्ध नहीं; उसके नियम नहीं जाँचे)।') : L('No curse combination.', 'कोई शाप योग नहीं।') })

  // ── 19. Sterility and infertility ──
  const inf = group('infertility', t('Causes of infertility', 'बाँझपन के कारण'))
  const ip = (id: string, tone: ChildrenTone, en: string, h: string, b: Bucket = 'n') => mk(inf)(id, tone, en, h, b)
  inf.push({ id: 'medical', tone: 'neutral', text: L('Infertility can lie with either partner or both. These are pointers for counselling; send the couple to a doctor. The astrologer\'s role is only supplementary.', 'बाँझपन किसी भी साथी या दोनों में हो सकता है। ये परामर्श के संकेत हैं; दंपति को चिकित्सक के पास भेजें। ज्योतिषी की भूमिका केवल सहायक है।') })
  if (su && sa && house(su) === 8 && house(sa) === 8 && [5, 10, 11].includes(su.rashi)) ip('su-sa-8', 'bad', 'The Sun and Saturn in the 8th in a sign of either: barrenness shown for the wife.', 'सूर्य और शनि आठवें में, उनमें से किसी की राशि में: पत्नी में बाँझपन का संकेत।')
  if (mo && me && house(mo) === 8 && house(me) === 8) ip('mo-me-8', 'bad', 'The Moon and Mercury in the 8th: sterility shown.', 'चंद्र और बुध आठवें में: बाँझपन का संकेत।')
  if (l8 && house(l8) === 8) ip('l8-8', 'bad', `8th lord ${N(l8.id, lang)} in the 8th: inability to bear children shown.`, `अष्टमेश ${N(l8.id, lang)} आठवें में: संतान धारण की अक्षमता का संकेत।`)
  {
    const dm = inH(5).filter(x => isMal(x) && debil(x) && onSign(x.rashi, x.id).some(y => isMal(y)))
    if (dm.length) ip('debil-mal-5', 'bad', `Debilitated malefic ${list(dm.map(x => x.id), lang)} in the 5th under another malefic: barrenness shown.`, `नीच पाप ग्रह ${list(dm.map(x => x.id), lang)} पंचम में दूसरे पाप ग्रह के प्रभाव में: बाँझपन का संकेत।`)
  }
  const blockAt = (s: Rashi) => nine.filter(x => x.rashi === s && (x.id === 'Sa' || ((x.id === 'Ra' || x.id === 'Ke') && !aspOnly(s).some(isBen))))
  if (bs) {
    const why: string[] = []
    const mal = malOnSign(bs.sign)
    if (mal.length) why.push(L(`under ${list(mal.map(x => x.id), lang)}`, `${list(mal.map(x => x.id), lang)} के प्रभाव में`))
    if (!isOdd(bs.sign)) why.push(L('in an even sign', 'सम राशि में'))
    if (houseFrom(asc, bs.sign) === 8) why.push(L('in the 8th', 'आठवें में'))
    if (l8 && l8.rashi === bs.sign) why.push(L('with the 8th lord', 'अष्टमेश के साथ'))
    if (why.length >= 2) ip('sperm', 'bad', `Beeja sphuta ${why.join(', ')}: weak or ineffective sperm.`, `बीज स्फुट ${why.join(', ')}: निर्बल या अप्रभावी शुक्राणु।`)
    const b7 = blockAt(nth(bs.sign, 7))
    if (b7.length) ip('vas', 'bad', `${list(b7.map(x => x.id), lang)} in the 7th from the beeja sphuta: a blocked path for the sperm (vas deferens).`, `बीज स्फुट से सातवें में ${list(b7.map(x => x.id), lang)}: शुक्राणु का मार्ग अवरुद्ध।`)
    if (ju && (ju.rashi === nth(bs.sign, 6) || lordOf(nth(bs.sign, 6)) === ju.id || (G.get(lordOf(nth(bs.sign, 6))) && pac(ju, G.get(lordOf(nth(bs.sign, 6)))!))) && afflicted(ju)) ip('hormone-m', 'bad', 'Afflicted Jupiter tied to the 6th from the beeja sphuta: a hormonal cause on the man\'s side.', 'बीज स्फुट से छठे से जुड़ा पीड़ित गुरु: पुरुष पक्ष में हार्मोन कारण।')
    else if (ju && ju.rashi === nth(bs.sign, 6)) ip('hormone-m', 'mixed', 'Jupiter in the 6th from the beeja sphuta: look for a hormonal cause on the man\'s side.', 'बीज स्फुट से छठे में गुरु: पुरुष पक्ष में हार्मोन कारण देखें।')
  }
  if (mo && afflicted(mo)) ip('ovary', 'bad', 'The Moon afflicted: a problem with ovulation is shown.', 'चंद्र पीड़ित: अंडोत्सर्ग में समस्या का संकेत।')
  if (ks) {
    const why: string[] = []
    const mal = malOnSign(ks.sign)
    if (mal.length) why.push(L(`under ${list(mal.map(x => x.id), lang)}`, `${list(mal.map(x => x.id), lang)} के प्रभाव में`))
    if (isOdd(ks.sign)) why.push(L('in an odd sign', 'विषम राशि में'))
    if (houseFrom(asc, ks.sign) === 8) why.push(L('in the 8th', 'आठवें में'))
    if (l8 && l8.rashi === ks.sign) why.push(L('with the 8th lord', 'अष्टमेश के साथ'))
    if (why.length >= 2) ip('uterus', 'bad', `Kshetra sphuta ${why.join(', ')}: the uterus may not sustain growth.`, `क्षेत्र स्फुट ${why.join(', ')}: गर्भाशय वृद्धि न संभाल सके।`)
    const k7 = blockAt(nth(ks.sign, 7))
    if (k7.length) ip('tubes', 'mixed', `${list(k7.map(x => x.id), lang)} in the 7th from the kshetra sphuta: the author's untested pointer to a tubal blockage.`, `क्षेत्र स्फुट से सातवें में ${list(k7.map(x => x.id), lang)}: लेखक का अपरीक्षित संकेत, नलिका अवरोध।`)
    if (ju && ju.rashi === nth(ks.sign, 6)) ip('hormone-f', afflicted(ju) ? 'bad' : 'mixed', 'Jupiter in the 6th from the kshetra sphuta: look for a hormonal cause on the woman\'s side.', 'क्षेत्र स्फुट से छठे में गुरु: स्त्री पक्ष में हार्मोन कारण देखें।')
  }
  if (ju && (malOn(ju).length || inNodeAxis(ju))) ip('ju-growth', 'bad', `Jupiter under malefics${inNodeAxis(ju) ? ' and on the node axis' : ''}: the foetus may not grow; a hormonal cause.`, `गुरु पाप प्रभाव में${inNodeAxis(ju) ? ' और राहु-केतु अक्ष पर' : ''}: भ्रूण वृद्धि में बाधा; हार्मोन कारण।`, 's')

  // ── 20. Saptamsha ──
  if (c.d7) {
    const sp7 = group('saptamsha', t('Saptamsha (D7) check', 'सप्तांश (D7) जाँच'))
    const d7 = c.d7
    const with7 = (id: GrahaId) => NINE.filter(x => x !== id && d7[x] != null && d7[x] === d7[id])
    if (d7.Ju != null) {
      const w = with7('Ju').filter(x => MALEFIC.has(x))
      const db = d7.Ju === 10
      sp7.push({ id: 'd7-ju', tone: db || w.length ? 'bad' : 'good', text: db || w.length
        ? L(`In the D7, Jupiter is ${db ? 'debilitated' : ''}${db && w.length ? ' and ' : ''}${w.length ? `with ${list(w, lang)}` : ''}: the D7 confirms affliction to the karaka.`, `सप्तांश में गुरु ${db ? 'नीच' : ''}${db && w.length ? ' और ' : ''}${w.length ? `${list(w, lang)} के साथ` : ''}: सप्तांश कारक की पीड़ा की पुष्टि करता है।`)
        : L(`In the D7, Jupiter in ${S(d7.Ju, lang)}, free of malefics.`, `सप्तांश में गुरु ${S(d7.Ju, lang)} में, पाप मुक्त।`) })
    }
    if (d7.Ma != null && c.d7Asc != null) {
      const l57 = lordOf(nth(c.d7Asc, 5))
      const tie = d7.Ma === nth(c.d7Asc, 5) || (l57 !== 'Ma' && d7[l57] === d7.Ma) || d7.Ju === d7.Ma
      if (tie) sp7.push({ id: 'd7-ma', tone: 'mixed', text: L('In the D7, Mars joins the 5th, its lord or Jupiter: supports a surgical delivery.', 'सप्तांश में मंगल पंचम, उसके स्वामी या गुरु से युत: शल्य प्रसव का समर्थन।') })
    }
    if (d7.Mo != null && with7('Mo').some(x => MALEFIC.has(x))) sp7.push({ id: 'd7-mo', tone: 'bad', text: L('In the D7, the Moon is with malefics: confirms an ovulation problem.', 'सप्तांश में चंद्र पाप ग्रहों के साथ: अंडोत्सर्ग समस्या की पुष्टि।') })
  }

  // ── Verdicts ──
  const promise: ChildrenReading['promise']['verdict'] = pro >= con + 2 ? 'promised' : con >= pro + 2 ? 'denied' : 'doubtful'
  const pv: ChildrenReading['pregnancy']['verdict'] = pSigns === 0 || pAgainst > pSigns ? 'not-indicated' : pSigns >= pAgainst + 2 ? 'indicated' : 'mixed'
  const sv: ChildrenReading['safety']['verdict'] = sCon >= sPro + 2 ? 'risky' : sPro >= sCon + 2 ? 'safe' : 'mixed'
  return {
    groups,
    promise: { verdict: promise, for: pro, against: con },
    pregnancy: { verdict: pv, signs: pSigns, against: pAgainst },
    sex: { verdict: sexV, by: sexBy, male, female },
    pace,
    safety: { verdict: sv, for: sPro, against: sCon },
    grave,
    twins,
    ...(beeja ? { beeja } : {}),
    ...(kshetra ? { kshetra } : {}),
    ...(months ? { months } : {}),
  }
}

// ── Reference ─────────────────────────────────────────────────

export interface ChildrenSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'scope', title: t('Using a children prashna', 'संतान प्रश्न का प्रयोग'),
    points: [
      t('The 5th house and its lord are the karyesh, Jupiter the karaka. Read them from the Lagna, the Moon, Jupiter and the two sphutas.', 'पंचम भाव और उसका स्वामी कार्येश, गुरु कारक। इन्हें लग्न, चंद्र, गुरु और दोनों स्फुटों से पढ़ें।'),
      t('Questions of health, pregnancy and fertility go to a doctor first; the chart is for counselling and timing.', 'स्वास्थ्य, गर्भ और प्रजनन के प्रश्न पहले चिकित्सक के पास; कुंडली परामर्श और समय के लिए है।'),
      t('Whether a child is legitimate is judged only when that exact question is asked (a strong or exalted 5th lord, or the Moon or Mercury in the 5th tied to its lord, says yes); never raise it unasked.', 'संतान वैध है या नहीं, यह केवल ठीक यही प्रश्न पूछे जाने पर देखें (बली या उच्च पंचमेश, या पंचम में चंद्र या बुध का उसके स्वामी से संबंध, हाँ कहते हैं); बिना पूछे कभी न उठाएँ।'),
    ],
  },
  {
    id: 'promise', title: t('Promise and conception', 'वचन और गर्भधारण'),
    points: [
      t('Lagna lord or Moon in the 5th, or the 5th lord in the Lagna, or the two linked in good houses, or in ithsala: progeny promised, within the year if asked so. Jupiter on the 5th or its lord: always some promise.', 'लग्नेश या चंद्र पंचम में, या पंचमेश लग्न में, या शुभ भावों में दोनों का संबंध, या इत्थशाल: संतान का वचन, पूछा हो तो वर्ष के भीतर। पंचम या पंचमेश पर गुरु: वचन सदा।'),
      t('Lagna lord and the 5th lord from it combust: the man cannot fertilize. Arudha lord and the 9th lord from it combust: the woman\'s field is weak.', 'लग्नेश और उससे पंचमेश अस्त: पुरुष निषेचन में अक्षम। आरूढ़ेश और उससे नवमेश अस्त: स्त्री का क्षेत्र निर्बल।'),
      t('Conception in the year Mars (blood) and Venus (seed) transit a good sign of the chart together. Lagna in the Sun\'s hora with the breath in the left nostril, or the Moon\'s hora with the right: a child soon.', 'गर्भ उस वर्ष जब मंगल (रक्त) और शुक्र (बीज) साथ में कुंडली की शुभ राशि में गोचर करें। सूर्य होरा में लग्न और बाईं नासिका में श्वास, या चंद्र होरा और दाईं: शीघ्र संतान।'),
    ],
  },
  {
    id: 'pregnancy', title: t('Pregnancy or not', 'गर्भ है या नहीं'),
    points: [
      t('Signs: benefics in the 5th and 11th; Mercury in the Lagna; a fixed Lagna held and aspected by benefics; the Sun, Moon, Mars and Venus in own navamshas; for a man, the Sun and Venus in own sign or navamsha in upachayas (for a woman, the Moon and Mars); Lagna lord and Moon in the 5th; Rahu in the Lagna, Arudha or chatra sign; the 5th lord in a shirshodaya sign; Venus on the Lagna or 5th; the Moon with benefics (with Jupiter a son, with Venus a daughter).', 'संकेत: पंचम और एकादश में शुभ ग्रह; लग्न में बुध; शुभ ग्रहों से युत और दृष्ट स्थिर लग्न; सूर्य, चंद्र, मंगल, शुक्र स्व नवांश में; पुरुष हेतु उपचय में स्वराशि या स्व नवांश में सूर्य और शुक्र (स्त्री हेतु चंद्र और मंगल); लग्नेश और चंद्र पंचम में; राहु लग्न, आरूढ़ या छत्र राशि में; पंचमेश शीर्षोदय राशि में; लग्न या पंचम पर शुक्र; शुभ ग्रहों सहित चंद्र (गुरु सहित पुत्र, शुक्र सहित पुत्री)।'),
      t('No pregnancy: none of these; or the Lagna lord or Moon in an apoklima in ithsala with the Lagna or 5th-house degree (taken at the 5th lord\'s speed) under the 5th lord\'s aspect; or the 5th lord in a fixed navamsha.', 'गर्भ नहीं: इनमें से कोई नहीं; या आपोक्लिम में लग्नेश या चंद्र का लग्न या पंचम अंश (पंचमेश की गति से) से इत्थशाल और पंचमेश की दृष्टि; या स्थिर नवांश में पंचमेश।'),
    ],
  },
  {
    id: 'sex', title: t('Son or daughter', 'पुत्र या पुत्री'),
    points: [
      t('Odd signs are male, even female. The Lagna, Jupiter, Sun and Moon in odd signs and navamshas: a son; by majority when mixed. Jupiter and Sun odd: a son; Moon, Venus and Mars even: a daughter. The Moon odd in ithsala with a male planet: a son; even with a female: a daughter.', 'विषम राशियाँ पुरुष, सम स्त्री। लग्न, गुरु, सूर्य, चंद्र विषम राशि और नवांश में: पुत्र; मिश्रित हो तो बहुमत से। गुरु और सूर्य विषम: पुत्र; चंद्र, शुक्र, मंगल सम: पुत्री। विषम चंद्र का पुरुष ग्रह से इत्थशाल: पुत्र; सम का स्त्री ग्रह से: पुत्री।'),
      t('Confirm by Saturn (odd house a son, even a daughter, in the Lagna a daughter) and by the 5th lord and 5th house: the 5th lord\'s sex (a debilitated male gives a daughter, an exalted female a son), its star lord\'s sex, and the male or female influence on the 5th.', 'शनि से पुष्टि (विषम भाव पुत्र, सम पुत्री, लग्न में पुत्री) और पंचमेश व पंचम से: पंचमेश का लिंग (नीच पुरुष ग्रह पुत्री, उच्च स्त्री ग्रह पुत्र), उसके नक्षत्र स्वामी का लिंग, और पंचम पर पुरुष या स्त्री प्रभाव।'),
      t('Lagna lord and 5th lord in odd houses: a son. The hora lord, male in a male sign, a son; female in a female sign, a daughter. Asked after midday from the dark ashtami to the new Moon: a daughter.', 'लग्नेश और पंचमेश विषम भावों में: पुत्र। होरा स्वामी पुरुष राशि में पुरुष ग्रह, पुत्र; स्त्री राशि में स्त्री ग्रह, पुत्री। कृष्ण अष्टमी से अमावस्या तक दोपहर बाद प्रश्न: पुत्री।'),
      t('Daughters: the Moon in the 5th (even exalted Jupiter there); Venus, the Moon or the 5th lord in even signs or navamshas.', 'पुत्रियाँ: पंचम में चंद्र (वहाँ उच्च गुरु भी); शुक्र, चंद्र या पंचमेश सम राशि या नवांश में।'),
      t('Here the tab decides by the 5th lord first, then the 5th house, then Saturn, then the majority, as the chapter\'s own example does.', 'यहाँ पृष्ठ पहले पंचमेश, फिर पंचम भाव, फिर शनि, फिर बहुमत से निर्णय करता है, जैसा अध्याय का उदाहरण करता है।'),
    ],
  },
  {
    id: 'count', title: t('Early, twins, number', 'शीघ्रता, जुड़वाँ, संख्या'),
    points: [
      t('Lagna lord in the 5th, the 5th lord in the Lagna, or both together in a good house: a child early. Joined only through a nakta yoga: delay.', 'लग्नेश पंचम में, पंचमेश लग्न में, या दोनों शुभ भाव में साथ: शीघ्र संतान। केवल नक्त योग से जुड़े: विलंब।'),
      t('Twins: a dual Lagna held by benefics; the Moon, Venus or Mars in a dual sign or navamsha under Mercury\'s aspect (odd dual signs two sons, even two daughters, both a boy and a girl); a dual Lagna with Mercury on the Lagna or 5th.', 'जुड़वाँ: शुभ ग्रहों सहित द्विस्वभाव लग्न; चंद्र, शुक्र या मंगल द्विस्वभाव राशि या नवांश में बुध की दृष्टि सहित (विषम द्विस्वभाव दो पुत्र, सम दो पुत्रियाँ, दोनों एक पुत्र एक पुत्री); द्विस्वभाव लग्न और लग्न या पंचम पर बुध।'),
      t('Number: strong male and female planets aspecting the 5th; the navamshas gained by the 5th lord (rarely holds today); the 5th in Taurus, Leo, Virgo or Scorpio from the Lagna or Moon under malefics: few; the star-lord chain from the 5th lord until a repeat.', 'संख्या: पंचम पर बली पुरुष और स्त्री ग्रह; पंचमेश के बीते नवांश (आज कम लागू); लग्न या चंद्र से पंचम वृष, सिंह, कन्या या वृश्चिक में पाप प्रभाव सहित: कम; पंचमेश से दोहराव तक नक्षत्र स्वामी श्रृंखला।'),
    ],
  },
  {
    id: 'safety', title: t('Mother, father and child', 'माता, पिता और संतान'),
    points: [
      t('Lagna and Moon hemmed by malefics, no benefic aspect: danger to the mother at birth; a benefic on one eases it, on both a safe delivery. The Moon under Mars, Saturn and a node: danger to the mother; the Sun so: to the father; one malefic only: illness.', 'लग्न और चंद्र पाप कर्तरी में, शुभ दृष्टि नहीं: प्रसव में माता को संकट; एक पर शुभ हो तो कम, दोनों पर सुरक्षित प्रसव। चंद्र मंगल, शनि और राहु-केतु के प्रभाव में: माता को संकट; सूर्य ऐसे: पिता को; केवल एक पाप ग्रह: रोग।'),
      t('Danger to the child: Venus and Jupiter in the 8th; a weak, hemmed or afflicted Jupiter; Venus and Sun in the 8th with malefics and the Lagna hemmed; a malefic combust 12th lord in an apoklima with malefics; Mars and Saturn in the Lagna; the Moon in a sign of Mars or Saturn under them; 5th and 8th lords in exchange, or the 5th lord debilitated or combust under malefics with no benefic on the 5th; Jupiter under Mars, Saturn and a node.', 'संतान को संकट: आठवें में शुक्र और गुरु; निर्बल, कर्तरी में या पीड़ित गुरु; आठवें में शुक्र-सूर्य पाप ग्रहों सहित और लग्न कर्तरी में; आपोक्लिम में पापी अस्त द्वादशेश पाप ग्रहों सहित; लग्न में मंगल-शनि; मंगल या शनि की राशि में उनके प्रभाव में चंद्र; पंचमेश-अष्टमेश परिवर्तन, या पंचम पर बिना शुभ के नीच या अस्त पंचमेश पाप प्रभाव में; मंगल, शनि और राहु-केतु के प्रभाव में गुरु।'),
      t('Healthy, long-lived children: the 5th lord, Moon or a benefic own or exalted in the Lagna, or on the 5th; the 12th lord or Moon in a kendra under benefics; the bright half with the Moon in the 12th among benefics; the 5th hemmed by benefics with its lord on it; a strong 5th lord outside 6, 8, 12 under benefics.', 'स्वस्थ, दीर्घायु संतान: पंचमेश, चंद्र या शुभ ग्रह लग्न में स्वराशि या उच्च, या पंचम पर; द्वादशेश या चंद्र केंद्र में शुभ दृष्टि सहित; शुक्ल पक्ष और बारहवें में शुभ ग्रहों सहित चंद्र; शुभ कर्तरी में पंचम और उस पर उसका स्वामी; 6, 8, 12 से बाहर बली पंचमेश शुभ प्रभाव में।'),
      t('Attendants: planets between the Lagna and the Moon; planets below the horizon are in the labour room, those above wait outside.', 'सहायक: लग्न और चंद्र के बीच ग्रह; क्षितिज के नीचे के ग्रह प्रसव कक्ष में, ऊपर वाले बाहर।'),
    ],
  },
  {
    id: 'months', title: t('Months of pregnancy and their lords', 'गर्भ के मास और उनके स्वामी'),
    rows: MONTH_LORD.map((m, i) => ({ term: t(`${ORD_T[i]} month`, `${i + 1}वाँ मास`), text: m === 'L' ? t('Lagna lord', 'लग्नेश') : t(GRAHA_NAMES[m] ?? m, GRAHA_HI[m] ?? m) })),
    points: [
      t('A weak or afflicted month lord brings trouble in its month; the depth of affliction decides whether it ends in a miscarriage.', 'निर्बल या पीड़ित मास स्वामी अपने मास में कष्ट देता है; पीड़ा की गहराई तय करती है कि गर्भपात तक पहुँचे या नहीं।'),
      t('Mars in the 8th: abortion. Mars in the Lagna or 5th with or in ithsala with Saturn or Rahu: problems; Jupiter\'s aspect keeps the pregnancy going. Saturn in the Lagna, Mars in the 8th, Jupiter in a kendra: abortion. Venus and Mars joined or in mutual aspect: abortion, by choice under a friendly ithsala, accidental under a hostile one. Mars\'s 4th aspect on Jupiter: repeated losses.', 'आठवें में मंगल: गर्भपात। लग्न या पंचम में मंगल, शनि या राहु के साथ या इत्थशाल में: कठिनाई; गुरु की दृष्टि गर्भ बचाए। लग्न में शनि, आठवें मंगल, केंद्र में गुरु: गर्भपात। शुक्र-मंगल युति या परस्पर दृष्टि: गर्भपात, मित्र इत्थशाल में इच्छा से, शत्रु में आकस्मिक। गुरु पर मंगल की चौथी दृष्टि: बार-बार हानि।'),
    ],
  },
  {
    id: 'delivery', title: t('Delivery', 'प्रसव'),
    points: [
      t('Mars on the 5th, its lord, Jupiter or the 5th from Jupiter (in the prashna and the D7): by conjunction or 7th aspect a mild intervention, by 4th aspect a caesarean, by 8th aspect surgery with risk; Saturn, the nodes and the 8th add danger.', 'पंचम, पंचमेश, गुरु या गुरु से पंचम पर मंगल (प्रश्न और सप्तांश में): युति या सातवीं दृष्टि से हल्का हस्तक्षेप, चौथी से शल्य प्रसव, आठवीं से जोखिम सहित शल्य; शनि, राहु-केतु और आठवाँ संकट बढ़ाते हैं।'),
      t('Age of the pregnancy: navamshas passed in the Lagna, or (better) the house of Venus from the Lagna, from the 5th if Venus is in the 9th or beyond.', 'गर्भ की आयु: लग्न में बीते नवांश, या (बेहतर) लग्न से शुक्र का भाव, शुक्र नवम या आगे हो तो पंचम से।'),
      t('Day query with a diurnal Lagna: birth by day; night query with a nocturnal Lagna: by night; when they differ, see the Lagna lord, its sign and the hora lord.', 'दिन का प्रश्न और दिनबली लग्न: दिन में जन्म; रात का प्रश्न और रात्रिबली लग्न: रात में; भिन्न हों तो लग्नेश, उसकी राशि और होरा स्वामी देखें।'),
    ],
  },
  {
    id: 'denial', title: t('Denial, adoption, difficulty', 'निषेध, गोद, कठिनाई'),
    points: [
      t('Beeja sphuta (Jupiter + Sun + Venus) should be in an odd sign and navamsha, a good house, under benefics; kshetra sphuta (Jupiter + Moon + Mars) in an even sign and navamsha under benefics. The reverse denies.', 'बीज स्फुट (गुरु + सूर्य + शुक्र) विषम राशि और नवांश, शुभ भाव, शुभ दृष्टि में हो; क्षेत्र स्फुट (गुरु + चंद्र + मंगल) सम राशि और नवांश, शुभ दृष्टि में। विपरीत हो तो निषेध।'),
      t('Denial also when Jupiter, the 5th and 7th lords are weak under malefics; the 5th lord debilitated in a dusthana with a malefic in the 5th; malefics in the 5th from the Lagna, Moon and Jupiter with no benefic.', 'निषेध तब भी जब गुरु, पंचमेश और सप्तमेश निर्बल पाप प्रभाव में; दुःस्थान में नीच पंचमेश और पंचम में पाप ग्रह; लग्न, चंद्र और गुरु से पंचम में पाप ग्रह, कोई शुभ नहीं।'),
      t('Adoption: the 5th in a sign of Mercury or Saturn with Saturn and Mandi; the 9th lord in the 8th with Jupiter well placed in the Lagna or 9th.', 'गोद: बुध या शनि की राशि में पंचम, शनि और मांदी सहित; अष्टम में नवमेश और लग्न या नवम में सुस्थित गुरु।'),
      t('Curses, as the chapter reads them: Rahu with Mandi; Rahu and Mandi on the 5th or its lord; the 5th and 10th lords in dusthanas; Saturn or Mandi in the 5th or 9th (ancestors, mother with the 4th and Moon, father with the 9th and Sun); Rahu in the 5th unaided (serpent). The remedy is propitiation.', 'शाप, अध्याय के अनुसार: राहु मांदी के साथ; पंचम या पंचमेश पर राहु और मांदी; दुःस्थान में पंचमेश और दशमेश; पंचम या नवम में शनि या मांदी (पितर, चौथा और चंद्र सहित माता, नवम और सूर्य सहित पिता); बिना शुभ के पंचम में राहु (सर्प)। उपाय पूजन है।'),
    ],
  },
  {
    id: 'infertility', title: t('Infertility in either partner', 'किसी भी साथी में बाँझपन'),
    points: [
      t('Classical rules for the woman: the Sun and Saturn in the 8th in a sign of either; the Moon and Mercury in the 8th; the 8th lord in the 8th; debilitated malefics in the 5th under another malefic. The author warns against blaming only the woman.', 'स्त्री हेतु शास्त्रीय नियम: आठवें में सूर्य और शनि, उनमें से किसी की राशि में; आठवें में चंद्र और बुध; आठवें में अष्टमेश; पंचम में नीच पाप ग्रह दूसरे पाप ग्रह की दृष्टि में। लेखक केवल स्त्री को दोष देने के विरुद्ध चेताते हैं।'),
      t('Man: beeja sphuta afflicted, in an even sign, in the 8th or with the 8th lord (sperm); Saturn in the 7th from it (a blocked path); afflicted Jupiter tied to the 6th from it (hormones).', 'पुरुष: बीज स्फुट पीड़ित, सम राशि, आठवें या अष्टमेश सहित (शुक्राणु); उससे सातवें में शनि (अवरुद्ध मार्ग); उससे छठे से जुड़ा पीड़ित गुरु (हार्मोन)।'),
      t('Woman: an afflicted Moon (ovulation); kshetra sphuta afflicted, in an odd sign, in the 8th or with the 8th lord (uterus); Saturn in the 7th from it (tubes, for research); afflicted Jupiter (growth of the foetus, hormones).', 'स्त्री: पीड़ित चंद्र (अंडोत्सर्ग); क्षेत्र स्फुट पीड़ित, विषम राशि, आठवें या अष्टमेश सहित (गर्भाशय); उससे सातवें में शनि (नलिका, शोध हेतु); पीड़ित गुरु (भ्रूण वृद्धि, हार्मोन)।'),
    ],
  },
]

export function childrenSections(lang: EngineLang = 'en'): ChildrenSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
