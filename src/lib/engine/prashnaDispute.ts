// ─────────────────────────────────────────────────────────────
//  src/lib/engine/prashnaDispute.ts
//  Fights, disputes, litigations, competitions (docs/research/
//  prashna-dispute-extract.md). Reads the cast chart for: stance,
//  arrival of the opponent, victory or defeat, plaintiff vs defendant,
//  fortress and armed conflict, treaty, who wins a case, intention,
//  the next hearing, compromise, prolonged dispute, lawyer, judgement,
//  and competition. Every rule is a pointer; the verdicts are tallies.
//  Pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { EngineLang } from './lang'
import { hasParasharaAspect } from './aspects'
import { TAJIKA_SEVEN, tajikaLink } from './tajika'
import { mookStrength } from './prashnaMook'
import { mobilityOf, riseOf } from './prashnaPrinciples'
import { navamshaSign } from './prashnaTheft'
import { EXALTATION_SIGN, MOOLATRIKONA_SIGN, OWN_SIGNS, naturalRelationship } from './dignity'

type T = { en: string; hi: string }
const t = (en: string, hi: string): T => ({ en, hi })

export type DisputeTone = 'good' | 'mixed' | 'bad' | 'neutral'
export interface DisputeItem { id: string; text: string; tone?: DisputeTone }
export type DisputeGroupId =
  | 'stance' | 'arrival' | 'victory' | 'roles' | 'fortress' | 'conflict'
  | 'treaty' | 'litigation' | 'intention' | 'hearing' | 'compromise'
  | 'prolonged' | 'lawyer' | 'judgement' | 'competition'
export interface DisputeGroup { id: DisputeGroupId; title: string; items: DisputeItem[] }

export interface DisputeChart {
  ascRashi: Rashi
  ascDegree: number
  grahas: GrahaData[]
  d9?: Partial<Record<GrahaId, Rashi>>
  /** Querist is plaintiff (files) or defendant; optional override of Lagna mobility hint. */
  role?: 'plaintiff' | 'defendant'
}

export interface DisputeReading {
  groups: DisputeGroup[]
  winner: { verdict: 'querist' | 'opponent' | 'drawn' | 'unclear'; for: number; against: number }
  arrival: 'arrives' | 'not' | 'returns' | 'unclear'
  compromise: 'likely' | 'unlikely' | 'open'
  hearing: 'continues' | 'concludes' | 'mixed'
  intention: 'good' | 'bad' | 'unclear'
  role: 'plaintiff' | 'defendant' | 'open'
  judgement: 'fair' | 'severe' | 'unfair' | 'mixed' | 'open'
  conflict: boolean
  grave: number
}

const SIGN_LORD: GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']
const lordOf = (r: Rashi): GrahaId => SIGN_LORD[r - 1]
const houseFrom = (from: Rashi, sign: Rashi) => ((sign - from + 12) % 12) + 1
const nth = (from: Rashi, n: number): Rashi => (((from - 1 + n - 1) % 12 + 12) % 12 + 1) as Rashi
const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const BEN_CORE = new Set<GrahaId>(['Ju', 'Ve', 'Me', 'Mo'])
const KENDRA = [1, 4, 7, 10]
const TRIKONA = [1, 5, 9]
const SOLAR = new Set<Rashi>([5, 6, 7, 8, 11, 12] as Rashi[])
const BIPED = (r: Rashi, deg: number) => [3, 6, 7, 11].includes(r) || (r === 9 && deg < 15)
const QUAD = (r: Rashi, deg: number) => [1, 2, 5].includes(r) || (r === 9 && deg >= 15) || (r === 10 && deg < 15)
const HUMAN = BIPED

const N = (g: GrahaId, lang: EngineLang) => (lang === 'hi' ? GRAHA_HI[g] ?? g : GRAHA_NAMES[g] ?? g)
const S = (r: Rashi, lang: EngineLang) => (lang === 'hi' ? RASHI_HI[r] : RASHI_NAMES[r])
const P = (x: T, lang: EngineLang) => (lang === 'hi' ? x.hi : x.en)
const list = (ids: GrahaId[], lang: EngineLang) => ids.map(g => N(g, lang)).join(', ')

export function readDispute(c: DisputeChart, lang: EngineLang = 'en'): DisputeReading {
  const hi = lang === 'hi'
  const L = (en: string, h: string) => (hi ? h : en)
  const asc = c.ascRashi
  const ascLon = ((c.ascDegree % 360) + 360) % 360
  const ascDeg = ascLon % 30
  const G = new Map(c.grahas.filter(g => NINE.includes(g.id)).map(g => [g.id, g]))
  const nine = NINE.map(id => G.get(id)).filter((g): g is GrahaData => !!g)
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
  const ish = (a?: GrahaData, b?: GrahaData) => link(a, b)?.type === 'ishrafa'
  const related = (a?: GrahaData, b?: GrahaData) => !!a && !!b && a.id !== b.id && (pac(a, b) || (link(a, b)?.type ?? 'none') !== 'none')
  const inH = (h: number) => nine.filter(g => house(g) === h)
  const signH = (h: number) => nth(asc, h)
  const papaKartari = (s: Rashi) => nine.some(x => isMal(x) && x.rashi === nth(s, 12)) && nine.some(x => isMal(x) && x.rashi === nth(s, 2))
  const exalted = (g: GrahaData) => EXALTATION_SIGN[g.id] === g.rashi
  const own = (g: GrahaData) => (OWN_SIGNS[g.id] ?? []).includes(g.rashi)
  const mool = (g: GrahaData) => MOOLATRIKONA_SIGN[g.id] === g.rashi
  const dignityBoost = (g: GrahaData) => (exalted(g) ? 3 : mool(g) ? 2 : own(g) ? 1 : 0) + (KENDRA.includes(house(g)) ? 1 : 0) + (TRIKONA.includes(house(g)) ? 1 : 0)
  const ll = gl(1), l4 = gl(4), l6 = gl(6), l7 = gl(7), l8 = gl(8), l9 = gl(9), l10 = gl(10)
  const mob = mobilityOf(asc)
  const rise = riseOf(asc)
  const d9Asc = navamshaSign(ascLon)
  const mob9 = mobilityOf(d9Asc)

  const groups: DisputeGroup[] = []
  const group = (id: DisputeGroupId, title: T) => { const g: DisputeGroup = { id, title: P(title, lang), items: [] }; groups.push(g); return g.items }
  let pro = 0, con = 0, grave = 0
  const mk = (items: DisputeItem[]) => (id: string, tone: DisputeTone, en: string, h: string, w = 1, graveHit = false) => {
    items.push({ id, tone, text: L(en, h) })
    if (tone === 'good') pro += w
    else if (tone === 'bad') con += w
    if (graveHit) grave++
  }

  // ── 1. Stance ──
  const st = group('stance', t('Stance in a fight', 'विवाद में स्थिति'))
  const sp = mk(st)
  const mal1 = inH(1).filter(isMal), ben1 = inH(1).filter(isBen)
  const mal7 = inH(7).filter(isMal), ben7 = inH(7).filter(isBen)
  if (mal1.length && ben7.length) sp('mal1-ben7', 'good', `Malefic in the Lagna (${list(mal1.map(x => x.id), lang)}) and benefic in the 7th (${list(ben7.map(x => x.id), lang)}): fighting spirit for the querist; the opponent is weakened.`, `लग्न में पाप (${list(mal1.map(x => x.id), lang)}) और सातवें में शुभ (${list(ben7.map(x => x.id), lang)}): प्रश्नकर्ता में युद्ध क्षमता; प्रतिपक्षी निर्बल।`, 2)
  if (ben1.length && mal7.length) sp('ben1-mal7', 'bad', `Benefic in the Lagna and malefic in the 7th: favours the opponent.`, 'लग्न में शुभ और सातवें में पाप: प्रतिपक्षी अनुकूल।', 2)
  if (ben1.filter(x => BEN_CORE.has(x.id)).length >= 3) sp('3ben-1', 'good', `At least three benefics in the Lagna: splendid victory for the querist.`, 'लग्न में कम से कम तीन शुभ: प्रश्नकर्ता की शानदार विजय।', 3)
  if (mal1.length >= 3) sp('3mal-1', 'bad', `At least three malefics in the Lagna: crushing defeat for the querist.`, 'लग्न में कम से कम तीन पाप: प्रश्नकर्ता की करारी हार।', 3)
  if (ben7.filter(x => BEN_CORE.has(x.id)).length >= 3) sp('3ben-7', 'bad', 'At least three benefics in the 7th: victory for the opponent.', 'सातवें में कम से कम तीन शुभ: प्रतिपक्षी की विजय।', 2)
  if (mal7.length >= 3) sp('3mal-7', 'good', 'At least three malefics in the 7th: defeat of the opponent.', 'सातवें में कम से कम तीन पाप: प्रतिपक्षी की हार।', 2)
  const campQ = [3, 4, 5, 6, 7, 8].flatMap(h => inH(h))
  const campE = [9, 10, 11, 12, 1, 2].flatMap(h => inH(h))
  const qBen = campQ.filter(isBen).length, qMal = campQ.filter(isMal).length
  const eBen = campE.filter(isBen).length, eMal = campE.filter(isMal).length
  st.push({ id: 'camps', tone: 'neutral', text: L(
    `Querist's camp (houses 3–8): ${qBen} benefics, ${qMal} malefics. Opponent's camp (9–2): ${eBen} benefics, ${eMal} malefics.`,
    `प्रश्नकर्ता पक्ष (भाव 3–8): ${qBen} शुभ, ${qMal} पाप। प्रतिपक्षी पक्ष (9–2): ${eBen} शुभ, ${eMal} पाप।`,
  ) })
  if (qBen > qMal && eMal >= eBen) sp('camp-q', 'good', 'Benefics dominate the querist camp: favours the querist.', 'प्रश्नकर्ता पक्ष में शुभ अधिक: प्रश्नकर्ता अनुकूल।')
  if (eBen > eMal && qMal >= qBen) sp('camp-e', 'bad', 'Benefics dominate the opponent camp: favours the opponent.', 'प्रतिपक्षी पक्ष में शुभ अधिक: प्रतिपक्षी अनुकूल।')

  // ── 2. Arrival ──
  const ar = group('arrival', t('Arrival of the opponent', 'प्रतिपक्षी का आगमन'))
  let arrival: DisputeReading['arrival'] = 'unclear'
  let arrYes = 0, arrNo = 0, arrRet = 0
  const ap = (id: string, tone: DisputeTone, en: string, h: string, kind: 'y' | 'n' | 'r') => {
    ar.push({ id, tone, text: L(en, h) })
    if (kind === 'y') arrYes++; else if (kind === 'n') arrNo++; else arrRet++
  }
  if (mob === 'movable' && mob9 === 'movable' && mo && mobilityOf(mo.rashi) === 'fixed') ap('arr-mov-fix', 'mixed', 'Movable Lagna and navamsha with the Moon in a fixed sign: the opponent arrives soon.', 'चर लग्न और नवांश, स्थिर राशि में चंद्र: प्रतिपक्षी शीघ्र आता है।', 'y')
  if (ll && l9 && !related(ll, l9)) ap('arr-no-ll9', 'mixed', 'Lagna lord and 9th lord are not linked: the opponent arrives.', 'लग्नेश और नवमेश असंबद्ध: प्रतिपक्षी आता है।', 'y')
  if (mob === 'movable' && inH(1).some(x => ['Su', 'Sa', 'Ve', 'Me'].includes(x.id))) ap('arr-planets-mov', 'mixed', 'Sun, Saturn, Venus or Mercury in a movable Lagna: early arrival.', 'चर लग्न में सूर्य, शनि, शुक्र या बुध: शीघ्र आगमन।', 'y')
  if ([ju, ve, me].every(x => x && house(x) === 4)) ap('arr-jvm-4', 'mixed', 'Jupiter, Venus and Mercury in the 4th: the opponent arrives soon.', 'चौथे में गुरु, शुक्र और बुध: प्रतिपक्षी शीघ्र आता है।', 'y')
  if (mob === 'movable' && inH(1).some(x => x.id === 'Su' || x.id === 'Ju')) ap('arr-su-ju', 'mixed', 'Movable Lagna with the Sun or Jupiter: arrival of the opponent.', 'चर लग्न में सूर्य या गुरु: प्रतिपक्षी का आगमन।', 'y')
  if (mo) {
    const steps = house(mo)
    const between = nine.filter(x => { const h = house(x); return h > 1 && h < steps })
    if (!between.length) {
      const unit = mob === 'movable' ? L('days', 'दिन') : mob === 'fixed' ? L('weeks', 'सप्ताह') : L('months', 'मास')
      ar.push({ id: 'timing', tone: 'neutral', text: L(`Count from Lagna to the Moon: ${steps - 1} houses → about ${steps - 1} ${unit} (no planet between).`, `लग्न से चंद्र तक गणना: ${steps - 1} भाव → लगभग ${steps - 1} ${unit} (बीच में ग्रह नहीं)।`) })
    }
  }
  if (mob === 'fixed' && mob9 === 'fixed' && mo && mobilityOf(mo.rashi) === 'movable') ap('no-fix-mov', 'good', 'Fixed Lagna and navamsha with the Moon movable: the opponent will not arrive.', 'स्थिर लग्न और नवांश, चर चंद्र: प्रतिपक्षी नहीं आएगा।', 'n')
  if (mob === 'fixed' && mo && mobilityOf(mo.rashi) === 'dual' && inH(6).some(x => ['Ju', 'Ve', 'Me'].includes(x.id) && isBen(x))) ap('no-grief', 'good', 'Fixed Lagna, dual Moon, benefic in the 6th: immediate loss to the opponent.', 'स्थिर लग्न, द्विस्वभाव चंद्र, छठे में शुभ: प्रतिपक्षी को तत्काल हानि।', 'n')
  if (mob === 'dual' && mo && mobilityOf(mo.rashi) === 'movable') ap('return-halfway', 'good', 'Dual Lagna with the Moon movable: the opponent turns back halfway.', 'द्विस्वभाव लग्न, चर चंद्र: प्रतिपक्षी आधे मार्ग से लौटता है।', 'r')
  if (inH(5).some(isMal) || inH(6).some(isMal)) ap('mal-56', 'good', 'Malefics in the 5th or 6th: non-arrival.', '5 या 6 में पाप: आगमन नहीं।', 'n')
  if (ll && l8 && l9 && [ll, l8, l9].every(x => mobilityOf(x.rashi) === 'fixed')) ap('lords-fixed', 'good', 'Lagna, 8th and 9th lords in fixed signs: non-arrival.', 'लग्नेश, अष्टमेश, नवमेश स्थिर राशियों में: आगमन नहीं।', 'n')
  if (ll && l9 && related(ll, l9)) ap('ll-l9-link', 'good', 'Lagna lord linked with the 9th lord: non-arrival.', 'लग्नेश नवमेश से जुड़ा: आगमन नहीं।', 'n')
  if (inH(1).some(x => ['Su', 'Sa', 'Ve', 'Me'].includes(x.id) && (mobilityOf(asc) === 'fixed' || (x.isRetro && x.id !== 'Su')))) ap('fixed-or-retro', 'good', 'Sun, Saturn, Venus or Mercury in fixed Lagna, or retrograde in movable (except the Sun): non-arrival.', 'स्थिर लग्न में सूर्य/शनि/शुक्र/बुध, या चर में वक्री (सूर्य छोड़कर): आगमन नहीं।', 'n')
  if (su && mo && house(su) === 4 && house(mo) === 4) ap('su-mo-4', 'good', 'Sun and Moon in the 4th: non-arrival.', 'चौथे में सूर्य और चंद्र: आगमन नहीं।', 'n')
  if (ju && sa && house(ju) === 1 && house(sa) === 1 && mob === 'fixed') ap('ju-sa-fixed', 'good', 'Jupiter and Saturn in a fixed Lagna: the opponent stops on the way.', 'स्थिर लग्न में गुरु और शनि: प्रतिपक्षी मार्ग में रुकता है।', 'n')
  if (mal1.length) ap('mal1-return', 'good', 'Malefic in the Lagna: the opponent retreats, often with further trouble on the return.', 'लग्न में पाप: प्रतिपक्षी पीछे हटता है, लौटते समय और कष्ट भी।', 'r')
  if (QUAD(signH(4), 0)) ap('quad-4', 'good', 'Quadruped sign on the 4th: the opponent retreats fearing defeat.', 'चौथे पर चतुष्पद राशि: प्रतिपक्षी हार के भय से पीछे हटता है।', 'r')
  arrival = arrRet > arrYes && arrRet > arrNo ? 'returns' : arrYes > arrNo + 1 ? 'arrives' : arrNo > arrYes + 1 ? 'not' : 'unclear'
  if (!ar.length) ar.push({ id: 'none', tone: 'neutral', text: L('No clear arrival combination.', 'स्पष्ट आगमन योग नहीं।') })

  // ── 3. Victory / defeat ──
  const vi = group('victory', t('Victory or defeat', 'विजय या पराजय'))
  const vp = mk(vi)
  if (inH(4).some(isMal)) vp('mal-4-defeat-e', 'good', 'Malefics in the 4th (opponent\'s field): the opponent returns after defeat.', 'चौथे में पाप (प्रतिपक्षी का क्षेत्र): प्रतिपक्षी हारकर लौटता है।')
  if ([4, 8, 11, 12].includes(signH(4)) && onSign(signH(4)).some(isBen)) vp('water-4', 'good', 'Cancer, Scorpio, Aquarius or Pisces on the 4th under benefics: defeat of the opponent.', 'चौथे पर कर्क/वृश्चिक/कुंभ/मीन शुभ प्रभाव में: प्रतिपक्षी की हार।')
  if (mob === 'movable' && mo && mobilityOf(mo.rashi) === 'dual' && onSign(asc).some(isMal) && onSign(mo.rashi).some(isMal)) {
    vp('encounter', 'good', 'Movable Lagna, dual Moon, both under malefics: an encounter; the opponent is defeated.', 'चर लग्न, द्विस्वभाव चंद्र, दोनों पर पाप: मुठभेड़; प्रतिपक्षी हारता है।')
  }
  if (mob === 'fixed' && ju && sa && aspects(ju, asc) && aspects(sa, asc)) {
    vp('no-move', 'mixed', 'Fixed Lagna aspected by Jupiter and Saturn: no movement of the opponent.', 'स्थिर लग्न गुरु–शनि दृष्ट: प्रतिपक्षी नहीं हिले।')
    if ([3, 5, 6].some(h => inH(h).some(isMal))) vp('armed-fixed', 'mixed', 'With malefics in 3, 5 or 6: an armed conflict still arises; malefics in the 4th make the opponent flee.', '3, 5 या 6 में पाप सहित: फिर भी सशस्त्र संघर्ष; चौथे में पाप से प्रतिपक्षी भागे।')
  }
  if (inH(7).some(isBen) && inH(10).some(isBen)) vp('ben-7-10', 'good', 'Benefics in the 7th and 10th: victory for the querist\'s side.', 'सातवें और दशम में शुभ: प्रश्नकर्ता पक्ष की विजय।', 2)
  if (inH(9).some(x => ['Ju', 'Me', 'Ve'].includes(x.id) && isBen(x))) vp('ben-9', 'good', 'Jupiter, Mercury or Venus in the 9th: victory.', 'नवम में गुरु, बुध या शुक्र: विजय।')
  if (inH(1).some(x => x.rashi === 1 || x.rashi === 2) && inH(1).some(isMal)) vp('ar-taurus-mal', 'bad', 'Aries or Taurus with malefics: the opponent advances to defeat the querist.', 'मेष या वृष पाप सहित: प्रतिपक्षी प्रश्नकर्ता को हराने आगे बढ़े।', 2)
  if (sa && ma && house(sa) === 9 && house(ma) === 9) vp('sa-ma-9', 'bad', 'Saturn and Mars in the 9th: defeat of the querist.', 'नवम में शनि और मंगल: प्रश्नकर्ता की हार।', 2)
  const ben8 = inH(8).filter(x => BEN_CORE.has(x.id))
  if (ben8.length >= 3) vp('ben-8-kill', 'bad', 'Three or more of Jupiter, Mercury, Venus, Moon in the 8th: severe defeat.', 'आठवें में गुरु/बुध/शुक्र/चंद्र में से तीन या अधिक: गंभीर हार।', 3, true)
  if (inH(5).some(isBen) && inH(9).some(isMal)) vp('flee', 'bad', 'Benefics in the 5th and malefics in the 9th: the querist flees to save life.', 'पाँचवें में शुभ, नवम में पाप: प्रश्नकर्ता प्राण बचाने भागे।', 2, true)
  if (mal1.length >= 3) vp('mal1-kill', 'bad', 'Three or more malefics in the Lagna: the opponent prevails harshly.', 'लग्न में तीन या अधिक पाप: प्रतिपक्षी कठोरता से प्रभावी।', 2, true)

  // ── 4. Roles ──
  const ro = group('roles', t('Plaintiff, defendant, attack or defence', 'वादी, प्रतिवादी, आक्रमण या रक्षा'))
  let role: DisputeReading['role'] = c.role ?? (mob === 'movable' ? 'plaintiff' : mob === 'fixed' ? 'defendant' : 'open')
  if (c.role) ro.push({ id: 'role-set', tone: 'neutral', text: L(`Role set as ${c.role === 'plaintiff' ? 'plaintiff (files the suit)' : 'defendant'}.`, `भूमिका ${c.role === 'plaintiff' ? 'वादी (मुकदमा दायर)' : 'प्रतिवादी'} निर्धारित।`) })
  else if (mob === 'movable') ro.push({ id: 'plaintiff-hint', tone: 'neutral', text: L('Movable Lagna: the querist is usually the plaintiff (files).', 'चर लग्न: प्रश्नकर्ता प्रायः वादी (दायर करने वाला)।') })
  else if (mob === 'fixed') ro.push({ id: 'defendant-hint', tone: 'neutral', text: L('Fixed Lagna: the querist is usually the defendant.', 'स्थिर लग्न: प्रश्नकर्ता प्रायः प्रतिवादी।') })
  if (mob === 'movable' && ben1.length) { ro.push({ id: 'march', tone: 'good', text: L('Movable Lagna with benefics: favourable for the side that initiates (plaintiff / attack).', 'चर लग्न शुभ सहित: आरंभ करने वाले पक्ष (वादी / आक्रमण) हेतु अनुकूल।') }); if (!c.role) role = 'plaintiff'; pro++ }
  if (mob === 'fixed' && mal1.length) { ro.push({ id: 'defend', tone: 'good', text: L('Fixed Lagna with a malefic: favourable for the defendant / defence.', 'स्थिर लग्न पाप सहित: प्रतिवादी / रक्षा हेतु अनुकूल।') }); if (!c.role) role = 'defendant'; pro++ }
  if (mal1.length && me && house(me) === 3 && su && house(su) === 4) { ro.push({ id: 'defend-lose', tone: 'bad', text: L('Malefic in Lagna, Mercury in the 3rd, Sun in the 4th: the defender is defeated.', 'लग्न में पाप, तीसरे बुध, चौथे सूर्य: रक्षक हारे।') }); con += 2 }
  if (su && mo) {
    const suSol = SOLAR.has(su.rashi), moSol = SOLAR.has(mo.rashi)
    if (suSol && moSol) ro.push({ id: 'both-solar', tone: 'mixed', text: L('Both luminaries in solar signs: favours the attacking side.', 'दोनों ज्योति सौर राशियों में: आक्रमण पक्ष अनुकूल।') })
    else if (!suSol && !moSol) ro.push({ id: 'both-lunar', tone: 'mixed', text: L('Both luminaries in lunar signs: favours the defending side.', 'दोनों ज्योति चंद्र राशियों में: रक्षा पक्ष अनुकूल।') })
    if (own(su) && own(mo)) ro.push({ id: 'own-lights', tone: 'mixed', text: L('Sun and Moon in own signs: neither side wants to fight.', 'सूर्य और चंद्र स्वराशि में: कोई पक्ष लड़ना नहीं चाहता।') })
    if (lordOf(su.rashi) === 'Mo' && lordOf(mo.rashi) === 'Su') {
      ro.push({ id: 'exchange-lights', tone: 'bad', text: L('Sun–Moon exchange: both sides are wounded; in a court case both lose — do not proceed.', 'सूर्य–चंद्र परिवर्तन: दोनों पक्ष घायल; मुकदमे में दोनों हारें — आगे न बढ़ें।') })
      con += 2; grave++
    }
  }
  if (rise === 'shirsho') ro.push({ id: 'shirsho', tone: 'good', text: L('Shirshodaya Lagna: favourable for the querist\'s wish.', 'शीर्षोदय लग्न: प्रश्नकर्ता की इच्छा अनुकूल।') })
  else if (rise === 'prishto') ro.push({ id: 'prishto', tone: 'mixed', text: L('Prishtodaya Lagna: the effort may not go smoothly.', 'पृष्ठोदय लग्न: प्रयास सहज नहीं।') })

  // ── 5. Fortress ──
  const fo = group('fortress', t('Fortress (holding the ground)', 'दुर्ग (स्थिति बचाए रखना)'))
  if (mal1.length) {
    const strongMal = mal1.some(x => strength(x) >= 0)
    fo.push({ id: mal1.some(x => x.id === 'Ma' || x.id === 'Ra') ? 'ma-ra' : 'mal-weak-ok', tone: 'good', text: L(
      mal1.some(x => x.id === 'Ma' || x.id === 'Ra')
        ? `Mars or Rahu in the Lagna: the defence holds firmly.`
        : strongMal ? `Strong malefic in the Lagna: great fighting ability; the ground holds.` : `Even a weak malefic in the Lagna: the fortress is not broken.`,
      mal1.some(x => x.id === 'Ma' || x.id === 'Ra')
        ? 'लग्न में मंगल या राहु: रक्षा दृढ़ रहती है।'
        : strongMal ? 'लग्न में बली पाप: महान युद्ध क्षमता; भूमि बनी रहती है।' : 'लग्न में निर्बल पाप भी: दुर्ग नहीं टूटे।',
    ) }); pro++
  }
  if (mal7.length) { fo.push({ id: 'mal7-break', tone: 'bad', text: L(`Malefics in the 7th (${list(mal7.map(x => x.id), lang)}): the defence is broken.`, `सातवें में पाप (${list(mal7.map(x => x.id), lang)}): दुर्ग टूटे।`) }); con += 2 }
  if (!mal1.length && !mal7.length && ll && [2, 12, 6, 8].includes(house(ll))) {
    fo.push({ id: 'll-hem', tone: 'good', text: L('No malefic in Lagna or 7th, Lagna lord in 2, 12, 6 or 8: the fortress cannot be broken.', 'लग्न या सातवें में पाप नहीं, लग्नेश 2, 12, 6 या 8 में: दुर्ग नहीं टूटे।') }); pro++
  }
  if (!fo.length) fo.push({ id: 'none', tone: 'neutral', text: L('No fortress combination.', 'दुर्ग संबंधी योग नहीं।') })

  // ── 6. Conflict ──
  const cf = group('conflict', t('Armed conflict and bloodshed', 'सशस्त्र संघर्ष और रक्तपात'))
  let conflict = false
  if (ll && ll.isRetro && KENDRA.some(h => inH(h).some(isMal))) { conflict = true; cf.push({ id: 'retro-ll', tone: 'mixed', text: L('Retrograde Lagna lord with malefics in kendras: armed conflict.', 'वक्री लग्नेश, केंद्रों में पाप: सशस्त्र संघर्ष।') }) }
  if (l6 && house(l6) === 7 && aspects(l6, asc)) { conflict = true; cf.push({ id: 'l6-7', tone: 'mixed', text: L(`6th lord ${N(l6.id, lang)} in the 7th aspecting the Lagna${isMal(l6) ? ' (malefic)' : ''}: armed conflict.`, `षष्ठेश ${N(l6.id, lang)} सातवें में लग्न पर दृष्टि${isMal(l6) ? ' (पाप)' : ''}: सशस्त्र संघर्ष।`) }) }
  if (KENDRA.every(h => inH(h).some(isMal))) { cf.push({ id: 'mal-kendras', tone: 'bad', text: L('Malefics in all kendras: many casualties.', 'सभी केंद्रों में पाप: अनेक हताहत।') }); grave++; con++ }
  if (l8 && ma && pac(l8, ma)) { cf.push({ id: 'l8-ma', tone: 'bad', text: L('8th lord with Mars: much bloodshed.', 'अष्टमेश मंगल सहित: अधिक रक्तपात।') }); grave++; conflict = true }
  if ((mal1.length && mal1.some(x => onSign(asc, x.id).some(isMal))) || papaKartari(asc)) {
    cf.push({ id: 'bloody', tone: 'bad', text: L('Lagna under heavy malefic pressure or hemmed by malefics: a bloody contest.', 'लग्न पर भारी पाप दबाव या पाप कर्तरी: रक्तरंजित संघर्ष।') }); grave++; conflict = true
  }
  if (!cf.length) cf.push({ id: 'none', tone: 'good', text: L('No armed-conflict combination.', 'सशस्त्र संघर्ष का योग नहीं।') })

  // ── 7. Treaty ──
  const tr = group('treaty', t('Treaty of peace', 'संधि'))
  let treaty = 0
  if ([11, 12, 1].some(h => BIPED(signH(h), 0) && inH(h).some(isBen))) { tr.push({ id: 'biped-ben', tone: 'good', text: L('Benefics in biped signs on 11, 12 or 1: treaty of peace.', '11, 12 या 1 पर द्विपद राशियों में शुभ: संधि।') }); treaty++ }
  if ([11, 12, 1].some(h => mobilityOf(signH(h)) === 'dual' && inH(h).some(isMal))) tr.push({ id: 'dual-mal', tone: 'bad', text: L('Dual sign on 11, 12 or 1 with a malefic: no treaty; the fight continues.', '11, 12 या 1 पर द्विस्वभाव पाप सहित: संधि नहीं; विवाद जारी।') })
  if ([4, 10].some(h => inH(h).filter(x => BEN_CORE.has(x.id)).length >= 3)) { tr.push({ id: '3ben-410', tone: 'good', text: L('Three or more of Jupiter, Venus, Mercury, Moon in the 4th or 10th: immediate treaty.', 'चौथे या दशम में गुरु/शुक्र/बुध/चंद्र में से तीन या अधिक: तत्काल संधि।') }); treaty += 2 }
  if (ll && l7) {
    const between = nine.filter(x => x.id !== ll.id && x.id !== l7.id && Math.min(Math.abs(x.degree - ll.degree), Math.abs(x.degree - l7.degree)) < Math.abs(ll.degree - l7.degree))
    const mid = between.sort((a, b) => Math.abs((a.degree - (ll.degree + l7.degree) / 2)) - Math.abs((b.degree - (ll.degree + l7.degree) / 2)))[0]
    if (mid) tr.push({ id: 'negotiator', tone: 'neutral', text: L(`Planet between Lagna lord and 7th lord (${N(mid.id, lang)}): may arrange the treaty.`, `लग्नेश और सप्तमेश के बीच ग्रह (${N(mid.id, lang)}): संधि करा सकता है।`) })
    const nakta = nine.find(x => {
      if (x.id === ll.id || x.id === l7.id) return false
      const a = tajikaLink(x, ll), b = tajikaLink(x, l7)
      return a.type === 'ithasala' && b.type === 'ithasala' && a.fast === x.id && b.fast === x.id
    })
    if (nakta) tr.push({ id: 'nakta', tone: 'mixed', text: L(`Nakta through ${N(nakta.id, lang)}: treaty through a third party.`, `${N(nakta.id, lang)} द्वारा नक्त: तीसरे पक्ष से संधि।`) })
  }
  if (!tr.length) tr.push({ id: 'none', tone: 'neutral', text: L('No treaty combination.', 'संधि का योग नहीं।') })

  // ── 8. Litigation / who wins ──
  const li = group('litigation', t('Who will win', 'कौन जीतेगा'))
  const lp = mk(li)
  li.push({ id: 'houses', tone: 'neutral', text: L('Lagna = querist, 4th = judgement, 7th = opponent, 10th = authority; 6th secret enemies, 7th open.', 'लग्न = प्रश्नकर्ता, चौथा = निर्णय, सातवाँ = प्रतिपक्षी, दशम = प्राधिकार; छठा गुप्त शत्रु, सातवाँ खुला।') })
  if (mal1.length && !mal7.length) lp('mal1-win', 'good', 'Malefic in the Lagna (not the 7th): the querist wins a debate or contest.', 'लग्न में पाप (सातवें नहीं): प्रश्नकर्ता वाद–विवाद या प्रतियोगिता जीते।', 2)
  if (mal7.length && !mal1.length) lp('mal7-win', 'bad', 'Malefic in the 7th (not the Lagna): the opponent wins.', 'सातवें में पाप (लग्न नहीं): प्रतिपक्षी जीते।', 2)
  if (mal1.length && mal7.length && ll && l7) {
    const s1 = Math.max(...mal1.map(strength)), s7 = Math.max(...mal7.map(strength))
    if (s1 > s7) lp('stronger-mal1', 'good', 'Malefics in both Lagna and 7th: the stronger malefic side (Lagna) wins.', 'लग्न और सातवें दोनों में पाप: बली पाप पक्ष (लग्न) जीते।', 2)
    else if (s7 > s1) lp('stronger-mal7', 'bad', 'Malefics in both: the stronger on the 7th wins for the opponent.', 'दोनों में पाप: सातवें पर बली प्रतिपक्षी हेतु जीते।', 2)
    else lp('equal-mal', 'mixed', 'Malefics in both, equal strength: keen contest or drawn match.', 'दोनों में पाप, समान बल: कड़ी टक्कर या अनिर्णित।')
  }
  if (ll && l7) {
    let sLL = strength(ll) + dignityBoost(ll), s7L = strength(l7) + dignityBoost(l7)
    if (ll.isRetro) sLL -= 2
    if (l7.isRetro) s7L -= 2
    if (su) {
      if (ith(ll, su)) { sLL += 2; lp('ll-sun', 'good', `Lagna lord in ithsala with the Sun: gains strength.`, 'लग्नेश का सूर्य से इत्थशाल: बल मिले।') }
      if (ith(l7, su)) { s7L += 2; lp('l7-sun', 'bad', `7th lord in ithsala with the Sun: the opponent gains strength.`, 'सप्तमेश का सूर्य से इत्थशाल: प्रतिपक्षी बल पाए।') }
    }
    const kendraLess = (a: GrahaData, b: GrahaData) => KENDRA.includes(house(a)) && KENDRA.includes(house(b)) && a.degree < b.degree
    if (kendraLess(ll, l7)) { sLL += 1; lp('ll-less-long', 'good', 'Lagna lord in a kendra with lesser longitude than the 7th lord: stronger.', 'लग्नेश केंद्र में सप्तमेश से कम अंश पर: बली।') }
    if (kendraLess(l7, ll)) { s7L += 1; lp('l7-less-long', 'bad', '7th lord in a kendra with lesser longitude: stronger for the opponent.', 'सप्तमेश केंद्र में कम अंश पर: प्रतिपक्षी हेतु बली।') }
    if (sLL > s7L + 1) lp('ll-stronger', 'good', `Lagna lord ${N(ll.id, lang)} stronger than 7th lord ${N(l7.id, lang)}: querist wins.`, `लग्नेश ${N(ll.id, lang)} सप्तमेश ${N(l7.id, lang)} से बली: प्रश्नकर्ता जीते।`, 2)
    else if (s7L > sLL + 1) lp('l7-stronger', 'bad', `7th lord stronger: opponent wins.`, 'सप्तमेश बली: प्रतिपक्षी जीते।', 2)
    else lp('equal-lords', 'mixed', 'Lagna lord and 7th lord equally strong: keen contest, compromise, or a drawn match.', 'लग्नेश और सप्तमेश समान बल: कड़ी टक्कर, समझौता, या अनिर्णित।')
    const lk = link(ll, l7)
    if (lk?.type === 'ithasala' && lk.aspect === 'hostile') lp('hostile-ith', 'mixed', 'Hostile ithsala between Lagna lord and 7th lord: intense violent fight or keen contest.', 'लग्नेश–सप्तमेश शत्रु इत्थशाल: तीव्र हिंसक लड़ाई या कड़ी टक्कर।')
  }

  // ── 9. Intention ──
  const inn = group('intention', t('Intention of the querist', 'प्रश्नकर्ता का आशय'))
  let intention: DisputeReading['intention'] = 'unclear'
  const maOnL = ma && (aspects(ma, asc) || house(ma) === 1)
  const saOnL = sa && (aspects(sa, asc) || house(sa) === 1)
  if (maOnL && saOnL) { intention = 'bad'; inn.push({ id: 'ma-sa', tone: 'bad', text: L('Mars and Saturn aspect or occupy the Lagna: bad intentions; possible involvement in unjust action.', 'मंगल और शनि लग्न पर दृष्टि या स्थिति: बुरा आशय; अन्याय में संलिप्तता संभव।') }); con++ }
  else if (onSign(asc).some(isBen) && !maOnL) { intention = 'good'; inn.push({ id: 'ben-lagna', tone: 'good', text: L('Benefic influence on the Lagna: good intentions, innocence.', 'लग्न पर शुभ प्रभाव: अच्छा आशय, निर्दोषता।') }); pro++ }
  else inn.push({ id: 'none', tone: 'neutral', text: L('No clear intention pointer.', 'स्पष्ट आशय संकेत नहीं।') })

  // ── 10. Hearing ──
  const he = group('hearing', t('Next hearing', 'अगली सुनवाई'))
  let hearing: DisputeReading['hearing'] = 'mixed'
  const moMob = mo ? mobilityOf(mo.rashi) : null
  if (mob === 'movable' && (moMob === 'movable' || !mo)) { hearing = 'continues'; he.push({ id: 'mov', tone: 'mixed', text: L('Lagna and Moon movable: the case continues; another date.', 'लग्न और चंद्र चर: मामला जारी; नई तारीख।') }) }
  else if (mob === 'fixed') { hearing = 'concludes'; he.push({ id: 'fixed', tone: 'good', text: L('Fixed Lagna: the case moves toward a conclusion.', 'स्थिर लग्न: मामला निष्कर्ष की ओर।') }) }
  else if (mob === 'dual') { hearing = 'mixed'; he.push({ id: 'dual', tone: 'mixed', text: L('Dual Lagna: another date after some progress.', 'द्विस्वभाव लग्न: कुछ प्रगति के बाद नई तारीख।') }) }
  if (inH(10).some(isMal)) { he.push({ id: 'mal-10', tone: 'mixed', text: L('Malefic in the 10th: nothing conclusive on the next date; may go on appeal.', 'दशम में पाप: अगली तारीख पर कुछ निर्णायक नहीं; अपील संभव।') }); if (hearing === 'concludes') hearing = 'mixed' }
  if (inH(10).some(isBen)) he.push({ id: 'ben-10', tone: 'good', text: L('Benefic in the 10th: the hearing is decisive.', 'दशम में शुभ: सुनवाई निर्णायक।') })

  // ── 11. Compromise ──
  const cm = group('compromise', t('Compromise', 'समझौता'))
  let compYes = 0, compNo = 0
  if (ll && l7 && mo && ith(ll, l7) && (ith(mo, ll) || ith(mo, l7) || pac(mo, ll) || pac(mo, l7))) {
    cm.push({ id: 'kamboola', tone: 'good', text: L('Lagna lord and 7th lord in ithsala with the Moon (kamboola): compromise.', 'लग्नेश–सप्तमेश इत्थशाल चंद्र सहित (कम्बूल): समझौता।') }); compYes += 2
  }
  if (ll && house(ll) === 5 && KENDRA.some(h => inH(h).some(isBen))) { cm.push({ id: 'll-5-ben', tone: 'good', text: L('Lagna lord in the 5th with benefics in kendras: compromise.', 'लग्नेश पाँचवें में, केंद्रों में शुभ: समझौता।') }); compYes++ }
  if (l6 && l7) {
    const rel = naturalRelationship(l6.id, l7.id)
    if (rel === 'friend') { cm.push({ id: 'friends', tone: 'good', text: L('6th and 7th lords are natural friends: compromise.', 'षष्ठेश और सप्तमेश प्राकृतिक मित्र: समझौता।') }); compYes++ }
    else if (rel === 'enemy') { cm.push({ id: 'enemies', tone: 'bad', text: L('6th and 7th lords are natural enemies: no compromise; dispute continues.', 'षष्ठेश और सप्तमेश प्राकृतिक शत्रु: समझौता नहीं; विवाद जारी।') }); compNo++ }
  }
  if (me || gl(2)) {
    const speech = [me, gl(2)].filter((x): x is GrahaData => !!x)
    const tied = speech.some(s => (ll && related(s, ll)) || (l7 && related(s, l7)) || (l6 && related(s, l6)) || inH(6).some(x => related(s, x)))
    if (tied) { cm.push({ id: 'speech', tone: 'good', text: L('Mercury or the 2nd lord tied to Lagna/7th/6th: compromise through negotiation.', 'बुध या द्वितीयेश लग्न/सप्तम/षष्ठ से जुड़े: बातचीत से समझौता।') }); compYes++ }
  }
  if (ll && l7 && KENDRA.includes(house(ll)) && KENDRA.includes(house(l7)) && HUMAN(ll.rashi, ll.degree) && HUMAN(l7.rashi, l7.degree)) {
    cm.push({ id: 'human-kendra', tone: 'good', text: L('Lagna lord and 7th lord in kendras in human signs: compromise.', 'लग्नेश और सप्तमेश केंद्रों में नर राशियों में: समझौता।') }); compYes++
  }
  const compromise: DisputeReading['compromise'] = compYes > compNo + 1 ? 'likely' : compNo > compYes ? 'unlikely' : 'open'
  if (!cm.filter(i => i.id !== 'none').length) cm.push({ id: 'none', tone: 'neutral', text: L('No clear compromise yoga.', 'स्पष्ट समझौता योग नहीं।') })

  // ── 12. Prolonged ──
  const pr = group('prolonged', t('Prolonged dispute', 'दीर्घ विवाद'))
  if (ll && mo && ish(ll, mo)) pr.push({ id: 'ish-ll-mo', tone: 'bad', text: L('Ishrafa of Lagna lord and Moon: no early settlement.', 'लग्नेश–चंद्र ईशराफ: शीघ्र निपटारा नहीं।') })
  if (mal1.length && mal7.length) pr.push({ id: 'mal-both', tone: 'mixed', text: L('Malefics in both Lagna and 7th: the dispute drags; the stronger side wins later.', 'लग्न और सातवें दोनों में पाप: विवाद खिंचता है; बाद में बली पक्ष जीते।') })
  if (inH(10).some(isMal)) pr.push({ id: 'mal10-appeal', tone: 'mixed', text: L('Malefic in the 10th: inconclusive hearing or appeal to a higher court.', 'दशम में पाप: अनिर्णायक सुनवाई या उच्च न्यायालय में अपील।') })
  if (l6 && l7 && house(l6) === 6 && house(l7) === 6) pr.push({ id: 'l67-6', tone: 'bad', text: L('6th and 7th lords together in the 6th: the dispute continues.', 'षष्ठेश और सप्तमेश छठे में साथ: विवाद जारी।') })
  if (!pr.length) pr.push({ id: 'none', tone: 'good', text: L('No prolonged-dispute combination.', 'दीर्घ विवाद का योग नहीं।') })

  // ── 13. Lawyer ──
  const lw = group('lawyer', t('Lawyer', 'वकील'))
  if (me) {
    const fromL = house(me), from7 = houseFrom(signH(7), me.rashi)
    const qOk = !([6, 8, 12].includes(fromL)) && strength(me) >= 0
    const oOk = !([6, 8, 12].includes(from7)) && strength(me) >= 0
    lw.push({ id: 'me-q', tone: qOk ? 'good' : 'mixed', text: L(`Mercury (lawyer) from the Lagna in the ${fromL}th${qOk ? ': favours the querist\'s counsel' : ': strained for the querist\'s counsel'}.`, `लग्न से बुध (वकील) ${fromL}वें में${qOk ? ': प्रश्नकर्ता के वकील अनुकूल' : ': प्रश्नकर्ता के वकील हेतु तनावपूर्ण'}।`) })
    lw.push({ id: 'me-o', tone: oOk ? 'mixed' : 'good', text: L(`Mercury from the 7th in the ${from7}th${oOk ? ': opponent\'s counsel also strong' : ': opponent\'s counsel weaker'}.`, `सातवें से बुध ${from7}वें में${oOk ? ': प्रतिपक्षी का वकील भी बली' : ': प्रतिपक्षी का वकील निर्बल'}।`) })
  }
  if (l6) lw.push({ id: 'prosecutor', tone: 'neutral', text: L(`6th lord ${N(l6.id, lang)} (9th from the 10th): public prosecutor / court officer.`, `षष्ठेश ${N(l6.id, lang)} (दशम से नवम): सरकारी वकील / न्यायालय अधिकारी।`) })
  if (!lw.length) lw.push({ id: 'none', tone: 'neutral', text: L('Mercury not available for the lawyer reading.', 'वकील पाठ हेतु बुध उपलब्ध नहीं।') })

  // ── 14. Judgement ──
  const juG = group('judgement', t('Judgement', 'निर्णय'))
  let judgement: DisputeReading['judgement'] = 'open'
  if (l10 && (aspects(l10, ll?.rashi ?? asc) || (ll && pac(l10, ll)))) juG.push({ id: 'l10-ll', tone: 'mixed', text: L('10th lord aspects or joins the Lagna lord: that side\'s claim is not fully justified.', 'दशमेश लग्नेश पर दृष्टि या युति: उस पक्ष का दावा पूर्णतः न्यायसंगत नहीं।') })
  if (l10 && l7 && (aspects(l10, l7.rashi) || pac(l10, l7))) juG.push({ id: 'l10-l7', tone: 'mixed', text: L('10th lord on the 7th lord: the opponent\'s claim is doubtful.', 'दशमेश सप्तमेश पर: प्रतिपक्षी का दावा संदिग्ध।') })
  if (ma && house(ma) === 10) { judgement = 'fair'; juG.push({ id: 'ma-10', tone: 'good', text: L('Mars in the 10th: fair judgement as per law.', 'दशम में मंगल: विधि के अनुसार निष्पक्ष निर्णय।') }) }
  if (inH(10).some(x => (x.id === 'Ju' || x.id === 'Ve') && isBen(x))) { judgement = judgement === 'open' ? 'fair' : judgement; juG.push({ id: 'ju-ve-10', tone: 'good', text: L('Jupiter or Venus in the 10th: fair judgement.', 'दशम में गुरु या शुक्र: निष्पक्ष निर्णय।') }) }
  if (me && house(me) === 10) { judgement = 'mixed'; juG.push({ id: 'me-10', tone: 'mixed', text: L('Mercury in the 10th: judgement may blend fair and unfair.', 'दशम में बुध: निर्णय निष्पक्ष और अनुचित का मिश्रण हो सकता है।') }) }
  if (su && house(su) === 10) { judgement = 'severe'; juG.push({ id: 'su-10', tone: 'bad', text: L('Sun in the 10th: severe, punitive judgement.', 'दशम में सूर्य: कठोर, दंडात्मक निर्णय।') }); grave++ }
  if (mo && house(mo) === 10) {
    juG.push({ id: isBen(mo) ? 'mo-ben-10' : 'mo-mal-10', tone: isBen(mo) ? 'good' : 'bad', text: L(
      isBen(mo) ? 'Benefic Moon in the 10th: favours the querist.' : 'Malefic Moon in the 10th: favours the opponent.',
      isBen(mo) ? 'दशम में शुभ चंद्र: प्रश्नकर्ता अनुकूल।' : 'दशम में पाप चंद्र: प्रतिपक्षी अनुकूल।',
    ) })
    if (isBen(mo)) pro++; else con++
  }
  if (sa && KENDRA.includes(house(sa)) && ma && aspects(ma, sa.rashi)) {
    judgement = 'unfair'
    juG.push({ id: 'sa-ma', tone: 'bad', text: L('Saturn in a kendra aspected by Mars: judgement not fair or not as per law.', 'केंद्र में शनि मंगल दृष्ट: निर्णय निष्पक्ष या विधिसंगत नहीं।') })
    if (house(sa) === 10 || house(ma) === 10) juG.push({ id: 'appeal', tone: 'mixed', text: L('With Mars or Saturn in the 10th: the case moves to a higher court.', 'दशम में मंगल या शनि सहित: मामला उच्च न्यायालय जाए।') })
  }
  if (l4) juG.push({ id: 'l4', tone: 'neutral', text: L(`4th lord ${N(l4.id, lang)} in the ${house(l4)}th: final judgement from the 4th.`, `चतुर्थेश ${N(l4.id, lang)} ${house(l4)}वें में: अंतिम निर्णय चौथे से।`) })
  if (!juG.filter(i => i.id !== 'l4' && i.id !== 'none').length) juG.push({ id: 'none', tone: 'neutral', text: L('No marked judgement combination.', 'विशेष निर्णय योग नहीं।') })

  // ── 15. Competition note ──
  const co = group('competition', t('Elections, matches, competitions', 'चुनाव, मैच, प्रतियोगिताएँ'))
  co.push({ id: 'note', tone: 'neutral', text: L(
    'For a match or election: Lagna is the side the querist backs (or the home side); the 7th is the other. The same win/loss rules apply. Cast for nomination, oath, toss or kick-off when there is no personal query.',
    'मैच या चुनाव हेतु: लग्न वह पक्ष जिसे प्रश्नकर्ता चाहे (या घरेलू पक्ष); सातवाँ दूसरा। वही जीत/हार नियम लागू। व्यक्तिगत प्रश्न न हो तो नामांकन, शपथ, टॉस या आरंभ क्षण पर कुंडली बनाएँ।',
  ) })
  if (treaty) co.push({ id: 'peace-note', tone: 'good', text: L('Treaty yogas present: a draw, settlement or coalition is possible.', 'संधि योग उपस्थित: अनिर्णित, समझौता या गठबंधन संभव।') })

  const winnerVerdict: DisputeReading['winner']['verdict'] =
    pro >= con + 2 ? 'querist' : con >= pro + 2 ? 'opponent' : (pro > 0 || con > 0) && Math.abs(pro - con) <= 1 ? 'drawn' : 'unclear'

  return {
    groups,
    winner: { verdict: winnerVerdict, for: pro, against: con },
    arrival, compromise, hearing, intention, role, judgement, conflict, grave,
  }
}

// ── Reference ─────────────────────────────────────────────────

export interface DisputeSection { id: string; title: string; rows?: Array<{ term: string; text: string }>; points?: string[] }
interface RawSection { id: string; title: T; rows?: Array<{ term: T; text: T }>; points?: T[] }

const SECTIONS: RawSection[] = [
  {
    id: 'scope', title: t('Using a dispute prashna', 'विवाद प्रश्न का प्रयोग'),
    points: [
      t('Lagna is the querist, 7th the opponent, 4th the judgement, 10th the authority. The 6th is secret enmity; the 7th is open.', 'लग्न प्रश्नकर्ता, सातवाँ प्रतिपक्षी, चौथा निर्णय, दशम प्राधिकार। छठा गुप्त शत्रुता; सातवाँ खुली।'),
      t('War rules apply liberally to court cases, elections, debates and games. Speak of punishment only as counsel.', 'युद्ध नियम मुकदमे, चुनाव, वाद–विवाद और खेलों पर उदारता से लागू। दंड की बात केवल परामर्श के रूप में करें।'),
      t('Lagna = querist whether plaintiff or defendant; movable often files, fixed often defends.', 'लग्न = प्रश्नकर्ता, वादी हो या प्रतिवादी; चर प्रायः दायर करे, स्थिर प्रायः बचाव।'),
    ],
  },
  {
    id: 'stance', title: t('Stance and who wins', 'स्थिति और विजय'),
    points: [
      t('Malefic in Lagna + benefic in 7th favours the querist; reverse favours the opponent. Three benefics in Lagna: splendid win; three malefics: crushing loss.', 'लग्न में पाप + सातवें में शुभ प्रश्नकर्ता अनुकूल; उल्टा प्रतिपक्षी। लग्न में तीन शुभ: शानदार जीत; तीन पाप: करारी हार।'),
      t('Stronger of Lagna lord and 7th lord wins; retrograde is weaker; ithsala with the Sun strengthens; in kendras the one with lesser longitude is stronger.', 'लग्नेश और सप्तमेश में बली जीते; वक्री निर्बल; सूर्य से इत्थशाल बल दे; केंद्रों में कम अंश वाला बली।'),
      t('Equal strength or hostile ithsala: keen contest, draw or compromise.', 'समान बल या शत्रु इत्थशाल: कड़ी टक्कर, अनिर्णित या समझौता।'),
    ],
  },
  {
    id: 'court', title: t('Hearing, compromise, judgement', 'सुनवाई, समझौता, निर्णय'),
    points: [
      t('Movable Lagna/Moon: another date; fixed: conclusion; dual: progress then a new date. Malefic in 10th: inconclusive or appeal; benefic: decisive.', 'चर लग्न/चंद्र: नई तारीख; स्थिर: निष्कर्ष; द्विस्वभाव: प्रगति फिर नई तारीख। दशम में पाप: अनिर्णायक या अपील; शुभ: निर्णायक।'),
      t('Compromise: LL–7L ithsala with Moon; LL in 5th with kendra benefics; friendly 6th/7th lords; Mercury/2nd lord tied in; human signs in kendras.', 'समझौता: लग्नेश–सप्तमेश इत्थशाल चंद्र सहित; पाँचवें में लग्नेश केंद्र शुभ सहित; मित्र षष्ठ/सप्तमेश; बुध/द्वितीयेश जुड़े; केंद्रों में नर राशि।'),
      t('Judgement: Mars/Jupiter/Venus in 10th fair; Mercury mixed; Sun severe; Saturn in kendra under Mars unfair. 4th is the final verdict.', 'निर्णय: दशम में मंगल/गुरु/शुक्र निष्पक्ष; बुध मिश्रित; सूर्य कठोर; केंद्र में शनि मंगल दृष्ट अनुचित। चौथा अंतिम फैसला।'),
    ],
  },
  {
    id: 'war', title: t('Arrival, fortress, treaty', 'आगमन, दुर्ग, संधि'),
    points: [
      t('Arrival and non-arrival follow Lagna/Moon mobility, LL–9th link, and planets in Lagna or 4th. Timing: Lagna→Moon count in days/weeks/months by Lagna type.', 'आगमन और अनागमन लग्न/चंद्र गति, लग्नेश–नवम संबंध, और लग्न या चौथे के ग्रहों से। समय: लग्न→चंद्र गणना दिन/सप्ताह/मास में लग्न प्रकार से।'),
      t('Malefic in Lagna holds the fortress (Mars/Rahu especially); malefic in 7th breaks it.', 'लग्न में पाप दुर्ग बचाए (विशेषकर मंगल/राहु); सातवें में पाप तोड़े।'),
      t('Treaty: benefics in biped 11/12/1; three benefics in 4 or 10; negotiator between LL and 7L or by nakta.', 'संधि: द्विपद 11/12/1 में शुभ; चौथे या दशम में तीन शुभ; लग्नेश–सप्तमेश के बीच मध्यस्थ या नक्त से।'),
    ],
  },
]

export function disputeSections(lang: EngineLang = 'en'): DisputeSection[] {
  return SECTIONS.map(s => ({
    id: s.id,
    title: P(s.title, lang),
    ...(s.rows ? { rows: s.rows.map(r => ({ term: P(r.term, lang), text: P(r.text, lang) })) } : {}),
    ...(s.points ? { points: s.points.map(p => P(p, lang)) } : {}),
  }))
}
