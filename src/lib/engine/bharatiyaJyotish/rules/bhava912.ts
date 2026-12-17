// ─────────────────────────────────────────────────────────────
//  rules/bhava912.ts — chapter 3, book pages 473–483: the 9th
//  (fortune), 10th (work, father), 11th (gains) and 12th
//  (expense) houses, each with its lord in the twelve houses.
// ─────────────────────────────────────────────────────────────

import { bi, type Bi, type BjGraha } from '../common'
import { AIR_SIGNS, DUAL, DUSTHANA, EARTH_SIGNS, FIRE_SIGNS, FIXED, KENDRA, MOVABLE, N, WATER_SIGNS, type BjRule, type BjTopic, type RCtx } from './ctx'
import type { Rashi } from '@/types/astrology'

const b = bi
const r = (id: string, en: string, hi: string, test?: (x: RCtx) => boolean, tone: BjRule['tone'] = 'good'): BjRule => ({ id, text: b(en, hi), tone, test })
const ord = (i: number) => `${i}${['st', 'nd', 'rd'][i - 1] ?? 'th'}`
const K10 = [1, 4, 5, 7, 9, 10]
const lordRules = (prefix: string, house: number, list: Bi[], tone: (i: number) => BjRule['tone'] = () => 'mixed'): BjRule[] =>
  list.map((text, i) => ({ id: `${prefix}${i + 1}`, text: b(`In the ${ord(i + 1)}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), tone: tone(i + 1), test: (x: RCtx) => x.lordIn(house) === i + 1 }))
const SEVEN: BjGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

// ── 9th house ───────────────────────────────────────────────

const BHAGYODAYA_AGE: Partial<Record<BjGraha, number>> = { Su: 22, Mo: 24, Ma: 28, Me: 32, Ju: 16, Ve: 25, Sa: 36, Ra: 42 }

const JU_ASPECT_ONE: [BjGraha, string, string][] = [
  ['Su', 'like a ruler, member of assemblies, a people\'s representative', 'राजा के समान, धारासभाओं का सदस्य, जनता का प्रतिनिधि'],
  ['Mo', 'pleasure-loving, of handsome body', 'विलासी, सुंदरदेही'],
  ['Ma', 'owns gold and precious metals', 'कांचन, हिरण्य आदि मूल्यवान धातुओं वाला'],
  ['Me', 'wealthy', 'धनी'],
  ['Ve', 'rich in cattle, grain and property', 'पशु, धनधान्य आदि संपत्ति से युक्त'],
  ['Sa', 'owner of many kinds of movable and fixed property', 'चल-अचल नाना प्रकार की संपत्ति का स्वामी'],
]
const JU_ASPECT_TWO: [BjGraha, BjGraha, string, string][] = [
  ['Su', 'Ma', 'wealth, gems and gold, bold, brave, valorous, a large family', 'ऐश्वर्य, रत्न, स्वर्ण आदि संपत्ति से युक्त, साहसी, धीरवीर, पराक्रमी और बड़े परिवार वाला'],
  ['Su', 'Me', 'handsome, fortunate, husband of a beautiful wife, rich, poet, writer, researcher, editor and scholar', 'सुंदर, भाग्यवान, सुंदर स्त्री का पति, धनी, कवि, लेखक, संशोधक, संपादक और विद्वान'],
  ['Su', 'Ve', 'enterprising, artistic, famous, refined, happy and modest', 'उद्यमी, कलाविद, यशस्वी, सुरुचिसंपन्न, सुखी और नम्र'],
  ['Su', 'Sa', 'leader, representative, treasurer, renowned, magistrate, judge and collector', 'नेता, प्रतिनिधि, कोषाध्यक्ष, प्रख्यात, मजिस्ट्रेट, न्यायाधीश और संग्रहकर्ता'],
  ['Mo', 'Ma', 'commander, famous, member of assemblies, minister, happy, fortunate, clever and respected', 'सेनापति, कीर्तिवान, धारासभा का सदस्य, मंत्री, सुखी, भाग्यवान, चतुर और मान्य'],
  ['Mo', 'Me', 'great comfort, brilliant, forgiving, learned, poet, storyteller, loves music', 'उत्तम सुख प्राप्त करने वाला, तेजस्वी, क्षमावान, विद्वान, कवि, कहानीकार और संगीतप्रिय'],
  ['Mo', 'Ve', 'wealthy, dutiful, without children and troubled by family', 'धनिक, कर्तव्यपरायण, संतानहीन और कुटुंब से दुःखी'],
  ['Mo', 'Sa', 'proud, lives abroad, happy in middle life, unhappy and troubled late in life', 'अभिमानी, प्रवासी, मध्यावस्था में सुखी, अंतिम जीवन में दुःखी और कष्ट प्राप्त करने वाला'],
  ['Ma', 'Me', 'clever, well behaved, a singer, owns land, famed for learning, keeps his word, respected', 'चतुर, सुशील, गायक, भूमिपति, विद्या द्वारा यशोपार्जन करने वाला, प्रतिज्ञा पूर्ण करने वाला और मान्य'],
  ['Ma', 'Ve', 'wealthy, learned, goes abroad, brilliant, sattvic, clever, respected and governs', 'धनिक, विद्वान, विदेश जाने वाला, तेजस्वी, सात्त्विक, चतुर, लब्धप्रतिष्ठ और शासन करने वाला'],
  ['Ma', 'Sa', 'low, a talebearer, envious, travels abroad, base by nature, full of wealth and grain', 'नीच, पिशुन, द्वेषी, विदेश यात्रा करने वाला, नीच प्रकृति, धन-धान्य से परिपूर्ण'],
]

export const BHAGYA: BjTopic = {
  id: 'bhagya',
  part: 'bhava',
  title: b('The 9th house: fortune and dharma', 'नवम भाव: भाग्य और धर्म'),
  pages: '473–475',
  intro: b('The 9th house shows fortune, dharma and deeds. A strong 9th lord makes one fortunate.', 'नवम से भाग्य और धर्म-कर्म के संबंध में विचार किया जाता है। भाग्येश के बलवान होने से जातक भाग्यशाली होता है।'),
  notes: [
    b('Fortune rises after marriage when the 7th lord or Venus is in the 3rd, 6th, 10th, 11th or 7th.', 'सप्तमेश या शुक्र 3, 6, 10, 11, 7वें स्थान में हो तो विवाह के बाद भाग्योदय।'),
    b('Year of rising fortune by the 9th lord: Sun 22, Moon 24, Mars 28, Mercury 32, Jupiter 16, Venus 25, Saturn 36, Rahu 42.', 'भाग्येश रवि हो तो 22वें, चंद्र 24वें, मंगल 28वें, बुध 32वें, गुरु 16वें, शुक्र 25वें, शनि 36वें और राहु हो तो 42वें वर्ष में भाग्योदय।'),
  ],
  rules: [
    r('bg1', 'A strong 9th lord: fortunate.', 'भाग्येश के बलवान होने से जातक भाग्यशाली।', (x) => x.strong(x.lord(9))),
    r('bg2', 'Many planets aspect the 9th: help from many people when fortune rises.', 'भाग्यभवन पर अनेक ग्रहों की दृष्टि हो तो भाग्योदय के समय अनेक व्यक्तियों की सहायता।', (x) => x.aspectors(9).length >= 3),
    r('bg3', 'The 9th lord in the 6th, 8th or 12th in an enemy\'s sign: fortune is not good.', 'भाग्येश 6, 8, 12वें भाव में शत्रुगृह में बैठा हो तो भाग्य उत्तम नहीं।', (x) => DUSTHANA.includes(x.lordIn(9)) && x.enemySign(x.lord(9)), 'bad'),
    r('bg4', 'The 11th lord in the 9th: a yoga for service (employment).', 'भाग्यस्थान में लाभेश बैठा हो तो नौकरी का योग।', (x) => x.lordIn(11) === 9, 'mixed'),
    r('bg5', 'The 2nd lord in the 11th joined or aspected by the 10th lord: fortunate.', 'धनेश लाभ में गया हो और दशमेश से युत या दृष्ट हो तो भाग्यवान।', (x) => x.lordIn(2) === 11 && x.touched(x.lord(2), [x.lord(10)])),
    r('bg6', 'The 11th lord in the 9th joined or aspected by the 10th lord: fortunate.', 'लाभेश नौवें भाव में हो और दशमेश से युत या दृष्ट हो तो भाग्यवान।', (x) => x.lordIn(11) === 9 && x.touched(x.lord(11), [x.lord(10)])),
    r('bg7', 'The 9th lord in the 2nd joined or aspected by the 10th lord: fortunate.', 'नवमेश धन भाव में गया हो और दशमेश से युत या दृष्ट हो तो भाग्यवान।', (x) => x.lordIn(9) === 2 && x.touched(x.lord(9), [x.lord(10)])),
    r('bg8', 'The 11th lord in the 9th, 2nd lord in the 11th and 9th lord in the 2nd, touched by the 10th lord: very fortunate.', 'लाभेश नवम भाव में, धनेश लाभ भाव में, नवमेश धन भाव में हो और दशमेश से युत या दृष्ट हो तो महाभाग्यवान।', (x) => x.lordIn(11) === 9 && x.lordIn(2) === 11 && x.lordIn(9) === 2),
    r('bg9', 'The 9th joined or aspected by Jupiter and Venus, or the 9th lord with them, or the lagna and 2nd lords in the 5th or 9th, or the 9th lord in the lagna: fortunate.', 'नवम भाव गुरु और शुक्र से युत, दृष्ट हो या भाग्येश गुरु, शुक्र से युत हो या लग्नेश और धनेश पंचम या नवम में हों, नवमेश लग्न भाव में गया हो तो भाग्यवान।', (x) => (x.touchedH(9, ['Ju']) && x.touchedH(9, ['Ve'])) || (x.conj(x.lord(9), 'Ju') && x.conj(x.lord(9), 'Ve')) || ([5, 9].includes(x.lordIn(1)) && [5, 9].includes(x.lordIn(2))) || x.lordIn(9) === 1),
    r('bg10', 'The 7th lord or Venus in the 3rd, 6th, 10th, 11th or 7th: fortune rises after marriage.', 'सप्तमेश या शुक्र 3, 6, 10, 11, 7वें स्थान में हो तो विवाह के बाद भाग्योदय।', (x) => [3, 6, 7, 10, 11].includes(x.lordIn(7)) || x.inH('Ve', 3, 6, 7, 10, 11)),
    r('bs1', 'Jupiter or Venus in the 9th: minister, adviser in government, council member, parliamentary secretary, clerk to a chief justice — only when exalted, with a benefic aspect on the 9th.', 'नवम भाव में गुरु या शुक्र स्थित हो तो मंत्री, शासनकार्य में सहयोग या परामर्श देने वाला, कौंसिल का मेंबर, पार्लमेंट-सेक्रेटरी और प्रधान न्यायाधीश का पेशकार — यह फल गुरु या शुक्र के उच्च राशि में रहने पर ही; नवम पर शुभदृष्टि भी अपेक्षित।', (x) => (['Ju', 'Ve'] as BjGraha[]).some((g) => x.inH(g, 9) && x.exalted(g)) && x.aspectors(9).some(x.isBen)),
    ...JU_ASPECT_ONE.map(([g, en, hi], i) => r(`bs2${String.fromCharCode(97 + i)}`, `Jupiter in the 9th aspected by ${N(g).en}: ${en}.`, `नवमस्थ गुरु को ${N(g).hi} देखता हो तो ${hi}।`, (x) => x.inH('Ju', 9) && x.aspectsP(g, 'Ju'))),
    ...JU_ASPECT_TWO.map(([g1, g2, en, hi], i) => r(`bs3${String.fromCharCode(97 + i)}`, `Jupiter in the 9th aspected by ${N(g1).en} and ${N(g2).en}: ${en}.`, `नवमस्थ गुरु को ${N(g1).hi}-${N(g2).hi} देखते हों तो ${hi}।`, (x) => x.inH('Ju', 9) && x.aspectsP(g1, 'Ju') && x.aspectsP(g2, 'Ju'), g1 === 'Ma' && g2 === 'Sa' ? 'mixed' : 'good')),
  ],
  derive: (x) => {
    const l9 = x.lord(9)
    const age = BHAGYODAYA_AGE[l9]
    return age ? [b(`The 9th lord is ${N(l9).en}: fortune rises around year ${age}.`, `भाग्येश ${N(l9).hi} है: लगभग ${age}वें वर्ष में भाग्योदय।`)] : []
  },
}

export const NINTH_LORD: BjTopic = {
  id: 'ninth-lord',
  part: 'bhava',
  title: b('The 9th lord in the twelve houses', 'द्वादश भावों में भाग्येश का फल'),
  pages: '475–476',
  notes: [b('If the 9th lord is a cruel planet, the native is of poor judgment and low deeds.', 'यदि भाग्येश क्रूर ग्रह हो तो जातक दुर्बुद्धि और नीचकार्यरत होता है।')],
  rules: lordRules('nl', 9, [
    b('Righteous, devout, valorous, thrifty, in government work, intelligent, learned, gentle, drawn to noble work.', 'धर्मात्मा, श्रद्धालु, पराक्रमी, कृपण, राज-कार्य करने वाला, बुद्धिमान, विद्वान, कोमल प्रकृति का और श्रेष्ठ कार्यों में अभिरुचि रखने वाला।'),
    b('Of good character, renowned, truthful, generous, righteous, wealthy, prosperous and respected.', 'शीलवान, प्रख्यात, सत्यप्रिय, दानी, धर्मात्मा, धनिक, ऐश्वर्यवान और मान्य।'),
    b('Loves his kin, shelters orphans and helps relatives in every way.', 'बंधुओं से प्रेम करने वाला, अनाथों का आश्रयदाता और कुटुंबियों को सब प्रकार से सहायता देने वाला।'),
    b('Devoted to the father, learned, famous, of good deeds, generous, gives joy to friends, industrious, brilliant and lively.', 'पिता का भक्त, विद्वान, कीर्तिवान, सत्कार्यरत, दानी, मित्रवर्ग को सुख देने वाला, उद्योगी, तेजस्वी और चपल।'),
    b('Virtuous, serves gods, the learned and teachers, good sons, gains fame through children, always serves the mother.', 'पुण्यात्मा, देव-द्विज और गुरु की सेवा में तत्पर, सुपुत्रवान, संतान द्वारा यश प्राप्त करने वाला और माता की सेवा में सर्वदा प्रस्तुत।'),
    b('Troubled by enemies, timid, sinful, low, fond of luxuries, sleepy, foolish and crafty.', 'शत्रुओं से पीड़ित, भीरु, पापी, नीच, शौकीन, निद्रालु, मूर्ख और धूर्त।'),
    b('Husband of a beautiful, truthful, well-behaved, rich and sweet-spoken wife; pleasure-loving and handsome.', 'सुंदर, सत्यवती, सुशीला, धनवती तथा मधुरभाषिणी नारी का पति, विलासी, रतिकर्म में प्रवीण और सुंदर।'),
    b('Wicked, violent, opposes kin, merciless, of strange nature and ill conduct.', 'दुष्ट, हिंसक, कुटुंबियों से विरोध करने वाला, निर्दयी, विचित्र स्वभाव का और दुराचारी।'),
    b('Affectionate, grows the family, fortunate, wealthy, generous, devout, serving, gentle, earns by trade and is renowned.', 'स्नेही, कुटुंब की वृद्धि करने वाला, भाग्यवान, धनिक, दानी, श्रद्धालु, सेवापरायण, सज्जन, व्यापार द्वारा धनार्जन करने वाला और प्रख्यात।'),
    b('Prosperous, honoured by rulers, happy, pleasure-loving, succeeds in hard tasks, respected, shares in government, member of assemblies, holds high office.', 'ऐश्वर्यवान, राजमान्य, सुखी, विलासी, कठिन से कठिन कार्य में भी सफलता प्राप्त करने वाला, लब्धप्रतिष्ठ, शासनकार्य में भाग लेने वाला, धारासभाओं का सदस्य और उच्च पद पर रहने वाला।'),
    b('Long-lived, devoted to dharma, wealthy, loving, gains by trade, honoured by rulers, virtuous, famous, works for self and others.', 'दीर्घायु, धर्मपरायण, धनिक, प्रेमी, व्यापार द्वारा लाभ प्राप्त करने वाला, राजमान्य, पुण्यात्मा, यशस्वी और स्व-परकार्यरत।'),
    b('Respected abroad, handsome, learned, skilled in arts, clever, famed for service and succeeds in some great work.', 'विदेश में मान्य, सुंदर, विद्वान, कलाविज्ञ, चतुर, सेवा द्वारा ख्याति प्राप्त करने वाला और किसी महान कार्य में सफलता प्राप्त करने वाला।'),
  ], (i) => (i === 6 || i === 8 ? 'bad' : 'good')),
}

// ── 10th house ──────────────────────────────────────────────

export const KARMA: BjTopic = {
  id: 'karma',
  part: 'career',
  title: b('The 10th house: work, father and mother', 'दशम भाव: कर्म, पितृसुख और मातृसुख'),
  pages: '476–478',
  rules: [
    r('ks1', 'Benefic aspect on the 10th: a trader.', 'दशम भाव पर शुभग्रहों की दृष्टि हो तो मनुष्य व्यापारी।', (x) => x.aspectors(10).some(x.isBen), 'mixed'),
    r('ks2', 'A trader: Mercury in the 10th; the 10th and lagna lords in one sign; the lagna lord in the 10th; the 10th lord in 1, 4, 5, 7, 9, 10 aspected by benefics; or the 10th lord in its own sign with a benefic aspect.', 'व्यापारी: दसवें भाव में बुध; दशमेश और लग्नेश एक राशि में; लग्नेश दशम भाव में; दशमेश 1, 4, 5, 7, 9, 10 में शुभग्रहों से दृष्ट; दशमेश अपनी राशि में शुभदृष्ट।', (x) => x.inH('Me', 10) || x.lordIn(10) === x.lordIn(1) || x.lordIn(1) === 10 || (K10.includes(x.lordIn(10)) && x.benefics.some((g) => x.aspectsP(g, x.lord(10)))) || (x.own(x.lord(10)) && x.benefics.some((g) => x.aspectsP(g, x.lord(10)))), 'mixed'),
    r('ks3', 'Mercury, Jupiter and Venus in the 6th, 8th or 12th aspected by malefics: no success in any work. The 10th lord in the 6th, 8th or 12th: a restless mind spoils work.', '6, 8, 12वें भाव में पापग्रहों से दृष्ट बुध, गुरु और शुक्र हों तो किसी भी काम में सफलता नहीं। दशमेश 6, 8, 12वें भाव में हो तो मन चंचल रहने से काम ठीक नहीं होता।', (x) => (['Me', 'Ju', 'Ve'] as BjGraha[]).every((g) => DUSTHANA.includes(x.h(g)) && x.malefics.some((m) => x.aspectsP(m, g))) || DUSTHANA.includes(x.lordIn(10)), 'bad'),
    r('ks4', 'The 10th and 11th lords exchanged, or the 9th and 10th lords exchanged: prosperous, powerful, a ruler, honoured by people.', 'दशमेश ग्यारहवें और एकादशेश दशम में हो अथवा नवमेश दशम में और दशमेश नवम भाव में हो तो श्रीमान, प्रतापी, शासक और लोकमान्य।', (x) => (x.lordIn(10) === 11 && x.lordIn(11) === 10) || (x.lordIn(9) === 10 && x.lordIn(10) === 9)),
    r('ks5', 'The Sun in a kendra, the Moon in 1, 4, 5, 7, 9, 10 and Jupiter in the 1st or 4th: raja yoga.', '1, 4, 7, 10 में रवि, चंद्रमा 1, 4, 5, 7, 9, 10वें स्थान में, 1, 4थे भाव में गुरु हो तो राजयोग।', (x) => x.inH('Su', ...KENDRA) && K10.includes(x.h('Mo')) && x.inH('Ju', 1, 4)),
    r('ks6', 'The 8th lord in the 6th and 6th lord in the 8th, or both in kendras, or Jupiter in the 6th and the Moon in the 11th with the 11th lord in a benefic sign and navamsha: powerful.', 'अष्टमेश छठे और षष्ठेश आठवें में, अथवा दोनों 1, 4, 7, 10 में, या छठे में गुरु और ग्यारहवें में चंद्रमा तथा लाभेश शुभग्रह की राशि और शुभग्रह के नवांश में हो तो प्रतापी।', (x) => (x.lordIn(8) === 6 && x.lordIn(6) === 8) || (KENDRA.includes(x.lordIn(8)) && KENDRA.includes(x.lordIn(6))) || (x.inH('Ju', 6) && x.inH('Mo', 11))),
    r('ks7', 'A strong benefic in the 11th aspected by another benefic, or the Moon, Jupiter and Venus in the 2nd: prosperous.', 'बली शुभग्रह ग्यारहवें भाव में हो और किसी अन्य शुभग्रह के द्वारा देखा भी जाता हो अथवा द्वितीय स्थान में चंद्र, गुरु और शुक्र गए हों तो श्रीमान।', (x) => x.occ(11).some((g) => x.isBen(g) && x.strong(g) && x.benefics.some((o) => o !== g && x.aspectsP(o, g))) || (x.inH('Mo', 2) && x.inH('Ju', 2) && x.inH('Ve', 2))),
    r('ks8', 'Jupiter in the 5th and the Moon in the 10th: a king, wise or an ascetic.', 'पंचम स्थान में गुरु और दशम स्थान में चंद्रमा हो तो राजा, बुद्धिमान या तपस्वी।', (x) => x.inH('Ju', 5) && x.inH('Mo', 10)),
    r('pt1', 'Much happiness from the father: a benefic 10th lord touched by benefics; the 10th lord with Jupiter or Venus; the 9th lord in deep exaltation; Venus in a kendra from the Moon; or the 10th lord hemmed by benefics.', 'पिता का सुख अधिक: दशमेश शुभग्रह हो और शुभग्रह से युत या दृष्ट हो; दशमेश गुरु, शुक्र से युत; नवमेश परमोच्च का; चंद्रकुंडली में केंद्र में शुक्र; दशमेश शुभग्रहों के मध्य में।', (x) => (x.isBen(x.lord(10)) && x.touched(x.lord(10), x.benefics)) || x.conj(x.lord(10), 'Ju') || x.conj(x.lord(10), 'Ve') || x.exalted(x.lord(9)) || KENDRA.includes(x.rel('Mo', 'Ve')) || x.hemmedBen(x.lord(10))),
    r('pt2', 'Early loss of the father, little paternal happiness: the Sun and Mars in the 10th or 9th; the Sun with a malefic in the 7th; Sun 7th, Mars 10th and Rahu 12th; the 4th lord in 6, 8, 12; the 10th lord with the Sun and Mars; or a planet hostile to the 10th lord in the 10th.', 'पिता की शीघ्र मृत्यु, पिता का बहुत कम सुख: सूर्य, मंगल दसवें या नौवें भाव में; पापग्रह से युत सूर्य सातवें में; सातवें में सूर्य, दसवें में मंगल और बारहवें में राहु; चतुर्थेश 6, 8, 12वें भाव में; दशमेश रवि, मंगल से युक्त; दशम भाव में दशमेश का शत्रु ग्रह।', (x) => (x.inH('Su', 9, 10) && x.inH('Ma', 9, 10)) || (x.inH('Su', 7) && x.malefics.some((g) => g !== 'Su' && x.conj(g, 'Su'))) || (x.inH('Su', 7) && x.inH('Ma', 10) && x.inH('Ra', 12)) || DUSTHANA.includes(x.lordIn(4)) || (x.conj(x.lord(10), 'Su') && x.conj(x.lord(10), 'Ma')), 'bad'),
    r('mt1', 'Little happiness from the mother, perhaps her early loss: Rahu, Mars and Saturn in Cancer; a cruel planet in the 4th; the 4th lord touched by cruel planets; an even sign on the 10th with a cruel lord; or the Moon with a malefic and Saturn and Rahu 4th from the Moon.', 'माता का सुख कम: कर्क राशि में राहु, मंगल और शनि; चतुर्थ स्थान में क्रूर ग्रह; चतुर्थेश क्रूर ग्रहों से दृष्ट या युत; दशम स्थान में समराशि और उसका स्वामी क्रूर ग्रह; चंद्रमा पापग्रह के साथ और चंद्रमा से चतुर्थ शनि और राहु।', (x) => (x.inS('Ra', 4) && x.inS('Ma', 4) && x.inS('Sa', 4)) || x.occ(4).some((g) => ['Su', 'Ma', 'Sa', 'Ra', 'Ke'].includes(g)) || (x.signOf(10) % 2 === 0 && ['Ma', 'Sa'].includes(x.lord(10))) || (x.rel('Mo', 'Sa') === 4 && x.rel('Mo', 'Ra') === 4), 'bad'),
  ],
}

export const TENTH_LORD: BjTopic = {
  id: 'tenth-lord',
  part: 'career',
  title: b('The 10th lord in the twelve houses', 'द्वादश भावों में दशमेश का फल'),
  pages: '478–479',
  rules: lordRules('tl', 10, [
    b('Loves the father, unhappy in childhood, at odds with the mother, happy in later life, wealthy, has sons, honoured in the land.', 'पिता से स्नेह करने वाला, बाल्यावस्था में दुःखी, माता से द्वेष करने वाला, अंतिम अवस्था में सुखी, धनिक, पुत्रवान और देशमान्य।'),
    b('Little happiness, a landholder, at odds with the mother, shirks hard work.', 'अल्पसुखी, जागीरदार, माता से द्वेष करने वाला और परिश्रम से जी चुराने वाला।'),
    b('Opposes relatives, helped by the maternal uncle, fails in every task.', 'कुटुंबियों से विरोध करने वाला, मामा के द्वारा सहायता प्राप्त करने वाला और प्रत्येक कार्य में असफलता प्राप्त करने वाला।'),
    b('Happy, serves relatives, honoured by rulers, shares in government, an arbiter, prominent, liked by all and prosperous.', 'सुखी, कुटुंबियों की सेवा करने वाला, राजमान्य, शासन में भाग लेने वाला, पंच, प्रमुख, सबका प्रिय और ऐश्वर्यवान।'),
    b('Does good works, showy, gains wealth from rulers, pleasure-loving, gives the mother every comfort, happy.', 'शुभ कार्य करने वाला, पाखंडी, राजा से धन प्राप्त करने वाला, विलासी, माता को सर्वप्रकार से सुख देने वाला और सुखी।'),
    b('A malefic 10th lord here: unhappy in childhood, happy in middle life, at odds with the mother, unlucky, moderately rich, harmed by enemies.', 'छठे भाव में दशमेश पापग्रह होकर स्थित हो तो बाल्यावस्था में दुःखी, मध्यावस्था में सुखी, माता से द्वेष करने वाला, भाग्यरहित, सामान्य धनिक और शत्रु द्वारा हानि प्राप्त करने वाला।'),
    b('Husband of a beautiful wife with sons, full family happiness, enjoys life, happiness from in-laws.', 'सुंदर रूपवती और पुत्रवाली रमणी का भर्ता, कौटुंबिक सुख परिपूर्ण, भोगी, ससुराल से सुख प्राप्त करने वाला और सुखी।'),
    b('Cruel, a thief, showy, crafty, a liar, short-lived, grieves the mother, troubled, of low deeds.', 'क्रूर, तस्कर, पाखंडी, धूर्त, मिथ्याभाषी, अल्पायु, माता को संताप देने वाला, कष्टों से दुःखित और नीचकर्मरत।'),
    b('Surrounded by kin, full of friends\' joy, good-natured, righteous and popular.', 'बंधु-बांधव समन्वित, मित्रों के सुख से परिपूर्ण, अच्छे स्वभाव वाला, धर्मात्मा और लोकप्रिय।'),
    b('Gives the father joy, pleases the mother\'s family, serves the maternal uncle, honoured by rulers, a head, rich, clever, a writer, efficient.', 'पिता को सुख देने वाला, माता के कुटुंब को प्रसन्न रखने वाला, मातुल की सेवा करने वाला, राजमान्य, मुखिया, धनी, चतुर, लेखक और कार्यकुशल।'),
    b('Honours mother and father, wealthy, industrious and very skilled in trade.', 'माता-पिता को सम्मानित करने वाला, धनिक, उद्योगी और व्यापार में अत्यंत निपुण।'),
    b('Loves government work, respected, reforms administration, self-respecting, lives away from home.', 'राजकार्य में प्रेम रखने वाला, मान्य, शासन के कार्यों में सुधार करने वाला, स्वाभिमानी और प्रवासी।'),
  ], (i) => ([3, 6, 8].includes(i) ? 'bad' : 'good')),
}

// ── 11th house ──────────────────────────────────────────────

export const LABHA: BjTopic = {
  id: 'labha',
  part: 'wealth',
  title: b('The 11th house: gains', 'एकादश भाव: लाभ'),
  pages: '479–480',
  rules: [
    r('lb1', 'Benefics in the 11th: gains by fair means.', 'लाभ भाव में शुभग्रह हो तो न्यायमार्ग से धन का लाभ।', (x) => x.occ(11).some(x.isBen) && !x.occ(11).some(x.isMal)),
    r('lb2', 'Malefics in the 11th: gains by unfair means.', 'लाभ भाव में पापग्रह हो तो अन्याय मार्ग से धन का लाभ।', (x) => x.occ(11).some(x.isMal) && !x.occ(11).some(x.isBen), 'mixed'),
    r('lb3', 'Both kinds in the 11th: gains by mixed means.', 'शुभ और अशुभ दोनों प्रकार के ग्रह लाभ भाव में हों तो न्याय, अन्याय मिश्रित मार्ग से धन।', (x) => x.occ(11).some(x.isBen) && x.occ(11).some(x.isMal), 'mixed'),
    r('lb4', 'Benefic aspect on the 11th: gain; malefic aspect: loss.', 'लाभ भाव पर शुभग्रहों की दृष्टि हो तो लाभ और पापग्रहों की दृष्टि हो तो हानि।', (x) => x.aspectors(11).length > 0, 'mixed'),
    r('lb5', 'The 11th lord in 1, 4, 5, 7, 9, 10: great gains of wealth.', 'लाभेश 1, 4, 5, 7, 9, 10 भावों में हो तो धन का बहुत लाभ।', (x) => K10.includes(x.lordIn(11))),
    r('lb6', 'The 11th lord linked with a benefic: gain.', 'लाभेश शुभग्रह से संबंध करता हो तो लाभ।', (x) => x.benefics.some((g) => g !== x.lord(11) && x.assoc(g, x.lord(11)))),
    r('sa1', 'Wealth from in-laws (tested): one planet rules the 7th and 4th and sits in one of them.', 'ससुराल से धन (अनुभवसिद्ध): सप्तम और चतुर्थ स्थान का स्वामी एक ही ग्रह हो तथा वह इन्हीं दोनों भावों में से किसी भाव में हो।', (x) => x.lord(7) === x.lord(4) && [4, 7].includes(x.lordIn(7))),
    r('sa2', 'Wealth from in-laws: the 7th lord in the 2nd and the 2nd lord in the 7th.', 'जायेश कुटुंब स्थान में और कुटुंबेश जाया स्थान में हो।', (x) => x.lordIn(7) === 2 && x.lordIn(2) === 7),
    r('sa3', 'Wealth from in-laws: the 7th and 2nd lords together in the 7th or 2nd.', 'जायेश और कुटुंबेश दोनों ग्रह सप्तम में अथवा कुटुंब स्थान में एकत्र स्थित हों।', (x) => x.lordIn(7) === x.lordIn(2) && [2, 7].includes(x.lordIn(7))),
    r('sa4', 'Wealth from in-laws: the 7th and 2nd lords in 1, 4, 5, 7, 9, 10, 11, or together 7th or 4th from the Moon.', 'जायेश और कुटुंबेश दोनों ग्रह 1, 4, 5, 7, 9, 10, 11वें भाव में हों या चंद्र से 7वें अथवा चतुर्थ स्थान में एकत्रित हों।', (x) => ([...K10, 11].includes(x.lordIn(7)) && [...K10, 11].includes(x.lordIn(2))) || (x.conj(x.lord(7), x.lord(2)) && [4, 7].includes(x.rel('Mo', x.lord(7))))),
    r('bl1', 'Great gains: a benefic 11th lord in the 10th with the 10th lord in the 9th, or the 11th lord in the 9th and 9th lord in the 11th.', 'बहुलाभ योग: लाभेश शुभग्रह होकर दशम में और दशमेश नवम भाव में हो या लाभेश नवम भाव में हो और नवमेश लाभ भाव में हो तो प्रचुर संपत्ति का लाभ।', (x) => (x.isBen(x.lord(11)) && x.lordIn(11) === 10 && x.lordIn(10) === 9) || (x.lordIn(11) === 9 && x.lordIn(9) === 11)),
  ],
}

export const ELEVENTH_LORD: BjTopic = {
  id: 'eleventh-lord',
  part: 'wealth',
  title: b('The 11th lord in the twelve houses', 'द्वादश भावों में लाभेश का फल'),
  pages: '480–481',
  rules: lordRules('ll', 11, [
    b('Short-lived, sickly, strong, valorous, generous, truthful, wealthy, prosperous, greedy, misses the right moment, stubborn.', 'अल्पायु, रोगी, बलवान, पराक्रमी, दानी, सत्यकार्यरत, धनिक, ऐश्वर्यवान, लोभी, समय पर कार्य करने की सूझ से अनभिज्ञ और हठी।'),
    b('Enjoys life, moderately rich, sickly, wears gems and gold and silver ornaments, troubled in body and mind.', 'भोगी, साधारणतया धनी, रोगी, रत्न, सोना और चाँदी के आभूषण धारण करने वाला और आधि-व्याधिग्रस्त।'),
    b('With kin, prosperous, liked by all, renowned in the family.', 'बंधु-बांधव से युक्त, लक्ष्मीवान, सर्वप्रिय और कुल में ख्याति प्राप्त करने वाला।'),
    b('Long-lived, reads the times, righteous, gains wealth and grain, prosperous.', 'दीर्घायु, समय की गति को पहचानने वाला, धर्मरत, धनधान्य का लाभ प्राप्त करने वाला और ऐश्वर्यवान।'),
    b('Has sons, virtuous, small gains, money troubles in middle life, loves the father.', 'पुत्रवान, गुणवान, अल्प लाभ प्राप्त करने वाला, मध्यावस्था में आर्थिक संकट से दुःखी और पिता से प्रेम करने वाला।'),
    b('Sickly, troubled by enemies, trades in animals, lives away from home.', 'रोगी, शत्रुओं से पीड़ित, पशुओं का व्यापार करने वाला और प्रवासी।'),
    b('Brilliant, valorous, propertied, long-lived, loves the wife, every family joy, skilled in love.', 'तेजस्वी, पराक्रमशाली, संपत्तिवान, दीर्घायु, पत्नी से प्रेम करने वाला, सब प्रकार के कौटुंबिक सुखों को प्राप्त करने वाला और रतिकर्म में प्रवीण।'),
    b('Short-lived, sickly, unhappy, without livelihood, lazy, dull, half-alive.', 'अल्पायु, रोगी, दुःखी, जीविकाहीन, आलसी, निस्तेज और अर्धमृतक समान।'),
    b('Wise, versed in the shastras, righteous, famous and devout.', 'ज्ञानवान, शास्त्रज्ञ, धर्मात्मा, ख्यातिवान और श्रद्धालु।'),
    b('Devoted to the mother, virtuous, at odds with the father, long-lived, rich, industrious, respected, leads in national work, gives his life for the country, represents it and leaves lasting fame.', 'माता का भक्त, पुण्यात्मा, पिता से द्वेष करने वाला, दीर्घायु, धनिक, उद्योगी, समाज-मान्य, सत्कार्यरत, राष्ट्रीय कार्यों में प्रमुख भाग लेने वाला, देश की उन्नति में अपने जीवन का उत्सर्ग करने वाला, देश में प्रतिनिधित्व प्राप्त करने वाला और अमर कीर्ति को स्थापित करने वाला।'),
    b('Long-lived, has sons, of good deeds, well behaved, cheerful, sociable, moderately rich.', 'दीर्घायु, पुत्रवान, सुकर्मरत, सुशील, हँसमुख, मिलनसार, साधारण धनिक।'),
    b('Restless, enjoys life, sickly, unhappy in childhood, somewhat in middle life and afflicted late; proud, gives when the chance comes, always anxious.', 'चंचल, भोगी, रोगी, बाल्यावस्था में दुःखी, मध्यावस्था में साधारण दुःखी किंतु अंतिमावस्था में आधि-व्याधियों से पीड़ित, अभिमानी, अवसर आने पर दान देने वाला और सदा चिंतित।'),
  ], (i) => ([6, 8, 12].includes(i) ? 'bad' : 'good')),
}

// ── 12th house ──────────────────────────────────────────────

const ELEMENT_OF = (s: Rashi) => (FIRE_SIGNS.includes(s) ? 'fire' : EARTH_SIGNS.includes(s) ? 'earth' : AIR_SIGNS.includes(s) ? 'air' : WATER_SIGNS.includes(s) ? 'water' : 'air')

export const VYAYA: BjTopic = {
  id: 'vyaya',
  part: 'wealth',
  title: b('The 12th house: expense and the kind of work', 'द्वादश भाव: व्यय और व्यवसाय'),
  pages: '481–482',
  rules: [
    r('vy1', 'Benefics in the 12th: money spent on good ends.', 'द्वादश भाव में शुभग्रह स्थित हो तो सन्मार्ग में धन व्यय।', (x) => x.occ(12).some(x.isBen) && !x.occ(12).some(x.isMal)),
    r('vy2', 'Malefics in the 12th: money spent on bad ends.', 'अशुभग्रह स्थित हो तो असत्कार्यों में धन व्यय।', (x) => x.occ(12).some(x.isMal) && !x.occ(12).some(x.isBen), 'bad'),
    r('vy3', 'Both kinds in the 12th: spent on both.', 'शुभ और पाप दोनों ही प्रकार के ग्रह हों तो सद्-असद् दोनों ही प्रकार के कार्यों में धन व्यय।', (x) => x.occ(12).some(x.isBen) && x.occ(12).some(x.isMal), 'mixed'),
    r('vy4', 'The Sun, Rahu and Venus in the 12th: spent on government work.', 'रवि, राहु और शुक्र ये तीनों बारहवें भाव में हों तो राजकार्य में व्यय।', (x) => x.inH('Su', 12) && x.inH('Ra', 12) && x.inH('Ve', 12), 'mixed'),
    r('vy5', 'Jupiter in the 12th: spent on tax and interest.', 'गुरु बारहवें भाव में हो तो टैक्स और ब्याज देने में धन व्यय।', (x) => x.inH('Ju', 12), 'mixed'),
    r('vy6', 'Saturn and Mars in the 12th: money spent through a brother.', 'बारहवें भाव में शनि, मंगल हों तो भाई के द्वारा धन खर्च।', (x) => x.inH('Sa', 12) && x.inH('Ma', 12), 'bad'),
    r('vy7', 'A waning Moon and the Sun in the 12th: money lost in state penalties.', 'क्षीण चंद्र एवं रवि हों तो राज-दंड में धन खर्च।', (x) => x.inH('Mo', 12) && x.inH('Su', 12) && !x.brightMoon, 'bad'),
  ],
  notes: [
    b('Most planets in movable signs: an independent business; in fixed signs: doctor, lawyer or settled work; in dual signs: teacher, professor, clerk, commission agent.', 'चर राशिगत ग्रहों की संख्या अधिक हो तो स्वतंत्र व्यवसाय; स्थिर राशिगत अधिक हो तो डॉक्टर, वकील एवं स्थायी व्यवसाय; द्विस्वभाव राशिगत अधिक हो तो अध्यापक, प्रोफेसर, मास्टर, किरानी, अढ़तिया आदि का पेशा।'),
    b('Among the strongest planet, its sign, the lagna and the 10th sign: fire dominant — remarkable mental work; earth — physical labour; water — the work keeps changing.', '(1) बली ग्रह (2) बली ग्रह की राशि (3) लग्न और (4) दशम राशि — इन चारों में अग्नि तत्त्व की विशेषता हो तो बुद्धि और मानसिक क्रियाओं में चमत्कारपूर्ण कार्य, पृथ्वी तत्त्व की हो तो शारीरिक श्रमसाध्य कार्य एवं जल तत्त्व की हो तो व्यवसाय बदला करता है।'),
  ],
  derive: (x) => {
    const signs = SEVEN.map((g) => x.s(g))
    const c = signs.filter((s) => MOVABLE.includes(s)).length
    const f = signs.filter((s) => FIXED.includes(s)).length
    const d = signs.filter((s) => DUAL.includes(s)).length
    const max = Math.max(c, f, d)
    const kind = c === max ? b('an independent business', 'स्वतंत्र व्यवसाय') : f === max ? b('doctor, lawyer or settled work', 'डॉक्टर, वकील या स्थायी व्यवसाय') : b('teaching, clerical or agency work', 'अध्यापन, किरानी या अढ़त का काम')
    const strongest = SEVEN.find((g) => x.exalted(g)) ?? SEVEN.find((g) => x.dignified(g)) ?? x.lord(1)
    const els = [ELEMENT_OF(x.s(strongest)), ELEMENT_OF(x.asc), ELEMENT_OF(x.signOf(10))]
    const top = (['fire', 'earth', 'water', 'air'] as const).map((e) => [e, els.filter((v) => v === e).length] as const).sort((a, z) => z[1] - a[1])[0]
    const out = [b(`Planets in movable ${c}, fixed ${f}, dual ${d} signs: points to ${kind.en}.`, `चर ${c}, स्थिर ${f}, द्विस्वभाव ${d} राशियों में ग्रह: ${kind.hi} की ओर संकेत।`)]
    if (top[1] >= 2 && top[0] !== 'air') {
      const m = { fire: b('remarkable mental work', 'बुद्धि और मानसिक क्रियाओं में चमत्कारपूर्ण कार्य'), earth: b('physical labour', 'शारीरिक श्रमसाध्य कार्य'), water: b('work that keeps changing', 'बदलता रहने वाला व्यवसाय') }[top[0]]
      out.push(b(`Strong planet ${N(strongest).en}, its sign, the lagna and the 10th lean to ${top[0]}: ${m.en}.`, `बली ग्रह ${N(strongest).hi}, उसकी राशि, लग्न और दशम में ${{ fire: 'अग्नि', earth: 'पृथ्वी', water: 'जल' }[top[0]]} तत्त्व प्रधान: ${m.hi}।`))
    }
    return out
  },
}

export const TWELFTH_LORD: BjTopic = {
  id: 'twelfth-lord',
  part: 'wealth',
  title: b('The 12th lord in the twelve houses', 'द्वादश भावों में व्ययेश का फल'),
  pages: '482–483',
  rules: lordRules('vl', 12, [
    b('Travels abroad, sweet-spoken, spends money, handsome, keeps bad company, quarrelsome, causes trouble, low or little virility.', 'विदेश भ्रमण करने वाला, मधुरभाषी, धन खर्च करने वाला, रूपवान, कुसंगति में रहने वाला, झगड़ालू, नाना प्रकार के उपद्रवों को करने वाला और पुंसत्व शक्ति से हीन या अल्प पुंसत्व शक्ति वाला।'),
    b('Miserly, harsh, bitter-tongued, sickly, poor and unhappy.', 'कृपण, कठोर, कटुभाषी, रोगी, निर्धन और दुःखी।'),
    b('Without a mother or with few brothers, lives away, sickly, small-minded, in business, hard-working and talkative.', 'मातृहीन या अल्प भाइयों वाला, प्रवासी, रोगी, अल्पव्रती, व्यवसायी, परिश्रमी और वाचाल।'),
    b('Sickly, in good work, troubled by a son, unhappy, money troubles, often unsuccessful.', 'रोगी, श्रेष्ठ कार्यरत, पुत्र से कष्ट प्राप्त करने वाला, दुःखी, आर्थिक संकट से परिपूर्ण और जीवन में प्रायः असफल।'),
    b('A malefic 12th lord: without sons or their joy, unhappy; a benefic one: joy of sons, good deeds, few children.', 'पाँचवें भाव में पापग्रह व्ययेश हो तो पुत्रहीन, पुत्रसुख से वंचित, दुःखी तथा शुभग्रह व्ययेश हो तो पुत्रसुख से अन्वित, सत्कार्यरत और अल्पसंतति।'),
    b('A malefic 12th lord: miserly, wicked, of low deeds, short-lived; a benefic one: medium life, gains, moderately happy, trouble late in life.', 'छठे भाव में पापग्रह व्ययेश हो तो कृपण, दुष्ट, नीचकार्यरत, अल्पायु तथा शुभग्रह व्ययेश हो तो मध्यमायु, लाभान्वित, साधारणतया सुखी और अंतिम जीवन में कष्ट।'),
    b('Of poor character, clever, unwise, drawn to other women; a cruel 12th lord here may bring death through his wife or a courtesan\'s snare; addicted.', 'दुश्चरित्र, चतुर, अविवेकी, परस्त्रीरत तथा क्रूरग्रह हो तो अपनी स्त्री से या किसी वेश्या के जाल में फँसकर मृत्यु प्राप्त करने वाला और व्यसनी।'),
    b('Showy, crafty, without wealth and of low deeds.', 'पाखंडी, धूर्त, धनरहित और नीचकार्यरत।'),
    b('Makes pilgrimages, restless, lazy, generous, earns money, lacks judgment.', 'तीर्थयात्रा करने वाला, चंचल, आलसी, दानी, धनार्जन करने वाला और मतिहीन।'),
    b('Averse to other women, good children, pure, wealthy, lives successfully, at odds with the mother.', 'परस्त्री से पराङ्मुख, सुंदर संतान वाला, पवित्र, धनिक, जीवन को सफलतापूर्वक व्यतीत करने वाला और माता के साथ द्वेष करने वाला।'),
    b('Long-lived, prominent, generous, truthful, gentle, famous, of noble work, respected, knows the heart of service, hard-working.', 'दीर्घजीवी, प्रमुख, दानी, सत्यवादी, सुकुमार, प्रसिद्ध, श्रेष्ठकार्यरत, मान्य, सेवावृत्ति के मर्म को जानने वाला और परिश्रमी।'),
    b('Prosperous, rural, thrifty, owns cattle, a landlord or small estate holder, minds his own work.', 'ऐश्वर्यवान, ग्रामीण, कृपण, पशु-संपत्ति वाला, ज़मींदार या मामूली जागीर का स्वामी और स्वकार्यरत।'),
  ], (i) => ([1, 2, 3, 4, 7, 8].includes(i) ? 'bad' : 'good')),
}
