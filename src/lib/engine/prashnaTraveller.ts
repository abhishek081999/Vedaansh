// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaTraveller.ts
//  Pravāsa praśna: a traveller or a missing person, from the book chapter
//  "Traveller or Missing Person" (ch. 8, pp. 191–210,
//  docs/research/prashna-traveller-extract.md). Reads the cast chart for:
//  whether a journey or a return happens, safe return, the traveller's
//  happiness, difficulties, illness, captivity, conditions on the way,
//  grave combinations, and the timing of return. The Lagna is the
//  traveller, the 4th their well-being, the 7th the road. Every rule is a
//  pointer; the verdicts are tallies. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, tajikaLink } from './tajika'
import { mookStrength, nakshatraLord } from './prashnaMook'
import { navamshaSign } from './prashnaTheft'
import { riseOf, mobilityOf, type Mobility } from './prashnaPrinciples'
import { sahamPoint } from './tajikaSahams'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type TravellerTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface TravellerItem { id: string; text: string; tone?: TravellerTone }
export type TravellerGroupId = 'query' | 'general' | 'noJourney' | 'return' | 'happiness' | 'trouble' | 'onWay' | 'illness' | 'captivity' | 'road' | 'grave' | 'timing'
export interface TravellerGroup { id: TravellerGroupId; title: string; items: TravellerItem[] }

/** Querist's relation to the traveller, as the house whose lord is the karyesh. */
export const RELATION_HOUSE = { self: 1, sibling: 3, mother: 4, child: 5, spouse: 7, father: 9, friend: 11 } as const
export type TravellerRelation = keyof typeof RELATION_HOUSE

export interface TravellerChart {
  ascRashi: Rashi
  /** Sidereal ascendant, 0–360. */
  ascDegree: number
  grahas: GrahaData[]
  /** Navamsha sign of each planet. */
  d9?: Partial<Record<GrahaId, Rashi>>
  /** Asked between sunrise and sunset (for the Bandhana saham). */
  isDay?: boolean
  /** Who asks about the traveller: sets the karyesh. */
  relation?: TravellerRelation
}

export interface TravellerReading {
  groups: TravellerGroup[]
  /** Return of the traveller, by tally. */
  return: { verdict: 'likely' | 'doubtful' | 'unlikely'; for: number; against: number }
  /** Movable: the journey or return happens; fixed: status quo; dual: by the rising degree. */
  lagnaState: 'change' | 'status-quo' | 'dual-change' | 'dual-status-quo'
  /** The traveller's condition: grave combinations first, then troubles against comforts. */
  condition: 'safe' | 'troubled' | 'danger'
  /** Combinations the chapter lists for death of the traveller. Read with care; never alone. */
  grave: number
  captivity: boolean
  /** Count-based timing: days (first occupied sign) and months or weeks (strongest planet). */
  timing: { days: number | null; period: { n: number; unit: 'months' | 'weeks' } | null }
}

// ── Basic tables ──────────────────────────────────────────────

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const DEBIL: Partial<Record<GrahaId, Rashi>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
const NODES = new Set<GrahaId>(['Ra', 'Ke'])
const MEAN_SPEED: Partial<Record<GrahaId, number>> = { Su: 1, Mo: 13.2, Ma: 0.52, Me: 1.38, Ju: 0.083, Ve: 1.2, Sa: 0.033 }
const MOB_MULT: Record<Mobility, number> = { movable: 1, fixed: 2, dual: 3 }
/** Houses 11 to 4: the return (inward) half of the chart. */
const INWARD = [11, 12, 1, 2, 3, 4]

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')
const norm = (x: number) => ((x % 360) + 360) % 360
const nakOf = (lon: number) => Math.floor(norm(lon) / (360 / 27))
const MOB_T: Record<Mobility, T> = { movable: t('movable', 'चर'), fixed: t('fixed', 'स्थिर'), dual: t('dual', 'द्विस्वभाव') }

// ── Reading ───────────────────────────────────────────────────

export function readTraveller(c: TravellerChart, lang: EngineLang = 'en'): TravellerReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = norm(c.ascDegree)
  const ascDeg = ascLon % 30
  const navLagna = navamshaSign(ascLon)
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const seven = nine.filter(g => TAJIKA_SEVEN.includes(g.id))
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ma = G.get('Ma'), me = G.get('Me'), ju = G.get('Ju'), ve = G.get('Ve'), sa = G.get('Sa')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  /** Natural malefics, Mercury joined by a malefic, and the Moon within 12° of the Sun (amavasya). */
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const onSign = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && (x.rashi === sign || aspects(x, sign)))
  const aspectOn = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && x.rashi !== sign && aspects(x, sign))
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const link = (a?: GrahaData, b?: GrahaData) => (a && b && a.id !== b.id && TAJIKA_SEVEN.includes(a.id) && TAJIKA_SEVEN.includes(b.id) ? tajikaLink(a, b) : null)
  const ith = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ithasala'
  const ish = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ishrafa'
  const closest = (a?: GrahaData) => {
    if (!a) return undefined
    return seven.map(x => ({ x, l: link(a, x) })).filter(o => o.l && o.l.type !== 'none').sort((p, q) => p.l!.gap - q.l!.gap)[0]
  }
  const malOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isMal)
  const benOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isBen)
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const signH = (h: number) => nth(asc, h)
  const malOnH = (h: number) => onSign(signH(h)).filter(isMal)
  const benOnH = (h: number) => onSign(signH(h)).filter(isBen)
  const l6 = gl(6), l8 = gl(8), l12 = gl(12)
  const nodeDeg = G.get('Ra')?.degree
  /** Planets on both sides of a sign: benefic, malefic or mixed hemming (durudhura / kartari). */
  const hem = (s: Rashi) => {
    const a = nine.filter(x => x.rashi === nth(s, 12)), b = nine.filter(x => x.rashi === nth(s, 2))
    if (!a.length || !b.length) return null
    const all = [...a, ...b]
    return all.every(isBen) ? 'benefic' as const : all.every(isMal) ? 'malefic' as const : 'mixed' as const
  }
  /**
   * Debilitated, combust, joined by a malefic, under two or more malefics, hemmed by malefics,
   * within a degree of the nodes' degree, or retrograde beside the 6th or 8th lord (the reasons
   * the chapter gives for Mercury and Saturn in Illustration 1).
   */
  const afflicted = (g: GrahaData) => DEBIL[g.id] === g.rashi || g.isCombust || nine.some(x => x.id !== g.id && x.rashi === g.rashi && isMal(x)) || malOn(g).length >= 2
    || hem(g.rashi) === 'malefic' || (!NODES.has(g.id) && nodeDeg != null && Math.abs(g.degree - nodeDeg) <= 1)
    || (g.isRetro && !NODES.has(g.id) && [l6, l8].some(x => x && x.id !== g.id && x.rashi === g.rashi))
  /** Benefic and not afflicted: the chapter discounts afflicted benefics as help (Illustrations 2 and 3). */
  const clean = (x: GrahaData) => isBen(x) && !afflicted(x)
  const ll = gl(1), l4 = gl(4), l7 = gl(7), l9 = gl(9)
  const karyeshH = c.relation ? RELATION_HOUSE[c.relation] : null
  const ky = karyeshH && karyeshH !== 1 ? gl(karyeshH) : undefined
  const retros = seven.filter(x => x.isRetro && x.id !== 'Su' && x.id !== 'Mo')
  const groups: TravellerGroup[] = []
  const group = (id: TravellerGroupId, title: T) => { const g: TravellerGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  let pro = 0, con = 0, grave = 0, trouble = 0, comfort = 0
  let captivity = false
  const tally = (tone: TravellerTone, w = 1) => { if (tone === 'good') pro += w; else if (tone === 'bad') con += w }
  const mob = mobilityOf(asc)
  const rise = riseOf(asc)
  /** A Lagna at the sandhi can give prishtodaya results too (Illustration 2). */
  const prishto = rise === 'prishto' || ascDeg < 1 || ascDeg > 29
  const lagnaMal = aspectOn(asc).filter(isMal), lagnaBen = onSign(asc).filter(isBen)

  // ── 1. The subject of the query ──
  const q = group('query', t('What is asked', 'प्रश्न का विषय'))
  const slowOnLagna = [ju, sa].filter((x): x is GrahaData => !!x && (x.rashi === asc || aspects(x, asc)))
  if (slowOnLagna.length) q.push({ id: 'mook', tone: 'neutral', text: L(`${list(slowOnLagna.map(x => x.id), lang)} on the ${MOB_T[mob].en} Lagna: in a silent query, the question is about a missing person or a traveller${mob === 'fixed' ? ' (the classic case: a fixed Lagna)' : ''}.`, `${MOB_T[mob].hi} लग्न पर ${list(slowOnLagna.map(x => x.id), lang)}: मूक प्रश्न में विषय लापता व्यक्ति या यात्री है${mob === 'fixed' ? ' (मूल नियम: स्थिर लग्न)' : ''}।`) })
  q.push({ id: 'houses', tone: 'neutral', text: L(`Lagna ${S(asc, lang)}: the traveller; the 4th ${S(signH(4), lang)}: their well-being; the 7th ${S(signH(7), lang)}: the road and what meets them on it.${ky ? ` Karyesh: ${N(ky.id, lang)}, lord of the ${karyeshH}th.` : ''}`, `लग्न ${S(asc, lang)}: यात्री; चौथा ${S(signH(4), lang)}: उसका कुशल; सातवाँ ${S(signH(7), lang)}: मार्ग और उस पर मिलने वाली स्थिति।${ky ? ` कार्येश: ${N(ky.id, lang)}, ${karyeshH}वें भाव का स्वामी।` : ''}`) })

  // ── 2. General principles ──
  const gn = group('general', t('General principles', 'सामान्य सिद्धांत'))
  const gp = (id: string, tone: TravellerTone, en: string, h: string, w = 1) => { gn.push({ id, tone, text: L(en, h) }); tally(tone, w) }
  const navMob = mobilityOf(navLagna)
  if (mob === 'movable') gp('lagna-movable', 'good', `Movable Lagna ${S(asc, lang)}: things move. One about to leave leaves; one about to return returns.`, `चर लग्न ${S(asc, lang)}: स्थिति चलती है। जाने वाला जाता है, लौटने वाला लौटता है।`)
  else if (mob === 'fixed') gp('lagna-fixed', 'bad', `Fixed Lagna ${S(asc, lang)}: status quo. No journey and no return for now.`, `स्थिर लग्न ${S(asc, lang)}: यथास्थिति। अभी न यात्रा, न वापसी।`)
  else gp('lagna-dual', ascDeg >= 15 ? 'good' : 'bad', `Dual Lagna ${S(asc, lang)} at ${ascDeg.toFixed(1)}°: nearer the ${ascDeg >= 15 ? 'movable sign ahead, so it leans to movement' : 'fixed sign behind, so it leans to status quo'}.`, `द्विस्वभाव लग्न ${S(asc, lang)} ${ascDeg.toFixed(1)}° पर: ${ascDeg >= 15 ? 'आगे की चर राशि के निकट, अतः गति की ओर' : 'पीछे की स्थिर राशि के निकट, अतः यथास्थिति की ओर'}।`)
  if (mob !== 'movable' && navMob === 'movable') gp('nav-movable', 'good', `Lagna navamsha ${S(navLagna, lang)} is movable: some movement still.`, `लग्न नवांश ${S(navLagna, lang)} चर: फिर भी कुछ गति।`)
  if (ascDeg < 1 || ascDeg > 29) gp('sandhi', 'bad', 'Lagna at a sign junction (sandhi): the query fails; the person stays where they are, and it can act as a prishtodaya Lagna.', 'लग्न राशि संधि पर: प्रश्न विफल; व्यक्ति जहाँ है वहीं रहता है, और यह पृष्ठोदय लग्न जैसा फल दे सकता है।', 2)
  if (rise === 'shirsho') gp('shirsho', 'good', 'Shirshodaya Lagna: favourable.', 'शीर्षोदय लग्न: अनुकूल।')
  else if (rise === 'prishto') gp('prishto', 'bad', 'Prishtodaya Lagna: disappointment.', 'पृष्ठोदय लग्न: निराशा।')
  else gn.push({ id: 'ubhayo', tone: 'mixed', text: L('Ubhayodaya Lagna (Pisces): not bad, not as good as shirshodaya.', 'उभयोदय लग्न (मीन): बुरा नहीं, पर शीर्षोदय जितना अच्छा नहीं।') })
  const mal3611 = nine.filter(x => isMal(x) && [3, 6, 11].includes(house(x)))
  const benKT = nine.filter(x => isBen(x) && [...KENDRA, 5, 9].includes(house(x)))
  if (mal3611.length || benKT.length) gp('mal-3-6-11', 'good', `${mal3611.length ? `Malefics in 3, 6, 11 (${list(mal3611.map(x => x.id), lang)})` : ''}${mal3611.length && benKT.length ? ', ' : ''}${benKT.length ? `benefics in kendras or trikonas (${list(benKT.map(x => x.id), lang)})` : ''}: the query is fulfilled.`, `${mal3611.length ? `3, 6, 11 में पाप ग्रह (${list(mal3611.map(x => x.id), lang)})` : ''}${mal3611.length && benKT.length ? ', ' : ''}${benKT.length ? `केंद्र या त्रिकोण में शुभ ग्रह (${list(benKT.map(x => x.id), lang)})` : ''}: प्रश्न पूर्ण होता है।`, Math.min(2, (mal3611.length ? 1 : 0) + (benKT.length ? 1 : 0)))
  const ben7 = inH(7).filter(clean), mal7 = inH(7).filter(isMal), mal1 = inH(1).filter(isMal)
  if (ben7.length) { gp('ben-7', 'good', `Benefic in the 7th (${list(ben7.map(x => x.id), lang)}): the traveller is safe.`, `सातवें में शुभ ग्रह (${list(ben7.map(x => x.id), lang)}): यात्री सुरक्षित है।`); comfort++ }
  if (mal1.length && mal7.length) { gp('mal-1-7', 'bad', `Malefics in the Lagna and the 7th (${list([...mal1, ...mal7].map(x => x.id), lang)}): the traveller faces problems.`, `लग्न और सातवें में पाप ग्रह (${list([...mal1, ...mal7].map(x => x.id), lang)}): यात्री कठिनाई में है।`); trouble++ }
  const keys: Array<[string, T, GrahaData | undefined, number]> = [
    ['lagna', t('Lagna', 'लग्न'), undefined, ascLon], ['moon', t('Moon', 'चंद्र'), mo, mo?.lonSidereal ?? 0],
    ['ll', t('Lagna lord', 'लग्नेश'), ll, ll?.lonSidereal ?? 0], ...(ky ? [['karyesh', t('karyesh', 'कार्येश'), ky, ky.lonSidereal] as [string, T, GrahaData, number]] : []),
  ]
  const badNak: string[] = []
  const malLords = new Set<GrahaId>([lordH(6), lordH(8), lordH(12)])
  for (const [id, name, g, lon] of keys) {
    if (id !== 'lagna' && !g) continue
    const nl = nakshatraLord(nakOf(lon))
    const nlG = G.get(nl)
    if (NODES.has(nl) || (nlG && isMal(nlG)) || malLords.has(nl)) badNak.push(L(`${name.en} in a star of ${N(nl, lang)}`, `${name.hi} ${N(nl, lang)} के नक्षत्र में`))
  }
  if (badNak.length) gp('bad-nak', 'bad', `${badNak.join('; ')} (a malefic, a node, or the 6th, 8th or 12th lord): against fulfilment.`, `${badNak.join('; ')} (पाप ग्रह, राहु-केतु, या 6, 8, 12 का स्वामी): सिद्धि के विरुद्ध।`)
  for (const [nm, g] of [[t('Lagna lord', 'लग्नेश'), ll], [t('Moon', 'चंद्र'), ll?.id === 'Mo' ? undefined : mo], ...(ky && ky.id !== ll?.id ? [[t('Karyesh', 'कार्येश'), ky]] : [])] as Array<[T, GrahaData | undefined]>) {
    const cl = closest(g)
    if (!g || !cl) continue
    const role = cl.x.id === lordH(8) ? t(', the 8th lord: a question of life and death', ', अष्टमेश: जीवन-मृत्यु का प्रश्न') : cl.x.id === lordH(6) ? t(', the 6th lord: struggle and enmity', ', षष्ठेश: संघर्ष और शत्रुता') : cl.x.id === lordH(12) ? t(', the 12th lord: loss or absence', ', द्वादशेश: हानि या अनुपस्थिति') : t('', '')
    const tone: TravellerTone = role.en ? 'bad' : cl.l!.type === 'ithasala' ? 'mixed' : 'neutral'
    gn.push({ id: `closest-${g.id}-${nm.en === 'Moon' ? 'mo' : nm.en === 'Karyesh' ? 'ky' : 'll'}`, tone, text: L(`${nm.en} ${N(g.id, lang)}: closest Tajika contact ${cl.l!.type === 'ithasala' ? 'ithsala' : 'ishraf'} with ${N(cl.x.id, lang)} (${cl.l!.gap.toFixed(1)}°)${role.en}.`, `${nm.hi} ${N(g.id, lang)}: निकटतम ताजिक संबंध ${N(cl.x.id, lang)} से ${cl.l!.type === 'ithasala' ? 'इत्थशाल' : 'ईसराफ'} (${cl.l!.gap.toFixed(1)}°)${role.hi}।`) })
  }
  const sameDeg = nine.filter(x => (isMal(x) || x.id === lordH(8)) && Math.abs(x.degree - ascDeg) <= 1)
  if (sameDeg.length) gp('lagna-deg', 'bad', `The Lagna at the same degree as ${list(sameDeg.map(x => x.id), lang)}${sameDeg.some(x => x.id === lordH(8)) ? ', the 8th lord' : ''}: its nature marks the event${sameDeg.some(x => x.id === lordH(8)) ? '; a matter of life and death' : ''}.`, `लग्न ${list(sameDeg.map(x => x.id), lang)} के समान अंश पर${sameDeg.some(x => x.id === lordH(8)) ? ', जो अष्टमेश है' : ''}: घटना पर उसकी छाप${sameDeg.some(x => x.id === lordH(8)) ? '; जीवन-मृत्यु का विषय' : ''}।`)
  if (elong < 12) gp('amavasya', 'bad', 'The Moon is within 12° of the Sun (amavasya): a very poor sign for the query.', 'चंद्र सूर्य से 12° के भीतर (अमावस्या): प्रश्न के लिए अत्यंत अशुभ।')

  // ── 3. No journey, no return ──
  const nj = group('noJourney', t('No journey or no return', 'यात्रा नहीं या वापसी नहीं'))
  const np = (id: string, en: string, h: string, w = 1) => { nj.push({ id, tone: 'bad', text: L(en, h) }); tally('bad', w) }
  const ben10 = inH(10).filter(isBen), mal410 = [...inH(4), ...inH(10)].filter(isMal)
  if (ben10.length) np('ben-10', `Benefic in the 10th (${list(ben10.map(x => x.id), lang)}): no journey or no return. (A benefic in the 4th is read as return, not as this.)`, `दसवें में शुभ ग्रह (${list(ben10.map(x => x.id), lang)}): यात्रा या वापसी नहीं। (चौथे में शुभ ग्रह को वापसी माना है, यह नहीं।)`)
  if (mal410.length) nj.push({ id: 'mal-4-10', tone: 'mixed', text: L(`Malefic in the 4th or 10th (${list(mal410.map(x => x.id), lang)}): a journey takes place.`, `चौथे या दसवें में पाप ग्रह (${list(mal410.map(x => x.id), lang)}): यात्रा होती है।`) })
  const hemmed: string[] = []
  for (const [nm, s] of [[t('the Lagna', 'लग्न'), asc], [t('the Moon', 'चंद्र'), mo?.rashi], [t('the 7th', 'सातवाँ भाव'), signH(7)]] as Array<[T, Rashi | undefined]>) {
    const k = s ? hem(s) : null
    if (k) hemmed.push(L(`${nm.en} (${k === 'benefic' ? 'by benefics: happy where they are' : k === 'malefic' ? 'by malefics: in trouble' : 'by mixed planets'})`, `${nm.hi} (${k === 'benefic' ? 'शुभ ग्रहों से: जहाँ है वहाँ सुखी' : k === 'malefic' ? 'पाप ग्रहों से: कष्ट में' : 'मिश्रित ग्रहों से'})`))
  }
  if (hemmed.length) np('hemmed', `Hemmed on both sides: ${hemmed.join(', ')}. The journey does not take place.`, `दोनों ओर से घिरा: ${hemmed.join(', ')}। यात्रा नहीं होती।`)
  if (mo && house(mo) === 7) {
    const k = hem(mo.rashi)
    if (k === 'benefic') nj.push({ id: 'moon7-ben-hem', tone: 'mixed', text: L('The Moon in the 7th hemmed by benefics (durudhura): friends and well-wishers talk the person out of the journey.', 'सातवें में चंद्र शुभ ग्रहों से घिरा (दुरुधरा): मित्र और हितैषी यात्रा से रोक लेते हैं।') })
    if (k === 'malefic') np('moon7-mal-hem', 'The Moon in the 7th hemmed by malefics: the journey is blocked by thieves, illness or the like.', 'सातवें में चंद्र पाप ग्रहों से घिरा: चोर, रोग या ऐसी बाधा से यात्रा रुकती है।')
  }
  if (ll && [2, 8].includes(house(ll)) && inH(4).some(x => ith(ll, x))) np('ll-28-ith-4', `Lagna lord in the ${house(ll)}th in ithsala with a planet in the 4th: no return.`, `लग्नेश ${house(ll)}वें में चौथे के ग्रह से इत्थशाल में: वापसी नहीं।`)
  const s12 = inH(12).filter(x => ['Su', 'Ju', 'Ve', 'Me'].includes(x.id))
  if (s12.length) np('ben-12', `${list(s12.map(x => x.id), lang)} in the 12th: no return.`, `बारहवें में ${list(s12.map(x => x.id), lang)}: वापसी नहीं।`)
  const malKendra = nine.filter(x => isMal(x) && KENDRA.includes(house(x)))
  if (ll && INWARD.includes(house(ll)) && malKendra.length) np('ll-inward-mal-kendra', `Lagna lord in the inward houses (11 to 4), but malefics in kendras (${list(malKendra.map(x => x.id), lang)}): no return.`, `लग्नेश वापसी वाले भावों (11 से 4) में, पर केंद्र में पाप ग्रह (${list(malKendra.map(x => x.id), lang)}): वापसी नहीं।`)
  const mal567 = nine.filter(x => isMal(x) && [5, 6, 7].includes(house(x)))
  if (mob === 'fixed' && lagnaMal.length && mal567.length) np('fixed-mal-567', `Fixed Lagna under malefic aspect, malefics in 5, 6 or 7 (${list(mal567.map(x => x.id), lang)}): no return.`, `स्थिर लग्न पर पाप दृष्टि, 5, 6 या 7 में पाप ग्रह (${list(mal567.map(x => x.id), lang)}): वापसी नहीं।`)
  if (mo && house(mo) === 10) np('moon-10', 'The Moon in the 10th, aspecting the 4th: no journey.', 'दसवें में चंद्र, चौथे पर दृष्टि: यात्रा नहीं।')
  for (const x of seven) {
    const ms = MEAN_SPEED[x.id]
    if (house(x) === 8 && !x.isRetro && x.degree < 2 && ms && Math.abs(x.speed) < ms / 2) np(`back-to-8-${x.id}`, `${N(x.id, lang)} has just turned direct and re-entered the 8th after slipping back to the 7th: no return.`, `${N(x.id, lang)} अभी मार्गी होकर सातवें से फिर आठवें में आया: वापसी नहीं।`)
  }
  if (!nj.length) nj.push({ id: 'none', tone: 'neutral', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 4. Safe return ──
  const rt = group('return', t('Safe return', 'सकुशल वापसी'))
  const rp = (id: string, en: string, h: string, w = 1) => { rt.push({ id, tone: 'good', text: L(en, h) }); tally('good', w) }
  const ben235 = nine.filter(x => clean(x) && [2, 3, 5].includes(house(x)))
  if (ben235.length) rp('ben-2-3-5', `Benefics in 2, 3 or 5 (${list(ben235.map(x => x.id), lang)}): ties of spouse, siblings or children bring the person back early.`, `2, 3 या 5 में शुभ ग्रह (${list(ben235.map(x => x.id), lang)}): पत्नी, भाई-बहन या संतान का स्नेह शीघ्र वापस लाता है।`)
  const jv23 = [ju, ve].filter((x): x is GrahaData => !!x && !afflicted(x) && [2, 3].includes(house(x)))
  if (jv23.length) rp('ju-ve-2-3', `${list(jv23.map(x => x.id), lang)} in house ${jv23.map(x => house(x)).join(', ')}: about to reach the 4th, home. A strong sign of a safe, early return.`, `${list(jv23.map(x => x.id), lang)} भाव ${jv23.map(x => house(x)).join(', ')} में: शीघ्र चौथे, घर में पहुँचने वाले। सुरक्षित, शीघ्र वापसी का प्रबल संकेत।`, 2)
  const ben4 = inH(4).filter(clean)
  if (ben4.length) rp('ben-4', `Benefic in the 4th (${list(ben4.map(x => x.id), lang)}): immediate return.`, `चौथे में शुभ ग्रह (${list(ben4.map(x => x.id), lang)}): तुरंत वापसी।`, 2)
  if (mo && house(mo) === 4 && isBen(mo) && !malOn(mo).length) rp('moon-4-home', 'The Moon in the 4th, unafflicted: the person may already be back home.', 'चौथे में चंद्र, अपीड़ित: व्यक्ति शायद घर लौट भी चुका है।')
  const benKendra = nine.filter(x => isBen(x) && KENDRA.includes(house(x)))
  if (ll && INWARD.includes(house(ll)) && benKendra.length && !malKendra.length) rp('ll-inward-ben-kendra', `Lagna lord in the ${house(ll)}th (the inward houses 11 to 4) and benefics in kendras: return.`, `लग्नेश ${house(ll)}वें (वापसी वाले भाव 11 से 4) में और केंद्र में शुभ ग्रह: वापसी।`)
  const benKendraClean = benKendra.filter(x => !afflicted(x))
  if (benKendraClean.length && !malKendra.length) rp('ben-kendra-clean', `Unafflicted benefics in kendras (${list(benKendraClean.map(x => x.id), lang)}), no malefic there: safe return${mo && house(mo) === 8 ? ', even with the Moon in the 8th' : ''}.`, `केंद्र में अपीड़ित शुभ ग्रह (${list(benKendraClean.map(x => x.id), lang)}), वहाँ पाप ग्रह नहीं: सकुशल वापसी${mo && house(mo) === 8 ? ', चंद्र आठवें में होने पर भी' : ''}।`, 2)
  if (mo && house(mo) === 7 && mobilityOf(mo.rashi) === 'movable') rp('moon-7-movable', 'The Moon in the 7th in a movable sign: brings the traveller back.', 'सातवें में चर राशि में चंद्र: यात्री को वापस लाता है।')
  const ben2389 = nine.filter(x => clean(x) && [2, 3, 8, 9].includes(house(x)))
  if (ben2389.length && ben2389.every(x => mobilityOf(x.rashi) === 'movable')) rp('ben-2389-movable', `Benefics in 2, 3, 8 or 9 all in movable signs (${list(ben2389.map(x => x.id), lang)}): return.`, `2, 3, 8, 9 के सभी शुभ ग्रह चर राशि में (${list(ben2389.map(x => x.id), lang)}): वापसी।`)
  if (mo && [1, 4].includes(house(mo)) && (mobilityOf(mo.rashi) === 'movable' || (c.d9?.Mo && mobilityOf(c.d9.Mo) === 'movable'))) rp(`moon-${house(mo)}-movable`, `The Moon in the ${house(mo) === 1 ? 'Lagna' : '4th'} in a movable sign or navamsha: return shortly, with success.`, `चंद्र ${house(mo) === 1 ? 'लग्न' : 'चौथे'} में चर राशि या नवांश में: सफलता सहित शीघ्र वापसी।`)
  const s11 = inH(11).filter(x => ['Su', 'Ju', 'Ve', 'Me'].includes(x.id) && !afflicted(x))
  if (s11.length) rp('ben-11', `${list(s11.map(x => x.id), lang)} in the 11th: safe return soon.`, `ग्यारहवें में ${list(s11.map(x => x.id), lang)}: शीघ्र सकुशल वापसी।`)
  const jvmKT = [ju, ve, me].filter((x): x is GrahaData => !!x && !afflicted(x) && [...KENDRA, 5, 9].includes(house(x)))
  const any67 = [...inH(6), ...inH(7)].filter(x => !jvmKT.includes(x))
  if (jvmKT.length && any67.length) rp('ben-kt-67', `Jupiter, Venus or Mercury in kendra or trikona (${list(jvmKT.map(x => x.id), lang)}) and a planet in the 6th or 7th: early return (the liberal view).`, `गुरु, शुक्र या बुध केंद्र या त्रिकोण में (${list(jvmKT.map(x => x.id), lang)}) और 6 या 7 में कोई ग्रह: शीघ्र वापसी (उदार मत)।`)
  if (ju && !afflicted(ju) && KENDRA.includes(house(ju)) && any67.some(x => x.id !== 'Ju')) rp('sp-ju-kendra', 'Shatpanchasika: a planet in the 6th or 7th and Jupiter in a kendra: early return.', 'षट्पंचाशिका: 6 या 7 में कोई ग्रह और गुरु केंद्र में: शीघ्र वापसी।')
  if (ve && me && TRIKONA.includes(house(ve)) && TRIKONA.includes(house(me))) rp('sp-ve-me-trikona', 'Shatpanchasika: Venus and Mercury in trikonas: early return.', 'षट्पंचाशिका: शुक्र और बुध त्रिकोण में: शीघ्र वापसी।')
  if (ll && [3, 9].includes(house(ll)) && inH(1).some(x => ith(ll, x))) rp('ll-39-ith-1', `Lagna lord in the ${house(ll)}${house(ll) === 3 ? 'rd' : 'th'} in ithsala with a planet in the Lagna: the return journey has begun.`, `लग्नेश ${house(ll)}वें में लग्न के ग्रह से इत्थशाल में: वापसी की यात्रा आरंभ हो चुकी।`, 2)
  if (ll && [2, 8].includes(house(ll)) && inH(10).some(x => ith(ll, x))) rp('ll-28-ith-10', `Lagna lord in the ${house(ll)}th in ithsala with a planet in the 10th: return.`, `लग्नेश ${house(ll)}वें में दसवें के ग्रह से इत्थशाल में: वापसी।`)
  if (mo && house(mo) === 1 && ((ll && ll.isRetro && ll.rashi === mo.rashi) || retros.some(x => ith(mo, x)))) {
    if (benOn(mo).length) rp('moon-1-retro', 'The Moon in the Lagna with a retrograde Lagna lord, or in ithsala with a retrograde planet, under benefic influence: safe return shortly.', 'लग्न में चंद्र वक्री लग्नेश के साथ, या वक्री ग्रह से इत्थशाल में, शुभ प्रभाव सहित: शीघ्र सकुशल वापसी।')
    else rt.push({ id: 'moon-1-retro-unaided', tone: 'mixed', text: L('The Moon in the Lagna with a retrograde contact, but no benefic on the Moon: this return sign needs that benefic help.', 'लग्न में चंद्र का वक्री संबंध, पर चंद्र पर शुभ प्रभाव नहीं: इस वापसी योग को वह शुभ सहायता चाहिए।') })
  }
  if (ll && mo && house(ll) === 12 && ith(ll, mo)) rp('ll-12-ith-moon', 'Lagna lord in the 12th in ithsala with the Moon: early return.', 'लग्नेश बारहवें में चंद्र से इत्थशाल में: शीघ्र वापसी।')
  for (const x of retros) if (house(x) === 7 && x.degree >= 28) rp(`retro-back-7-${x.id}`, `${N(x.id, lang)} retrograde has just slipped back from the 8th into the 7th: the person returns.`, `वक्री ${N(x.id, lang)} अभी आठवें से सातवें में लौटा: व्यक्ति लौटता है।`)
  if (!rt.length) rt.push({ id: 'none', tone: 'neutral', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 5. On the way back ──
  const ow = group('onWay', t('Already on the way', 'मार्ग में'))
  if (mo && house(mo) === 7) ow.push({ id: 'moon-7', tone: 'good', text: L('The Moon in the 7th: some read the traveller as on the way back.', 'सातवें में चंद्र: कुछ मत से यात्री लौटते मार्ग में है।') })
  if (l7) {
    const second = l7.degree >= 15
    if (second && mo && house(mo) === 7) { ow.push({ id: 'moon7-l7-hora2', tone: 'good', text: L(`The Moon in the 7th and the 7th lord ${N(l7.id, lang)} at ${l7.degree.toFixed(1)}° (second hora): on the way back.`, `सातवें में चंद्र और सप्तमेश ${N(l7.id, lang)} ${l7.degree.toFixed(1)}° पर (दूसरी होरा): वापसी के मार्ग में।`) }); tally('good', 2) }
    else if (second) { ow.push({ id: 'l7-hora2', tone: 'good', text: L(`The 7th lord ${N(l7.id, lang)} at ${l7.degree.toFixed(1)}° (second hora): with other good signs, on the way home.${house(l7) === 8 || [l8?.id].includes(l7.id) ? ' But the 7th lord is tied to the 8th here: read it with the grave signs, as the chapter warns.' : ''}`, `सप्तमेश ${N(l7.id, lang)} ${l7.degree.toFixed(1)}° पर (दूसरी होरा): अन्य शुभ संकेतों के साथ, घर के मार्ग में।${house(l7) === 8 || [l8?.id].includes(l7.id) ? ' पर यहाँ सप्तमेश आठवें से जुड़ा है: अध्याय की चेतावनी अनुसार गंभीर योगों के साथ पढ़ें।' : ''}`) }); tally('good') }
    else ow.push({ id: 'l7-hora1', tone: 'neutral', text: L(`The 7th lord ${N(l7.id, lang)} at ${l7.degree.toFixed(1)}° (first hora): not yet on the way back.`, `सप्तमेश ${N(l7.id, lang)} ${l7.degree.toFixed(1)}° पर (पहली होरा): अभी वापसी के मार्ग में नहीं।`) })
  }
  if (l9 && mo && house(mo) === 7 && l9.degree >= 15) ow.push({ id: 'moon7-l9-hora2', tone: 'good', text: L(`Some read the Moon in the 7th with the 9th lord ${N(l9.id, lang)} in the latter half as on the return journey.`, `कुछ मत: सातवें में चंद्र और नवमेश ${N(l9.id, lang)} उत्तरार्ध में हो तो वापसी की यात्रा में।`) })

  // ── 6. Happiness of the traveller ──
  const hp = group('happiness', t('The traveller\'s well-being', 'यात्री का कुशल'))
  const ben4On = benOnH(4).filter(x => !afflicted(x))
  if (ben4On.length) { hp.push({ id: 'ben-on-4', tone: 'good', text: L(`Benefics in or aspecting the 4th (${list(ben4On.map(x => x.id), lang)}): the traveller is at ease, without difficulty.${ben4.length && mobilityOf(signH(4)) === 'fixed' ? ' A benefic in the 4th in a fixed sign: content where they are, and staying there.' : ''}`, `चौथे में या उस पर दृष्टि वाले शुभ ग्रह (${list(ben4On.map(x => x.id), lang)}): यात्री सुख में, बिना कठिनाई।${ben4.length && mobilityOf(signH(4)) === 'fixed' ? ' स्थिर राशि में चौथे का शुभ ग्रह: जहाँ है वहाँ प्रसन्न, और वहीं टिका।' : ''}`) }); comfort++ }
  if (l4 && (afflicted(l4) || [6, 8, 12].includes(house(l4))) && !benOn(l4).length) { hp.push({ id: 'l4-afflicted', tone: 'bad', text: L(`4th lord ${N(l4.id, lang)} ${[6, 8, 12].includes(house(l4)) ? `in the ${house(l4)}th` : 'afflicted'} with no benefic help: the traveller's well-being suffers.`, `चतुर्थेश ${N(l4.id, lang)} ${[6, 8, 12].includes(house(l4)) ? `${house(l4)}वें में` : 'पीड़ित'}, शुभ सहायता नहीं: यात्री का कुशल पीड़ित।`) }); trouble++ }
  if (mo && [5, 6, 7, 8, 9, 10].includes(house(mo)) && benOn(mo).length) { hp.push({ id: 'moon-outward-ben', tone: 'good', text: L(`The Moon in the ${house(mo)}th (the outward half, 5 to 10) with benefic influence (${list(benOn(mo).map(x => x.id), lang)}): happy, and returns safely.`, `चंद्र ${house(mo)}वें (जाने वाला भाग, 5 से 10) में शुभ प्रभाव सहित (${list(benOn(mo).map(x => x.id), lang)}): सुखी, और सकुशल लौटता है।`) }); comfort++; tally('good') }
  const vm8 = inH(8).filter(x => x.id === 'Ve' || x.id === 'Me')
  if (vm8.length) hp.push({ id: 've-me-8', tone: 'mixed', text: L(`${list(vm8.map(x => x.id), lang)} in the 8th: classically, the traveller is happy; the author prefers the 8th empty, as even benefics there hinder.`, `आठवें में ${list(vm8.map(x => x.id), lang)}: शास्त्रानुसार यात्री सुखी; लेखक आठवाँ खाली रखना चाहते हैं, क्योंकि वहाँ शुभ ग्रह भी बाधा देते हैं।`) })
  else if (!inH(8).length) { hp.push({ id: '8-empty', tone: 'good', text: L('The 8th is empty: no obstacles in the way.', 'आठवाँ खाली: मार्ग में बाधा नहीं।') }); comfort++ }

  // ── 7. Difficulties ──
  const tr = group('trouble', t('Difficulties', 'कठिनाइयाँ'))
  const tp = (id: string, en: string, h: string) => { tr.push({ id, tone: 'bad', text: L(en, h) }); trouble++; tally('bad') }
  const mal579 = nine.filter(x => isMal(x) && [5, 7, 9].includes(house(x)))
  if (prishto && lagnaMal.length && mal579.length) tp('prishto-mal-579', `Prishtodaya Lagna under malefic aspect, malefics in 5, 7, 9 (${list(mal579.map(x => x.id), lang)}): the traveller faces difficulties${mal7.length ? ', above all with malefics in the 7th' : ''}.`, `पृष्ठोदय लग्न पर पाप दृष्टि, 5, 7, 9 में पाप ग्रह (${list(mal579.map(x => x.id), lang)}): यात्री कठिनाई में${mal7.length ? ', विशेषकर सातवें में पाप ग्रह से' : ''}।`)
  for (const x of [ma, sa]) if (x && house(x) === 8 && (malOn(x).length || hem(x.rashi) === 'malefic')) tp(`${x.id}-8-afflicted`, `${N(x.id, lang)} in the 8th under malefic influence: difficulty or danger to the traveller.`, `आठवें में ${N(x.id, lang)} पर पाप प्रभाव: यात्री को कठिनाई या संकट।`)
  if (su && mo && house(su) === 8 && house(mo) === 8 && sa && (aspects(sa, su.rashi) || sa.rashi === su.rashi)) tp('lum-8-sa', 'Sun and Moon in the 8th under Saturn: danger from weapons.', 'सूर्य और चंद्र आठवें में शनि के प्रभाव में: शस्त्र से संकट।')
  if (ll && (DEBIL[ll.id] === ll.rashi || ll.isCombust) && !benOn(ll).length) tp('ll-weak', `Lagna lord ${N(ll.id, lang)} ${ll.isCombust ? 'combust' : 'debilitated'}, with no benefic aspect: no protection for the traveller.`, `लग्नेश ${N(ll.id, lang)} ${ll.isCombust ? 'अस्त' : 'नीच'}, कोई शुभ दृष्टि नहीं: यात्री को सुरक्षा नहीं।`)
  const in8 = [ll, ll?.id === 'Mo' ? undefined : mo].filter((x): x is GrahaData => !!x && house(x) === 8 && !benOn(x).length)
  if (in8.length) tp('in-8', `${list(in8.map(x => x.id), lang)} in the 8th with no benefic help: danger to the traveller.`, `आठवें में ${list(in8.map(x => x.id), lang)}, कोई शुभ सहायता नहीं: यात्री को संकट।`)
  if (!tr.length) tr.push({ id: 'none', tone: 'neutral', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 8. Illness ──
  const il = group('illness', t('Illness on the way', 'मार्ग में रोग'))
  if (sa && [9, 12, 4].includes(house(sa)) && (malOn(sa).length || afflicted(sa))) { il.push({ id: 'sa-aspects-6', tone: 'bad', text: L(`Afflicted Saturn in the ${house(sa)}th, aspecting the 6th: the traveller is ill${house(sa) === 9 ? '' : ' (the author extends the classic 9th to the 12th and 4th)'}.`, `पीड़ित शनि ${house(sa)}वें में, छठे पर दृष्टि: यात्री रोगी है${house(sa) === 9 ? '' : ' (लेखक मूल नवम भाव को बारहवें और चौथे तक बढ़ाते हैं)'}।`) }); trouble++ }
  const malKT = nine.filter(x => isMal(x) && [...KENDRA, 5, 9].includes(house(x)))
  if (prishto && malKT.length && su && house(su) === 9 && afflicted(su)) { il.push({ id: 'fever', tone: 'bad', text: L('Prishtodaya Lagna, malefics in kendras and trikonas, afflicted Sun in the 9th: illness, above all fever.', 'पृष्ठोदय लग्न, केंद्र-त्रिकोण में पाप ग्रह, नवम में पीड़ित सूर्य: रोग, विशेषकर ज्वर।') }); trouble++ }
  for (const h of [6, 7]) if (hem(signH(h)) === 'malefic') { il.push({ id: `mal-hem-${h}`, tone: 'bad', text: L(`Malefics hem the ${h}th: illness, or trouble from thieves.`, `${h}वाँ भाव पाप ग्रहों से घिरा: रोग, या चोरों से कष्ट।`) }); trouble++ }
  if (!il.length) il.push({ id: 'none', tone: 'neutral', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 9. Captivity ──
  const cp = group('captivity', t('Own will or captivity', 'स्वेच्छा या बंधन'))
  const willing = (ll && mo && (ll.id === 'Mo' || pac(ll, mo) || (link(ll, mo)?.type ?? 'none') !== 'none')) || (mo && [7, 12].includes(house(mo)))
  if (willing) cp.push({ id: 'own-will', tone: 'neutral', text: L('Lagna lord related to the Moon, or the Moon in the 7th or 12th: the person left of their own will.', 'लग्नेश का चंद्र से संबंध, या चंद्र सातवें या बारहवें में: व्यक्ति अपनी इच्छा से गया।') })
  else cp.push({ id: 'not-own-will', tone: 'mixed', text: L('No link between the Lagna lord and the Moon, and the Moon not in the 7th or 12th: the leaving may not have been by choice.', 'लग्नेश और चंद्र में संबंध नहीं, और चंद्र सातवें या बारहवें में नहीं: जाना संभवतः अपनी इच्छा से नहीं।') })
  const capt: string[] = []
  if (sa && MALEFIC.has(lordOf(sa.rashi)) && [4, 5, 8, 9].includes(house(sa)) && (malOn(sa).length || hem(sa.rashi) === 'malefic')) capt.push(L(`Saturn in a malefic's sign in the ${house(sa)}th under malefics`, `शनि पाप राशि में ${house(sa)}वें में पाप प्रभाव सहित`))
  const affMal4589 = nine.filter(x => isMal(x) && [4, 5, 8, 9].includes(house(x)) && afflicted(x))
  if (affMal4589.length) capt.push(L(`afflicted malefics in 4, 5, 8 or 9 (${list(affMal4589.map(x => x.id), lang)})`, `4, 5, 8 या 9 में पीड़ित पाप ग्रह (${list(affMal4589.map(x => x.id), lang)})`))
  if (mal1.length || mal7.length) capt.push(L(`malefics in the Lagna or 7th (${list([...mal1, ...mal7].map(x => x.id), lang)})`, `लग्न या सातवें में पाप ग्रह (${list([...mal1, ...mal7].map(x => x.id), lang)})`))
  const bandhan = [1, 7].filter(h => [1, 2, 3, 4, 5].some(k => { const a = inH(((h - 1 + k) % 12) + 1).length, b = inH(((h - 1 - k + 24) % 12) + 1).length; return a > 0 && a === b }))
  if (bandhan.length) capt.push(L(`bandhan yoga: ${bandhan.map(h => (h === 1 ? 'the Lagna' : 'the 7th')).join(' and ')} hemmed by equal numbers of planets on either side`, `बंधन योग: ${bandhan.map(h => (h === 1 ? 'लग्न' : 'सातवाँ भाव')).join(' और ')} दोनों ओर समान ग्रहों से घिरा`))
  const mal8On = malOnH(8)
  if (capt.length && !mal8On.length) cp.push({ id: 'captivity-unconfirmed', tone: 'mixed', text: L(`Signs of captivity (${capt.join('; ')}), but no malefic on the 8th, which the chapter requires: not confirmed.`, `बंधन के संकेत (${capt.join('; ')}), पर आठवें पर पाप प्रभाव नहीं, जो अध्याय में आवश्यक है: पुष्ट नहीं।`) })
  if (capt.length && mal8On.length) {
    captivity = true
    const temp = benOnH(1).length ? (mob === 'movable' ? t(' Benefics on the Lagna: a movable Lagna, short captivity.', ' लग्न पर शुभ प्रभाव: चर लग्न, अल्प बंधन।') : mob === 'fixed' ? t(' Benefics on the Lagna: a fixed Lagna, long captivity.', ' लग्न पर शुभ प्रभाव: स्थिर लग्न, दीर्घ बंधन।') : ascDeg >= 15 ? t(' Benefics on the Lagna: a dual Lagna nearer movable, shorter captivity.', ' लग्न पर शुभ प्रभाव: चर के निकट द्विस्वभाव लग्न, कम बंधन।') : t(' Benefics on the Lagna: a dual Lagna nearer fixed, longer captivity.', ' लग्न पर शुभ प्रभाव: स्थिर के निकट द्विस्वभाव लग्न, लंबा बंधन।')) : t('', '')
    cp.push({ id: 'captivity', tone: 'bad', text: L(`Captivity: ${capt.join('; ')}.${temp.en} Malefics on the 8th (${list(mal8On.map(x => x.id), lang)}): held by force, not as a guest.`, `बंधन: ${capt.join('; ')}।${temp.hi} आठवें पर पाप प्रभाव (${list(mal8On.map(x => x.id), lang)}): बलपूर्वक बंदी, अतिथि नहीं।`) })
    trouble++; tally('bad')
  }
  if (su && mo && sa) {
    const day = c.isDay ?? true
    const punya = day ? sahamPoint(mo.lonSidereal, su.lonSidereal, ascLon).lon : sahamPoint(su.lonSidereal, mo.lonSidereal, ascLon).lon
    const bLon = day ? sahamPoint(punya, sa.lonSidereal, ascLon).lon : sahamPoint(sa.lonSidereal, punya, ascLon).lon
    const bSign = (Math.floor(bLon / 30) + 1) as Rashi
    const bMal = onSign(bSign).filter(isMal), bLord = G.get(lordOf(bSign))
    const hurt = bMal.length > 0 || (bLord ? afflicted(bLord) : false)
    cp.push({ id: 'bandhana-saham', tone: hurt ? 'bad' : 'neutral', text: L(`Bandhana saham ${S(bSign, lang)} ${(bLon % 30).toFixed(1)}° in the ${houseFrom(asc, bSign)}th${bMal.length ? `, under ${list(bMal.map(x => x.id), lang)}` : ''}${bLord && afflicted(bLord) ? `; its lord ${N(bLord.id, lang)} afflicted` : ''}: ${hurt ? 'supports captivity' : 'quiet'}.`, `बंधन सहम ${S(bSign, lang)} ${(bLon % 30).toFixed(1)}° भाव ${houseFrom(asc, bSign)} में${bMal.length ? `, ${list(bMal.map(x => x.id), lang)} के प्रभाव में` : ''}${bLord && afflicted(bLord) ? `; स्वामी ${N(bLord.id, lang)} पीड़ित` : ''}: ${hurt ? 'बंधन का समर्थन' : 'शांत'}।`) })
  }

  // ── 10. Conditions on the road ──
  const rd = group('road', t('Conditions on the journey', 'यात्रा की स्थिति'))
  const ben7On = benOnH(7), mal7On = malOnH(7)
  rd.push({ id: 'seventh', tone: mal7On.length > ben7On.length || mal1.length ? 'bad' : ben7On.length ? 'good' : 'neutral', text: L(`On the 7th, the road: benefics ${ben7On.length ? list(ben7On.map(x => x.id), lang) : 'none'}, malefics ${mal7On.length ? list(mal7On.map(x => x.id), lang) : 'none'}${mal1.length ? '; malefics in the Lagna also strike the 7th' : ''}.`, `सातवें, मार्ग पर: शुभ ${ben7On.length ? list(ben7On.map(x => x.id), lang) : 'कोई नहीं'}, पाप ${mal7On.length ? list(mal7On.map(x => x.id), lang) : 'कोई नहीं'}${mal1.length ? '; लग्न के पाप ग्रह भी सातवें को पीड़ित करते हैं' : ''}।`) })
  if (ll) {
    const from = (base: Rashi, h: number) => nine.filter(x => x.rashi === nth(base, h))
    const goods = new Set([...from(asc, 7), ...from(ll.rashi, 7)].filter(isBen).map(x => x.id))
    const bads = new Set([...from(asc, 9), ...from(asc, 12), ...from(ll.rashi, 9), ...from(ll.rashi, 12)].filter(isMal).map(x => x.id))
    rd.push({ id: 'count', tone: bads.size > goods.size ? 'bad' : goods.size ? 'good' : 'neutral', text: L(`Benefics 7th from the Lagna or its lord: ${goods.size} (as many gains on the way). Malefics 9th or 12th from them: ${bads.size} (as many troubles or losses).`, `लग्न या लग्नेश से सातवें शुभ ग्रह: ${goods.size} (मार्ग में उतने लाभ)। उनसे नवम या द्वादश में पाप ग्रह: ${bads.size} (उतने कष्ट या हानि)।`) })
  }
  const h7 = hem(signH(7))
  if (h7 === 'benefic') { rd.push({ id: 'ben-hem-7', tone: 'good', text: L('Benefics hem the 7th: happiness on the way.', 'सातवाँ शुभ ग्रहों से घिरा: मार्ग में सुख।') }); comfort++ }
  if (inH(6).some(isMal) && inH(8).some(isMal)) { rd.push({ id: 'paap-kartari-7', tone: 'bad', text: L('Malefics in the 6th and 8th, a paap kartari on the 7th: fear, theft or loss; mental strain.', 'छठे और आठवें में पाप ग्रह, सातवें पर पाप कर्तरी: भय, चोरी या हानि; मानसिक तनाव।') }); trouble++ }
  if (malKendra.length) { rd.push({ id: 'robbed', tone: 'bad', text: L(`Malefics in kendras (${list(malKendra.map(x => x.id), lang)}): the traveller may have been robbed.`, `केंद्र में पाप ग्रह (${list(malKendra.map(x => x.id), lang)}): यात्री लूटा गया हो सकता है।`) }); trouble++ }
  const mal78 = [...inH(7), ...inH(8)].filter(isMal)
  if (mal78.length && captivity) rd.push({ id: 'tortured', tone: 'bad', text: L(`Malefics in the 7th or 8th (${list(mal78.map(x => x.id), lang)}) with captivity signs: harsh treatment in captivity.`, `बंधन के योग सहित सातवें या आठवें में पाप ग्रह (${list(mal78.map(x => x.id), lang)}): बंधन में कठोर व्यवहार।`) })
  const mal3 = inH(3).filter(isMal)
  if (mal3.length && !benOnH(3).length) rd.push({ id: 'moved-on', tone: 'mixed', text: L(`Malefic in the 3rd (${list(mal3.map(x => x.id), lang)}) with no benefic aspect: the traveller has moved on from where they first went.`, `तीसरे में पाप ग्रह (${list(mal3.map(x => x.id), lang)}), शुभ दृष्टि नहीं: यात्री पहले गए स्थान से आगे चला गया।`) })

  // ── 11. Grave combinations ──
  const gr = group('grave', t('Grave combinations', 'गंभीर योग'))
  const gv = (id: string, en: string, h: string) => { gr.push({ id, tone: 'bad', text: L(en, h) }); grave++; tally('bad') }
  const mal68 = [...inH(6), ...inH(8)].filter(isMal)
  if (prishto && lagnaMal.length && !lagnaBen.length && mal68.length) gv('prishto-mal-only', `Prishtodaya Lagna aspected only by malefics (${list(lagnaMal.map(x => x.id), lang)}), and malefics in the 6th or 8th.`, `पृष्ठोदय लग्न पर केवल पाप दृष्टि (${list(lagnaMal.map(x => x.id), lang)}), और छठे या आठवें में पाप ग्रह।`)
  if (prishto && lagnaMal.length && !aspectOn(asc).some(isBen) && me && house(me) === 6 && afflicted(me)) gv('prishto-me-6', 'Prishtodaya Lagna under malefics, no benefic aspect, and afflicted Mercury in the 6th.', 'पृष्ठोदय लग्न पर पाप प्रभाव, शुभ दृष्टि नहीं, और छठे में पीड़ित बुध।')
  if (sa && house(sa) === 8 && (malOn(sa).length || hem(sa.rashi) === 'malefic')) gv('sa-8', `Saturn in the 8th, ${malOn(sa).length ? `with or aspected by ${list(malOn(sa).map(x => x.id), lang)}` : 'hemmed by malefics'}.`, `आठवें में शनि, ${malOn(sa).length ? `${list(malOn(sa).map(x => x.id), lang)} के साथ या दृष्ट` : 'पाप ग्रहों से घिरा'}।`)
  const ben6812 = nine.filter(x => ['Ju', 'Ve', 'Me'].includes(x.id) && [6, 8, 12].includes(house(x)))
  if (ben6812.some(x => malOn(x).length) && su && mo && (malOn(su).length || nine.some(x => x.id !== 'Su' && x.rashi === su.rashi && isMal(x))) && malOn(mo).length) gv('ben-dusthana-lum', `Benefics in 6, 8 or 12 (${list(ben6812.map(x => x.id), lang)}) under malefics, and both the Sun and the Moon under malefics.`, `6, 8 या 12 में शुभ ग्रह (${list(ben6812.map(x => x.id), lang)}) पाप प्रभाव में, और सूर्य तथा चंद्र दोनों पाप प्रभाव में।`)
  const mal18 = [...inH(1), ...inH(8)].filter(isMal)
  if (mal18.length && !benOnH(1).length && !benOnH(8).length) gv('mal-1-8', `Malefics in the Lagna or 8th (${list(mal18.map(x => x.id), lang)}) with no benefic aspect or conjunction.`, `लग्न या आठवें में पाप ग्रह (${list(mal18.map(x => x.id), lang)}), कोई शुभ दृष्टि या युति नहीं।`)
  if (l8) for (const [nm, g] of [[t('Lagna lord', 'लग्नेश'), ll], [t('Moon', 'चंद्र'), mo]] as Array<[T, GrahaData | undefined]>) {
    if (!g || g.id === l8.id || ![4, 6, 8].includes(house(g)) || benOn(g).length) continue
    const weak = DEBIL[g.id] === g.rashi || g.isCombust
    if (ith(g, l8)) gv(`${nm.en === 'Moon' ? 'mo' : 'll'}-ith-l8`, `${nm.en} ${N(g.id, lang)} in the ${house(g)}th${weak ? ', debilitated or combust,' : ''} in ithsala with the 8th lord ${N(l8.id, lang)}, no benefic on it.`, `${nm.hi} ${N(g.id, lang)} ${house(g)}वें में${weak ? ', नीच या अस्त,' : ''} अष्टमेश ${N(l8.id, lang)} से इत्थशाल में, उस पर शुभ प्रभाव नहीं।`)
    else if (ish(g, l8)) gr.push({ id: `${nm.en === 'Moon' ? 'mo' : 'll'}-ish-l8`, tone: 'bad', text: L(`${nm.en} ${N(g.id, lang)} in the ${house(g)}th just past an ishraf with the 8th lord ${N(l8.id, lang)}: an unfortunate event already behind.`, `${nm.hi} ${N(g.id, lang)} ${house(g)}वें में अष्टमेश ${N(l8.id, lang)} से ईसराफ के बाद: दुर्भाग्यपूर्ण घटना बीत चुकी।`) })
  }
  const moRetro = mo ? retros.find(x => ith(mo, x)) : undefined
  if (mo && moRetro && !benOn(mo).length && [1, 2, 3, 4].includes(house(mo))) gv('moon-retro', `The Moon in the ${house(mo)}th, no benefic on it, in ithsala with retrograde ${N(moRetro.id, lang)}.`, `चंद्र ${house(mo)}वें में, उस पर शुभ प्रभाव नहीं, वक्री ${N(moRetro.id, lang)} से इत्थशाल में।`)
  const retroK: string[] = []
  for (const [nm, g] of [[t('Moon', 'चंद्र'), mo], [t('8th lord', 'अष्टमेश'), l8], [t('Lagna lord', 'लग्नेश'), ll]] as Array<[T, GrahaData | undefined]>) {
    if (!g) continue
    const r = retros.find(x => x.id !== g.id && ith(g, x))
    if (r && (KENDRA.includes(house(g)) || KENDRA.includes(house(r)))) retroK.push(L(`${nm.en} with retrograde ${N(r.id, lang)}`, `${nm.hi} वक्री ${N(r.id, lang)} से`))
  }
  if (retroK.length && !(mo && benOn(mo).length)) gv('retro-kendra', `Ithsala with a retrograde planet, one of them in a kendra: ${retroK.join('; ')}.`, `वक्री ग्रह से इत्थशाल, उनमें एक केंद्र में: ${retroK.join('; ')}।`)
  if (grave && l8 && ll && mo && l8.id !== ll.id && (strength(l8) > strength(ll) || strength(l8) > strength(mo))) gv('l8-stronger', `The 8th lord ${N(l8.id, lang)} (${strength(l8)}) is stronger than the Lagna lord (${strength(ll)}) or the Moon (${strength(mo)}).`, `अष्टमेश ${N(l8.id, lang)} (${strength(l8)}) लग्नेश (${strength(ll)}) या चंद्र (${strength(mo)}) से बली।`)
  if ((asc === 1 || asc === 7) && grave) {
    const bad = [l6, l12].filter((x): x is GrahaData => !!x && afflicted(x) && nine.some(y => MALEFIC.has(y.id) && y.id !== x.id && (y.rashi === x.rashi || aspects(y, x.rashi))))
    if (bad.length) gv('aries-libra-l6-l12', `Lagna lord is also the 8th lord here, so the afflicted 6th and 12th lords (${list(bad.map(x => x.id), lang)}) carry the danger.`, `यहाँ लग्नेश ही अष्टमेश है, अतः पीड़ित षष्ठेश और द्वादशेश (${list(bad.map(x => x.id), lang)}) संकट लाते हैं।`)
  }
  if (grave) gr.push({ id: 'caution', tone: 'neutral', text: L('These are pointers from the chapter. Never declare a death from them; weigh the whole chart, benefic help on the Moon above all.', 'ये अध्याय के संकेत हैं। इनसे कभी मृत्यु घोषित न करें; पूरी कुंडली तौलें, विशेषकर चंद्र पर शुभ सहायता।') })
  else gr.push({ id: 'none', tone: 'good', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 12. Timing of return ──
  const tm = group('timing', t('Timing of return', 'वापसी का समय'))
  const fourth = [ju, ve, me, mo].filter((x): x is GrahaData => !!x && house(x) === 4)
  if (fourth.length) tm.push({ id: 'immediate', tone: 'good', text: L(`${list(fourth.map(x => x.id), lang)} in the 4th: return at once, without delay.`, `चौथे में ${list(fourth.map(x => x.id), lang)}: बिना देर, तुरंत वापसी।`) })
  if (slowOnLagna.length) tm.push({ id: 'ju-sa-lagna', tone: 'mixed', text: L(`${list(slowOnLagna.map(x => x.id), lang)} on the Lagna: the return is delayed.`, `लग्न पर ${list(slowOnLagna.map(x => x.id), lang)}: वापसी में देर।`) })
  // Days: first sign from the Lagna holding a planet (the nodes left out), the planet with fewer degrees first.
  const ahead = seven.filter(x => house(x) !== 1 || x.degree > ascDeg).sort((a, b) => house(a) - house(b) || a.degree - b.degree)
  const first = ahead[0]
  let days: number | null = null
  if (first) {
    const h = house(first)
    days = first.isRetro ? h : h * 12
    tm.push({ id: 'days', tone: 'neutral', text: L(`First planet from the Lagna: ${N(first.id, lang)} in the ${h}th${first.isRetro ? ', retrograde, so' : ', so'} ${days} days${first.isRetro ? '' : ` (${h} × 12)`}. Best used when return is shown and the Lagna is movable${mob === 'movable' ? ' (it is)' : ''}.`, `लग्न से पहला ग्रह: ${N(first.id, lang)} ${h}वें में${first.isRetro ? ', वक्री, अतः' : ', अतः'} ${days} दिन${first.isRetro ? '' : ` (${h} × 12)`}। वापसी के योग और चर लग्न में सर्वोत्तम${mob === 'movable' ? ' (लग्न चर है)' : ''}।`) })
  }
  // Months: count to the strongest planet; its navamsha type multiplies; a dual Lagna gives weeks.
  const strongest = [...seven].sort((a, b) => strength(b) - strength(a))[0]
  let period: TravellerReading['timing']['period'] = null
  if (strongest) {
    const h = house(strongest), nm = c.d9?.[strongest.id] ? mobilityOf(c.d9[strongest.id]!) : null
    const n = h * (nm ? MOB_MULT[nm] : 1)
    period = { n, unit: mob === 'dual' ? 'weeks' : 'months' }
    tm.push({ id: 'months', tone: 'neutral', text: L(`Strongest planet ${N(strongest.id, lang)} in the ${h}th${nm ? `, ${MOB_T[nm].en} navamsha (× ${MOB_MULT[nm]})` : ''}: ${n} ${period.unit}. Best used when return is shown and the Lagna is fixed; with a dual Lagna, read weeks.`, `सबसे बली ग्रह ${N(strongest.id, lang)} ${h}वें में${nm ? `, ${MOB_T[nm].hi} नवांश (× ${MOB_MULT[nm]})` : ''}: ${n} ${period.unit === 'weeks' ? 'सप्ताह' : 'माह'}। वापसी के योग और स्थिर लग्न में सर्वोत्तम; द्विस्वभाव लग्न में सप्ताह पढ़ें।`) })
  }
  tm.push({ id: 'days-or-months', tone: 'neutral', text: L(`Early-return signs favour the days; delay signs favour the ${mob === 'dual' ? 'weeks' : 'months'}.`, `शीघ्र वापसी के योग में दिन; विलंब के योग में ${mob === 'dual' ? 'सप्ताह' : 'माह'}।`) })
  if (l7) {
    const lum = l7.id === 'Su' || l7.id === 'Mo'
    const who = lum ? G.get(nakshatraLord(nakOf(l7.lonSidereal))) : l7
    if (who && who.id !== 'Su' && who.id !== 'Mo' && !NODES.has(who.id)) {
      const m = MOB_MULT[mobilityOf(l7.rashi)]
      tm.push({ id: 'l7-station', tone: 'neutral', text: L(`${lum ? `The 7th lord is the ${l7.id === 'Su' ? 'Sun' : 'Moon'}, which never turns back, so watch its star lord ${N(who.id, lang)}: ` : `7th lord ${N(who.id, lang)}: `}the return comes when it ${who.isRetro ? 'turns direct again' : 'next turns retrograde'}${m > 1 ? ` (the gap × ${m}, as it sits in a ${MOB_T[mobilityOf(l7.rashi)].en} sign)` : ''}.`, `${lum ? `सप्तमेश ${N(l7.id, lang)} कभी वक्री नहीं होता, अतः उसके नक्षत्र स्वामी ${N(who.id, lang)} को देखें: ` : `सप्तमेश ${N(who.id, lang)}: `}वापसी तब जब यह ${who.isRetro ? 'फिर मार्गी हो' : 'अगली बार वक्री हो'}${m > 1 ? ` (अंतर × ${m}, क्योंकि यह ${MOB_T[mobilityOf(l7.rashi)].hi} राशि में है)` : ''}।`) })
    }
    if (l7.speed > 0 && l7.id !== 'Mo') {
      const deg = norm(ascLon - ascDeg - l7.lonSidereal)
      const d = Math.round(deg / l7.speed)
      tm.push({ id: 'l7-to-lagna', tone: 'neutral', text: L(`In transit, the 7th lord ${N(l7.id, lang)} reaches the Lagna sign in about ${d} days at its present speed (${deg.toFixed(0)}° to go): the traveller returns then.`, `गोचर में सप्तमेश ${N(l7.id, lang)} वर्तमान गति से लगभग ${d} दिन में लग्न राशि में पहुँचता है (${deg.toFixed(0)}° शेष): तब यात्री लौटता है।`) })
    }
    const l7ll = ll && l7.id !== ll.id ? link(l7, ll) : null
    if (l7ll?.type === 'ithasala' && l7ll.daysAtCurrentSpeed != null) tm.push({ id: 'l7-ith-ll', tone: 'good', text: L(`7th lord ${N(l7.id, lang)} in ithsala with the Lagna lord: it perfects in about ${l7ll.daysAtCurrentSpeed} days, a time of return.`, `सप्तमेश ${N(l7.id, lang)} लग्नेश से इत्थशाल में: लगभग ${l7ll.daysAtCurrentSpeed} दिन में पूर्ण, वापसी का समय।`) })
  }
  if (mo && mo.speed > 0) {
    const mh = house(mo)
    const toSign = (h: number) => { const deg = norm((nth(asc, h) - 1) * 30 - mo.lonSidereal); return Math.round((deg / mo.speed) * 10) / 10 }
    const nextPan = [2, 5, 8, 11].map(h => ({ h, d: toSign(h) })).sort((a, b) => a.d - b.d)[0]
    tm.push({ id: 'moon-panaphara', tone: nextPan.h === 8 ? 'mixed' : 'neutral', text: L(`The Moon enters the next panaphara house, the ${nextPan.h}th, in about ${nextPan.d} days: a time of return${nextPan.h === 8 ? ' (the 8th can also bring obstacles, unless benefics hold the kendras and trikonas)' : ''}.`, `चंद्र लगभग ${nextPan.d} दिन में अगले पणफर भाव, ${nextPan.h}वें में प्रवेश करता है: वापसी का समय${nextPan.h === 8 ? ' (आठवाँ बाधा भी दे सकता है, जब तक केंद्र-त्रिकोण में शुभ ग्रह न हों)' : ''}।`) })
    if (mh !== 4) tm.push({ id: 'moon-to-4', tone: 'neutral', text: L(`The Moon enters the 4th in about ${toSign(4)} days: the traveller returns as it does.`, `चंद्र लगभग ${toSign(4)} दिन में चौथे में प्रवेश करता है: तब यात्री लौटता है।`) })
    const between = nine.some(x => x.id !== 'Mo' && house(x) > 1 && house(x) < mh)
    if (mh > 1 && !between) tm.push({ id: 'moon-count', tone: 'neutral', text: L(`No planet between the Lagna and the Moon in the ${mh}th: return in ${mh} days.`, `लग्न और ${mh}वें भाव के चंद्र के बीच कोई ग्रह नहीं: ${mh} दिन में वापसी।`) })
  }
  for (const x of seven) if (house(x) === 3 && x.speed > 0 && x.id !== 'Mo') tm.push({ id: `to-4-${x.id}`, tone: 'neutral', text: L(`${N(x.id, lang)} needs ${(30 - x.degree).toFixed(0)}° to enter the 4th: arrival in about as many days.`, `${N(x.id, lang)} को चौथे में आने हेतु ${(30 - x.degree).toFixed(0)}° चाहिए: लगभग उतने दिन में आगमन।`) })
  for (const x of retros) if (house(x) === 8 && x.speed < 0) tm.push({ id: `retro-8-${x.id}`, tone: 'good', text: L(`Retrograde ${N(x.id, lang)} in the 8th slips back into the 7th in about ${Math.round(x.degree / Math.abs(x.speed))} days: a time of return.`, `वक्री ${N(x.id, lang)} आठवें से लगभग ${Math.round(x.degree / Math.abs(x.speed))} दिन में सातवें में लौटता है: वापसी का समय।`) })

  // ── Summary ──
  const lagnaState: TravellerReading['lagnaState'] = mob === 'movable' ? 'change' : mob === 'fixed' ? 'status-quo' : ascDeg < 15 ? 'dual-status-quo' : 'dual-change'
  const verdict: TravellerReading['return']['verdict'] = grave >= 2 && con > pro ? 'unlikely' : pro >= con + 3 ? 'likely' : con >= pro + 3 ? 'unlikely' : 'doubtful'
  const condition: TravellerReading['condition'] = grave >= 2 ? 'danger' : trouble > comfort ? 'troubled' : 'safe'
  return { groups, return: { verdict, for: pro, against: con }, lagnaState, condition, grave, captivity, timing: { days, period } }
}

// ── Reference ─────────────────────────────────────────────────

export interface TravellerSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'houses', title: t('What to see', 'क्या देखें'),
    rows: [
      { term: t('Lagna', 'लग्न'), text: t('The traveller, the missing person, the one awaited.', 'यात्री, लापता व्यक्ति, जिसकी प्रतीक्षा है।') },
      { term: t('4th', 'चौथा'), text: t('Their well-being; also home.', 'उसका कुशल; घर भी।') },
      { term: t('7th', 'सातवाँ'), text: t('The road, and the ease or hardship on it.', 'मार्ग, और उस पर सुख या कष्ट।') },
      { term: t('8th', 'आठवाँ'), text: t('Obstacles; in grave cases, death.', 'बाधाएँ; गंभीर स्थिति में मृत्यु।') },
      { term: t('5–10 / 11–4', '5–10 / 11–4'), text: t('The outward half and the return half of the chart.', 'कुंडली का जाने वाला और लौटने वाला भाग।') },
      { term: t('2, 3, 5', '2, 3, 5'), text: t('Spouse and family, siblings, children: the ties that pull the person home.', 'पत्नी और परिवार, भाई-बहन, संतान: घर खींचने वाले बंधन।') },
    ],
  },
  {
    id: 'principles', title: t('General principles', 'सामान्य सिद्धांत'),
    points: [
      t('Movable Lagna or navamsha: the journey or return happens. Fixed: status quo. Dual: lean by the degree toward the nearer sign.', 'चर लग्न या नवांश: यात्रा या वापसी होती है। स्थिर: यथास्थिति। द्विस्वभाव: अंश अनुसार निकट राशि की ओर।'),
      t('Malefics in 3, 6, 11 and benefics in kendras and trikonas fulfil the query.', '3, 6, 11 में पाप और केंद्र-त्रिकोण में शुभ ग्रह प्रश्न पूर्ण करते हैं।'),
      t('Shirshodaya Lagna favours, prishtodaya disappoints, ubhayodaya sits between.', 'शीर्षोदय लग्न अनुकूल, पृष्ठोदय निराशाजनक, उभयोदय बीच में।'),
      t('Benefics in the 7th: safe. Malefics in the Lagna and 7th: in trouble.', 'सातवें में शुभ: सुरक्षित। लग्न और सातवें में पाप: कष्ट में।'),
      t('Moon, Lagna, Lagna lord and karyesh in a star of a malefic, a node or a dusthana lord: failure. Weigh their closest Tajika aspects too.', 'चंद्र, लग्न, लग्नेश और कार्येश पाप ग्रह, राहु-केतु या दुःस्थान स्वामी के नक्षत्र में: विफलता। उनकी निकटतम ताजिक दृष्टि भी तौलें।'),
    ],
  },
  {
    id: 'noJourney', title: t('No journey, no return', 'यात्रा या वापसी नहीं'),
    points: [
      t('A benefic in the 10th. (Classically the 4th too, but the author reads a benefic in the 4th as an early return.) A malefic in the 4th or 10th: a journey.', 'दसवें में शुभ ग्रह। (शास्त्र में चौथा भी, पर लेखक चौथे के शुभ ग्रह को शीघ्र वापसी मानते हैं।) चौथे या दसवें में पाप: यात्रा।'),
      t('Lagna, Moon or 7th hemmed by planets: no journey; by benefics content, by malefics troubled.', 'लग्न, चंद्र या सातवाँ ग्रहों से घिरा: यात्रा नहीं; शुभ से संतुष्ट, पाप से कष्ट।'),
      t('Lagna lord in the 2nd or 8th in ithsala with a planet in the 4th; Sun, Jupiter, Venus or Mercury in the 12th; Lagna lord inward but malefics in kendras; fixed Lagna under malefics with malefics in 5–7; the Moon in the 10th; a planet that slipped back to the 7th now direct again in the 8th.', 'लग्नेश 2 या 8 में चौथे के ग्रह से इत्थशाल में; 12 में सूर्य, गुरु, शुक्र या बुध; लग्नेश लौटते भावों में पर केंद्र में पाप; स्थिर लग्न पर पाप और 5–7 में पाप; दसवें में चंद्र; सातवें में लौटकर फिर मार्गी होकर आठवें में आया ग्रह।'),
    ],
  },
  {
    id: 'return', title: t('Safe return', 'सकुशल वापसी'),
    points: [
      t('Benefics in 2, 3, 5, above all Jupiter or Venus in the 2nd or 3rd; benefics or the Moon in the 4th: at once.', '2, 3, 5 में शुभ ग्रह, विशेषकर 2 या 3 में गुरु या शुक्र; चौथे में शुभ ग्रह या चंद्र: तुरंत।'),
      t('Lagna lord in 11–4 with benefics in kendras; clean benefics in kendras (even with the Moon in the 8th).', 'लग्नेश 11–4 में और केंद्र में शुभ; केंद्र में शुद्ध शुभ ग्रह (चंद्र आठवें में होने पर भी)।'),
      t('The Moon in the 7th with the 7th lord past 15°, or in a movable sign; the Moon in the Lagna or 4th in a movable sign or navamsha; benefics in 2, 3, 8, 9 in movable signs.', 'सातवें में चंद्र और सप्तमेश 15° से आगे, या चर राशि में; लग्न या चौथे में चर राशि या नवांश का चंद्र; 2, 3, 8, 9 के शुभ ग्रह चर राशि में।'),
      t('Sun or a benefic in the 11th; benefics in kendra or trikona with a planet in the 6th or 7th; Shatpanchasika: Jupiter in a kendra with a planet in 6 or 7, or Venus and Mercury in trikonas.', 'ग्यारहवें में सूर्य या शुभ; केंद्र-त्रिकोण में शुभ और 6 या 7 में ग्रह; षट्पंचाशिका: केंद्र में गुरु और 6 या 7 में ग्रह, या त्रिकोण में शुक्र और बुध।'),
      t('Lagna lord in 3 or 9 in ithsala with a planet in the Lagna (already returning); in 2 or 8 in ithsala with a planet in the 10th; in 12 in ithsala with the Moon. The Moon in the Lagna with a retrograde contact, helped by benefics. A planet retrograding back into the 7th.', 'लग्नेश 3 या 9 में लग्न के ग्रह से इत्थशाल (लौट रहा); 2 या 8 में दसवें के ग्रह से; 12 में चंद्र से। लग्न में चंद्र वक्री संबंध सहित, शुभ सहायता से। वक्री होकर सातवें में लौटता ग्रह।'),
    ],
  },
  {
    id: 'captivity', title: t('Captivity', 'बंधन'),
    points: [
      t('Lagna lord related to the Moon, or the Moon in the 7th or 12th: left of their own will.', 'लग्नेश का चंद्र से संबंध, या चंद्र 7 या 12 में: अपनी इच्छा से गया।'),
      t('Saturn, karaka of captivity, in a malefic\'s sign in 4, 5, 8 or 9 under malefics; afflicted malefics there; malefics in the Lagna or 7th; the Lagna or 7th hemmed by equal numbers of planets (bandhan yoga).', 'बंधन कारक शनि पाप राशि में 4, 5, 8 या 9 में पाप प्रभाव सहित; वहाँ पीड़ित पाप ग्रह; लग्न या सातवें में पाप; लग्न या सातवाँ समान संख्या के ग्रहों से घिरा (बंधन योग)।'),
      t('Benefics on the Lagna: a movable Lagna gives short captivity, a fixed one long. Check the Bandhana saham. Malefic influence on the 8th shows force.', 'लग्न पर शुभ प्रभाव: चर लग्न में अल्प, स्थिर में दीर्घ बंधन। बंधन सहम देखें। आठवें पर पाप प्रभाव बल प्रयोग दिखाता है।'),
    ],
  },
  {
    id: 'grave', title: t('Grave combinations', 'गंभीर योग'),
    points: [
      t('Prishtodaya Lagna under malefics only, malefics in the 6th or 8th; or with afflicted Mercury in the 6th.', 'पृष्ठोदय लग्न पर केवल पाप प्रभाव, 6 या 8 में पाप; या छठे में पीड़ित बुध।'),
      t('Saturn in the 8th under malefics; benefics in 6, 8, 12 under malefics with both luminaries afflicted; malefics in the Lagna or 8th with no benefic help.', 'आठवें में शनि पर पाप प्रभाव; 6, 8, 12 में पीड़ित शुभ और दोनों ज्योति पीड़ित; लग्न या आठवें में पाप, कोई शुभ सहायता नहीं।'),
      t('Lagna lord or Moon in 4, 6 or 8 in ithsala with the 8th lord, no benefic involved. The Moon in 1–4 without benefic help, in ithsala with a retrograde planet. Moon, 8th lord or Lagna lord in ithsala with a retrograde planet in a kendra.', 'लग्नेश या चंद्र 4, 6, 8 में अष्टमेश से इत्थशाल, कोई शुभ नहीं। 1–4 में बिना शुभ सहायता चंद्र वक्री ग्रह से इत्थशाल में। चंद्र, अष्टमेश या लग्नेश केंद्र में वक्री ग्रह से इत्थशाल में।'),
      t('An 8th lord stronger than the Lagna lord or Moon makes these worse. For Aries and Libra Lagna, judge the afflicted 6th and 12th lords instead.', 'लग्नेश या चंद्र से बली अष्टमेश इन्हें और बुरा करता है। मेष और तुला लग्न में पीड़ित षष्ठेश और द्वादशेश देखें।'),
    ],
  },
  {
    id: 'timing', title: t('Timing of return', 'वापसी का समय'),
    points: [
      t('Jupiter, Venus, Mercury or the Moon in the 4th: at once. Jupiter or Saturn on the Lagna: delayed.', 'चौथे में गुरु, शुक्र, बुध या चंद्र: तुरंत। लग्न पर गुरु या शनि: विलंब।'),
      t('Days: count from the Lagna to the first sign holding a planet and multiply by 12; a retrograde planet there gives the count itself. Movable Lagna.', 'दिन: लग्न से पहली ग्रह वाली राशि तक गिनकर 12 से गुणा; वहाँ वक्री ग्रह हो तो गिनती ही। चर लग्न।'),
      t('Months: count to the strongest planet; × 1, 2, 3 for its movable, fixed, dual navamsha. Fixed Lagna; a dual Lagna gives weeks.', 'माह: सबसे बली ग्रह तक गिनें; उसके चर, स्थिर, द्विस्वभाव नवांश हेतु × 1, 2, 3। स्थिर लग्न; द्विस्वभाव लग्न में सप्ताह।'),
      t('When the 7th lord turns retrograde (or direct, if already retrograde), reaches the Lagna, or perfects an ithsala with the Lagna lord. When the Moon enters a panaphara house or the 4th. Degrees a planet needs to enter the 4th as days. The Moon\'s house count when no planet stands between. A retrograde planet slipping back into the 7th.', 'जब सप्तमेश वक्री हो (या पहले से वक्री हो तो मार्गी), लग्न में आए, या लग्नेश से इत्थशाल पूर्ण करे। जब चंद्र पणफर भाव या चौथे में आए। चौथे में आने हेतु ग्रह के शेष अंश दिन। बीच में ग्रह न हो तो चंद्र की भाव संख्या। वक्री होकर सातवें में लौटता ग्रह।'),
    ],
  },
]

export function travellerSections(lang: EngineLang = 'en'): TravellerSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
