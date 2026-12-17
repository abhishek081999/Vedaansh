// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/houses.ts
//  Chapter 3, pages 353–357: the twelve houses (names, matters,
//  karakas, strong signs, groups) and the rules for judging them.
// ─────────────────────────────────────────────────────────────

import type { Rashi } from '@/types/astrology'
import { bi, type Bi, type BjGraha } from './common'

export interface BjHouse {
  names: Bi
  matters: Bi
  karakas: BjGraha[]
  /** Signs the book calls strong in this house (whole signs only). */
  strongSigns: Rashi[]
  /** The book's wording, including half-signs. */
  strongNote: Bi | null
}

export const HOUSES: Record<number, BjHouse> = {
  1: {
    names: bi('Atma, Sharira, Lagna, Hora, Deha, Vapu, Kalpa, Murti, Anga, Tanu, Udaya, Adya, Prathama, Kendra, Kantaka, Chatushtaya', 'आत्मा, शरीर, लग्न, होरा, देह, वपु, कल्प, मूर्ति, अंग, तनु, उदय, आद्य, प्रथम, केंद्र, कंटक, चतुष्टय'),
    matters: bi('Appearance, marks on the body, community, longevity, happiness, sorrow, discretion, character, brain, nature and physical form. From the lagna lord\'s strength: efficiency at work and rise or fall in one\'s community.', 'रूप, चिह्न, जाति, आयु, सुख, दुःख, विवेक, शील, मस्तिष्क, स्वभाव, आकृति। लग्नेश के बलाबल से कार्यकुशलता और जातीय उन्नति-अवनति का ज्ञान।'),
    karakas: ['Su'],
    strongSigns: [3, 6, 7, 11],
    strongNote: bi('Gemini, Virgo, Libra and Aquarius are strong here.', 'इसमें मिथुन, कन्या, तुला और कुंभ राशियाँ बलवान् मानी जाती हैं।'),
  },
  2: {
    names: bi('Panaphara, Dravya, Swa, Vitta, Kosha, Artha, Kutumba, Dhana', 'पणफर, द्रव्य, स्व, वित्त, कोश, अर्थ, कुटुंब, धन'),
    matters: bi('Family lineage, friends, eyes, ears, nose, voice, beauty, singing, love, comforts, truthful speech, saved wealth (gold, silver, gems), buying and selling.', 'कुल, मित्र, आँख, कान, नाक, स्वर, सौंदर्य, गान, प्रेम, सुखभोग, सत्यभाषण, संचित पूँजी (सोना, चाँदी, मणि, माणिक्य), क्रय एवं विक्रय।'),
    karakas: [],
    strongSigns: [],
    strongNote: null,
  },
  3: {
    names: bi('Apoklima, Upachaya, Parakrama, Sahaja, Bhratri, Dushchikya', 'आपोक्लिम, उपचय, पराक्रम, सहज, भ्रातृ, दुश्चिक्य'),
    matters: bi('Servants, siblings, valour, ornaments, menial work, courage, longevity, bravery, patience, asthma, cough, consumption, breathing, singing and yoga practice.', 'नौकर-चाकर, सहोदर, पराक्रम, आभूषण, दासकर्म, साहस, आयुष्य, शौर्य, धैर्य, दमा, खाँसी, क्षय, श्वास, गायन, योगाभ्यास।'),
    karakas: [],
    strongSigns: [],
    strongNote: null,
  },
  4: {
    names: bi('Kendra, Kantaka, Sukha, Patala, Turya, Hibuka, Griha, Suhrid, Vahana, Yana, Ambu, Bandhu, Nira', 'केंद्र, कंटक, सुख, पाताल, तुर्य, हिबुक, गृह, सुहृद्, वाहन, यान, अंबु, बंधु, नीर'),
    matters: bi('Happiness from mother and father, home, village, cattle, friends, peace, the inner mind, house, property, gardens, stomach disease, liver, compassion, generosity, helping others, deceit, cunning and hidden treasure. This house is above all the mother\'s.', 'मातृ-पितृ सुख, गृह, ग्राम, चतुष्पद, मित्र, शांति, अंतःकरण की स्थिति, मकान, संपत्ति, बाग-बगीचा, पेट के रोग, यकृत, दया, औदार्य, परोपकार, कपट, छल एवं निधि। यह स्थान विशेषतः माता का है।'),
    karakas: ['Mo', 'Me'],
    strongSigns: [4, 12],
    strongNote: bi('Cancer, Pisces and the second half of Capricorn are strong here.', 'इस स्थान में कर्क, मीन और मकर राशि का उत्तरार्ध बलवान् होता है।'),
  },
  5: {
    names: bi('Panchama, Suta, Tanuja, Panaphara, Trikona, Buddhi, Vidya, Atmaja, Vani', 'पंचम, सुत, तनुज, पणफर, त्रिकोण, बुद्धि, विद्या, आत्मज, वाणी'),
    matters: bi('Intellect, management, children, learning, modesty, ethics, organisation, devotion to God, the maternal uncle\'s happiness, loss of a job, ways to wealth, sudden large gains, digestive fire, the womb, success through one\'s own hands, kidneys and bladder.', 'बुद्धि, प्रबंध, संतान, विद्या, विनय, नीति, व्यवस्था, देवभक्ति, मातुल-सुख, नौकरी छूटना, धन मिलने के उपाय, अनायास बहुत धनप्राप्ति, जठराग्नि, गर्भाशय, हाथ का यश, मूत्रपिंड एवं बस्ति।'),
    karakas: ['Ju'],
    strongSigns: [],
    strongNote: null,
  },
  6: {
    names: bi('Apoklima, Upachaya, Trika, Shatru, Ripu, Dvesha, Kshata, Vairi, Roga, Nashta', 'आपोक्लिम, उपचय, त्रिक, शत्रु, रिपु, द्वेष, क्षत, वैरी, रोग, नष्ट'),
    matters: bi('The maternal uncle, enemies, worry, doubt, landholding, disease, pain, wounds, the anus and fame.', 'मामा की स्थिति, शत्रु, चिंता, शंका, ज़मींदारी, रोग, पीड़ा, व्रणादि, गुदास्थान एवं यश।'),
    karakas: ['Sa', 'Ma'],
    strongSigns: [],
    strongNote: null,
  },
  7: {
    names: bi('Kendra, Madana, Saubhagya, Jamitra, Kama', 'केंद्र, मदन, सौभाग्य, जामित्र, काम'),
    matters: bi('Wife, death, the pain of desire, health, sexual thoughts and union, division of limbs, genitals, marriage, business, quarrels and piles.', 'स्त्री, मृत्यु, मदन-पीड़ा, स्वास्थ्य, कामचिंता, मैथुन, अंगविभाग, जननेंद्रिय, विवाह, व्यापार, झगड़े एवं बवासीर।'),
    karakas: [],
    strongSigns: [8],
    strongNote: bi('Scorpio is strong here.', 'इसमें वृश्चिक राशि बलवान् होती है।'),
  },
  8: {
    names: bi('Panaphara, Chaturasra, Trika, Ayu, Randhra, Jivana', 'पणफर, चतुरस्र, त्रिक, आयु, रंध्र, जीवन'),
    matters: bi('Illness, longevity, life, death and its causes, mental anxiety, sea voyages, taking on and repaying debt, diseases of the genitals, and crises.', 'व्याधि, आयु, जीवन, मरण, मृत्यु के कारण, मानसिक चिंता, समुद्रयात्रा, ऋण का होना और उतरना, लिंग-योनि-अंडकोष आदि के रोग एवं संकट।'),
    karakas: ['Sa'],
    strongSigns: [],
    strongNote: null,
  },
  9: {
    names: bi('Dharma, Punya, Bhagya, Trikona', 'धर्म, पुण्य, भाग्य, त्रिकोण'),
    matters: bi('Mental disposition, rise of fortune, character, learning, austerity, religion, travel abroad, pilgrimage, happiness from the father, and charity.', 'मानसिक वृत्ति, भाग्योदय, शील, विद्या, तप, धर्म, प्रवास, तीर्थयात्रा, पिता का सुख एवं दान।'),
    karakas: ['Su', 'Ju'],
    strongSigns: [],
    strongNote: null,
  },
  10: {
    names: bi('Vyapara, Aspada, Mana, Ajna, Karma, Vyoma, Gagana, Madhya, Kendra, Kha, Nabha', 'व्यापार, आस्पद, मान, आज्ञा, कर्म, व्योम, गगन, मध्य, केंद्र, ख, नभ'),
    matters: bi('Government, honour, prestige, employment, the father, authority, business, power, enjoyment of luxury, fame and leadership.', 'राज्य, मान, प्रतिष्ठा, नौकरी, पिता, प्रभुता, व्यापार, अधिकार, ऐश्वर्यभोग, कीर्तिलाभ एवं नेतृत्व।'),
    karakas: ['Su', 'Me', 'Ju', 'Sa'],
    strongSigns: [1, 5, 2],
    strongNote: bi('Aries, Leo, Taurus, the first half of Capricorn and the second half of Sagittarius are strong here.', 'इसमें मेष, सिंह, वृष, मकर का पूर्वार्ध एवं धनु का उत्तरार्ध बलवान् होता है।'),
  },
  11: {
    names: bi('Panaphara, Upachaya, Labha, Uttama, Aya', 'पणफर, उपचय, लाभ, उत्तम, आय'),
    matters: bi('Gains: elephants, horses, gems, auspicious events, motor cars, palanquins, wealth and prosperity.', 'लाभ: गज, अश्व, रत्न, मांगलिक कार्य, मोटर, पालकी, संपत्ति एवं ऐश्वर्य।'),
    karakas: ['Ju'],
    strongSigns: [],
    strongNote: null,
  },
  12: {
    names: bi('Riphha, Vyaya, Trika, Antima, Prantya', 'रिष्फ, व्यय, त्रिक, अंतिम, प्रांत्य'),
    matters: bi('Loss, charity, expenditure, punishment, addiction and disease.', 'हानि, दान, व्यय, दंड, व्यसन एवं रोग।'),
    karakas: ['Sa'],
    strongSigns: [],
    strongNote: null,
  },
}

export type HouseGroup = 'kendra' | 'panaphara' | 'apoklima' | 'trikona' | 'upachaya' | 'chaturasra' | 'maraka' | 'trika'

export const HOUSE_GROUPS: Record<HouseGroup, { houses: number[]; label: Bi }> = {
  kendra: { houses: [1, 4, 7, 10], label: bi('Kendra', 'केंद्र') },
  panaphara: { houses: [2, 5, 8, 11], label: bi('Panaphara', 'पणफर') },
  apoklima: { houses: [3, 6, 9, 12], label: bi('Apoklima', 'आपोक्लिम') },
  trikona: { houses: [5, 9], label: bi('Trikona', 'त्रिकोण') },
  upachaya: { houses: [3, 6, 10, 11], label: bi('Upachaya', 'उपचय') },
  chaturasra: { houses: [4, 8], label: bi('Chaturasra', 'चतुरस्र') },
  maraka: { houses: [2, 7], label: bi('Maraka', 'मारक') },
  trika: { houses: [6, 8, 12], label: bi('Trika', 'त्रिक') },
}

/** The rules of p. 355–357, worded for one house. `{x}` slots are filled by the reader. */
export const RULE = {
  lordOwn: bi('Its lord {lord} is in its own sign: the house gives good results.', 'भावेश {lord} स्वगृही है: इस भाव का फल अच्छा।'),
  lordStrong: bi('Its lord {lord} is {dignity}: the house gives good results.', 'भावेश {lord} {dignity} है: इस भाव का फल शुभ।'),
  lordWeak: bi('Its lord {lord} is {dignity}: the house is weakened.', 'भावेश {lord} {dignity} है: इस भाव का बल घटता है।'),
  lordIn3Malefic: bi('Its lord {lord}, a malefic, falls in the 3rd from the lagna: good.', 'भावेश {lord} पाप ग्रह होकर लग्न से तृतीय में है: अच्छा।'),
  lordIn3Benefic: bi('Its lord {lord}, a benefic, falls in the 3rd from the lagna: moderate results.', 'भावेश {lord} शुभ ग्रह होकर तृतीय में है: मध्यम फल।'),
  lordInDusthana: bi('Its lord {lord} sits in the {house} (6th, 8th or 12th, where every planet is harmful).', 'भावेश {lord} {house} में है (षष्ठ, अष्टम या द्वादश, जहाँ सभी ग्रह अनिष्टकारक)।'),
  lordWithBenefic: bi('Its lord has a benefic with it or aspecting it ({who}): good.', 'भावेश शुभ ग्रह ({who}) से युक्त या दृष्ट है: शुभ फल।'),
  lordWithMalefic: bi('Its lord has a malefic with it or aspecting it ({who}): results decline.', 'भावेश पाप ग्रह ({who}) से युक्त या दृष्ट है: फल का ह्रास।'),
  beneficIn: bi('Benefic here ({who}): excellent results.', 'यहाँ शुभ ग्रह ({who}): उत्तम फल।'),
  beneficInGood: bi('Benefics are good in the 1st, 4th, 5th, 7th, 9th and 10th.', '1, 4, 5, 7, 9, 10 भावों में शुभ ग्रहों का रहना शुभ है।'),
  maleficIn: bi('Malefic here ({who}): the house\'s results decline.', 'यहाँ पाप ग्रह ({who}): इस भाव के फल का ह्रास।'),
  maleficInUpachaya: bi('Malefic here ({who}), and malefics are good in the 3rd, 6th and 11th.', 'यहाँ पाप ग्रह ({who}), और 3, 6, 11 भावों में पाप ग्रहों का रहना शुभ है।'),
  all11: bi('All planets give good results in the 11th house.', 'ग्यारहवें भाव में सभी ग्रह शुभ फलदायक होते हैं।'),
  all8or12: bi('All planets are harmful in the 8th and 12th houses.', '8 और 12 भावों में सभी ग्रह अनिष्टकारक होते हैं।'),
  dusthanaLordHere: bi('{who}, lord of the {of}, sits here: lords of the 6th, 8th and 12th harm the house they occupy.', '{who}, {of} का स्वामी, यहाँ है: छठे, आठवें और बारहवें भाव के स्वामी जिस भाव में रहते हैं उसे अनिष्ट करते हैं।'),
  spoilers: bi('In this house ({who}): Rahu, Ketu and the 8th lord spoil the house they occupy.', 'इस भाव में ({who}): राहु, केतु और अष्टमेश जिस भाव में रहते हैं उसे बिगाड़ते हैं।'),
  pureAspect: bi('Only its own lord, Venus, Mercury or Jupiter join or aspect this house, and no other planet: good results.', 'यह भाव केवल अपने स्वामी, शुक्र, बुध या गुरु से युक्त या दृष्ट है, अन्य किसी से नहीं: शुभ फल।'),
  beneficAspect: bi('Benefic aspect on this house ({who}): good.', 'इस भाव पर शुभ दृष्टि ({who}): शुभ फल।'),
  maleficAspect: bi('Malefic aspect on this house ({who}).', 'इस भाव पर पाप दृष्टि ({who})।'),
  jupiterAlone: bi('Jupiter is alone here: Jupiter alone in the 2nd, 5th, 7th or 11th harms that house (wealth, sons, wife, gains).', 'गुरु यहाँ अकेला है: अकेला गुरु 2, 5, 7 या 11 भाव में हो तो उस भाव (धन, पुत्र, स्त्री, लाभ) को हानि करता है।'),
  karakaAlone: bi('{who}, a karaka of this house, is alone in it: the karaka alone in its own house spoils it.', '{who}, इस भाव का कारक, अकेला यहाँ है: जिस भाव का जो कारक है वह अकेला उस भाव में हो तो उसे बिगाड़ता है।'),
  jupiter6: bi('Jupiter in the 6th destroys enemies.', 'गुरु छठे भाव में शत्रुनाशक।'),
  saturn8: bi('Saturn in the 8th gives long life.', 'शनि आठवें भाव में दीर्घायुकारक।'),
  mars10: bi('Mars in the 10th gives excellent fortune.', 'मंगल दसवें स्थान में उत्तम भाग्यविधायक।'),
  strongSign: bi('The sign here, {sign}, is one the book calls strong in this house.', 'यहाँ की राशि {sign} इस भाव में बलवान् मानी गई है।'),
}

export const MALEFIC_DEGREE = bi(
  'The Sun, Mars, Saturn and Rahu are malefic in rising order; in malefic signs they become especially malefic, in benefic or friendly signs and in exaltation only slightly malefic. The Moon, Mercury, Venus, Ketu and Jupiter are benefic in rising order; in benefic signs more benefic, in malefic signs less.',
  'सूर्य, मंगल, शनि और राहु क्रम से अधिक-अधिक पाप ग्रह हैं; पाप ग्रहों की राशियों में विशेष पापी और शुभ की राशि, मित्र की राशि तथा उच्च में अल्प पापी। चंद्रमा, बुध, शुक्र, केतु और गुरु क्रम से अधिक-अधिक शुभ हैं; शुभ राशियों में अधिक शुभ और पाप राशियों में अल्प शुभ।',
)

export const HOUSE_STEPS: Bi[] = [
  bi('Find the sign in the house and its lord (bhavesha).', 'भाव की राशि और उसका स्वामी (भावेश) देखें।'),
  bi('See where the lord sits and its dignity.', 'भावेश कहाँ बैठा है और उसकी स्थिति (उच्च, स्वगृही, मित्र, शत्रु, नीच) देखें।'),
  bi('See which planets sit in the house and which aspect it.', 'भाव में कौन ग्रह बैठे हैं और कौन देखते हैं, यह देखें।'),
  bi('Benefics joining the lord improve it; malefics damage it.', 'भावेश के साथ शुभ ग्रह फल बढ़ाते हैं, पाप ग्रह घटाते हैं।'),
  bi('Check the house\'s karaka.', 'भाव के कारक ग्रह को देखें।'),
  bi('Combine the sign\'s nature with the planet\'s nature before stating the result.', 'फल कहने से पहले राशिस्वभाव और ग्रहस्वभाव का समन्वय करें।'),
]
