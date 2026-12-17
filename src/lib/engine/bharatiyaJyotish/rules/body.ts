// ─────────────────────────────────────────────────────────────
//  rules/body.ts — chapter 3, book pages 386–393:
//  body build, complexion, beauty, limbs, Kalapurusha,
//  marks and moles, and the setting of the birth.
// ─────────────────────────────────────────────────────────────

import type { Rashi } from '@/types/astrology'
import { bi, type Bi, type BjGraha } from '../common'
import { AIR_SIGNS, EARTH_SIGNS, FIRE_SIGNS, KENDRA, N, NL, WATER_SIGNS, type BjTopic, type RCtx } from './ctx'

const b = bi

/** The book's planet elements: water planets (jalagraha) and the element of each. */
const WATER_PLANETS: BjGraha[] = ['Mo', 'Me', 'Ju', 'Ve']
const FIRE_PLANETS: BjGraha[] = ['Su', 'Ma']
const AIR_PLANETS: BjGraha[] = ['Sa']
const EARTH_PLANETS: BjGraha[] = ['Me']

const lagnaHas = (x: RCtx, gs: BjGraha[]) => x.occ(1).some((g) => gs.includes(g))
const lordSign = (x: RCtx) => x.s(x.lord(1))

export const BODY_BUILD: BjTopic = {
  id: 'body-build',
  part: 'body',
  title: b('Build of the body', 'शरीर की स्थिति (स्थूलता-कृशता)'),
  pages: '386–387',
  intro: b(
    'From the element of the lagna sign, the planets in it and the sign the lagna lord occupies, the book judges whether the body is heavy, lean, short or firm.',
    'लग्न राशि के तत्त्व, उसमें स्थित ग्रह और लग्नेश की राशि से शरीर स्थूल, कृश, नाटा या दृढ़ — यह विचार किया जाता है।',
  ),
  notes: [
    b('Water planets: Moon, Mercury, Jupiter, Venus. Dry planets: Sun, Mars, Saturn. Elements: Sun and Mars fire, Moon and Venus water, Mercury earth, Jupiter ether (or fire), Saturn air.', 'जलग्रह: चंद्र, बुध, गुरु, शुक्र। शुष्कग्रह: सूर्य, मंगल, शनि। तत्त्व: सूर्य-मंगल अग्नि, चंद्र-शुक्र जल, बुध पृथ्वी, गुरु आकाश (या तेज), शनि वायु।'),
    b('The height of the body follows the lagna sign: short (Aries, Taurus, Aquarius, Pisces), medium (Gemini, Cancer, Sagittarius, Capricorn) or tall (Leo, Virgo, Libra, Scorpio).', 'लग्न राशि ह्रस्व, दीर्घ या सम जैसी हो, उसी के अनुसार शरीर की ऊँचाई समझें: ह्रस्व (मेष, वृष, कुंभ, मीन), सम (मिथुन, कर्क, धनु, मकर), दीर्घ (सिंह, कन्या, तुला, वृश्चिक)।'),
    b('Seven checks for the body: (1) what kind of sign the lagna is; (2) what planets are in the lagna; (3) what kind of planet the lagna lord is and in what sign; (4) what planets join the lagna lord; (5) who aspects the lagna; (6) is the lagna lord in the 8th or 12th; (7) is Jupiter in or aspecting the lagna, and in what sign. These show which element dominates; then settle the result with the nine rules.', 'शरीर-आकृति के सात नियम: (1) लग्न राशि कैसी है? (2) लग्न में ग्रह हैं तो कैसे हैं? (3) लग्नेश कैसा ग्रह है और किस राशि में है? (4) लग्नेश के साथ कैसे ग्रह हैं? (5) लग्न पर किसकी दृष्टि है? (6) लग्नेश अष्टम या द्वादश में तो नहीं? (7) गुरु लग्न में है या लग्न को देखता है, और किस राशि में है? इनसे जल, पृथ्वी, अग्नि, वायु में किसकी विशेषता है यह ज्ञात होगा; अंतिम निर्णय पहले के नौ नियमों से करें।'),
  ],
  rules: [
    { id: 'bb1', text: b('A water sign rising with a water planet in it: a heavy body.', 'लग्न जलराशि हो और उसमें जलग्रह हो तो शरीर मोटा।'), test: (x) => WATER_SIGNS.includes(x.asc) && lagnaHas(x, WATER_PLANETS) },
    { id: 'bb2', text: b('The lagna and its lord both in water signs: a very stout body.', 'लग्न और लग्नेश दोनों जलराशि में हों तो शरीर खूब स्थूल।'), test: (x) => WATER_SIGNS.includes(x.asc) && WATER_SIGNS.includes(lordSign(x)) },
    { id: 'bb3', text: b('A fire sign rising with a fire planet in it: strong, though the body looks lean.', 'लग्न अग्निराशि हो और उसमें अग्निग्रह हो तो बली, पर शरीर देखने में दुबला।'), test: (x) => FIRE_SIGNS.includes(x.asc) && lagnaHas(x, FIRE_PLANETS) },
    { id: 'bb4', text: b('A fire or air sign rising with its lord in an earth sign: well-formed strong bones and a solid body.', 'अग्नि या वायु राशि लग्न हो और लग्नेश पृथ्वी राशि में हो तो हड्डियाँ पुष्ट-मज़बूत और शरीर ठोस।'), test: (x) => [...FIRE_SIGNS, ...AIR_SIGNS].includes(x.asc) && EARTH_SIGNS.includes(lordSign(x)) },
    { id: 'bb5', text: b('A fire or air sign rising with its lord in a water sign: a stout body.', 'अग्नि या वायु राशि लग्न हो और लग्नेश जलराशि में हो तो शरीर स्थूल।'), test: (x) => [...FIRE_SIGNS, ...AIR_SIGNS].includes(x.asc) && WATER_SIGNS.includes(lordSign(x)) },
    { id: 'bb6', text: b('An air sign rising with an air planet in it: lean but sharp-witted.', 'लग्न वायुराशि हो और उसमें वायुग्रह हो तो दुबला, पर तीक्ष्ण बुद्धि।'), test: (x) => AIR_SIGNS.includes(x.asc) && lagnaHas(x, AIR_PLANETS) },
    { id: 'bb7', text: b('An earth sign rising with an earth planet in it: short.', 'लग्न पृथ्वीराशि हो और उसमें पृथ्वीग्रह हो तो नाटा।'), test: (x) => EARTH_SIGNS.includes(x.asc) && lagnaHas(x, EARTH_PLANETS) },
    { id: 'bb8', text: b('An earth sign rising with its lord in an earth sign: a stout and firm body.', 'पृथ्वीराशि लग्न हो और लग्नेश पृथ्वीराशि में हो तो शरीर स्थूल और दृढ़।'), test: (x) => EARTH_SIGNS.includes(x.asc) && EARTH_SIGNS.includes(lordSign(x)) },
    { id: 'bb9', text: b('An earth sign rising with its lord in a water sign: a moderately stout body.', 'पृथ्वीराशि लग्न हो और उसका स्वामी जलराशि में हो तो शरीर साधारणतया स्थूल।'), test: (x) => EARTH_SIGNS.includes(x.asc) && WATER_SIGNS.includes(lordSign(x)) },
  ],
}

const LAGNA_COLOUR: Record<Rashi, Bi> = {
  1: b('reddish white', 'लालमिश्रित सफ़ेद'),
  2: b('yellowish white', 'पीला मिश्रित सफ़ेद'),
  3: b('deep reddish white', 'गहरा लालमिश्रित सफ़ेद'),
  4: b('bluish', 'नीला'),
  5: b('dusky grey', 'धूसर'),
  6: b('dark, cloud-coloured', 'घनश्याम'),
  7: b('dark with a reddish tinge', 'कृष्णवर्ण, लाली लिये'),
  8: b('almond brown', 'बादामी'),
  9: b('yellowish', 'पीत वर्ण'),
  10: b('mottled', 'चितकबरा'),
  11: b('sky blue', 'आकाश सदृश नीला'),
  12: b('fair', 'गौर वर्ण'),
}

const PLANET_COLOUR: Record<BjGraha, Bi> = {
  Su: b('red-dark', 'रक्त-श्याम'),
  Mo: b('fair', 'गौर वर्ण'),
  Ma: b('even, medium', 'सम वर्ण'),
  Me: b('dark like durva grass', 'दूर्वादल के समान श्यामल'),
  Ju: b('golden', 'कांचन वर्ण'),
  Ve: b('dusky', 'श्यामल'),
  Sa: b('dark', 'कृष्ण'),
  Ra: b('dark', 'कृष्ण'),
  Ke: b('smoky', 'धूम्र वर्ण'),
}

const LAGNA_PLANET_LOOK: Record<BjGraha, Bi> = {
  Su: b('Sun in the lagna: the eyes are not handsome.', 'रवि लग्न में हो तो आँखें सुंदर नहीं होतीं।'),
  Mo: b('Moon in the lagna: fair but not well-proportioned.', 'चंद्रमा लग्न में हो तो गोरा होते हुए भी सुडौल नहीं होता।'),
  Ma: b('Mars in the lagna: a handsome body, but some mark on the face that mars its beauty.', 'मंगल लग्न में हो तो शरीर सुंदर, पर चेहरे पर सुंदरता में अंतर डालनेवाला कोई निशान।'),
  Me: b('Mercury in the lagna: a glossy dark complexion and more or fewer pox marks.', 'बुध लग्न में हो तो चमकदार साँवला रंग और कम या अधिक चेचक के दाग।'),
  Ju: b('Jupiter in the lagna: fair and shapely, but ages early: hair greys soon, teeth may fall by 45, and fat swells the belly.', 'बृहस्पति लग्न में हो तो गौर रंग, सुडौल शरीर, किंतु कम आयु में ही वृद्ध बना देता है; बाल जल्द सफ़ेद, 45 वर्ष की उम्र में दाँत गिरते हैं; मेदवृद्धि से पेट बड़ा।'),
  Ve: b('Venus in the lagna: a handsome, attractive body.', 'शुक्र लग्न में हो तो शरीर सुंदर और आकर्षक।'),
  Sa: b('Saturn in the lagna: something is lacking in looks.', 'शनि लग्न में हो तो रूप में कमी।'),
  Ra: b('Rahu in the lagna: dark marks on the face.', 'राहु लग्न में हो तो चेहरे पर काले दाग।'),
  Ke: b('Ketu in the lagna: dark marks on the face.', 'केतु लग्न में हो तो चेहरे पर काले दाग।'),
}

export const LOOKS: BjTopic = {
  id: 'looks',
  part: 'body',
  title: b('Complexion and looks', 'रूप-रंग'),
  pages: '387–388',
  intro: b('Colour follows the nature of the lagna sign and the lagna lord; beauty follows the planets in and aspecting the lagna.', 'लग्नेश और लग्नराशि के स्वरूप के अनुसार रूप-रंग का निश्चय करें; सुंदरता लग्न में स्थित और उसे देखनेवाले ग्रहों से।'),
  notes: [
    b('Colour by lagna: Aries reddish white, Taurus yellowish white, Gemini deep reddish white, Cancer bluish, Leo dusky grey, Virgo dark like a cloud, Libra dark with a reddish tinge, Scorpio almond brown, Sagittarius yellowish, Capricorn mottled, Aquarius sky blue, Pisces fair.', 'लग्न से वर्ण: मेष लालमिश्रित सफ़ेद, वृष पीलामिश्रित सफ़ेद, मिथुन गहरा लालमिश्रित सफ़ेद, कर्क नीला, सिंह धूसर, कन्या घनश्याम, तुला कृष्णवर्ण लाली लिये, वृश्चिक बादामी, धनु पीत, मकर चितकबरा, कुंभ आकाश सदृश नीला, मीन गौर।'),
    b('Colour by planet: Sun red-dark, Moon fair, Mars medium, Mercury dark like durva grass, Jupiter golden, Venus dusky, Saturn dark, Rahu dark, Ketu smoky.', 'ग्रह से वर्ण: सूर्य रक्त-श्याम, चंद्र गौर, मंगल सम, बुध दूर्वादल समान श्यामल, गुरु कांचन, शुक्र श्यामल, शनि कृष्ण, राहु कृष्ण, केतु धूम्र।'),
    b('Always weigh aspects: even with ugly-making cruel planets in the lagna, a benefic aspect on it makes one handsome; a malefic aspect reduces beauty.', 'रूप का विचार करते समय ग्रहों की दृष्टि का अवश्य आश्रय लें: लग्न में कुरूपता करनेवाले क्रूर ग्रह रहने पर भी लग्न पर शुभ ग्रह की दृष्टि हो तो जातक सुंदर; पापग्रहों की दृष्टि से सुंदरता में कमी।'),
  ],
  rules: [
    { id: 'lk1', text: b('Malefic aspect on the lagna and the lagna lord: plain-looking.', 'लग्न तथा लग्नेश पर पापग्रह की दृष्टि हो तो कुरूप।'), tone: 'bad', test: (x) => x.aspectors(1).some(x.isMal) && x.touched(x.lord(1), x.malefics) },
    { id: 'lk2', text: b('Mercury and Venus together anywhere: handsome even if not fair.', 'बुध-शुक्र एक साथ कहीं भी हों तो गौरवर्ण न होते हुए भी सुंदर।'), tone: 'good', test: (x) => x.conj('Me', 'Ve') },
    { id: 'lk3', text: b('A benefic in or aspecting the lagna: handsome.', 'शुभग्रह युत या दृष्ट लग्न हो तो सुंदर।'), tone: 'good', test: (x) => x.touchedH(1, x.benefics) },
    ...(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as BjGraha[]).map((g) => ({ id: `lk-${g}`, text: LAGNA_PLANET_LOOK[g], test: (x: RCtx) => x.h(g) === 1 })),
  ],
  derive: (x) => [
    b(`Colour from the lagna (${LAGNA_COLOUR[x.asc].en}) and its lord ${N(x.lord(1)).en} (${PLANET_COLOUR[x.lord(1)].en}).`, `लग्न से वर्ण: ${LAGNA_COLOUR[x.asc].hi}; लग्नेश से: ${PLANET_COLOUR[x.lord(1)].hi}।`),
  ],
}

const LIMB_BY_HOUSE: Bi[] = [
  b('head', 'सिर'),
  b('face and throat', 'मुख और गला'),
  b('chest and lungs', 'वक्षस्थल और फेफड़े'),
  b('heart and breast', 'हृदय और छाती'),
  b('belly and back', 'कुक्षि और पीठ'),
  b('waist and intestines', 'कमर और आँतें'),
  b('the region between navel and genitals', 'नाभि और लिंग के बीच का स्थान'),
  b('genitals and anus', 'लिंग और गुदा'),
  b('thighs', 'ऊरु और जंघा'),
  b('knees', 'घुटने'),
  b('calves', 'पिंडलियाँ'),
  b('feet', 'पैर'),
]

/** Limbs by drekkana of the lagna: index 0 = house 1, 1 = houses 2/12, … 6 = house 7. */
const DREKKANA_LIMBS: Bi[][] = [
  [b('head', 'मस्तक'), b('eyes', 'नेत्र'), b('ears', 'कान'), b('nose', 'नाक'), b('cheeks', 'गाल'), b('chin', 'ठुड्डी'), b('mouth', 'मुख')],
  [b('neck', 'ग्रीवा'), b('shoulders', 'कंधे'), b('arms', 'भुजाएँ'), b('sides of the ribs', 'पंजरी'), b('heart', 'हृदय'), b('belly', 'पेट'), b('navel', 'नाभि')],
  [b('bladder', 'वस्ति'), b('genitals and anus', 'लिंग और गुदामार्ग'), b('testicles', 'अंडकोश'), b('thighs', 'जाँघ'), b('knees', 'घुटने'), b('shins', 'घुटनों के नीचे का भाग'), b('feet', 'पैर')],
]

export const LIMBS: BjTopic = {
  id: 'limbs',
  part: 'body',
  title: b('Limbs, Kalapurusha and the body map', 'अंग-विचार और कालपुरुष'),
  pages: '388–390',
  notes: [
    b('Signs on the houses as limbs: 1st head, 2nd face and throat, 3rd chest and lungs, 4th heart and breast, 5th belly and back, 6th waist and intestines, 7th between navel and genitals, 8th genitals and anus, 9th thighs, 10th knees, 11th calves, 12th feet.', 'भावों की राशियाँ अंग: लग्न सिर, द्वितीय मुख और गला, तृतीय वक्षस्थल और फेफड़े, चतुर्थ हृदय और छाती, पंचम कुक्षि और पीठ, षष्ठ कमर और आँतें, सप्तम नाभि-लिंग के बीच, अष्टम लिंग और गुदा, नवम ऊरु और जंघा, दशम घुटने, एकादश पिंडलियाँ, द्वादश पैर।'),
    b('A limb is short or long as its sign is short or long and as the planet in it is. Four checks: (1) the kind of sign of the limb; (2) the planet in it; (3) the kind of sign its lord sits in; (4) if a planet sits in it, the kind of sign that planet rules. With several planets there, judge by the strongest.', 'अंग की राशि जैसी ह्रस्व या दीर्घ हो और उसमें जैसा ग्रह हो, अंग वैसा ही समझें। चार नियम: (1) अंग की राशि कैसी है; (2) उस राशि में ग्रह कैसा है; (3) अंग-राशि का स्वामी किस प्रकार की राशि में है; (4) अंग-राशि में ग्रह हो तो वह किस प्रकार की राशि का स्वामी है। एक से अधिक ग्रह हों तो सबसे बलवान से विचार करें।'),
    b('Kalapurusha (Time as a person): Sun the soul, Moon the mind, Mars strength, Mercury speech, Jupiter knowledge, Venus happiness, Rahu pride, Saturn sorrow. A strong significator at birth makes that faculty strong, a weak one weak; Saturn works the other way: the weaker Saturn, the better.', 'कालपुरुष: सूर्य आत्मा, चंद्र मन, मंगल बल, बुध वाणी, गुरु ज्ञान, शुक्र सुख, राहु मद और शनि दुःख। जन्म समय आत्मादि कारक बली हों तो आत्मा आदि सबल, दुर्बल हों तो निर्बल; शनि का फल विपरीत — वह जितना हीनबल हो, उतना उत्तम।'),
    b('The six signs behind the lagna (risen, above the horizon: houses 12 back to 7) are the left side of the body; the six ahead of it (below the horizon: houses 2 to 6) are the right side.', 'तात्कालिक लग्न के पीछे की छः राशियाँ (उदित) काल या जातक का बायाँ अंग, और लग्न से आगे की छः (अनुदित, क्षितिज से नीचे) दायाँ अंग।'),
    b('First drekkana rising: 1 head, 2/12 eyes, 3/11 ears, 4/10 nose, 5/9 cheeks, 6/8 chin, 7 mouth. Second: 1 neck, 2/12 shoulders, 3/11 arms, 4/10 ribs, 5/9 heart, 6/8 belly, 7 navel. Third: 1 bladder, 2/12 genitals and anus, 3/11 testicles, 4/10 thighs, 5/9 knees, 6/8 shins, 7 feet.', 'लग्न में प्रथम द्रेष्काण हो तो 1 मस्तक, 2-12 नेत्र, 3-11 कान, 4-10 नाक, 5-9 गाल, 6-8 ठुड्डी, 7 मुख। द्वितीय द्रेष्काण: 1 ग्रीवा, 2-12 कंधे, 3-11 भुजाएँ, 4-10 पंजरी, 5-9 हृदय, 6-8 पेट, 7 नाभि। तृतीय द्रेष्काण: 1 वस्ति, 2-12 लिंग और गुदा, 3-11 अंडकोश, 4-10 जाँघ, 5-9 घुटने, 6-8 घुटनों के नीचे, 7 पैर।'),
    b('A malefic in a limb\'s house gives a wound there; a benefic gives a mark. If the planet is in its own sign or navamsha, the wound or mark is from birth; otherwise it appears in that planet\'s dasha.', 'जिस अंग के भाव में पापग्रह हो उसमें व्रण (घाव), जिसमें शुभग्रह हो उसमें चिह्न कहें। ग्रह अपने गृह या नवांश में हो तो व्रण या चिह्न जन्म से ही, अन्यथा अपनी-अपनी दशा में प्रकट होते हैं।'),
    b('Royal cabinet: Sun and Moon kings, Mercury the prince, Mars the general, Jupiter and Venus ministers, Saturn the servant. The native\'s future takes the shape of the strongest planet at birth.', 'ग्रहों में सूर्य-चंद्र राजा, बुध युवराज, मंगल सेनापति, गुरु-शुक्र मंत्री और शनि भृत्य। जन्म समय जो ग्रह सबल हो, जातक का भविष्य उसके अनुसार बनता है।'),
    b('The Sun rules the half of the zodiac from Leo to Capricorn, the Moon the half from Aquarius to Cancer. More planets in the Sun\'s half: a brilliant, forceful native; more in the Moon\'s half: a gentle one.', 'सिंह से मकर तक छः राशियों का भगणार्ध-अधिपति सूर्य और कुंभ से कर्क तक का चंद्रमा है। सूर्य के भगणार्ध में अधिक ग्रह हों तो जातक तेजस्वी, चंद्र के चक्र में हों तो मृदु स्वभाव।'),
  ],
  rules: [
    { id: 'lm-sun-half', text: b('More planets in the Sun\'s half (Leo to Capricorn): brilliant and forceful.', 'सूर्य के भगणार्ध (सिंह–मकर) में अधिक ग्रह: तेजस्वी।'), test: (x) => sunHalf(x) > 7 - sunHalf(x) },
    { id: 'lm-moon-half', text: b('More planets in the Moon\'s half (Aquarius to Cancer): gentle by nature.', 'चंद्र के भगणार्ध (कुंभ–कर्क) में अधिक ग्रह: मृदु स्वभाव।'), test: (x) => sunHalf(x) < 7 - sunHalf(x) },
    { id: 'lm-sat-weak', text: b('Kalapurusha: Saturn, giver of sorrow, is weak here, which the book counts as good.', 'कालपुरुष: दुःखकारक शनि यहाँ निर्बल है, जिसे पुस्तक उत्तम मानती है।'), tone: 'good', test: (x) => x.weak('Sa') },
  ],
  derive: (x) => {
    const out: Bi[] = []
    // Kalapurusha strengths
    const KP: Array<[BjGraha, Bi]> = [['Su', b('soul', 'आत्मा')], ['Mo', b('mind', 'मन')], ['Ma', b('strength', 'बल')], ['Me', b('speech', 'वाणी')], ['Ju', b('knowledge', 'ज्ञान')], ['Ve', b('happiness', 'सुख')]]
    for (const [g, f] of KP) {
      if (x.strong(g)) out.push(b(`Kalapurusha: ${f.en} is strong (${N(g).en} well placed).`, `कालपुरुष: ${f.hi} सबल (${N(g).hi} बली)।`))
      else if (x.weak(g)) out.push(b(`Kalapurusha: ${f.en} is weak (${N(g).en} weak).`, `कालपुरुष: ${f.hi} निर्बल (${N(g).hi} निर्बल)।`))
    }
    // Wounds and marks by house limbs
    for (let h = 1; h <= 12; h++) {
      const occ = x.occ(h)
      if (!occ.length) continue
      const side = h >= 2 && h <= 6 ? b('right', 'दाएँ') : h >= 8 ? b('left', 'बाएँ') : null
      const limb = LIMB_BY_HOUSE[h - 1]
      const mal = occ.filter(x.isMal)
      const ben = occ.filter(x.isBen)
      const birth = (gs: BjGraha[]) => gs.some((g) => x.own(g) || x.ownD9(g))
      if (mal.length) out.push(b(`Wound on the ${side ? side.en + ' ' : ''}${limb.en} (malefic ${NL(mal).en} in the ${h}th)${birth(mal) ? ', from birth' : ', in its dasha'}.`, `${side ? side.hi + ' ' : ''}${limb.hi} पर व्रण (भाव ${h} में पापग्रह ${NL(mal).hi})${birth(mal) ? ', जन्म से' : ', उसकी दशा में'}।`))
      if (ben.length) out.push(b(`Mark on the ${side ? side.en + ' ' : ''}${limb.en} (benefic ${NL(ben).en} in the ${h}th)${birth(ben) ? ', from birth' : ', in its dasha'}.`, `${side ? side.hi + ' ' : ''}${limb.hi} पर चिह्न (भाव ${h} में शुभग्रह ${NL(ben).hi})${birth(ben) ? ', जन्म से' : ', उसकी दशा में'}।`))
    }
    const dk = x.c.ascDegree !== undefined ? Math.min(2, Math.floor(x.c.ascDegree / 10)) : null
    if (dk !== null) {
      const limbs = DREKKANA_LIMBS[dk]
      const idx = (h: number) => (h <= 7 ? h - 1 : 13 - h)
      for (let h = 1; h <= 12; h++) {
        const occ = x.occ(h)
        if (!occ.length) continue
        const side = h >= 2 && h <= 6 ? b('right', 'दायाँ') : h >= 8 ? b('left', 'बायाँ') : null
        const l = limbs[idx(h)]
        out.push(b(`Drekkana ${dk + 1} rising: house ${h} is the ${side ? side.en + ' ' : ''}${l.en}; ${NL(occ).en} there gives a ${occ.some(x.isMal) ? 'wound' : 'mark'}.`, `लग्न में ${dk + 1} द्रेष्काण: भाव ${h} ${side ? side.hi + ' ' : ''}${l.hi}; वहाँ ${NL(occ).hi} से ${occ.some(x.isMal) ? 'व्रण' : 'चिह्न'}।`))
      }
    }
    return out
  },
}

function sunHalf(x: RCtx): number {
  return (['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as BjGraha[]).filter((g) => x.h(g) && x.s(g) >= 5 && x.s(g) <= 10).length
}

export const MARKS: BjTopic = {
  id: 'marks',
  part: 'body',
  title: b('Marks, moles and scars', 'शरीर के चिह्न, तिल और दाग'),
  pages: '391–392',
  notes: [
    b('Moles, warts and marks are also judged from the lagna sign, the drekkana sign in the lagna and the head-rising signs.', 'जातक के शरीर में तिल, मस्सा, चिह्न आदि का विचार लग्न राशि, लग्नस्थ द्रेष्काण राशि एवं शीर्षोदय राशि आदि से भी किया जाता है।'),
  ],
  rules: [
    { id: 'mk1', text: b('Mars in the lagna and Jupiter or Venus in the 7th: a scar on the head.', 'जन्मलग्न में मंगल और सप्तम में गुरु या शुक्र हो तो सिर में व्रण-दाग।'), test: (x) => x.inH('Ma', 1) && (x.inH('Ju', 7) || x.inH('Ve', 7)) },
    { id: 'mk2', text: b('Mars, Venus and the Moon in the lagna: a head injury leaves a scar in the 2nd or 6th year.', 'जन्मलग्न में मंगल, शुक्र और चंद्रमा हों तो जन्म से दूसरे या छठे वर्ष सिर में चोट से घाव का चिह्न।'), test: (x) => x.inH('Ma', 1) && x.inH('Ve', 1) && x.inH('Mo', 1) },
    { id: 'mk3', text: b('Venus in the lagna and Rahu in the 8th: a mark on the forehead or left ear.', 'जन्मलग्न में शुक्र और आठवें में राहु हो तो मस्तक या बाएँ कान में चिह्न।'), test: (x) => x.inH('Ve', 1) && x.inH('Ra', 8) },
    { id: 'mk4', text: b('Jupiter in the lagna, Rahu in the 7th and a malefic in the 8th: a mark on the left hand.', 'लग्न में बृहस्पति, सप्तम में राहु और आठवें में पापग्रह हो तो बाएँ हाथ में चिह्न।'), test: (x) => x.inH('Ju', 1) && x.inH('Ra', 7) && x.occ(8).some(x.isMal) },
    { id: 'mk5', text: b('Jupiter or Venus in the lagna and a malefic in the 8th: also a mark on the left hand.', 'लग्न में गुरु या शुक्र और अष्टम में पापग्रह हो तो भी बाएँ हाथ में चिह्न।'), test: (x) => (x.inH('Ju', 1) || x.inH('Ve', 1)) && x.occ(8).some(x.isMal) },
    { id: 'mk6', text: b('Mars with Venus in the 11th, 3rd or 6th (or the 12th): a wound mark on the left side.', 'ग्यारहवें, तीसरे या छठे (अथवा बारहवें) भाव में शुक्र युक्त मंगल हो तो वाम पार्श्व में व्रण का चिह्न।'), test: (x) => x.conj('Ma', 'Ve') && x.inH('Ma', 3, 6, 11, 12) },
    { id: 'mk7', text: b('Mars in the lagna and Saturn in the 5th or 9th aspected by Venus: a mole near the genitals or anus.', 'लग्न में मंगल और त्रिकोण (5, 9) में शुक्र की दृष्टि से युक्त शनि हो तो लिंग या गुदा के समीप तिल।'), test: (x) => x.inH('Ma', 1) && x.inH('Sa', 5, 9) && x.aspectsP('Ve', 'Sa') },
    { id: 'mk8', text: b('Venus and Mercury in the 5th or 9th, Jupiter in the 8th and Saturn in the 4th or lagna: a mark on the belly.', 'पंचम या नवम में शुक्र और बुध, अष्टम में गुरु और चतुर्थ या लग्न में शनि हो तो पेट पर चिह्न।'), test: (x) => x.inH('Ve', 5, 9) && x.inH('Me', 5, 9) && x.inH('Ju', 8) && x.inH('Sa', 1, 4) },
    { id: 'mk9', text: b('Venus in the 2nd, the Sun in the 8th and Mars in the 3rd: a mark on the waist.', 'द्वितीय में शुक्र, अष्टम में सूर्य और तृतीय में मंगल हो तो कटि प्रदेश में चिह्न।'), test: (x) => x.inH('Ve', 2) && x.inH('Su', 8) && x.inH('Ma', 3) },
    { id: 'mk10', text: b('Rahu or Venus in the 4th and Saturn or Mars in the lagna: a mark on the sole of the foot.', 'चतुर्थ में राहु-शुक्र में से एक हो और लग्न में शनि या मंगल हो तो पैर के तलवे में चिह्न।'), test: (x) => (x.inH('Ra', 4) || x.inH('Ve', 4)) && (x.inH('Sa', 1) || x.inH('Ma', 1)) },
    { id: 'mk11', text: b('Jupiter in the 12th, the Moon in the 9th and Mercury in the 3rd or 11th: a mark near the anus.', 'बारहवें में बृहस्पति, नवम में चंद्रमा और तृतीय या एकादश में बुध हो तो गुदा स्थान में चिह्न।'), test: (x) => x.inH('Ju', 12) && x.inH('Mo', 9) && x.inH('Me', 3, 11) },
  ],
}

const BED_DIR: Record<Rashi, Bi> = {
  1: b('east', 'पूर्व'), 2: b('east', 'पूर्व'), 3: b('south-east', 'आग्नेय'), 4: b('south', 'दक्षिण'), 5: b('south', 'दक्षिण'), 6: b('south-west', 'नैऋत्य'),
  7: b('west', 'पश्चिम'), 8: b('west', 'पश्चिम'), 9: b('north-west', 'वायव्य'), 10: b('north', 'उत्तर'), 11: b('north', 'उत्तर'), 12: b('north-east', 'ईशान'),
}
const PLANET_DIR: Partial<Record<BjGraha, Bi>> = {
  Su: b('east', 'पूर्व'), Mo: b('north-west', 'वायव्य'), Ma: b('south', 'दक्षिण'), Me: b('north', 'उत्तर'), Ju: b('north-east', 'ईशान'), Ve: b('south-east', 'आग्नेय'), Sa: b('west', 'पश्चिम'), Ra: b('south-west', 'नैऋत्य'),
}
const SHIRSHODAYA: Rashi[] = [3, 5, 6, 7, 8, 11]
const PRISHTHODAYA: Rashi[] = [1, 2, 4, 9, 10]

export const BIRTH_SETTING: BjTopic = {
  id: 'birth-setting',
  part: 'birth',
  title: b('The setting of the birth', 'जन्मसमय के वातावरण का परिज्ञान'),
  pages: '392–393',
  notes: [
    b('The mother\'s bed by the lagna: Aries or Taurus east of the house; Gemini south-east; Cancer or Leo south; Virgo south-west; Libra or Scorpio west; Sagittarius north-west; Capricorn or Aquarius north; Pisces north-east.', 'लग्न से प्रसूतिका की शय्या: मेष, वृष — घर के पूर्व भाग में; मिथुन — अग्निकोण; कर्क, सिंह — दक्षिण; कन्या — नैऋत्य; तुला, वृश्चिक — पश्चिम; धनु — वायुकोण; मकर, कुंभ — उत्तर; मीन — ईशान।'),
    b('The door of the birth room faces the direction of the strongest planet, or of the planet in a kendra (1, 4, 7, 10): Sun east, Moon north-west, Mars south, Mercury north, Jupiter north-east, Venus south-east, Saturn west, Rahu south-west.', 'जो ग्रह सबसे बलवान हो अथवा 1, 4, 7, 10 में स्थित हो उस ग्रह की दिशा में सूतिका गृह का द्वार: रवि पूर्व, चंद्र वायव्य, मंगल दक्षिण, बुध उत्तर, गुरु ईशान, शुक्र आग्नेय, शनि पश्चिम, राहु नैऋत्य।'),
    b('Navamsha in the lagna of a head-rising sign (3, 5, 6, 7, 8, 11): birth head first; of the both-ways sign Pisces: hand first; of a back-rising sign (1, 2, 4, 9, 10): feet first.', 'लग्न में शीर्षोदय (3, 5, 6, 7, 8, 11) राशि का नवांश हो तो मस्तक की ओर से जन्म, उभयोदय मीन का नवांश हो तो प्रथम हाथ, और पृष्ठोदय (1, 2, 4, 9, 10) राशि का नवांश हो तो पाँव की ओर से जन्म।'),
    b('Attendant women at the birth: as many as the planets between the lagna and the Moon. By the lagna: Pisces or Aries two, Taurus or Aquarius four, Cancer or Leo five, the rest (Gemini, Virgo, Libra, Scorpio, Sagittarius, Capricorn) three.', 'लग्न और चंद्रमा के बीच जितने ग्रह हों उतनी उपसूतिकाएँ। मीन, मेष लग्न में दो; वृष, कुंभ में चार; कर्क, सिंह में पाँच; शेष (मिथुन, कन्या, तुला, वृश्चिक, धनु, मकर) में तीन।'),
  ],
  rules: [],
  derive: (x) => {
    const out: Bi[] = [b(`Mother's bed: the ${BED_DIR[x.asc].en} part of the house.`, `प्रसूतिका की शय्या: घर के ${BED_DIR[x.asc].hi} भाग में।`)]
    const kendra = x.all.filter((g) => KENDRA.includes(x.h(g)) && PLANET_DIR[g])
    const strongest = kendra.find((g) => x.dignified(g)) ?? kendra[0]
    if (strongest) out.push(b(`Door of the birth room: ${PLANET_DIR[strongest]!.en} (${N(strongest).en} in a kendra).`, `सूतिका गृह का द्वार: ${PLANET_DIR[strongest]!.hi} (केंद्र में ${N(strongest).hi})।`))
    const n9 = x.c.ascD9
    if (n9) {
      const how = SHIRSHODAYA.includes(n9) ? b('head first', 'मस्तक की ओर से') : n9 === 12 ? b('hand first', 'प्रथम हाथ') : PRISHTHODAYA.includes(n9) ? b('feet first', 'पाँव की ओर से') : null
      if (how) out.push(b(`Birth ${how.en} (lagna navamsha sign ${n9}).`, `जन्म ${how.hi} (लग्न नवांश राशि ${n9})।`))
    }
    const mh = x.h('Mo')
    if (mh) {
      let n = 0
      for (let h = 2; h < mh; h++) n += x.occ(h).filter((g) => g !== 'Mo').length
      const BY: Record<number, number> = { 12: 2, 1: 2, 2: 4, 11: 4, 4: 5, 5: 5 }
      out.push(b(`Attendants: ${n} by the planets between lagna and Moon; ${BY[x.asc] ?? 3} by the lagna sign.`, `उपसूतिकाएँ: लग्न और चंद्र के बीच ग्रहों से ${n}; लग्न राशि से ${BY[x.asc] ?? 3}।`))
    }
    return out
  },
}
