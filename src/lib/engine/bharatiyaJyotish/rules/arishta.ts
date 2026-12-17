// ─────────────────────────────────────────────────────────────
//  rules/arishta.ts — chapter 3, book pages 393–402:
//  arishta (danger to the infant), gand-mool, arishta-bhang,
//  deafness, muteness, eye disease, happiness, courage, service.
// ─────────────────────────────────────────────────────────────

import { bi, type BjGraha } from '../common'
import { AVASTHAS, DUSTHANA, KENDRA, malIn, type BjTopic, type RCtx } from './ctx'

const b = bi
const SEVEN: BjGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const waning = (x: RCtx) => !x.brightMoon
const malSign = (x: RCtx, g: BjGraha) => x.isMal(x.lord(x.h(g)))

export const ARISHTA: BjTopic = {
  id: 'arishta',
  part: 'arishta',
  title: b('Arishta: danger to the newborn', 'अरिष्ट विचार'),
  pages: '393–395',
  intro: b('At birth weigh the arishta from planets, from gand and from the doshas of the time.', 'उत्पत्ति के समय जातक के ग्रहारिष्ट, गंडारिष्ट और पातकी अरिष्ट का विचार करना चाहिए।'),
  notes: [
    b('The Moon in the 8th house at these degrees brings danger of death within as many years: Aries 23°, Taurus 21°, Gemini 22°, Cancer 22°, Leo 21°, Virgo 1°, Libra 4°, Scorpio 21°, Sagittarius 18°, Capricorn 20°, Aquarius 20°, Pisces 10°.', 'अष्टम स्थान में इन अंशों का चंद्रमा अरिष्टकारक: मेष 23 (23 वर्ष के भीतर मृत्यु), वृष 21, मिथुन 22, कर्क 22, सिंह 21, कन्या 1, तुला 4, वृश्चिक 21, धनु 18, मकर 20, कुंभ 20, मीन 10 अंश।'),
  ],
  rules: [
    { id: 'ar1', tone: 'bad', text: b('Moon in the lagna, Saturn in the 12th, Sun in the 9th and Mars in the 8th.', 'लग्न में चंद्रमा, बारहवें में शनि, नौवें में सूर्य और अष्टम में मंगल हो तो अरिष्ट।'), test: (x) => x.inH('Mo', 1) && x.inH('Sa', 12) && x.inH('Su', 9) && x.inH('Ma', 8) },
    { id: 'ar2', tone: 'bad', text: b('A malefic in the lagna, the Moon with a malefic, and no benefic aspect on the lagna or the Moon.', 'लग्न में पापग्रह, चंद्रमा पापग्रह के साथ, और लग्न तथा चंद्रमा दोनों पर शुभग्रहों की दृष्टि न हो।'), test: (x) => x.occ(1).some(x.isMal) && x.malefics.some((g) => x.conj(g, 'Mo')) && !x.aspectors(1).some(x.isBen) && !x.benefics.some((g) => x.aspectsP(g, 'Mo')) },
    { id: 'ar3', tone: 'bad', text: b('A waning Moon in the 12th and malefics in the lagna and the 8th.', 'बारहवें में क्षीण चंद्रमा और लग्न एवं अष्टम में पापग्रह।'), test: (x) => waning(x) && x.inH('Mo', 12) && malIn(x, 1) && malIn(x, 8) },
    { id: 'ar4', tone: 'bad', text: b('A waning Moon aspected by a malefic or Rahu.', 'क्षीण चंद्रमा पर पापग्रह या राहु की दृष्टि।'), test: (x) => waning(x) && x.malefics.some((g) => g !== 'Mo' && x.aspectsP(g, 'Mo')) },
    { id: 'ar5', tone: 'bad', text: b('The Moon in the 4th, 7th or 8th with malefics on both sides.', 'चंद्रमा 4, 7, 8 में हो और उसके दोनों ओर पापग्रह।'), test: (x) => x.inH('Mo', 4, 7, 8) && x.hemmedMal('Mo') },
    { id: 'ar6', tone: 'bad', text: b('The Moon in the 6th, 8th or 12th aspected by Rahu.', 'चंद्रमा 6, 8, 12 में हो और उस पर राहु की दृष्टि।'), test: (x) => x.inH('Mo', 6, 8, 12) && x.aspectsP('Ra', 'Mo') },
    { id: 'ar7', tone: 'bad', text: b('The Moon in Cancer, Scorpio or Pisces in the last navamsha of the sign, unaspected by benefics, with malefics aspecting or in the 5th.', 'चंद्रमा कर्क, वृश्चिक या मीन के अंतिम नवांश में, शुभ ग्रहों से अदृष्ट, और पंचम पर पापग्रहों की दृष्टि या पापग्रह स्थित।'), test: (x) => x.inS('Mo', 4, 8, 12) && x.deg('Mo') >= 26 + 2 / 3 && !x.benefics.some((g) => x.aspectsP(g, 'Mo')) && (malIn(x, 5) || x.aspectors(5).some(x.isMal)) },
    { id: 'ar8', tone: 'bad', text: b('The Moon in the 8th at the fatal degree of its sign (see the table above).', 'अष्टम में अपनी राशि के अरिष्ट अंश पर चंद्रमा (ऊपर की तालिका)।'), test: (x) => x.inH('Mo', 8) && Math.floor(x.deg('Mo')) + 1 === FATAL_MOON[x.s('Mo') - 1] },
    { id: 'ar9', tone: 'bad', text: b('The lagna lord joined by a malefic in the 7th: grave danger for one year.', 'पापग्रह से युक्त लग्न का स्वामी सातवें में हो तो एक वर्ष तक परम अरिष्ट।'), test: (x) => x.lordIn(1) === 7 && x.malefics.some((g) => x.conj(g, x.lord(1))) },
    { id: 'ar10', tone: 'bad', text: b('The lord of the Moon sign joined by a malefic in the 8th.', 'जन्मराशि का स्वामी पापग्रह से युक्त होकर आठवें में।'), test: (x) => { const l = moonLord(x); return x.h(l) === 8 && x.malefics.some((g) => x.conj(g, l)) } },
    { id: 'ar11', tone: 'bad', text: b('Saturn, the Sun and Mars in the 8th or 12th: grave danger for one month.', 'शनि, सूर्य, मंगल आठवें अथवा बारहवें में हों तो एक महीने तक परम अरिष्ट।'), test: (x) => (['Sa', 'Su', 'Ma'] as BjGraha[]).every((g) => x.inH(g, 8, 12)) },
    { id: 'ar12', tone: 'bad', text: b('Rahu in the lagna and the Moon in the 6th or 8th: extreme danger.', 'लग्न में राहु तथा छठे या आठवें में चंद्रमा हो तो अत्यंत अरिष्ट।'), test: (x) => x.inH('Ra', 1) && x.inH('Mo', 6, 8) },
    { id: 'ar13', tone: 'bad', text: b('The lagna lord in the 8th joined or aspected by a malefic: danger for four months.', 'लग्नेश आठवें में पापग्रह से युत या दृष्ट हो तो चार महीने तक अरिष्ट।'), test: (x) => x.lordIn(1) === 8 && x.touched(x.lord(1), x.malefics) },
    { id: 'ar14', tone: 'bad', text: b('Benefics and malefics weak in the 3rd, 6th, 9th and 12th: danger for six months.', 'शुभ तथा पापग्रह 3, 6, 9, 12 स्थानों में निर्बली होकर स्थित हों तो 6 मास तक अरिष्ट।'), test: (x) => x.benefics.some((g) => x.inH(g, 3, 6, 9, 12) && x.weak(g)) && x.malefics.some((g) => x.inH(g, 3, 6, 9, 12) && x.weak(g)) },
    { id: 'ar15', tone: 'bad', text: b('Malefic signs on houses 1, 5, 8, 10, 11, and the Sun, Moon and Mars in the 5th: danger for six months.', 'पापग्रहों की राशियाँ 1, 5, 8, 10, 11 स्थानों में हों तथा सूर्य, चंद्र, मंगल पाँचवें में हों तो 6 महीने का अरिष्ट।'), test: (x) => x.inH('Su', 5) && x.inH('Mo', 5) && x.inH('Ma', 5) },
    { id: 'ar16', tone: 'bad', text: b('Malefics in the 6th or 8th, aspected by combust malefics: danger for one year.', 'पापग्रह छठे, आठवें में हों और अस्त पापग्रहों की दृष्टि भी हो तो एक वर्ष का अरिष्ट।'), test: (x) => malIn(x, 6, 8) && x.malefics.some((g) => x.combust(g) && (x.aspects(g, 6) || x.aspects(g, 8))) },
    { id: 'ar17', tone: 'bad', text: b('The Moon and Mercury both in kendras, aspected by a combust planet or Mars: death within a year.', 'चंद्र, बुध दोनों केंद्र में हों और अस्त ग्रह या मंगल उन्हें देखते हों तो एक वर्ष के भीतर मृत्यु।'), test: (x) => x.inH('Mo', ...KENDRA) && x.inH('Me', ...KENDRA) && (x.aspectsP('Ma', 'Mo') || x.aspectsP('Ma', 'Me')) },
    { id: 'ar18', tone: 'bad', text: b('Saturn, the Sun and Mars in the 6th or 8th: danger for one year.', 'शनि, रवि और मंगल छठे, आठवें भाव में हों तो एक वर्ष तक अरिष्ट।'), test: (x) => (['Sa', 'Su', 'Ma'] as BjGraha[]).every((g) => x.inH(g, 6, 8)) },
    { id: 'ar19', tone: 'bad', text: b('The 8th lord in the lagna and the lagna lord in the 8th: danger for five years.', 'अष्टमेश लग्न में और लग्नेश अष्टम में हो तो पाँच वर्ष तक अरिष्ट।'), test: (x) => x.lordIn(8) === 1 && x.lordIn(1) === 8 },
    { id: 'ar20', tone: 'bad', text: b('Venus in Cancer or Leo in the 6th, 8th or 12th, aspected by malefics: death in the sixth year.', 'कर्क या सिंह का शुक्र 6, 8, 12 में हो और पापग्रहों से देखा जाता हो तो छठे वर्ष में मृत्यु।'), test: (x) => x.inS('Ve', 4, 5) && x.inH('Ve', ...DUSTHANA) && x.malefics.some((g) => x.aspectsP(g, 'Ve')) },
    { id: 'ar21', tone: 'bad', text: b('The Sun, Saturn and Mars in the lagna and a waning Moon in the 7th: death in the seventh year.', 'लग्न में सूर्य, शनि और मंगल हों और क्षीण चंद्रमा सातवें में हो तो सातवें वर्ष में मृत्यु।'), test: (x) => x.inH('Su', 1) && x.inH('Sa', 1) && x.inH('Ma', 1) && waning(x) && x.inH('Mo', 7) },
    { id: 'ar22', tone: 'bad', text: b('The Sun, Moon and Saturn together in the 6th, 8th or 12th: danger for nine years.', 'सूर्य, चंद्र और शनि तीनों का योग 6, 8, 12 स्थानों में हो तो 9 वर्ष तक अरिष्ट।'), test: (x) => x.conj('Su', 'Mo') && x.conj('Mo', 'Sa') && x.inH('Mo', ...DUSTHANA) },
    { id: 'ar23', tone: 'bad', text: b('The Moon in the 7th and the 8th lord in the lagna, aspected by Saturn: danger up to 39 years.', 'चंद्रमा सातवें में और अष्टमेश लग्न में हो तो 39 वर्ष तक अरिष्ट; इस योग में अष्टमेश पर शनि की दृष्टि आवश्यक है।'), test: (x) => x.inH('Mo', 7) && x.lordIn(8) === 1 && x.aspectsP('Sa', x.lord(8)) },
    { id: 'ar24', tone: 'bad', text: b('The Moon and the lagna lord in the 6th, 7th, 8th or 12th: danger for twelve years.', 'चंद्रमा और लग्नेश 6, 7, 8, 12 स्थानों में हों तो 12 वर्ष तक अरिष्ट।'), test: (x) => x.inH('Mo', 6, 7, 8, 12) && [6, 7, 8, 12].includes(x.lordIn(1)) },
    { id: 'ar25', tone: 'bad', text: b('The Moon and the lagna lord joined by Saturn and the Sun: danger for twelve years.', 'चंद्र और लग्नेश शनि एवं सूर्य से युत हों तो 12 वर्ष तक अरिष्ट।'), test: (x) => x.conj('Mo', x.lord(1)) && x.conj('Mo', 'Sa') && x.conj('Mo', 'Su') },
  ],
}

const FATAL_MOON = [23, 21, 22, 22, 21, 1, 4, 21, 18, 20, 20, 10]
const moonLord = (x: RCtx): BjGraha => x.lord(x.h('Mo'))

/** Nakshatra index pairs: [end of first, start of second]. */
const GAND = [
  { end: 8, start: 9, kind: 'night' as const },
  { end: 17, start: 18, kind: 'day' as const },
  { end: 26, start: 0, kind: 'dusk' as const },
]

/** Arc of the Moon in `ghati` ghatis (60 ghatis = one day). */
const arc = (x: RCtx, ghati: number) => ((x.c.moonSpeed ?? 13.2) * ghati) / 60

function gandOf(x: RCtx): { kind: 'night' | 'day' | 'dusk'; abhukta: boolean } | null {
  const nak = x.moonNak
  const run = x.c.moonNakRun
  if (nak === undefined || run === undefined) return null
  const span = 360 / 27
  const done = run * span
  const left = span - done
  for (const g of GAND) {
    if (nak === g.end && left <= arc(x, 4)) return { kind: g.kind, abhukta: g.end === 17 && left <= arc(x, 1) }
    if (nak === g.start && done <= arc(x, 4)) return { kind: g.kind, abhukta: g.start === 18 && done <= arc(x, 2) }
  }
  return null
}

export const GAND_MOOL: BjTopic = {
  id: 'gand',
  part: 'arishta',
  title: b('Gand: the junction stars', 'गंड-अरिष्ट'),
  pages: '395–396',
  notes: [
    b('The end of Ashlesha and start of Magha is night gand; of Jyeshtha and Mula, day gand; of Revati and Ashwini, twilight gand. The last four ghatis of Ashlesha, Jyeshtha and Revati and the first four of Magha, Mula and Ashwini carry the gand dosha; a child born then faces arishta.', 'आश्लेषा के अंत और मघा के आदि का दोषयुक्त काल रात्रिगंड, ज्येष्ठा और मूल का दिवागंड, एवं रेवती और अश्विनी का संध्यागंड है। आश्लेषा, ज्येष्ठा और रेवती की अंतिम चार घटियाँ तथा मघा, मूल और अश्विनी की आदि की चार घटियाँ गंडदोष युक्त हैं; इस समय जन्मे बालक को अरिष्ट होता है।'),
    b('By another view the last ghati of Jyeshtha and the first two of Mula are abhukta mula; a child born within these three ghatis faces special arishta.', 'मतांतर से ज्येष्ठा के अंत की एक घटी और मूल के आदि की दो घटी अभुक्त मूल हैं; इन तीन घटियों में जन्मे बालक को विशेष अरिष्ट।'),
    b('Twilight gand weighs most at a birth at dawn or dusk, night gand at night, day gand by day. Twilight gand troubles the child, night gand the mother, day gand the father.', 'प्रातः या संध्या के संधि समय जन्म हो तो सांध्यगंड, रात्रि में रात्रिगंड और दिन में दिवागंड विशेष कष्टदायक। सांध्यगंड बालक के लिए, रात्रिगंड माता के लिए और दिवागंड पिता के लिए कष्टदायक।'),
  ],
  rules: [
    { id: 'gd-night', tone: 'bad', text: b('Born in night gand (Ashlesha–Magha junction): hard on the mother.', 'रात्रिगंड (आश्लेषा–मघा संधि) में जन्म: माता के लिए कष्टदायक।'), test: (x) => gandOf(x)?.kind === 'night' },
    { id: 'gd-day', tone: 'bad', text: b('Born in day gand (Jyeshtha–Mula junction): hard on the father.', 'दिवागंड (ज्येष्ठा–मूल संधि) में जन्म: पिता के लिए कष्टदायक।'), test: (x) => gandOf(x)?.kind === 'day' },
    { id: 'gd-dusk', tone: 'bad', text: b('Born in twilight gand (Revati–Ashwini junction): hard on the child.', 'संध्यागंड (रेवती–अश्विनी संधि) में जन्म: बालक के लिए कष्टदायक।'), test: (x) => gandOf(x)?.kind === 'dusk' },
    { id: 'gd-abhukta', tone: 'bad', text: b('Born in abhukta mula (last ghati of Jyeshtha or first two of Mula): special arishta.', 'अभुक्त मूल (ज्येष्ठा की अंतिम एक या मूल की आदि दो घटी) में जन्म: विशेष अरिष्ट।'), test: (x) => !!gandOf(x)?.abhukta },
  ],
}

const ownBenSign = (x: RCtx) => x.isBen(moonLord(x))

export const ARISHTA_BHANG: BjTopic = {
  id: 'arishta-bhang',
  part: 'arishta',
  title: b('Arishta-bhang: what cancels the danger', 'अरिष्टभंग योग'),
  pages: '396–397',
  rules: [
    { id: 'ab1', tone: 'good', text: b('A night birth in the bright fortnight with the Moon in the 6th or 8th: cancels all arishta.', 'शुक्ल पक्ष में रात्रि का जन्म हो और छठे, आठवें में चंद्रमा हो तो सर्वारिष्ट नाशक योग।'), test: (x) => x.shukla && !x.isDay && x.inH('Mo', 6, 8) },
    { id: 'ab2', tone: 'good', text: b('Benefics\' signs and navamshas on houses 2, 7, 9, 12, 3, 6, 4.', 'शुभग्रहों की राशि और नवमांश 2, 7, 9, 12, 3, 6, 4 में हों तो अरिष्टनाशक।'), test: (x) => [2, 7, 9, 12, 3, 6, 4].every((hh) => (['Mo', 'Me', 'Ju', 'Ve'] as BjGraha[]).includes(x.lord(hh))) },
    { id: 'ab3', tone: 'good', text: b('The lord of the Moon sign in a kendra, or benefics in kendras.', 'जन्मराशि का स्वामी 1, 4, 7, 10 में हो अथवा शुभग्रह केंद्र में हों तो अरिष्टनाश।'), test: (x) => x.inH(moonLord(x), ...KENDRA) || x.benefics.some((g) => x.inH(g, ...KENDRA)) },
    { id: 'ab4', tone: 'good', text: b('All planets in signs 3, 5, 6, 7, 8, 11 (head-rising).', 'सभी ग्रह 3, 5, 6, 7, 8, 11 राशियों में हों तो अरिष्टनाश।'), test: (x) => SEVEN.every((g) => x.inS(g, 3, 5, 6, 7, 8, 11)) },
    { id: 'ab5', tone: 'good', text: b('The Moon in its own sign, exaltation or a friend\'s sign.', 'चंद्रमा अपनी राशि, उच्चराशि तथा मित्र के गृह में हो तो सर्वारिष्ट नाश।'), test: (x) => x.strong('Mo') },
    { id: 'ab6', tone: 'good', text: b('From the Moon: Jupiter in the 10th, Mercury and Venus in the 12th, malefics in the 12th.', 'चंद्रमा से दसवें में गुरु, बारहवें में बुध, शुक्र और बारहवें में पापग्रह हों तो अरिष्टनाश।'), test: (x) => x.rel('Mo', 'Ju') === 10 && x.rel('Mo', 'Me') === 12 && x.rel('Mo', 'Ve') === 12 },
    { id: 'ab7', tone: 'good', text: b('The Moon in Cancer or Aries in a kendra, aspected by a benefic.', 'कर्क तथा मेष राशि का चंद्रमा केंद्र में हो और शुभ ग्रह से दृष्ट हो तो सर्वारिष्ट नाश।'), test: (x) => x.inS('Mo', 1, 4) && x.inH('Mo', ...KENDRA) && x.benefics.some((g) => g !== 'Mo' && x.aspectsP(g, 'Mo')) },
    { id: 'ab8', tone: 'good', text: b('Cancer, Aries or Taurus rising with Rahu in the lagna.', 'कर्क, मेष और वृष राशि लग्न हो तथा लग्न में राहु हो तो अरिष्ट भंग।'), test: (x) => [1, 2, 4].includes(x.asc) && x.inH('Ra', 1) },
    { id: 'ab9', tone: 'good', text: b('All planets in houses 12, 8, 5, 7, 4, 10, 11 (as the scan reads).', 'सभी ग्रह 12, 8, 5, 7, 4, 10, 11 स्थानों में हों तो अरिष्टनाश (स्कैन के अनुसार)।'), test: (x) => (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as BjGraha[]).every((g) => x.inH(g, 12, 8, 5, 7, 4, 10, 11)) },
    { id: 'ab10', tone: 'good', text: b('The Moon in a benefic\'s sign.', 'चंद्रमा शुभग्रह की राशि का हो तो अरिष्टभंग।'), test: (x) => ownBenSign(x) },
    { id: 'ab11', tone: 'good', text: b('The Moon in a benefic\'s varga in the 6th or 8th.', 'शुभग्रह के वर्ग में गया हुआ चंद्रमा 6, 8 स्थान में हो तो सर्वारिष्टनाश।'), test: (x) => x.inH('Mo', 6, 8) && ownBenSign(x) },
    { id: 'ab12', tone: 'good', text: b('Benefics aspect both the Moon and the lagna.', 'चंद्र और जन्मलग्न को शुभग्रह देखते हों तो अरिष्ट भंग।'), test: (x) => x.benefics.some((g) => g !== 'Mo' && x.aspectsP(g, 'Mo')) && x.aspectors(1).some(x.isBen) },
    { id: 'ab13', tone: 'good', text: b('The Moon in a benefic\'s navamsha in houses 1, 4, 5, 7, 9, 10, aspected by Venus.', 'शुभग्रह की राशि के नवांश में गया हुआ चंद्रमा 1, 4, 5, 7, 9, 10 स्थानों में हो और शुक्र उसे देखता हो तो सर्वारिष्ट नाश।'), test: (x) => { const n = x.d9('Mo'); return !!n && [2, 3, 4, 6, 7, 9, 12].includes(n) && x.inH('Mo', 1, 4, 5, 7, 9, 10) && x.aspectsP('Ve', 'Mo') } },
    { id: 'ab14', tone: 'good', text: b('Strong benefics in kendras and the Sun in the 11th.', 'बलवान शुभग्रह 1, 4, 7, 10 में हों और ग्यारहवें में सूर्य हो तो सर्वारिष्ट नाश।'), test: (x) => x.benefics.some((g) => x.inH(g, ...KENDRA) && x.strong(g)) && x.inH('Su', 11) },
    { id: 'ab15', tone: 'good', text: b('A strong lagna lord aspected by benefics.', 'लग्नेश बलवान हो और शुभग्रह उसे देखते हों तो अरिष्टनाश।'), test: (x) => x.strong(x.lord(1)) && x.benefics.some((g) => x.aspectsP(g, x.lord(1))) },
    { id: 'ab16', tone: 'good', text: b('Mars, Rahu and Saturn in the 3rd, 6th or 11th.', 'मंगल, राहु और शनि 3, 6, 11 स्थानों में हों तो अरिष्टनाशक।'), test: (x) => (['Ma', 'Ra', 'Sa'] as BjGraha[]).every((g) => x.inH(g, 3, 6, 11)) },
    { id: 'ab17', tone: 'good', text: b('Jupiter in a kendra, or in its own sign (Sagittarius, Pisces), or exalted.', 'बृहस्पति 1, 4, 7, 10 में हो या अपनी राशि 9, 12 में हो अथवा उच्च राशि में हो तो सर्वारिष्टनाशक।'), test: (x) => x.inH('Ju', ...KENDRA) || x.inS('Ju', 9, 12, 4) },
    { id: 'ab18', tone: 'good', text: b('All planets in odd signs 1, 3, 5, 7, 9, 11.', 'सभी ग्रह 1, 3, 5, 7, 9, 11 राशियों में हों तो अरिष्टनाशक।'), test: (x) => SEVEN.every((g) => x.s(g) % 2 === 1) },
    { id: 'ab19', tone: 'good', text: b('All planets in friends\' signs.', 'सभी ग्रह मित्रग्रहों की राशियों में हों तो अरिष्टनाश।'), test: (x) => SEVEN.every((g) => x.friendSign(g) || x.own(g)) },
    { id: 'ab20', tone: 'good', text: b('All planets in benefics\' vargas or navamshas.', 'सभी ग्रह शुभग्रहों के वर्ग में या शुभग्रहों के नवांश में हों तो अरिष्टनाशक।'), test: (x) => SEVEN.every((g) => { const n = x.d9(g); return !!n && [2, 3, 4, 6, 7, 9, 12].includes(n) }) },
  ],
}

export const JARAJ: BjTopic = {
  id: 'jaraj',
  part: 'arishta',
  title: b('Jaraj yoga (doubtful parentage)', 'जारज योग'),
  pages: '397–398',
  intro: b('The book lists these as alternatives. They are shown for study only and are not checked against the chart.', 'पुस्तक इन्हें विकल्पों के रूप में देती है। ये केवल अध्ययन के लिए हैं, कुंडली पर जाँचे नहीं जाते।'),
  rules: [
    b('No planet in a kendra and all planets in the 2nd, 6th, 8th and 12th.', '1, 4, 7, 10 में कोई ग्रह न हो, सभी ग्रह 2, 6, 8, 12 में हों।'),
    b('A kendra lord joined with the 3rd lord.', 'केंद्र के स्वामी का तृतीयेश के साथ योग।'),
    b('The 6th or 8th lord with the Moon and Mars in the 4th.', 'छठे या आठवें का स्वामी चंद्र-मंगल से युक्त होकर चतुर्थ में।'),
    b('The 6th and 9th lords joined by malefics.', 'छठे और नौवें के स्वामी पापग्रहों से युक्त।'),
    b('The 2nd, 3rd, 5th and 6th lords in the lagna.', 'द्वितीयेश, तृतीयेश, पंचमेश और षष्ठेश लग्न में।'),
    b('A malefic in the lagna, a benefic in the 7th and Saturn in the 10th.', 'लग्न में पापग्रह, सातवें में शुभग्रह और दसवें में शनि।'),
    b('The Moon in the lagna, Venus in the 5th and Mars in the 3rd.', 'लग्न में चंद्रमा, पंचम में शुक्र और तीसरे में मंगल।'),
    b('The Sun in the lagna and Rahu in the 4th.', 'लग्न में सूर्य, चतुर्थ में राहु।'),
    b('Rahu and Mars in the lagna, the Sun and Moon in the 7th.', 'लग्न में राहु, मंगल और सप्तम में सूर्य, चंद्रमा।'),
    b('The Sun and Moon in one sign unaspected by Jupiter, and the 7th lord in the 2nd with a malefic, aspected by Mars.', 'सूर्य, चंद्र दोनों एक राशि में हों और गुरु उन्हें न देखता हो, एवं सप्तमेश धनस्थान में पापग्रह से युक्त और मंगल से दृष्ट हो।'),
  ].map((text, i) => ({ id: `jj${i + 1}`, text })),
}

export const DEAF_MUTE: BjTopic = {
  id: 'deaf-mute',
  part: 'arishta',
  title: b('Deafness and muteness', 'बधिर और मूक योग'),
  pages: '398–399',
  rules: [
    { id: 'df1', tone: 'bad', text: b('Deaf: Mercury in the 4th from Saturn and the 6th lord in the 6th, 8th or 12th.', 'बधिर: शनि से चतुर्थ में बुध हो और षष्ठेश 6, 8, 12 वें भाव में।'), test: (x) => x.rel('Sa', 'Me') === 4 && [6, 8, 12].includes(x.lordIn(6)) },
    { id: 'df2', tone: 'bad', text: b('Deaf: a full Moon and Venus both joined by enemies.', 'बधिर: पूर्ण चंद्र और शुक्र दोनों शत्रुग्रह से युक्त।'), test: (x) => x.brightMoon && x.all.some((g) => x.conj(g, 'Mo') && ['Ma', 'Me', 'Ra'].includes(g)) && x.all.some((g) => x.conj(g, 'Ve') && ['Su', 'Mo', 'Ra'].includes(g)) },
    { id: 'df3', tone: 'bad', text: b('Deaf: a night birth with Mercury in the 6th and Venus in the 10th.', 'बधिर: रात्रि का जन्म, लग्न से छठे में बुध और दसवें में शुक्र।'), test: (x) => !x.isDay && x.inH('Me', 6) && x.inH('Ve', 10) },
    { id: 'df4', tone: 'bad', text: b('Deaf: Mercury and Venus both in the 12th.', 'बधिर: बारहवें भाव में बुध, शुक्र दोनों।'), test: (x) => x.inH('Me', 12) && x.inH('Ve', 12) },
    { id: 'df5', tone: 'bad', text: b('Deaf: malefics in the 3rd, 5th, 9th and 11th, unaspected by benefics.', 'बधिर: 3, 5, 9, 11 भावों में पापग्रह हों और उन पर शुभग्रहों की दृष्टि न हो।'), test: (x) => [3, 5, 9, 11].every((h) => x.occ(h).some(x.isMal)) && ![3, 5, 9, 11].some((h) => x.aspectors(h).some(x.isBen)) },
    { id: 'df6', tone: 'bad', text: b('Deaf: the 6th lord in the 6th or 12th, unaspected by Saturn.', 'बधिर: षष्ठेश 6, 12वें में हो और शनि की दृष्टि न हो।'), test: (x) => [6, 12].includes(x.lordIn(6)) && !x.aspectsP('Sa', x.lord(6)) },
    { id: 'mu1', tone: 'bad', text: b('Mute: Mercury in Cancer, Scorpio or Pisces aspected by a new Moon.', 'मूक: कर्क, वृश्चिक और मीन में गए बुध को अमावस्या का चंद्रमा देखता हो।'), test: (x) => x.inS('Me', 4, 8, 12) && (x.tithi ?? 0) >= 29 && x.aspectsP('Mo', 'Me') },
    { id: 'mu2', tone: 'bad', text: b('Mute: Mercury and the 6th lord together.', 'मूक: बुध और षष्ठेश दोनों एक साथ।'), test: (x) => x.lord(6) !== 'Me' && x.conj('Me', x.lord(6)) },
    { id: 'mu3', tone: 'bad', text: b('Mute: Jupiter and the 6th lord in the lagna.', 'मूक: गुरु और षष्ठेश लग्न में।'), test: (x) => x.inH('Ju', 1) && x.lordIn(6) === 1 },
    { id: 'mu4', tone: 'bad', text: b('Malefics in Scorpio and Pisces and the Moon at the end of a sign or in Taurus: aspected by malefics, mute for life; by benefics, speaks after five years.', 'वृश्चिक और मीन में पापग्रह हों एवं किसी भी राशि के अंतिम अंशों में या वृष में चंद्र हो: पापग्रहों से दृष्ट हो तो जन्मभर मूक, शुभग्रहों से दृष्ट हो तो पाँच वर्ष के उपरांत बालक बोलता है।'), test: (x) => x.malefics.some((g) => x.inS(g, 8)) && x.malefics.some((g) => x.inS(g, 12)) && (x.deg('Mo') >= 27 || x.inS('Mo', 2)) },
    { id: 'mu5', tone: 'bad', text: b('Mute: cruel planets at a sign junction and the Moon with malefics.', 'मूक: क्रूरग्रह संधि में हों, चंद्रमा पापग्रहों से युक्त हो।'), test: (x) => x.malefics.some((g) => g !== 'Mo' && (x.deg(g) < 1 || x.deg(g) > 29)) && x.malefics.some((g) => x.conj(g, 'Mo')) },
    { id: 'mu6', tone: 'bad', text: b('Mute: a bright-fortnight birth with the Moon and Mars together in the lagna.', 'मूक: शुक्लपक्ष का जन्म हो और चंद्रमा, मंगल का योग लग्न में हो।'), test: (x) => x.shukla && x.inH('Mo', 1) && x.inH('Ma', 1) },
    { id: 'mu7', tone: 'bad', text: b('Mute: Mercury in Cancer, Scorpio or Pisces aspected by the Moon, the Sun in the 4th, malefics aspecting the 6th.', 'मूक: कर्क, वृश्चिक, मीन में बुध चंद्र से दृष्ट, चौथे में सूर्य और छठे को पापग्रह देखते हों।'), test: (x) => x.inS('Me', 4, 8, 12) && x.aspectsP('Mo', 'Me') && x.inH('Su', 4) && x.aspectors(6).some(x.isMal) },
    { id: 'mu8', tone: 'bad', text: b('Mute: a malefic in the 2nd, the 2nd lord debilitated or combust and aspected by malefics, and the Sun with Mercury in Leo.', 'मूक: द्वितीय में पापग्रह, द्वितीयेश नीच या अस्त होकर पापग्रहों से दृष्ट, एवं रवि-बुध का योग सिंह में।'), test: (x) => x.occ(2).some(x.isMal) && (x.debil(x.lord(2)) || x.combust(x.lord(2))) && x.inS('Su', 5) && x.inS('Me', 5) },
    { id: 'mu9', tone: 'bad', text: b('The Sun and Mercury together in Leo: mute.', 'सिंह राशि में रवि, बुध दोनों एक साथ हों तो मूक।'), test: (x) => x.inS('Su', 5) && x.inS('Me', 5) },
  ],
}

export const EYES: BjTopic = {
  id: 'eyes',
  part: 'arishta',
  title: b('Eye disease and blindness', 'नेत्ररोगी योग'),
  pages: '399–401',
  notes: [b('The houses of the eyes are the 2nd (right) and 12th (left).', 'नेत्र-स्थान 2 और 12 हैं।')],
  rules: [
    { id: 'ey1', tone: 'bad', text: b('The 6th lord in the sign of a retrograde planet.', 'वक्री ग्रह की राशि में छठे स्थान का स्वामी हो तो नेत्ररोगी।'), test: (x) => x.retro(x.lord(x.lordIn(6))) && x.lord(x.lordIn(6)) !== x.lord(6) },
    { id: 'ey2', tone: 'bad', text: b('The lagna lord in signs 3, 6, 1 or 8 aspected by Mercury and Mars; the lagna and 8th lords in the 6th: disease of the left eye.', 'लग्नेश 3, 6, 1, 8 राशियों में हो और बुध, मंगल देखते हों। लग्नेश तथा अष्टमेश छठे में हों तो बाएँ नेत्र में रोग।'), test: (x) => (x.inS(x.lord(1), 1, 3, 6, 8) && x.aspectsP('Me', x.lord(1)) && x.aspectsP('Ma', x.lord(1))) || (x.lordIn(1) === 6 && x.lordIn(8) === 6) },
    { id: 'ey3', tone: 'bad', text: b('Venus in the 6th and 8th (as printed): disease of the right eye.', 'छठे और आठवें में शुक्र हो तो दक्षिण नेत्र में रोग।'), test: (x) => x.inH('Ve', 6, 8) },
    { id: 'ey4', tone: 'bad', text: b('The 2nd lord aspected by a benefic (malefic in some texts) and the lagna lord with a malefic: diseased eyes.', 'धनेश शुभग्रह (स्कैन में) से दृष्ट और लग्नेश पापग्रह से युक्त हो तो सरोग नेत्र।'), test: (x) => x.malefics.some((g) => x.conj(g, x.lord(1))) && x.all.some((g) => x.aspectsP(g, x.lord(2))) },
    { id: 'ey5', tone: 'bad', text: b('The 2nd and 12th lords with Saturn, Mars and Gulika.', 'दूसरे और बारहवें के स्वामी शनि, मंगल और गुलिक से युक्त हों तो नेत्र में रोग।'), test: (x) => [x.lord(2), x.lord(12)].some((l) => x.conj(l, 'Sa') && x.conj(l, 'Ma')) },
    { id: 'ey6', tone: 'bad', text: b('The lords of the 2nd and 12th, and their navamsha lords, in malefic signs.', 'नेत्र स्थान 2, 12 के स्वामी तथा नवांश का स्वामी पापग्रह की राशि में हों तो नेत्ररोग।'), test: (x) => [x.lord(2), x.lord(12)].every((l) => x.isMal(x.lord(x.h(l)))) },
    { id: 'ey7', tone: 'bad', text: b('Venus in the lagna or 8th aspected by a cruel planet.', 'लग्न तथा आठवें में शुक्र हो और उस पर क्रूरग्रह की दृष्टि हो तो नेत्ररोग।'), test: (x) => x.inH('Ve', 1, 8) && x.malefics.some((g) => x.aspectsP(g, 'Ve')) },
    { id: 'ey8', text: b('Mars in the lagna in the sleeping (shayana) state: pain in the eyes.', 'शयनावस्था में गया हुआ मंगल लग्न में हो तो नेत्र में पीड़ा।'), test: (x) => x.inH('Ma', 1) && x.avastha('Ma') === 1 },
    { id: 'ey9', tone: 'bad', text: b('The lord of the eyes in the 6th, 8th or 12th from Venus.', 'शुक्र से 6, 8, 12वें स्थान में नेत्र-स्थान का स्वामी हो तो नेत्ररोगी।'), test: (x) => [6, 8, 12].includes(x.rel('Ve', x.lord(2))) || [6, 8, 12].includes(x.rel('Ve', x.lord(12))) },
    { id: 'ey10', tone: 'bad', text: b('The Sun in the 5th or 9th aspected by a malefic: dull eyes.', 'पापग्रह से दृष्ट सूर्य 5, 9 में हो तो निस्तेज नेत्र।'), test: (x) => x.inH('Su', 5, 9) && x.malefics.some((g) => g !== 'Su' && x.aspectsP(g, 'Su')) },
    { id: 'ey11', tone: 'bad', text: b('Venus with the Moon in the 6th, 8th or 12th: night blindness.', 'चंद्र से युक्त शुक्र 6, 8, 12 में हो तो निशांध — रतौंधी।'), test: (x) => x.conj('Ve', 'Mo') && x.inH('Ve', ...DUSTHANA) },
    { id: 'ey12', tone: 'bad', text: b('The lord of the eyes with Venus and the Moon in the lagna: night blindness.', 'नेत्र-स्थान (2, 12) के स्वामी शुक्र, चंद्र से युक्त होकर लग्न में हों तो निशांध योग।'), test: (x) => x.inH('Ve', 1) && x.inH('Mo', 1) && (x.lordIn(2) === 1 || x.lordIn(12) === 1) },
    { id: 'ey13', tone: 'bad', text: b('Mars or the Moon in the lagna aspected by Venus or Jupiter: one-eyed.', 'मंगल या चंद्रमा लग्न में हो और शुक्र, गुरु उसे देखते हों या दोनों में कोई एक देखता हो तो काना।'), test: (x) => (['Ma', 'Mo'] as BjGraha[]).some((g) => x.inH(g, 1) && (x.aspectsP('Ve', g) || x.aspectsP('Ju', g))) },
    { id: 'ey14', tone: 'bad', text: b('The Moon in Leo in the 7th aspected by Mars, or the Sun in Cancer in the 7th aspected by Mars: one-eyed.', 'सिंह का चंद्रमा सातवें में मंगल से दृष्ट हो या कर्क का रवि सातवें में मंगल से दृष्ट हो तो काना।'), test: (x) => (x.inS('Mo', 5) && x.inH('Mo', 7) && x.aspectsP('Ma', 'Mo')) || (x.inS('Su', 4) && x.inH('Su', 7) && x.aspectsP('Ma', 'Su')) },
    { id: 'ey15', tone: 'bad', text: b('The Moon and Venus together in the 7th or 12th: blind in the left eye.', 'चंद्र और शुक्र का योग सातवें या बारहवें में हो तो बाईं आँख का काना।'), test: (x) => x.conj('Mo', 'Ve') && x.inH('Mo', 7, 12) },
    { id: 'ey16', tone: 'bad', text: b('Mars in the 12th: injury to the left eye; Saturn in the 2nd: injury to the right eye.', 'बारहवें में मंगल हो तो वाम नेत्र में एवं दूसरे में शनि हो तो दक्षिण नेत्र में चोट।'), test: (x) => x.inH('Ma', 12) || x.inH('Sa', 2) },
    { id: 'ey17', tone: 'bad', text: b('The lagna and 2nd lords in the 6th, 8th or 12th, the Moon and Sun in a Leo lagna, aspected by Saturn: sightless.', 'लग्नेश और धनेश 6, 8, 12 में हों और चंद्र, सूर्य सिंह लग्न में हों तथा शनि इन्हें देखता हो तो नेत्र ज्योतिहीन।'), test: (x) => [6, 8, 12].includes(x.lordIn(1)) && [6, 8, 12].includes(x.lordIn(2)) && x.asc === 5 && x.inH('Mo', 1) && x.inH('Su', 1) && x.aspects('Sa', 1) },
    { id: 'ey18', tone: 'bad', text: b('The lagna lord with the Sun and Venus in the 6th, 8th or 12th, or the lord of the eyes and the lagna lord with the Sun and Venus there: born blind.', 'लग्नेश सूर्य, शुक्र युत होकर 6, 8, 12 में हो, या नेत्र स्थान के स्वामी और लग्नेश दोनों सूर्य, शुक्र युत होकर 6, 8, 12 में हों तो जन्मांध।'), test: (x) => [6, 8, 12].includes(x.lordIn(1)) && x.conj(x.lord(1), 'Su') && x.conj(x.lord(1), 'Ve') },
    { id: 'ey19', tone: 'bad', text: b('The Moon (as read) and Mars together in the 6th, 8th or 12th: blinded by a fall; Jupiter with the Moon there: blind after 30.', 'चंद्र-मंगल का योग 6, 8, 12 में हो तो गिरने से अंधा; गुरु और चंद्रमा का योग 6, 8, 12 में हो तो 30 वर्ष की आयु के पश्चात् अंधा।'), test: (x) => x.inH('Mo', ...DUSTHANA) && (x.conj('Mo', 'Ma') || x.conj('Mo', 'Ju')) },
    { id: 'ey20', tone: 'bad', text: b('The Moon and Sun both in the 3rd or in a kendra, or Mars in a malefic sign in a kendra: blind through disease.', 'चंद्र और सूर्य दोनों तीसरे में अथवा 1, 4, 7, 10 में हों या पापग्रह की राशि में गया मंगल 1, 4, 7, 10 में हो तो रोग से अंधा।'), test: (x) => (x.conj('Mo', 'Su') && x.inH('Mo', 3, ...KENDRA)) || (x.inH('Ma', ...KENDRA) && malSign(x, 'Ma')) },
    { id: 'ey21', tone: 'bad', text: b('The Sun in Capricorn or Aquarius in the 7th, or benefics in the 6th, 8th or 12th aspected by cruel planets: one-eyed.', 'मकर या कुंभ का सूर्य सातवें में हो या शुभग्रह 6, 8, 12 में हों और उन्हें क्रूरग्रह देखें तो काना।'), test: (x) => (x.inS('Su', 10, 11) && x.inH('Su', 7)) || x.benefics.some((g) => x.inH(g, ...DUSTHANA) && x.malefics.some((m) => x.aspectsP(m, g))) },
    { id: 'ey22', tone: 'bad', text: b('Venus and the lagna lord with the lords of the 2nd and 12th in the 6th, 8th or 12th: blind.', 'शुक्र और लग्नेश दूसरे और बारहवें के स्वामी से युक्त होकर 6, 8, 12 में हों तो अंधा।'), test: (x) => x.inH('Ve', ...DUSTHANA) && x.conj('Ve', x.lord(1)) && (x.conj('Ve', x.lord(2)) || x.conj('Ve', x.lord(12))) },
    { id: 'ey23', tone: 'bad', text: b('Malefics in the 4th and 5th, or the Moon aspected by malefics in the 3rd, 8th or 12th: one-eyed after 25.', 'चौथे, पाँचवें में पापग्रह हों या पापग्रह से दृष्ट चंद्रमा 3, 8, 12 में हो तो 25 वर्ष की आयु के बाद काना।'), test: (x) => (malIn(x, 4) && malIn(x, 5)) || (x.inH('Mo', 3, 8, 12) && x.malefics.some((g) => x.aspectsP(g, 'Mo'))) },
    { id: 'ey24', tone: 'bad', text: b('The Moon and Sun in the 12th unaspected by benefics, or Saturn or Venus in Leo in the lagna: blind in middle age.', 'चंद्र और सूर्य शुभग्रहों से अदृष्ट होते हुए बारहवें में हों या सिंह का शनि या शुक्र लग्न में हो तो मध्यावस्था में अंधा।'), test: (x) => (x.inH('Mo', 12) && x.inH('Su', 12) && !x.aspectors(12).some(x.isBen)) || (x.asc === 5 && (x.inH('Sa', 1) || x.inH('Ve', 1))) },
    { id: 'ey25', tone: 'bad', text: b('Saturn, the Moon and the Sun in the 12th, 2nd and 8th: sightless; the Moon in the 6th, Sun in the 8th, Mars in the 12th: blind from wind and phlegm.', 'शनि, चंद्र, सूर्य क्रमशः 12, 2, 8 में हों तो नेत्रहीन; छठे में चंद्र, आठवें में रवि और बारहवें में मंगल हो तो वात और कफ रोग से अंधा।'), test: (x) => (x.inH('Sa', 12) && x.inH('Mo', 2) && x.inH('Su', 8)) || (x.inH('Mo', 6) && x.inH('Su', 8) && x.inH('Ma', 12)) },
  ],
  derive: (x) => {
    const st = x.avastha('Ma')
    if (st === undefined) return []
    const name = AVASTHAS[st - 1]
    return [b(`Mars is in the ${name.en} state, in house ${x.h('Ma')}.`, `मंगल ${name.hi} अवस्था में है, भाव ${x.h('Ma')} में।`)]
  },
}

export const COMFORT_COURAGE_SERVICE: BjTopic = {
  id: 'comfort',
  part: 'bhava',
  title: b('Happiness, courage and service', 'सुख, साहस और नौकरी योग'),
  pages: '401–402',
  rules: [
    { id: 'sk1', tone: 'bad', text: b('A weak lagna lord in the 6th, 8th or 12th: less happiness.', 'लग्नेश निर्बल होकर 6, 8, 12 में हो तो सुख की कमी।'), test: (x) => [6, 8, 12].includes(x.lordIn(1)) && x.weak(x.lord(1)) },
    { id: 'sk2', tone: 'bad', text: b('Weak lords of the 6th, 8th or 12th sitting in the lagna: less happiness.', '6, 8, 12 के स्वामी कमज़ोर होकर लग्न में बैठे हों तो सुख की कमी।'), test: (x) => [6, 8, 12].some((h) => x.lordIn(h) === 1 && x.weak(x.lord(h))) },
    { id: 'sk3', tone: 'bad', text: b('The 6th and 12th lords in their own signs: little or no happiness.', 'षष्ठेश और व्ययेश अपनी राशि में हों तो सुख का अभाव या अल्पसुख।'), test: (x) => x.lordIn(6) === 6 && x.lordIn(12) === 12 },
    { id: 'sk4', tone: 'bad', text: b('A weak lagna lord: lack of bodily comfort.', 'लग्नेश के निर्बल होने से शारीरिक सुखों का अभाव।'), test: (x) => x.weak(x.lord(1)) },
    { id: 'sk5', tone: 'bad', text: b('Saturn and Mars in the lagna: a sickly body.', 'लग्न में क्रूरग्रह शनि और मंगल रहने से शरीर रोगी।'), test: (x) => x.inH('Sa', 1) && x.inH('Ma', 1) },
    { id: 'sh1', tone: 'good', text: b('A strong lagna lord, or cruel planets\' signs on the 3rd, 6th and 11th: courageous; otherwise lacking courage.', 'लग्नेश बलवान हो या 3, 6, 11 भावों में क्रूरग्रहों की राशियाँ हों तो साहसी, अन्यथा साहसहीन।'), test: (x) => x.strong(x.lord(1)) || [3, 6, 11].every((h) => ['Su', 'Ma', 'Sa'].includes(x.lord(h))) },
    { id: 'nk1', text: b('The 12th lord in the 1st, 2nd, 4th, 5th, 9th or 10th: service (naukari) yoga.', 'व्ययेश 1, 2, 4, 5, 9, 10 में से किसी भाव में हो तो नौकरी योग।'), test: (x) => [1, 2, 4, 5, 9, 10].includes(x.lordIn(12)) },
    { id: 'nk2', text: b('With that yoga, gentle planets (strong Moon, Mercury, Jupiter, Venus, Ketu) or their signs in the 3rd, 6th and 11th: civil service.', 'इस योग के होने पर 3, 6, 11 भावों में सौम्य ग्रह — बलवान चंद्रमा, बुध, गुरु, शुक्र, केतु — हों या इनकी राशियाँ हों तो दीवानी महकमे की नौकरी।'), test: (x) => [1, 2, 4, 5, 9, 10].includes(x.lordIn(12)) && [3, 6, 11].every((h) => ['Mo', 'Me', 'Ju', 'Ve'].includes(x.lord(h))) },
    { id: 'nk3', text: b('Cruel signs on the 3rd, 6th and 11th with a planet in its own sign in one of them: police officer.', '3, 6, 11 भावों में क्रूरग्रहों की राशियाँ हों और इनमें से किसी भाव में स्वगृही ग्रह हो तो पुलिस अफ़सर का योग।'), test: (x) => [1, 2, 4, 5, 9, 10].includes(x.lordIn(12)) && [3, 6, 11].every((h) => ['Su', 'Ma', 'Sa'].includes(x.lord(h))) && [3, 6, 11].some((h) => x.occ(h).some((g) => x.own(g))) },
    { id: 'nk4', text: b('Cruel signs on two of the 3rd, 6th, 11th and gentle on the third, a planet in its own sign there and a strong lagna lord: judge.', '3, 6, 11 में से दो भावों में क्रूरग्रहों की राशियाँ और शेष में सौम्य ग्रहों की राशियाँ हों, इनमें कोई ग्रह स्वगृही हो और लग्नेश बलवान हो तो जज या न्यायाधीश का योग।'), test: (x) => { const cruel = [3, 6, 11].filter((h) => ['Su', 'Ma', 'Sa'].includes(x.lord(h))).length; return [1, 2, 4, 5, 9, 10].includes(x.lordIn(12)) && cruel === 2 && [3, 6, 11].some((h) => x.occ(h).some((g) => x.own(g))) && x.strong(x.lord(1)) } },
    { id: 'nk5', text: b('Cruel signs on the 3rd, 6th and 11th with an exalted planet there: magistrate.', '3, 6, 11 में क्रूर ग्रहों की राशियाँ हों और इनमें कोई ग्रह उच्च का हो तो मजिस्ट्रेट का योग।'), test: (x) => [1, 2, 4, 5, 9, 10].includes(x.lordIn(12)) && [3, 6, 11].every((h) => ['Su', 'Ma', 'Sa'].includes(x.lord(h))) && [3, 6, 11].some((h) => x.occ(h).some((g) => x.exalted(g))) },
  ],
}

