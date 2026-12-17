// ─────────────────────────────────────────────────────────────
//  rules/women.ts — chapter 3, book pages 515–520: a woman's
//  horoscope — nature, marriage, planets in the 7th, children,
//  a husband living away, and the husband's qualities.
//  Checked only on charts marked female. The widowhood rules
//  are shown for study and are never applied to a chart.
// ─────────────────────────────────────────────────────────────

import { bi, SIGN_LORD, type BjGraha } from '../common'
import { MOVABLE, type BjRule, type BjTopic, type RCtx } from './ctx'
import type { Rashi } from '@/types/astrology'

const b = bi
const r = (id: string, en: string, hi: string, test?: (x: RCtx) => boolean, tone: BjRule['tone'] = 'good'): BjRule =>
  ({ id, text: b(en, hi), tone, test: test ? (x) => x.female && test(x) : undefined })
const ODD = [1, 3, 5, 7, 9, 11]
const MALS: BjGraha[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']
const navLordOf7 = (x: RCtx): BjGraha | null => {
  // navamsha of the 7th cusp is not stored; use the 7th lord's navamsha sign as its proxy
  const n = x.d9(x.lord(7))
  return n ? SIGN_LORD[n] : null
}
const in7SignOrNav = (x: RCtx, g: BjGraha) => SIGN_LORD[x.signOf(7)] === g || navLordOf7(x) === g

export const WOMEN: BjTopic = {
  id: 'women',
  part: 'women',
  title: b('A woman\'s horoscope', 'स्त्रीजातक'),
  pages: '515–520',
  intro: b('Everything said for a man\'s chart holds for a woman\'s too, but yogas that spoke of the wife in a man\'s chart speak of the husband — his rise, fall, nature and qualities — in a woman\'s. Judge her body from the lagna or Moon, children from the 5th, marital fortune from the 7th and the husband\'s life from the 8th.', 'पुरुष जातक के लिए बताया गया फल स्त्रीजातक के संबंध में भी समझें; किंतु जो योग पुरुष की कुंडली में स्त्री के सूचक थे, वे स्त्री की कुंडली में पति की उन्नति-अवनति, स्वभाव, गुण के सूचक हैं। लग्न या चंद्रमा से शारीरिक स्थिति, पंचम से संतान, सप्तम से सौभाग्य और अष्टम से पति के आयु संबंध में विचार।'),
  notes: [
    b('To judge a woman\'s nature, weigh the benefic and malefic aspects together.', 'नारी की कुंडली में उसके स्वभाव का निर्णय करने के लिए अशुभ, शुभग्रहों की दृष्टि का मिलान कर लेना आवश्यक है।'),
  ],
  rules: [
    r('wm1', 'The lagna and Moon in odd signs: a masculine bearing, independent and unconventional in conduct (as the book has it).', 'लग्न और चंद्रमा 1, 3, 5, 7, 9, 11वीं राशि में स्थित हों तो पुरुष की आकृति वाली, स्वच्छंद आचरण वाली।', (x) => ODD.includes(x.asc) && ODD.includes(x.s('Mo')), 'mixed'),
    r('wm2', 'The lagna and Moon in even signs: beautiful, of good character, devoted.', 'लग्न तथा चंद्रमा 2, 4, 6, 8, 10, 12वीं राशि में हों तो सुंदरी, शीलवती, पतिव्रता।', (x) => !ODD.includes(x.asc) && !ODD.includes(x.s('Mo'))),
    r('wm3', 'The lagna and Moon in odd signs aspected by benefics: a mixed nature; by malefics: a difficult nature. In even signs aspected by cruel planets: a middling nature.', 'लग्न और चंद्रमा विषम राशि में हों तथा शुभग्रह की दृष्टि हो तो मिश्रित स्वभाव की; पापग्रह दृष्ट या युत हों तो दुष्ट स्वभाव की; समराशियों में लग्न, चंद्रमा हों और उन पर क्रूर ग्रहों की दृष्टि हो तो मध्यम स्वभाव की।', (x) => x.aspectors(1).length > 0, 'mixed'),
    r('wm4', 'Mars, Mercury, Jupiter and Venus in even signs: learned, virtuous, renowned and gifted.', '2, 4, 6, 8, 10, 12 राशियों में मंगल, बुध, गुरु और शुक्र हों तो वह नारी विदुषी, साध्वी, विख्यात और गुणवती।', (x) => (['Ma', 'Me', 'Ju', 'Ve'] as BjGraha[]).every((g) => !ODD.includes(x.s(g)))),
    r('wm5', 'Saturn in the 7th aspected by malefics: may stay unmarried; stronger if the 7th lord is afflicted and a malefic is in the 7th. The 7th lord with Saturn: marriage at an older age.', 'सप्तम भाव में शनि पापग्रहों से दृष्ट हो तो आजन्म अविवाहित; सप्तमेश पापयुत या दृष्ट हो तथा सप्तम में पापग्रह हो तो यह योग विशेष बलवान। सप्तमेश शनि के साथ हो तो बड़ी आयु में विवाह।', (x) => (x.inH('Sa', 7) && x.malefics.some((g) => g !== 'Sa' && x.aspects(g, 7))) || x.conj(x.lord(7), 'Sa'), 'bad'),
    r('w7su', 'The Sun in the 7th: a sharp nature, little of the husband\'s love, harsh speech.', 'सप्तम स्थान में सूर्य हो तो नारी दुष्ट स्वभाव, पति-प्रेम से वंचित और कर्कशा।', (x) => x.inH('Su', 7), 'bad'),
    r('w7mo', 'The Moon in the 7th: gentle and modest; exalted: clothes, ornaments, wealth and beauty.', 'सप्तम में चंद्रमा हो तो कोमल स्वभाव की, लज्जाशील; उच्च का चंद्रमा हो तो वस्त्र, आभूषण वाली, धनिक और सुंदरी।', (x) => x.inH('Mo', 7)),
    r('w7ma', 'Mars in the 7th: little marital fortune; with Saturn in Cancer or Leo: loose conduct, harsh nature.', 'सप्तम में मंगल हो तो नारी सौभाग्यहीन, कुकर्मरत; कर्क या सिंह राशि में शनैश्चर के साथ मंगल हो तो व्यभिचारिणी, बुरे स्वभाव की।', (x) => x.inH('Ma', 7), 'bad'),
    r('w7me', 'Mercury in the 7th: ornaments, learning, good fortune, the husband\'s beloved; exalted: a writer, a handsome husband, wealth and many comforts.', 'सप्तम में बुध हो तो नारी आभूषण वाली, विदुषी, सौभाग्यशालिनी और पति की प्यारी; उच्च राशि का बुध हो तो लेखिका, सुंदर पति वाली, धनी और नाना प्रकार के ऐश्वर्य को भोगने वाली।', (x) => x.inH('Me', 7)),
    r('w7ju', 'Jupiter in the 7th: devoted, wealthy, gifted and happy; with the Moon in Cancer: of rare beauty.', 'सप्तम स्थान में गुरु हो तो नारी पतिव्रता, धनी, गुणवती और सुखी; चंद्रमा कर्क राशि में और गुरु सप्तम में हो तो साक्षात रति स्वरूपा।', (x) => x.inH('Ju', 7)),
    r('w7ve', 'Venus in the 7th: an excellent, gifted, wealthy, brave husband skilled in love; she herself refined, with fine clothes and ornaments.', 'सप्तम में शुक्र हो तो नारी का पति श्रेष्ठ, गुणवान, धनी, वीर, कामकला में प्रवीण तथा वह नारी स्वयं रसिका और सुंदर वस्त्राभूषणों वाली।', (x) => x.inH('Ve', 7)),
    r('w7sa', 'Saturn in the 7th: a husband sickly, poor, addicted or weak; exalted Saturn: a rich, gifted, well-behaved husband.', 'सप्तम में शनि हो तो उस नारी का पति रोगी, दरिद्र, व्यसनी, निर्बल; उच्च का शनि हो तो पति धनिक, गुणवान, शीलवान और कामकला का विज्ञ।', (x) => x.inH('Sa', 7), 'mixed'),
    r('w7ra', 'Rahu in the 7th: brings blame on the family, unhappy, little joy of the husband; exalted Rahu: a handsome, healthy husband.', 'सप्तम स्थान में राहु हो तो नारी अपने कुल को दोष लगाने वाली, दुःखी, पतिसुख से वंचित; राहु उच्च का हो तो सुंदर और स्वस्थ पति।', (x) => x.inH('Ra', 7), 'mixed'),
    r('wc1', 'The Moon in Taurus, Virgo, Leo or Scorpio: few children.', 'चंद्रमा वृष, कन्या, सिंह और वृश्चिक राशियों में से किसी राशि में हो तो अल्पसंतान वाली।', (x) => x.inS('Mo', 2, 6, 5, 8), 'mixed'),
    r('wc2', 'Sagittarius or Pisces on the 5th with Jupiter there, or a cruel aspect on the 5th: no children.', 'पंचम भाव में धनु या मीन राशि हो, गुरु पंचम भाव में स्थित हो या पंचम भाव पर क्रूर ग्रहों की दृष्टि हो तो संतान नहीं।', (x) => ([9, 12].includes(x.signOf(5)) && x.inH('Ju', 5)) || x.aspectors(5).some((g) => MALS.includes(g)), 'bad'),
    r('wc3', 'A malefic\'s sign on the 7th or malefic aspect on it: no or few children. Mars in the 5th and Rahu in the 7th: no children. Saturn or Jupiter in the 5th lord\'s navamsha: no children.', 'सप्तम भाव में पापग्रह की राशि हो अथवा सप्तम भाव पापग्रह से दृष्ट हो तो संतान नहीं या कम। मंगल पंचम में और राहु सप्तम में हो तो संतान का अभाव। पंचमेश के नवांश में शनि या गुरु स्थित हो तो भी संतान नहीं।', (x) => (x.inH('Ma', 5) && x.inH('Ra', 7)) || ([1, 8, 10, 11].includes(x.signOf(7)) && x.aspectors(7).some((g) => MALS.includes(g))), 'bad'),
    r('wc4', 'The Sun or Rahu in the 7th, or Venus or Jupiter in the 8th: children may not survive.', 'सप्तम स्थान में सूर्य या राहु हो अथवा अष्टम स्थान में शुक्र या गुरु हो तो संतान जीवित नहीं रहती।', (x) => x.inH('Su', 7) || x.inH('Ra', 7) || x.inH('Ve', 8) || x.inH('Ju', 8), 'bad'),
    r('wc5', 'The Moon or Mercury in the 7th: daughters; Jupiter or Venus in the 5th: many sons.', 'सप्तम स्थान में चंद्रमा या बुध हो तो कन्याओं को जन्म देने वाली; पंचम स्थान में गुरु या शुक्र हो तो बहुत पुत्रों को जन्म।', (x) => x.inH('Mo', 7) || x.inH('Me', 7) || x.inH('Ju', 5) || x.inH('Ve', 5), 'mixed'),
    r('wc6', 'In the 5th — Sun: one son; Mars: three; Jupiter: five; Moon: two daughters; Mercury: four; Venus: seven.', 'पंचम भाव में सूर्य हो तो एक पुत्र, मंगल हो तो तीन पुत्र, गुरु हो तो पाँच पुत्र; चंद्रमा के रहने से दो कन्याएँ, बुध के रहने से चार और शुक्र के रहने से सात कन्याएँ।', (x) => x.occ(5).some((g) => ['Su', 'Ma', 'Ju', 'Mo', 'Me', 'Ve'].includes(g)), 'mixed'),
    r('wc7', 'Venus in the 9th: six daughters; Rahu in the 7th: no children or two daughters.', 'नवम स्थान में शुक्र हो तो छह कन्याएँ, सप्तम राहु हो तो संतानाभाव या दो कन्याएँ।', (x) => x.inH('Ve', 9) || x.inH('Ra', 7), 'mixed'),
    r('wc8', 'Moon sign Taurus, Leo, Virgo or Scorpio: few sons, but benefics in those signs give handsome children.', 'जिन नारियों की जन्मराशि वृष, सिंह, कन्या और वृश्चिक हो तो उनके पुत्र कम; इन्हीं राशियों में शुभग्रह स्थित हों तो संतान सुंदर।', (x) => x.inS('Mo', 2, 5, 6, 8), 'mixed'),
    r('wc9', 'Three malefics in or aspecting the 5th with the 5th lord in an enemy\'s sign: barren.', 'पंचम स्थान में तीन पापग्रह हों या पंचम पर तीन पापग्रहों की दृष्टि हो और पंचमेश शत्रुराशि में हो तो नारी वंध्या।', (x) => (x.occ(5).filter((g) => MALS.includes(g)).length >= 3 || x.aspectors(5).filter((g) => MALS.includes(g)).length >= 3) && x.enemySign(x.lord(5)), 'bad'),
    r('wc10', 'The Moon and Mercury in the 8th: kakavandhya (one child only). Mercury, Jupiter and Venus in the 8th: miscarriage or a child lost.', 'अष्टम स्थान में चंद्रमा और बुध हों तो काकवंध्या योग। अष्टम में बुध, गुरु और शुक्र हों तो गर्भनाश या संतान होकर मर जाती है।', (x) => (x.inH('Mo', 8) && x.inH('Me', 8)) || (x.inH('Me', 8) && x.inH('Ju', 8) && x.inH('Ve', 8)), 'bad'),
    r('wc11', 'Mars in the 7th aspected by Saturn, or Saturn and Mars both in the 7th: miscarriage or very few children.', 'सप्तम स्थान में मंगल हो और उस पर शनि की दृष्टि हो, अथवा शनि, मंगल दोनों ही सप्तम स्थान में हों तो गर्भपात या बहुत ही कम संतान।', (x) => x.inH('Ma', 7) && (x.aspects('Sa', 7) || x.inH('Sa', 7)), 'bad'),
    r('wp1', 'A movable lagna, or the lagna and 3rd lords in movable signs: the husband lives away from home.', 'जन्मलग्न चर राशि में हो तो नारी का पति प्रवासी; चर राशियों में लग्नेश और तृतीयेश हों तो भी पति प्रवासी।', (x) => MOVABLE.includes(x.asc) || (MOVABLE.includes(x.s(x.lord(1))) && MOVABLE.includes(x.s(x.lord(3)))), 'mixed'),
    r('wh1', 'Taurus or Libra on the 7th with a Venus navamsha: a fortunate husband.', 'सप्तम भाव में 2, 7 राशि हो तथा शुक्र का नवांश हो तो पति भाग्यवान।', (x) => [2, 7].includes(x.signOf(7) as Rashi)),
    r('wh2', 'The Sun\'s sign or navamsha on the 7th: a husband learned, a writer, a thinker, an officer, of mild passion.', 'सप्तम में सूर्य की राशि या सूर्य का नवांश हो तो मंद रति करने वाला, विद्वान, लेखक, विचारक अफसर पति।', (x) => in7SignOrNav(x, 'Su')),
    r('wh3', 'The Moon\'s sign or navamsha on the 7th: a husband loving, gentle, kind, learned, refined, rich, a trader.', 'सप्तम भाव में चंद्रमा हो या चंद्रमा का नवांश हो तो कामी, कोमल स्वभाव का, दयालु, विद्वान, रसिक, धनी, व्यापारी पति।', (x) => in7SignOrNav(x, 'Mo') || x.inH('Mo', 7)),
    r('wh4', 'Mars\' sign or navamsha on the 7th: a husband angry, a landholder or farmer, rich, violent, with vices.', 'सप्तम में मंगल की राशि या मंगल का नवांश हो तो क्रोधी, ज़मींदार, कृषक, धनी, हिंसक, व्यसनी और नीच प्रकृति का पति।', (x) => in7SignOrNav(x, 'Ma'), 'mixed'),
    r('wh5', 'Mercury\'s sign or navamsha on the 7th: a husband learned, a researcher, historian, poet, writer-editor, magistrate, rich, clever.', 'सप्तम भाव में बुध की राशि या बुध का नवांश हो तो विद्वान, शोधक, इतिहासज्ञ, कवि, लेखक-संपादक, मजिस्ट्रेट, धनी, रतिज्ञ, कामी, मायावी और चतुर पति।', (x) => in7SignOrNav(x, 'Me')),
    r('wh6', 'Jupiter\'s sign or navamsha on the 7th: a husband gifted, an expert, self-giving, devoted to his wife, serving, a minister or judge, a little greedy and irritable, righteous, a keeper of tradition.', 'सप्तम भाव में गुरु की राशि या गुरु का नवांश हो तो गुणवान, विशेषज्ञ, त्यागी, पत्नीभक्त, सेवापरायण, मंत्री, न्यायाधीश, लोभी, चिड़चिड़ा, धर्मात्मा और प्राचीन परंपरा का पोषक पति।', (x) => in7SignOrNav(x, 'Ju')),
    r('wh7', 'Saturn\'s sign or navamsha on the 7th: a husband foolish, addicted, angry, lazy, of ordinary wealth and irritable.', 'सप्तम में शनि की राशि या शनि का नवांश हो तो मूर्ख, व्यसनी, क्रोधी, आलसी, साधारण धनी और चिड़चिड़े स्वभाव का पति।', (x) => in7SignOrNav(x, 'Sa'), 'bad'),
  ],
}

export const WIDOWHOOD: BjTopic = {
  id: 'widowhood',
  part: 'women',
  title: b('Vaidhavya yogas (study)', 'वैधव्य योग (अध्ययन)'),
  pages: '516–517',
  intro: b('Shown for study only and never applied to a chart. Each needs strong confirmation from many factors.', 'केवल अध्ययन हेतु; किसी कुंडली पर लागू नहीं किए गए। प्रत्येक योग की अनेक कारकों से पुष्टि आवश्यक है।'),
  rules: ([
    ['Mars in the 7th with malefic aspects on the 7th.', 'सप्तम भाव में मंगल हो तथा सप्तम भाव पर पापग्रहों की दृष्टि हो।'],
    ['Three or four malefics in the 7th or 8th from the lagna or Moon.', 'लग्न या चंद्रमा से सप्तम या अष्टम भाव में तीन-चार पापग्रह हों।'],
    ['Rahu in a sign of Mars, with a malefic, in the 8th or 12th.', 'मंगल की राशि में स्थित राहु पापग्रह से युत होकर 8 या 12वें भाव में हो।'],
    ['Malefics in the lagna and 7th (seven or eight years after marriage, as the book has it); Saturn and Mars both in the 7th, 8th or 12th from the Moon aspected by malefics.', 'लग्न और सप्तम भाव में पापग्रह हों; चंद्रमा से 7वें, 8वें और 12वें भाव में शनि, मंगल दोनों हों तथा वे पापग्रहों से दृष्ट हों।'],
    ['A waning Moon in a debilitation or combust sign, in the 6th or 8th.', 'क्षीण चंद्रमा, नीच या अस्तंगत राशि, चंद्रमा छठे या आठवें भाव में हो।'],
    ['The 6th and 8th lords in the 6th or 12th touched by malefics.', 'षष्ठेश और अष्टमेश 6, 12वें भाव में पापग्रहयुत या दृष्ट हों।'],
    ['The 8th lord in the 7th and the 7th lord in the 8th, either or both aspected by malefics.', 'अष्टमेश सप्तम भाव में और सप्तमेश अष्टम भाव में हों तथा दोनों या एक स्थान पापग्रहों से दृष्ट हो।'],
    ['Any two of Mars, Saturn, Rahu and the Sun 7th from the Moon.', 'चंद्रमा से सातवें भाव में मंगल, शनि, राहु और सूर्य इन चारों में से कोई दो ग्रह हों।'],
  ] as [string, string][]).map(([en, hi], i): BjRule => ({ id: `vd${i + 1}`, text: b(en, hi), tone: 'bad' })),
}
