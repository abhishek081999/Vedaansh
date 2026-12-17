// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/planets.ts
//  Chapter 3, pages 347–352: the karma doctrine, the nature of the
//  nine grahas, the six strengths, aspects, exaltation and
//  moolatrikona, and the planet / sign elements for body type.
// ─────────────────────────────────────────────────────────────

import type { Rashi } from '@/types/astrology'
import { bi, type Bi, type BjGraha } from './common'

// ── Karma and method (p. 347–348) ────────────────────────────

export const KARMA_DOCTRINE: Bi[] = [
  bi(
    'The birth chart is the living form of karma stored over past births, the key to knowing it: as a whole banyan tree lies in its seed, every past deed is recorded in the chart.',
    'जन्मपत्री मानव के पूर्वजन्म के संचित कर्मों का मूर्तिमान रूप है, उन्हें जानने की कुंजी है: जैसे विशाल वटवृक्ष उसके बीज में समाया है, वैसे ही जन्म-जन्मांतर के कृतकर्म जन्मपत्री में अंकित हैं।',
  ),
  bi(
    'A person lives out stored (sanchita) and destined (prarabdha) karma in the boat of life, steering it with the oar of present action (kriyamana). Present action can increase or reduce the unseen destiny (adrishta).',
    'मनुष्य संचित और प्रारब्ध कर्मों का फल जीवन-नौका में बैठकर क्रियमाण रूपी पतवार से हेर-फेर करते हुए भोगता है। क्रियमाण कर्मों से पूर्वोपार्जित अदृष्ट में हीनाधिकता भी की जा सकती है।',
  ),
  bi(
    'The main use of astrology is to know one\'s adrishta in advance and improve it. A very strong adrishta cannot be avoided; its fruit must be lived. If present action weighs more, stored karma cannot give its fruit.',
    'ज्योतिष का प्रधान उपयोग अपने अदृष्ट को पहले से जानकर उसमें सुधार करना है। जो तीव्र अदृष्ट उदय होता है वह टाला नहीं जा सकता, उसका फल भोगना ही पड़ता है। यदि क्रियमाण का पलड़ा भारी हो गया तो संचित अदृष्ट फल देने में असमर्थ रहता है।',
  ),
  bi(
    'So a reading may come true or may turn out otherwise. The common belief that "what the chart says must happen" is wrong.',
    'इसलिए जन्मपत्री का फलादेश ठीक घट भी सकता है और अन्यथा भी हो सकता है। "ज्योतिष में जो लिखा है वह होगा ही" — यह साधारण जनता में फैला मिथ्या विश्वास गलत है।',
  ),
  bi(
    'Method: judge results from the house, the sign and the planet\'s position together, after first knowing each planet\'s nature and its relationships.',
    'विधि: भाव, राशि और ग्रह की स्थिति को साथ देखकर फल कहना चाहिए, और पहले ग्रहों का स्वरूप और उनके संबंध जान लेने चाहिए।',
  ),
]

export const PLANET_COMPARISONS: Bi[] = [
  bi(
    'Jupiter and Venus are both benefic, but Venus gives worldly, practical pleasure and makes a person self-interested, while Jupiter gives spiritual happiness and makes a person work for others.',
    'बृहस्पति और शुक्र दोनों शुभ हैं, पर शुक्र से सांसारिक-व्यावहारिक सुख और बृहस्पति से पारलौकिक-आध्यात्मिक सुख का विचार होता है। शुक्र के प्रभाव से मनुष्य स्वार्थी और बृहस्पति के प्रभाव से परमार्थी होता है।',
  ),
  bi(
    'Saturn and Mars are both malefic, but Saturn\'s final result is pleasant: it purifies through misfortune and torment. Mars excites and fills a person with aggression and craving, so it always gives sorrow.',
    'शनि और मंगल दोनों पाप ग्रह हैं, पर शनि का अंतिम परिणाम सुखद होता है: वह दुर्भाग्य और यंत्रणा के फेर में डालकर मनुष्य को शुद्ध बना देता है। मंगल उत्तेजना, उग्रता और तृष्णा से भर देने के कारण सर्वदा दुःखदायक होता है।',
  ),
  bi(
    'A strong planet makes the native like itself.',
    'सबल ग्रह जातक को अपने समान बनाता है।',
  ),
]

export const CABINET: Record<BjGraha, Bi | null> = {
  Su: bi('King', 'राजा'),
  Mo: bi('King', 'राजा'),
  Me: bi('Crown prince', 'युवराज'),
  Ma: bi('Commander', 'सेनापति'),
  Ju: bi('Minister', 'मंत्री'),
  Ve: bi('Minister', 'मंत्री'),
  Sa: bi('Servant', 'भृत्य'),
  Ra: null,
  Ke: null,
}

// ── Nature of the grahas (p. 348–350) ────────────────────────

export interface BjPlanetProfile {
  nature: Bi
  karaka: Bi | null
  strong: Bi | null
  judged: Bi | null
}

export const PLANET_PROFILE: Record<BjGraha, BjPlanetProfile> = {
  Su: {
    nature: bi('Lord of the east; male; red; pitta (bile) temperament; a malefic.', 'पूर्व दिशा का स्वामी, पुरुष, रक्तवर्ण, पित्त प्रकृति और पाप ग्रह।'),
    karaka: bi('The soul, nature, health, the state and temples; karaka of the father. Acts on the eyes, heart, spine and nerves.', 'आत्मा, स्वभाव, आरोग्यता, राज्य और देवालय का सूचक तथा पितृकारक। नेत्र, कलेजा, मेरुदंड और स्नायु पर विशेष प्रभाव।'),
    strong: bi('Strong in the 7th house from the lagna; motional strength in the six signs from Capricorn.', 'लग्न से सप्तम स्थान में बली; मकर से छह राशि पर्यंत चेष्टाबली।'),
    judged: bi('Physical disease, headache, indigestion, consumption, high fever, diarrhoea, weak digestion, eye disorders, mental illness, indifference, sorrow, insult and quarrels.', 'शारीरिक रोग, सिरदर्द, अपचन, क्षय, महाज्वर, अतिसार, मंदाग्नि, नेत्रविकार, मानसिक रोग, उदासीनता, खेद, अपमान एवं कलह।'),
  },
  Mo: {
    nature: bi('Lord of the north-west; female; white; a watery planet; vata-kapha humour; rules the blood.', 'पश्चिमोत्तर दिशा का स्वामी, स्त्री, श्वेतवर्ण और जलग्रह; वात-श्लेष्मा धातु; रक्त का स्वामी।'),
    karaka: bi('Mother and father, the state of mind, bodily nourishment, royal favour, wealth and the 4th house.', 'माता-पिता, चित्तवृत्ति, शारीरिक पुष्टि, राजानुग्रह, संपत्ति और चतुर्थ स्थान का कारक।'),
    strong: bi('Strong in the 4th house (only a strong Moon gives its full result there); motional strength in the six signs from Capricorn. From Krishna 6 to Shukla 10 it is waning and malefic; from Shukla 10 to Krishna 5 it is full of light, benefic and strong.', 'चतुर्थ स्थान में बली (बली चंद्रमा ही चतुर्थ में पूर्ण फल देता है); मकर से छह राशि में चेष्टाबली। कृष्णपक्ष की षष्ठी से शुक्लपक्ष की दशमी तक क्षीण होने से पाप ग्रह, और शुक्लपक्ष की दशमी से कृष्णपक्ष की पंचमी तक पूर्ण ज्योति रहने से शुभ और बली।'),
    judged: bi('Anaemia, watery and phlegm diseases, sinusitis, painful urination, diseases from women, mental illness, pointless wandering, the abdomen and the brain.', 'पांडुरोग, जलज तथा कफज रोग, पीनस, मूत्रकृच्छ्र, स्त्रीजन्य रोग, मानसिक रोग, व्यर्थ भ्रमण, उदर एवं मस्तिष्क।'),
  },
  Ma: {
    nature: bi('Lord of the south; male; pitta; red; fire element; malefic by nature; lord of courage and valour.', 'दक्षिण दिशा का स्वामी, पुरुष जाति, पित्त प्रकृति, रक्तवर्ण और अग्नितत्त्व; स्वभावतः पाप ग्रह; धैर्य तथा पराक्रम का स्वामी।'),
    karaka: bi('Brothers and sisters.', 'भ्रातृ और भगिनी कारक।'),
    strong: bi('Strong in the 3rd and 6th houses, fruitless in the 2nd; directional strength in the 10th; motional strength with the Moon.', 'तीसरे और छठे स्थान में बली, द्वितीय में निष्फल; दशम में दिग्बली; चंद्रमा के साथ चेष्टाबली।'),
    judged: null,
  },
  Me: {
    nature: bi('Lord of the north; neuter; tridosha; dark (greenish); earth element. With malefics (Sun, Mars, Rahu, Ketu, Saturn) it gives bad results, with benefics (full Moon, Jupiter, Venus) good ones.', 'उत्तर दिशा का स्वामी, नपुंसक, त्रिदोष प्रकृति, श्यामवर्ण और पृथ्वीतत्त्व। पाप ग्रहों (सूर्य, मंगल, राहु, केतु, शनि) के साथ अशुभ और शुभ ग्रहों (पूर्ण चंद्र, गुरु, शुक्र) के साथ शुभ फलदायक।'),
    karaka: bi('Astrology, medicine, crafts, law, commerce, and the 4th and 10th houses.', 'ज्योतिष विद्या, चिकित्सा शास्त्र, शिल्प, कानून, वाणिज्य और चतुर्थ तथा दशम स्थान का कारक।'),
    strong: bi('Fruitless in the 4th house; directional strength in the lagna.', 'चतुर्थ स्थान में निष्फल; लग्न में दिग्बली।'),
    judged: bi('The tongue, palate and speech; diseases of the private parts, sprue, confusion of mind, muteness, laziness, wind disease and leucoderma.', 'जिह्वा, तालु आदि उच्चारण के अवयव, वाणी, गुह्यरोग, संग्रहणी, बुद्धिभ्रम, मूकता, आलस्य, वातरोग एवं श्वेतकुष्ठ।'),
  },
  Ju: {
    nature: bi('Lord of the north-east; male; yellow; ether element; increases fat and kapha.', 'पूर्वोत्तर दिशा का स्वामी, पुरुष जाति, पीतवर्ण और आकाशतत्त्व; चर्बी और कफ धातु की वृद्धि करनेवाला।'),
    karaka: bi('Sons, grandsons, learning and the house.', 'पुत्र, पौत्र, विद्या और गृह।'),
    strong: bi('Strong in the lagna; motional strength with the Moon.', 'लग्न में बली; चंद्रमा के साथ चेष्टाबली।'),
    judged: bi('Abdominal tumour (gulma) and swelling.', 'गुल्म एवं शोथ आदि रोग।'),
  },
  Ve: {
    nature: bi('Lord of the south-east; female; wheatish (dark-fair); a watery planet; skilful at work. Gives a wheatish complexion.', 'दक्षिण-पूर्व का स्वामी, स्त्रीजाति, श्याम-गौर वर्ण, जलग्रह एवं कार्यकुशल। इसके प्रभाव से जातक का रंग गेहुँआ होता है।'),
    karaka: bi('Phlegm and semen; desire, music, poetry, flowers, ornaments, eyes, vehicles, bed and wife. In a day birth the mother is judged from Venus. Worldly happiness is judged from it.', 'कफ, वीर्य आदि धातु; मदनेच्छा, गानविद्या, काव्य, पुष्प, आभरण, नेत्र, वाहन, शय्या और स्त्री। दिन के जन्म में शुक्र से माता का विचार होता है। सांसारिक सुख का विचार इसी से।'),
    strong: bi('Fruitless in the 6th house and harmful in the 7th.', 'छठे स्थान में निष्फल एवं सातवें में अनिष्टकर।'),
    judged: null,
  },
  Sa: {
    nature: bi('Lord of the west; neuter; vata-kapha; black; air element.', 'पश्चिम दिशा का स्वामी, नपुंसक, वात-श्लेष्मिक प्रकृति, कृष्णवर्ण और वायुतत्त्व।'),
    karaka: bi('Longevity, physical strength, generosity, calamity, yoga practice, authority, prosperity, moksha, fame and service; Western (English) education. In a night birth Saturn is karaka of mother and father.', 'आयु, शारीरिक बल, उदारता, विपत्ति, योगाभ्यास, प्रभुता, ऐश्वर्य, मोक्ष, ख्याति एवं नौकरी; अंग्रेज़ी विद्या। रात में जन्म होने पर शनि मातृ और पितृ कारक होता है।'),
    strong: bi('Strong in the 7th house; motional strength when retrograde or with the Moon.', 'सप्तम स्थान में बली; वक्री या चंद्रमा के साथ रहने से चेष्टाबली।'),
    judged: bi('Fainting and similar diseases.', 'मूर्च्छा आदि रोग।'),
  },
  Ra: {
    nature: bi('Lord of the south; black; a cruel planet. It obstructs the progress of the house it occupies.', 'दक्षिण दिशा का स्वामी, कृष्णवर्ण और क्रूर ग्रह। जिस स्थान पर राहु रहता है उसकी उन्नति को रोकता है।'),
    karaka: null,
    strong: null,
    judged: null,
  },
  Ke: {
    nature: bi('Black; a cruel planet. In judging results it is usually treated as a malefic.', 'कृष्णवर्ण और क्रूर ग्रह। फल विचार में प्रायः पाप ग्रह माना गया है।'),
    karaka: bi('The maternal grandfather.', 'मातामह।'),
    strong: null,
    judged: bi('Skin disease, hands and feet, and suffering from hunger.', 'चर्मरोग, हाथ-पाँव और क्षुधाजनित कष्ट।'),
  },
}

// ── Six strengths (p. 350–351) ───────────────────────────────

export const SIX_STRENGTHS: Bi[] = [
  bi('Sthana bala: exalted, own sign, friend\'s sign, moolatrikona, own navamsha or own drekkana. The Moon and Venus are strong in even signs, the others in odd signs.', 'स्थानबल: उच्च, स्वगृही, मित्रगृही, मूलत्रिकोणस्थ, स्वनवांशस्थ अथवा स्वद्रेष्काणस्थ ग्रह। चंद्रमा और शुक्र सम राशि में, अन्य ग्रह विषम राशि में बली।'),
  bi('Dig bala: Mercury and Jupiter in the lagna (east), Venus and the Moon in the 4th (north), Saturn in the 7th (west), the Sun and Mars in the 10th (south).', 'दिग्बल: बुध और गुरु लग्न (पूर्व) में, शुक्र और चंद्रमा चतुर्थ (उत्तर) में, शनि सप्तम (पश्चिम) में, सूर्य और मंगल दशम (दक्षिण) में।'),
  bi('Kala bala: in a night birth the Moon, Saturn and Mars; in a day birth the Sun, Mercury and Venus. Another view holds Mercury always strong.', 'कालबल: रात के जन्म में चंद्र, शनि और मंगल; दिन के जन्म में सूर्य, बुध और शुक्र। मतांतर से बुध सर्वदा कालबली।'),
  bi('Naisargika bala: Saturn, Mars, Mercury, Jupiter, Venus, Moon and Sun, each stronger than the one before.', 'नैसर्गिकबल: शनि, मंगल, बुध, गुरु, शुक्र, चंद्र और सूर्य उत्तरोत्तर बली।'),
  bi('Cheshta bala: the Sun and Moon in any sign from Capricorn to Gemini; Mars, Mercury, Jupiter, Venus and Saturn when with the Moon.', 'चेष्टाबल: मकर से मिथुन पर्यंत किसी राशि में सूर्य और चंद्रमा; चंद्रमा के साथ रहने से मंगल, बुध, गुरु, शुक्र और शनि।'),
  bi('Drig bala: a planet aspected by benefics.', 'दृग्बल: शुभ ग्रहों से दृष्ट ग्रह।'),
  bi('A strong planet gives the results of the house it occupies according to its own nature: combine the nature of the sign with the nature of the planet.', 'बलवान् ग्रह अपने स्वभाव के अनुसार जिस भाव में रहता है उसका फल देता है: राशिस्वभाव और ग्रहस्वभाव का समन्वय कर फल जानें।'),
]

/** Weakest → strongest. */
export const NAISARGIKA_ORDER: BjGraha[] = ['Sa', 'Ma', 'Me', 'Ju', 'Ve', 'Mo', 'Su']

export const DIG_BALA_HOUSE: Partial<Record<BjGraha, number>> = { Me: 1, Ju: 1, Mo: 4, Ve: 4, Sa: 7, Su: 10, Ma: 10 }

// ── Aspects (p. 351) ─────────────────────────────────────────

/** Full aspects, counted from the planet's own house. The book does not list the nodes' houses; the 7th is used. */
export const FULL_ASPECTS: Record<BjGraha, number[]> = {
  Su: [7], Mo: [7], Me: [7], Ve: [7], Ma: [4, 7, 8], Ju: [5, 7, 9], Sa: [3, 7, 10], Ra: [7], Ke: [7],
}

/** Partial aspects every planet casts, in quarters (charan). */
export const PARTIAL_ASPECTS: Record<number, 1 | 2 | 3> = { 3: 1, 10: 1, 5: 2, 9: 2, 4: 3, 8: 3 }

export const ASPECT_RULE = bi(
  'Every planet sees the 3rd and 10th houses from itself with a quarter aspect, the 5th and 9th with half, the 4th and 8th with three quarters and the 7th in full. Mars also sees the 4th and 8th in full, Jupiter the 5th and 9th, Saturn the 3rd and 10th.',
  'सभी ग्रह अपने स्थान से तीसरे और दसवें भाव को एक चरण दृष्टि से, पाँचवें और नवें को दो चरण, चौथे और आठवें को तीन चरण और सातवें को पूर्ण दृष्टि से देखते हैं। मंगल चौथे-आठवें, गुरु पाँचवें-नवें और शनि तीसरे-दसवें को भी पूर्ण दृष्टि से देखते हैं।',
)

// ── Exaltation, moolatrikona and own sign (p. 352–353) ───────

export const EXALT_SIGN: Record<BjGraha, Rashi> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7, Ra: 2, Ke: 8 }
export const DEBIL_SIGN: Record<BjGraha, Rashi> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1, Ra: 8, Ke: 2 }
/** Deep exaltation degree, where the book gives one. */
export const EXALT_DEGREE: Partial<Record<BjGraha, number>> = { Su: 10, Mo: 3, Ma: 28, Me: 15, Ju: 5, Ve: 27, Sa: 20 }
/**
 * Exaltation that covers only part of the sign: the Moon is exalted up to 3° Taurus,
 * Mercury up to 15° Virgo; past that the sign is moolatrikona (and own sign for Mercury).
 */
export const EXALT_UPTO: Partial<Record<BjGraha, number>> = { Mo: 3, Me: 15 }
/** Moolatrikona sign and the degree span [from, to). The book counts "1° to 20°" as the first twenty degrees. */
export const MT: Record<BjGraha, { sign: Rashi; from: number; to: number } | null> = {
  Su: { sign: 5, from: 0, to: 20 },
  Mo: { sign: 2, from: 3, to: 30 },
  Ma: { sign: 1, from: 0, to: 18 },
  Me: { sign: 6, from: 15, to: 20 },
  Ju: { sign: 9, from: 0, to: 13 },
  Ve: { sign: 7, from: 0, to: 10 },
  Sa: { sign: 11, from: 0, to: 20 },
  Ra: { sign: 4, from: 0, to: 30 },
  Ke: null,
}
export const OWN: Record<BjGraha, Rashi[]> = {
  Su: [5], Mo: [4], Ma: [1, 8], Me: [3, 6], Ju: [9, 12], Ve: [2, 7], Sa: [10, 11], Ra: [1], Ke: [],
}

export const NATURAL_FRIENDS: Record<BjGraha, BjGraha[]> = {
  Su: ['Mo', 'Ma', 'Ju'], Mo: ['Su', 'Me'], Ma: ['Su', 'Mo', 'Ju'], Me: ['Su', 'Ve'], Ju: ['Su', 'Mo', 'Ma'],
  Ve: ['Me', 'Sa'], Sa: ['Me', 'Ve'], Ra: ['Ve', 'Sa'], Ke: ['Ve', 'Sa'],
}
export const NATURAL_ENEMIES: Record<BjGraha, BjGraha[]> = {
  Su: ['Ve', 'Sa'], Mo: [], Ma: ['Me'], Me: ['Mo'], Ju: ['Me', 'Ve'], Ve: ['Su', 'Mo'], Sa: ['Su', 'Mo', 'Ma'],
  Ra: ['Su', 'Mo', 'Ma'], Ke: ['Su', 'Mo', 'Ma'],
}

export const DIGNITY_RULE = bi(
  'Each planet is debilitated at the same degree in the 7th sign from its exaltation. Moolatrikona is weaker than exaltation but stronger than own sign: Sun in Leo 1°–20° is moolatrikona, 21°–30° own sign.',
  'प्रत्येक ग्रह अपने उच्च स्थान से सप्तम राशि में उन्हीं अंशों पर नीच का होता है। उच्च की अपेक्षा मूलत्रिकोण में प्रभाव कम, पर स्वक्षेत्र की अपेक्षा मूलत्रिकोण बली: सिंह के 1 से 20 अंश तक सूर्य का मूलत्रिकोण, 21 से 30 तक स्वक्षेत्र।',
)

// ── Body type (p. 385) ───────────────────────────────────────

export const PLANET_BODY: Partial<Record<BjGraha, { type: Bi; element: Bi; stature: Bi }>> = {
  Su: { type: bi('dry planet', 'शुष्क ग्रह'), element: bi('fire', 'अग्नितत्त्व'), stature: bi('medium', 'सम') },
  Mo: { type: bi('watery planet', 'जलग्रह'), element: bi('water', 'जलतत्त्व'), stature: bi('tall', 'दीर्घ') },
  Ma: { type: bi('dry planet', 'शुष्क ग्रह'), element: bi('fire', 'अग्नितत्त्व'), stature: bi('short', 'ह्रस्व') },
  Me: { type: bi('watery planet', 'जलग्रह'), element: bi('earth', 'पृथ्वीतत्त्व'), stature: bi('medium', 'सम') },
  Ju: { type: bi('watery planet', 'जलग्रह'), element: bi('ether or fire (tejas)', 'आकाश या तेजतत्त्व'), stature: bi('middling or short', 'मध्यम या ह्रस्व') },
  Ve: { type: bi('watery planet', 'जलग्रह'), element: bi('water', 'जलतत्त्व'), stature: bi('middling or short', 'मध्यम या ह्रस्व') },
  Sa: { type: bi('dry planet', 'शुष्क ग्रह'), element: bi('air', 'वायुतत्त्व'), stature: bi('tall', 'दीर्घ') },
}

const FIRE = bi('fire', 'अग्नि')
const EARTH = bi('earth', 'पृथ्वी')
const AIR = bi('air', 'वायु')
const WATER = bi('water', 'जल')

/** Element for every sign; water content and stature only where the scan reaches (Aries–Cancer). */
export const SIGN_BODY: Record<Rashi, { element: Bi; water?: Bi; stature?: Bi }> = {
  1: { element: FIRE, water: bi('quarter water (¼)', 'पादजल (¼)'), stature: bi('short (rises in 24°)', 'ह्रस्व (24 अंश)') },
  2: { element: EARTH, water: bi('half water (½)', 'अर्धजल (½)'), stature: bi('short (rises in 24°)', 'ह्रस्व (24 अंश)') },
  3: { element: AIR, water: bi('waterless (0)', 'निर्जल (0)'), stature: bi('medium (rises in 28°)', 'सम (28 अंश)') },
  4: { element: WATER, water: bi('full water (1)', 'पूर्णजल (1)'), stature: bi('medium (rises in 32°)', 'सम (32 अंश)') },
  5: { element: FIRE }, 6: { element: EARTH }, 7: { element: AIR }, 8: { element: WATER },
  9: { element: FIRE }, 10: { element: EARTH }, 11: { element: AIR }, 12: { element: WATER },
}
