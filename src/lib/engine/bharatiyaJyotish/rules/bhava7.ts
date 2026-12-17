// ─────────────────────────────────────────────────────────────
//  rules/bhava7.ts — chapter 3, book pages 454–461: the 7th
//  house — what blocks marriage, what brings it, number of
//  marriages, the wife's health, when marriage comes, the
//  wife's death, and the 7th lord in the twelve houses.
// ─────────────────────────────────────────────────────────────

import { bi, type Bi, type BjGraha } from '../common'
import { DUAL, DUSTHANA, KENDRA, type BjRule, type BjTopic, type RCtx } from './ctx'

const b = bi
const r = (id: string, en: string, hi: string, test?: (x: RCtx) => boolean, tone: BjRule['tone'] = 'good'): BjRule => ({ id, text: b(en, hi), tone, test })
const ord = (i: number) => `${i}${['st', 'nd', 'rd'][i - 1] ?? 'th'}`
const moonLord = (x: RCtx): BjGraha => x.lord(x.h('Mo'))

export const MARRIAGE: BjTopic = {
  id: 'marriage',
  part: 'bhava',
  title: b('The 7th house: marriage', 'सप्तम भाव: विवाह'),
  pages: '454–456',
  intro: b('The 7th house is judged mainly for marriage.', 'सप्तम स्थान से विवाह का विचार प्रधानतः किया जाता है।'),
  rules: [
    r('mo1', 'Blocks: the 7th lord without benefics in the 6th, 8th or 12th, or debilitated or combust: no marriage, or widowed.', 'प्रतिबंधक: सप्तमेश शुभयुक्त न होकर 6, 8, 12 में हो अथवा नीच का या अस्तगत हो तो विवाह नहीं अथवा विधुर।', (x) => (DUSTHANA.includes(x.lordIn(7)) && !x.benefics.some((g) => x.conj(g, x.lord(7)))) || x.debil(x.lord(7)) || x.combust(x.lord(7)), 'bad'),
    r('mo2', 'Blocks: the 7th lord in the 12th with the lagna lord and Moon-sign lord in the 7th.', 'प्रतिबंधक: सप्तमेश बारहवें में हो तथा लग्नेश और जन्मराशि का स्वामी सप्तम में हों।', (x) => x.lordIn(7) === 12 && x.lordIn(1) === 7 && x.h(moonLord(x)) === 7, 'bad'),
    r('mo3', 'Blocks: the 6th, 8th and 12th lords in the 7th without benefic contact, or the 7th lord also ruling the 6th, 8th or 12th: no happiness from a wife.', 'प्रतिबंधक: षष्ठेश, अष्टमेश तथा द्वादशेश सप्तम में हों और शुभग्रह से युत या दृष्ट न हों अथवा सप्तमेश 6, 8, 12 का स्वामी हो तो स्त्री-सुख नहीं।', (x) => ([6, 8, 12].every((h) => x.lordIn(h) === 7) && !x.touchedH(7, x.benefics)) || [6, 8, 12].some((h) => x.lord(h) === x.lord(7)), 'bad'),
    r('mo4', 'Blocks: Venus and the Moon together with Saturn and Mars 7th from them.', 'प्रतिबंधक: शुक्र और चंद्रमा साथ होकर किसी भाव में हों और शनि एवं भौम उनसे सप्तम में हों।', (x) => x.conj('Ve', 'Mo') && x.rel('Ve', 'Sa') === 7 && x.rel('Ve', 'Ma') === 7, 'bad'),
    r('mo5', 'Blocks: malefics in the lagna, 7th and 12th and a weak Moon in the 5th.', 'प्रतिबंधक: लग्न, सप्तम और द्वादश में पापग्रह हों और पंचमस्थ चंद्रमा निर्बल हो।', (x) => [1, 7, 12].every((h) => x.occ(h).some(x.isMal)) && x.inH('Mo', 5) && !x.brightMoon, 'bad'),
    r('mo6', 'Blocks: two malefics each in the 7th and 12th and the Moon in the 5th.', 'प्रतिबंधक: 7, 12 में दो-दो पापग्रह हों तथा पंचम में चंद्रमा हो।', (x) => x.occ(7).filter(x.isMal).length >= 2 && x.occ(12).filter(x.isMal).length >= 2 && x.inH('Mo', 5), 'bad'),
    r('mo7', 'Blocks: Saturn in the 7th and Saturn 7th from the Moon (as read): no marriage, or a barren wife.', 'प्रतिबंधक: सप्तम में शनि और चंद्रमा के सप्तम में रहने से विवाह नहीं; हो भी तो स्त्री वंध्या।', (x) => x.inH('Sa', 7) && x.rel('Mo', 'Sa') === 7, 'bad'),
    r('mo8', 'A malefic in the 7th: obstacles to marital happiness.', 'सप्तम भाव में पापग्रह के रहने से स्त्रीसुख में बाधा।', (x) => x.occ(7).some(x.isMal), 'bad'),
    r('mo9', 'Venus and Mercury together in the 7th aspected by malefics: no marriage; with benefic aspect, marriage late in life.', 'शुक्र और बुध सप्तम में एक साथ हों तथा सप्तम पर पापग्रहों की दृष्टि हो तो विवाह नहीं; शुभग्रहों की दृष्टि रहने से बड़ी आयु में विवाह।', (x) => x.inH('Ve', 7) && x.inH('Me', 7) && x.aspectors(7).length > 0, 'bad'),
    r('mo10', 'Ketu in the 7th aspected by Venus: little marital happiness.', 'लग्न से सप्तम में केतु हो और शुक्र की दृष्टि उस पर हो तो स्त्रीसुख कम।', (x) => x.inH('Ke', 7) && x.aspects('Ve', 7), 'bad'),
    r('mo11', 'Venus and Mars in the 5th, 7th or 9th: no marriage.', 'शुक्र, मंगल 5, 7, 9 वें भाव में हों तो विवाह नहीं।', (x) => x.inH('Ve', 5, 7, 9) && x.inH('Ma', 5, 7, 9), 'bad'),
    r('mo12', 'Ketu in the lagna: the wife\'s death; a malefic in the 7th aspected by malefics: little marital happiness.', 'लग्न में केतु हो तो भार्यामरण; सप्तम में पापग्रह हो और सप्तम पर पापग्रहों की दृष्टि भी हो तो स्त्रीसुख कम।', (x) => x.inH('Ke', 1) || (x.occ(7).some(x.isMal) && x.aspectors(7).some(x.isMal)), 'bad'),
    r('my1', 'Brings marriage: the 7th joined or aspected by benefics and a strong 7th lord.', 'विवाह योग: सप्तम भाव शुभयुत या दृष्ट होने से तथा सप्तमेश के बलवान होने से।', (x) => x.touchedH(7, x.benefics) && x.strong(x.lord(7))),
    r('my2', 'Venus in its own sign or in Virgo.', 'शुक्र स्वगृही या कन्या राशि का हो।', (x) => x.own('Ve') || x.inS('Ve', 6)),
    r('my3', 'The 7th lord in the lagna, or with a benefic in the 11th.', 'सप्तमेश लग्न में हो या सप्तमेश शुभग्रह से युत होकर 11वें भाव में हो।', (x) => x.lordIn(7) === 1 || (x.lordIn(7) === 11 && x.benefics.some((g) => x.conj(g, x.lord(7))))),
    r('my4', 'The more strong planets in the 7th aspected by its lord, the earlier the marriage.', 'जितने अधिक बलवान ग्रह सप्तमेश से दृष्ट होकर सप्तम भाव में गए हों उतनी ही जल्दी विवाह।', (x) => x.occ(7).some((g) => x.strong(g) && x.aspectsP(x.lord(7), g))),
    r('my5', 'The 2nd and 7th lords in houses 1, 4, 7, 10, 5 or 9.', 'द्वितीयेश और सप्तमेश 1, 4, 7, 10, 5, 9 वें स्थान में हों।', (x) => [1, 4, 5, 7, 9, 10].includes(x.lordIn(2)) && [1, 4, 5, 7, 9, 10].includes(x.lordIn(7))),
    r('my6', 'Mercury and Jupiter in navamshas of Mars and the Sun, or Jupiter\'s navamsha on the 7th.', 'मंगल तथा रवि के नवांश में बुध, गुरु गए हों या सप्तम भाव में गुरु का नवांश हो।', (x) => [1, 5, 8].includes(x.d9('Me') ?? 0) && [1, 5, 8].includes(x.d9('Ju') ?? 0)),
    r('my7', 'The lagna lord in the lagna or the 7th, or the 7th or lagna lord in the 2nd.', 'लग्नेश लग्न में हो, लग्नेश सप्तम में हो, सप्तमेश या लग्नेश द्वितीय भाव में हो।', (x) => [1, 7, 2].includes(x.lordIn(1)) || x.lordIn(7) === 2),
    r('my8', 'Benefic aspects on the 7th and 2nd and their lords in benefic signs.', 'सप्तम और द्वितीय स्थान पर शुभग्रहों की दृष्टि हो तथा द्वितीयेश और सप्तमेश शुभ राशि में हों।', (x) => x.aspectors(7).some(x.isBen) && x.aspectors(2).some(x.isBen)),
    r('my9', 'The lagna lord in the 10th with a strong Mercury, and the 7th lord and Moon in the 3rd.', 'लग्नेश दशम में हो और उसके साथ बलवान बुध हो एवं सप्तमेश और चंद्रमा तृतीय भाव में हों।', (x) => x.lordIn(1) === 10 && x.conj('Me', x.lord(1)) && x.lordIn(7) === 3 && x.inH('Mo', 3)),
    r('my10', 'Jupiter in a friend\'s navamsha.', 'गुरु अपने मित्र के नवांश में हो।', (x) => ['Su', 'Mo', 'Ma'].includes(lordOfNav(x, 'Ju'))),
    r('my11', 'The Moon or Venus, or both, in the 7th.', 'सप्तम में चंद्रमा या शुक्र अथवा दोनों के रहने से।', (x) => x.inH('Mo', 7) || x.inH('Ve', 7)),
    r('my12', 'A benefic in the 7th, or the 7th lord with a benefic in the 2nd, 7th or 8th.', 'लग्न से सप्तम में शुभग्रह हो या सप्तमेश शुभग्रह से युत होकर द्वितीय, सप्तम या अष्टम में हो।', (x) => x.occ(7).some(x.isBen) || ([2, 7, 8].includes(x.lordIn(7)) && x.benefics.some((g) => x.conj(g, x.lord(7))))),
    r('my13', 'When none of the blocking yogas is present, marriage comes.', 'विवाह प्रतिबंधक योगों के न रहने पर विवाह होता है।', (x) => !MARRIAGE.rules.some((rr) => rr.id.startsWith('mo') && rr.id !== 'mo8' && rr.id !== 'mo10' && rr.id !== 'mo12' && rr.test?.(x))),
  ],
}

function lordOfNav(x: RCtx, g: BjGraha): BjGraha {
  const n = x.d9(g)
  return n ? (['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju'] as BjGraha[])[n - 1] : g
}

export const WIVES: BjTopic = {
  id: 'wives',
  part: 'bhava',
  title: b('Number of marriages and the wife\'s health', 'स्त्री-संख्या और स्त्रीरोग'),
  pages: '456–458',
  rules: [
    r('wv1', 'Jupiter and Mercury in the 7th: one wife; Mars or the Sun in the 7th: one wife.', 'सप्तम में बृहस्पति और बुध के रहने से एक स्त्री; सप्तम में मंगल या रवि हो तो एक स्त्री।', (x) => (x.inH('Ju', 7) && x.inH('Me', 7)) || x.inH('Ma', 7) || x.inH('Su', 7), 'mixed'),
    r('wv2', 'The lagna and 7th lords both in the 1st or 7th: two wives; both in their own signs: one marriage.', 'लग्नेश और सप्तमेश दोनों ही के लग्न या सप्तम में रहने से दो स्त्रियाँ; दोनों स्वगृही हों तो एक विवाह।', (x) => [1, 7].includes(x.lordIn(1)) && [1, 7].includes(x.lordIn(7)), 'mixed'),
    r('wv3', 'The 7th and 2nd lords with Venus or a malefic in the 6th, 8th or 12th: a second marriage after the first wife\'s death.', 'सप्तमेश और द्वितीयेश शुक्र के साथ अथवा पापग्रह के साथ होकर 6, 8, 12 में हों तो एक स्त्री की मृत्यु के बाद दूसरा विवाह।', (x) => DUSTHANA.includes(x.lordIn(7)) && DUSTHANA.includes(x.lordIn(2)) && (x.conj(x.lord(7), 'Ve') || x.malefics.some((g) => x.conj(g, x.lord(7)))), 'mixed'),
    r('wv4', 'A malefic in the 7th or 8th, Mars in the 12th and the 12th lord in the unseen half: surely a second marriage.', 'सप्तम या अष्टम में पापग्रह और मंगल द्वादश में हो तथा द्वादशेश अदृश्य चक्रार्ध में हो तो द्वितीय विवाह अवश्य।', (x) => (x.occ(7).some(x.isMal) || x.occ(8).some(x.isMal)) && x.inH('Ma', 12) && x.lordIn(12) >= 1 && x.lordIn(12) <= 6, 'mixed'),
    r('wv5', 'The lagna, the 7th and the Moon\'s sign all dual signs: two marriages.', 'लग्न, सप्तम स्थान और चंद्रलग्न — ये तीनों द्विस्वभाव राशि में हों तो दो विवाह।', (x) => DUAL.includes(x.asc) && DUAL.includes(x.s('Mo')), 'mixed'),
    r('wv6', 'The lagna lord, 7th lord and Moon-sign lord in dual signs: two marriages.', 'लग्नेश, सप्तमेश और राशीश द्विस्वभाव राशि में हों तो दो विवाह।', (x) => [x.lord(1), x.lord(7), moonLord(x)].every((g) => DUAL.includes(x.s(g))), 'mixed'),
    r('wv7', 'The lagna lord in the 12th, the 2nd lord with a malefic and a malefic in the 7th: two wives.', 'लग्नेश द्वादश भाव में और द्वितीयेश पापग्रह के साथ कहीं भी हो तथा सप्तम में पापग्रह बैठा हो तो दो स्त्रियाँ।', (x) => x.lordIn(1) === 12 && x.malefics.some((g) => x.conj(g, x.lord(2))) && x.occ(7).some(x.isMal), 'mixed'),
    r('wv8', 'Venus with a malefic or debilitated: two marriages.', 'शुक्र पापग्रह के साथ हो अथवा नीच का हो तो दो विवाह।', (x) => x.debil('Ve') || x.malefics.some((g) => x.conj(g, 'Ve')), 'mixed'),
    r('wv9', 'The 8th lord in the 1st or 7th, the lagna lord in the lagna or 6th, the 7th lord with a benefic in an enemy or debilitation sign, and Venus debilitated, in an enemy sign or combust: two marriages.', 'अष्टमेश 1, 7 वें भाव में हो, लग्नेश लग्न में या छठे में हो, सप्तमेश शुभग्रह से युत शत्रु या नीच राशि में गया हो एवं शुक्र नीच, शत्रु और अस्तगत हो तो दो विवाह।', (x) => [1, 7].includes(x.lordIn(8)) && (x.debil(x.lord(7)) || x.enemySign(x.lord(7))) && x.weak('Ve'), 'mixed'),
    r('wv10', 'Many malefics in the 2nd and its lord aspected by malefics: three marriages.', 'धन स्थान में अनेक पापग्रह हों और धनेश भी पापग्रहों से दृष्ट हो तो तीन विवाह।', (x) => x.occ(2).filter(x.isMal).length >= 2 && x.malefics.some((g) => x.aspectsP(g, x.lord(2))), 'mixed'),
    r('wv11', 'Many malefics in the 7th and its lord with malefics: three marriages.', 'सप्तम भाव में बहुत पापग्रह हों तथा सप्तमेश पापग्रहों से युत हो तो तीन विवाह।', (x) => x.occ(7).filter(x.isMal).length >= 2 && x.malefics.some((g) => x.conj(g, x.lord(7))), 'mixed'),
    r('wv12', 'A strong Moon and Venus together, a strong Venus fully aspecting the 7th, an exalted lagna lord or exalted planet in the lagna, and the lagna, 2nd and 6th lords with malefics in the 7th: enjoys many women.', 'बली चंद्र और शुक्र एक साथ हों, बली शुक्र सप्तम भाव को पूर्ण दृष्टि से देखता हो, लग्नेश उच्च का हो या लग्न भाव में उच्च का ग्रह हो एवं लग्नेश, द्वितीयेश और षष्ठेश ये तीनों ग्रह पापग्रहों से युक्त होकर सप्तम भाव में हों तो अनेक स्त्रियों के साथ विहार करने वाला।', (x) => (x.conj('Mo', 'Ve') && x.strong('Ve')) || (x.aspects('Ve', 7) && x.strong('Ve')) || x.exalted(x.lord(1)), 'mixed'),
    r('wv13', 'The Moon 3rd from the 7th lord aspected by Jupiter, or 3rd or 7th from it; Saturn as 7th lord; the 7th and 9th lords strong in the 5th and 9th; or the 7th lord aspected by the 10th lord in houses 1, 4, 5, 7, 9, 10: enjoys many women.', 'सप्तमेश से तीसरे स्थान में चंद्रमा गुरु से दृष्ट हो या सप्तमेश से तीसरे, सातवें भाव में चंद्रमा हो, सप्तमेश शनि हो, सप्तमेश और नवमेश बली होकर 5, 9 वें भाव में हों एवं दशमेश से दृष्ट सप्तमेश 1, 4, 5, 7, 9, 10 वें भाव में हो तो अनेक स्त्रीभोगी।', (x) => [3, 7].includes(x.rel(x.lord(7), 'Mo')) || x.lord(7) === 'Sa' || ([1, 4, 5, 7, 9, 10].includes(x.lordIn(7)) && x.aspectsP(x.lord(10), x.lord(7))), 'mixed'),
    r('wv14', 'Mercury in the 7th or 12th: visits courtesans.', '7 वें या 12 वें भाव में बुध हो तो वेश्यागामी।', (x) => x.inH('Me', 7, 12), 'bad'),
    r('sr1', 'Saturn, Mars, Mercury or Ketu in the lagna: the wife is often ill.', 'लग्न स्थान में शनि, मंगल, बुध, केतु — इन चारों में से किसी भी ग्रह के रहने से स्त्री रोगिणी।', (x) => (['Sa', 'Ma', 'Me', 'Ke'] as BjGraha[]).some((g) => x.inH(g, 1)), 'bad'),
    r('sr2', 'The 7th lord in the 8th or 12th: the wife is often ill.', 'सप्तमेश 8, 12 वें भाव में हो तो भार्या रोगिणी।', (x) => [8, 12].includes(x.lordIn(7)), 'bad'),
    r('sr3', 'The 7th and 2nd lords with malefics in the 2nd or 12th: the wife is often ill.', 'सप्तमेश और द्वितीयेश दोनों पापग्रहों से युत होकर 2, 12 वें भाव में हों तो स्त्री रोगिणी।', (x) => [2, 12].includes(x.lordIn(7)) && [2, 12].includes(x.lordIn(2)) && x.malefics.some((g) => x.conj(g, x.lord(7))), 'bad'),
  ],
}

export const MARRIAGE_TIME: BjTopic = {
  id: 'marriage-time',
  part: 'bhava',
  title: b('When marriage comes', 'विवाह-समय विचार'),
  pages: '458–460',
  notes: [
    b('The nearer Venus is to the lagna lord, the earlier the marriage; marriage comes in the dasha of the sign Venus occupies.', 'लग्नेश से शुक्र जितना नज़दीक हो उतनी ही जल्दी विवाह; शुक्र की स्थिति जिस राशि में हो उस राशि की दशा में विवाह।'),
    b('Add eight to the number of the sign on the 7th for the year of marriage; the numbers of the 7th lords from Venus, the lagna and the Moon also give the year.', 'सप्तमस्थ राशि की जो संख्या हो उसमें आठ और जोड़ देने पर विवाह की वर्षसंख्या; शुक्र, लग्न और चंद्रमा से सप्तमाधिपति की संख्या में विवाह का योग।'),
    b('Add the lagna lord and 7th lord (their longitudes); when transiting Jupiter reaches that sign, marriage comes. Likewise add the Moon-sign lord and the 8th lord.', 'लग्नेश और सप्तमेश को जोड़कर जो राशि हो उस राशि में जब गोचर का गुरु पहुँचता है तब विवाह का योग। अपनी जन्मराशि के स्वामी और अष्टमेश को जोड़ने से जो राशि आवे, उस राशि में जब गोचर का गुरु पहुँचता है तब विवाह।'),
    b('Marriage comes in the mahadasha of the stronger of Venus and the Moon; in the antardasha of the 7th lord if it is with Venus; also in the antardashas of the 9th lord, 10th lord and planets in the 7th.', 'शुक्र और चंद्रमा इन दोनों में से जो ग्रह बली हो उसकी महादशा में विवाह; सप्तमेश शुक्र के साथ हो तो सप्तमेश की अंतर्दशा में; नवमेश, दशमेश और सप्तम भावस्थ ग्रह की अंतर्दशा में।'),
  ],
  rules: [
    r('mt1', 'The 7th lord in a benefic sign and Venus exalted: marriage at nine (Brihat Parashari).', 'सप्तमेश शुभग्रह की राशि में गया हो और शुक्र अपनी उच्च राशि में हो तो नौ वर्ष की अवस्था में विवाह।', (x) => x.isBen(x.lord(x.lordIn(7))) && x.exalted('Ve'), 'mixed'),
    r('mt2', 'Venus in the 2nd and the 7th lord in the 11th: marriage at 10 or 16.', 'शुक्र धन स्थान में और सप्तमेश ग्यारहवें भाव में हो तो 10 या 16 वर्ष की आयु में विवाह।', (x) => x.inH('Ve', 2) && x.lordIn(7) === 11, 'mixed'),
    r('mt3', 'Venus in the lagna and the lagna lord in Capricorn or Aquarius: marriage at 11.', 'लग्न में शुक्र और लग्नेश 10, 11 राशि में हो तो 11 वर्ष की आयु में विवाह।', (x) => x.inH('Ve', 1) && x.inS(x.lord(1), 10, 11), 'mixed'),
    r('mt4', 'Venus in a kendra and Saturn 7th from Venus: marriage at 12 or 19 (as read).', 'केंद्र स्थान में शुक्र हो और शुक्र से सातवें शनि हो तो 12 या 19 की अवस्था में विवाह।', (x) => x.inH('Ve', ...KENDRA) && x.rel('Ve', 'Sa') === 7, 'mixed'),
    r('mt5', 'The Moon in the 7th and Saturn 7th from Venus: marriage at 18.', 'सातवें स्थान में चंद्रमा हो और शुक्र से सातवें स्थान में शनि हो तो 18 वर्ष की आयु में विवाह।', (x) => x.inH('Mo', 7) && x.rel('Ve', 'Sa') === 7, 'mixed'),
    r('mt6', 'The 2nd lord in the 11th and the 11th lord in the 2nd: marriage at 13.', 'द्वितीयेश 11 वें और एकादशेश 2रे भाव में हो तो 13 वर्ष की आयु में विवाह।', (x) => x.lordIn(2) === 11 && x.lordIn(11) === 2, 'mixed'),
    r('mt7', 'Venus in the 2nd and the 2nd lord with Mars: marriage in the 27th year; by another view at 22 or 23.', 'शुक्र द्वितीय स्थान में हो और द्वितीयेश तथा मंगल का योग हो तो 27वें वर्ष में विवाह; मतांतर से 22 या 23 वर्ष की आयु में।', (x) => x.inH('Ve', 2) && x.conj(x.lord(2), 'Ma'), 'mixed'),
    r('mt8', 'Venus in the 5th and Rahu in the 4th: marriage at 31 or 33.', 'पंचम भाव में शुक्र और चतुर्थ में राहु हो तो 31वें या 33वें वर्ष की आयु में विवाह।', (x) => x.inH('Ve', 5) && x.inH('Ra', 4), 'mixed'),
    r('mt9', 'Venus in the 3rd and the 7th lord in the 9th: marriage at 30 or 27.', 'तृतीय भाव में शुक्र और 9वें भाव में सप्तमेश गया हो तो 30वें या 27वें वर्ष में विवाह।', (x) => x.inH('Ve', 3) && x.lordIn(7) === 9, 'mixed'),
    r('mt10', 'Benefics in or aspecting the lagna, 2nd and 7th: marriage at a young age.', 'लग्न, द्वितीय और सप्तम में शुभग्रह हों या इन स्थानों पर शुभग्रहों की दृष्टि हो तो छोटी अवस्था में विवाह।', (x) => [1, 2, 7].every((h) => x.touchedH(h, x.benefics)), 'mixed'),
  ],
  derive: (x) => {
    const add8 = x.signOf(7) + 8
    const sum = (a: BjGraha, c: BjGraha) => {
      const lon = ((x.s(a) - 1) * 30 + x.deg(a) + (x.s(c) - 1) * 30 + x.deg(c)) % 360
      return Math.floor(lon / 30) + 1
    }
    const s1 = sum(x.lord(1), x.lord(7))
    const s2 = sum(x.lord(x.h('Mo')), x.lord(8))
    const stronger = x.strong('Ve') || !x.strong('Mo') ? b('Venus', 'शुक्र') : b('the Moon', 'चंद्रमा')
    return [
      b(`Sign on the 7th + 8: year ${add8}.`, `सप्तम की राशि + 8: ${add8} वाँ वर्ष।`),
      b(`Lagna lord + 7th lord fall in sign ${s1}; Moon-sign lord + 8th lord in sign ${s2}: marriage when transiting Jupiter reaches these.`, `लग्नेश + सप्तमेश: राशि ${s1}; राशीश + अष्टमेश: राशि ${s2}; गोचर का गुरु इन राशियों में पहुँचने पर विवाह।`),
      b(`Mahadasha for marriage: the stronger of Venus and the Moon, here ${stronger.en}.`, `विवाह की महादशा: शुक्र और चंद्र में बली, यहाँ ${stronger.hi}।`),
    ]
  },
}

export const WIFE_DEATH: BjTopic = {
  id: 'wife-death',
  part: 'bhava',
  title: b('The wife\'s death', 'स्त्रीमृत्यु विचार'),
  pages: '460',
  notes: [
    b('Count from the wife\'s birth star to the husband\'s and from the husband\'s to the wife\'s; multiply each by 7 and divide by 28. If the first remainder is larger the wife dies first, if the second the husband.', 'स्त्री के जन्मनक्षत्र से पुरुष के जन्मनक्षत्र तक तथा पुरुष के जन्मनक्षत्र से स्त्री के जन्मनक्षत्र तक गिनने से जो संख्या आवे उसमें अलग-अलग 7 से गुणा कर 28 का भाग देने से यदि प्रथम संख्या में अधिक शेष रहे तो स्त्री की मृत्यु पहले और द्वितीय संख्या में अधिक शेष रहे तो पुरुष की मृत्यु पहले।'),
  ],
  rules: [
    r('wd1', 'A malefic, the 5th lord, the 8th lord, Jupiter or Venus with a malefic in the 7th: the wife dies in his lifetime.', 'कोई पापग्रह सप्तम में हो, पंचमेश सप्तम में हो, अष्टमेश सप्तम में हो, गुरु सप्तम में हो एवं पापग्रह से युत शुक्र सप्तम में हो तो जातक की स्त्री का मरण उसकी जीवित अवस्था में।', (x) => x.occ(7).some(x.isMal) && x.lordIn(5) === 7 && x.lordIn(8) === 7, 'bad'),
    r('wd2', 'Venus in its own navamsha or in the 7th, and the 7th lord in the 5th: grief of the wife\'s death.', 'शुक्र के नवांश में या लग्न से सप्तम में शुक्र हो और सप्तमेश पंचम में हो तो स्त्रीमरण का दुःख।', (x) => (x.inH('Ve', 7) || x.ownD9('Ve')) && x.lordIn(7) === 5, 'bad'),
    r('wd3', 'The 2nd and 7th lords in the 6th, 8th or 12th: the wife\'s death; Mars in the 6th, Rahu in the 7th and Saturn in the 8th: the wife\'s death.', 'द्वितीयेश और सप्तमेश 6, 8, 12 वें भाव में हों तो स्त्रीमरण; छठे में मंगल, सप्तम में राहु और अष्टम में शनि हो तो भार्यामरण।', (x) => (DUSTHANA.includes(x.lordIn(2)) && DUSTHANA.includes(x.lordIn(7))) || (x.inH('Ma', 6) && x.inH('Ra', 7) && x.inH('Sa', 8)), 'bad'),
    r('wd4', 'Venus in a dual sign with a malefic in or aspecting the 7th: the wife\'s death.', 'शुक्र द्विस्वभाव राशि में हो और सप्तम में पापग्रह स्थित हो अथवा सप्तम पर पापग्रहों की दृष्टि हो तो स्त्री का मरण।', (x) => DUAL.includes(x.s('Ve')) && x.touchedH(7, x.malefics), 'bad'),
  ],
}

const SEVENTH_LORD_IN: Bi[] = [
  b('Loves his own wife, well behaved, averse to other women, handsome, under his wife\'s sway, good sons, god-fearing.', 'स्वस्त्री से प्रेम करने वाला, सदाचारी, परस्त्री रति से घृणा करने वाला, रूपवान, स्त्री के वश में रहने वाला, सुपुत्रवान और धर्मभीरु।'),
  b('Without happiness, unhappy, gains wealth from in-laws, without a wife\'s comfort, always craving pleasure.', 'सुखरहित, दुःखी, ससुराल से धन प्राप्त करने वाला, स्त्री के सुख से रहित और रतिसुख के लिए सदा लालायित।'),
  b('Loves his son, husband of a sickly wife, unhappy, sickly, without family comfort.', 'पुत्र से प्रेम करने वाला, रोगिणी भार्या का पति, दुःखी, रोगी और कौटुंबिक सुख से हीन।'),
  b('A seeker, hates the father, fickle, serves society, happy.', 'साधक, पिता से द्वेष करने वाला, चंचल, समाजसेवी और सुखी।'),
  b('Fortunate, has sons, stubborn, of bad thoughts, serves the mother, of bad nature.', 'सौभाग्ययुक्त, पुत्रवान, हठी, दुष्ट विचारवाला, माता की सेवा करने वाला और दुष्ट प्रकृति का।'),
  b('Hates his wife, husband of a sickly wife, loss through the wife, unhappy with family.', 'स्त्री से द्वेष करने वाला, रोगिणी भार्या का पति, स्त्री से हानि और कुटुंब से दुःखी।'),
  b('Long-lived, of good character, brilliant, husband of a beautiful wife, fortunate, happy, a full family.', 'दीर्घायु, शीलवान, तेजस्वी, सुंदर नारी का पति, सौभाग्यशाली, सुखी और कुटुंब से परिपूर्ण।'),
  b('Visits courtesans, deprived of marriage and of true pleasure, sickly.', 'वेश्यागामी, विवाह से वंचित, वास्तविक रतिसुख से वंचित और रोगी।'),
  b('Brilliant, a craftsman, full marital happiness, enjoys a beautiful woman, righteous, knows statecraft.', 'तेजस्वी, शिल्पी, स्त्रीसुख से परिपूर्ण, सुंदर रमणी के साथ रमण करने वाला, धर्मात्मा और नीतिज्ञ।'),
  b('Punished by the ruler, lustful, sensual, cruel, of low deeds.', 'राजा से दंड पाने वाला, लंपट, कामी, क्रूर और नीच कर्मरत।'),
  b('Husband of a beautiful, well-behaved wife, virtuous, kind and rich.', 'रूपवती, सुशीला रमणी का पति, गुणवान, दयालु और धनिक।'),
  b('Without home or kin, without or with little marital happiness.', 'गृह और बंधु से हीन, स्त्रीसुखरहित या अल्प स्त्रीसुख पाने वाला।'),
]

export const SEVENTH_LORD: BjTopic = {
  id: 'seventh-lord',
  part: 'bhava',
  title: b('The 7th lord in the twelve houses', 'द्वादश भावों में सप्तमेश का फल'),
  pages: '460–461',
  notes: [b('If the 7th lord is a cruel planet, expect harmful results in every house.', 'यदि सप्तमेश क्रूर ग्रह हो तो उसका प्रत्येक भाव में अनिष्ट फल ज्ञात करना चाहिए।')],
  rules: SEVENTH_LORD_IN.map((text, i) => ({ id: `vl${i + 1}`, text: b(`In the ${ord(i + 1)}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), test: (x: RCtx) => x.lordIn(7) === i + 1 })),
}
