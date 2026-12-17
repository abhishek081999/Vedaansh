// ─────────────────────────────────────────────────────────────
//  rules/wealth.ts — chapter 3, book pages 426–433:
//  the lagna lord in the twelve houses, the 2nd house: dhana and
//  daridra yogas and how to weigh them, bankruptcy, landlord,
//  wealth through in-laws, sudden wealth, the 2nd lord in the
//  twelve houses and trade.
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '../common'
import { DUSTHANA, type BjRule, type BjTopic, type RCtx } from './ctx'

const b = bi
const r = (id: string, en: string, hi: string, test?: (x: RCtx) => boolean, tone: BjRule['tone'] = 'good'): BjRule => ({ id, text: b(en, hi), tone, test })

/** Two house lords related (same planet, together, exchange or mutual aspect). */
export const lordPair = (x: RCtx, h1: number, h2: number) => x.lord(h1) === x.lord(h2) || x.assoc(x.lord(h1), x.lord(h2))

/** Result of a house lord in each of the twelve houses: index 0 = 1st house. */
export type LordInHouse = Bi[]

export const LAGNA_LORD_IN: LordInHouse = [
  b('Healthy, long-lived, strong, a landowner, a farmer, hard-working.', 'नीरोग, दीर्घायु, बलवान, ज़मींदार, कृषक और परिश्रमी।'),
  b('Wealthy, respected, long-lived, well-mannered, upright, a leader, grateful.', 'धनवान, लब्धप्रतिष्ठ, दीर्घजीवी, सुशील, सत्कर्मनिरत, नायक, नेता और कृतज्ञ।'),
  b('Good brothers and friends, religious, generous, brave, strong, respected in society, bold.', 'सद्बंधुयुत, उत्तम मित्रवान, धार्मिक, दानी, शूर, बलवान, समाज में आदर पाने वाला और साहसी।'),
  b('Dear to the ruler, long-lived, devoted to parents, eats little, gains wealth from the father, enterprising and busy.', 'राजप्रिय, दीर्घजीवी, माता-पिता की भक्ति करने वाला, अल्पभोजी, पिता से धन पाने वाला, पुरुषार्थी और कार्यरत।'),
  b('Handsome sons, renouncing, respected, rich, modest, learned, long-lived and dutiful.', 'सुंदर पुत्रवाला, त्यागी, लब्धप्रतिष्ठ, धनिक, विनीत, विद्वान, दीर्घायु और कर्तव्यनिष्ठ।'),
  b('Strong, miserly, wealthy, destroys enemies, healthy and does good work.', 'बलवान, कृपण, धनवान, शत्रुनाशक, नीरोग और सत्कार्यरत।'),
  b('Brilliant, of good character, husband of a well-behaved, virtuous and beautiful wife, fortunate.', 'तेजस्वी, शीलवान, सुशीला, गुणवती एवं सुंदरी भार्या का पति और भाग्यवान।'),
  b('Miserly, a hoarder, long-lived; a cruel lagna lord: harsh speech and a thin body; a gentle one: a well-built healthy body.', 'कृपण, धन-संग्रहकर्ता, दीर्घजीवी; लग्नेश क्रूर ग्रह हो तो कटुवक्ता, क्षीणशरीरी तथा सौम्य ग्रह हो तो पुष्ट देहवाला और नीरोग।'),
  b('Meritorious, valiant, brilliant, self-respecting, gentle, modest, religious, keeps vows, respected.', 'पुण्यवान, पराक्रमी, तेजस्वी, स्वाभिमानी, सुशील, विनीत, धार्मिक, व्रती और लब्धप्रतिष्ठ।'),
  b('Learned, gentle, serves elders, gains from the state, well known in society.', 'विद्वान, सुशील, गुरुजन-सेवा में रत, राज्य से लाभ प्राप्त करने वाला और समाज-प्रसिद्ध।'),
  b('Excellent, a good livelihood, happy, famous, brilliant, strong, hard-working, moderately rich.', 'श्रेष्ठ आजीविकावाला, सुखी, प्रसिद्ध, तेजस्वी, बली, परिश्रमी और साधारण धनी।'),
  b('Harsh by nature, talks idly, cheerful, deceitful, lives away, sickly and untrustworthy.', 'कठोर प्रकृति, व्यर्थ बकवाद करने वाला, प्रसन्नचित्त, धोखेबाज़, प्रवासी, रोगी और अविश्वासी।'),
]

export const SECOND_LORD_IN: LordInHouse = [
  b('Miserly, in business, does bad deeds, wealthy, famous, happy, of untold splendour and respected.', 'कृपण, व्यवसायी, कुकर्मरत, धनिक, विख्यात, सुखी, अतुलित ऐश्वर्यवान और लब्धप्रतिष्ठ।'),
  b('Wealthy, righteous, greedy, clever, an earner, a trader, famous and generous.', 'धनवान, धर्मात्मा, लोभी, चतुर, धनार्जन करने वाला, व्यापारी, यशस्वी और दानी।'),
  b('A trader, quarrelsome, without art, a thief, fickle, immodest and a cheat.', 'व्यापारी, कलहकर्ता, कलाहीन, चोर, चंचल, अविनयी और ठग।'),
  b('Gains from the father, truthful, kind, long-lived, owns a house, gains in business, hard-working.', 'पिता से लाभ करने वाला, सत्यवादी, दयालु, दीर्घायु, मकानवाला, व्यापार में लाभ करने वाला और परिश्रमी।'),
  b('Earns through sons, does good work, famous, miserly, unhappy at the end of life.', 'पुत्र द्वारा धनार्जन करने वाला, सत्कार्यनिरत, प्रसिद्ध, कृपण और अंतिम जीवन में दुःखी।'),
  b('Keen to save, kills enemies, gains land, a farmer, famous, in service.', 'धन-संग्रह में तत्पर, शत्रुहंता, भू-लाभान्वित, कृषक, प्रसिद्ध और सेवाकार्यरत।'),
  b('Husband of a fine, pleasure-loving wife who saves, fortunate, loves his wife, fickle.', 'भोगविलासवती, धनसंग्रह करने वाली श्रेष्ठ रमणी का भर्ता, भाग्यवान, स्त्री-प्रेमी और चपल।'),
  b('Hypocritical, self-destructive, very fortunate, helpful, trusts in fate, lazy.', 'पाखंडी, आत्मघाती, अत्यंत भाग्यशाली, परोपकारी, भाग्य पर विश्वास करने वाला और आलसी।'),
  b('Generous, a famous man, righteous, proud and learned.', 'दानी, प्रसिद्ध पुरुष, धर्मात्मा, मानी और विद्वान।'),
  b('Honoured by the state, gains wealth, fortunate, honoured in the country, of excellent conduct.', 'राजमान्य, धन लाभ करने वाला, भाग्यशाली, देशमान्य और श्रेष्ठ आचारवाला।'),
  b('A famous trader, very rich, renowned, victorious, prosperous and fortunate.', 'प्रसिद्ध व्यापारी, परम धनिक, प्रख्यात, विजयी, ऐश्वर्यवान और भाग्यशाली।'),
  b('A blameworthy village dweller, a farmer, of little wealth, living away, earning by blameworthy means.', 'निंद्य ग्रामवासी, कृषक, अल्पधनी, प्रवासी और निंद्य साधनों द्वारा आजीविका करने वाला।'),
]

export const LAGNA_LORD: BjTopic = {
  id: 'lagna-lord',
  part: 'bhava',
  title: b('The lagna lord in the twelve houses', 'द्वादश भावों में लग्नेश का फल'),
  pages: '426–427',
  rules: LAGNA_LORD_IN.map((text, i) => ({ id: `ll${i + 1}`, text: b(`In the ${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), test: (x: RCtx) => x.lordIn(1) === i + 1 })),
}

/** The 21 dhana yogas: pairs of house lords. */
const DHANA_PAIRS: Array<[number, number]> = [
  [9, 11], [9, 10], [9, 4], [9, 5], [9, 1], [9, 2],
  [10, 11], [10, 4], [10, 1], [10, 5], [10, 2],
  [11, 2], [11, 4], [11, 1], [11, 5],
  [1, 2], [1, 4], [1, 5],
  [2, 4], [2, 5],
  [4, 5],
]

/** The 21 daridra yogas: pairs of house lords. */
const DARIDRA_PAIRS: Array<[number, number]> = [
  [6, 2], [6, 1], [6, 4], [12, 4], [12, 2], [12, 1], [6, 10], [12, 10], [6, 5], [6, 7], [12, 5],
  [12, 7], [6, 9], [12, 9], [6, 3], [12, 3], [6, 11], [12, 11], [6, 8], [12, 8], [6, 12],
]

const HNAME: Bi[] = [
  b('lagna', 'लग्नेश'), b('2nd', 'धनेश'), b('3rd', 'तृतीयेश'), b('4th', 'चतुर्थेश'), b('5th', 'पंचमेश'), b('6th', 'षष्ठेश'),
  b('7th', 'सप्तमेश'), b('8th', 'अष्टमेश'), b('9th', 'भाग्येश'), b('10th', 'दशमेश'), b('11th', 'लाभेश'), b('12th', 'व्ययेश'),
]
const pairName = (h1: number, h2: number) => b(`${HNAME[h1 - 1].en} and ${HNAME[h2 - 1].en} lords together`, `${HNAME[h1 - 1].hi} और ${HNAME[h2 - 1].hi} का योग`)

/** Share of the result by the house the joined lords sit in. */
const shareAt = (n: number) => ([2, 4, 5, 7].includes(n) ? 1 : [8, 12].includes(n) ? 0.5 : n === 6 ? 0.25 : 0)
function dhanaShare(x: RCtx, h1: number, h2: number): number {
  return Math.max(shareAt(x.lordIn(h1)), shareAt(x.lordIn(h2)))
}
function daridraShare(x: RCtx, h1: number, h2: number): number {
  const hs = [x.lordIn(h1), x.lordIn(h2)]
  return hs.includes(2) ? 1 : hs.includes(12) ? 0.75 : 0.5
}

export const WEALTH: BjTopic = {
  id: 'wealth',
  part: 'wealth',
  title: b('The 2nd house: dhana and daridra yogas', 'द्वितीय भाव: धनी और दारिद्र योग'),
  pages: '427–430',
  intro: b('Judge the 2nd house by its lord, its sign and the planets aspecting it. A benefic 2nd lord, or a benefic sign on the 2nd with a benefic in it and benefics aspecting it, makes one wealthy.', 'इस भाव का विचार द्वितीयेश, द्वितीय भाव की राशि और इस स्थान पर दृष्टि रखने वाले ग्रहों के संबंध से करना चाहिए। द्वितीयेश शुभग्रह हो या द्वितीय में शुभग्रह की राशि और उसमें शुभग्रह बैठा हो तथा शुभग्रहों की दृष्टि हो तो व्यक्ति धनी।'),
  notes: [
    b('The 21 dhana yogas join two lords among the 9th, 10th, 11th, lagna, 2nd, 4th and 5th: 9-11, 9-10, 9-4, 9-5, 9-1, 9-2, 10-11, 10-4, 10-1, 10-5, 10-2, 11-2, 11-4, 11-1, 11-5, 1-2, 1-4, 1-5, 2-4, 2-5, 4-5. The joined lords in the 2nd, 4th, 5th or 7th give full results, in the 8th or 12th half, in the 6th a quarter, elsewhere none.', '21 धनी योग: भाग्येश-लाभेश, भाग्येश-दशमेश, भाग्येश-चतुर्थेश, भाग्येश-पंचमेश, भाग्येश-लग्नेश, भाग्येश-धनेश, दशमेश-लाभेश, दशमेश-चतुर्थेश, दशमेश-लग्नेश, दशमेश-पंचमेश, दशमेश-द्वितीयेश, लाभेश-धनेश, लाभेश-चतुर्थेश, लाभेश-लग्नेश, लाभेश-पंचमेश, लग्नेश-धनेश, लग्नेश-चतुर्थेश, लग्नेश-पंचमेश, धनेश-चतुर्थेश, धनेश-पंचमेश, चतुर्थेश-पंचमेश का योग। ये ग्रह 2, 4, 5, 7 भावों में हों तो पूर्ण फल, 8, 12 में आधा फल और छठे में चतुर्थांश फल; अन्य स्थानों में निष्फल।'),
    b('The 21 daridra yogas join the 6th or 12th lord with another: 6-2, 6-1, 6-4, 12-4, 12-2, 12-1, 6-10, 12-10, 6-5, 6-7, 12-5, 12-7, 6-9, 12-9, 6-3, 12-3, 6-11, 12-11, 6-8, 12-8, 6-12. In the 2nd they give full results, in the 12th three-quarters, elsewhere half.', '21 दारिद्र योग: षष्ठेश-धनेश, षष्ठेश-लग्नेश, षष्ठेश-चतुर्थेश, व्ययेश-चतुर्थेश, व्ययेश-धनेश, व्ययेश-लग्नेश, षष्ठेश-दशमेश, व्ययेश-दशमेश, षष्ठेश-पंचमेश, षष्ठेश-सप्तमेश, व्ययेश-पंचमेश, व्ययेश-सप्तमेश, षष्ठेश-भाग्येश, व्ययेश-भाग्येश, षष्ठेश-तृतीयेश, व्ययेश-तृतीयेश, षष्ठेश-लाभेश, व्ययेश-लाभेश, षष्ठेश-अष्टमेश, व्ययेश-अष्टमेश, षष्ठेश-व्ययेश का योग। धनस्थान में पूर्ण फल, व्ययस्थान में पादोन फल और अन्य स्थानों में अर्ध फल।'),
    b('Write down the dhana and daridra yogas separately. More dhana yogas: wealthy; more daridra: poor or of little wealth. The secret: a few strong dhana yogas beat many weak daridra yogas, and strong daridra yogas over many weak dhana yogas bring spells of poverty even to the rich. Weigh country, time and family: the same yoga makes a rich-born child a millionaire and an ordinary one rich for his station.', 'धनी और दरिद्र योगों में जितने योग आवें उन्हें पृथक लिख लें। धनी योग अधिक और दरिद्र कम हों तो धनवान; दरिद्र अधिक और धनी कम हों तो दरिद्री या अल्पधनी। रहस्य: बलवान धनी योग कम और निर्बल दारिद्र योग अधिक हों तो जातक धनी; दारिद्र योग बलवान हों और उनकी अपेक्षा निर्बल धनी योग अधिक हों तो धनी होते हुए भी कुछ समय के लिए दरिद्री-जैसा जीवन। देश, काल तथा जाति का विचार अवश्य करें: धनी घराने में लक्षाधीश या कोट्यधीश, साधारण घर में अपनी स्थिति के अनुसार धनी।'),
    b('Two strong dhana yogas: master of thousands; three: of lakhs; four or five: of crores; more: vast wealth. One daridra yoga more than the dhana yogas: little wealth; two more: poor; three more: a beggar or like one. With no dhana yoga, one daridra yoga: poor; two: troubled by money all life; three: a beggar. With no daridra yoga, one dhana yoga: comfortable; two: a patron, a lakhpati; three or more: very rich. Always weigh the strength of the yogas.', 'दो बलवान धनी योग: सहस्राधिपति; तीन: लक्षाधिपति; चार या पाँच: कोट्यधिपति; इससे अधिक: विपुल संपत्ति। धनी योगों से एक दरिद्री योग अधिक: अल्पधनी; दो अधिक: दरिद्री; तीन अधिक: भिक्षुक या तत्सदृश। धनी योगों के अभाव में एक दरिद्री योग: दरिद्री; दो: जीवनभर धन के कष्ट से पीड़ित; तीन: भिक्षुक। दारिद्र योगों के अभाव में एक धनी योग: खाता-पीता सुखी; दो: आश्रयदाता, लक्षाधीश; तीन या अधिक: बहुत बड़ा धनी। योगों के बलाबल का विचार नितांत आवश्यक।'),
  ],
  rules: [
    ...DHANA_PAIRS.map(([a, c], i) => ({ id: `dh${i + 1}`, tone: 'good' as const, text: pairName(a, c), test: (x: RCtx) => lordPair(x, a, c) })),
    ...DARIDRA_PAIRS.map(([a, c], i) => ({ id: `dr${i + 1}`, tone: 'bad' as const, text: pairName(a, c), test: (x: RCtx) => lordPair(x, a, c) })),
    r('dm1', 'Rahu in any house but the 7th and 10th and in Aries, Taurus, Gemini, Cancer, Leo, Virgo, Scorpio or Pisces: wealthy.', 'राहु लग्न, द्वितीय, तृतीय, चतुर्थ, पंचम, षष्ठ, अष्टम, नवम, एकादश और द्वादश में से किसी भाव में तथा मेष, वृष, मिथुन, कर्क, सिंह, कन्या, वृश्चिक और मीन में से किसी राशि में हो तो धनी।', (x) => !x.inH('Ra', 7, 10) && x.inS('Ra', 1, 2, 3, 4, 5, 6, 8, 12)),
    r('dm2', 'The Moon and Jupiter together anywhere: wealthy.', 'चंद्र और गुरु एक साथ किसी भी स्थान में हों तो धनी।', (x) => x.conj('Mo', 'Ju')),
    r('dm3', 'The Sun and Mercury together in any house but the 7th: a big trader.', 'सूर्य, बुध एक साथ सप्तम के अलावा अन्य स्थानों में हों तो बड़ा व्यापारी।', (x) => x.conj('Su', 'Me') && !x.inH('Su', 7)),
    r('dm4', 'Born in the dasha of a karaka planet: wealthy from birth, otherwise poor; when the karaka\'s dasha comes, surely wealthy.', 'कारक ग्रहों की दशा में जन्म हुआ हो तो जन्म से धनी अन्यथा निर्धन; जब कारक ग्रह की दशा आती है, उस समय अवश्य धनी।', (x) => x.birthMd !== undefined && x.yogakarakas.includes(x.birthMd)),
  ],
  derive: (x) => {
    const dh = DHANA_PAIRS.filter(([a, c]) => lordPair(x, a, c)).map(([a, c]) => ({ a, c, w: dhanaShare(x, a, c) }))
    const dr = DARIDRA_PAIRS.filter(([a, c]) => lordPair(x, a, c)).map(([a, c]) => ({ a, c, w: daridraShare(x, a, c) }))
    const strongDh = dh.filter((d) => d.w >= 0.5).length
    const strongDr = dr.filter((d) => d.w >= 0.75).length
    const out: Bi[] = [
      b(`Dhana yogas formed: ${dh.length} (${strongDh} at half strength or more). Daridra yogas formed: ${dr.length} (${strongDr} at three-quarters or more).`, `बने धनी योग: ${dh.length} (आधे या अधिक बल के ${strongDh})। बने दारिद्र योग: ${dr.length} (पादोन या अधिक बल के ${strongDr})।`),
    ]
    const diff = dr.length - dh.length
    let verdict: Bi
    if (!dh.length && !dr.length) verdict = b('Neither kind is formed: judge wealth from the 2nd house itself.', 'कोई योग नहीं बना: धन का विचार द्वितीय भाव से ही करें।')
    else if (!dh.length) verdict = dr.length === 1 ? b('No dhana yoga and one daridra yoga: poor, by the book\'s count.', 'धनी योग नहीं, एक दरिद्री योग: पुस्तक की गणना से दरिद्री।') : dr.length === 2 ? b('No dhana yoga and two daridra yogas: troubled by money all life, by the count.', 'धनी योग नहीं, दो दरिद्री योग: जीवनभर धन-कष्ट।') : b('No dhana yoga and three or more daridra yogas: the count points to want.', 'धनी योग नहीं, तीन या अधिक दरिद्री योग: गणना अभाव की ओर संकेत करती है।')
    else if (!dr.length) verdict = dh.length === 1 ? b('One dhana yoga and no daridra yoga: comfortable.', 'एक धनी योग, दारिद्र योग नहीं: खाता-पीता सुखी।') : dh.length === 2 ? b('Two dhana yogas and no daridra yoga: a patron, a lakhpati.', 'दो धनी योग, दारिद्र योग नहीं: आश्रयदाता, लक्षाधीश।') : b('Three or more dhana yogas and no daridra yoga: very rich.', 'तीन या अधिक धनी योग, दारिद्र योग नहीं: बहुत बड़ा धनी।')
    else if (diff >= 3) verdict = b('Three or more daridra yogas beyond the dhana yogas: the count points to want.', 'धनी योगों से तीन या अधिक दरिद्री योग अधिक: गणना अभाव की ओर संकेत करती है।')
    else if (diff === 2) verdict = b('Two daridra yogas beyond the dhana yogas: poor, by the count.', 'धनी योगों से दो दरिद्री योग अधिक: दरिद्री।')
    else if (diff === 1) verdict = b('One daridra yoga beyond the dhana yogas: of little wealth.', 'धनी योगों से एक दरिद्री योग अधिक: अल्पधनी।')
    else verdict = strongDh >= 4 ? b('Four or more strong dhana yogas: master of crores, by the count.', 'चार या अधिक बलवान धनी योग: कोट्यधिपति।') : strongDh === 3 ? b('Three strong dhana yogas: master of lakhs.', 'तीन बलवान धनी योग: लक्षाधिपति।') : strongDh === 2 ? b('Two strong dhana yogas: master of thousands.', 'दो बलवान धनी योग: सहस्राधिपति।') : b('Dhana yogas outnumber daridra yogas: wealthy, as their strength allows.', 'धनी योग दारिद्र योगों से अधिक: बलानुसार धनवान।')
    out.push(verdict)
    return out
  },
}

export const MONEY_MISC: BjTopic = {
  id: 'money-misc',
  part: 'wealth',
  title: b('Bankruptcy, land, in-laws and sudden wealth', 'दिवालिया, ज़मींदारी, ससुराल से धन और अकस्मात् धन'),
  pages: '430–431',
  rules: [
    r('dv1', 'Bankrupt: the 8th lord in the 4th, 5th, 9th or 10th and a weak lagna lord. Rahu or the Sun aspecting the yoga-forming planet leaves it incomplete.', 'दिवालिया: अष्टमेश 4, 5, 9, 10 में हो और लग्नेश निर्बल हो। योगकारक ग्रह पर राहु एवं रवि की दृष्टि पड़ने से योग अधूरा।', (x) => [4, 5, 9, 10].includes(x.lordIn(8)) && x.weak(x.lord(1)), 'bad'),
    r('dv2', 'Bankrupt: the 11th lord in the 12th, or the 9th and 10th lords in the 12th; also Saturn in Libra in the 5th.', 'दिवालिया: लाभेश व्यय में हो या भाग्येश और दशमेश व्यय में हों; पंचम में तुला का शनि हो तो भी।', (x) => x.lordIn(11) === 12 || (x.lordIn(9) === 12 && x.lordIn(10) === 12) || (x.inS('Sa', 7) && x.inH('Sa', 5)), 'bad'),
    r('dv3', 'Bankrupt: the 2nd lord in the 9th, 10th or 11th; cancelled when the 2nd lord is in Jupiter\'s navamsha (as read) and Mars is in the 11th.', 'दिवालिया: द्वितीयेश 9, 10, 11 में हो; परंतु द्वितीयेश गुरु के नवांश में और मंगल एकादश में हो तो योग खंडित।', (x) => [9, 10, 11].includes(x.lordIn(2)) && !(x.inH('Ma', 11) && [9, 12].includes(x.d9(x.lord(2)) ?? 0)), 'bad'),
    r('dv4', 'Bankrupt: the lagna lord retrograde in the 6th, 8th or 12th.', 'दिवालिया: लग्नेश वक्री होकर 6, 8, 12 में हो।', (x) => x.retro(x.lord(1)) && DUSTHANA.includes(x.lordIn(1)), 'bad'),
    r('zm1', 'Landlord: the 4th lord in the 10th and the 10th lord in the 4th.', 'ज़मींदार योग: चतुर्थेश दशम में और दशमेश चतुर्थ में।', (x) => x.lordIn(4) === 10 && x.lordIn(10) === 4),
    r('zm2', 'Landlord: the 4th lord in the 2nd or 11th; a movable sign on the 4th with its lord in a movable sign.', 'ज़मींदार योग: चतुर्थेश 2 या 11 वें भाव में; चतुर्थ की राशि चर हो और उसका स्वामी भी चर राशि में।', (x) => [2, 11].includes(x.lordIn(4)) || ([1, 4, 7, 10].includes(x.signOf(4)) && [1, 4, 7, 10].includes(x.s(x.lord(4))))),
    r('zm3', 'The 5th lord with the lords of the 1st, 3rd, 4th, 6th, 7th, 9th and 12th: land and trade together.', 'पंचमेश लग्नेश, तृतीयेश, चतुर्थेश, षष्ठेश, सप्तमेश, नवमेश और द्वादशेश के साथ हो तो ज़मींदारी के साथ व्यापार भी।', (x) => [1, 3, 4, 6, 7, 9, 12].some((h) => x.lord(h) !== x.lord(5) && x.conj(x.lord(5), x.lord(h)))),
    r('zm4', 'The 4th lord, 10th lord and Moon strong and friends of each other: landlord.', 'चतुर्थेश, दशमेश और चंद्रमा बलवान हों और परस्पर मित्र हों तो ज़मींदार।', (x) => x.strong(x.lord(4)) && x.strong(x.lord(10)) && x.strong('Mo')),
    r('ss1', 'Wealth from in-laws: the 7th and 2nd lords together, fully aspected by Venus.', 'ससुराल से धन: सप्तमेश और द्वितीयेश एक साथ हों और उन पर शुक्र की पूर्ण दृष्टि हो।', (x) => x.conj(x.lord(7), x.lord(2)) && x.aspectsP('Ve', x.lord(7))),
    r('ss2', 'Wealth from in-laws: the 4th lord in the 7th and Venus in the 4th, the two friendly.', 'ससुराल से धन: चतुर्थेश सप्तमस्थ हो और शुक्र चतुर्थस्थ हो तथा इन दोनों में मित्रता हो।', (x) => x.lordIn(4) === 7 && x.inH('Ve', 4)),
    r('ss3', 'Wealth from in-laws: the 7th and 9th lords related and with Venus.', 'ससुराल से धन: सप्तमेश और नवमेश आपस में संबद्ध हों तथा शुक्र के साथ हों।', (x) => lordPair(x, 7, 9) && x.conj(x.lord(7), 'Ve')),
    r('ss4', 'Wealth from in-laws: a strong 2nd lord and the 7th lord joined by Venus.', 'ससुराल से धन: बलवान धनेश, सप्तमेश शुक्र से युत।', (x) => x.strong(x.lord(2)) && x.conj(x.lord(7), 'Ve')),
    r('ak1', 'Sudden wealth is judged from the 5th. The Moon in the 5th aspected by Venus: wealth from a lottery.', 'अकस्मात् धन-प्राप्ति का विचार पंचम भाव से। पंचम में चंद्रमा हो और शुक्र की दृष्टि हो तो लॉटरी से धन।', (x) => x.inH('Mo', 5) && x.aspectsP('Ve', 'Mo')),
    r('ak2', 'The 2nd and 4th lords in benefic signs joined or aspected by benefics: buried treasure.', 'द्वितीयेश और चतुर्थेश शुभग्रह की राशि में शुभग्रहों से युत या दृष्ट हों तो भूमि में गड़ी संपत्ति।', (x) => [2, 4].every((h) => x.isBen(x.lord(x.lordIn(h))) && x.touched(x.lord(h), x.benefics))),
    r('ak3', 'The 11th and 2nd lords in the 4th and the 4th lord in a benefic sign joined or aspected by a benefic: sudden wealth.', 'एकादशेश और द्वितीयेश चतुर्थ में हों और चतुर्थेश शुभग्रह की राशि में शुभग्रह से युत या दृष्ट हो तो अकस्मात् धन।', (x) => x.lordIn(11) === 4 && x.lordIn(2) === 4 && x.touched(x.lord(4), x.benefics)),
    r('ak4', 'The lagna lord in the 2nd, the 2nd lord in the 11th and the 11th lord in the lagna: wealth from under the earth.', 'लग्नेश द्वितीय में और द्वितीयेश ग्यारहवें में तथा एकादशेश लग्न में हो तो भूगर्भ से संपत्ति।', (x) => x.lordIn(1) === 2 && x.lordIn(2) === 11 && x.lordIn(11) === 1),
    r('ak5', 'A benefic lagna lord in the 2nd, or the 2nd lord in the 8th: buried wealth.', 'लग्नेश शुभग्रह हो और धन स्थान में स्थित हो या धनेश आठवें में हो तो गड़ा हुआ धन।', (x) => (x.isBen(x.lord(1)) && x.lordIn(1) === 2) || x.lordIn(2) === 8),
  ],
}

export const SECOND_LORD: BjTopic = {
  id: 'second-lord',
  part: 'wealth',
  title: b('The 2nd lord in the twelve houses, and trade', 'द्वादश भावों में धनेश का फल और व्यापार'),
  pages: '432–433',
  notes: [
    b('These results are for a benefic 2nd lord; a cruel or afflicted 2nd lord gives the reverse, though a cruel 2nd lord in the 3rd, 6th or 11th makes one excellent.', 'उपर्युक्त फल शुभग्रह का है। धनेश क्रूर ग्रह या पापी हो तो विपरीत फल; किंतु क्रूर धनेश 3, 6, 11 भावों में हो तो जातक श्रेष्ठ।'),
    b('For trade use the 7th house; Mercury is the karaka of commerce, so weigh Mercury, the 7th and the 2nd together.', 'व्यापार का विचार सप्तम भाव से; वाणिज्य का कारक बुध है, अतएव बुध, सप्तम भाव और द्वितीय — इन तीनों की स्थिति एवं बलाबल से फल।'),
  ],
  rules: [
    ...SECOND_LORD_IN.map((text, i) => ({ id: `sl${i + 1}`, text: b(`In the ${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'}: ${text.en}`, `${i + 1} भाव में: ${text.hi}`), test: (x: RCtx) => x.lordIn(2) === i + 1 })),
    r('tr1', 'Mercury in the 7th and the 7th lord in the 2nd, or the 2nd lord with Mercury in the 7th: a famous trader.', 'बुध सप्तम में हो और सप्तमेश द्वितीय में हो या द्वितीयेश बुध के साथ सप्तम में हो तो प्रसिद्ध व्यापारी।', (x) => (x.inH('Me', 7) && x.lordIn(7) === 2) || (x.lordIn(2) === 7 && x.inH('Me', 7))),
    r('tr2', 'Mercury and Venus together in the 2nd or 7th, aspected by benefics: a trader.', 'बुध और शुक्र का योग द्वितीय या सप्तम में हो तथा इन पर शुभग्रहों की दृष्टि हो तो व्यापारी।', (x) => x.conj('Me', 'Ve') && x.inH('Me', 2, 7)),
    r('tr3', 'The 2nd lord in a benefic sign aspected by Mercury or the 7th lord: a trader.', 'द्वितीयेश शुभग्रहों की राशि में हो तथा बुध या सप्तमेश से दृष्ट हो तो व्यापारी।', (x) => x.isBen(x.lord(x.lordIn(2))) && (x.aspectsP('Me', x.lord(2)) || x.aspectsP(x.lord(7), x.lord(2)))),
    r('tr4', 'Exalted Mercury in the 7th and the 2nd lord aspecting the 2nd, or Jupiter fully aspecting the 2nd lord: a famous trader.', 'उच्च का बुध सप्तम में बैठा हो तथा द्वितीय भवन पर द्वितीयेश की दृष्टि हो अथवा गुरु पूर्ण दृष्टि से द्वितीयेश को देखता हो तो प्रसिद्ध व्यापारी।', (x) => x.exalted('Me') && x.inH('Me', 7) && (x.aspects(x.lord(2), 2) || x.aspectsP('Ju', x.lord(2)))),
  ],
}

