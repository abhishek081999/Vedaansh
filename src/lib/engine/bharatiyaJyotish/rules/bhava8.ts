// ─────────────────────────────────────────────────────────────
//  rules/bhava8.ts — chapter 3, book pages 461–473: the 8th
//  house — long, short and medium life, maraka planets, the
//  Jaimini three-pair method, the other longevity methods,
//  age yogas, and the 8th lord in the twelve houses.
//
//  Numeric "age at death" figures are shown as study methods
//  only and are never computed for the user's chart.
// ─────────────────────────────────────────────────────────────

import { bi, type Bi, type BjGraha } from '../common'
import { DUSTHANA, FIXED, KENDRA, MOVABLE, NL, type BjRule, type BjTopic, type RCtx } from './ctx'
import type { Rashi } from '@/types/astrology'

const b = bi
const r = (id: string, en: string, hi: string, test?: (x: RCtx) => boolean, tone: BjRule['tone'] = 'good'): BjRule => ({ id, text: b(en, hi), tone, test })
const ord = (i: number) => `${i}${['st', 'nd', 'rd'][i - 1] ?? 'th'}`
const K10 = [1, 4, 5, 7, 9, 10]
const MAL7 = (x: RCtx) => x.malefics.filter((g) => g !== 'Mo')

export const LONGEVITY: BjTopic = {
  id: 'longevity',
  part: 'life',
  title: b('The 8th house: span of life', 'अष्टम भाव: आयु विचार'),
  pages: '461–463',
  intro: b('The 8th house is judged mainly for the span of life.', 'अष्टम भाव से प्रधानतः आयु का विचार किया जाता है।'),
  rules: [
    r('dl1', 'Long life: the Moon in the 5th, Jupiter in the 9th and Mars in the 10th.', 'दीर्घायु: पंचम में चंद्रमा, नौवें में गुरु और दसवें भाव में मंगल।', (x) => x.inH('Mo', 5) && x.inH('Ju', 9) && x.inH('Ma', 10)),
    r('dl2', 'Long life: the 8th lord in its own sign and Saturn in the 8th.', 'दीर्घायु: अष्टमेश अपनी राशि में हो और शनि अष्टम में हो।', (x) => x.own(x.lord(8)) && x.inH('Sa', 8)),
    r('dl3', 'Long life: the 8th lord, lagna lord and 10th lord in houses 1, 4, 5, 7, 9, 10.', 'दीर्घायु: अष्टमेश, लग्नेश और दशमेश 1, 4, 5, 7, 9, 10 वें भाव में हों।', (x) => [8, 1, 10].every((h) => K10.includes(x.lordIn(h)))),
    r('dl4', 'Long life: the 6th and 12th lords both in the lagna, and the 10th and lagna lords in kendras.', 'दीर्घायु: षष्ठेश और व्ययेश दोनों लग्न में हों, दशमेश केंद्र में हो और लग्नेश केंद्र में हो।', (x) => x.lordIn(6) === 1 && x.lordIn(12) === 1 && KENDRA.includes(x.lordIn(10)) && KENDRA.includes(x.lordIn(1))),
    r('dl5', 'Long life: malefics in the 3rd, 6th, 11th and benefics in 1, 4, 5, 7, 9, 10.', 'दीर्घायु: पापग्रह 3, 6, 11 और शुभग्रह 1, 4, 5, 7, 9, 10 स्थानों में हों।', (x) => MAL7(x).every((g) => x.inH(g, 3, 6, 11)) && x.benefics.every((g) => K10.includes(x.h(g)))),
    r('dl6', 'Long life: a strong lagna lord in a kendra, or all planets in the 3rd, 4th or 8th.', 'दीर्घायु: लग्नेश बलवान होकर केंद्र में हो, अथवा सभी ग्रह तीसरे, चौथे अथवा आठवें स्थान में हों।', (x) => (x.strong(x.lord(1)) && KENDRA.includes(x.lordIn(1))) || ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'].every((g) => x.inH(g as BjGraha, 3, 4, 8))),
    r('al1', 'Short life: the Sun in Scorpio with Jupiter in the lagna and the 8th lord in a kendra (the book gives 22 years).', 'अल्पायु: वृश्चिक का सूर्य गुरु के साथ लग्न में हो और अष्टमेश केंद्र में हो (22 वर्ष)।', (x) => x.inS('Su', 8) && x.inH('Su', 1) && x.inH('Ju', 1) && KENDRA.includes(x.lordIn(8)), 'bad'),
    r('al2', 'Short life: Saturn in Aries, Cancer, Leo or Scorpio in the lagna with benefics in 3, 6, 9, 12 (26 or 27 years).', 'अल्पायु: 1, 4, 5, 8 राशियों का शनि लग्न में हो, शुभग्रह 3, 6, 9, 12 में हों (26 या 27 वर्ष)।', (x) => x.inH('Sa', 1) && x.inS('Sa', 1, 4, 5, 8) && x.benefics.every((g) => x.inH(g, 3, 6, 9, 12)), 'bad'),
    r('al3', 'Short life: a malefic 8th lord aspected by Jupiter or malefics, with the lagna lord in the 8th (28 years).', 'अल्पायु: अष्टमेश पापग्रह हो और गुरु या पापग्रह से दृष्ट हो, लग्नेश अष्टम भाव में हो (28 वर्ष)।', (x) => x.isMal(x.lord(8)) && x.lordIn(1) === 8 && (x.aspectsP('Ju', x.lord(8)) || x.malefics.some((g) => x.aspectsP(g, x.lord(8)))), 'bad'),
    r('al4', 'Short life: the Sun with the Moon or Saturn in the 8th (29); the Moon between the Moon-sign lord and 8th lord with Jupiter in the 12th (27 or 30).', 'अल्पायु: चंद्र या शनियुक्त सूर्य आठवें भाव में हो (29 वर्ष); राशीश और अष्टमेश के मध्य में चंद्र हो, व्यय भाव में गुरु हो (27 या 30 वर्ष)।', (x) => x.inH('Su', 8) && (x.inH('Mo', 8) || x.inH('Sa', 8)), 'bad'),
    r('al5', 'Short life: a waning Moon, the 8th lord with malefics in a kendra or the 8th, and a weak lagna with malefics (32 years).', 'अल्पायु: क्षीण चंद्रमा हो, अष्टमेश पापयुक्त केंद्र या अष्टम में हो, लग्न पापयुक्त निर्बल हो (32 वर्ष)।', (x) => !x.brightMoon && !x.shukla && [1, 4, 7, 8, 10].includes(x.lordIn(8)) && x.malefics.some((g) => x.conj(g, x.lord(8))) && x.occ(1).some(x.isMal), 'bad'),
    r('al6', 'Short life: malefics in the 6th, 8th and 12th, and a weak lagna lord without benefic contact.', 'अल्पायु: 6, 8, 12 वें भावों में पापग्रह हों, लग्नेश निर्बल हो तथा शुभग्रहों से युत और दृष्ट न हो।', (x) => DUSTHANA.every((h) => x.occ(h).some(x.isMal)) && x.weak(x.lord(1)) && !x.touched(x.lord(1), x.benefics), 'bad'),
    r('al7', 'Short life: all malefics in the 3rd, 6th, 9th, 12th; or the lagna lord and 8th lord in the 6th or 8th.', 'अल्पायु: सभी पापग्रह 3, 6, 9, 12 भावों में हों; लग्नेश और अष्टमेश 6ठे या 8वें भाव में हों।', (x) => MAL7(x).every((g) => x.inH(g, 3, 6, 9, 12)) || ([6, 8].includes(x.lordIn(1)) && [6, 8].includes(x.lordIn(8))), 'bad'),
    r('al8', 'Short life: the 2nd lord in the 9th, Saturn in the 7th and Jupiter and Venus in the 11th.', 'अल्पायु: द्वितीयेश नवम भाव में, शनि सातवें और गुरु, शुक्र ग्यारहवें भाव में हों।', (x) => x.lordIn(2) === 9 && x.inH('Sa', 7) && x.inH('Ju', 11) && x.inH('Ve', 11), 'bad'),
    r('al9', 'Short life: a weak lagna lord, all malefics in 1, 4, 5, 7, 9, 10 and no benefic aspect.', 'अल्पायु: लग्नेश निर्बल हो तथा सभी पापग्रह 1, 4, 5, 7, 9, 10 स्थानों में हों और शुभग्रहों की दृष्टि भी नहीं हो।', (x) => x.weak(x.lord(1)) && MAL7(x).every((g) => K10.includes(x.h(g))) && !x.benefics.some((g) => MAL7(x).some((m) => x.aspectsP(g, m))), 'bad'),
    r('al10', 'Short life: Venus and Jupiter in the lagna, Mars with a malefic in the 5th, and the lagna lord with the Sun in the lagna.', 'अल्पायु: शुक्र, गुरु लग्न में हों और पंचम में मंगल पापग्रह से युत हो तथा सूर्यसहित लग्नेश लग्न में हो।', (x) => x.inH('Ve', 1) && x.inH('Ju', 1) && x.inH('Ma', 5) && x.occ(5).some((g) => g !== 'Ma' && x.isMal(g)) && x.lordIn(1) === 1 && x.inH('Su', 1), 'bad'),
    r('ml1', 'Medium life: all malefics in 2, 5, 8, 11, or in the 3rd and 4th.', 'मध्यमायु: सभी पापग्रह 2, 5, 8, 11 वें स्थान में हों या 3, 4 स्थानों में हों।', (x) => MAL7(x).every((g) => x.inH(g, 2, 5, 8, 11)) || MAL7(x).every((g) => x.inH(g, 3, 4)), 'mixed'),
    r('ml2', 'Medium life: a weak lagna lord, Jupiter in 1, 4, 7, 10, 5, 9 and malefics in 6, 8, 12.', 'मध्यमायु: लग्नेश निर्बल हो, गुरु 1, 4, 7, 10, 5, 9 स्थानों में हो और पापग्रह 6, 8, 12 वें भाव में स्थित हों।', (x) => x.weak(x.lord(1)) && K10.includes(x.h('Ju')) && MAL7(x).every((g) => DUSTHANA.includes(x.h(g))), 'mixed'),
    r('ml3', 'Medium life: all benefics in 1, 4, 5, 7, 9, 10, Saturn in the 6th or 8th and strong malefics in the 7th or 8th.', 'मध्यमायु: सभी शुभग्रह 1, 4, 5, 7, 9, 10 स्थानों में हों, शनि 6, 8 स्थानों में हो और पापग्रह बलवान होकर 7, 8 स्थानों में हों।', (x) => x.benefics.every((g) => K10.includes(x.h(g))) && x.inH('Sa', 6, 8) && MAL7(x).some((g) => g !== 'Sa' && x.inH(g, 7, 8) && x.strong(g)), 'mixed'),
    r('ml4', 'Medium life: benefics and malefics mixed in 1, 4, 5, 7, 9, 10.', 'मध्यमायु: 1, 4, 5, 7, 9, 10 स्थानों में शुभ और पाप दोनों ही प्रकार के मिश्रित ग्रह हों।', (x) => x.benefics.some((g) => K10.includes(x.h(g))) && MAL7(x).some((g) => K10.includes(x.h(g))), 'mixed'),
    r('ml5', 'Medium life: a day birth with a malefic 8th from the Moon.', 'मध्यमायु: दिन में जन्म हो और चंद्रमा से आठवें स्थान में पापग्रह हो।', (x) => x.isDay && MAL7(x).some((g) => x.rel('Mo', g) === 8), 'mixed'),
  ],
}

export const MARAKA: BjTopic = {
  id: 'maraka',
  part: 'life',
  title: b('Maraka planets', 'मारक विचार'),
  pages: '463–464',
  notes: [
    b('To judge the end of life, first know the maraka. It is judged from the lagna lord, 6th lord, 8th lord, Jupiter and Saturn.', 'मृत्यु का निर्णय करने के लिए मारक का ज्ञान कर लेना आवश्यक है। लग्नेश, षष्ठेश, अष्टमेश, गुरु और शनि के संबंध से मारकेश का विचार किया गया है।'),
    b('A strong 8th lord in the 3rd, 4th, 6th, 10th or 12th becomes a maraka. If the 8th lord is stronger than the lagna lord, its antardasha is maraka.', 'अष्टमेश बली होकर 3, 4, 6, 10, 12 स्थानों में हो तो मारक होता है। लग्नेश से अष्टमेश बलवान हो तो अष्टमेश की अंतर्दशा मारक होती है।'),
    b('If Saturn rules the 6th and 8th and aspects the lagna lord, the lagna lord too becomes maraka. The 8th lord in the 7th aspecting the lagna is maraka in a malefic\'s dasha-antardasha.', 'शनि षष्ठेश और अष्टमेश होकर लग्नेश को देखता हो तो लग्नेश भी मारक हो जाता है। अष्टमेश सप्तम भाव में बैठकर लग्न को देखता हो तो पापग्रह की दशा-अंतर्दशा में वह मारक होता है।'),
    b('Saturn in the dasha of Mars, and Mars in the dasha of Saturn, keep one unwell. The 8th lord in the 4th in an enemy\'s sign becomes maraka.', 'मंगल की दशा में शनि तथा शनि की दशा में मंगल सदा जातक को रोगी बनाते हैं। अष्टमेश चतुर्थ स्थान में शत्रुक्षेत्री हो तो मारक बन जाता है।'),
    b('By Parashara the 2nd and 7th are the maraka houses: their lords, malefics in them and malefics with their lords are marakas — first a malefic 2nd lord aspected by a malefic, then the 7th lord, then malefics in the 2nd, in the 7th, with the 2nd lord and with the 7th lord.', 'पाराशर के मत से द्वितीय और सप्तम मारक स्थान हैं। द्वितीयेश, सप्तमेश, द्वितीय और सप्तम में रहने वाले पापग्रह एवं द्वितीयेश और सप्तमेश के साथ रहने वाले पापग्रह मारकेश होते हैं — पहले पापी और पापदृष्ट द्वितीयेश, फिर सप्तमेश, फिर द्वितीय में, सप्तम में, द्वितीयेश के साथ और सप्तमेश के साथ रहने वाले पापग्रह।'),
    b('Saturn joined to the maraka displaces it and becomes the maraka itself. A malefic 12th lord also becomes maraka. A malefic 6th lord, or the 6th lord in a malefic sign or aspected by malefics, can bring death in its dasha.', 'शनि यदि मारकेश के साथ हो तो मारकेश को हटाकर स्वयं मारक बन जाता है। द्वादशेश भी पापग्रह होने पर मारक बन जाता है। पापग्रह षष्ठेश हो या पापराशि में षष्ठेश बैठा हो अथवा पापग्रह से दृष्ट हो तो षष्ठेश की दशा में भी मरण की संभावना।'),
    b('In the maraka\'s dasha the antardashas of the 6th, 8th and 12th lords are critical; a very strong maraka acts in its own dasha or antardasha. Rahu or Ketu in 1, 7, 8, 12, or 7th from or with the maraka, become marakas. Rahu is named maraka for Capricorn and Scorpio lagnas.', 'मारकेश की दशा में षष्ठेश, अष्टमेश और द्वादशेश की अंतर्दशा में मरण संभव। मारकेश अधिक बलवान हो तो उसकी दशा या अंतर्दशा में। राहु या केतु 1, 7, 8, 12 वें भाव में हों अथवा मारकेश से 7वें भाव में हों या मारकेश के साथ हों तो मारक होते हैं। मकर और वृश्चिक लग्न वालों के लिए राहु मारक बताया गया है।'),
  ],
  rules: [
    r('mk1', 'A strong 8th lord in the 3rd, 4th, 6th, 10th or 12th: it becomes a maraka.', 'अष्टमेश बली होकर 3, 4, 6, 10, 12 स्थानों में हो तो मारक।', (x) => x.strong(x.lord(8)) && [3, 4, 6, 10, 12].includes(x.lordIn(8)), 'bad'),
    r('mk2', 'Saturn rules the 6th and 8th and aspects the lagna lord: the lagna lord too becomes maraka.', 'शनि षष्ठेश और अष्टमेश होकर लग्नेश को देखता हो तो लग्नेश भी मारक।', (x) => x.lord(6) === 'Sa' && x.lord(8) === 'Sa' && x.aspectsP('Sa', x.lord(1)), 'bad'),
    r('mk3', 'The 8th lord in the 7th aspecting the lagna: maraka in a malefic\'s periods.', 'अष्टमेश सप्तम भाव में बैठकर लग्न को देखता हो तो पापग्रह की दशा-अंतर्दशा में मारक।', (x) => x.lordIn(8) === 7, 'bad'),
    r('mk4', 'The 8th lord in the 4th in an enemy\'s sign: it becomes maraka.', 'अष्टमेश चतुर्थ स्थान में शत्रुक्षेत्री हो तो मारक।', (x) => x.lordIn(8) === 4 && x.enemySign(x.lord(8)), 'bad'),
    r('mk5', 'Capricorn or Scorpio lagna: Rahu is named maraka.', 'मकर और वृश्चिक लग्न वालों के लिए राहु मारक।', (x) => x.asc === 10 || x.asc === 8, 'bad'),
  ],
  derive: (x) => {
    const list: BjGraha[] = []
    const add = (g: BjGraha) => { if (!list.includes(g)) list.push(g) }
    add(x.lord(2)); add(x.lord(7))
    for (const h of [2, 7]) x.occ(h).filter(x.isMal).forEach(add)
    MAL7(x).filter((g) => x.conj(g, x.lord(2)) || x.conj(g, x.lord(7))).forEach(add)
    if (x.isMal(x.lord(12))) add(x.lord(12))
    for (const n of ['Ra', 'Ke'] as BjGraha[]) if (x.h(n) && (x.inH(n, 1, 7, 8, 12) || x.conj(n, x.lord(2)) || x.conj(n, x.lord(7)))) add(n)
    const satJoins = x.conj('Sa', x.lord(2)) || x.conj('Sa', x.lord(7))
    const out = [b(`Maraka planets in this chart (2nd and 7th lords, malefics in or with them, a malefic 12th lord, nodes so placed): ${NL(list).en}.`, `इस कुंडली के मारक ग्रह (द्वितीयेश, सप्तमेश, इनमें या इनके साथ पापग्रह, पापी द्वादशेश, ऐसे राहु-केतु): ${NL(list).hi}।`)]
    if (satJoins) out.push(b('Saturn is joined to a maraka lord, so Saturn takes the maraka role.', 'शनि मारकेश के साथ है, अतः शनि स्वयं मारक बनता है।'))
    return out
  },
}

type Mod = 'C' | 'F' | 'D'
const mod = (s: Rashi): Mod => (MOVABLE.includes(s) ? 'C' : FIXED.includes(s) ? 'F' : 'D')
type Span = 'long' | 'medium' | 'short'
function pairSpan(a: Rashi, c: Rashi): Span {
  const k = mod(a) + mod(c)
  if (k === 'CC' || k === 'FD' || k === 'DF') return 'long'
  if (k === 'CF' || k === 'FC' || k === 'DD') return 'medium'
  return 'short'
}
const SPAN_BI: Record<Span, Bi> = { long: b('long life', 'दीर्घायु'), medium: b('medium life', 'मध्यमायु'), short: b('short life', 'अल्पायु') }
const DOWN: Record<Span, Span | 'least'> = { long: 'medium', medium: 'short', short: 'least' }
const UP: Record<Span, Span | 'full'> = { short: 'medium', medium: 'long', long: 'full' }

/** Hora lagna sign: Sun + one sign per hour since sunrise (ishtakala × 2/5). */
function horaLagna(x: RCtx): Rashi | null {
  const { birthHour, sunriseHour } = x.c
  if (birthHour == null || sunriseHour == null) return null
  const hrs = (birthHour - sunriseHour + 24) % 24
  const lon = ((x.s('Su') - 1) * 30 + x.deg('Su') + hrs * 30) % 360
  return (Math.floor(lon / 30) + 1) as Rashi
}

export const JAIMINI_AYU: BjTopic = {
  id: 'jaimini-ayu',
  part: 'life',
  title: b('Span of life by three pairs', 'जैमिनि मत से आयु विचार'),
  pages: '464–467',
  notes: [
    b('Judge by three pairs: lagna lord and 8th lord; lagna and Moon (or Saturn and Moon); lagna and hora lagna. Movable–movable, fixed–dual, dual–fixed give long life; movable–fixed, fixed–movable, dual–dual give medium; movable–dual, fixed–fixed, dual–movable give short.', 'लग्नेश-अष्टमेश, जन्मलग्न-चंद्र (अथवा शनि-चंद्र) एवं जन्मलग्न-होरालग्न — इन तीनों से आयु। चर-चर, स्थिर-द्विस्वभाव, द्विस्वभाव-स्थिर से दीर्घायु; चर-स्थिर, स्थिर-चर, द्विस्वभाव-द्विस्वभाव से मध्यमायु; चर-द्विस्वभाव, स्थिर-स्थिर, द्विस्वभाव-चर से अल्पायु।'),
    b('If all three or two agree, accept that span. If all three differ, take the lagna–hora lagna result; but if the Moon is in the lagna or 7th, use Saturn–Moon.', 'तीनों या दो प्रकार से एक ही आयु आवे तो उसे ठीक समझें। तीनों भिन्न हों तो जन्मलग्न और होरालग्न से जो आयु निकले उसे ग्रहण करें; लग्न या सप्तम में चंद्रमा हो तो शनि और चंद्रमा से।'),
    b('Hora lagna: multiply the ishtakala (ghatis) by 2, divide by 5 to get signs, and add the Sun\'s longitude.', 'होरालग्न: इष्टकाल को 2 से गुणा कर 5 का भाग देने से जो राश्यादि आवें उनमें रविस्पष्ट जोड़ने पर होरालग्न।'),
    b('Loss of a tier (kaksha hani): if Saturn is the lagna lord or 8th lord, long drops to medium, medium to short and short to least — unless Saturn is in sign 7, 10 or 11. Gain of a tier (kaksha vriddhi): Jupiter in the lagna or 7th, or joined or aspected only by benefics.', 'कक्षा हानि: लग्नेश या अष्टमेश शनि हो तो दीर्घायु से मध्यमायु, मध्यमायु से अल्पायु, अल्पायु से हीनायु — परंतु शनि 7, 10, 11 राशियों में हो तो कक्षा हानि नहीं। कक्षा वृद्धि: लग्न या सप्तम में गुरु हो अथवा केवल शुभग्रह से युत या दृष्ट गुरु हो।'),
    b('Span years: long by three ways 120, by two 108, by one 96; medium 80, 72, 64; short 32, 36, 40.', 'तीनों प्रकार से दीर्घायु 120, दो से 108, एक से 96 वर्ष; मध्यमायु 80, 72, 64; अल्पायु 32, 36, 40 वर्ष।'),
    b('Exact span: add the degrees (signs dropped) of the yoga-forming points, divide by their number, and use the table of degrees to years, subtracting from 96, 64 or 32. Another view: multiply that average by 40, 36 or 32 (three, two or one way), divide by 30, and subtract from the span years.', 'स्पष्टायु: योगकारक ग्रहों की राशियों को छोड़ अंशादि का योग कर ग्रहसंख्या से भाग दें, कोष्ठक से वर्षादि लेकर दीर्घायु में 96, मध्यमायु में 64, अल्पायु में 32 में से घटाएँ। मतांतर से लब्धि को तीन प्रकार में 40, दो में 36, एक में 32 से गुणा कर 30 का भाग देकर आयुखंड में से घटाएँ।'),
  ],
  rules: [
    r('ja1', 'Saturn is the lagna lord or 8th lord and not in sign 7, 10 or 11: the span drops a tier.', 'लग्नेश या अष्टमेश शनि हो और शनि 7, 10, 11 राशियों में न हो तो कक्षा हानि।', (x) => (x.lord(1) === 'Sa' || x.lord(8) === 'Sa') && !x.inS('Sa', 7, 10, 11), 'bad'),
    r('ja2', 'Jupiter in the lagna or 7th, or joined or aspected only by benefics: the span rises a tier.', 'लग्न या सप्तम में गुरु हो अथवा केवल शुभग्रह से युत या दृष्ट गुरु हो तो कक्षा वृद्धि।', (x) => x.inH('Ju', 1, 7) || (x.touched('Ju', x.benefics) && !x.touched('Ju', x.malefics))),
  ],
  derive: (x) => {
    const hl = horaLagna(x)
    const p1 = pairSpan(x.s(x.lord(1)), x.s(x.lord(8)))
    const moonKendra = x.inH('Mo', 1, 7)
    const p2 = moonKendra ? pairSpan(x.s('Sa'), x.s('Mo')) : pairSpan(x.asc, x.s('Mo'))
    const p3 = hl ? pairSpan(x.asc, hl) : null
    const spans = [p1, p2, p3].filter((v): v is Span => v !== null)
    const tally = (s: Span) => spans.filter((v) => v === s).length
    const best = (['long', 'medium', 'short'] as Span[]).sort((a, c) => tally(c) - tally(a))[0]
    const final: Span = tally(best) >= 2 ? best : (p3 ?? p1)
    const lines: Bi[] = [
      b(`Lagna lord–8th lord: ${SPAN_BI[p1].en}. ${moonKendra ? 'Saturn–Moon' : 'Lagna–Moon'}: ${SPAN_BI[p2].en}. Lagna–hora lagna: ${p3 ? SPAN_BI[p3].en : 'needs the birth time'}.`,
        `लग्नेश-अष्टमेश: ${SPAN_BI[p1].hi}। ${moonKendra ? 'शनि-चंद्र' : 'लग्न-चंद्र'}: ${SPAN_BI[p2].hi}। लग्न-होरालग्न: ${p3 ? SPAN_BI[p3].hi : 'जन्मसमय आवश्यक'}।`),
      b(`Result before tier changes: ${SPAN_BI[final].en}.`, `कक्षा परिवर्तन से पहले फल: ${SPAN_BI[final].hi}।`),
    ]
    const hani = (x.lord(1) === 'Sa' || x.lord(8) === 'Sa') && !x.inS('Sa', 7, 10, 11)
    const vriddhi = x.inH('Ju', 1, 7) || (x.touched('Ju', x.benefics) && !x.touched('Ju', x.malefics))
    if (hani !== vriddhi) {
      const to = hani ? DOWN[final] : UP[final]
      const toBi = to === 'least' ? b('least life', 'हीनायु') : to === 'full' ? b('full life', 'पूर्णायु') : SPAN_BI[to]
      lines.push(b(`${hani ? 'Kaksha hani' : 'Kaksha vriddhi'} applies: ${toBi.en}.`, `${hani ? 'कक्षा हानि' : 'कक्षा वृद्धि'} लागू: ${toBi.hi}।`))
    }
    return lines
  },
}

export const AYU_METHODS: BjTopic = {
  id: 'ayu-methods',
  part: 'life',
  title: b('Other longevity methods (study)', 'आयु साधन की अन्य विधियाँ (अध्ययन)'),
  pages: '468–470',
  notes: [
    b('Second method: add the kendra signs, the trikona (5th, 9th) signs, the numbers of planets in kendras and of planets in trikonas (Sun 1, Moon 2, Mars 3, Mercury 4, Jupiter 5, Venus 6, Saturn 7, Rahu 8, Ketu 9); multiply by 12, divide by 10, and subtract 12.', 'दूसरी प्रक्रिया: केंद्रांक, त्रिकोणांक, केंद्रस्थ ग्रहांक और त्रिकोणस्थ ग्रहांक (सूर्य 1, चंद्र 2, मंगल 3, बुध 4, गुरु 5, शुक्र 6, शनि 7, राहु 8, केतु 9) जोड़कर 12 से गुणा कर 10 का भाग दें और 12 घटाएँ।'),
    b('Nakshatra span: multiply the elapsed ghatis of the birth star by 4, divide by 3 and subtract from 100 years. Another way: subtract the bhayata from 90, multiply by 4 and divide by 3.', 'नक्षत्रायु: जन्मनक्षत्र की भुक्त घटियों को 4 से गुणा कर 3 का भाग देकर 100 वर्ष में से घटाएँ। प्रकारांतर से भयात को 90 में से घटाकर 4 से गुणा कर 3 का भाग।'),
    b('Span by rays: ray factors Sun 10, Moon 11, Mars 5, Mercury 5, Jupiter 7, Venus 8, Saturn 5. Subtract the exaltation point from the planet; if under six signs subtract from twelve; take minutes × factor ÷ 21600. Double for own, exalted or friend\'s sign; halve when combust. Add all; Rahu and Ketu are left out.', 'ग्रहरश्मियों द्वारा आयु: रश्मि गुणांक सूर्य 10, चंद्र 11, मंगल 5, बुध 5, गुरु 7, शुक्र 8, शनि 5। ग्रह में से उच्च घटाएँ, शेष छह राशि से कम हो तो 12 में से घटाएँ, कला बनाकर गुणांक से गुणा कर 21600 का भाग। स्वगृही, उच्च, मित्रक्षेत्री में द्विगुणित; अस्तगत में आधा। सबको जोड़ें; राहु-केतु की आयु नहीं निकाली जाती।'),
    b('Lagna span: add the constants of every sign holding a planet — Aries 10, Taurus 6, Gemini 20, Cancer 5, Leo 8, Virgo 2, Libra 20, Scorpio 6, Sagittarius 10, Capricorn 14, Aquarius 3, Pisces 10.', 'लग्नायु: ग्रहस्थ राशियों के ध्रुवांक जोड़ें — मेष 10, वृष 6, मिथुन 20, कर्क 5, सिंह 8, कन्या 2, तुला 20, वृश्चिक 6, धनु 10, मकर 14, कुंभ 3, मीन 10।'),
    b('Kendra span: add the signs of the four kendras, subtract the sign numbers of Mars and Rahu, and multiply by three.', 'केंद्रायु: चारों केंद्रों की राशियों का योग कर भौम और राहु की राशियों का योग घटाकर तीन से गुणा।'),
  ],
  rules: [],
}

export const AYU_YOGAS: BjTopic = {
  id: 'ayu-yogas',
  part: 'life',
  title: b('Age yogas (study)', 'ग्रहयोगों से आयु विचार (अध्ययन)'),
  pages: '470–472',
  intro: b('These combinations name ages in years. They are shown for study and are not checked against the chart.', 'ये योग वर्षों में आयु बताते हैं; अध्ययन हेतु दिए गए हैं, कुंडली पर लागू नहीं किए गए।'),
  rules: ([
    ['Saturn in a Libra navamsha aspected by Jupiter, Saturn and Rahu in the 12th and Saturn retrograde: 13.', 'शनि तुला के नवांश में हो, उस पर गुरु की दृष्टि हो तथा शनि, राहु बारहवें में हों और शनि वक्री हो: 13 वर्ष।'],
    ['Saturn in a Virgo navamsha aspected by Mercury, four or five of Rahu, Sun, Mars, Mercury, Saturn in the 8th, and Mars–Rahu or Saturn–Rahu in the 12th: 14.', 'शनि कन्या के नवांश में बुध से दृष्ट हो, राहु, सूर्य, मंगल, बुध, शनि में से चार या पाँच अष्टम में हों एवं मंगल-राहु या शनि-राहु बारहवें में हों: 14 वर्ष।'],
    ['Saturn in a Leo navamsha aspected by Rahu, the Moon in the 4th and the Sun in the 6th: 15.', 'शनि सिंह के नवांश में राहु से दृष्ट हो तथा चौथे में चंद्रमा और छठे में सूर्य हो: 15 वर्ष।'],
    ['Saturn in the 6th or 11th or the Sun in the 9th, Jupiter and Venus not in kendras, and Saturn in a Cancer navamsha aspected by Ketu: 16.', '6 या 11वें भाव में शनि या 9वें में रवि हो और गुरु, शुक्र केंद्र में न हों तथा शनि कर्क के नवांश में केतु से दृष्ट हो: 16 वर्ष।'],
    ['Saturn in a Gemini navamsha aspected by the lagna lord, with the Sun in Scorpio or Aquarius, Saturn in Aries and Jupiter in Capricorn (or Sun and Saturn in Cancer or Aquarius and Jupiter, Venus in Aries): 17.', 'शनि मिथुन के नवांश में लग्नेश से दृष्ट, सूर्य वृश्चिक या कुंभ में, शनि मेष में और गुरु मकर में हो (अथवा कर्क या कुंभ में सूर्य, शनि और मेष में गुरु, शुक्र): 17 वर्ष।'],
    ['The lagna lord in the 8th and 8th lord in the lagna, Saturn, Sun and Moon together in the 6th, a malefic-aspected Moon in 6, 8, 12: 18 to 20.', 'लग्नेश अष्टम में, अष्टमेश लग्न में, छठे में शनि, सूर्य और चंद्रमा एकत्र एवं पापदृष्ट चंद्रमा 6, 8, 12 में: 18 से 20 वर्ष।'],
    ['Scorpio lagna with the Sun and Jupiter in it, the 8th lord in a kendra, the Moon and Rahu in the 7th or 8th, an empty 8th, the 8th, 2nd and 9th lords together and the lagna lord in the 8th: 22 or 24.', 'लग्न में वृश्चिक राशि और उसमें सूर्य, गुरु, अष्टमेश केंद्र में, चंद्रमा और राहु 7, 8 में, अष्टम ग्रहशून्य, अष्टमेश, द्वितीयेश और नवमेश एक साथ तथा लग्नेश अष्टम में: 22 या 24 वर्ष।'],
    ['Saturn in a dual sign in the lagna with weak 12th and 8th lords: 25.', 'शनि द्विस्वभाव राशिगत होकर लग्न में हो और द्वादशेश तथा अष्टमेश निर्बल हों: 25 वर्ष।'],
    ['A weak lagna lord, the 8th lord in the 2nd or 3rd, lagna and 8th lords in kendras and no other benefic in a kendra: 30 or 32.', 'लग्नेश निर्बल, अष्टमेश द्वितीय या तृतीय में, लग्नेश-अष्टमेश केंद्रवर्ती और केंद्र में और शुभग्रह नहीं: 30 या 32 वर्ष।'],
    ['Jupiter and Venus in kendras, the lagna lord with a malefic in an apoklima, and a twilight birth: 36.', 'गुरु और शुक्र केंद्र में, लग्नेश किसी पापग्रह के साथ आपोक्लिम में और जन्म संध्या समय का: 36 वर्ष।'],
    ['The 8th lord in a fixed sign in a kendra with a malefic aspect on the 8th, or the 8th lord in the lagna with no benefic in the 8th and an own-sign benefic aspecting it: 40.', 'अष्टमेश स्थिर राशि में केंद्र में और अष्टम पापदृष्ट, अष्टमेश लग्न में, अष्टम में शुभग्रह नहीं एवं स्वक्षेत्री शुभग्रह की दृष्टि अष्टम पर: 40 वर्ष।'],
    ['The 8th lord with Mars in the lagna, or in a fixed sign in the 1st, 8th or 12th: 42.', 'अष्टमेश लग्न में मंगल के साथ अथवा स्थिर राशि में 1, 8, 12 में से किसी स्थान में: 42 वर्ष।'],
    ['A dual-sign lagna, Jupiter in a kendra and Saturn in the 10th, the Sun and Venus in Capricorn in the 3rd or 6th and the 8th lord in a kendra: 44.', 'लग्न द्विस्वभाव, बृहस्पति केंद्र में और शनि दसवें में, सूर्य और शुक्र मकर राशि में 3, 6ठे स्थान में और अष्टमेश केंद्र में: 44 वर्ष।'],
    ['The Moon-sign lord with a malefic in the 8th and the lagna lord with a malefic in the 6th: 45.', 'जन्मराशीश पापग्रह के साथ अष्टम में और लग्नेश पापग्रह के साथ छठे में: 45 वर्ष।'],
    ['All malefics in kendras: 47.', 'सभी पापग्रह केंद्र में: 47 वर्ष।'],
    ['Mercury in the 4th or 10th, the Moon in the 8th or 12th and Jupiter and Venus together anywhere: 50.', 'बुध चौथे या दसवें में, चंद्र अष्टम या द्वादश में और बृहस्पति, शुक्र किसी भी स्थान में एकत्र: 50 वर्ष।'],
    ['Pisces lagna with Saturn and others in it, the Moon in the 8th or 12th, Venus and Jupiter exalted and the 12th and 8th lords exalted: 55.', 'लग्न मीन और उसमें शनि अन्य ग्रहों के साथ, चंद्रमा 8, 12 में, शुक्र और गुरु उच्च के एवं द्वादशेश और अष्टमेश उच्च के: 55 वर्ष।'],
    ['The 3rd lord with Jupiter in the lagna, a malefic in Aquarius in a kendra, the 8th lord in the lagna, the lagna lord in the 12th and malefics in the 8th; the Sun with an enemy and Mars in the lagna, the lagna lord with malefics in 6, 8, 12 and no benefic in the 8th: 60.', 'तृतीयेश गुरु के साथ लग्न में, कोई पापग्रह कुंभ का होकर केंद्र में, अष्टमेश लग्न में, लग्नेश द्वादश में, अष्टम में पापग्रह; सूर्य शत्रुग्रह और मंगल के साथ लग्न में, लग्नेश पापग्रह के साथ 6, 8, 12 में और अष्टम शुभरहित: 60 वर्ष।'],
    ['A debilitated Saturn in a kendra or trikona and the Sun with a benefic in a kendra: 65.', 'नीच का शनि केंद्र या त्रिकोण में और रवि शुभग्रह के साथ 1, 4, 7, 10 में: 65 वर्ष।'],
    ['Mars in the 5th, the Sun in the 7th and Saturn debilitated: 70.', 'मंगल पाँचवें, सूर्य सातवें और शनि नीच राशि का: 70 वर्ष।'],
  ] as [string, string][]).map(([en, hi], i) => ({ id: `ay${i + 1}`, text: b(en, hi), tone: 'mixed' as const })),
}

const EIGHTH_LORD_IN: Bi[] = [
  b('Patient, long ailments, wealth through the ruler, given to unworthy deeds, unhappy.', 'सहनशील, दीर्घरोगी, राजा के द्वारा धन प्राप्त करने वाला, अशुभ कर्मरत और दुःखी।'),
  b('Short-lived, surrounded by enemies, of low deeds, proud, meets sorrow.', 'अल्पायु, शत्रुओं से युत, नीचकर्मरत, अभिमानी और दुःख प्राप्त करने वाला।'),
  b('Opposes kin, without siblings, frail, sickly, little happiness, a defect of limb.', 'बंधुविरोधी, सहोदररहित, दुर्बल, रोगी, अल्पसुखी और विकलांगी।'),
  b('At odds with the father, takes the father\'s wealth unjustly, troubles the father, clever, talkative, fierce.', 'पिता से शत्रुता करने वाला, अन्याय से पिता के धन का हरण करने वाला, पिता के लिए कष्ट देने वाला, चालाक, वावदूक और उग्र प्रकृतिवाला।'),
  b('Without sons or few children, always troubled by children, intelligent.', 'सुतहीन, अल्प संततिवाला, संतान के द्वारा सर्वदा कष्ट पाने वाला और मेधावी।'),
  b('Sickly, unhappy, sees many ups and downs, harmed by enemies and may die through them, distressed.', 'रोगी, दुःखी, जीवन में अनेक उतार-चढ़ाव देखने वाला, शत्रुओं से पीड़ा प्राप्त करने वाला तथा उनके द्वारा मृत्यु को प्राप्त होने वाला और संतप्त।'),
  b('Husband of a wife of a bad family, abdominal lumps, suffers, constant quarrels with the wife, little happiness.', 'दुष्ट कुलोत्पन्न स्त्री का पति, गुल्मरोगी, कष्ट पाने वाला, स्त्री के साथ निरंतर कलह से दुःखी और अल्पसुखी।'),
  b('In business, healthy, free of disease, leader of low people, of low deeds, chief of rogues.', 'व्यवसायी, नीरोग, व्याधिरहित, नीचों का नेता, नीचकर्मरत और धूर्तों का सरदार।'),
  b('Sinful, low, turned from dharma, lives alone; a debilitated 8th lord here is harsher; ill-favoured.', 'पापी, नीच, धर्मविमुख, अकेला रहने वाला; नीच अष्टमेश होने से और भी अशुभ; कुरूप।'),
  b('Of low deeds, serves the ruler, lazy, cruel, low, harmful to the mother.', 'नीचकर्मरत, राजा की सेवा करने वाला, आलसी, क्रूर प्रकृति, नीच और मातृघातक।'),
  b('Unhappy in childhood but happy in middle and later life, long-lived, of good deeds; a malefic 8th lord here gives a short life, low deeds, violence and sorrow.', 'बाल्यावस्था में दुःखी, पर अंतिम तथा मध्यावस्था में सुखी, दीर्घायु, सत्कार्यरत; पापग्रह अष्टमेश ग्यारहवें में हो तो अल्पायु, नीचकर्मरत, हिंसक और दुःखी।'),
  b('A cruel 8th lord here: base, a thief, crooked, hunched, sickly, unhappy, many troubles.', 'बारहवें भाव में अष्टमेश क्रूरग्रह हो तो निकृष्ट, चोर, शठ, कुब्जक, रोगी, दुःखी और अनेक प्रकार के कष्ट पाने वाला।'),
]

export const EIGHTH_LORD: BjTopic = {
  id: 'eighth-lord',
  part: 'life',
  title: b('The 8th lord in the twelve houses', 'द्वादश भावों में अष्टमेश का फल'),
  pages: '472–473',
  rules: [
    ...EIGHTH_LORD_IN.map((text, i) => ({ id: `el${i + 1}`, text: b(`In the ${ord(i + 1)}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), tone: (i === 7 || i === 10 ? 'mixed' : 'bad') as BjRule['tone'], test: (x: RCtx) => x.lordIn(8) === i + 1 })),
    r('el13', 'The 8th lord in the lagna and the lagna lord in the 8th, with malefics in or aspecting the 12th, 2nd and 3rd: many ailments.', 'अष्टमेश लग्न में और लग्नेश अष्टम में हो तथा द्वादश, द्वितीय और तृतीय स्थानों पर पापग्रहों की दृष्टि हो या पापग्रह इन स्थानों में हों तो नाना व्याधियाँ।', (x) => x.lordIn(8) === 1 && x.lordIn(1) === 8 && [12, 2, 3].every((h) => x.touchedH(h, x.malefics)), 'bad'),
  ],
}

