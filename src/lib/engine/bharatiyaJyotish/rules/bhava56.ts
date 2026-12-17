// ─────────────────────────────────────────────────────────────
//  rules/bhava56.ts — chapter 3, book pages 442–454:
//  the 5th house (intellect, memory, special learning, children,
//  their number, the 5th lord) and the 6th house (enemies,
//  quarrels with family, disease, the 6th lord).
// ─────────────────────────────────────────────────────────────

import { SIGN_LORD, bi, type Bi, type BjGraha } from '../common'
import type { Rashi } from '@/types/astrology'
import { EXALT_DEGREE, EXALT_SIGN } from '../planets'
import { DUSTHANA, KENDRA, partialAspect, type BjRule, type BjTopic, type RCtx } from './ctx'

const b = bi
const r = (id: string, en: string, hi: string, test?: (x: RCtx) => boolean, tone: BjRule['tone'] = 'good'): BjRule => ({ id, text: b(en, hi), tone, test })
const GOOD6 = [1, 4, 5, 7, 9, 10]
const ord = (i: number) => `${i}${['st', 'nd', 'rd'][i - 1] ?? 'th'}`

export const INTELLECT: BjTopic = {
  id: 'intellect',
  part: 'bhava',
  title: b('The 5th house: intellect, memory and special learning', 'पंचम भाव: बुद्धि, स्मरण-शक्ति और विशेष विद्या'),
  pages: '442–444',
  rules: [
    r('in1', 'The 5th lord joined or aspected by Mercury or Venus: sensible, intelligent and learned.', 'पंचम स्थान का स्वामी बुध, शुक्र से युत या दृष्ट हो तो समझदार, बुद्धिमान और विद्वान।', (x) => x.touched(x.lord(5), ['Me', 'Ve'])),
    r('in2', 'The 5th lord hemmed by benefics.', 'पंचमेश शुभग्रहों से घिरा हो।', (x) => x.hemmedBen(x.lord(5))),
    r('in3', 'Mercury exalted.', 'बुध उच्च का हो।', (x) => x.exalted('Me')),
    r('in4', 'Mercury in the 5th.', 'बुध पंचम स्थान में हो।', (x) => x.inH('Me', 5)),
    r('in5', 'The lord of the 5th lord\'s navamsha in a kendra, aspected by benefics.', 'पंचमेश जिस नवांश में हो उसका स्वामी केंद्रगत हो और शुभग्रहों से दृष्ट हो।', (x) => { const n = x.d9(x.lord(5)); if (!n) return false; const l = SIGN_LORD[n]; return x.inH(l, ...KENDRA) && x.benefics.some((g) => x.aspectsP(g, l)) }),
    r('in6', 'The lord of the house the 5th lord sits in aspected by a benefic, or hemmed by benefics: a subtle mind.', 'पंचमेश जिस स्थान में हो उस स्थान के स्वामी पर शुभग्रह की दृष्टि हो अथवा दोनों तरफ़ शुभग्रह बैठे हों तो सूक्ष्म बुद्धिवाला।', (x) => { const d = SIGN_LORD[x.s(x.lord(5))]; return x.benefics.some((g) => x.aspectsP(g, d)) || x.hemmedBen(d) }),
    r('in7', 'The lagna lord debilitated or with malefics: the intellect is not good.', 'लग्नेश नीच या पापयुक्त हो तो बुद्धि अच्छी नहीं।', (x) => x.debil(x.lord(1)) || x.malefics.some((g) => x.conj(g, x.lord(1))), 'bad'),
    r('in8', 'Saturn and Rahu in the 5th without benefic aspect, malefics aspecting the 5th lord and Mercury in the 12th: a poor memory.', 'पंचम में शनि और राहु हों और शुभग्रहों की पंचम पर दृष्टि न हो, पंचमेश पर पापग्रहों की दृष्टि हो और बुध द्वादश में हो तो स्मरण-शक्ति अच्छी नहीं।', (x) => x.inH('Sa', 5) && x.inH('Ra', 5) && !x.aspectors(5).some(x.isBen) && x.malefics.some((g) => x.aspectsP(g, x.lord(5))) && x.inH('Me', 12), 'bad'),
    r('in9', 'The 5th lord or the 5th joined or aspected by benefics, and the lord of the 5th from Jupiter in houses 1, 4, 5, 7, 9, 10: a sharp memory.', 'पंचमेश शुभ युत या दृष्ट हो अथवा पंचम स्थान शुभयुत या दृष्ट हो और बृहस्पति से पंचम स्थान का स्वामी 1, 4, 5, 7, 9, 10 स्थानों में हो तो स्मरण-शक्ति तीक्ष्ण।', (x) => (x.touched(x.lord(5), x.benefics) || x.touchedH(5, x.benefics)) && GOOD6.includes(x.h(x.lord(x.from(x.h('Ju'), 5))))),
    r('in10', 'Jupiter in houses 1, 4, 5, 7, 9, 10, Mercury in the 5th and a strong lagna lord in those houses: intelligent.', 'गुरु 1, 4, 5, 7, 9, 10 में हो, बुध पंचम में हो, लग्नेश बलवान होकर 1, 4, 5, 7, 9, 10 में हो तो बुद्धिमान।', (x) => x.inH('Ju', ...GOOD6) && x.inH('Me', 5) && x.strong(x.lord(1)) && GOOD6.includes(x.lordIn(1))),
    r('in11', 'The 5th lord in a kendra: a very strong memory.', 'पंचमेश 1, 4, 7, 10 में हो तो स्मरण-शक्ति अत्यंत प्रबल।', (x) => KENDRA.includes(x.lordIn(5))),
    r('ed1', 'The 10th lord in the lagna, or the 11th lord in the 11th: a poet.', 'दसवें भाव का स्वामी लग्न में या ग्यारहवें का स्वामी ग्यारहवें में हो तो कवि।', (x) => x.lordIn(10) === 1 || x.lordIn(11) === 11),
    r('ed2', 'The 5th lord in its own, a friend\'s or exaltation sign and strong in houses 1, 4, 5, 7, 9, 10, or in the 10th or 11th: a Sanskrit scholar.', 'स्वगृही, बलवान, मित्रगृही या उच्च राशि का पंचमेश 1, 4, 5, 7, 9, 10 में हो या पंचमेश दसवें अथवा ग्यारहवें में हो तो संस्कृतज्ञ विद्वान।', (x) => (x.strong(x.lord(5)) && GOOD6.includes(x.lordIn(5))) || [10, 11].includes(x.lordIn(5))),
    r('ed3', 'Astrologer: Mercury with Venus in the 2nd or 3rd; Mercury in houses 1, 4, 5, 7, 9, 10; Jupiter in Cancer in the 2nd; Jupiter in those houses; the Sun or Mars as 2nd lord aspected by Jupiter or Venus; Jupiter in its own navamsha; or Mercury or Jupiter in the 5th of the karakamsha.', 'फलित ज्योतिष का जानकार: बुध-शुक्र का योग द्वितीय, तृतीय में; बुध 1, 4, 5, 7, 9, 10 में; कर्क का गुरु धन स्थान में; गुरु 1, 4, 5, 7, 9, 10 में; धनेश सूर्य या मंगल हो और गुरु या शुक्र से दृष्ट; गुरु स्वराशि के नवांश में; एवं कारकांश कुंडली में पाँचवें भाव में बुध या गुरु।', (x) => (x.conj('Me', 'Ve') && x.inH('Me', 2, 3)) || (at(x, 'Ju', 4) && x.inH('Ju', 2)) || (['Su', 'Ma'].includes(x.lord(2)) && (x.aspectsP('Ju', x.lord(2)) || x.aspectsP('Ve', x.lord(2)))) || x.ownD9('Ju')),
    r('ed4', 'Mathematician: Ketu and Jupiter in the 2nd, 3rd and 5th from the karakamsha; the Moon with Mars in the 2nd aspected by Mercury; the 2nd lord exalted; Jupiter in the lagna and Saturn in the 8th; Venus exalted with Mercury as or in the 2nd; Mars in the 2nd aspected by a benefic; or Mercury or Jupiter in the 4th or 5th of the karakamsha. Such a person becomes an astrologer, accountant, engineer, overseer, munim, treasurer, revenue officer or surveyor.', 'गणितज्ञ: कारकांश लग्न से द्वितीय, तृतीय और पंचम में केतु और गुरु; धनस्थान में चंद्र और मंगल का योग बुध से दृष्ट; धनेश अपनी उच्च राशि में; गुरु लग्न और शनि आठवें में; शुक्र उच्च और बुध धनेश या धन भाव में; द्वितीय में शुभग्रह से दृष्ट मंगल; एवं कारकांश कुंडली में 4, 5 में बुध या गुरु। ऐसा व्यक्ति ज्योतिषी, अकाउंटेंट, इंजीनियर, ओवरसीयर, मुनीम, ख़ज़ांची, रेवेन्यू अफ़सर एवं पैमाइश करने वाला।', (x) => (x.inH('Mo', 2) && x.inH('Ma', 2) && x.aspects('Me', 2)) || x.exalted(x.lord(2)) || (x.inH('Ju', 1) && x.inH('Sa', 8)) || (x.inH('Ma', 2) && x.benefics.some((g) => x.aspectsP(g, 'Ma')))),
    r('ed5', 'Two or three of Mars, Venus, Saturn and Rahu in the 5th from the Sun, the Moon in the lagna and the 5th and its lord joined or aspected by malefics: knows English (a foreign tongue).', 'रवि से पंचम में मंगल, शुक्र, शनि और राहु — इन चारों में से कोई दो या तीन ग्रह हों, लग्न में चंद्रमा हो, पंचम भाव और पंचमेश पापग्रह से युक्त या दृष्ट हो तो अंग्रेज़ी भाषा का जानकार।', (x) => (['Ma', 'Ve', 'Sa', 'Ra'] as BjGraha[]).filter((g) => x.rel('Su', g) === 5).length >= 2 && x.inH('Mo', 1) && x.touchedH(5, x.malefics)),
    r('ed6', 'Jupiter 7th from Saturn, or Saturn and Jupiter in a 5–9 relation, or in Aries, Libra, Gemini, Aquarius or Leo, or Saturn and Jupiter in houses 1-7, 2-8, 3-9 or 5-11: lawyer, barrister, professor or judge.', 'शनि से गुरु सातवें में हो या शनि-गुरु का नवम-पंचम का संबंध हो या ये ग्रह मेष, तुला, मिथुन, कुंभ और सिंह राशि के हों अथवा शनि-गुरु 1-7, 2-8, 3-9, 5-11 में हों तो वकील, बैरिस्टर, प्रोफ़ेसर एवं न्यायाधीश।', (x) => [7, 5, 9].includes(x.rel('Sa', 'Ju')) || (x.inS('Sa', 1, 3, 5, 7, 11) && x.inS('Ju', 1, 3, 5, 7, 11))),
    r('ed7', 'The Moon and Jupiter with a malefic in the 5th of the karakamsha: writes new books.', 'कारकांश कुंडली में पाँचवें भाव में पापग्रह से युत चंद्र, गुरु हों तो नवीन ग्रंथ लिखने वाला।', (x) => { const k = x.karakamsha; if (!k) return false; const k5 = (((k + 4 - 1) % 12) + 1) as Rashi; return x.d9('Mo') === k5 && x.d9('Ju') === k5 && x.malefics.some((g) => x.d9(g) === k5) }),
  ],
}

function at(x: RCtx, g: BjGraha, s: number) {
  return x.inS(g, s as 1)
}

const RAYS: Record<string, number> = { Su: 10, Mo: 9, Ma: 5, Me: 5, Ju: 7, Ve: 8, Sa: 5 }

/** Rays of a planet: full at its exaltation point, nil at its debilitation. */
function raysOf(x: RCtx, g: BjGraha): number | null {
  const max = RAYS[g]
  if (!max) return null
  const lon = (x.s(g) - 1) * 30 + x.deg(g)
  const ex = (EXALT_SIGN[g] - 1) * 30 + (EXALT_DEGREE[g] ?? 15)
  const deb = (ex + 180) % 360
  let d = Math.abs(lon - deb) % 360
  if (d > 180) d = 360 - d
  return Math.round((max * d) / 180)
}

export const CHILDREN: BjTopic = {
  id: 'children',
  part: 'bhava',
  title: b('Children', 'सन्तान विचार'),
  pages: '444–450',
  intro: b('Children are judged from the 5th from the lagna and from the natal Moon. Jupiter is the karaka of children.', 'संतान का विचार जन्मकुंडली में पंचम स्थान और जन्मस्थ चंद्रमा के पंचम स्थान से होता है। बृहस्पति संतानकारक ग्रह है।'),
  notes: [
    b('Number of children: as many as the planets in the 5th and aspecting it; male planets give sons, female ones daughters. Or as many as the rays of the 5th lord (Sun 10, Moon 9, Mars 5, Mercury 5, Jupiter 7, Venus 8, Saturn 5 at exaltation). Or add the sign numbers of Jupiter, the Moon and the Sun. Or count the signs from the 5th (or its lord) to the sign of Venus or the Moon.', 'संतान-संख्या: पंचम में जितने ग्रह हों और इस स्थान पर जितने ग्रहों की दृष्टि हो उतनी; पुरुषग्रहों से पुत्र और स्त्रीग्रहों से कन्या। पंचमेश की किरण-संख्या के समान (उच्च में सूर्य 10, चंद्र 9, भौम 5, बुध 5, गुरु 7, शुक्र 8, शनि 5 किरणें)। गुरु, चंद्र और सूर्य के स्पष्ट राश्यादि जोड़ने पर जितनी राशिसंख्या। पंचम भाव या पंचमेश से शुक्र या चंद्रमा जिस राशि में हों उस राशि पर्यंत की संख्या।'),
    b('Childlessness in a woman\'s chart: the Sun in the lagna and Saturn in the 7th; the Sun and Saturn in the 7th and the Moon in the 10th, unaspected by Jupiter; the 6th lord, Sun and Saturn in the 6th and the Moon in the 7th unaspected by Mercury; Saturn and Mars in the 6th and 4th.', 'स्त्री की कुंडली में संतान का अभाव: सूर्य लग्न में और शनि सप्तम में; सूर्य और शनि सप्तम में, चंद्रमा दसवें में और बृहस्पति से दोनों ग्रह अदृष्ट; षष्ठेश, रवि और शनि षष्ठ में और चंद्रमा सप्तम में बुध से अदृष्ट; शनि, मंगल छठे और चौथे में।'),
  ],
  rules: [
    r('cy1', 'The 5th, its lord and Jupiter joined or aspected by benefics: children.', 'पंचम भाव, पंचमाधिपति और बृहस्पति शुभग्रह द्वारा दृष्ट अथवा युत रहने से संतानयोग।', (x) => x.touchedH(5, x.benefics) && x.touched(x.lord(5), x.benefics) && x.touched('Ju', x.benefics)),
    r('cy2', 'The lagna lord in the 5th and a strong Jupiter.', 'लग्नेश पाँचवें भाव में हो और बृहस्पति बलवान हो तो संतानयोग।', (x) => x.lordIn(1) === 5 && x.strong('Ju')),
    r('cy3', 'A strong Jupiter aspected by the lagna lord: a strong yoga for children.', 'बलवान बृहस्पति लग्नेश द्वारा देखा जाता हो तो प्रबल संतानयोग।', (x) => x.strong('Ju') && x.aspectsP(x.lord(1), 'Ju')),
    r('cy4', 'A quarter, half or three-quarter aspect of Mars and Venus on the 5th is needed.', 'संतान स्थान पर मंगल और शुक्र की एक पाद, द्विपाद या त्रिपाद दृष्टि आवश्यक है।', (x) => partialAspect(x, 'Ma', 5) && partialAspect(x, 'Ve', 5)),
    r('cy5', 'Benefic lords of kendras and trikonas, one of them in the 5th, and the 5th lord not in the 6th, 8th or 12th nor with malefics, combust or in an enemy sign: happiness from children.', 'केंद्र-त्रिकोणाधिपति शुभग्रह हों और उनमें से पंचम में कोई ग्रह अवश्य हो तथा पंचमेश 6, 8, 12 में न हो, पापयुक्त, अस्त एवं शत्रुराशिगत न हो तो संतान-सुख।', (x) => !DUSTHANA.includes(x.lordIn(5)) && !x.combust(x.lord(5)) && !x.enemySign(x.lord(5)) && x.occ(5).some(x.isBen)),
    r('cy6', 'Taurus, Cancer or Libra on the 5th, with Venus or the Moon in or aspecting it: many sons.', 'पंचम स्थान में वृष, कर्क और तुला में से कोई राशि हो, पंचम में शुक्र या चंद्रमा हो अथवा इनकी दृष्टि पंचम पर हो तो बहुपुत्र योग।', (x) => [2, 4, 7].includes(x.signOf(5)) && x.touchedH(5, ['Ve', 'Mo'])),
    r('cy7', 'A benefic in the 5th from the lagna or the Moon, or the 5th aspected by benefics or its lord.', 'लग्न या चंद्रमा से पंचम में शुभग्रह हो, पंचम स्थान शुभग्रहों से दृष्ट हो या पंचमेश से दृष्ट हो तो संतान योग।', (x) => x.occ(5).some(x.isBen) || x.benefics.some((g) => x.rel('Mo', g) === 5) || x.aspectors(5).some(x.isBen) || x.aspects(x.lord(5), 5)),
    r('cy8', 'The lagna and 5th lords together or in mutual aspect, or both in own, friend\'s or exaltation signs: a strong yoga for children.', 'लग्नेश, पंचमेश एक साथ हों या परस्पर दृष्ट हों अथवा दोनों स्वगृही, मित्रगृही या उच्च के हों तो प्रबल संतानयोग।', (x) => x.assoc(x.lord(1), x.lord(5)) || (x.strong(x.lord(1)) && x.strong(x.lord(5)))),
    r('cy9', 'The lagna and 5th lords with a benefic in a kendra and a strong 2nd lord.', 'लग्नेश, पंचमेश शुभग्रह के साथ होकर केंद्रगत हों और द्वितीयेश बली हो तो संतानयोग।', (x) => KENDRA.includes(x.lordIn(1)) && KENDRA.includes(x.lordIn(5)) && x.strong(x.lord(2))),
    r('cy10', 'The lagna and 9th lords both in the 7th, or the 2nd lord in the lagna.', 'लग्नेश और नवमेश दोनों सप्तमस्थ हों अथवा द्वितीयेश लग्नस्थ हो तो संतानयोग।', (x) => (x.lordIn(1) === 7 && x.lordIn(9) === 7) || x.lordIn(2) === 1),
    r('cy11', 'The lord of the 5th lord\'s navamsha joined and aspected by benefics; or the lagna and 5th lords in kendras with or aspected by benefics.', 'पंचमेश के नवांश का स्वामी शुभग्रह से युत और दृष्ट हो; लग्नेश और पंचमेश 1, 4, 7, 10 में शुभग्रह से युत या दृष्ट हों तो संतानयोग।', (x) => KENDRA.includes(x.lordIn(1)) && KENDRA.includes(x.lordIn(5)) && x.touched(x.lord(5), x.benefics)),
    r('cy12', 'A strong 5th lord and Jupiter, the lagna lord in the 5th, and the lord of the 7th lord\'s navamsha aspected by the lagna, 2nd and 9th lords.', 'पंचमेश और गुरु बलवान हों तथा लग्नेश पंचम में हो, सप्तमेश के नवांश का स्वामी लग्नेश तथा धनेश और नवमेश — इन तीनों से दृष्ट हो तो संतानप्राप्ति का योग।', (x) => x.strong(x.lord(5)) && x.strong('Ju') && x.lordIn(1) === 5),
    r('cy13', 'Even signs on the 5th and their navamshas joined by Saturn, Mercury, Venus or the Moon: more daughters; odd signs and their navamsha lords aspected by Mars, Saturn and Venus (as printed): more sons.', 'पंचम में 2, 4, 6, 8, 10, 12 राशियाँ और इन्हीं राशियों के नवांश शनि, बुध, शुक्र या चंद्रमा से युत हों तो कन्याएँ अधिक; पंचम में 1, 3, 5, 7, 9, 11 राशियाँ तथा इन राशियों के नवांशाधिपति मंगल, शनि और शुक्र से दृष्ट हों तो पुत्र अधिक।', (x) => x.signOf(5) % 2 === 0 && x.occ(5).some((g) => ['Sa', 'Me', 'Ve', 'Mo'].includes(g)), 'mixed'),
    r('cy14', 'The 5th lord in the 2nd or 8th: more daughters.', 'पंचमेश धन में अथवा आठवें भाव में गया हो तो कन्याएँ अधिक।', (x) => [2, 8].includes(x.lordIn(5)), 'mixed'),
    r('cy15', 'Mercury, Venus or the Moon in the 11th: more daughters.', 'ग्यारहवें भाव में बुध, शुक्र या चंद्रमा — इन तीनों में से एक भी ग्रह गया हो तो कन्याएँ अधिक।', (x) => x.inH('Me', 11) || x.inH('Ve', 11) || x.inH('Mo', 11), 'mixed'),
    r('cy16', 'Mercury, the Moon or Venus in the 5th: more daughters.', 'बुध, चंद्र और शुक्र — इन तीनों ग्रहों में से एक भी ग्रह पाँचवें भाव में हो तो कन्याएँ अधिक।', (x) => x.inH('Me', 5) || x.inH('Mo', 5) || x.inH('Ve', 5), 'mixed'),
    r('cy17', 'Ketu in the 5th in Aries, Taurus or Cancer: children come.', 'पंचम भाव में मेष, वृष और कर्क राशि में केतु गया हो तो संतान की प्राप्ति।', (x) => x.inH('Ke', 5) && x.inS('Ke', 1, 2, 4)),
    r('cp1', 'Obstruction: the 3rd lord and the Moon in houses 1, 4, 7, 10 (5, 9 as read): no children.', 'संतान प्रतिबंधक: तृतीयेश और चंद्रमा 1, 4, 7, 10, 5, 9 स्थानों में हों तो संतान नहीं।', (x) => [1, 4, 7, 10].includes(x.lordIn(3)) && x.inH('Mo', 1, 4, 7, 10), 'bad'),
    r('cp2', 'Saturn in Leo with Mars in the 5th and the 5th lord in the 6th: no children.', 'सिंह राशि में गए हुए शनि, मंगल पंचम भाव में स्थित हों और पंचमेश छठे भाव में गया हो तो संतान नहीं।', (x) => x.inS('Sa', 5) && x.inH('Sa', 5) && x.inH('Ma', 5) && x.lordIn(5) === 6, 'bad'),
    r('cp3', 'Mercury and the lagna lord both in kendras other than the lagna: lack of children.', 'बुध और लग्नेश दोनों लग्न के बिना अन्य केंद्र स्थानों में हों तो संतान का अभाव।', (x) => x.inH('Me', 4, 7, 10) && [4, 7, 10].includes(x.lordIn(1)), 'bad'),
    r('cp4', 'Malefics in the 5th, 8th and 12th: the line ends. The Moon with Jupiter in the lagna and Saturn or Mars in the 7th: lack of children.', '5, 8, 12 वें भाव में पापग्रह गए हों तो वंशविच्छेदक योग। लग्न में चंद्रमा, गुरु का योग हो तथा सातवें भाव में शनि या मंगल हो तो संतान का अभावसूचक योग।', (x) => [5, 8, 12].every((h) => x.occ(h).some(x.isMal)) || (x.inH('Mo', 1) && x.inH('Ju', 1) && (x.inH('Sa', 7) || x.inH('Ma', 7))), 'bad'),
    r('cp5', 'The Moon in the 5th and all malefics in the 8th and 12th; or Mercury and Venus in the 7th, malefics in the 4th and Jupiter in the 5th: children obstructed.', 'पाँचवें भाव में चंद्रमा तथा 8, 12 वें भाव में संपूर्ण पापग्रह; सातवें भाव में बुध, शुक्र, चतुर्थ में पापग्रह और पंचम भाव में गुरु स्थित हो तो संतान-प्रतिबंधक योग।', (x) => (x.inH('Mo', 5) && x.malefics.filter((g) => g !== 'Mo').every((g) => x.inH(g, 8, 12))) || (x.inH('Me', 7) && x.inH('Ve', 7) && x.occ(4).some(x.isMal) && x.inH('Ju', 5)), 'bad'),
    r('cp6', 'A malefic in the lagna, the Moon in the 4th, the lagna lord in the 5th and a weak 5th lord: the line ends.', 'लग्न में पापग्रह, चतुर्थ में चंद्रमा, पंचम में लग्नेश स्थित हो और पंचमेश अल्पबली हो तो वंशविच्छेदक योग।', (x) => x.occ(1).some(x.isMal) && x.inH('Mo', 4) && x.lordIn(1) === 5 && x.weak(x.lord(5)), 'bad'),
    r('cp7', 'Venus in the 7th, the Moon in the 10th and three or four malefics in the 4th: children obstructed.', 'सातवें भाव में शुक्र, दसवें भाव में चंद्रमा और चतुर्थ भाव में तीन-चार पापग्रह स्थित हों तो संतान-प्रतिबंधक योग।', (x) => x.inH('Ve', 7) && x.inH('Mo', 10) && x.occ(4).filter(x.isMal).length >= 3, 'bad'),
    r('cp8', 'Mars in the lagna, Saturn in the 8th and the Sun in the 5th: the line ends.', 'लग्न में मंगल, आठवें में शनि और पाँचवें भाव में सूर्य हो तो वंशनाशक योग।', (x) => x.inH('Ma', 1) && x.inH('Sa', 8) && x.inH('Su', 5), 'bad'),
    r('cp9', 'Rahu, the Sun and Mars in the 5th: children obstructed.', 'राहु, रवि और मंगल — ये तीनों पंचम भाव में हों तो संतान-प्रतिबंधक योग।', (x) => x.inH('Ra', 5) && x.inH('Su', 5) && x.inH('Ma', 5), 'bad'),
    r('cp10', 'The 5th lord debilitated, the 9th lord in the lagna and Mercury and Ketu in the 5th: a son with difficulty.', 'पंचमेश नीच राशि में हो, नवमेश लग्न में और बुध, केतु पंचम भाव में गए हों तो कष्ट से पुत्र की प्राप्ति।', (x) => x.debil(x.lord(5)) && x.lordIn(9) === 1 && x.inH('Me', 5) && x.inH('Ke', 5), 'bad'),
    r('cp11', 'Lords of the 6th, 8th or 12th in the 5th, or the 5th lord in the 6th, 8th or 12th, debilitated or combust: lack of children, in a man\'s or woman\'s chart.', '6, 8, 12 भावों के स्वामी पंचम भाव में हों या पंचमेश 6, 8, 12 भावों में हो, पंचमेश नीच या अस्तगत हो तो पुरुष और स्त्री की कुंडली में संतान योग का अभाव।', (x) => [6, 8, 12].some((h) => x.lordIn(h) === 5 && x.lord(h) !== x.lord(5)) || (DUSTHANA.includes(x.lordIn(5)) && (x.debil(x.lord(5)) || x.combust(x.lord(5)))), 'bad'),
    r('cp12', 'Jupiter in Cancer, Sagittarius, Capricorn or Pisces in the 5th: usually no children.', '4, 9, 10, 12 इन राशियों का बृहस्पति पंचम भाव में हो तो प्रायः संतान का अभाव।', (x) => x.inH('Ju', 5) && x.inS('Ju', 4, 9, 10, 12), 'bad'),
    r('cp13', 'The 3rd lord in the 1st, 2nd, 3rd or 5th, unjoined and unaspected by benefics: lack of children.', 'तृतीयेश 1, 2, 3, 5 भावों में से किसी भाव में हो तथा शुभग्रह से युत और दृष्ट न हो तो संतान का अभाव।', (x) => [1, 2, 3, 5].includes(x.lordIn(3)) && !x.touched(x.lord(3), x.benefics), 'bad'),
    r('cp14', 'Weak 5th and 2nd lords and malefics aspecting the 5th: lack of children.', 'पंचमेश और द्वितीयेश निर्बल हों और पंचम स्थान पर पापग्रह की दृष्टि हो तो संतान का अभाव।', (x) => x.weak(x.lord(5)) && x.weak(x.lord(2)) && x.aspectors(5).some(x.isMal), 'bad'),
    r('cp15', 'The lagna, 7th and 5th lords and Jupiter all weak: lack of children.', 'लग्नेश, सप्तमेश, पंचमेश और गुरु निर्बल हों तो संतान का अभाव।', (x) => [x.lord(1), x.lord(7), x.lord(5), 'Ju' as BjGraha].every((g) => x.weak(g)), 'bad'),
    r('cp16', 'A malefic in the 5th, a debilitated 5th lord unaspected by benefics, Jupiter between two malefics, or malefics in the 6th, 8th or 12th from the 5th lord\'s sign: lack of children.', 'पंचम स्थान में पापग्रह हो और पंचमेश नीच हो तथा शुभग्रहों से अदृष्ट हो, बृहस्पति दो पापग्रहों के बीच में हो एवं पंचमेश जिस राशि में हो उससे 6, 8, 12 भावों में पापग्रहों के रहने से संतान का अभाव।', (x) => (x.occ(5).some(x.isMal) && x.debil(x.lord(5)) && !x.benefics.some((g) => x.aspectsP(g, x.lord(5)))) || x.hemmedMal('Ju'), 'bad'),
    r('cd1', 'Late children: the lagna, 5th and 9th lords with benefics (as printed) in the 6th, 8th or 12th.', 'विलंब से संतान: लग्नेश, पंचमेश और नवमेश ये तीनों ग्रह शुभग्रह से युत होकर 6, 8, 12 में गए हों।', (x) => [1, 5, 9].every((h) => DUSTHANA.includes(x.lordIn(h))), 'mixed'),
    r('cd2', 'All benefics in the 10th and all malefics in the 5th: obstruction, so children come late.', 'दशम भाव में सभी शुभग्रह और पंचम भाव में सभी पापग्रह हों तो संतान-प्रतिबंधक योग; अतः विलंब से संतान।', (x) => x.benefics.every((g) => x.inH(g, 10)) && x.malefics.every((g) => x.inH(g, 5)), 'mixed'),
    r('cd3', 'A malefic or Jupiter in the 4th or 5th and the Moon in the 8th: children at thirty.', 'पापग्रह अथवा गुरु चतुर्थ या पंचम भाव में गया हो और अष्टम भाव में चंद्रमा हो तो तीस वर्ष की आयु में संतान।', (x) => (x.occ(4).some(x.isMal) || x.occ(5).some(x.isMal) || x.inH('Ju', 4, 5)) && x.inH('Mo', 8), 'mixed'),
    r('cd4', 'A malefic sign rising with a malefic in it, a weak Sun and Mars in an even sign: children after thirty.', 'पापग्रह की राशि लग्न में पापग्रह युक्त हो, सूर्य निर्बल हो और मंगल सम राशि में हो तो तीस वर्ष की आयु के पश्चात संतान।', (x) => x.isMal(x.lord(1)) && x.occ(1).some(x.isMal) && x.weak('Su') && x.s('Ma') % 2 === 0, 'mixed'),
    r('cd5', 'The Moon in Cancer joined or aspected by a malefic and Saturn aspecting the Sun: a son in the 60th year. Rahu in the 11th: a son in old age.', 'कर्क राशि में गया हुआ चंद्रमा पापग्रह से युक्त व दृष्ट हो और सूर्य को शनि देखता हो तो 60वें वर्ष में पुत्र। ग्यारहवें भाव में राहु हो तो वृद्धावस्था में पुत्र।', (x) => (x.inS('Mo', 4) && x.touched('Mo', x.malefics) && x.aspectsP('Sa', 'Su')) || x.inH('Ra', 11), 'mixed'),
    r('cd6', 'Jupiter in the 5th and the 5th lord with Venus: a son at 32 or 33.', 'पंचम में गुरु हो और पंचमेश शुक्र से युक्त हो तो 32 या 33 वर्ष की अवस्था में पुत्र।', (x) => x.inH('Ju', 5) && (x.lord(5) === 'Ve' || x.conj(x.lord(5), 'Ve')), 'mixed'),
    r('cd7', 'The 5th lord and Jupiter in kendras: children at 36.', 'पंचमेश और गुरु 1, 4, 7, 10 स्थानों में हों तो 36 वर्ष की आयु में संतान।', (x) => KENDRA.includes(x.lordIn(5)) && x.inH('Ju', ...KENDRA), 'mixed'),
    r('cd8', 'Jupiter in the 9th and Venus 9th from Jupiter with the lagna lord: a son at 40.', 'नवम भाव में गुरु हो और गुरु से नौवें भाव में शुक्र लग्नेश से युत हो तो 40 वर्ष की अवस्था में पुत्र।', (x) => x.inH('Ju', 9) && x.rel('Ju', 'Ve') === 9 && (x.lord(1) === 'Ve' || x.conj('Ve', x.lord(1))), 'mixed'),
    r('cn1', 'The Moon in Libra or Taurus in the 5th or 9th: one son. Rahu or Ketu in the 5th: one son.', 'तुला तथा वृष राशि का चंद्रमा 5, 9 भावों में गया हो तो एक पुत्र। पंचम में राहु या केतु हो तो एक पुत्र।', (x) => (x.inS('Mo', 2, 7) && x.inH('Mo', 5, 9)) || x.inH('Ra', 5) || x.inH('Ke', 5), 'mixed'),
    r('cn2', 'The Sun in the 5th aspected by a benefic: three sons. The Moon in an odd sign in the 5th in Venus\'s varga, or the Moon with Venus: many sons.', 'पंचम में सूर्य शुभग्रह से दृष्ट हो तो तीन पुत्र। पंचम में विषम राशि का चंद्र शुक्र के वर्ग में हो या चंद्र, शुक्र से युत हो तो बहुपुत्र।', (x) => (x.inH('Su', 5) && x.benefics.some((g) => x.aspectsP(g, 'Su'))) || (x.inH('Mo', 5) && (x.s('Mo') % 2 === 1 || x.conj('Mo', 'Ve')))),
    r('cn3', 'Jupiter in the 5th, the Sun in its own sign and the 5th lord in the 5th: five children.', '5वें भाव में गुरु हो, रवि स्वक्षेत्री हो, पंचमेश पंचम में हो तो पाँच संतानें।', (x) => x.inH('Ju', 5) && x.own('Su') && x.lordIn(5) === 5),
    r('cn4', 'Saturn in Aquarius in the 5th: five sons; Saturn in Capricorn within 6°40\': three sons. In the 5th Mars gives 3 sons, Jupiter 5, the Sun and Mars 4, the Sun and Jupiter 6 children, Mars and Jupiter 8, the Sun, Mars and Jupiter 9; the Moon 3 daughters, Venus 5, Saturn 7.', 'कुंभ राशि का शनि पंचम भाव में गया हो तो 5 पुत्र; मकर राशि में 6 अंश 40 कला के भीतर का शनि हो तो 3 पुत्र। पंचम भाव में मंगल हो तो 3 पुत्र, गुरु हो तो 5 पुत्र, सूर्य-मंगल दोनों हों तो 4 पुत्र, सूर्य-गुरु हों तो 6 संतानें, मंगल-गुरु हों तो 8 संतानें एवं सूर्य, मंगल, गुरु तीनों हों तो 9 संतानें; चंद्रमा हो तो 3 कन्याएँ, शुक्र हो तो 5 कन्याएँ और शनि हो तो 7 कन्याएँ।', (x) => x.occ(5).some((g) => ['Sa', 'Ma', 'Ju', 'Su', 'Mo', 'Ve'].includes(g)), 'mixed'),
    r('cn5', 'Rahu in the lagna, Jupiter in the 5th and Saturn in the 9th: six sons; Saturn in the 9th and the 9th lord in the 5th: seven; Jupiter in the 5th and 9th, the 2nd lord in the 10th and a strong 5th lord, exalted with the lagna lord, Jupiter with a benefic: ten sons; the 2nd and 5th lords together in the 5th: six; Jupiter at deep exaltation, the 2nd lord with Rahu and the 9th lord in the 9th: nine sons. Saturn in the 5th: children through a second marriage.', 'लग्न में राहु, 5वें में गुरु और 9वें में शनि हो तो 6 पुत्र; 9वें में शनि और नवमेश पंचम में हो तो 7 पुत्र; गुरु 5, 9वें भाव में और धनेश 10वें भाव में तथा पंचमेश बलवान हो, उच्च राशि में गया हुआ पंचमेश लग्नेश से युत हो और गुरु शुभग्रह से युत हो तो 10 पुत्र; द्वितीयेश और पंचमेश का योग पंचम भाव में हो तो 6 पुत्र; परमोच्च राशि का गुरु हो, द्वितीयेश राहु से युत हो और नवमेश 9वें भाव में गया हो तो 9 पुत्र; 5वें भाव में शनि हो तो दूसरा विवाह करने से संतान।', (x) => (x.inH('Ra', 1) && x.inH('Ju', 5) && x.inH('Sa', 9)) || (x.inH('Sa', 9) && x.lordIn(9) === 5) || (x.lordIn(2) === 5 && x.lordIn(5) === 5) || x.inH('Sa', 5), 'mixed'),
    r('cn6', 'The Moon in Cancer in the 5th: few children. The 5th lord debilitated in the 6th, 8th or 12th with a malefic, or debilitated with Saturn: kakavandhya (one child only).', 'कर्क राशि का चंद्रमा पंचम भाव में गया हो तो अल्पसंतान योग। पंचमेश नीच का होकर 6, 8, 12 वें भाव में स्थित हो और पापग्रह से युत हो तो काकवंध्या योग; पंचमेश नीच का होकर शनि से युत हो तो भी काकवंध्या योग।', (x) => (x.inS('Mo', 4) && x.inH('Mo', 5)) || (x.debil(x.lord(5)) && ((DUSTHANA.includes(x.lordIn(5)) && x.malefics.some((g) => x.conj(g, x.lord(5)))) || x.conj(x.lord(5), 'Sa'))), 'bad'),
  ],
  derive: (x) => {
    const occ = x.occ(5).length
    const asp = x.aspectors(5).filter((g) => x.h(g) !== 5).length
    const rays = raysOf(x, x.lord(5))
    const sum = (x.s('Ju') + x.s('Mo') + x.s('Su')) % 12 || 12
    const out: Bi[] = [b(`In and aspecting the 5th: ${occ} + ${asp} planets.`, `पंचम में और पंचम पर दृष्टि: ${occ} + ${asp} ग्रह।`)]
    if (rays !== null) out.push(b(`Rays of the 5th lord: about ${rays}.`, `पंचमेश की किरणें: लगभग ${rays}।`))
    out.push(b(`Signs of Jupiter, the Moon and the Sun added: ${sum}.`, `गुरु, चंद्र और सूर्य की राशियों का योग: ${sum}।`))
    return out
  },
}

const FIFTH_LORD_IN: Bi[] = [
  b('Famous sons, learned in the shastras, skilled in music, does good deeds, learned, a thinker and clever.', 'प्रसिद्ध पुत्रवाला, शास्त्रज्ञ, संगीत-विशारद, सुकर्मरत, विद्वान, विचारक और चतुर।'),
  b('Without wealth, knows poetry, gets food with difficulty, without livelihood, cunning.', 'धनहीन, काव्यकला जानने वाला, कष्ट से भोजन प्राप्त करने वाला, आजीविका रहित और चालाक।'),
  b('Sweet-spoken, famous, has sons, a patron, knows statecraft.', 'मधुरभाषी, प्रसिद्ध, पुत्रवान, आश्रयदाता और नीतिज्ञ।'),
  b('Devoted to elders, serves the parents, grows the family, father of handsome children.', 'गुरुजन-भक्त, माता-पिता की सेवा करने वाला, कुटुंब को संवर्धित करने वाला और सुंदर संतान का पिता।'),
  b('Father of fine, well-behaved sons, rich, respected, clever, learned and honoured in society.', 'श्रेष्ठ सच्चरित्र पुत्रों का पिता, धनिक, लब्धप्रतिष्ठ, चतुर, विद्वान और समाजमान्य।'),
  b('Without sons, sickly, poor, fond of weapons, unhappy.', 'पुत्रहीन, रोगी, धनहीन, अस्त्रप्रिय और दुःखी।'),
  b('Husband of a beautiful, well-behaved, fertile, sweet-spoken wife.', 'सुंदरी, सुशीला, संतानवती, मधुरभाषिणी भार्या का पति।'),
  b('Harsh-spoken, of low fortune, troubled by place, suffers hardship.', 'कठोर वचन बोलने वाला, मंदभागी, स्थान के कष्ट से दुःखी और कष्ट भोगने वाला।'),
  b('Learned, loves music, honoured by the state, handsome, refined and easy to teach.', 'विद्वान, संगीतप्रिय, राजमान्य, सुंदर, रसिक और सुबोध।'),
  b('Honoured by the state, does good deeds, with the mother\'s comfort, prosperous.', 'राजमान्य, सत्कर्मरत, माता के सुख से सहित और ऐश्वर्यवान।'),
  b('Has sons, knows the arts, honoured by the state, does good deeds, a singer, full of wealth and grain.', 'पुत्रवान, कलाविद, राजमान्य, सत्कर्मरत, गायक और धन-धान्य से परिपूर्ण।'),
  b('Has sons and is happy; a cruel 5th lord here: childless, unhappy and living abroad.', 'पुत्रवान, सुखी; क्रूर ग्रह पंचमेश हो तो संतान-रहित, दुःखी और प्रवासी।'),
]

export const FIFTH_LORD: BjTopic = {
  id: 'fifth-lord',
  part: 'bhava',
  title: b('The 5th lord in the twelve houses', 'द्वादश भावों में पंचमेश का फल'),
  pages: '450',
  rules: FIFTH_LORD_IN.map((text, i) => ({ id: `fh${i + 1}`, text: b(`In the ${ord(i + 1)}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), test: (x: RCtx) => x.lordIn(5) === i + 1 })),
}

export const ENEMIES: BjTopic = {
  id: 'enemies',
  part: 'bhava',
  title: b('The 6th house: enemies and family quarrels', 'षष्ठ भाव: शत्रु और पारिवारिक वैर'),
  pages: '451',
  notes: [b('Malefics in the 6th are usually good, but weak malefics there point to trouble from enemies.', 'छठे स्थान में पापग्रहों का रहना प्रायः शुभ; किंतु इस स्थान में रहने वाले निर्बल पापग्रह शत्रुपीड़ा के सूचक।')],
  rules: [
    r('en1', 'The 6th lord in the 6th: one\'s own people become enemies.', 'षष्ठेश छठे भाव में हो तो स्वजाति के लोग ही शत्रु।', (x) => x.lordIn(6) === 6, 'bad'),
    r('en2', 'The 5th lord in the 6th or 12th aspected by the lagna lord: trouble from enemies.', 'पंचमेश 6, 12 भाव में हो और लग्नेश की दृष्टि हो तो शत्रुपीड़ा।', (x) => [6, 12].includes(x.lordIn(5)) && x.aspectsP(x.lord(1), x.lord(5)), 'bad'),
    r('en3', 'Weak malefics in the 6th: trouble from enemies.', 'छठे स्थान में निर्बल पापग्रह शत्रुपीड़ा के सूचक।', (x) => x.occ(6).some((g) => x.isMal(g) && x.weak(g)), 'bad'),
    r('en4', 'The 4th and 11th lords enemies of the lagna lord, or the 4th lord with or aspected by a malefic, or the 4th lord 6th from the lagna lord, or in the 6th: enmity with the mother.', 'चतुर्थेश और एकादशेश लग्नेश के शत्रु हों तो माता से वैर; चतुर्थेश पापग्रह से युत या दृष्ट हो या लग्नेश से छठे भाव में हो अथवा छठे भाव में बैठा हो तो माता से वैर।', (x) => x.rel(x.lord(1), x.lord(4)) === 6 || x.lordIn(4) === 6, 'bad'),
    r('en5', 'The lagna and 10th lords hostile, or the 10th lord 6th from the lagna lord or in the 6th: discord with the father. The 5th lord in the 6th, 8th or 12th: enmity with the father.', 'लग्नेश और दशमेश की परस्पर शत्रुता हो, दशमेश लग्नेश से छठे स्थान में बैठा हो या दशमेश छठे भाव में हो तो पिता से अनबन; पंचमेश 6, 8, 12 में हो तो पिता से शत्रुता।', (x) => x.rel(x.lord(1), x.lord(10)) === 6 || x.lordIn(10) === 6 || DUSTHANA.includes(x.lordIn(5)), 'bad'),
    r('en6', 'The lagna and 7th lords enemies of each other: constant friction with the wife.', 'लग्नेश और सप्तमेश दोनों आपस में शत्रु हों तो स्त्री से सदा खटपट।', (x) => enemies(x.lord(1), x.lord(7)), 'bad'),
    r('en7', 'Rahu, Saturn or Mars in the 6th with benefic aspect on the 6th: victorious, destroys enemies.', 'छठे स्थान में राहु, शनि और मंगल में से कोई ग्रह हो और छठे स्थान पर शुभग्रहों की दृष्टि हो तो विजयी और शत्रुनाशक।', (x) => (x.inH('Ra', 6) || x.inH('Sa', 6) || x.inH('Ma', 6)) && x.aspectors(6).some(x.isBen)),
  ],
}

const ENEMY: Record<string, string[]> = { Su: ['Ve', 'Sa'], Mo: [], Ma: ['Me'], Me: ['Mo'], Ju: ['Me', 'Ve'], Ve: ['Su', 'Mo'], Sa: ['Su', 'Mo', 'Ma'] }
const enemies = (a: BjGraha, c: BjGraha) => (ENEMY[a] ?? []).includes(c) || (ENEMY[c] ?? []).includes(a)

const WOUND_BY: Record<string, Bi> = {
  Su: b('the face or head', 'मुख या मस्तक'), Mo: b('the face or palate', 'मुख या तालु'), Ma: b('the throat', 'कंठ'), Me: b('the heart', 'हृदय'),
  Ju: b('below the navel', 'नाभि के नीचे'), Ve: b('below the eyes', 'नेत्र के नीचे'), Sa: b('the feet', 'पैर'), Ra: b('the face', 'मुख'), Ke: b('the face', 'मुख'),
}

const afflicted = (x: RCtx, g: BjGraha) => x.touched(g, x.malefics) || x.isMal(SIGN_LORD[x.s(g)])

export const DISEASE: BjTopic = {
  id: 'disease',
  part: 'bhava',
  title: b('Disease', 'रोग विचार'),
  pages: '451–453',
  notes: [b('For the lagna-lord combinations with the Sun, Mercury, Jupiter and Venus in the 6th, 8th or 12th, a cruel planet\'s aspect is needed; without it they do not give full results.', 'लग्नेश के सूर्य, बुध, गुरु और शुक्र के साथ 6, 8, 12 के योगों पर क्रूर ग्रहों की दृष्टि आवश्यक है; क्रूर ग्रह की दृष्टि के अभाव में योग पूर्ण फल नहीं देते।')],
  rules: [
    r('ds1', 'The 6th lord with a planet in the 1st or 8th: a wound on the part that planet rules (Sun face or head, Moon face or palate, Mars throat, Mercury heart, Jupiter below the navel, Venus below the eyes, Saturn feet, Rahu and Ketu face).', 'षष्ठेश किसी ग्रह से युत 1, 8 भावों में हो तो उस ग्रह के अंग में घाव (सूर्य मुख या मस्तक, चंद्र मुख या तालु, मंगल कंठ, बुध हृदय, गुरु नाभि के नीचे, शुक्र नेत्र के नीचे, शनि पैर, राहु-केतु मुख)।', (x) => [1, 8].includes(x.lordIn(6)) && x.all.some((g) => x.conj(g, x.lord(6))), 'bad'),
    r('ds2', 'Jupiter with the Moon in the 12th and Mercury in the 3rd, 6th or 11th (as read): a boil near the anus.', 'बारहवें भाव में गुरु और चंद्र का योग हो और बुध 3, 6, 11 भावों में हो तो गुदा के समीप व्रण।', (x) => x.inH('Ju', 12) && x.inH('Mo', 12) && x.inH('Me', 3, 6, 11), 'bad'),
    r('ds3', 'Mars with Saturn in the 6th or 12th, unaspected by benefics: scrofula.', 'मंगल और शनि का योग छठे या बारहवें भाव में हो और शुभग्रह न देखते हों तो गंडमाला (कंठमाला) रोग।', (x) => x.conj('Ma', 'Sa') && x.inH('Ma', 6, 12) && !x.benefics.some((g) => x.aspectsP(g, 'Ma')), 'bad'),
    r('ds4', 'The 6th lord joined or aspected by a malefic: a wound in the dasha of the lord of the house it sits in, on the limb of that sign.', 'पापग्रह से युत या दृष्ट षष्ठेश जिस स्थान में हो उस स्थान के स्वामी की दशा में तथा उस राशि द्वारा सांकेतिक अंग में घाव।', (x) => x.touched(x.lord(6), x.malefics), 'bad'),
    r('ds5', 'The lagna lord with the Sun in the 6th, 8th or 12th: goitre with burning; the Moon and lagna lord there: watery goitre; the lagna lord, 6th lord or Moon there: phlegmatic goitre.', 'लग्नेश और रवि का योग 6, 8, 12 में हो तो गलगंड दाहयुक्त; चंद्रमा और लग्नेश 6, 8, 12 में हों तो जलोत्पन्न गलगंड; लग्नेश, षष्ठेश और चंद्रमा में से कोई 6, 8, 12 में हो तो कफजनित गलगंड।', (x) => DUSTHANA.includes(x.lordIn(1)) && (x.conj(x.lord(1), 'Su') || x.conj(x.lord(1), 'Mo')), 'bad'),
    r('ds6', 'The lagna lord with Mercury in the 6th, 8th or 12th: bilious disease; with Jupiter: wind disease; with Venus: consumption (with a cruel aspect).', 'लग्नेश और बुध का योग 6, 8, 12 में हो तो पित्तरोगी, गुरु और लग्नेश का योग हो तो वातरोगी एवं शुक्र और लग्नेश का योग हो तो क्षयरोगी (क्रूर ग्रह की दृष्टि आवश्यक)।', (x) => DUSTHANA.includes(x.lordIn(1)) && (['Me', 'Ju', 'Ve'] as BjGraha[]).some((g) => x.conj(x.lord(1), g)) && x.malefics.some((g) => x.aspectsP(g, x.lord(1))), 'bad'),
    r('ds7', 'Mars and Saturn aspecting the lagna or its lord: asthma, consumption, cough. Mercury in Cancer: cough and consumption. Saturn with the Moon aspecting Mars: sprue. Jupiter, the Sun and Saturn in the 4th: heart disease. The 11th lord in the 6th: many diseases.', 'मंगल और शनि लग्न स्थान या लग्नेश को देखते हों तो श्वास, क्षय, कास रोग; कर्क राशि में बुध हो तो कास, क्षय रोग; शनियुक्त चंद्रमा की दृष्टि मंगल पर हो तो संग्रहणी रोग; चतुर्थ में गुरु, रवि और शनि हों तो हृदयरोगी; लाभेश छठे में हो तो अनेक रोगों से पीड़ित।', (x) => ((x.aspects('Ma', 1) || x.aspectsP('Ma', x.lord(1))) && (x.aspects('Sa', 1) || x.aspectsP('Sa', x.lord(1)))) || x.inS('Me', 4) || (x.conj('Mo', 'Sa') && x.aspectsP('Mo', 'Ma')) || (x.inH('Ju', 4) && x.inH('Su', 4) && x.inH('Sa', 4)) || x.lordIn(11) === 6, 'bad'),
    r('ds8', 'Disease strikes the limb of the house holding the Sun, Mars or Saturn, and the houses they aspect.', 'सूर्य, मंगल, शनि जिस स्थान में हों उस स्थान वाले अंग में रोग तथा सूर्य, मंगल और शनि से देखा गया भाव रोगाक्रांत।', (x) => (['Su', 'Ma', 'Sa'] as BjGraha[]).some((g) => x.h(g) > 0), 'bad'),
    r('ds9', 'Venus with, aspected by or in the sign of a malefic: disease of the semen.', 'शुक्र के पापयुक्त, पापदृष्ट तथा पापराशि स्थित होने से वीर्य-संबंधी रोग।', (x) => afflicted(x, 'Ve'), 'bad'),
    r('ds10', 'Mars so afflicted: disease of the blood.', 'मंगल के पापयुक्त, पापदृष्ट तथा पापराशि स्थित होने से रक्त-संबंधी रोग।', (x) => afflicted(x, 'Ma'), 'bad'),
    r('ds11', 'Mercury so afflicted: leprosy.', 'बुध के पापयुक्त, पापदृष्ट तथा पापराशि स्थित होने से कुष्ठ रोग।', (x) => afflicted(x, 'Me'), 'bad'),
    r('ds12', 'The Sun so afflicted: skin disease.', 'सूर्य के पापयुक्त, पापदृष्ट तथा पापराशि स्थित होने से चर्मरोग।', (x) => afflicted(x, 'Su'), 'bad'),
    r('ds13', 'The Moon so afflicted: mental illness.', 'चंद्रमा के पापयुक्त, पापदृष्ट तथा पापराशि स्थित होने से मानसिक रोग।', (x) => afflicted(x, 'Mo'), 'bad'),
    r('ds14', 'Jupiter so afflicted: epilepsy and fits; confusion of mind is also seen.', 'गुरु के पापयुक्त, पापदृष्ट तथा पापराशि स्थित होने से मृगी, अपस्मार आदि रोग; मतिविभ्रम भी।', (x) => afflicted(x, 'Ju'), 'bad'),
    r('ds15', 'The Sun, Mars and Venus together, or the 8th lord with the lagna lord: sickly.', 'सूर्य, मंगल और शुक्र का योग तथा अष्टमेश और लग्नेश का योग जातक को रोगी बनाता है।', (x) => (x.conj('Su', 'Ma') && x.conj('Ma', 'Ve')) || x.conj(x.lord(8), x.lord(1)), 'bad'),
    r('ds16', 'Saturn fully aspecting the 6th: consumption (rajayakshma). The Moon and Saturn together in Cancer, or in the 6th aspected by Mercury: leprosy.', 'छठे स्थान पर शनि की पूर्ण दृष्टि हो तो राजयक्ष्मा। चंद्र और शनि एक साथ कर्क राशि में हों या छठे भाव में होकर बुध से दृष्ट हों तो कुष्ठ रोग।', (x) => x.aspects('Sa', 6) || (x.conj('Mo', 'Sa') && (x.inS('Mo', 4) || (x.inH('Mo', 6) && x.aspectsP('Me', 'Mo')))), 'bad'),
  ],
  derive: (x) => {
    const out: Bi[] = []
    const held = [...new Set((['Su', 'Ma', 'Sa'] as BjGraha[]).map((g) => x.h(g)).filter((hh) => hh > 0))].sort((a, c) => a - c)
    const seen = [...new Set((['Su', 'Ma', 'Sa'] as BjGraha[]).flatMap((g) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((hh) => x.aspects(g, hh))))].filter((hh) => !held.includes(hh)).sort((a, c) => a - c)
    if (held.length) out.push(b(`Houses (and their limbs) to watch for disease: held by the Sun, Mars or Saturn — ${held.join(', ')}${seen.length ? `; aspected by them — ${seen.join(', ')}` : ''}.`, `रोग के लिए देखने योग्य भाव (और उनके अंग): सूर्य, मंगल या शनि जिनमें हैं — ${held.join(', ')}${seen.length ? `; जिन पर उनकी दृष्टि — ${seen.join(', ')}` : ''}।`))
    const l6 = x.lord(6)
    if ([1, 8].includes(x.lordIn(6))) {
      for (const g of x.all.filter((gg) => gg !== l6 && x.conj(gg, l6))) out.push(b(`The 6th lord with this planet in the ${x.lordIn(6)}th: a wound on ${WOUND_BY[g].en}.`, `षष्ठेश इस ग्रह के साथ भाव ${x.lordIn(6)} में: ${WOUND_BY[g].hi} पर घाव।`))
    }
    return out
  },
}

const SIXTH_LORD_IN: Bi[] = [
  b('Healthy, troubles the family, destroys enemies, without zeal or effort, fickle, rich; lazy in the last years, hard-working and proud in middle age.', 'नीरोग, कुटुंब को कष्ट देने वाला, शत्रुनाशक, निरुत्साही, निरुद्यमी, चंचल, धनी, अंतिम अवस्था में आलसी एवं मध्यम वय में परिश्रमी और अभिमानी।'),
  b('Of evil mind, cunning, a hoarder, of good standing, known to be sickly, disorderly.', 'दुष्ट बुद्धिवाला, चालाक, संग्रह करने वाला, उत्तम स्थानवाला, प्रख्यात रोगी और अस्त-व्यस्त रहने वाला।'),
  b('At odds with relatives, a hoarder, spiteful, selfish, proud, healthy and clever.', 'कुटुंबियों से मनमुटाव रखने वाला, संग्राहक, द्वेषबुद्धि, स्वार्थी, अभिमानी, नीरोग और चतुर।'),
  b('Hates the father, low-minded, proud, eats forbidden food, greedy.', 'पिता से द्वेष करने वाला, नीचबुद्धि, अभिमानी, अभक्ष्य-भक्षक और लालची।'),
  b('Devoted to the mother, troubled by enemies, mildly sickly, suffers piles and brain trouble.', 'माता का भक्त, शत्रुओं से पीड़ित, साधारण रोगी, बवासीर और मस्तिष्क रोग से पीड़ित।'),
  b('Healthy, miserly, kills enemies, wards off danger, happy, moderately rich; with cruel aspects, prey to many diseases, proud, sees kin as enemies.', 'नीरोग, कृपण, शत्रुहंता, अरिष्टनाशक, सुखी, साधारण धनी; क्रूर ग्रहों की दृष्टि हो तो नाना रोगों का शिकार, अभिमानी और कुटुंबियों को शत्रु समझने वाला।'),
  b('A cruel 6th lord: the wife is plain, quarrelsome, proud and unfaithful; a benefic one: husband of a beautiful, virtuous but childless wife.', 'क्रूर ग्रह षष्ठेश हो तो भार्या कुरूपा, लड़ाकू, अभिमानिनी और व्यभिचारिणी; शुभग्रह षष्ठेश हो तो संतानहीन, रूपवती, गुणवती स्त्री का पति।'),
  b('Infer the wife\'s death from the nature of the planets; sickly, many ailments, unhappy, troubled by enemies.', 'स्त्री-मृत्यु के साधनों का ग्रहों के स्वरूपानुसार अनुमान करें; जातक रोगी, अनेक व्याधियों से पीड़ित, दुःखी और शत्रुओं द्वारा कष्ट पाने वाला।'),
  b('Healthy, honourable, righteous and with friends.', 'नीरोग, सम्माननीय, धर्मात्मा और मित्रों से युक्त।'),
  b('Loves the father, the father sickly, serves the mother, healthy, strong, prosperous and bold; a cruel 6th lord gives the reverse.', 'पिता से स्नेह करने वाला, पिता रोगी, माता की सेवा करने वाला, नीरोग, बलवान, ऐश्वर्यवान और साहसी; षष्ठेश क्रूर ग्रह हो तो विपरीत फल।'),
  b('Trouble from enemies, gain from cattle trade, healthy; a cruel 6th lord: sickly, pained by enemies, proud.', 'शत्रुओं से कष्ट, मवेशी के व्यापार से लाभ और नीरोग; षष्ठेश क्रूर हो तो रोगी, शत्रुओं से दुःखी और अभिमानी।'),
  b('Sickly, unhappy, earns from trade.', 'रोगी, दुःखी और व्यापार से धनार्जन करने वाला।'),
]

export const SIXTH_LORD: BjTopic = {
  id: 'sixth-lord',
  part: 'bhava',
  title: b('The 6th lord in the twelve houses', 'द्वादश भावों में षष्ठेश का फल'),
  pages: '453–454',
  rules: SIXTH_LORD_IN.map((text, i) => ({ id: `xl${i + 1}`, text: b(`In the ${ord(i + 1)}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), test: (x: RCtx) => x.lordIn(6) === i + 1 })),
}
