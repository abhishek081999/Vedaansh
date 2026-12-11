// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaMarriage.ts
//  Vivāha praśna: marriage, from the book chapter "Marriage" (ch. 10,
//  pp. 267–286, docs/research/prashna-marriage-extract.md). Reads the cast
//  chart for: success of efforts, early marriage, delay and denial within
//  about a year, who should negotiate, the parents at the wedding,
//  hindrances after the alliance, prosperity after marriage, the spouse,
//  character, love marriage, love between the couple, discord, separation
//  and divorce, the grave combinations, the bride's direction and timing.
//  Every rule is a pointer; the verdicts are tallies. Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, tajikaLink } from './tajika'
import { mookStrength } from './prashnaMook'
import { navamshaSign } from './prashnaTheft'
import { riseOf, mobilityOf } from './prashnaPrinciples'
import { calcArudha } from './arudhas'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type MarriageTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface MarriageItem { id: string; text: string; tone?: MarriageTone }
export type MarriageGroupId = 'success' | 'early' | 'delay' | 'negotiate' | 'parents' | 'hindrance' | 'prosperity' | 'spouse' | 'character' | 'love' | 'harmony' | 'discord' | 'separation' | 'grave' | 'timing'
export interface MarriageGroup { id: MarriageGroupId; title: string; items: MarriageItem[] }

export interface MarriageChart {
  ascRashi: Rashi
  /** Sidereal ascendant, 0–360. */
  ascDegree: number
  grahas: GrahaData[]
  /** Navamsha sign of each planet. */
  d9?: Partial<Record<GrahaId, Rashi>>
  /** Asked between sunrise and sunset (for the parents' karakas). */
  isDay?: boolean
  /** Lunar fortnight at the query. */
  paksha?: 'shukla' | 'krishna'
  /** Whose marriage is asked about: a man (a bride is sought) or a woman (a groom is sought). */
  subject?: 'male' | 'female'
}

export type Direction = 'east' | 'south' | 'west' | 'north'

export interface MarriageReading {
  groups: MarriageGroup[]
  /** Marriage within about a year, by tally. */
  prospect: { verdict: 'likely' | 'doubtful' | 'unlikely'; for: number; against: number }
  /** Movable Lagna: soon; fixed: delayed; dual: by degree. */
  pace: 'early' | 'delayed' | 'dual-early' | 'dual-delayed'
  /** Married life, by its own tally. */
  harmony: { verdict: 'harmonious' | 'mixed' | 'discordant'; for: number; against: number }
  /** Combinations the chapter lists for death of the spouse, the couple, widowhood, or the extreme cases. Never alone. */
  grave: number
  /** Direction of the bride or groom, from the stronger of the Lagna and the Arudha. */
  direction: { dir: Direction; from: 'lagna' | 'arudha'; sign: Rashi }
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
const UPACHAYA = [3, 6, 10, 11]
const DUSTHANA = [6, 8, 12]
const DEBIL: Partial<Record<GrahaId, Rashi>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1 }
const EXALT: Partial<Record<GrahaId, Rashi>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7 }
const WATERY = new Set<Rashi>([4, 8, 12] as Rashi[])
/** Signs ruled by malefics (Mars, Sun, Saturn): Aries, Leo, Scorpio, Capricorn, Aquarius. */
const MALEFIC_SIGN = new Set<Rashi>([1, 5, 8, 10, 11] as Rashi[])
/** Female dreshkanas: [sign, dreshkana 1–3]. */
const FEMALE_DRESHKANA: Array<[number, number]> = [[2, 1], [3, 1], [6, 1], [8, 1], [4, 2], [8, 2], [9, 2], [10, 2], [11, 2], [12, 2], [6, 3]]
const DIRECTION: Direction[] = ['east', 'south', 'west', 'north']
const DIR_T: Record<Direction, T> = { east: t('east', 'पूर्व'), south: t('south', 'दक्षिण'), west: t('west', 'पश्चिम'), north: t('north', 'उत्तर') }

/** What the 7th lord says of the spouse. */
const SPOUSE_T: Record<GrahaId, T> = {
  Su: t('dignified, proud, of good standing; a strong will', 'प्रतिष्ठित, स्वाभिमानी, अच्छी स्थिति; दृढ़ इच्छा'),
  Mo: t('gentle, fair, emotional, home-loving', 'कोमल, गोरा, भावुक, घर प्रिय'),
  Ma: t('energetic, sharp-tempered, practical; can be harsh', 'ऊर्जावान, तीखा स्वभाव, व्यावहारिक; कठोर हो सकता है'),
  Me: t('youthful, witty, educated, good with words and trade', 'युवा, चतुर, शिक्षित, वाणी और व्यापार में कुशल'),
  Ju: t('learned, virtuous, well-mannered, from a respected family', 'विद्वान, सदाचारी, शिष्ट, प्रतिष्ठित परिवार से'),
  Ve: t('beautiful, refined, artistic, fond of comfort', 'सुंदर, परिष्कृत, कलाप्रिय, सुख प्रिय'),
  Sa: t('older or mature, serious, hard-working; plain looks', 'बड़ा या परिपक्व, गंभीर, परिश्रमी; साधारण रूप'),
  Ra: t('unconventional, from a different background', 'अपरंपरागत, भिन्न पृष्ठभूमि से'),
  Ke: t('withdrawn, spiritual, unusual', 'अंतर्मुखी, आध्यात्मिक, असामान्य'),
} as Record<GrahaId, T>

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')
const norm = (x: number) => ((x % 360) + 360) % 360
const isEven = (r: Rashi) => r % 2 === 0
const NODES_OR = (x: GrahaData) => x.id === 'Ra' || x.id === 'Ke'
export const directionOf = (r: Rashi): Direction => DIRECTION[(r - 1) % 4]
export const directionLabel = (d: Direction, lang: EngineLang = 'en') => P(DIR_T[d], lang)
/** Female dreshkana of a sign and degree (the chapter's 11 of 36). */
export const isFemaleDreshkana = (r: Rashi, deg: number) => FEMALE_DRESHKANA.some(([s, d]) => s === r && d === Math.min(3, Math.floor(deg / 10) + 1))

// ── Reading ───────────────────────────────────────────────────

export function readMarriage(c: MarriageChart, lang: EngineLang = 'en'): MarriageReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = norm(c.ascDegree)
  const ascDeg = ascLon % 30
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
  const seven = nine.filter(g => TAJIKA_SEVEN.includes(g.id))
  const house = (g: GrahaData) => houseFrom(asc, g.rashi)
  const su = G.get('Su'), mo = G.get('Mo'), ma = G.get('Ma'), me = G.get('Me'), ju = G.get('Ju'), ve = G.get('Ve'), sa = G.get('Sa'), ra = G.get('Ra')
  const elong = su && mo ? Math.min(Math.abs(mo.lonSidereal - su.lonSidereal), 360 - Math.abs(mo.lonSidereal - su.lonSidereal)) : 180
  const isMal = (x: GrahaData): boolean => MALEFIC.has(x.id) || (x.id === 'Me' && nine.some(y => y.rashi === x.rashi && MALEFIC.has(y.id))) || (x.id === 'Mo' && elong < 12)
  const isBen = (x: GrahaData) => !isMal(x)
  const lordH = (h: number) => lordOf(nth(asc, h))
  const gl = (h: number) => G.get(lordH(h))
  const strength = (g: GrahaData) => mookStrength(g, asc, c.d9?.[g.id])
  const aspects = (g: GrahaData, sign: Rashi) => hasParasharaAspect(g.rashi, g.id, sign)
  const onSign = (sign: Rashi, except?: GrahaId) => nine.filter(x => x.id !== except && (x.rashi === sign || aspects(x, sign)))
  const pac = (a: GrahaData, b: GrahaData) => a.id !== b.id && (a.rashi === b.rashi || aspects(a, b.rashi) || aspects(b, a.rashi))
  const link = (a?: GrahaData, b?: GrahaData) => (a && b && a.id !== b.id && TAJIKA_SEVEN.includes(a.id) && TAJIKA_SEVEN.includes(b.id) ? tajikaLink(a, b) : null)
  const ith = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ithasala'
  const exchange = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && lordOf(a.rashi) === b.id && lordOf(b.rashi) === a.id
  /** Related by conjunction, Parashari aspect, exchange or a Tajika contact. */
  const related = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && (pac(a, b) || exchange(a, b) || (link(a, b)?.type ?? 'none') !== 'none')
  const malOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isMal)
  const benOn = (g: GrahaData) => onSign(g.rashi, g.id).filter(isBen)
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const signH = (h: number) => nth(asc, h)
  const malOnH = (h: number) => onSign(signH(h)).filter(isMal)
  const benOnH = (h: number) => onSign(signH(h)).filter(isBen)
  const afflicted = (g: GrahaData) => DEBIL[g.id] === g.rashi || g.isCombust || nine.some(x => x.id !== g.id && x.rashi === g.rashi && isMal(x)) || malOn(g).length >= 2
  const weak = (g: GrahaData) => DEBIL[g.id] === g.rashi || g.isCombust || DUSTHANA.includes(house(g)) || strength(g) < 0
  const exalted = (g: GrahaData) => EXALT[g.id] === g.rashi
  const ownOrExalt = (g: GrahaData) => exalted(g) || lordOf(g.rashi) === g.id
  const inNodeAxis = (g: GrahaData) => !!ra && (g.rashi === ra.rashi || g.rashi === nth(ra.rashi, 7))
  const ll = gl(1), l2 = gl(2), l3 = gl(3), l5 = gl(5), l6 = gl(6), l7 = gl(7), l8 = gl(8), l12 = gl(12)
  const female = c.subject === 'female'
  const groups: MarriageGroup[] = []
  const group = (id: MarriageGroupId, title: T) => { const g: MarriageGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  let pro = 0, con = 0, hPro = 0, hCon = 0, grave = 0
  type Bucket = 'p' | 'h' | 'g' | 'n'
  const mk = (items: MarriageItem[]) => (id: string, tone: MarriageTone, en: string, h: string, b: Bucket = 'p', w = 1) => {
    items.push({ id, tone, text: L(en, h) })
    if (b === 'p') { if (tone === 'good') pro += w; else if (tone === 'bad') con += w }
    if (b === 'h') { if (tone === 'good') hPro += w; else if (tone === 'bad') hCon += w }
    if (b === 'g') { grave++; hCon += w }
  }
  const mob = mobilityOf(asc), rise = riseOf(asc)
  const pace: MarriageReading['pace'] = mob === 'movable' ? 'early' : mob === 'fixed' ? 'delayed' : ascDeg >= 15 ? 'dual-early' : 'dual-delayed'

  // ── 1. Success of efforts ──
  const sc = group('success', t('Success of the efforts', 'प्रयासों की सफलता'))
  const sp = mk(sc)
  if (mob === 'movable') sp('lagna-movable', 'good', `Movable Lagna ${S(asc, lang)}: quick results.`, `चर लग्न ${S(asc, lang)}: शीघ्र परिणाम।`)
  else if (mob === 'fixed') sp('lagna-fixed', 'bad', `Fixed Lagna ${S(asc, lang)}: not an early marriage.`, `स्थिर लग्न ${S(asc, lang)}: शीघ्र विवाह नहीं।`)
  else sp('lagna-dual', ascDeg >= 15 ? 'good' : 'bad', `Dual Lagna ${S(asc, lang)} at ${ascDeg.toFixed(1)}°: leans ${ascDeg >= 15 ? 'to quick results' : 'to delay'}.`, `द्विस्वभाव लग्न ${S(asc, lang)} ${ascDeg.toFixed(1)}° पर: ${ascDeg >= 15 ? 'शीघ्र परिणाम की ओर' : 'विलंब की ओर'}।`)
  if (rise === 'shirsho') sp('shirsho', 'good', 'Shirshodaya Lagna: favourable for the wish.', 'शीर्षोदय लग्न: इच्छा पूर्ति हेतु अनुकूल।')
  else if (rise === 'prishto') sp('prishto', 'bad', 'Prishtodaya Lagna: the effort may not go smoothly.', 'पृष्ठोदय लग्न: प्रयास सहज नहीं।')
  if (ll && l7 && ll.id !== l7.id) {
    const lk = link(ll, l7)
    if (ll.rashi === l7.rashi || (lk?.type === 'ithasala' && lk.aspect === 'friendly')) sp('ll-l7', 'good', `Lagna lord ${N(ll.id, lang)} and 7th lord ${N(l7.id, lang)} ${ll.rashi === l7.rashi ? 'together' : 'in a friendly ithsala'}: a successful alliance.`, `लग्नेश ${N(ll.id, lang)} और सप्तमेश ${N(l7.id, lang)} ${ll.rashi === l7.rashi ? 'साथ' : 'मित्र इत्थशाल में'}: सफल संबंध।`, 'p', 2)
    else if (lk?.type === 'ithasala') sp('ll-l7-hostile', 'mixed', `Lagna lord and 7th lord in a hostile ithsala: the match comes through strain.`, 'लग्नेश और सप्तमेश शत्रु इत्थशाल में: संबंध तनाव से बनता है।')
  }
  if (ll && house(ll) === 7) sp('ll-7', 'good', `Lagna lord ${N(ll.id, lang)} in the 7th: the match comes without much effort.`, `लग्नेश ${N(ll.id, lang)} सातवें में: संबंध बिना अधिक प्रयास के।`, 'p', 2)
  if (l7 && house(l7) === 1) sp('l7-1', 'good', `7th lord ${N(l7.id, lang)} in the Lagna: the match comes without much effort.`, `सप्तमेश ${N(l7.id, lang)} लग्न में: संबंध बिना अधिक प्रयास के।`, 'p', 2)
  const exA = [ve, ll, l7].filter((x): x is GrahaData => !!x && exalted(x) && [1, 7].includes(house(x)))
  if (exA.length || exchange(ll, l7)) sp('exalted-1-7', 'good', `${exA.length ? `${list([...new Set(exA.map(x => x.id))], lang)} exalted in the Lagna or 7th` : 'Lagna lord and 7th lord in exchange'}: a successful alliance and early marriage.`, `${exA.length ? `${list([...new Set(exA.map(x => x.id))], lang)} उच्च होकर लग्न या सातवें में` : 'लग्नेश और सप्तमेश में परिवर्तन'}: सफल संबंध और शीघ्र विवाह।`, 'p', 2)
  const benKT = nine.filter(x => ['Ju', 'Ve', 'Me', 'Mo'].includes(x.id) && isBen(x) && [...KENDRA, 5, 9].includes(house(x)))
  if (benKT.length) sp('ben-kt', 'good', `Benefics in kendras or trikonas (${list(benKT.map(x => x.id), lang)}): the query succeeds; marriage.`, `केंद्र या त्रिकोण में शुभ ग्रह (${list(benKT.map(x => x.id), lang)}): प्रश्न सफल; विवाह।`)
  const near = nine.filter(x => Math.abs(x.degree - ascDeg) <= 1)
  for (const x of near) {
    const good = ['Ve', lordH(7)].includes(x.id) && isBen(x)
    const bad = x.id === lordH(8) || (isMal(x) && x.id !== lordH(7))
    if (good || bad) sp(`deg-${x.id}`, good ? 'good' : 'bad', `${N(x.id, lang)} at the same degree as the Lagna${good ? ': very favourable for the wedding' : x.id === lordH(8) ? ', the 8th lord: a hindrance' : ': its nature marks the matter'}.`, `${N(x.id, lang)} लग्न के समान अंश पर${good ? ': विवाह के लिए अत्यंत अनुकूल' : x.id === lordH(8) ? ', अष्टमेश: बाधा' : ': विषय पर उसकी छाप'}।`)
  }
  if (ll && l8 && ll.id !== l8.id && Math.abs(ll.degree - l8.degree) <= 1) sp('ll-l8-deg', 'bad', `Lagna lord ${N(ll.id, lang)} at the same degree as the 8th lord ${N(l8.id, lang)}: a hindrance that can come close to cancellation.`, `लग्नेश ${N(ll.id, lang)} अष्टमेश ${N(l8.id, lang)} के समान अंश पर: बाधा जो रद्द होने तक जा सकती है।`)
  if (ll && DUSTHANA.includes(house(ll))) sp('ll-dusthana', 'bad', `Lagna lord in the ${house(ll)}th: not favourable.`, `लग्नेश ${house(ll)}वें में: अनुकूल नहीं।`)

  // ── 2. Early marriage ──
  const er = group('early', t('Early marriage or denial', 'शीघ्र विवाह या अभाव'))
  const ep = mk(er)
  if (mo) {
    const mh = house(mo), juOn = ju ? aspects(ju, mo.rashi) || ju.rashi === mo.rashi : false, malsOn = malOn(mo)
    if ([2, 3, 5, 6, 7, 10, 11].includes(mh) && juOn) ep('moon-ju', 'good', `The Moon in the ${mh}th under Jupiter: early marriage.`, `चंद्र ${mh}वें में गुरु के प्रभाव में: शीघ्र विवाह।`, 'p', 2)
    if ([2, 3, 6, 7, 10, 11].includes(mh) && malsOn.length && !juOn) ep('moon-mal-denial', 'bad', `The Moon in the ${mh}th under malefics (${list(malsOn.map(x => x.id), lang)}): no marriage for now.`, `चंद्र ${mh}वें में पाप प्रभाव में (${list(malsOn.map(x => x.id), lang)}): अभी विवाह नहीं।`, 'p', 2)
    if ([1, 4, 5, 8, 9, 12].includes(mh) && malsOn.length) ep('moon-mal-obstacle', 'bad', `The Moon in the ${mh}th under malefics (${list(malsOn.map(x => x.id), lang)}): obstacles in finding the match.`, `चंद्र ${mh}वें में पाप प्रभाव में (${list(malsOn.map(x => x.id), lang)}): संबंध मिलने में बाधा।`)
  }
  if (sa) {
    const sh = house(sa)
    if (sh % 2 === 0) ep('sa-even', 'good', `Saturn in an even house (the ${sh}th): a match surely comes.`, `शनि सम भाव (${sh}वें) में: संबंध अवश्य मिलता है।`, 'p', 2)
    else if ([1, 7].includes(sh) && ownOrExalt(sa)) ep('sa-odd-own', 'good', `Saturn in the ${sh === 1 ? 'Lagna' : '7th'}, an odd house, but in its own or exaltation sign: it still gives the match.`, `शनि ${sh === 1 ? 'लग्न' : 'सातवें'}, विषम भाव में, पर स्वराशि या उच्च में: फिर भी संबंध देता है।`)
    else if (sh === 1) ep('sa-1', 'mixed', 'Saturn in the Lagna: the odd-house denial is not applied here; look for other signs.', 'शनि लग्न में: यहाँ विषम भाव का निषेध लागू नहीं; अन्य संकेत देखें।')
    else ep('sa-odd', 'bad', `Saturn in an odd house (the ${sh}th): denial for now.`, `शनि विषम भाव (${sh}वें) में: अभी निषेध।`, 'p', 2)
  }
  if (ll && mo && house(ll) === 7 && house(mo) === 7) ep('ll-moon-7', 'good', 'Lagna lord and the Moon in the 7th: early marriage.', 'लग्नेश और चंद्र सातवें में: शीघ्र विवाह।')
  else if (mo && house(mo) === 7 && ll?.id !== 'Mo') ep('moon-7', 'good', 'The Moon in the 7th: the match comes without much effort.', 'सातवें में चंद्र: बिना अधिक प्रयास के संबंध।')
  const ithL7 = [ll, mo].filter((x): x is GrahaData => !!x && !!l7 && x.id !== l7.id && ith(x, l7))
  if (ithL7.length) ep('ith-l7', 'good', `${list([...new Set(ithL7.map(x => x.id))], lang)} in ithsala with the 7th lord ${N(l7!.id, lang)}: early marriage.`, `${list([...new Set(ithL7.map(x => x.id))], lang)} सप्तमेश ${N(l7!.id, lang)} से इत्थशाल में: शीघ्र विवाह।`, 'p', 2)
  const evenOf = (g: GrahaData) => isEven(g.rashi) || (c.d9?.[g.id] ? isEven(c.d9[g.id]!) : false)
  if (mo && ve && evenOf(mo) && evenOf(ve) && strength(mo) >= 0 && strength(ve) >= 0 && (aspects(mo, asc) || mo.rashi === asc || aspects(ve, asc) || ve.rashi === asc)) ep('mo-ve-even', 'good', 'Moon and Venus in even signs or navamshas, not weak, bearing on the Lagna: early marriage; a fine spouse.', 'चंद्र और शुक्र सम राशि या नवांश में, निर्बल नहीं, लग्न पर प्रभाव: शीघ्र विवाह; उत्तम जीवनसाथी।')
  const fem = isFemaleDreshkana(asc, ascDeg)
  if (female ? !fem : fem) ep('dreshkana', 'good', `Lagna in a ${fem ? 'female' : 'male'} dreshkana: early marriage${female ? ' (for a woman the author prefers a male dreshkana)' : ''}.`, `लग्न ${fem ? 'स्त्री' : 'पुरुष'} द्रेष्काण में: शीघ्र विवाह${female ? ' (स्त्री के लिए लेखक पुरुष द्रेष्काण चाहते हैं)' : ''}।`)
  if ([3, 6, 7, 11].includes(asc) && [mo, ve].some(x => x && [1, 7].includes(house(x)))) ep('sign-mo-ve', 'good', 'Gemini, Virgo, Libra or Aquarius rising with the Moon or Venus in the Lagna or 7th: early marriage.', 'मिथुन, कन्या, तुला या कुंभ लग्न और चंद्र या शुक्र लग्न या सातवें में: शीघ्र विवाह।')
  const exMV = [ve, mo].filter((x): x is GrahaData => !!x && exalted(x) && [1, 2, 4, 5, 7, 9, 10, 11].includes(house(x)))
  if (exMV.length) ep('mo-ve-exalted', 'good', `${list(exMV.map(x => x.id), lang)} exalted in a good house: early marriage.`, `${list(exMV.map(x => x.id), lang)} उच्च होकर शुभ भाव में: शीघ्र विवाह।`)

  // ── 3. Delay and denial ──
  const dl = group('delay', t('Delay and no marriage', 'विलंब और विवाह नहीं'))
  const dp = mk(dl)
  const mal8 = inH(8).filter(isMal)
  if (l8 && isMal(l8) && (l8.rashi === asc || aspects(l8, asc) || l8.rashi === signH(7) || aspects(l8, signH(7)))) dp('l8-on-1-7', 'bad', `Malefic 8th lord ${N(l8.id, lang)} on the Lagna or 7th: delay.`, `पापी अष्टमेश ${N(l8.id, lang)} लग्न या सातवें पर: विलंब।`)
  else if (l8 && (aspects(l8, signH(7)) || l8.rashi === signH(7))) dp('l8-on-7', 'bad', `The 8th lord ${N(l8.id, lang)} bears on the 7th: delay.`, `अष्टमेश ${N(l8.id, lang)} सातवें पर: विलंब।`)
  if (mal8.length) dp('mal-8', 'bad', `Malefic in the 8th (${list(mal8.map(x => x.id), lang)}): delay.`, `आठवें में पाप ग्रह (${list(mal8.map(x => x.id), lang)}): विलंब।`)
  if (mo && c.paksha === 'krishna' && [6, 8].includes(house(mo)) && isEven(mo.rashi) && malOn(mo).length) dp('krishna-moon-68', 'bad', `Waning Moon in the ${house(mo)}th in an even sign under malefics: no marriage for about a year.`, `कृष्ण पक्ष का चंद्र ${house(mo)}वें में सम राशि में पाप प्रभाव सहित: लगभग एक वर्ष विवाह नहीं।`, 'p', 2)
  if (ve && [6, 8].includes(house(ve)) && isEven(ve.rashi) && malOn(ve).length) dp('ve-68', 'bad', `Venus in the ${house(ve)}th in an even sign under malefics: no marriage for about a year.`, `शुक्र ${house(ve)}वें में सम राशि में पाप प्रभाव सहित: लगभग एक वर्ष विवाह नहीं।`, 'p', 2)
  if (!dl.length) dl.push({ id: 'none', tone: 'good', text: L('None of the delay or denial combinations is present.', 'विलंब या निषेध का कोई योग उपस्थित नहीं।') })

  // ── 4. Who should negotiate ──
  const ng = group('negotiate', t('Who should negotiate', 'बातचीत कौन करे'))
  if (l2) {
    const who: Array<[T, Array<GrahaData | undefined>]> = [[t('father', 'पिता'), [su, gl(9)]], [t('mother', 'माता'), [mo, gl(4)]], [t('a brother or sister', 'भाई या बहन'), [ma, l3]], [t('an elder or friend', 'बड़े या मित्र'), [ju, gl(11)]]]
    const hits = who.filter(([, gs]) => gs.some(g => g && (g.id === l2.id || related(g, l2))))
    ng.push({ id: 'negotiate', tone: 'neutral', text: hits.length ? L(`2nd lord ${N(l2.id, lang)} (speech, talks) is tied to the karaka or lord of the ${hits.map(([w]) => w.en).join(', ')}: let them lead the talks.`, `द्वितीयेश ${N(l2.id, lang)} (वाणी, बातचीत) ${hits.map(([w]) => w.hi).join(', ')} के कारक या स्वामी से जुड़ा: वही बातचीत करें।`) : L(`2nd lord ${N(l2.id, lang)} has no clear tie with father, mother, siblings or elders.`, `द्वितीयेश ${N(l2.id, lang)} का पिता, माता, भाई-बहन या बड़ों से स्पष्ट संबंध नहीं।`) })
  }

  // ── 5. Parents at the wedding ──
  const pa = group('parents', t('Parents at the wedding', 'विवाह में माता-पिता'))
  const arudha = calcArudha(asc, nine.map(g => ({ id: g.id, rashi: g.rashi })))
  for (const [x, rel] of [[su, t('father', 'पिता')], [mo, t('mother', 'माता')]] as Array<[GrahaData | undefined, T]>) {
    if (!x) continue
    const onA = (s: Rashi) => x.rashi === s || aspects(x, s)
    const debil = DEBIL[x.id] === x.rashi
    if (debil && !onA(asc) && !onA(arudha)) pa.push({ id: `${x.id}-absent`, tone: 'bad', text: L(`Debilitated ${N(x.id, lang)} bears on neither the Lagna nor the Arudha: the querist's ${rel.en} may not be present at the wedding (the author reads presence, not necessarily death).`, `नीच ${N(x.id, lang)} न लग्न पर न आरूढ़ पर: प्रश्नकर्ता के ${rel.hi} विवाह में शायद उपस्थित न हों (लेखक उपस्थिति पढ़ते हैं, आवश्यक नहीं मृत्यु)।`) })
    if (debil && !onA(nth(asc, 7)) && !onA(nth(arudha, 7))) pa.push({ id: `${x.id}-absent-other`, tone: 'mixed', text: L(`Debilitated ${N(x.id, lang)} bears on neither 7th (from the Lagna or the Arudha): the other party's ${rel.en} may not be present.`, `नीच ${N(x.id, lang)} लग्न या आरूढ़ से सातवें पर नहीं: दूसरे पक्ष के ${rel.hi} शायद उपस्थित न हों।`) })
    if (x.id === 'Su' && !debil && strength(x) > 0 && !onA(asc) && !onA(signH(7))) pa.push({ id: 'su-strong-aloof', tone: 'mixed', text: L('A strong Sun that bears on neither the Lagna nor the 7th: the father is well but of little help in this.', 'बली सूर्य जो न लग्न पर न सातवें पर: पिता कुशल, पर इसमें कम सहायक।') })
  }
  if (su && me && sa && house(su) === 8 && house(me) === 7 && norm(su.lonSidereal - me.lonSidereal) < 60 && (sa.rashi === me.rashi || aspects(sa, me.rashi))) pa.push({ id: 'nadi-father', tone: 'bad', text: L('Nadi rule: Mercury behind the Sun, the Sun in the 8th and Mercury in the 7th under Saturn: danger to a father around the wedding (in the book\'s case, the groom\'s father).', 'नाड़ी नियम: बुध सूर्य के पीछे, सूर्य आठवें और बुध सातवें में शनि के प्रभाव में: विवाह के आसपास किसी पिता को संकट (पुस्तक के उदाहरण में वर के पिता)।') })
  if (su && sa && mo && ve) {
    const day = c.isDay ?? true
    const fa = day ? (strength(su) >= strength(sa) ? su : sa) : sa
    const mt = day ? ve : (strength(mo) >= strength(ve) ? mo : ve)
    pa.push({ id: 'karakas', tone: 'neutral', text: L(`Karakas for this ${day ? 'day' : 'night'} query, by one view: father ${N(fa.id, lang)}, mother ${N(mt.id, lang)}.`, `इस ${day ? 'दिन' : 'रात्रि'} के प्रश्न के कारक, एक मत से: पिता ${N(fa.id, lang)}, माता ${N(mt.id, lang)}।`) })
  }

  // ── 6. Hindrance after the alliance is fixed ──
  const hd = group('hindrance', t('Hindrance after the alliance', 'संबंध तय होने के बाद बाधा'))
  const hp = mk(hd)
  if (mal8.some(x => malOn(x).length)) hp('mal-8-mal', 'bad', 'A malefic in the 8th under another malefic: the marriage may stop after the alliance is fixed.', 'आठवें में पाप ग्रह पर दूसरे पाप ग्रह का प्रभाव: संबंध तय होने के बाद विवाह रुक सकता है।')
  const touches7 = (g: GrahaData) => g.rashi === signH(7) || aspects(g, signH(7)) || (l7 ? related(g, l7) : false) || (ve ? related(g, ve) : false)
  if (l8 && l8.id !== l7?.id && touches7(l8)) hp('l8-7', 'bad', `8th lord ${N(l8.id, lang)} tied to the 7th, its lord or Venus: a stop after fixing the match is possible.`, `अष्टमेश ${N(l8.id, lang)} सातवें, उसके स्वामी या शुक्र से जुड़ा: संबंध तय होने के बाद रुकावट संभव।`)
  const mal6 = inH(6).filter(isMal)
  if ((l6 && l6.id !== l7?.id && touches7(l6)) || mal6.some(touches7)) hp('l6-7', 'bad', 'The 6th lord or a malefic in the 6th touches the 7th, its lord or Venus: obstacles from illness, disputes or misunderstanding.', 'षष्ठेश या छठे का पाप ग्रह सातवें, उसके स्वामी या शुक्र को छूता है: रोग, विवाद या गलतफहमी से बाधा।')
  if (ma && house(ma) === 7 && ownOrExalt(ma) && malOn(ma).length) mk(hd)('mars-7-afflicted', 'bad', 'Afflicted Mars in its own or exaltation sign in the 7th: the classic warning of danger to the girl before marriage.', 'सातवें में स्वराशि या उच्च का पीड़ित मंगल: विवाह से पूर्व कन्या को संकट की शास्त्रीय चेतावनी।', 'g')
  if (!hd.length) hd.push({ id: 'none', tone: 'good', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 7. Prosperity after marriage ──
  const pr = group('prosperity', t('Prosperity after marriage', 'विवाह के बाद समृद्धि'))
  const pp = mk(pr)
  const upa = (g: GrahaData) => UPACHAYA.includes(house(g)) && (house(g) !== 6 || (!malOn(g).length && benOn(g).length > 0))
  if (l7 && ve && upa(l7) && upa(ve)) pp('l7-ve-upachaya', 'good', `7th lord ${N(l7.id, lang)} and Venus in upachaya houses (${house(l7)}, ${house(ve)}): prosperity after marriage.`, `सप्तमेश ${N(l7.id, lang)} और शुक्र उपचय भावों (${house(l7)}, ${house(ve)}) में: विवाह के बाद समृद्धि।`, 'h', 2)
  else if (l7 && upa(l7)) pp('l7-upachaya', 'good', `7th lord ${N(l7.id, lang)} in the ${house(l7)}th, an upachaya: prosperity after marriage${DEBIL[l7.id] === l7.rashi ? ', though its debility shows small-mindedness' : ''}.`, `सप्तमेश ${N(l7.id, lang)} ${house(l7)}वें, उपचय में: विवाह के बाद समृद्धि${DEBIL[l7.id] === l7.rashi ? ', पर नीच होने से संकीर्णता' : ''}।`, 'h')
  if (ve && l7 && [ve, l7].some(x => UPACHAYA.includes(house(x)) && house(x) === 6 && !upa(x))) pr.push({ id: 'six-unaided', tone: 'mixed', text: L('A 6th-house placement without benefic aspect, or under malefics, is not read as prosperity (the author\'s condition).', 'शुभ दृष्टि बिना या पाप प्रभाव में छठे भाव की स्थिति समृद्धि नहीं मानी जाती (लेखक की शर्त)।') })
  const helpers = [ll, mo, l2].filter((x): x is GrahaData => !!x && benOn(x).length > 0 && !malOn(x).length)
  if (helpers.length) pp('helpers', 'good', `${list([...new Set(helpers.map(x => x.id))], lang)} (Lagna lord, Moon, 2nd lord) under benefics: a happy, prosperous married life.`, `${list([...new Set(helpers.map(x => x.id))], lang)} (लग्नेश, चंद्र, द्वितीयेश) शुभ प्रभाव में: सुखी, समृद्ध वैवाहिक जीवन।`, 'h')
  const unlucky = [l7, ve].filter((x): x is GrahaData => !!x && DUSTHANA.includes(house(x)) && (afflicted(x) || malOn(x).length > 0))
  if (unlucky.length) pp('l7-ve-dusthana', 'bad', `${list([...new Set(unlucky.map(x => x.id))], lang)} in a dusthana and afflicted: the marriage is not very fortunate.`, `${list([...new Set(unlucky.map(x => x.id))], lang)} दुःस्थान में और पीड़ित: विवाह अधिक भाग्यशाली नहीं।`, 'h')
  if (ju && l5 && upa(ju) && upa(l5)) pr.push({ id: 'ju-l5', tone: 'good', text: L('Jupiter and the 5th lord in upachayas: fortune rises after the birth of a child.', 'गुरु और पंचमेश उपचय में: संतान जन्म के बाद भाग्य उदय।') })
  if (ma && l3 && upa(ma) && upa(l3)) pr.push({ id: 'ma-l3', tone: 'good', text: L('Mars and the 3rd lord in upachayas: prosperity after the birth of a brother.', 'मंगल और तृतीयेश उपचय में: भाई के जन्म के बाद समृद्धि।') })
  if (ve) {
    const disp = G.get(lordOf(ve.rashi))
    if (disp && UPACHAYA.includes(house(ve)) && UPACHAYA.includes(house(disp))) pp('ve-disp', 'good', `Venus and its dispositor ${N(disp.id, lang)} in upachayas: a happy married life.`, `शुक्र और उसका राशि स्वामी ${N(disp.id, lang)} उपचय में: सुखी वैवाहिक जीवन।`, 'h')
  }

  // ── 8. The spouse ──
  const ss = group('spouse', t('The spouse', 'जीवनसाथी'))
  const in7 = inH(7)
  const ben7 = in7.filter(isBen), mal7 = in7.filter(isMal)
  if (l7) ss.push({ id: 'l7-nature', tone: 'neutral', text: L(`7th lord ${N(l7.id, lang)} in ${S(l7.rashi, lang)}: ${P(SPOUSE_T[l7.id], lang)}${DEBIL[l7.id] === l7.rashi ? '; debilitated, so short of the family\'s hopes' : ''}.`, `सप्तमेश ${N(l7.id, lang)} ${S(l7.rashi, lang)} में: ${P(SPOUSE_T[l7.id], lang)}${DEBIL[l7.id] === l7.rashi ? '; नीच, अतः परिवार की अपेक्षा से कम' : ''}।`) })
  if (in7.length) ss.push({ id: 'in-7', tone: ben7.length > mal7.length ? 'good' : mal7.length > ben7.length ? 'bad' : 'mixed', text: L(`In the 7th: ${list(in7.map(x => x.id), lang)}. ${ben7.length ? 'A benefic there gives a handsome, accomplished partner' : ''}${ben7.length && mal7.length ? '; ' : ''}${mal7.length ? 'a malefic there gives plain looks' : ''}.`, `सातवें में: ${list(in7.map(x => x.id), lang)}। ${ben7.length ? 'वहाँ शुभ ग्रह सुंदर, गुणी साथी देता है' : ''}${ben7.length && mal7.length ? '; ' : ''}${mal7.length ? 'वहाँ पाप ग्रह साधारण रूप देता है' : ''}।`) })
  else ss.push({ id: 'sign-7', tone: 'neutral', text: L(`The 7th is empty: read the partner from its sign, ${S(signH(7), lang)}.`, `सातवाँ खाली: साथी को उसकी राशि ${S(signH(7), lang)} से पढ़ें।`) })
  const alord = G.get(lordOf(arudha))
  if (alord) ss.push({ id: 'arudha', tone: 'neutral', text: L(`Also read the partner from the Arudha lord ${N(alord.id, lang)} and the 7th from it, ${S(nth(alord.rashi, 7), lang)}${inH(houseFrom(asc, nth(alord.rashi, 7))).length ? ` (holding ${list(inH(houseFrom(asc, nth(alord.rashi, 7))).map(x => x.id), lang)})` : ''}.`, `साथी को आरूढ़ स्वामी ${N(alord.id, lang)} और उससे सातवें ${S(nth(alord.rashi, 7), lang)} से भी पढ़ें${inH(houseFrom(asc, nth(alord.rashi, 7))).length ? ` (वहाँ ${list(inH(houseFrom(asc, nth(alord.rashi, 7))).map(x => x.id), lang)})` : ''}।`) })
  if (mo && ve && evenOf(mo) && evenOf(ve) && strength(mo) > 0 && strength(ve) > 0) ss.push({ id: 'mo-ve-even', tone: 'good', text: L('Strong Venus and Moon in even signs or navamshas: a beautiful, accomplished, virtuous partner.', 'बली शुक्र और चंद्र सम राशि या नवांश में: सुंदर, गुणी, सदाचारी साथी।') })

  // ── 9. Character (the classical table) ──
  const ch = group('character', t('Character (classical table)', 'चरित्र (शास्त्रीय सारणी)'))
  if (ll && mo) {
    const mobs = [mob, mobilityOf(ll.rashi), mobilityOf(mo.rashi)]
    if (mobs.every(m => m === 'fixed')) ch.push({ id: 'pure', tone: 'good', text: L('Lagna, Lagna lord and Moon in fixed signs: pure and unspoilt.', 'लग्न, लग्नेश और चंद्र स्थिर राशि में: शुद्ध और निष्कलंक।') })
    else if (mobs.every(m => m === 'movable')) ch.push({ id: 'spoilt', tone: 'bad', text: L('Lagna, Lagna lord and Moon in movable signs: the classical reading of a past lapse.', 'लग्न, लग्नेश और चंद्र चर राशि में: अतीत की चूक का शास्त्रीय संकेत।') })
    else if (mob === 'movable' && mobilityOf(mo.rashi) === 'dual') ch.push({ id: 'minor', tone: 'mixed', text: L('Movable Lagna, Moon in a dual sign: a negligible flaw.', 'चर लग्न, द्विस्वभाव राशि में चंद्र: नगण्य दोष।') })
  }
  if (mo && ma && mo.rashi === ma.rashi) ch.push({ id: 'mo-ma', tone: 'mixed', text: L(`Moon and Mars together in a ${mobilityOf(mo.rashi) === 'movable' ? 'movable sign: an open affair' : 'fixed or dual sign: a secret affair'}, classically.`, `चंद्र और मंगल साथ ${mobilityOf(mo.rashi) === 'movable' ? 'चर राशि में: शास्त्रानुसार खुला संबंध' : 'स्थिर या द्विस्वभाव राशि में: शास्त्रानुसार गुप्त संबंध'}।`) })
  if (mo && sa && house(mo) === 1 && house(sa) === 1) ch.push({ id: 'sa-mo-1', tone: 'mixed', text: L('Saturn and Moon in the Lagna: open indulgence, classically.', 'शनि और चंद्र लग्न में: शास्त्रानुसार खुला भोग।') })
  const unch: string[] = []
  if (ma && sa && KENDRA.includes(house(ma)) && KENDRA.includes(house(sa)) && ve && mo && (aspects(mo, ve.rashi) || mo.rashi === ve.rashi) && (ve.rashi === 8 || Math.floor(ve.degree / 10) === 0 && [4, 8, 12].includes(ve.rashi))) unch.push(L('Mars and Saturn in kendras, Venus under the Moon in Scorpio or its dreshkana', 'मंगल और शनि केंद्र में, वृश्चिक या उसके द्रेष्काण में शुक्र पर चंद्र'))
  if (inH(5).some(x => isMal(x) && DEBIL[x.id] === x.rashi && malOn(x).length)) unch.push(L('a debilitated malefic in the 5th under another malefic', 'पंचम में नीच पाप ग्रह पर दूसरे पाप ग्रह का प्रभाव'))
  if (su && house(su) === 1) unch.push(L('the Sun in the Lagna', 'लग्न में सूर्य'))
  if ([6, 7, 11].every(h => inH(h).some(isMal))) unch.push(L('malefics in all of the 6th, 7th and 11th', '6, 7 और 11 सभी में पाप ग्रह'))
  if (unch.length) ch.push({ id: 'unchaste', tone: 'bad', text: L(`Classical signs of unfaithfulness: ${unch.join('; ')}.`, `बेवफ़ाई के शास्त्रीय संकेत: ${unch.join('; ')}।`) })
  ch.push({ id: 'discretion', tone: 'neutral', text: L('Read this table with discretion and for either partner; never as a verdict on a person.', 'यह सारणी विवेक से और दोनों साथियों के लिए पढ़ें; किसी व्यक्ति पर निर्णय के रूप में कभी नहीं।') })

  // ── 10. Love marriage ──
  const lv = group('love', t('Love leading to marriage', 'प्रेम से विवाह'))
  const lp = mk(lv)
  if (mo && [3, 6, 7, 10, 11].includes(house(mo)) && !MALEFIC_SIGN.has(mo.rashi)) {
    const by = [me, su, ju].filter((x): x is GrahaData => !!x && (aspects(x, mo.rashi) || x.rashi === mo.rashi))
    if (by.length) lp('moon-loved', 'good', `The Moon in the ${house(mo)}th in a benefic's sign under ${list(by.map(x => x.id), lang)}: the loved one becomes the spouse.`, `चंद्र ${house(mo)}वें में शुभ राशि में ${list(by.map(x => x.id), lang)} के प्रभाव में: प्रिय ही जीवनसाथी।`)
  }
  if (exchange(ll, l12)) lp('ll-l12-exchange', 'good', 'Lagna lord and 12th lord in exchange: a love match.', 'लग्नेश और द्वादशेश में परिवर्तन: प्रेम विवाह।')
  if (exchange(ll, l7)) lp('ll-l7-exchange', 'good', 'Lagna lord and 7th lord in exchange: a love match.', 'लग्नेश और सप्तमेश में परिवर्तन: प्रेम विवाह।')
  if (ve && mo && ownOrExalt(ve) && ownOrExalt(mo)) lp('ve-mo-own', 'good', 'Venus and the Moon both in own or exaltation signs: a love match.', 'शुक्र और चंद्र दोनों स्वराशि या उच्च में: प्रेम विवाह।')
  if (l5 && l7 && l5.id !== l7.id && (related(l5, l7))) lp('l5-l7', 'good', `5th lord ${N(l5.id, lang)} and 7th lord ${N(l7.id, lang)} connected: romance turns to marriage.`, `पंचमेश ${N(l5.id, lang)} और सप्तमेश ${N(l7.id, lang)} जुड़े: प्रेम विवाह में बदलता है।`)
  if (ll && l5 && (ll.id === l5.id || related(ll, l5))) {
    const to7 = (l7 && (ll.id === l7.id || l5.id === l7.id || related(l5, l7) || related(ll, l7))) || [ll, l5].some(x => x.rashi === signH(7) || aspects(x, signH(7)))
    lv.push({ id: 'll-l5', tone: to7 ? 'good' : 'mixed', text: L(`Lagna lord linked with the 5th lord: a love affair${to7 ? ', and tied to the 7th too, so it leads to marriage' : ', but not tied to the 7th, so not necessarily marriage'}.`, `लग्नेश पंचमेश से जुड़ा: प्रेम संबंध${to7 ? ', और सातवें से भी जुड़ा, अतः विवाह तक' : ', पर सातवें से नहीं, अतः विवाह आवश्यक नहीं'}।`) })
  }
  if (!lv.length) lv.push({ id: 'none', tone: 'neutral', text: L('No love-marriage combination is present.', 'प्रेम विवाह का कोई योग उपस्थित नहीं।') })

  // ── 11. Love between the couple ──
  const hm = group('harmony', t('Love between husband and wife', 'पति-पत्नी में प्रेम'))
  const hh = mk(hm)
  if (ll && l7 && ll.id !== l7.id) {
    const lk = link(ll, l7)
    const d = houseFrom(ll.rashi, l7.rashi)
    if (lk?.type === 'ithasala' && lk.aspect === 'friendly') hh('friendly', 'good', 'Lagna lord and 7th lord in a friendly ithsala (3, 5, 9, 11): love and happiness between the two.', 'लग्नेश और सप्तमेश मित्र इत्थशाल (3, 5, 9, 11) में: दोनों में प्रेम और सुख।', 'h', 2)
    else if (lk?.type === 'ithasala' && ll.rashi === l7.rashi) hh('hostile-together', 'mixed', 'Lagna lord and 7th lord in a hostile contact but in one sign: quarrels, then compromise.', 'लग्नेश और सप्तमेश शत्रु संबंध में पर एक राशि में: कलह, फिर समझौता।', 'h')
    else if (lk?.type === 'ithasala') hh('hostile', 'bad', 'Lagna lord and 7th lord in a hostile ithsala: always in conflict.', 'लग्नेश और सप्तमेश शत्रु इत्थशाल में: सदा संघर्ष।', 'h', 2)
    if (d === 2 || d === 12) hh('dwirdwadash', 'bad', 'Lagna lord and 7th lord 2–12 apart: differences of opinion.', 'लग्नेश और सप्तमेश 2–12 पर: मतभेद।', 'h')
    if (d === 6 || d === 8) hh('shashtashtak', 'bad', 'Lagna lord and 7th lord 6–8 apart: disputes and quarrels.', 'लग्नेश और सप्तमेश 6–8 पर: विवाद और कलह।', 'h', 2)
  }
  const satRole = ll?.id === 'Sa' ? 1 : l7?.id === 'Sa' ? 7 : 0
  const dom = satRole ? satRole : MALEFIC_SIGN.has(asc) && !MALEFIC_SIGN.has(signH(7)) ? 1 : MALEFIC_SIGN.has(signH(7)) && !MALEFIC_SIGN.has(asc) ? 7 : 0
  if (mob === 'dual') hm.push({ id: 'no-dominance', tone: 'good', text: L('Dual Lagna (the lords are Jupiter and Mercury): no unfair dominance between the two.', 'द्विस्वभाव लग्न (स्वामी गुरु और बुध): किसी का अनुचित प्रभुत्व नहीं।') })
  else if (dom) hm.push({ id: 'dominance', tone: 'neutral', text: L(`${dom === 1 ? 'The querist\'s side' : 'The partner'} dominates (${satRole ? `Saturn rules the ${satRole === 1 ? 'Lagna' : '7th'}` : `a malefic's sign on the ${dom === 1 ? 'Lagna' : '7th'}`}).`, `${dom === 1 ? 'प्रश्नकर्ता का पक्ष' : 'साथी'} प्रभावी (${satRole ? `शनि ${satRole === 1 ? 'लग्न' : 'सातवें'} का स्वामी` : `${dom === 1 ? 'लग्न' : 'सातवें'} पर पाप ग्रह की राशि`})।`) })
  if (ve) hh('ve-karaka', strength(ve) > 0 && !afflicted(ve) ? 'good' : weak(ve) || afflicted(ve) ? 'bad' : 'neutral', `Venus, karaka of the wife, is ${strength(ve) > 0 && !afflicted(ve) ? 'strong: the wife is happy' : weak(ve) || afflicted(ve) ? 'weak or afflicted: the wife is unhappy' : 'middling'}.`, `पत्नी का कारक शुक्र ${strength(ve) > 0 && !afflicted(ve) ? 'बली: पत्नी सुखी' : weak(ve) || afflicted(ve) ? 'निर्बल या पीड़ित: पत्नी दुखी' : 'मध्यम'}।`, 'h')
  const hk = [ju, su].filter((x): x is GrahaData => !!x).sort((a, b) => strength(b) - strength(a))[0]
  if (hk) hh('hu-karaka', strength(hk) > 0 && !afflicted(hk) ? 'good' : weak(hk) || afflicted(hk) ? 'bad' : 'neutral', `${N(hk.id, lang)}, the stronger karaka of the husband (Jupiter or Sun), is ${strength(hk) > 0 && !afflicted(hk) ? 'strong: the husband is happy' : weak(hk) || afflicted(hk) ? 'weak or afflicted: the husband is unhappy' : 'middling'}.`, `पति के कारकों (गुरु या सूर्य) में बली ${N(hk.id, lang)} ${strength(hk) > 0 && !afflicted(hk) ? 'बली: पति सुखी' : weak(hk) || afflicted(hk) ? 'निर्बल या पीड़ित: पति दुखी' : 'मध्यम'}।`, 'h')

  // ── 12. Discord, separation and divorce ──
  const ds = group('discord', t('Disputes and discord', 'विवाद और कलह'))
  const dd = mk(ds)
  if (mo && ma && mo.rashi === ma.rashi && [1, 5, 7, 9].includes(house(mo))) dd('mo-ma-fight', 'bad', `Moon and Mars together in the ${house(mo)}th: the couple quarrelled the night before.`, `चंद्र और मंगल साथ ${house(mo)}वें में: दंपति में पिछली रात कलह।`, 'h')
  if (l7 && l7.rashi === 6) dd('l7-virgo', 'bad', '7th lord in Virgo, the natural 6th: marital problems.', 'सप्तमेश कन्या, प्राकृतिक षष्ठ में: वैवाहिक समस्याएँ।', 'h')
  if (ju && exalted(ju)) dd('ju-exalted', 'bad', 'Jupiter exalted in a marriage query: discord.', 'विवाह प्रश्न में उच्च गुरु: कलह।', 'h')
  if (sa && ve) {
    const d = houseFrom(ve.rashi, sa.rashi)
    if (d === 7) dd('sa-7-ve', 'bad', 'Saturn 7th from Venus: discord.', 'शुक्र से सातवें शनि: कलह।', 'h')
    if (d === 6 || d === 12) dd('sa-ve-6-12', 'bad', 'Saturn and Venus 6–12 apart: discord that can end in divorce.', 'शनि और शुक्र 6–12 पर: कलह जो तलाक तक जा सकता है।', 'h', 2)
  }
  const on7 = onSign(signH(7))
  const maSa7 = on7.filter(x => x.id === 'Ma' || x.id === 'Sa')
  if (maSa7.length) dd('ma-sa-7', 'bad', `${list(maSa7.map(x => x.id), lang)} on the 7th: ${maSa7.some(x => x.id === 'Ma') ? 'Mars brings divorce' : ''}${maSa7.length > 1 ? ', ' : ''}${maSa7.some(x => x.id === 'Sa') ? 'Saturn brings separation' : ''}, depending on the rest.`, `सातवें पर ${list(maSa7.map(x => x.id), lang)}: ${maSa7.some(x => x.id === 'Ma') ? 'मंगल तलाक' : ''}${maSa7.length > 1 ? ', ' : ''}${maSa7.some(x => x.id === 'Sa') ? 'शनि अलगाव' : ''}, शेष पर निर्भर।`, 'h')
  const l76 = (l7 && house(l7) === 6 && l7) || (l6 && house(l6) === 7 && l6)
  if (l76 && (malOn(l76).length || (l8 && related(l8, l76)))) dd('l7-6-afflicted', 'bad', `${l76.id === l7?.id ? '7th lord in the 6th' : '6th lord in the 7th'}, under malefics or the 8th lord: disputes, court cases, even danger to the spouse.`, `${l76.id === l7?.id ? 'सप्तमेश छठे में' : 'षष्ठेश सातवें में'}, पाप ग्रह या अष्टमेश के प्रभाव में: विवाद, मुकदमे, जीवनसाथी को संकट तक।`, 'h', 2)
  if (ma && ma.rashi === signH(8) && sa && (aspects(sa, ma.rashi) || sa.rashi === ma.rashi)) dd('ma-8-sa', 'bad', 'Mars in the 8th under Saturn: marital discord.', 'आठवें में मंगल पर शनि: वैवाहिक कलह।', 'h')
  if (!ds.length) ds.push({ id: 'none', tone: 'good', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  const sx = group('separation', t('Separation and divorce', 'अलगाव और तलाक'))
  const sp2 = mk(sx)
  /** Rahu, Ketu, the Sun and the 12th lord bearing on a sign (or a planet on the node axis). */
  const sepOn = (sign: Rashi | undefined, self?: GrahaData) => {
    if (!sign) return [] as GrahaData[]
    return nine.filter(x => (NODES_OR(x) || x.id === 'Su' || x.id === lordH(12)) && x.id !== self?.id
      && (x.rashi === sign || aspects(x, sign) || (NODES_OR(x) && !!self && inNodeAxis(self))))
  }
  const separatists = [...new Set([...sepOn(signH(7)), ...sepOn(l7?.rashi, l7), ...sepOn(ve?.rashi, ve)].map(x => x.id))]
  const ra17 = ra && [1, 7].includes(house(ra))
  if (ra17 && ((l7 && house(l7) === 12) || (l12 && house(l12) === 7))) sp2('nodes-1-7', 'bad', `Nodes across the Lagna and 7th, and ${l7 && house(l7) === 12 ? 'the 7th lord in the 12th' : 'the 12th lord in the 7th'}: separation.`, `राहु-केतु लग्न-सप्तम अक्ष पर, और ${l7 && house(l7) === 12 ? 'सप्तमेश बारहवें में' : 'द्वादशेश सातवें में'}: अलगाव।`, 'h', 2)
  const axis = [l7, l12].filter((x): x is GrahaData => !!x && !NODES_OR(x) && inNodeAxis(x))
  if (axis.length) sp2('lord-in-axis', 'bad', `${list([...new Set(axis.map(x => x.id))], lang)} (7th or 12th lord) on the Rahu–Ketu axis: separation.`, `${list([...new Set(axis.map(x => x.id))], lang)} (सप्तमेश या द्वादशेश) राहु-केतु अक्ष पर: अलगाव।`, 'h')
  if (su && house(su) === 7 && afflicted(su)) sp2('su-7', 'bad', `Afflicted Sun in the 7th: separation${female ? '; in a woman\'s query with a weak 7th lord, the husband may leave' : ''}.`, `सातवें में पीड़ित सूर्य: अलगाव${female ? '; स्त्री के प्रश्न में निर्बल सप्तमेश हो तो पति छोड़ सकता है' : ''}।`, 'h')
  else if (female && su && house(su) === 7 && l7 && (weak(l7) || afflicted(l7))) sp2('su-7-female', 'bad', 'A woman\'s query, the Sun in the 7th and a weak 7th lord: the husband may leave.', 'स्त्री का प्रश्न, सातवें में सूर्य और निर्बल सप्तमेश: पति छोड़ सकता है।', 'h')
  if (separatists.length) {
    const hard = [ma, sa].some(x => x && (x.rashi === signH(7) || aspects(x, signH(7)) || (l7 && related(x, l7)) || (ve && related(x, ve))))
    const legal = l6 && (l6.rashi === signH(7) || aspects(l6, signH(7)) || (l7 && related(l6, l7)) || (ve && related(l6, ve)))
    sp2('separatists', 'bad', `Separating planets (${list(separatists as GrahaId[], lang)}) bear on the 7th, its lord or Venus: separation${hard ? '; with Mars or Saturn joining, divorce' : ''}${hard && legal ? ', and with the 6th lord too, a bitter legal fight' : hard ? ' (but no 6th-lord tie, so a legal divorce is less likely)' : ''}.`, `अलगाव करने वाले ग्रह (${list(separatists as GrahaId[], lang)}) सातवें, उसके स्वामी या शुक्र पर: अलगाव${hard ? '; मंगल या शनि भी हों तो तलाक' : ''}${hard && legal ? ', और षष्ठेश भी हो तो कटु कानूनी लड़ाई' : hard ? ' (पर षष्ठेश का संबंध नहीं, अतः कानूनी तलाक कम संभव)' : ''}।`, 'h', hard ? 2 : 1)
  }
  if (ve && sa && ra && (inNodeAxis(ve) || inNodeAxis(sa)) && [2, 6, 8, 12].includes(house(ve)) && [2, 6, 8, 12].includes(house(sa))) sp2('ve-sa-axis', 'bad', 'Venus and Saturn with the nodes on the 6–12 or 2–8 axis: divorce.', 'शुक्र और शनि राहु-केतु सहित 6–12 या 2–8 अक्ष पर: तलाक।', 'h', 2)
  if (mal7.length && ve && l7 && (weak(ve) || afflicted(ve)) && (weak(l7) || afflicted(l7))) sp2('mal-7-weak', 'bad', 'Malefics in the 7th with Venus and the 7th lord weak or afflicted: divorce.', 'सातवें में पाप ग्रह, शुक्र और सप्तमेश निर्बल या पीड़ित: तलाक।', 'h', 2)
  if (ve && mo && house(ve) === 7 && house(mo) === 7 && afflicted(ve) && afflicted(mo)) sp2('ve-mo-7', 'bad', 'Venus and the Moon afflicted in the 7th: divorce.', 'सातवें में पीड़ित शुक्र और चंद्र: तलाक।', 'h', 2)
  if (ll && l7 && ll.id !== l7.id && link(ll, l7)?.aspect === 'hostile' && (link(ll, l7)?.type ?? 'none') !== 'none' && [ll, l7].some(x => (ma && related(x, ma)) || inNodeAxis(x))) sp2('hostile-ma-nodes', 'bad', 'Lagna lord and 7th lord in a hostile aspect, with Mars or the nodes involved: divorce.', 'लग्नेश और सप्तमेश शत्रु दृष्टि में, मंगल या राहु-केतु सहित: तलाक।', 'h')
  if (!sx.length) sx.push({ id: 'none', tone: 'good', text: L('None of the separation or divorce combinations is present.', 'अलगाव या तलाक का कोई योग उपस्थित नहीं।') })
  sx.push({ id: 'context', tone: 'neutral', text: L('Weigh divorce against the couple\'s social, religious and legal background; where it is hard, the same signs show strain, not a decree.', 'तलाक को दंपति की सामाजिक, धार्मिक और कानूनी पृष्ठभूमि से तौलें; जहाँ यह कठिन हो, वहाँ ये संकेत तनाव दिखाते हैं, निर्णय नहीं।') })

  // ── 13. Grave combinations ──
  const gr = group('grave', t('Grave combinations', 'गंभीर योग'))
  const gp = (id: string, en: string, h: string) => mk(gr)(id, 'bad', en, h, 'g')
  if (ve) {
    const v8 = nth(ve.rashi, 8), at8 = nine.filter(x => x.rashi === v8 && isMal(x))
    if (at8.length) {
      const ids = at8.map(x => x.id)
      const how = ids.includes('Ma') && ids.includes('Sa') ? t('an accident', 'दुर्घटना') : ids.includes('Sa') && ids.includes('Ra') ? t('a sudden event', 'अचानक घटना') : WATERY.has(ve.rashi) ? (mo && mo.rashi === ve.rashi ? t('drowning at sea', 'समुद्र में डूबना') : t('drowning', 'डूबना')) : t('unnatural causes', 'अप्राकृतिक कारण')
      gp('ve-8', `Malefics 8th from Venus (${list(ids, lang)}): danger to the spouse by ${how.en}.`, `शुक्र से आठवें पाप ग्रह (${list(ids, lang)}): जीवनसाथी को ${how.hi} से संकट।`)
    }
    if (at8.length && [1, 5, 8].includes(ve.rashi)) { const lord = G.get(lordOf(ve.rashi)); if (lord && (aspects(lord, ve.rashi))) gp('ve-fire', `Venus in ${S(ve.rashi, lang)} aspected by its lord ${N(lord.id, lang)}: danger to the spouse from fire.`, `शुक्र ${S(ve.rashi, lang)} में अपने स्वामी ${N(lord.id, lang)} से दृष्ट: जीवनसाथी को अग्नि से संकट।`) }
  }
  if (mo && [1, 6, 8].includes(house(mo)) && mal7.length) gp('widow-moon', `The Moon in the ${house(mo) === 1 ? 'Lagna' : `${house(mo)}th`} and a malefic in the 7th: danger to the spouse within eight years.`, `चंद्र ${house(mo) === 1 ? 'लग्न' : `${house(mo)}वें`} में और सातवें में पाप ग्रह: आठ वर्षों में जीवनसाथी को संकट।`)
  if (l7 && afflicted(l7) && [1, 6, 9, 12].includes(house(l7)) && nine.some(x => isMal(x) && x.id !== l7.id && x.rashi === l7.rashi) && malOn(l7).some(x => x.rashi !== l7.rashi)) gp('widow-l7', `Afflicted 7th lord in the ${house(l7)}th, joined and aspected by malefics: loss of the first spouse.`, `पीड़ित सप्तमेश ${house(l7)}वें में, पाप ग्रहों से युत और दृष्ट: पहले जीवनसाथी की हानि।`)
  if (malOnH(7).length && !benOnH(7).length && (l7 ? weak(l7) : false)) gp('widow-7-weak', `A weak 7th under malefics (${list(malOnH(7).map(x => x.id), lang)}).`, `पाप प्रभाव में निर्बल सातवाँ भाव (${list(malOnH(7).map(x => x.id), lang)})।`)
  const wl = [l7, ve].filter((x): x is GrahaData => !!x && (DEBIL[x.id] === x.rashi || x.isCombust || malOn(x).length >= 2) && DUSTHANA.includes(house(x)))
  if (wl.length) gp('widow-l7-ve', `${list([...new Set(wl.map(x => x.id))], lang)} (7th lord, Venus) in a dusthana, debilitated, combust or under malefics.`, `${list([...new Set(wl.map(x => x.id))], lang)} (सप्तमेश, शुक्र) दुःस्थान में, नीच, अस्त या पाप प्रभाव में।`)
  const vm = [ve, me].filter((x): x is GrahaData => !!x && afflicted(x))
  if (vm.some(x => [1, 8].includes(house(x))) || (ve && me && afflicted(ve) && afflicted(me) && [7, 11].includes(house(ve)) && house(ve) === house(me))) gp('widow-ve-me', 'Afflicted Venus or Mercury in the Lagna or 8th, or both afflicted in the 7th or 11th.', 'लग्न या आठवें में पीड़ित शुक्र या बुध, या दोनों पीड़ित सातवें या ग्यारहवें में।')
  if (mo && ma && ((mo.rashi === ma.rashi && [1, 7].includes(house(mo))) || (house(mo) === 1 && house(ma) === 7))) gp('couple-mo-ma', 'Moon and Mars together in the Lagna or 7th, or the Moon in the Lagna with Mars in the 7th: danger to the couple.', 'चंद्र और मंगल साथ लग्न या सातवें में, या चंद्र लग्न में और मंगल सातवें में: दंपति को संकट।')
  if (mo && ma && [6, 8].includes(houseFrom(mo.rashi, ma.rashi))) gp('couple-ma-from-mo', `Mars ${houseFrom(mo.rashi, ma.rashi)}th from the Moon: danger to the couple.`, `चंद्र से ${houseFrom(mo.rashi, ma.rashi)}वें मंगल: दंपति को संकट।`)
  if (mo && [6, 8].includes(house(mo)) && malOn(mo).length) gp('couple-moon-68', `The Moon in the ${house(mo)}th under malefics: danger to the couple.`, `चंद्र ${house(mo)}वें में पाप प्रभाव में: दंपति को संकट।`)
  if ([1, 7, 8].some(h => inH(h).some(x => isMal(x) && DEBIL[x.id] === x.rashi && malOn(x).length))) gp('couple-debil-mal', 'A debilitated malefic in the Lagna, 7th or 8th under malefics: danger to the couple.', 'लग्न, सातवें या आठवें में नीच पाप ग्रह पर पाप प्रभाव: दंपति को संकट।')
  if ([ll, l7].some(x => x && house(x) === 8 && afflicted(x)) && malOnH(1).length) gp('extreme-8', 'Afflicted Lagna lord or 7th lord in the 8th with the Lagna under malefics: the chapter warns of self-harm from marital strain.', 'पीड़ित लग्नेश या सप्तमेश आठवें में और लग्न पर पाप प्रभाव: वैवाहिक तनाव से आत्म-हानि की चेतावनी।')
  if (ve && [4, 8].every(k => onSign(nth(ve.rashi, k)).some(isMal))) gp('extreme-ve-4-8', 'The 4th and 8th from Venus under malefics: the chapter warns of self-harm.', 'शुक्र से चौथा और आठवाँ पाप प्रभाव में: आत्म-हानि की चेतावनी।')
  if (in7.filter(x => MALEFIC.has(x.id)).length >= 3) gp('extreme-3-7', 'Three malefics in the 7th: the chapter warns of violence against the spouse.', 'सातवें में तीन पाप ग्रह: जीवनसाथी पर हिंसा की चेतावनी।')
  if (l7?.id === 'Me' && [9, 12].includes(asc) && [6, 8].includes(house(l7)) && malOn(l7).length) gp('extreme-me', 'Mercury, the 7th lord, in the 6th or 8th under malefics, with the Lagna hemmed by the signs of Mars and Saturn: the chapter warns of a violent breakdown.', '7वें का स्वामी बुध 6 या 8 में पाप प्रभाव सहित, लग्न मंगल और शनि की राशियों से घिरा: हिंसक टूटन की चेतावनी।')
  if (grave) gr.push({ id: 'caution', tone: 'neutral', text: L('These are classical pointers. Never announce a death or a crime from them; use them to counsel, and weigh the birth charts.', 'ये शास्त्रीय संकेत हैं। इनसे कभी मृत्यु या अपराध की घोषणा न करें; परामर्श हेतु प्रयोग करें, और जन्म कुंडलियाँ तौलें।') })
  else gr.push({ id: 'none', tone: 'good', text: L('None of the listed combinations is present.', 'सूचीबद्ध कोई योग उपस्थित नहीं।') })

  // ── 14. Direction and timing ──
  const tm = group('timing', t('Direction and timing', 'दिशा और समय'))
  const lagnaLordS = ll ? strength(ll) : 0, arudhaLord = G.get(lordOf(arudha)), aS = arudhaLord ? strength(arudhaLord) : 0
  const fromA = arudha !== asc && aS > lagnaLordS
  const dirSign = fromA ? arudha : asc
  const direction = { dir: directionOf(dirSign), from: fromA ? 'arudha' as const : 'lagna' as const, sign: dirSign }
  tm.push({ id: 'direction', tone: 'neutral', text: L(`The partner comes from the ${DIR_T[direction.dir].en}, by the ${fromA ? `Arudha ${S(arudha, lang)}` : `Lagna ${S(asc, lang)}`}, the stronger of the two.`, `साथी ${DIR_T[direction.dir].hi} दिशा से, ${fromA ? `आरूढ़ ${S(arudha, lang)}` : `लग्न ${S(asc, lang)}`} से, जो दोनों में बली है।`) })
  if (ll && l7 && ll.id !== l7.id) {
    const lk = link(ll, l7)
    if (lk?.type === 'ithasala' && lk.daysAtCurrentSpeed != null) tm.push({ id: 'ith-days', tone: 'good', text: L(`Lagna lord and 7th lord perfect their ithsala in about ${lk.daysAtCurrentSpeed} days: a time for the match.`, `लग्नेश और सप्तमेश लगभग ${lk.daysAtCurrentSpeed} दिन में इत्थशाल पूर्ण करते हैं: संबंध का समय।`) })
    else tm.push({ id: 'no-ith', tone: 'neutral', text: L('Lagna lord has no ithsala with the 7th lord: time it by transit.', 'लग्नेश का सप्तमेश से इत्थशाल नहीं: गोचर से समय देखें।') })
  }
  const toSign = (g: GrahaData, s: Rashi) => (g.speed > 0 ? Math.round(norm((s - 1) * 30 - g.lonSidereal) / g.speed) : null)
  if (ll && ll.rashi !== asc) { const d = toSign(ll, asc); if (d != null) tm.push({ id: 'll-to-lagna', tone: 'neutral', text: L(`Lagna lord ${N(ll.id, lang)} reaches the Lagna in about ${d} days, then also aspecting the 7th: a likely time.`, `लग्नेश ${N(ll.id, lang)} लगभग ${d} दिन में लग्न में आता है, तब सातवें पर भी दृष्टि: संभावित समय।`) }) }
  if (ve) {
    const v7 = nth(ve.rashi, 7)
    const movers = [ll, ve].filter((x): x is GrahaData => !!x).map(x => ({ x, d: x.rashi === v7 ? 0 : toSign(x, v7) })).filter(o => o.d != null)
    if (movers.length) tm.push({ id: 've-7', tone: 'neutral', text: L(`Transit of ${movers.map(o => `${N(o.x.id, lang)} (about ${o.d} days)`).join(' and ')} into ${S(v7, lang)}, the 7th from Venus: a likely wedding time.`, `${movers.map(o => `${N(o.x.id, lang)} (लगभग ${o.d} दिन)`).join(' और ')} का शुक्र से सातवें ${S(v7, lang)} में गोचर: विवाह का संभावित समय।`) })
  }
  tm.push({ id: 'scope', tone: 'neutral', text: L('Delay or denial in a prashna covers about a year; it does not deny marriage for life.', 'प्रश्न में विलंब या निषेध लगभग एक वर्ष के लिए है; जीवन भर का निषेध नहीं।') })

  const verdict: MarriageReading['prospect']['verdict'] = pro >= con + 3 ? 'likely' : con >= pro + 3 ? 'unlikely' : 'doubtful'
  const hv: MarriageReading['harmony']['verdict'] = hPro >= hCon + 2 ? 'harmonious' : hCon >= hPro + 2 ? 'discordant' : 'mixed'
  return { groups, prospect: { verdict, for: pro, against: con }, pace, harmony: { verdict: hv, for: hPro, against: hCon }, grave, direction }
}


// ── Reference ─────────────────────────────────────────────────

export interface MarriageSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'scope', title: t('Using a marriage prashna', 'विवाह प्रश्न का प्रयोग'),
    points: [
      t('"Bride" stands for the groom too when a woman\'s marriage is asked about.', 'स्त्री के विवाह के प्रश्न में "वधू" का अर्थ वर भी है।'),
      t('A prashna reaches about a year: delay or denial means not in that time. Read it with the birth charts, family enquiries and matching.', 'प्रश्न लगभग एक वर्ष तक देखता है: विलंब या निषेध का अर्थ उस अवधि में नहीं। जन्म कुंडली, पारिवारिक पूछताछ और मिलान के साथ पढ़ें।'),
      t('Counsel, and keep the querist\'s customs, religion and law in mind.', 'परामर्श दें, और प्रश्नकर्ता की परंपरा, धर्म और कानून ध्यान में रखें।'),
    ],
  },
  {
    id: 'success', title: t('Success and early marriage', 'सफलता और शीघ्र विवाह'),
    points: [
      t('Lagna lord and 7th lord together or in a favourable Tajika contact; one in the other\'s house; Venus, Lagna lord or 7th lord exalted with the Lagna or 7th, or the lords in exchange.', 'लग्नेश और सप्तमेश साथ या शुभ ताजिक संबंध में; एक दूसरे के भाव में; शुक्र, लग्नेश या सप्तमेश उच्च होकर लग्न या सातवें से जुड़े, या स्वामियों में परिवर्तन।'),
      t('The Moon in the 2nd, 7th or an upachaya (also the 5th) under Jupiter: early; under malefics: denial for now. The Moon in 1, 4, 5, 8, 9, 12 under malefics: obstacles.', 'चंद्र दूसरे, सातवें या उपचय (पंचम भी) में गुरु के प्रभाव में: शीघ्र; पाप प्रभाव में: अभी निषेध। 1, 4, 5, 8, 9, 12 में पाप प्रभाव में चंद्र: बाधा।'),
      t('Saturn in an even house gives a match, in an odd house denies it, unless in its own or exaltation sign in the Lagna or 7th. Saturn makes real what Jupiter promises.', 'सम भाव में शनि संबंध देता है, विषम में निषेध, सिवाय लग्न या सातवें में स्वराशि या उच्च के। गुरु का वचन शनि पूरा करता है।'),
      t('Lagna lord or Moon in the 7th, or the 7th lord in the Lagna: without effort. Lagna lord or Moon in ithsala with the 7th lord. Strong Moon and Venus in even signs or navamshas on the Lagna.', 'लग्नेश या चंद्र सातवें में, या सप्तमेश लग्न में: बिना प्रयास। लग्नेश या चंद्र का सप्तमेश से इत्थशाल। सम राशि या नवांश में बली चंद्र और शुक्र लग्न पर।'),
      t('For a man, the Lagna in a female dreshkana (1st of Taurus, Gemini, Virgo, Scorpio; 2nd of Cancer, Scorpio, Sagittarius, Capricorn, Aquarius, Pisces; 3rd of Virgo); for a woman the author prefers a male one. Gemini, Virgo, Libra or Aquarius rising with the Moon or Venus in 1 or 7. Venus or the Moon exalted in a good house.', 'पुरुष हेतु लग्न स्त्री द्रेष्काण में (वृष, मिथुन, कन्या, वृश्चिक का पहला; कर्क, वृश्चिक, धनु, मकर, कुंभ, मीन का दूसरा; कन्या का तीसरा); स्त्री हेतु लेखक पुरुष द्रेष्काण चाहते हैं। मिथुन, कन्या, तुला या कुंभ लग्न और 1 या 7 में चंद्र या शुक्र। शुभ भाव में उच्च शुक्र या चंद्र।'),
    ],
  },
  {
    id: 'obstacles', title: t('Delay, denial and hindrance', 'विलंब, निषेध और बाधा'),
    points: [
      t('Delay: a malefic 8th lord on the Lagna or 7th, or a malefic in the 8th.', 'विलंब: पापी अष्टमेश लग्न या सातवें पर, या आठवें में पाप ग्रह।'),
      t('No marriage for about a year: a waning Moon, or Venus, in the 6th or 8th in an even sign under malefics; Saturn in an odd house (not the Lagna).', 'लगभग एक वर्ष विवाह नहीं: कृष्ण पक्ष का चंद्र, या शुक्र, 6 या 8 में सम राशि में पाप प्रभाव सहित; विषम भाव में शनि (लग्न नहीं)।'),
      t('After fixing: a malefic in the 8th under another; the 8th lord tied to the 7th, its lord or Venus; the 6th lord or 6th-house malefics there (illness, disputes).', 'तय होने के बाद: आठवें में पाप ग्रह पर दूसरा; अष्टमेश सातवें, उसके स्वामी या शुक्र से जुड़ा; षष्ठेश या छठे के पाप ग्रह वहाँ (रोग, विवाद)।'),
    ],
  },
  {
    id: 'people', title: t('Negotiator and parents', 'मध्यस्थ और माता-पिता'),
    points: [
      t('Whoever\'s karaka or house lord is tied to the 2nd lord (speech) should negotiate.', 'जिसका कारक या भाव स्वामी द्वितीयेश (वाणी) से जुड़ा हो, वही बातचीत करे।'),
      t('Debilitated Sun or Moon bearing on neither the Lagna nor the Arudha: that parent absent at the wedding; on neither 7th: the other side\'s parent. The author reads presence rather than death, and suggests the Lagna lord and 7th lord as the test.', 'नीच सूर्य या चंद्र न लग्न पर न आरूढ़ पर: वह अभिभावक विवाह में अनुपस्थित; न किसी सातवें पर: दूसरे पक्ष के। लेखक मृत्यु नहीं, उपस्थिति पढ़ते हैं, और लग्नेश व सप्तमेश से परखने का सुझाव देते हैं।'),
      t('Nadi rule: Mercury behind the Sun, the Sun in the 8th, Mercury in the 7th under Saturn: danger to a father.', 'नाड़ी नियम: बुध सूर्य के पीछे, सूर्य आठवें, बुध सातवें में शनि के प्रभाव में: किसी पिता को संकट।'),
    ],
  },
  {
    id: 'life', title: t('Married life', 'वैवाहिक जीवन'),
    points: [
      t('Prosperity: 7th lord and Venus in upachayas (the 6th only if free of malefics and aspected by benefics); Lagna lord, Moon and 2nd lord well placed. Jupiter and 5th lord there: after a child; Mars and 3rd lord: after a brother.', 'समृद्धि: सप्तमेश और शुक्र उपचय में (छठा तभी जब पाप मुक्त और शुभ दृष्ट); लग्नेश, चंद्र और द्वितीयेश सुस्थित। गुरु और पंचमेश वहाँ: संतान के बाद; मंगल और तृतीयेश: भाई के बाद।'),
      t('The spouse: by the 7th lord\'s nature, benefics or malefics in the 7th, else the 7th sign; also the Arudha lord and the 7th from it.', 'जीवनसाथी: सप्तमेश के स्वभाव से, सातवें में शुभ या पाप ग्रह, अन्यथा सातवीं राशि; आरूढ़ स्वामी और उससे सातवाँ भी।'),
      t('Love: a friendly ithsala of the lords; a hostile one means conflict, softened if they share a sign; 2–12 differences, 6–8 quarrels. Dominance by Saturn as a lord, else a malefic\'s sign on the Lagna or 7th. Venus is the wife\'s karaka, Jupiter or the Sun the husband\'s.', 'प्रेम: स्वामियों का मित्र इत्थशाल; शत्रु संबंध में कलह, एक राशि में हों तो नरम; 2–12 मतभेद, 6–8 कलह। प्रभुत्व: स्वामी के रूप में शनि, अन्यथा लग्न या सातवें पर पाप राशि। शुक्र पत्नी का कारक, गुरु या सूर्य पति का।'),
      t('Love marriage: the Moon in 3, 6, 7, 10, 11 in a benefic\'s sign under Mercury, the Sun and Jupiter; Lagna lord in exchange with the 12th or 7th lord; Venus and Moon own or exalted; the 5th and 7th lords linked; Lagna lord with the 5th lord, and the 7th too.', 'प्रेम विवाह: 3, 6, 7, 10, 11 में शुभ राशि का चंद्र बुध, सूर्य और गुरु के प्रभाव में; लग्नेश का द्वादशेश या सप्तमेश से परिवर्तन; शुक्र और चंद्र स्वराशि या उच्च; पंचमेश और सप्तमेश जुड़े; लग्नेश पंचमेश से, और सातवें से भी।'),
      t('Consensual union, classically: benefics on the Lagna show willing love, malefics compulsion; the Moon with malefics or the Sun with benefics show who pressed it.', 'सहमति, शास्त्रानुसार: लग्न पर शुभ ग्रह स्वेच्छा का प्रेम, पाप ग्रह विवशता; पाप ग्रहों सहित चंद्र या शुभ ग्रहों सहित सूर्य बताते हैं दबाव किसका था।'),
    ],
  },
  {
    id: 'discord', title: t('Discord, separation, divorce', 'कलह, अलगाव, तलाक'),
    points: [
      t('Moon with Mars in 1, 5, 7, 9: a quarrel the night before. 7th lord in Virgo; Jupiter exalted; Saturn 7th from Venus; Saturn and Venus 6–12 (divorce). Mars on the 7th divorce, Saturn separation.', '1, 5, 7, 9 में चंद्र-मंगल: पिछली रात कलह। कन्या में सप्तमेश; उच्च गुरु; शुक्र से सातवें शनि; शनि-शुक्र 6–12 (तलाक)। सातवें पर मंगल तलाक, शनि अलगाव।'),
      t('Separators are Rahu, Ketu, the Sun and the 12th lord; Saturn, Mars and the 8th lord bring divorce; the 6th house or lord must join for a legal divorce.', 'अलगाव कारक राहु, केतु, सूर्य और द्वादशेश; शनि, मंगल और अष्टमेश तलाक लाते हैं; कानूनी तलाक हेतु छठा भाव या स्वामी जुड़ना चाहिए।'),
      t('Separation: nodes on the 1–7 axis with the 7th lord in the 12th or the 12th lord in the 7th; the 7th or 12th lord on the node axis; afflicted Sun in the 7th.', 'अलगाव: 1–7 अक्ष पर राहु-केतु और सप्तमेश बारहवें या द्वादशेश सातवें में; सप्तमेश या द्वादशेश राहु-केतु अक्ष पर; सातवें में पीड़ित सूर्य।'),
    ],
  },
  {
    id: 'grave', title: t('Grave combinations', 'गंभीर योग'),
    points: [
      t('Spouse: malefics 8th from Venus (Mars and Saturn an accident, Saturn and Rahu sudden; a fiery sign with its lord\'s aspect fire; a watery sign drowning, with the Moon at sea).', 'जीवनसाथी: शुक्र से आठवें पाप ग्रह (मंगल-शनि दुर्घटना, शनि-राहु अचानक; अग्नि राशि में स्वामी की दृष्टि अग्नि; जल राशि में डूबना, चंद्र सहित समुद्र)।'),
      t('Widowhood: the Moon in 1, 6 or 8 with a malefic in the 7th; afflicted 7th lord in 1, 6, 9, 12; a weak 7th under malefics; 7th lord or Venus debilitated, combust or in a dusthana under malefics; afflicted Venus or Mercury in 1 or 8, or both in 7 or 11.', 'वैधव्य: 1, 6 या 8 में चंद्र और सातवें में पाप ग्रह; 1, 6, 9, 12 में पीड़ित सप्तमेश; पाप प्रभाव में निर्बल सातवाँ; सप्तमेश या शुक्र नीच, अस्त या दुःस्थान में पाप प्रभाव सहित; 1 या 8 में पीड़ित शुक्र या बुध, या दोनों 7 या 11 में।'),
      t('The couple: Moon with Mars in 1 or 7 (or Moon in 1, Mars in 7); Mars 6th or 8th from the Moon; the Moon in 6 or 8 afflicted; debilitated malefics in 1, 7, 8 under malefics.', 'दंपति: 1 या 7 में चंद्र-मंगल (या चंद्र 1 में, मंगल 7 में); चंद्र से 6 या 8 में मंगल; 6 या 8 में पीड़ित चंद्र; 1, 7, 8 में नीच पाप ग्रह पर पाप प्रभाव।'),
      t('The extreme cases involve the 8th: an afflicted Lagna or 7th lord in the 8th, the 4th and 8th from Venus afflicted, three malefics in the 7th, or Mercury as 7th lord afflicted in 6 or 8 for Sagittarius or Pisces Lagna.', 'चरम स्थितियों में आठवाँ जुड़ता है: आठवें में पीड़ित लग्नेश या सप्तमेश, शुक्र से चौथा और आठवाँ पीड़ित, सातवें में तीन पाप ग्रह, या धनु या मीन लग्न में 6 या 8 में पीड़ित सप्तमेश बुध।'),
    ],
  },
  {
    id: 'timing', title: t('Direction and timing', 'दिशा और समय'),
    rows: [
      { term: t('East', 'पूर्व'), text: t('Aries, Leo, Sagittarius', 'मेष, सिंह, धनु') },
      { term: t('South', 'दक्षिण'), text: t('Taurus, Virgo, Capricorn', 'वृष, कन्या, मकर') },
      { term: t('West', 'पश्चिम'), text: t('Gemini, Libra, Aquarius', 'मिथुन, तुला, कुंभ') },
      { term: t('North', 'उत्तर'), text: t('Cancer, Scorpio, Pisces', 'कर्क, वृश्चिक, मीन') },
    ],
    points: [
      t('Direction from the stronger of the Lagna and the Arudha.', 'दिशा लग्न और आरूढ़ में बली से।'),
      t('With no ithsala of the Lagna lord, time by transit: the Lagna lord reaching the Lagna, and the Lagna lord and Venus reaching the 7th from Venus.', 'लग्नेश का इत्थशाल न हो तो गोचर से समय: लग्नेश का लग्न में आना, और लग्नेश व शुक्र का शुक्र से सातवें में आना।'),
    ],
  },
]

export function marriageSections(lang: EngineLang = 'en'): MarriageSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
