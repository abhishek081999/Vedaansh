// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/reading.ts
//  Applies chapter 3 of "Bharatiya Jyotish" to a birth chart:
//  each planet by sign, house, dignity, the book's six strengths
//  and its full aspects; each house by its lord, occupants and
//  aspects; conjunctions; chart-wide counts; and the lagna's body.
//  Houses are whole signs counted from the lagna, as in the book.
//  Pure: no DB, no React.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, Rashi } from '@/types/astrology'
import { fill, type EngineLang } from '../lang'
import {
  BJ_GRAHAS,
  BJ_SEVEN,
  BOOK_SOURCE,
  SIGN_LORD,
  bi,
  grahaName,
  houseLabel,
  isBjGraha,
  joinList,
  ordinal,
  pick,
  signName,
  yutiKey,
  type Bi,
  type BjGraha,
} from './common'
import {
  ASPECT_RULE,
  CABINET,
  DEBIL_SIGN,
  DIGNITY_RULE,
  DIG_BALA_HOUSE,
  EXALT_SIGN,
  EXALT_DEGREE,
  EXALT_UPTO,
  FULL_ASPECTS,
  KARMA_DOCTRINE,
  MT,
  NAISARGIKA_ORDER,
  NATURAL_ENEMIES,
  NATURAL_FRIENDS,
  OWN,
  PARTIAL_ASPECTS,
  PLANET_BODY,
  PLANET_COMPARISONS,
  PLANET_PROFILE,
  SIGN_BODY,
  SIX_STRENGTHS,
} from './planets'
import { HOUSES, HOUSE_GROUPS, HOUSE_STEPS, MALEFIC_DEGREE, RULE, type HouseGroup } from './houses'
import { SIGN_RESULT } from './signResults'
import { HOUSE_RESULT, HOUSE_SIGN_OVERRIDE } from './houseResults'
import { ASPECT_RESULT } from './aspectResults'
import { DIGNITY_LABEL, DIGNITY_RESULT, FRIEND_COUNT, OWN_COUNT, THREE_WEAK, type BjDignity } from './dignityResults'
import { MARS_MERCURY_RULE, MISSING_YUTI, YUTI } from './yuti'

// ── Input ────────────────────────────────────────────────────

export interface BjGrahaPos {
  id: BjGraha
  rashi: Rashi
  /** Degree within the sign, 0–30. */
  degree: number
  lonSidereal: number
  isRetro: boolean
  isCombust: boolean
}

export interface BjChart {
  ascRashi: Rashi
  grahas: BjGrahaPos[]
  isDay: boolean
  /** Navamsha and drekkana signs, for the own-navamsha / own-drekkana part of sthana bala. */
  d9?: Partial<Record<BjGraha, Rashi>>
  d3?: Partial<Record<BjGraha, Rashi>>
}

export function bjChartFromOutput(chart: ChartOutput): BjChart {
  const grahas: BjGrahaPos[] = chart.grahas
    .filter((g) => isBjGraha(g.id))
    .map((g) => ({
      id: g.id as BjGraha,
      rashi: g.rashi,
      degree: g.degree,
      lonSidereal: g.lonSidereal,
      isRetro: g.isRetro,
      isCombust: g.isCombust,
    }))
  const varga = (key: string): Partial<Record<BjGraha, Rashi>> | undefined => {
    const rows = chart.vargas?.[key]
    if (!rows?.length) return undefined
    const out: Partial<Record<BjGraha, Rashi>> = {}
    for (const r of rows) if (isBjGraha(r.id)) out[r.id] = r.rashi
    return out
  }
  const sun = grahas.find((g) => g.id === 'Su')
  const flagged = chart.shadbala?.planets?.Su?.details?.kala?.isDayBirth
  // Sun above the horizon: in the half of the zodiac behind the ascendant.
  const aboveHorizon = sun ? ((sun.lonSidereal - chart.lagnas.ascDegree + 360) % 360) >= 180 : true
  return {
    ascRashi: chart.lagnas.ascRashi,
    grahas,
    isDay: typeof flagged === 'boolean' ? flagged : aboveHorizon,
    d9: varga('D9'),
    d3: varga('D3'),
  }
}

// ── Output (same shape as an Interpretation hub item) ────────

export type BjTone = 'supportive' | 'caution' | 'mixed' | 'neutral'

export interface BjPoint {
  label?: string
  text: string
  source?: string
}

export interface BjItem {
  id: string
  title: string
  subtitle?: string
  tone: BjTone
  summary: string
  points: BjPoint[]
  tags?: string[]
}

export interface BjReading {
  intro: string
  items: BjItem[]
}

// ── Book rules as functions ──────────────────────────────────

/** Dignity by the book's own spans (Moon exalted only to 3° Taurus, Mercury to 15° Virgo, and so on). */
export function bjDignity(id: BjGraha, rashi: Rashi, degree: number): BjDignity {
  if (EXALT_SIGN[id] === rashi) {
    const upto = EXALT_UPTO[id]
    if (upto === undefined || degree < upto) return 'exalted'
  }
  if (DEBIL_SIGN[id] === rashi) return 'debilitated'
  const mt = MT[id]
  if (mt && mt.sign === rashi && degree >= mt.from && degree < mt.to) return 'moolatrikona'
  if (OWN[id].includes(rashi)) return 'own'
  const lord = SIGN_LORD[rashi]
  if (lord === id) return 'own'
  if (NATURAL_FRIENDS[id].includes(lord)) return 'friend'
  if (NATURAL_ENEMIES[id].includes(lord)) return 'enemy'
  return 'neutral'
}

/** Tithi 1–30 from the Sun–Moon distance (1–15 Shukla, 16–30 Krishna). */
export function bjTithi(c: BjChart): number | null {
  const su = c.grahas.find((g) => g.id === 'Su')
  const mo = c.grahas.find((g) => g.id === 'Mo')
  if (!su || !mo) return null
  const elong = (((mo.lonSidereal - su.lonSidereal) % 360) + 360) % 360
  return Math.min(30, Math.floor(elong / 12) + 1)
}

/** Shukla 10 to Krishna 5: full of light, benefic and strong. */
export const isBrightMoon = (tithi: number | null): boolean => tithi !== null && tithi >= 10 && tithi <= 20

const ALWAYS_MALEFIC: BjGraha[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']
const DUSTHANA = [6, 8, 12]

interface Ctx {
  c: BjChart
  lang: EngineLang
  pos: Map<BjGraha, BjGrahaPos>
  house: Map<BjGraha, number>
  occupants: Map<number, BjGraha[]>
  dignity: Map<BjGraha, BjDignity>
  benefic: Set<BjGraha>
  tithi: number | null
  bright: boolean
}

function buildCtx(c: BjChart, lang: EngineLang): Ctx {
  const pos = new Map<BjGraha, BjGrahaPos>()
  const house = new Map<BjGraha, number>()
  const occupants = new Map<number, BjGraha[]>()
  const dignity = new Map<BjGraha, BjDignity>()
  for (let h = 1; h <= 12; h++) occupants.set(h, [])
  for (const g of c.grahas) {
    pos.set(g.id, g)
    const h = ((g.rashi - c.ascRashi + 12) % 12) + 1
    house.set(g.id, h)
    occupants.get(h)!.push(g.id)
    dignity.set(g.id, bjDignity(g.id, g.rashi, g.degree))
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
  return { c, lang, pos, house, occupants, dignity, benefic, tithi, bright }
}

const signOfHouse = (c: BjChart, h: number): Rashi => ((((c.ascRashi + h - 2) % 12) + 12) % 12 + 1) as Rashi
const target = (from: number, n: number): number => ((from - 1 + n - 1) % 12) + 1

/** Planets that fully aspect house `h`. */
function aspectorsOf(x: Ctx, h: number): BjGraha[] {
  const out: BjGraha[] = []
  for (const [id, from] of x.house) if (FULL_ASPECTS[id].some((n) => target(from, n) === h)) out.push(id)
  return out
}

const toneOf = (score: number, hits: number): BjTone =>
  hits === 0 ? 'neutral' : score >= 2 ? 'supportive' : score <= -2 ? 'caution' : 'mixed'

// ── Labels ───────────────────────────────────────────────────

const LBL = {
  sign: bi('In the sign', 'राशि में'),
  house: bi('In the house', 'भाव में'),
  dignity: bi('Dignity', 'स्थिति'),
  nature: bi('Nature', 'स्वरूप'),
  karaka: bi('Karaka', 'कारकत्व'),
  judged: bi('Judged from it', 'विचारणीय'),
  strength: bi('Strength', 'बल'),
  rule: bi('Rule', 'नियम'),
  degree: bi('Benefic or malefic', 'शुभ या पाप'),
  aspect: bi('Full aspect', 'पूर्ण दृष्टि'),
  partial: bi('Partial aspects', 'आंशिक दृष्टि'),
  names: bi('Names', 'नाम'),
  matters: bi('Matters', 'विचारणीय बातें'),
  lord: bi('Lord', 'भावेश'),
  group: bi('Group', 'वर्ग'),
  yuti: bi('Conjunction', 'युति'),
  count: bi('Count', 'गणना'),
  body: bi('Body', 'शरीर'),
  method: bi('Method', 'विधि'),
  karma: bi('Karma', 'कर्म'),
  note: bi('Note', 'टिप्पणी'),
}

const T = {
  benefic: bi('benefic', 'शुभ'),
  malefic: bi('malefic', 'पाप'),
  brightMoon: bi('bright Moon (Shukla 10 to Krishna 5): benefic and strong', 'पूर्ण ज्योति चंद्र (शुक्ल दशमी से कृष्ण पंचमी): शुभ और बली'),
  waningMoon: bi('waning Moon (Krishna 6 to Shukla 9): treated as malefic', 'क्षीण चंद्र (कृष्ण षष्ठी से शुक्ल नवमी): पाप ग्रह'),
  mercuryGood: bi('Mercury is benefic here: it is not joined by more malefics than benefics', 'बुध यहाँ शुभ है: उसके साथ शुभ ग्रहों से अधिक पाप ग्रह नहीं'),
  mercuryBad: bi('Mercury is malefic here: it sits with malefics ({who})', 'बुध यहाँ अशुभ है: पाप ग्रहों ({who}) के साथ'),
  title: bi('{planet} in {sign} · {house}', '{planet} — {sign} राशि, {house}'),
  noSign: bi('The book gives no result for {planet} in {sign}.', 'पुस्तक में {sign} राशि के {planet} का फल नहीं दिया गया।'),
  dignityLine: bi('{planet} is {dignity}: {text}', '{planet} {dignity} है: {text}'),
  deepExalt: bi('It is within 1° of its deep exaltation ({deg}°).', 'यह अपने परमोच्च ({deg} अंश) से 1 अंश के भीतर है।'),
  cabinet: bi('In the cabinet of planets: {role}.', 'ग्रहों के मंत्रिमंडल में: {role}।'),
  // strengths
  sthanaDignity: bi('Sthana bala: {dignity}.', 'स्थानबल: {dignity}।'),
  sthanaD9: bi('Sthana bala: in its own navamsha ({sign}).', 'स्थानबल: स्वनवांश ({sign}) में।'),
  sthanaD3: bi('Sthana bala: in its own drekkana ({sign}).', 'स्थानबल: स्वद्रेष्काण ({sign}) में।'),
  sthanaParity: bi('Sthana bala: in an {parity} sign, where the book makes it strong.', 'स्थानबल: {parity} राशि में, जहाँ पुस्तक इसे बली मानती है।'),
  odd: bi('odd', 'विषम'),
  even: bi('even', 'सम'),
  dig: bi('Dig bala: in the {house}, its direction of strength.', 'दिग्बल: {house} में, अपनी बली दिशा में।'),
  kalaDay: bi('Kala bala: a day birth strengthens the Sun, Mercury and Venus.', 'कालबल: दिन के जन्म में सूर्य, बुध और शुक्र कालबली।'),
  kalaNight: bi('Kala bala: a night birth strengthens the Moon, Saturn and Mars.', 'कालबल: रात के जन्म में चंद्र, शनि और मंगल कालबली।'),
  kalaMercury: bi('Kala bala: by another view Mercury is always strong in time.', 'कालबल: मतांतर से बुध सर्वदा कालबली।'),
  cheshtaSign: bi('Cheshta bala: in a sign from Capricorn to Gemini.', 'चेष्टाबल: मकर से मिथुन के बीच की राशि में।'),
  cheshtaMoon: bi('Cheshta bala: it is with the Moon.', 'चेष्टाबल: चंद्रमा के साथ है।'),
  cheshtaRetro: bi('Cheshta bala: Saturn is retrograde.', 'चेष्टाबल: शनि वक्री है।'),
  drig: bi('Drig bala: aspected by benefics ({who}).', 'दृग्बल: शुभ ग्रहों ({who}) से दृष्ट।'),
  naisargika: bi('Naisargika bala: {rank} of seven in natural strength (Saturn weakest, Sun strongest).', 'नैसर्गिकबल: स्वाभाविक बल में सात में {rank} (शनि सबसे निर्बल, सूर्य सबसे बली)।'),
  noStrength: bi('None of the book\'s simple tests for sthana, dig, kala, cheshta or drig bala apply.', 'स्थान, दिक्, काल, चेष्टा या दृग्बल की पुस्तक की सरल कसौटियों में से कोई लागू नहीं।'),
  // placement
  strongHouse: bi('The book calls {planet} strong in the {house}.', 'पुस्तक के अनुसार {planet} {house} में बली है।'),
  fruitless: bi('The book calls {planet} fruitless in the {house}.', 'पुस्तक के अनुसार {planet} {house} में निष्फल है।'),
  harmful7: bi('Venus is harmful in the 7th house.', 'शुक्र सातवें भाव में अनिष्टकर है।'),
  moon4Weak: bi('Only a strong Moon gives its full result in the 4th; this Moon is waning.', 'चतुर्थ में बली चंद्रमा ही पूर्ण फल देता है; यह चंद्रमा क्षीण है।'),
  beneficKendra: bi('A benefic in the {house}: benefics are good in the 1st, 4th, 5th, 7th, 9th and 10th.', '{house} में शुभ ग्रह: 1, 4, 5, 7, 9, 10 भावों में शुभ ग्रह शुभ होते हैं।'),
  maleficUpachaya: bi('A malefic in the {house}: malefics are good in the 3rd, 6th and 11th.', '{house} में पाप ग्रह: 3, 6, 11 भावों में पाप ग्रह शुभ होते हैं।'),
  nodeSpoils: bi('{planet} spoils the {house}, the house it occupies.', '{planet} जिस {house} में है उसे बिगाड़ता है।'),
  rahuObstructs: bi('Rahu obstructs the progress of the house it occupies.', 'राहु जिस भाव में रहता है उसकी उन्नति रोकता है।'),
  // malefic degree
  especiallyMalefic: bi('A malefic in a malefic planet\'s sign: especially malefic here.', 'पाप ग्रह पाप ग्रह की राशि में: यहाँ विशेष पापी।'),
  slightlyMalefic: bi('A malefic in a benefic or friendly sign, or exalted: only slightly malefic here.', 'पाप ग्रह शुभ या मित्र राशि में अथवा उच्च: यहाँ अल्प पापी।'),
  moreBenefic: bi('A benefic in a benefic planet\'s sign: more benefic here.', 'शुभ ग्रह शुभ ग्रह की राशि में: यहाँ अधिक शुभ।'),
  lessBenefic: bi('A benefic in a malefic planet\'s sign: less benefic here.', 'शुभ ग्रह पाप ग्रह की राशि में: यहाँ अल्प शुभ।'),
  // aspects
  aspectLine: bi('On the {house} ({sign}): {text}', '{house} ({sign}) पर: {text}'),
  partialLine: bi('{share} aspect on the {houses}.', '{houses} पर {share} दृष्टि।'),
  nodeAspect: bi('The book does not say which houses Rahu and Ketu fully aspect; the 7th is used. Ketu\'s aspect gives the same results as Rahu\'s.', 'पुस्तक राहु-केतु की पूर्ण दृष्टि के भाव नहीं बताती; यहाँ सप्तम ली गई है। केतु की दृष्टि का फल राहु के समान है।'),
  quarter: bi('Quarter', 'एक चरण'),
  half: bi('Half', 'दो चरण'),
  threeQuarter: bi('Three-quarter', 'तीन चरण'),
  // houses
  houseTitle: bi('{house} · {sign}', '{house} · {sign}'),
  lordAt: bi('Lord {lord} sits in the {house} ({sign}), {dignity}.', 'भावेश {lord} {house} ({sign}) में, {dignity}।'),
  karakaIs: bi('Karaka: {who}.', 'कारक: {who}।'),
  noKaraka: bi('The book names no karaka for this house.', 'पुस्तक इस भाव का कारक नहीं बताती।'),
  empty: bi('No planet sits here.', 'यहाँ कोई ग्रह नहीं।'),
  occupied: bi('Planets here: {who}.', 'यहाँ स्थित ग्रह: {who}।'),
  // yuti
  yutiTitle: bi('{who} together in {sign} · {house}', '{who} की युति — {sign}, {house}'),
  yutiNotGiven: bi('The book does not list this combination.', 'पुस्तक में यह योग नहीं दिया गया।'),
  yutiNodes: bi('{who} also sits here; the book\'s conjunction lists cover only the seven planets.', '{who} भी यहाँ है; पुस्तक की युति-सूचियाँ केवल सात ग्रहों की हैं।'),
  // chart-wide
  chartTitle: bi('Planets by dignity across the chart', 'पूरी कुंडली में ग्रहों की स्थिति'),
  ownList: bi('In their own sign: {who}.', 'स्वगृही: {who}।'),
  friendList: bi('In a friend\'s sign: {who}.', 'मित्रक्षेत्री: {who}।'),
  noneOwnFriend: bi('None of the seven planets is in its own or a friend\'s sign.', 'सात ग्रहों में कोई स्वगृही या मित्रक्षेत्री नहीं।'),
  rajaYoga: bi('Rahu with the Moon in the 10th house makes a Raja Yoga.', 'दशम भाव में चंद्रमा से युक्त राहु राजयोग कारक है।'),
  tithiBright: bi('The Moon is in tithi {tithi} ({paksha}): full of light, benefic and strong.', 'चंद्रमा {paksha} की {tithi} तिथि में है: पूर्ण ज्योति, शुभ और बली।'),
  tithiWaning: bi('The Moon is in tithi {tithi} ({paksha}): waning, treated as malefic.', 'चंद्रमा {paksha} की {tithi} तिथि में है: क्षीण, पाप ग्रह माना जाता है।'),
  shukla: bi('Shukla paksha', 'शुक्ल पक्ष'),
  krishna: bi('Krishna paksha', 'कृष्ण पक्ष'),
  dayBirth: bi('Day birth: the mother is judged from Venus; the Sun, Mercury and Venus have kala bala.', 'दिन का जन्म: माता का विचार शुक्र से; सूर्य, बुध और शुक्र कालबली।'),
  nightBirth: bi('Night birth: Saturn is karaka of mother and father; the Moon, Saturn and Mars have kala bala.', 'रात का जन्म: शनि मातृ-पितृ कारक; चंद्र, शनि और मंगल कालबली।'),
  // body
  bodyTitle: bi('Lagna and body type', 'लग्न और शरीर'),
  bodySummary: bi('The shape and look of the body follow the sign and planets in the lagna.', 'प्रथम भाव में जैसी राशि और ग्रह होंगे, जातक का शरीर भी वैसा ही होगा।'),
  bodySign: bi('Lagna {sign}: {element} sign.', 'लग्न {sign}: {element} तत्त्व की राशि।'),
  bodyWater: bi('Water content {water}; stature {stature}.', 'जलांश {water}; कद {stature}।'),
  bodyMissing: bi('The book\'s water and stature table for this sign is past the end of the scan.', 'इस राशि की जल और कद की तालिका स्कैन के बाद के पृष्ठ पर है।'),
  bodyPlanet: bi('{planet} in the lagna: {type}, {element}, {stature} stature.', 'लग्न में {planet}: {type}, {element}, कद {stature}।'),
  bodyNode: bi('{planet} in the lagna: the book gives no body type for the nodes.', 'लग्न में {planet}: छाया ग्रहों का शरीर-प्रकार पुस्तक में नहीं।'),
  bodyEmpty: bi('No planet in the lagna: the sign alone shapes the body.', 'लग्न में कोई ग्रह नहीं: केवल राशि शरीर बनाती है।'),
  // reference items
  karmaTitle: bi('Karma, destiny and the chart', 'कर्म, भाग्य और जन्मपत्री'),
  karmaSummary: bi('The chart shows stored karma; present action can still change how much of it bears fruit.', 'जन्मपत्री संचित कर्म दिखाती है; क्रियमाण कर्म से उसका फल घट-बढ़ सकता है।'),
  methodTitle: bi('How the book reads a chart', 'पुस्तक की फलादेश विधि'),
  methodSummary: bi('The six strengths, aspects, dignity and the steps for judging a house, as chapter 3 gives them.', 'छह बल, दृष्टि, उच्च-मूलत्रिकोण और भाव विचार के चरण, जैसे तृतीय अध्याय में दिए हैं।'),
  intro: bi(
    'Chapter 3 of Bharatiya Jyotish (book pages 347–385) applied to this chart: each planet by sign, house, dignity, strength and aspect; each house by its lord, occupants and aspects; conjunctions; and the lagna\'s body type. Houses are whole signs from the lagna. Pages 382–383 are missing from the scan, so most four- and five-planet conjunctions are not available.',
    'भारतीय ज्योतिष का तृतीय अध्याय (पृष्ठ 347–385) इस कुंडली पर: प्रत्येक ग्रह का राशि, भाव, उच्च-नीच, बल और दृष्टि के अनुसार फल; प्रत्येक भाव का भावेश, स्थित ग्रह और दृष्टि के अनुसार विचार; ग्रहों की युति; और लग्न से शरीर। भाव लग्न से पूरी राशि के रूप में गिने गए हैं। पृष्ठ 382–383 स्कैन में नहीं हैं, इसलिए चार और पाँच ग्रहों की अधिकतर युतियाँ उपलब्ध नहीं।',
  ),
}

// ── Items ────────────────────────────────────────────────────

interface Built {
  item: BjItem
  /** The label each point was added under, to pick points by kind. */
  labels: Bi[]
}

function planetItem(x: Ctx, id: BjGraha): Built | null {
  const p = x.pos.get(id)
  if (!p) return null
  const { lang } = x
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  const h = x.house.get(id)!
  const dig = x.dignity.get(id)!
  const name = grahaName(id, lang)
  const sign = signName(p.rashi, lang)
  const isBen = x.benefic.has(id)
  const points: BjPoint[] = []
  const labels: Bi[] = []
  let score = 0
  let hits = 0
  const add = (label: Bi, text: string, s = 0) => {
    points.push({ label: L(label), text, source: src })
    labels.push(label)
    if (s !== 0) { score += s; hits += 1 }
  }

  // Sign and house results
  const signRes = SIGN_RESULT[id][p.rashi - 1]
  add(LBL.sign, signRes ? L(signRes) : fill(L(T.noSign), { planet: name, sign }))
  const override = HOUSE_SIGN_OVERRIDE.find((o) => o.graha === id && o.house === h && o.signs.includes(p.rashi))
  const houseRes = override?.text ?? HOUSE_RESULT[id][h - 1]
  const houseText = houseRes ? L(houseRes) : ''
  if (houseText) add(LBL.house, houseText)

  // Dignity
  if (dig !== 'neutral') {
    const res = DIGNITY_RESULT[dig][id]
    const s = dig === 'exalted' || dig === 'moolatrikona' || dig === 'own' ? 2 : dig === 'friend' ? 1 : dig === 'enemy' ? -1 : -2
    if (res) add(LBL.dignity, fill(L(T.dignityLine), { planet: name, dignity: L(DIGNITY_LABEL[dig]), text: L(res) }), s)
    else { score += s; hits += 1 }
    const deep = EXALT_DEGREE[id]
    if (dig === 'exalted' && deep !== undefined && Math.abs(p.degree - deep) <= 1) add(LBL.dignity, fill(L(T.deepExalt), { deg: deep }))
  }

  // Nature, karaka, judged
  const prof = PLANET_PROFILE[id]
  const role = CABINET[id]
  add(LBL.nature, `${L(prof.nature)}${role ? ` ${fill(L(T.cabinet), { role: L(role) })}` : ''}`)
  if (prof.karaka) add(LBL.karaka, L(prof.karaka))
  if (prof.judged) add(LBL.judged, L(prof.judged))
  if (prof.strong) add(LBL.rule, L(prof.strong))

  // Benefic / malefic status
  if (id === 'Mo') add(LBL.degree, L(x.bright ? T.brightMoon : T.waningMoon))
  if (id === 'Me') {
    const bad = x.c.grahas.filter((g) => g.id !== 'Me' && g.rashi === p.rashi && (ALWAYS_MALEFIC.includes(g.id) || (g.id === 'Mo' && !x.bright))).map((g) => grahaName(g.id, lang))
    add(LBL.degree, isBen ? L(T.mercuryGood) : fill(L(T.mercuryBad), { who: joinList(bad, lang) }))
  }
  const lordOfSign = SIGN_LORD[p.rashi]
  const lordBenefic = lordOfSign === 'Ju' || lordOfSign === 'Ve' || lordOfSign === 'Me' || lordOfSign === 'Mo'
  if (id === 'Su' || id === 'Ma' || id === 'Sa' || id === 'Ra') {
    if (dig === 'exalted' || dig === 'friend' || lordBenefic) add(LBL.degree, L(T.slightlyMalefic))
    else add(LBL.degree, L(T.especiallyMalefic))
  } else if (id === 'Ju' || id === 'Ve' || (id === 'Mo' && x.bright) || (id === 'Me' && isBen)) {
    add(LBL.degree, L(lordBenefic ? T.moreBenefic : T.lessBenefic))
  }

  // Six strengths, the book's simple tests
  const strengths: string[] = []
  const tags: string[] = [L(DIGNITY_LABEL[dig])]
  if (BJ_SEVEN.includes(id)) {
    if (dig === 'exalted' || dig === 'moolatrikona' || dig === 'own' || dig === 'friend') strengths.push(fill(L(T.sthanaDignity), { dignity: L(DIGNITY_LABEL[dig]) }))
    const n9 = x.c.d9?.[id]
    if (n9 && OWN[id].includes(n9)) strengths.push(fill(L(T.sthanaD9), { sign: signName(n9, lang) }))
    const n3 = x.c.d3?.[id]
    if (n3 && OWN[id].includes(n3)) strengths.push(fill(L(T.sthanaD3), { sign: signName(n3, lang) }))
    const even = p.rashi % 2 === 0
    if ((id === 'Mo' || id === 'Ve') === even) strengths.push(fill(L(T.sthanaParity), { parity: L(even ? T.even : T.odd) }))
    if (DIG_BALA_HOUSE[id] === h) { strengths.push(fill(L(T.dig), { house: houseLabel(h, lang) })); tags.push(lang === 'hi' ? 'दिग्बली' : 'Dig bala') }
    if (x.c.isDay && (id === 'Su' || id === 'Me' || id === 'Ve')) strengths.push(L(T.kalaDay))
    else if (!x.c.isDay && (id === 'Mo' || id === 'Sa' || id === 'Ma')) strengths.push(L(T.kalaNight))
    else if (id === 'Me') strengths.push(L(T.kalaMercury))
    if ((id === 'Su' || id === 'Mo') && [10, 11, 12, 1, 2, 3].includes(p.rashi)) strengths.push(L(T.cheshtaSign))
    if (id !== 'Su' && id !== 'Mo' && x.pos.get('Mo')?.rashi === p.rashi) strengths.push(L(T.cheshtaMoon))
    if (id === 'Sa' && p.isRetro) strengths.push(L(T.cheshtaRetro))
    const drigBy = aspectorsOf(x, h).filter((a) => a !== id && x.benefic.has(a))
    if (drigBy.length) strengths.push(fill(L(T.drig), { who: joinList(drigBy.map((a) => grahaName(a, lang)), lang) }))
  }
  for (const s of strengths) add(LBL.strength, s)
  if (BJ_SEVEN.includes(id)) {
    if (!strengths.length) add(LBL.strength, L(T.noStrength))
    add(LBL.strength, fill(L(T.naisargika), { rank: ordinal(NAISARGIKA_ORDER.indexOf(id) + 1, lang) }))
  }

  // Placement rules
  const hl = houseLabel(h, lang)
  const strongIn: Partial<Record<BjGraha, number[]>> = { Su: [7], Mo: [4], Ma: [3, 6], Ju: [1], Sa: [7] }
  const fruitlessIn: Partial<Record<BjGraha, number[]>> = { Ma: [2], Me: [4], Ve: [6] }
  if (strongIn[id]?.includes(h)) {
    if (id === 'Mo' && !x.bright) add(LBL.rule, L(T.moon4Weak), -1)
    else add(LBL.rule, fill(L(T.strongHouse), { planet: name, house: hl }), 1)
  }
  if (fruitlessIn[id]?.includes(h)) add(LBL.rule, fill(L(T.fruitless), { planet: name, house: hl }), -1)
  if (id === 'Ve' && h === 7) add(LBL.rule, L(T.harmful7), -1)
  const special = (id === 'Ju' && h === 6) ? RULE.jupiter6 : (id === 'Sa' && h === 8) ? RULE.saturn8 : (id === 'Ma' && h === 10) ? RULE.mars10 : null
  if (special) add(LBL.rule, L(special), 1)
  if (id === 'Ra' || id === 'Ke') {
    add(LBL.rule, fill(L(T.nodeSpoils), { planet: name, house: hl }), -1)
    if (id === 'Ra') add(LBL.rule, L(T.rahuObstructs))
  } else if (isBen && [1, 4, 5, 7, 9, 10].includes(h)) {
    add(LBL.rule, fill(L(T.beneficKendra), { house: hl }), 1)
  } else if (!isBen && [3, 6, 11].includes(h)) {
    add(LBL.rule, fill(L(T.maleficUpachaya), { house: hl }), 1)
  }
  if (h === 11) add(LBL.rule, L(RULE.all11), 1)
  if ((h === 8 || h === 12) && !special) add(LBL.rule, L(RULE.all8or12), -1)
  if (id === 'Ju' && [2, 5, 7, 11].includes(h) && x.occupants.get(h)!.length === 1) add(LBL.rule, L(RULE.jupiterAlone), -1)
  if (!special && HOUSES[h].karakas.includes(id) && x.occupants.get(h)!.length === 1) {
    add(LBL.rule, fill(L(RULE.karakaAlone), { who: name }), -1)
  }

  // Aspects
  if (id === 'Ra' || id === 'Ke') add(LBL.note, L(T.nodeAspect))
  for (const n of FULL_ASPECTS[id]) {
    const t = target(h, n)
    const res = ASPECT_RESULT[id][t - 1]
    if (res) add(LBL.aspect, fill(L(T.aspectLine), { house: houseLabel(t, lang), sign: signName(signOfHouse(x.c, t), lang), text: L(res) }))
  }
  if (id !== 'Ra' && id !== 'Ke') {
    const byShare = new Map<1 | 2 | 3, number[]>()
    for (const [nStr, share] of Object.entries(PARTIAL_ASPECTS)) {
      const n = Number(nStr)
      if (FULL_ASPECTS[id].includes(n)) continue
      byShare.set(share, [...(byShare.get(share) ?? []), target(h, n)])
    }
    const shareLabel = { 1: T.quarter, 2: T.half, 3: T.threeQuarter } as const
    for (const share of [3, 2, 1] as const) {
      const hs = byShare.get(share)
      if (!hs?.length) continue
      const houses = joinList(hs.sort((a, b) => a - b).map((t) => houseLabel(t, lang)), lang)
      add(LBL.partial, fill(L(T.partialLine), { share: L(shareLabel[share]), houses }))
    }
  }

  const status = id === 'Mo' ? (x.bright ? T.benefic : T.malefic) : isBen ? T.benefic : T.malefic
  return {
    item: {
      id: `bj-${id}`,
      title: fill(L(T.title), { planet: name, sign, house: hl }),
      subtitle: `${L(DIGNITY_LABEL[dig])} · ${L(status)}`,
      tone: toneOf(score, hits),
      summary: houseText || (signRes ? L(signRes) : ''),
      points,
      tags,
    },
    labels,
  }
}

function houseItem(x: Ctx, h: number): Built {
  const { c, lang } = x
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  const data = HOUSES[h]
  const sign = signOfHouse(c, h)
  const lord = SIGN_LORD[sign]
  const lordPos = x.pos.get(lord)
  const lordHouse = x.house.get(lord)
  const lordDig = x.dignity.get(lord)
  const lordName = grahaName(lord, lang)
  const occ = x.occupants.get(h)!
  const names = (ids: BjGraha[]) => joinList(ids.map((g) => grahaName(g, lang)), lang)
  const points: BjPoint[] = []
  const labels: Bi[] = []
  let score = 0
  let hits = 0
  const add = (label: Bi, text: string, s = 0) => {
    points.push({ label: L(label), text, source: src })
    labels.push(label)
    if (s !== 0) { score += s; hits += 1 }
  }

  add(LBL.names, L(data.names))
  add(LBL.karaka, data.karakas.length ? fill(L(T.karakaIs), { who: names(data.karakas) }) : L(T.noKaraka))
  if (data.strongNote) add(LBL.rule, L(data.strongNote))
  if (data.strongSigns.includes(sign)) add(LBL.rule, fill(L(RULE.strongSign), { sign: signName(sign, lang) }), 1)
  add(LBL.note, occ.length ? fill(L(T.occupied), { who: names(occ) }) : L(T.empty))

  // The lord
  if (lordPos && lordHouse && lordDig) {
    add(LBL.lord, fill(L(T.lordAt), {
      lord: lordName,
      house: houseLabel(lordHouse, lang),
      sign: signName(lordPos.rashi, lang),
      dignity: L(DIGNITY_LABEL[lordDig]),
    }))
    if (lordDig === 'own' && lordHouse === h) add(LBL.lord, fill(L(RULE.lordOwn), { lord: lordName }), 1)
    else if (lordDig === 'exalted' || lordDig === 'moolatrikona' || lordDig === 'own' || lordDig === 'friend') add(LBL.lord, fill(L(RULE.lordStrong), { lord: lordName, dignity: L(DIGNITY_LABEL[lordDig]) }), 1)
    else if (lordDig === 'enemy' || lordDig === 'debilitated') add(LBL.lord, fill(L(RULE.lordWeak), { lord: lordName, dignity: L(DIGNITY_LABEL[lordDig]) }), -1)
    if (lordHouse === 3 && lordHouse !== h) {
      if (x.benefic.has(lord)) add(LBL.lord, fill(L(RULE.lordIn3Benefic), { lord: lordName }))
      else add(LBL.lord, fill(L(RULE.lordIn3Malefic), { lord: lordName }), 1)
    }
    if (DUSTHANA.includes(lordHouse) && lordHouse !== h) add(LBL.lord, fill(L(RULE.lordInDusthana), { lord: lordName, house: houseLabel(lordHouse, lang) }), -1)
    const withLord = new Set<BjGraha>([
      ...x.occupants.get(lordHouse)!.filter((g) => g !== lord),
      ...aspectorsOf(x, lordHouse).filter((g) => g !== lord),
    ])
    const good = [...withLord].filter((g) => x.benefic.has(g))
    const bad = [...withLord].filter((g) => !x.benefic.has(g))
    if (good.length) add(LBL.lord, fill(L(RULE.lordWithBenefic), { who: names(good) }), 1)
    if (bad.length) add(LBL.lord, fill(L(RULE.lordWithMalefic), { who: names(bad) }), -1)
  }

  // Occupants
  const benIn = occ.filter((g) => x.benefic.has(g))
  const nodesIn = occ.filter((g) => g === 'Ra' || g === 'Ke')
  const malIn = occ.filter((g) => !x.benefic.has(g) && g !== 'Ra' && g !== 'Ke')
  if (benIn.length) {
    add(LBL.rule, fill(L(RULE.beneficIn), { who: names(benIn) }), 1)
    if ([1, 4, 5, 7, 9, 10].includes(h)) add(LBL.rule, L(RULE.beneficInGood))
  }
  if (malIn.length) {
    if ([3, 6, 11].includes(h)) add(LBL.rule, fill(L(RULE.maleficInUpachaya), { who: names(malIn) }), 1)
    else add(LBL.rule, fill(L(RULE.maleficIn), { who: names(malIn) }), -1)
  }
  const lord8 = SIGN_LORD[signOfHouse(c, 8)]
  const spoilers = [...nodesIn, ...(occ.includes(lord8) && h !== 8 && !lordsOf(c, lord8).includes(h) ? [lord8] : [])]
  if (spoilers.length) add(LBL.rule, fill(L(RULE.spoilers), { who: names(spoilers) }), -1)
  for (const d of [6, 12]) {
    const dl = SIGN_LORD[signOfHouse(c, d)]
    if (occ.includes(dl) && h !== d && !lordsOf(c, dl).includes(h)) {
      add(LBL.rule, fill(L(RULE.dusthanaLordHere), { who: grahaName(dl, lang), of: houseLabel(d, lang) }), -1)
    }
  }
  if (h === 11 && occ.length) add(LBL.rule, L(RULE.all11), 1)
  if ((h === 8 || h === 12) && occ.length) add(LBL.rule, L(RULE.all8or12))
  if (h === 6 && occ.includes('Ju')) add(LBL.rule, L(RULE.jupiter6), 1)
  if (h === 8 && occ.includes('Sa')) add(LBL.rule, L(RULE.saturn8), 1)
  if (h === 10 && occ.includes('Ma')) add(LBL.rule, L(RULE.mars10), 1)
  if ([2, 5, 7, 11].includes(h) && occ.length === 1 && occ[0] === 'Ju') add(LBL.rule, L(RULE.jupiterAlone), -1)
  if (occ.length === 1 && data.karakas.includes(occ[0]) && !(h === 8 && occ[0] === 'Sa')) {
    add(LBL.rule, fill(L(RULE.karakaAlone), { who: grahaName(occ[0], lang) }), -1)
  }
  if (h === 10 && occ.includes('Ra') && occ.includes('Mo')) add(LBL.rule, L(T.rajaYoga), 2)

  // Aspects on the house
  const asp = aspectorsOf(x, h)
  const aspGood = asp.filter((g) => x.benefic.has(g))
  const aspBad = asp.filter((g) => !x.benefic.has(g))
  if (aspGood.length) add(LBL.aspect, fill(L(RULE.beneficAspect), { who: names(aspGood) }), 1)
  if (aspBad.length) add(LBL.aspect, fill(L(RULE.maleficAspect), { who: names(aspBad) }), -1)
  const touching = new Set<BjGraha>([...occ, ...asp])
  if (touching.size && [...touching].every((g) => g === lord || g === 'Ve' || g === 'Me' || g === 'Ju')) {
    add(LBL.rule, L(RULE.pureAspect), 1)
  }

  const groups = (Object.keys(HOUSE_GROUPS) as HouseGroup[]).filter((g) => HOUSE_GROUPS[g].houses.includes(h)).map((g) => L(HOUSE_GROUPS[g].label))
  return {
    item: {
      id: `bj-house-${h}`,
      title: fill(L(T.houseTitle), { house: houseLabel(h, lang), sign: signName(sign, lang) }),
      subtitle: groups.join(' · '),
      tone: toneOf(score, hits),
      summary: L(data.matters),
      points,
      tags: groups,
    },
    labels,
  }
}

/** Houses (from the lagna) whose sign `g` rules. */
function lordsOf(c: BjChart, g: BjGraha): number[] {
  const out: number[] = []
  for (let h = 1; h <= 12; h++) if (SIGN_LORD[signOfHouse(c, h)] === g) out.push(h)
  return out
}

function yutiItems(x: Ctx): BjItem[] {
  const { c, lang } = x
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  const out: BjItem[] = []
  for (let h = 1; h <= 12; h++) {
    const occ = x.occupants.get(h)!
    const seven = BJ_SEVEN.filter((g) => occ.includes(g))
    if (seven.length < 2) continue
    const key = yutiKey(seven)
    const text = YUTI[key]
    const sign = signOfHouse(c, h)
    const who = joinList(seven.map((g) => grahaName(g, lang)), lang)
    const missing = seven.length === 4 || seven.length === 5
    const points: BjPoint[] = [{ label: L(LBL.yuti), text: text ? L(text) : L(missing ? MISSING_YUTI : T.yutiNotGiven), source: src }]
    if (seven.includes('Ma') && seven.includes('Me') && seven.length >= 3) points.push({ label: L(LBL.rule), text: L(MARS_MERCURY_RULE), source: src })
    const nodes = occ.filter((g) => g === 'Ra' || g === 'Ke')
    if (nodes.length) points.push({ label: L(LBL.note), text: fill(L(T.yutiNodes), { who: joinList(nodes.map((g) => grahaName(g, lang)), lang) }) })
    out.push({
      id: `bj-yuti-${h}`,
      title: fill(L(T.yutiTitle), { who, sign: signName(sign, lang), house: houseLabel(h, lang) }),
      subtitle: L(LBL.yuti),
      tone: 'neutral',
      summary: text ? L(text) : L(missing ? MISSING_YUTI : T.yutiNotGiven),
      points,
      tags: seven.map((g) => grahaName(g, lang)),
    })
  }
  return out
}

function chartItem(x: Ctx): BjItem {
  const { c, lang } = x
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  const points: BjPoint[] = []
  let score = 0
  let hits = 0
  const add = (label: Bi, text: string, s = 0) => {
    points.push({ label: L(label), text, source: src })
    if (s !== 0) { score += s; hits += 1 }
  }
  const seven = BJ_SEVEN.filter((g) => x.pos.has(g))
  const names = (ids: BjGraha[]) => joinList(ids.map((g) => grahaName(g, lang)), lang)
  const own = seven.filter((g) => ['own', 'moolatrikona'].includes(x.dignity.get(g)!))
  const friend = seven.filter((g) => x.dignity.get(g) === 'friend')
  if (own.length) {
    add(LBL.count, fill(L(T.ownList), { who: names(own) }))
    add(LBL.count, L(OWN_COUNT[Math.min(own.length, 5) - 1]), 1)
  }
  if (friend.length) {
    add(LBL.count, fill(L(T.friendList), { who: names(friend) }))
    add(LBL.count, L(FRIEND_COUNT[Math.min(friend.length, 7) - 1]), 1)
  }
  if (!own.length && !friend.length) add(LBL.count, L(T.noneOwnFriend))
  if (seven.filter((g) => x.dignity.get(g) === 'debilitated').length >= 3) add(LBL.count, L(THREE_WEAK.debilitated), -2)
  if (seven.filter((g) => g !== 'Su' && x.pos.get(g)!.isCombust).length >= 3) add(LBL.count, L(THREE_WEAK.combust), -2)
  if (seven.filter((g) => x.dignity.get(g) === 'enemy').length >= 3) add(LBL.count, L(THREE_WEAK.enemy), -1)
  if (x.house.get('Ra') === 10 && x.house.get('Mo') === 10) add(LBL.rule, L(T.rajaYoga), 2)
  if (x.tithi !== null) {
    const paksha = L(x.tithi <= 15 ? T.shukla : T.krishna)
    const t = x.tithi <= 15 ? x.tithi : x.tithi - 15
    add(LBL.note, fill(L(x.bright ? T.tithiBright : T.tithiWaning), { tithi: t, paksha }))
  }
  add(LBL.note, L(c.isDay ? T.dayBirth : T.nightBirth))
  return {
    id: 'bj-chart',
    title: L(T.chartTitle),
    tone: toneOf(score, hits),
    summary: points[0]?.text ?? '',
    points,
  }
}

function bodyItem(x: Ctx): BjItem {
  const { c, lang } = x
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  const sb = SIGN_BODY[c.ascRashi]
  const points: BjPoint[] = [
    { label: L(LBL.body), text: fill(L(T.bodySign), { sign: signName(c.ascRashi, lang), element: L(sb.element) }), source: src },
    {
      label: L(LBL.body),
      text: sb.water && sb.stature ? fill(L(T.bodyWater), { water: L(sb.water), stature: L(sb.stature) }) : L(T.bodyMissing),
      source: src,
    },
  ]
  const inLagna = x.occupants.get(1)!
  for (const g of inLagna) {
    const pb = PLANET_BODY[g]
    points.push({
      label: L(LBL.body),
      text: pb
        ? fill(L(T.bodyPlanet), { planet: grahaName(g, lang), type: L(pb.type), element: L(pb.element), stature: L(pb.stature) })
        : fill(L(T.bodyNode), { planet: grahaName(g, lang) }),
      source: src,
    })
  }
  if (!inLagna.length) points.push({ label: L(LBL.body), text: L(T.bodyEmpty), source: src })
  return { id: 'bj-body', title: L(T.bodyTitle), tone: 'neutral', summary: L(T.bodySummary), points }
}

function karmaItem(lang: EngineLang): BjItem {
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  return {
    id: 'bj-karma',
    title: L(T.karmaTitle),
    tone: 'neutral',
    summary: L(T.karmaSummary),
    points: [
      ...KARMA_DOCTRINE.map((k) => ({ label: L(LBL.karma), text: L(k), source: src })),
      ...PLANET_COMPARISONS.map((k) => ({ label: L(LBL.note), text: L(k), source: src })),
    ],
  }
}

function methodItem(lang: EngineLang): BjItem {
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  return {
    id: 'bj-method',
    title: L(T.methodTitle),
    tone: 'neutral',
    summary: L(T.methodSummary),
    points: [
      ...SIX_STRENGTHS.map((s) => ({ label: L(LBL.strength), text: L(s), source: src })),
      { label: L(LBL.aspect), text: L(ASPECT_RULE), source: src },
      { label: L(LBL.dignity), text: L(DIGNITY_RULE), source: src },
      { label: L(LBL.degree), text: L(MALEFIC_DEGREE), source: src },
      ...HOUSE_STEPS.map((s, i) => ({ label: `${L(LBL.method)} ${i + 1}`, text: L(s), source: src })),
    ],
  }
}

/** Chapter 3 applied to the chart, as hub-shaped items. */
export function readBharatiyaJyotish(c: BjChart, lang: EngineLang = 'en'): BjReading {
  const x = buildCtx(c, lang)
  const planets = BJ_GRAHAS.map((g) => planetItem(x, g)?.item).filter((i): i is BjItem => !!i)
  const houses = Array.from({ length: 12 }, (_, i) => houseItem(x, i + 1).item)
  return {
    intro: pick(T.intro, lang),
    items: [karmaItem(lang), ...planets, ...yutiItems(x), chartItem(x), bodyItem(x), ...houses, methodItem(lang)],
  }
}

// ── Findings for the hub's Planets, Houses and Rashis cards ──

export interface BjFindings {
  /** Per planet: sign, house and dignity results, the book's strengths, placement rules and full-aspect results. */
  planets: Partial<Record<BjGraha, BjPoint[]>>
  /** Per house (1–12): the house's karakas, its lord, occupants, aspects and any conjunction there. */
  houses: Record<number, BjPoint[]>
  /** Per sign: each occupant's result in that sign; for the lagna sign, also its body type. */
  rashis: Partial<Record<Rashi, BjPoint[]>>
}

/** General notes (planet nature, karakas, partial aspects, house names) stay in the book's own tab. */
const PLANET_KEEP = new Set<Bi>([LBL.sign, LBL.house, LBL.dignity, LBL.degree, LBL.strength, LBL.rule, LBL.aspect, LBL.note])
const HOUSE_KEEP = new Set<Bi>([LBL.karaka, LBL.rule, LBL.lord, LBL.aspect])

const keep = (b: Built, wanted: Set<Bi>): BjPoint[] => b.item.points.filter((_, i) => wanted.has(b.labels[i]))

/** Chapter 3's chart-specific findings, keyed for the hub's Planets, Houses and Rashis sections. */
export function bharatiyaFindings(c: BjChart, lang: EngineLang = 'en'): BjFindings {
  const x = buildCtx(c, lang)
  const L = (b: Bi) => pick(b, lang)
  const src = L(BOOK_SOURCE)
  const planets: BjFindings['planets'] = {}
  for (const g of BJ_GRAHAS) {
    const b = planetItem(x, g)
    if (b) planets[g] = keep(b, PLANET_KEEP)
  }
  const houses: BjFindings['houses'] = {}
  for (let h = 1; h <= 12; h++) houses[h] = keep(houseItem(x, h), HOUSE_KEEP)
  for (const y of yutiItems(x)) {
    const h = Number(y.id.slice('bj-yuti-'.length))
    houses[h] = [...(houses[h] ?? []), ...y.points]
  }
  const rashis: BjFindings['rashis'] = {}
  for (const p of c.grahas) {
    const res = SIGN_RESULT[p.id][p.rashi - 1]
    if (!res) continue
    const label = fill(L(T.title), { planet: grahaName(p.id, lang), sign: signName(p.rashi, lang), house: houseLabel(x.house.get(p.id)!, lang) })
    rashis[p.rashi] = [...(rashis[p.rashi] ?? []), { label, text: L(res), source: src }]
  }
  rashis[c.ascRashi] = [...bodyItem(x).points, ...(rashis[c.ascRashi] ?? [])]
  return { planets, houses, rashis }
}
