// ─────────────────────────────────────────────────────────────
//  rules/dasha.ts — chapter 3, book pages 488–515: Vimshottari
//  dasha results — each planet by sign, by the house it rules,
//  general antardasha rules, and every antardasha inside each
//  mahadasha. The sign and house-lord results are checked
//  against the chart; the antardasha table is reference.
// ─────────────────────────────────────────────────────────────

import { bi, type Bi, type BjGraha } from '../common'
import { N, type BjRule, type BjTopic, type RCtx } from './ctx'

const b = bi
const SIGN_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
const SIGN_HI = ['मेष', 'वृष', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन']

type SignRow = [string, string] | null
const SIGN_DASHA: Record<BjGraha, { general: Bi; signs: SignRow[] }> = {
  Su: {
    general: b('Travel to other lands, wealth from the ruler, income from trade, fame, love of dharma; a debilitated Sun with or aspected by malefics: debt, illness, separation from dear ones, fear of the ruler and quarrels.', 'प्रदेशगमन, राजा से धन लाभ, व्यापार से आमदनी, ख्यातिलाभ, धर्म में अभिरुचि; सूर्य नीच राशि में पापयुक्त या दृष्ट हो तो ऋणी, व्याधिपीड़ित, प्रियजनों के वियोगजन्य कष्ट, राजा से भय और कलह।'),
    signs: [
      ['eye trouble, loss of money, fear of the ruler, many troubles', 'नेत्ररोग, धनहानि, राजा से भय, नाना प्रकार के कष्ट'],
      ['little joy of wife and sons, heart and eye trouble, opposition from friends', 'स्त्री-पुत्र के सुख से हीन, हृदय और नेत्र का रोगी, मित्रों से विरोध'],
      ['grain and wealth, joy in scripture and poetry, pleasure', 'अन्न-धन युक्त, शास्त्र-काव्य से आनंद, विलास'],
      ['honour from the ruler, wealth, separation from parents and kin, wind disorders', 'राजसम्मान, धनप्राप्ति, माता-पिता बंधुवर्ग से पृथकता, वातजन्य रोग'],
      ['honoured by rulers, high office, cheerful', 'राजमान्य, उच्च पदासीन, प्रसन्न'],
      ['birth of a daughter, love of dharma', 'कन्यारत्न की प्राप्ति, धर्म में अभिरुचि'],
      ['worry over wife and sons, travel abroad', 'स्त्री-पुत्र की चिंता, परदेशगमन'],
      ['growing power, trouble from poison and fire', 'प्रताप की वृद्धि, विष-अग्नि से पीड़ा'],
      ['honour from the ruler, learning', 'राजा से प्रतिष्ठा-प्राप्ति, विद्या की प्राप्ति'],
      ['worry over wife, sons and money, disorders of all three humours, sickly, busy with others\' affairs', 'स्त्री-पुत्र धन आदि की चिंता, त्रिदोष, रोगी, परकार्य से प्रेम'],
      ['talebearing, heart trouble, little money, opposition from relatives', 'पिशुनता, हृदयरोग, अल्पधन, कुटुंबियों से विरोध'],
      ['vehicles, growing standing, wealth and honour, irregular fevers', 'वाहन लाभ, प्रतिष्ठा की वृद्धि, धन-मान की प्राप्ति, विषमज्वर'],
    ],
  },
  Mo: {
    general: b('A full, exalted Moon with benefics: many honours, minister or member of assemblies, learning and wealth. Debilitated or in an enemy\'s sign: quarrels, cruelty, headaches, loss of money.', 'पूर्ण, उच्च का और शुभग्रह युत चंद्रमा हो तो अनेक प्रकार से सम्मान, मंत्री, धारासभा का सदस्य, विद्या, धन आदि; नीच या शत्रुराशि में रहने पर कलह, क्रूरता, सिर में दर्द, धननाश।'),
    signs: [
      ['joy of women, love of foreign lands, quarrels, head trouble', 'स्त्रीसुख, विदेश से प्रीति, कलह, सिररोग'],
      ['wealth and vehicles, love of the wife, the mother\'s death, trouble to the father', 'धन वाहन लाभ, स्त्री से प्रेम, माता की मृत्यु, पिता को कष्ट'],
      ['travel to other lands, gain of property', 'देशांतरगमन, संपत्ति-लाभ'],
      ['hidden illness, growth of wealth and grain, love of the arts', 'गुप्तरोग, धन-धान्य की वृद्धि, कलाप्रेम'],
      ['intelligent, respected, gains wealth', 'बुद्धिमान, सम्मान्य, धनलाभ'],
      ['foreign travel, gains a wife, love of poetry, money', 'विदेशगमन, स्त्रीप्राप्ति, काव्यप्रेम, अर्थलाभ'],
      ['opposition, worry, insult, money from trade, illness in a vital part', 'विरोध, चिंता, अपमान, व्यापार से धनलाभ, मर्म स्थान में रोग'],
      ['worry, illness, ordinary gains, loss of dharma', 'चिंता, रोग, साधारण धन-लाभ, धर्महानि'],
      ['gain of a vehicle, loss of money', 'सवारी का लाभ, धननाश'],
      ['happiness, sons, wife and wealth, trouble from madness or wind disorders', 'सुख, पुत्र-स्त्री-धन की प्राप्ति, उन्माद या वायु रोग से कष्ट'],
      ['vices, debt, pain above and below the navel, teeth and eye trouble', 'व्यसन, ऋण, नाभि से ऊपर तथा नीचे पीड़ा, दाँत नेत्र में रोग'],
      ['income, saving, sons, enemies destroyed', 'अर्थागम, धनसंग्रह, पुत्रलाभ, शत्रुनाश'],
    ],
  },
  Ma: {
    general: b('Mars exalted, in its own sign or moolatrikona: fame, joy of wife and sons, courage and wealth.', 'मंगल उच्च, स्वस्थान या मूलत्रिकोणगत हो तो यशलाभ, स्त्री-पुत्र का सुख, साहस, धनलाभ।'),
    signs: [
      ['wealth, fame, trouble from fire', 'धनलाभ, ख्याति, अग्निपीड़ा'],
      ['illness, money from others, helps others', 'रोग, अन्य से धनलाभ, परोपकाररत'],
      ['lives abroad, crooked, heavy spending, bile and wind trouble, ear trouble', 'विदेशवासी, कुटिल, अधिक खर्च, पित्त-वायु से कष्ट, कान में कष्ट'],
      ['wealthy but distressed, lives away from wife and sons', 'धनयुक्त, क्लेश, स्त्री-पुत्र आदि से दूर निवास'],
      ['gains authority, hurt by weapons and fire, spending', 'शासनलाभ, शस्त्राग्निपीड़ा, धनव्यय'],
      ['full of sons, land, wealth and grain', 'पुत्र, भूमि, धन, अन्न से परिपूर्ण'],
      ['without wife and wealth, no festivity, many tangles, distress', 'स्त्री-धन से हीन, उत्सव-रहित, झंझट अधिक, क्लेश'],
      ['full of grain and wealth, hurt by fire and weapons', 'अन्न-धन से परिपूर्ण, अग्नि-शस्त्र से पीड़ा'],
      ['honoured by rulers, victory, income', 'राजमान्य, जय-लाभ, धनागम'],
      ['authority, gold and gems, success', 'अधिकार-प्राप्ति, स्वर्ण-रत्नलाभ, कार्यसिद्धि'],
      ['lapse of conduct, poverty, illness, heavy spending, worry', 'आचार का अभाव, दरिद्रता, रोग, व्यय अधिक, चिंता'],
      ['debt, worry, cholera, itching, pain', 'ऋण, चिंता, विसूचिका रोग, खुजली, पीड़ा'],
    ],
  },
  Me: {
    general: b('A strong Mercury exalted or in its own sign: progress in learning, science, crafts and farming, wealth, joy of wife and sons; troubles of phlegm, wind and bile.', 'उच्च, स्वराशिगत और बलवान बुध की दशा में विद्या, विज्ञान, शिल्प, कृषि कर्म में उन्नति, धनलाभ, स्त्री-पुत्र को सुख, कफ-वात-पित्त की पीड़ा।'),
    signs: [
      ['loss of money, a turn to deceit', 'धनहानि, छल-कपटयुक्त व्यवहार के लिए प्रवृत्ति'],
      ['wealth and fame, worry over wife and sons, trouble from poison', 'धन, यशलाभ, स्त्रीपुत्र की चिंता, विष से कष्ट'],
      ['small gains, ordinary trouble, the mother\'s happiness', 'अल्पलाभ, साधारण कष्ट, माता को सुख'],
      ['earning, a gift for poetry awakens, foreign travel', 'धनार्जन, काव्यसृजन योग्य प्रतिभा की जागृति, विदेशगमन'],
      ['knowledge, fame, loss of money', 'ज्ञान, यश, धननाश'],
      ['writes books, talent grows, wealth and prosperity', 'ग्रंथों का निर्माण, प्रतिभा का विकास, धन-ऐश्वर्य लाभ'],
      null,
      ['torment of desire, misconduct, heavy spending', 'कामपीड़ा, अनाचार, अधिक खर्च'],
      ['minister, authority, leadership', 'मंत्री, शासन की प्राप्ति, नेतागिरी'],
      ['friendship with low people, loss, small gains', 'नीचों से मित्रता, धनहानि, अल्पलाभ'],
      ['trouble to kin, poverty, illness, weakness', 'बंधुओं को कष्ट, दरिद्रता, रोग, दुर्बलता'],
      ['cough, hurt by poison, fire and weapons, small losses, many tangles', 'खाँसी, विष-अग्नि-शस्त्र से पीड़ा, अल्पहानि, नाना प्रकार की झंझटें'],
    ],
  },
  Ju: {
    general: b('Knowledge, wealth, clothes and vehicles; throat trouble, abdominal lumps, spleen trouble.', 'ज्ञानलाभ, धन-वस्त्र-वाहन लाभ, कंठ रोग, गुल्मरोग, प्लीहा रोग।'),
    signs: [
      ['office, learning, wife, wealth, sons and honour', 'अफसरी, विद्या, स्त्री, धन, पुत्र, सम्मान आदि का लाभ'],
      ['illness, living abroad, loss of money', 'रोग, विदेश में निवास, धनहानि'],
      ['opposition, distress, loss of money', 'विरोध, क्लेश, धननाश'],
      ['gains from the state, prosperity, fame, friendship, high office, service', 'राज्य से लाभ, ऐश्वर्यलाभ, ख्यातिलाभ, मित्रता, उच्चपद, सेवावृत्ति'],
      ['honour from the ruler, sons, wife and kin, joy, full of wealth and grain', 'राजा से मान, पुत्र-स्त्री-बंधु-लाभ, हर्ष, धन-धान्य पूर्ण'],
      ['wealth through a queen\'s patronage, a share in government, travel, disputes, quarrels', 'रानी के आश्रय से धनलाभ, शासन में योगदान, भ्रमण, विवाद, कलह'],
      ['boils, lack of judgment, insult, enmity', 'फोड़ा-फुंसी, विवेक का अभाव, अपमान, शत्रुता'],
      ['sons, good health, wealth, old debts repaid', 'पुत्रलाभ, नीरोगता, धनलाभ, पूर्व ऋण का अदा होना'],
      ['commander, minister, member, high office, small gains', 'सेनापति, मंत्री, सदस्य, उच्च पदासीन, अल्पलाभ'],
      ['money trouble, illness of private parts', 'आर्थिक कष्ट, गुह्यस्थानों में रोग'],
      ['honour from the ruler, member of assemblies, learning and wealth, ordinary comfort', 'राजा से सम्मान, धारासभा का सदस्य, विद्या-धनलाभ, आर्थिक साधारण सुख'],
      ['learning, wealth, wife, sons, joy and happiness', 'विद्या, धन, स्त्री, पुत्र, प्रसन्नता, सुख'],
    ],
  },
  Ve: {
    general: b('Gems, clothes, ornaments, honour, new beginnings, the pangs of desire, comfort of vehicles.', 'रत्न, वस्त्र, आभूषण, सम्मान, नवीन कार्यारंभ, मदनपीड़ा, वाहनसुख।'),
    signs: [
      ['a restless mind, foreign travel, anxiety, love of vices, loss of money', 'मन में चंचलता, विदेश भ्रमण, उद्वेग, व्यसन प्रेम, धनहानि'],
      ['learning, wealth, joy of a daughter', 'विद्यालाभ, धन, कन्या सुख की प्राप्ति'],
      ['love of poetry, joy, wealth, travel abroad, progress in business', 'काव्यप्रेम, प्रसन्नता, धनलाभ, परदेशगमन, व्यवसाय में उन्नति'],
      ['money from effort, ornaments, special love of women', 'उद्यम से धनलाभ, आभूषणलाभ, स्त्रियों से विशेष प्रेम'],
      ['ordinary money trouble, money through the wife, loss of a son, gains from animals', 'साधारण आर्थिक कष्ट, स्त्री द्वारा धनलाभ, पुत्रहानि, पशुओं से लाभ'],
      ['money trouble, unhappy, travel abroad, opposition from wife and sons', 'आर्थिक कष्ट, दुःखी, परदेशगमन, स्त्री-पुत्र से विरोध'],
      ['fame, travel, insult', 'ख्यातिलाभ, भ्रमण, अपमान'],
      ['power, distress, wealth, happiness, worry', 'प्रताप, क्लेश, धनलाभ, सुख, चिंता'],
      ['love of poetry, talent grows, honour from the state, love of sons', 'काव्यप्रेम, प्रतिभा का विकास, राज्य से सम्मान लाभ, पुत्रों से स्नेह'],
      ['worry, trouble, wind and phlegm illness', 'चिंता, कष्ट, वात-कफ के रोग'],
      ['vices, illness, trouble, loss of money', 'व्यसन, रोग, कष्ट, धनहानि'],
      ['money from the ruler and from trade, business grows, leadership', 'राजा से धनलाभ, व्यापार से लाभ, कारोबार की वृद्धि, नेतागिरी'],
    ],
  },
  Sa: {
    general: b('A strong Saturn: wealth, followers, vehicles, power, travel, fame — and illness.', 'बलवान शनि की दशा में धन, जन, सवारी, प्रताप, भ्रमण, कीर्ति, रोग।'),
    signs: [
      ['independence, living away, illness of a vital part, skin trouble, parting from kin', 'स्वतंत्रता, प्रवास, मर्मस्थान में रोग, चर्मरोग, बंधु-बांधव से वियोग'],
      ['idleness, wind trouble, quarrels, vomiting and loose motions, honour from the ruler, victory', 'निरुद्यम, वायुपीड़ा, कलह, वमन, दस्त के रोग, राजा से सम्मान, विजयलाभ'],
      ['debt, trouble, worry, dependence', 'ऋण, कष्ट, चिंता, परतंत्रता'],
      ['eye and ear illness, parting from kin, misfortune, poverty', 'नेत्र-कान के रोग, बंधुवियोग, विपत्ति, दरिद्रता'],
      ['illness, quarrels, money trouble', 'रोग, कलह, आर्थिक कष्ट'],
      ['builds a house, gains land, happiness', 'मकान का निर्माण, भूमिलाभ, सुखी होना'],
      ['wealth and grain, victory, pleasure, comforts', 'धन-धान्य का लाभ, विजय-लाभ, विलास, भोगोपभोग वस्तुओं की प्राप्ति'],
      ['travel, miserliness, low company, ordinary money trouble', 'भ्रमण, कृपणता, नीच संगति, साधारण आर्थिक कष्ट'],
      ['honour from the ruler, fame among people, joy, cheer, renown', 'राजा से सम्मान, जनता में ख्याति, आनंद, प्रसन्नता, यशलाभ'],
      ['money crisis, betrayal, bad company', 'आर्थिक संकट, विश्वासघात, बुरे व्यक्तियों का साथ'],
      ['sons, wealth, wife, happiness, fame and victory', 'पुत्र, धन, स्त्री का लाभ, सुखलाभ, कीर्ति, विजय'],
      ['authority, happiness, honour, health and progress', 'अधिकार-प्राप्ति, सुख, सम्मान, स्वास्थ्य, उन्नति'],
    ],
  },
  Ra: {
    general: b('Rahu and Ketu dashas are mostly unfavourable; Rahu in the 3rd, 6th or 11th gives good results.', 'राहु और केतु की दशा प्रायः अशुभ; राहु 3, 6, 11वें भाव में हो तो उसकी दशा अच्छा फल देती है।'),
    signs: [
      ['money, ordinary success, household quarrels, opposition from a brother', 'अर्थलाभ, साधारण सफलता, घरेलू झगड़े, भाई से विरोध'],
      ['gains from the state, authority, endurance, success', 'राज्य से लाभ, अधिकारप्राप्ति, कष्टसहिष्णुता, सफलता'],
      ['trouble at the start of the dasha, happiness in the middle', 'दशा के प्रारंभ में कष्ट, मध्य में सुख'],
      ['money, sons, new work, saving', 'अर्थलाभ, पुत्रलाभ, नवीन कार्य करना, धन संचित करना'],
      ['love, jealousy, illness, honour, success in work', 'प्रेम, ईर्ष्या, रोग, सम्मान, कार्यों में सफलता'],
      ['gains through middle-class people and trade, loss through vices, love of low deeds, contentment', 'मध्यवर्ग के लोगों से लाभ, व्यापार से लाभ, व्यसनों से हानि, नीच कार्यों से प्रेम, संतोष'],
      ['tangles, sudden trouble, distress from kin, wealth, growing fame and standing', 'झंझट, अचानक कष्ट, बंधु-बांधवों से क्लेश, धनलाभ, यश और प्रतिष्ठा की वृद्धि'],
      ['money trouble, harm from enemies, low deeds', 'आर्थिक कष्ट, शत्रुओं से हानि, नीचकार्यरत'],
      ['fame, standing in assemblies, high office', 'यशलाभ, धारासभाओं में प्रतिष्ठा, उच्चपद-प्राप्ति'],
      ['head illness, wind disorders, money crisis', 'सिर में रोग, वातरोग, आर्थिक संकट'],
      ['wealth, ordinary gains from trade, victory', 'धनलाभ, व्यापार से साधारण लाभ, विजय'],
      ['opposition, quarrels, small gains, illness', 'विरोध, झगड़ा, अल्पलाभ, रोग'],
    ],
  },
  Ke: {
    general: b('Weigh which house the planet rules and which planets it is linked with when judging any dasha.', 'दशाफल का विचार करते समय ग्रह किस भाव का स्वामी है और उसका संबंध कैसे ग्रहों से है, इसका ध्यान रखना आवश्यक है।'),
    signs: [
      ['wealth, fame, health', 'धनलाभ, यश, स्वास्थ्य'],
      ['trouble, loss, pain, worry, small gains', 'कष्ट, हानि, पीड़ा, चिंता, अल्पलाभ'],
      ['fame, opposition from kin, illness, pain', 'कीर्ति, बंधुओं से विरोध, रोग, पीड़ा'],
      ['happiness, welfare, friendship, sons and a wife', 'सुख, कल्याण, मित्रता, पुत्रलाभ, स्त्रीलाभ'],
      ['little happiness, wealth', 'अल्पसुख, धनलाभ'],
      ['healthy, renowned, loves good works, keen on new work', 'नीरोग, प्रसिद्ध, सत्कार्यों से प्रेम, नवीन काम करने की रुचि'],
      ['taste for vices, loss in work, small gains', 'व्यसनों में रुचि, कार्यहानि, अल्पलाभ'],
      ['wealth, honour, sons and wife, phlegm illness, trouble from confinement', 'धन-सम्मान-पुत्र-स्त्रीलाभ, कफ रोग, बंधनजन्य कष्ट'],
      ['head illness, eye trouble, fear, quarrels', 'सिर में रोग, नेत्रपीड़ा, भय, झगड़े'],
      ['loss, gains from ordinary trade, failure in new work', 'हानि, साधारण व्यापारों से लाभ, नवीन कार्यों में असफलता'],
      ['money crisis, pain, worry, parting from kin', 'आर्थिक संकट, पीड़ा, चिंता, बंधु-बांधवों का वियोग'],
      ['ordinary gains, sudden money, fame, learning', 'साधारण लाभ, अकस्मात धनप्राप्ति, लोक में ख्याति, विद्यालाभ, कीर्तिलाभ'],
    ],
  },
}

const DASHA_ORDER: BjGraha[] = ['Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me', 'Ke', 'Ve']

export const DASHA_BY_SIGN: BjTopic = {
  id: 'dasha-sign',
  part: 'other',
  title: b('Dasha results by the planet\'s sign', 'राशि के अनुसार विंशोत्तरी दशाफल'),
  pages: '488–494',
  intro: b('A dasha shows when each planet gives its results — in its mahadasha, antardasha, pratyantardasha and sookshma periods. A planet exalted, in a friend\'s or its own sign gives good results in its dasha; debilitated, in an enemy\'s sign or combust, it gives loss, illness and decline.', 'दशा के द्वारा प्रत्येक ग्रह की फल-प्राप्ति का समय जाना जाता है। सभी ग्रह अपनी दशा, अंतर्दशा, प्रत्यंतर्दशा और सूक्ष्म दशाकाल में फल देते हैं। उच्चराशि, मित्रराशि या अपनी राशि का ग्रह अपनी दशा में अच्छा फल और नीचराशि, शत्रुराशि और अस्तगत ग्रह धन-हानि, रोग, अवनति आदि फल देते हैं।'),
  notes: DASHA_ORDER.map((g) => b(`${N(g).en}: ${SIGN_DASHA[g].general.en}`, `${N(g).hi}: ${SIGN_DASHA[g].general.hi}`)),
  rules: DASHA_ORDER.flatMap((g) =>
    SIGN_DASHA[g].signs.flatMap((row, i): BjRule[] =>
      row ? [{
        id: `ds-${g}-${i + 1}`,
        text: b(`${N(g).en} dasha, ${N(g).en} in ${SIGN_EN[i]}: ${row[0]}.`, `${N(g).hi} दशा, ${SIGN_HI[i]} में ${N(g).hi}: ${row[1]}।`),
        tone: 'mixed',
        test: (x: RCtx) => x.s(g) === i + 1,
      }] : [],
    ),
  ),
}

const HOUSE_LORD_DASHA: Bi[] = [
  b('Bodily comfort and income, but also trouble to the wife.', 'शारीरिक सुख और धनागम, परंतु स्त्रीकष्ट भी।'),
  b('Wealth, but bodily trouble too; if the 2nd lord is with malefics, even death.', 'धनलाभ, पर शारीरिक कष्ट भी; धनेश पापग्रह से युत हो तो मृत्यु भी।'),
  b('Troublesome, worrying, with ordinary income.', 'कष्टकारक, चिंताजनक और साधारण आमदनी कराने वाली।'),
  b('House, vehicles and land, comfort to mother, friends and self. A strong 4th lord aspected by benefics: builds a new house. The 11th and 4th lords both in the 10th or 4th: a mill or large business — though the father suffers. Learning and high university degrees; if it does not come in student days, progress and fame through learning later.', 'घर, वाहन, भूमि आदि के लाभ के साथ माता, मित्रादि और स्वयं को शारीरिक सुख। चतुर्थेश बलवान, शुभग्रहों से दृष्ट हो तो नया मकान बनवाता है। लाभेश और चतुर्थेश दोनों दशम या चतुर्थ में हों तो मिल या बड़ा कारोबार, लेकिन पिता को कष्ट। विद्यालाभ, विश्वविद्यालयों की बड़ी डिग्रियाँ; विद्यार्थीकाल में न मिले तो अन्य समय विद्याविषयक उन्नति और यश।'),
  b('Learning, wealth, more honour, good sense; the mother\'s death or illness. A male 5th lord: a son; a female one: a daughter — weigh with the children yogas.', 'विद्याप्राप्ति, धनलाभ, सम्मानवृद्धि, सुबुद्धि, माता की मृत्यु या माता को पीड़ा। पंचमेश पुरुषग्रह हो तो पुत्र और स्त्रीग्रह हो तो कन्या संतान — संतान योग पर दृष्टि रखना आवश्यक।'),
  b('More illness, fear of enemies, trouble to children.', 'रोगवृद्धि, शत्रुभय और संतान को कष्ट।'),
  b('Grief, bodily and money trouble, decline; a malefic 7th lord: more trouble to the wife, a benefic one: ordinary.', 'शोक, शारीरिक कष्ट, आर्थिक कष्ट और अवनति; सप्तमेश पापग्रह हो तो स्त्री को अधिक कष्ट और शुभग्रह हो तो साधारण कष्ट।'),
  b('Fear of death, the wife\'s death, and also marriage. A malefic 8th lord in the 2nd: grave danger.', 'मृत्युभय, स्त्री-मृत्यु एवं विवाह आदि कार्य; अष्टमेश पापग्रह हो और द्वितीय में बैठा हो तो प्राणसंकट।'),
  b('Pilgrimage, rising fortune, charity and merit, progress through learning, honour, gains from the state, full success in some great work.', 'तीर्थयात्रा, भाग्योदय, दान, पुण्य, विद्या द्वारा उन्नति, भाग्यवृद्धि, सम्मान, राज्य से लाभ और किसी महान कार्य में पूर्ण सफलता।'),
  b('Patronage of the state, wealth, more honour and happiness; troublesome for the mother.', 'राजाश्रय की प्राप्ति, धनलाभ, सम्मान-वृद्धि और सुखोदय; माता के लिए कष्टकारक।'),
  b('Wealth, fame, large gains from trade, and the father\'s death; generally good, but illness if a cruel planet aspects the 11th lord.', 'धनलाभ, ख्याति, व्यापार से प्रचुर लाभ एवं पिता की मृत्यु; साधारणतः शुभ, पर एकादशेश पर क्रूरग्रह की दृष्टि हो तो रोगोत्पादक भी।'),
  b('Loss of money, bodily trouble, worries, ailments and trouble to relatives.', 'धनहानि, शारीरिक कष्ट, चिंताएँ, व्याधियाँ और कुटुंबियों को कष्ट।'),
]

export const DASHA_GENERAL: BjTopic = {
  id: 'dasha-general',
  part: 'other',
  title: b('Dasha by house lordship, and antardasha rules', 'भावेशों के अनुसार दशाफल और अंतर्दशा नियम'),
  pages: '494–497',
  notes: [
    b('A planet in the first drekkana gives its results at the start of its dasha, in the second in the middle and in the third at the end; for a retrograde planet the order is reversed.', 'प्रथम द्रेष्काण में ग्रह हो तो दशा के प्रारंभ में, द्वितीय में मध्य में और तृतीय में अंत में फल; वक्री ग्रह हो तो विपरीत — तृतीय द्रेष्काण में प्रारंभ, द्वितीय में मध्य, प्रथम में अंत।'),
    b('A retrograde planet\'s dasha: loss of place, money and comfort, travel abroad, loss of honour. A direct planet\'s dasha: honour, comfort, wealth, fame, leadership — but in the 6th, 8th or 12th, obstacles to one\'s aims.', 'वक्री ग्रह की दशा में स्थान, धन और सुख का नाश, परदेशगमन, सम्मान की हानि। मार्गी ग्रह की दशा में सम्मान, सुख, धन, यश की वृद्धि, लाभ, नेतागिरी, उद्योग; मार्गी ग्रह 6, 8, 12वें भाव में हो तो अभीष्ट सिद्धि में बाधा।'),
    b('A debilitated or enemy-sign planet\'s dasha: living abroad, separation, losses from enemies and trade, illness, disputes and many misfortunes — lessened if benefics join or aspect it.', 'नीच और शत्रुक्षेत्री ग्रह की दशा में परदेश में निवास, वियोग, शत्रुओं से हानि, व्यापार से हानि, रोग, विवाद और नाना प्रकार की विपत्तियाँ; सौम्य ग्रहों से युत या दृष्ट हो तो बुरा फल कुछ न्यून।'),
    b('Antardasha rules: a malefic antardasha in a malefic mahadasha brings loss, fear of enemies and trouble. Planets 6th or 8th from the mahadasha lord bring loss of place, severe illness or danger. A benefic antardasha in a malefic mahadasha: first half hard, second half good; a malefic one in a benefic mahadasha: the reverse. Benefic within benefic: income, honour, happiness and health. A malefic joined by its enemy within a malefic mahadasha: misfortune.', 'अंतर्दशा नियम: पापग्रह की महादशा में पापग्रह की अंतर्दशा धनहानि, शत्रुभय और कष्ट देने वाली। महादशेश से 6 या 8वें स्थान में स्थित ग्रहों की अंतर्दशा स्थानच्युत, भयानक रोग या मृत्युतुल्य कष्ट। पापग्रह की महादशा में शुभग्रह की अंतर्दशा का पहला आधा भाग कष्टदायक, आखिरी आधा सुखदायक; शुभ की महादशा में पाप की अंतर्दशा का पूर्वार्ध सुखदायक, उत्तरार्ध कष्टकारक। शुभ में शुभ — धनागम, सम्मानवृद्धि, सुखोदय, शारीरिक सुख। पाप की महादशा में अपने शत्रुग्रह से युक्त पापग्रह की अंतर्दशा हो तो विपत्ति।'),
    b('The Moon in Saturn\'s sign: the 7th lord\'s period within it is very hard. Saturn–Moon and Moon–Saturn periods strain money; Jupiter–Saturn and Saturn–Jupiter are poor; Mars–Saturn and Saturn–Mars bring illness; Saturn–Sun and Sun–Saturn trouble elders and worry oneself.', 'शनिक्षेत्र में चंद्रमा हो तो उसकी महादशा में सप्तमेश की दशा परम कष्टदायक। शनि में चंद्रमा और चंद्रमा में शनि आर्थिक रूप से कष्टकारक; बृहस्पति में शनि और शनि में बृहस्पति खराब; मंगल में शनि और शनि में मंगल रोगकारक; शनि में सूर्य और सूर्य में शनि गुरुजनों के लिए कष्टदायक तथा अपने लिए चिंताकारक।'),
  ],
  rules: [
    ...HOUSE_LORD_DASHA.map((text, i): BjRule => ({ id: `dh${i + 1}`, text: b(`Dasha of the ${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'} lord: ${text.en}`, `${i + 1} भाव के स्वामी की दशा: ${text.hi}`), tone: [0, 3, 4, 8, 9, 10].includes(i) ? 'good' : 'bad', test: (x) => x.md !== undefined && x.ruled(x.md).includes(i + 1) })),
    { id: 'dg1', text: b('Rahu in the 3rd, 6th or 11th: its dasha gives good results.', 'राहु 3, 6, 11वें भाव में हो तो उसकी दशा अच्छा फल देती है।'), tone: 'good', test: (x) => x.inH('Ra', 3, 6, 11) },
    { id: 'dg2', text: b('The Moon in a sign of Saturn: within the Moon\'s mahadasha the 7th lord\'s period is very hard.', 'शनिक्षेत्र में चंद्रमा हो तो उसकी महादशा में सप्तमेश की दशा परम कष्टदायक।'), tone: 'bad', test: (x) => x.inS('Mo', 10, 11) },
  ],
  derive: (x) => {
    const out: Bi[] = []
    if (x.md) {
      const hs = x.ruled(x.md)
      const houses = hs.length ? b(` — lord of house ${hs.join(' and ')}`, ` — ${hs.join(' और ')} भाव का स्वामी`) : b(' — rules no house', ' — किसी भाव का स्वामी नहीं')
      const ad = x.ad ? b(`, antardasha of ${N(x.ad).en}`, `, अंतर्दशा ${N(x.ad).hi} की`) : b('', '')
      out.push(b(`Running now: mahadasha of ${N(x.md).en}${houses.en}${ad.en}.`, `अभी चल रही: ${N(x.md).hi} की महादशा${houses.hi}${ad.hi}।`))
    }
    for (const g of ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as BjGraha[]) {
      const d = Math.min(2, Math.floor(x.deg(g) / 10))
      const part = x.retro(g) ? 2 - d : d
      const when = [b('the start', 'प्रारंभ'), b('the middle', 'मध्य'), b('the end', 'अंत')][part]
      out.push(b(`${N(g).en}: results come mainly at ${when.en} of its dasha${x.retro(g) ? ' (retrograde, order reversed)' : ''}.`, `${N(g).hi}: फल मुख्यतः दशा के ${when.hi} में${x.retro(g) ? ' (वक्री, क्रम विपरीत)' : ''}।`))
    }
    return out
  },
}

// Antardasha inside each mahadasha — reference text, in book order.
const ANTAR: [BjGraha, [BjGraha, string, string][]][] = [
  ['Su', [
    ['Su', 'An exalted Sun in 1, 4, 5, 7, 9, 10: wealth, royal honour, marriage, success, fame — and some illness. If the Sun rules the 2nd or 7th, an untimely end is possible.', 'सूर्य उच्च का हो और 1, 4, 5, 7, 9, 10वें स्थान में हो तो धनलाभ, राजसम्मान, विवाह, कार्यसिद्धि, रोग और यश-प्राप्ति। सूर्य द्वितीयेश या सप्तमेश हो तो अल्पमृत्यु भी हो सकती है।'],
    ['Mo', 'The Moon in the lagna, a kendra or trikona: more wealth, house, fields and vehicles; exalted or own sign: joy of wife, wealth, sons, meeting the ruler. Waning or with malefics: loss, trouble, opposition. In 6, 8, 12: fear of water, worry, confinement, illness, urinary trouble, loss of place. In 1, 4, 5, 7, 9, 10 from the mahadasha lord: contentment, growth of family, gains from the state, marriage; in 2, 8, 12 from it: loss, trouble, illness.', 'चंद्रमा लग्न, केंद्र और त्रिकोण में हो तो धनवृद्धि, घर, खेत और वाहन की वृद्धि; उच्च अथवा स्वक्षेत्री हो तो स्त्रीसुख, धनप्राप्ति, पुत्रलाभ और राजा से समागम। क्षीण या पापग्रह से युक्त हो तो धन-धान्य का नाश, कष्ट, विरोध। 6, 8, 12वें स्थान में हो तो जल से भय, मानसिक चिंता, बंधन, रोग, मूत्रकृच्छ्र और स्थानभंग। महादशेश से 1, 4, 5, 7, 9, 10वें भाव में हो तो संतोष, स्त्री-पुत्र की वृद्धि, राज्य से लाभ, विवाह; 2, 8, 12वें भाव में हो तो धननाश, कष्ट, रोग और झंझट।'],
    ['Ma', 'Mars exalted, own sign or in 1, 4, 5, 7, 9, 10: land, wealth, a house, command, more valour, links with authority, brothers prosper. In 6, 8, 12 or with malefics: loss, worry, opposition from brothers, jail, a harsh mind.', 'उच्च और स्वक्षेत्री मंगल हो या 1, 4, 5, 7, 9, 10वें स्थान में हो तो भूमिलाभ, धनप्राप्ति, मकान, सेनापति, पराक्रमवृद्धि, शासन से संबंध और भाइयों की वृद्धि। 6, 8, 12वें भाव में हो या पापग्रह से युक्त हो तो धनहानि, चिंता, कष्ट, भाइयों से विरोध, जेल, क्रूरबुद्धि।'],
    ['Ra', 'Rahu in 1, 4, 5, 7, 9, 10: loss of money, fear of snakes, theft, trouble to family. In 3, 6, 10, 11: royal honour, wealth, rising fortune. 6th or 8th or 12th from the mahadasha lord: confinement, loss of place, wasting, dysentery, fear of snakes or wounds. As 2nd or 7th lord: danger of an untimely end.', 'राहु 1, 4, 5, 7, 9, 10वें भाव में हो तो धननाश, सर्प काटने का भय, चोरी, स्त्री-पुत्रों को कष्ट। 3, 6, 10, 11वें स्थान में हो तो राजमान, धनलाभ, भाग्यवृद्धि। दशा के स्वामी से 6, 8, 12वें हो तो बंधन, स्थानभ्रंश, कारावास, क्षय, अतिसार, सर्प या घाव का भय। द्वितीय और सप्तम का स्वामी हो तो अल्पमृत्यु।'],
    ['Ju', 'Jupiter exalted or own sign in 1, 4, 5, 7, 9, 10: marriage, authority, meeting great people, wealth and sons; as 9th or 10th lord, happiness. 6th, 8th or 12th from the mahadasha lord, debilitated or with malefics: the ruler\'s anger, trouble to family, illness, loss and worry.', 'गुरु उच्च या स्वराशि का 1, 4, 5, 7, 9, 10वें स्थान में हो तो विवाह, अधिकार-प्राप्ति, बड़े पुरुषों के दर्शन, धन-धान्य-पुत्र का लाभ; नौवें या दसवें भाव का स्वामी हो तो सुख। दशेश से 6, 8, 12वें स्थान में, नीच या पापग्रहों से युक्त हो तो राजकोप, स्त्री-पुत्र को कष्ट, रोग, धननाश, मानसिक चिंताएँ।'],
    ['Sa', 'Saturn in 1, 4, 5, 7, 9, 10: enemies destroyed, welfare, marriage, sons, wealth. 6th, 8th or 12th from the mahadasha lord, debilitated or with malefics: loss, sinful deeds, wind illness, quarrels. As 2nd and 7th lord: danger of an untimely end.', 'शनि 1, 4, 5, 7, 9, 10वें भाव में हो तो शत्रुनाश, कल्याण, विवाह, पुत्रलाभ, धनप्राप्ति। दशेश से 6, 8, 12वें, नीच या पापग्रह से युक्त हो तो धननाश, पापकर्मरत, वातरोग, कलह। द्वितीयेश और सप्तमेश शनि हो तो अल्पमृत्यु।'],
    ['Me', 'Mercury in its own or exaltation sign in 1, 4, 5, 7, 9, 10: zest, happiness and wealth; in a benefic sign: sons, marriage, honour. 6th, 8th or 12th from the mahadasha lord: pain, money crisis, fear of the ruler. As 2nd and 7th lord: fever, piles.', 'स्वराशि या उच्च राशि का बुध 1, 4, 5, 7, 9, 10वें स्थान में हो तो उत्साह बढ़ाने वाली, सुखदायक और धनलाभ करने वाली; शुभ राशि में हो तो पुत्रलाभ, विवाह, सम्मान। दायेश से 6, 8, 12वें भाव में हो तो पीड़ा, आर्थिक संकट और राजभय। द्वितीयेश और सप्तमेश बुध हो तो ज्वर, अर्श रोग।'],
    ['Ke', 'Bodily pain, loss of money, distress, mutual quarrels, the ruler\'s anger. 6th, 8th or 12th from the mahadasha lord: teeth trouble, urinary trouble, loss of place, enemies, the father\'s death, travel abroad. In 3, 6, 10, 11: happy. As 2nd and 7th lord: danger of an untimely end.', 'देहपीड़ा, धननाश, मन में व्यथा, आपसी झगड़े, राजकोप। दायेश से 6, 8, 12वें भाव में हो तो दाँतरोग, मूत्रकृच्छ्र, स्थानभ्रंश, शत्रुपीड़ा, पिता का मरण, परदेशगमन; 3, 6, 10, 11वें भाव में हो तो सुखदायक। द्वितीयेश और सप्तमेश हो तो अल्पमृत्यु का योग।'],
    ['Ve', 'Venus exalted or in a friend\'s varga, or in 1, 4, 5, 7, 9, 10: property, royal gains, fame and many comforts. 6th, 8th or 12th from the mahadasha lord: the ruler\'s anger, distress, loss to wife, sons and wealth. Venus in the 6th or 8th from the lagna: danger of an untimely end.', 'उच्च या मित्र के वर्ग में शुक्र हो अथवा 1, 4, 5, 7, 9, 10 में हो तो संपत्तिलाभ, राजलाभ, यशलाभ और नाना प्रकार के सुख। दायेश से 6, 8, 12वें स्थान में हो तो राजकोप, चित्त में क्लेश, स्त्री-पुत्र-धन का नाश। शुक्र लग्न से 6, 8वें भाव में हो तो अल्पमृत्यु।'],
  ]],
  ['Mo', [
    ['Mo', 'The Moon exalted, own sign, in 1, 5, 9, 11 or with the 9th lord: wealth and grain, fame, royal honour, a daughter, marriage. With malefics, debilitated or in 6, 8: loss, loss of place, sloth, the state\'s opposition, trouble to the mother, confinement, the wife\'s loss. As 2nd and 7th lord: fear of a short life.', 'चंद्रमा उच्च का या स्वक्षेत्री हो या 1, 5, 9, 11वें स्थान में हो अथवा भाग्येश से युत हो तो धन-धान्य, यशलाभ, राजसम्मान, कन्यासंतान, विवाह। पापयुक्त, नीच या 6, 8वें स्थान में हो तो धन का नाश, स्थानच्युत, आलस, संताप, राज्य से विरोध, माता को कष्ट, कारागृहवास और भार्या का नाश। द्वितीयेश और सप्तमेश चंद्रमा हो तो अल्पायु का भय।'],
    ['Ma', 'Mars in 1, 4, 5, 7, 9, 10: good fortune, growth, honour from the state, more house and land, victory; exalted or own sign: success, happiness, wealth. In 6, 8, 12 with malefics: harm to house and land, parting from kin, many troubles.', 'मंगल 1, 4, 5, 7, 9, 10वें स्थान में हो तो सौभाग्य, वृद्धि, राज से सम्मान, घर-क्षेत्र की वृद्धि, विजयी; उच्च और स्वक्षेत्री हो तो कार्यलाभ, सुखप्राप्ति और धनलाभ। 6, 8, 12वें स्थान में पापयुक्त हो तो घर-क्षेत्र को हानि, बांधवों से वियोग और नाना प्रकार के कष्ट।'],
    ['Ra', 'Rahu in 1, 4, 5, 7, 9, 10: enemies, fear of thieves, snakes and the ruler, loss of kin and friends, insult, sorrow. With benefic aspect or in 3, 6, 10, 11: success. 6th, 8th or 12th from the mahadasha lord: loss of place, sorrow, trouble from a son, fear, trouble to the wife; in a kendra from it: good.', 'राहु 1, 4, 5, 7, 9, 10वें स्थान में हो तो शत्रुपीड़ा, भय, चोर-सर्प-राजभय, बांधवों का नाश, मित्र को हानि, अपमान, दुःख, संताप। शुभग्रह की दृष्टि या 3, 6, 10, 11वें स्थान में राहु हो तो कार्यसिद्धि। दायेश से 6, 8, 12वें हो तो स्थानभ्रंश, दुःख, पुत्र का क्लेश, भय, स्त्री को कष्ट; दायेश से केंद्र में हो तो शुभ।'],
    ['Ju', 'Jupiter in 1, 4, 5, 7, 9, 10, exalted or own sign: honour from government, wealth, sons. In 6, 8, 12, debilitated, combust or in an enemy\'s sign: ill results, loss of elders and a son, loss of place, sorrow, quarrels. In 1, 4, 5, 7, 9, 10 or 3 from the mahadasha lord: courage, valour, marriage, wealth; 6th, 8th or 12th from it: a short life.', 'गुरु 1, 4, 5, 7, 9, 10 में हो, उच्च या स्वराशि का हो तो शासन से सम्मान, धनप्राप्ति, पुत्रलाभ। 6, 8, 12वें भाव में या नीच, अस्त अथवा शत्रुक्षेत्री हो तो अशुभ फल, गुरुजन तथा पुत्र का नाश, स्थानच्युति, दुःख और कलह। दायेश से 1, 4, 5, 7, 9, 10, 3 में हो तो धैर्य, पराक्रम, विवाह, धनलाभ; 6, 8, 12वें स्थान में हो तो अल्पायु।'],
    ['Sa', 'Saturn in 1, 4, 5, 7, 9, 10, 11, own sign or exalted, touched by benefics: sons, friends and wealth, gains in business, more house and fields. In 6, 8, 12, debilitated or in the 2nd: bathing at holy places, trouble, hurt by weapons.', 'शनि 1, 4, 5, 7, 9, 10, 11 में हो, स्वक्षेत्री या उच्च का हो, शुभग्रह से युत या दृष्ट हो तो पुत्र, मित्र और धन की प्राप्ति, व्यवसाय में लाभ, घर और खेत की वृद्धि। 6, 8, 12वें स्थान में, नीच का अथवा धन स्थान में हो तो पुण्यतीर्थ में स्नान, कष्ट, शस्त्रपीड़ा।'],
    ['Me', 'Mercury in 1, 4, 5, 7, 9, 10, 11 or exalted: respect from the ruler, learning, knowledge, wealth, children, contentment, large gains through business, marriage. In the 2nd or 11th from the mahadasha lord: surely marriage, membership of assemblies, health. Debilitated 6th, 8th or 12th from it: obstacles, loss of land, confinement, trouble to family. As 2nd and 7th lord: fever.', 'बुध 1, 4, 5, 7, 9, 10, 11वें स्थान में हो या उच्च का हो तो राजा से आदर, विद्यालाभ, ज्ञानवृद्धि, धनप्राप्ति, संतानप्राप्ति, संतोष, व्यवसाय द्वारा प्रचुर लाभ, विवाह। दायेश से 2, 11वें स्थान में हो तो निश्चय विवाह, धारासभा के सदस्य, आरोग्य या सुख। दायेश से 6, 8, 12वें स्थान में नीच का हो तो बाधा, कष्ट, भूमि का नाश, कारागृहवास, स्त्री-पुत्र को कष्ट। द्वितीयेश और सप्तमेश हो तो ज्वर से कष्ट।'],
    ['Ke', 'Ketu in 3, 1, 4, 5, 7, 9, 10, 11: wealth, happiness, joy from wife and sons; in a kendra, the 11th or a trikona from the mahadasha lord: a little happiness, wealth. With malefics or 6th, 8th or 12th from it: quarrels. As 2nd and 7th lord: health suffers.', 'केतु 3, 1, 4, 5, 7, 9, 10, 11वें स्थान में हो तो धन का लाभ, सुखप्राप्ति, स्त्री-पुत्र से सुख; दायेश से केंद्र, लाभ और त्रिकोण में हो तो अल्पसुख, धन की प्राप्ति। पापग्रह से दृष्ट अथवा युत हो या दायेश से 6, 8, 12वें स्थान में हो तो कलह। द्वितीयेश और सप्तमेश हो तो आरोग्य में हानि।'],
    ['Ve', 'Venus in a kendra, the 11th or a trikona, exalted or own sign: authority in government, fame, minister or officer, growth of family, a new house, a charming wife, health. Joined to the mahadasha lord: bodily ease, good name, more house and land. Debilitated, combust or with malefics: loss of land, sons, friends, wife; harm from the state. In the 2nd, exalted or own sign: a treasure. 6th, 8th or 12th from the mahadasha lord with malefics: sorrow from living abroad. As 2nd and 7th lord: fear of a short life.', 'केंद्र, लाभ, त्रिकोण में शुक्र हो या उच्च का, स्वक्षेत्री हो तो राजशासन में अधिकार, ख्याति, मंत्री या अफसर, स्त्री-पुत्र आदि की वृद्धि, नवीन घर का निर्माण, सुख, रमणीय स्त्री का लाभ, आरोग्य। दायेश से युत हो तो देह में सुख, अच्छी ख्याति, घर-खेत की वृद्धि। नीच, अस्तगत, पापग्रह से युत या दृष्ट हो तो भूमि, पुत्र, मित्र, पत्नी आदि का नाश, राज से हानि। धनस्थान में, उच्च का या स्वक्षेत्री हो तो निधिलाभ। दायेश से 6, 8, 12वें स्थान में पापयुक्त हो तो परदेश में रहने से दुःख। द्वितीयेश और सप्तमेश हो तो अल्पायु का भय।'],
    ['Su', 'The Sun exalted, own sign or in 1, 4, 5, 7, 9, 10: royal honour, wealth, joy at home, villages and land, children. 6th, 8th or 12th from the mahadasha lord or with malefics: fear of snakes, the ruler and thieves, fever, travel abroad, pain. As 2nd and 7th lord: fevers.', 'सूर्य उच्च का हो, स्वक्षेत्री हो या 1, 4, 5, 7, 9, 10वें स्थान में हो तो राजसम्मान, धनलाभ, घर में सुख, ग्राम, भूमि आदि का लाभ, संतानप्राप्ति। दायेश से 6, 8, 12वें स्थान में हो, पापयुत हो तो सर्प, राजा एवं चोर से भय, ज्वर रोग, परदेशगमन और पीड़ा। द्वितीयेश और सप्तमेश हो तो ज्वरबाधा।'],
  ]],
  ['Ma', [
    ['Ma', 'Mars in 1, 4, 5, 7, 9, 10 or with the lagna lord: splendour, wealth, sons, happiness; exalted or own sign: more house or fields and wealth. In 6, 8, 12 touched by malefics: urinary trouble, wounds, boils, harm from snakes and thieves, fear of the ruler. As 2nd and 7th lord: bodily trouble.', 'मंगल 1, 4, 5, 7, 9, 10 में हो, लग्नेश से युत हो तो वैभवप्राप्ति, धनलाभ, पुत्रप्राप्ति, सुखप्राप्ति; उच्च का अथवा स्वक्षेत्री हो तो घर या खेत की वृद्धि तथा धनलाभ। 6, 8, 12वें स्थान में पापग्रह से युत या दृष्ट हो तो मूत्रकृच्छ्र रोग, घाव, फोड़ा-फुंसी, सर्प और चोर से पीड़ा, राजा से भय। द्वितीयेश और सप्तमेश हो तो शारीरिक कष्ट।'],
    ['Ra', 'Rahu exalted, moolatrikona, touched by benefics or in 1, 4, 5, 7, 9, 10: honour from the ruler, house and fields, wife and sons, success in business, travel abroad. With malefics in 6, 8, 12: thieves, snakes, the ruler; wind, bile and wasting; jail. In the 2nd: loss of money. As 2nd and 7th lord: fear of an untimely end.', 'राहु उच्च, मूलत्रिकोणी और शुभग्रह से दृष्ट या युत हो या 1, 4, 5, 7, 9, 10वें स्थान में हो तो राजा से सम्मान, घर, खेत का लाभ, स्त्री-पुत्र का लाभ, व्यवसाय में सफलता, परदेशगमन। पापग्रह से युक्त 6, 8, 12वें स्थान में हो तो चोर, सर्प, राजा से कष्ट, वात, पित्त और क्षयरोग, जेल। धन स्थान में हो तो धन का नाश। द्वितीयेश और सप्तमेश राहु हो तो अल्पमृत्यु का भय।'],
    ['Ju', 'Jupiter in 1, 4, 5, 7, 9, 10, 11, 12 or exalted: fame, respect in the land, more wealth, authority, wife and sons; in 1, 4, 5, 7, 9, 10, 11 from the mahadasha lord: house and land, health, gains in trade, fruit of effort, honour from the ruler. Debilitated, combust or with malefics in 6, 8, 12: thieves and snakes, bile, madness, loss of a brother.', 'गुरु 1, 4, 5, 7, 9, 10, 11, 12 स्थान में हो, उच्च का हो तो यशलाभ, देश में मान्य, धन-धान्य की वृद्धि, शासन में अधिकार, स्त्री-पुत्र लाभ; दायेश से 1, 4, 5, 7, 9, 10, 11वें स्थान में हो तो घर, खेत की वृद्धि, आरोग्यलाभ, व्यापार में लाभ, उद्यम से फल, राजा से आदर। 6, 8, 12वें स्थान में नीच का, अस्तगत, पापयुत या दृष्ट हो तो चोर और सर्प से पीड़ा, पित्तविकार, उन्मत्तता, भ्रातृनाश।'],
    ['Sa', 'Saturn own sign, moolatrikona, exalted or in 1, 4, 5, 7, 9, 10: royal comfort, more fame, growth of sons and grandsons. Debilitated, in an enemy\'s sign or in 6, 8, 12: loss of wealth and grain, jail, illness, worry. As 7th and 2nd lord, or malefic-aspected in 6, 8, 12: grave danger.', 'शनि स्वक्षेत्री, मूलत्रिकोणी, उच्च का या 1, 4, 5, 7, 9, 10वें स्थान में हो तो राजसुख, यशवृद्धि, पुत्र-पौत्र की वृद्धि। नीच का, शत्रुक्षेत्री हो या 6, 8, 12वें भाव में हो तो धन-धान्य का नाश, जेल, रोग, चिंता। सप्तमेश और द्वितीयेश हो अथवा 6, 8, 12वें भाव में पापदृष्ट हो तो प्राणसंकट।'],
    ['Me', 'Mercury in 1, 4, 5, 7, 9, 10: lovely daughters, love of dharma, fame, love of justice, fine food. Debilitated, combust or in 6, 8, 12: heart trouble, disgrace, fetters, loss of kin, wife and son, many troubles. 6th, 8th or 12th from the mahadasha lord with malefics: disgrace; as 2nd and 7th lord: a grave illness.', 'बुध 1, 4, 5, 7, 9, 10 में हो तो सुंदर कन्या संततिवाला, धर्म में रुचि, यशलाभ, न्याय से प्रेम तथा सुंदर पदार्थ खाने को मिलते हैं। नीच या अस्तगत अथवा 6, 8, 12वें भाव में हो तो हृदयरोग, मानहानि, पैरों में बेड़ी का पड़ना, बांधवों का नाश, स्त्री-मरण, पुत्रमरण और नाना कष्ट। दायेश से पापयुक्त होकर 6, 8, 12वें स्थान में हो तो मानहानि; द्वितीयेश और सप्तमेश हो तो महाव्याधि।'],
    ['Ke', 'Ketu in 1, 4, 5, 7, 9, 10, 11 touched by benefics: wealth, land, sons, more fame, a commander\'s post, honour. 6th, 8th or 12th from the mahadasha lord with malefics: illness, fear, distrust, trouble to family.', 'केतु 1, 4, 5, 7, 9, 10, 11वें स्थान में शुभग्रह से युत या दृष्ट हो तो धन, भूमि, पुत्र का लाभ, यश की वृद्धि, सेनापति का पद, सम्मान। दायेश से 6, 8, 12वें भाव में पापयुक्त हो तो व्याधि, भय, अविश्वास, पुत्र-स्त्री को कष्ट।'],
    ['Ve', 'Venus in 1, 4, 5, 7, 9, 10, exalted, moolatrikona or own sign: royal gains, ornaments, happiness; with the lagna lord: growth of family and wealth; in 1, 2, 4, 5, 7, 9, 10, 11 from the mahadasha lord: prosperity, children, song and dance, pilgrimage; with the 10th lord: builds tanks, rest houses and wells. 6th, 8th or 12th from it: trouble, tangles, worry for children, loss, false blame, quarrels.', 'शुक्र 1, 4, 5, 7, 9, 10वें भाव में हो, उच्च, मूलत्रिकोणी अथवा स्वराशि का हो तो राजलाभ, आभूषणप्राप्ति और सुखप्राप्ति; लग्नेश से युत हो तो पुत्र-स्त्री आदि की वृद्धि, ऐश्वर्य; दायेश से 1, 2, 4, 5, 7, 9, 10, 11वें स्थान में हो तो लक्ष्मी की प्राप्ति, संतानलाभ, सुखप्राप्ति, गीत, नृत्य, तीर्थयात्रा; कर्मेश से युक्त हो तो तालाब, धर्मशाला, कुआँ आदि बनवाने का परोपकारी काम। दायेश से 6, 8, 12वें भाव में हो तो कष्ट, झंझटें, संतानचिंता, धननाश, मिथ्यापवाद, कलह।'],
    ['Su', 'The Sun exalted, own sign or moolatrikona in 1, 4, 5, 7, 9, 10: vehicles, fame, sons, wealth and grain. 6th, 8th or 12th from the mahadasha lord touched by malefics: pain, distress, illness, loss, obstacles.', 'सूर्य उच्च, स्वराशि या मूलत्रिकोणी 1, 4, 5, 7, 9, 10वें स्थान में हो तो वाहनलाभ, यशप्राप्ति, पुत्रलाभ, धन-धान्य लाभ। दायेश से 6, 8, 12वें भाव में पापग्रह से युत या दृष्ट हो तो पीड़ा, संताप, कष्ट, व्याधि, धननाश, कार्यबाधा।'],
    ['Mo', 'The Moon exalted, moolatrikona, own sign or with benefics: royal gains, a minister\'s post, honour, festivities, marriage, joy from family and parents, wishes fulfilled. Debilitated, in an enemy\'s sign or combust, 6th, 8th or 12th from the mahadasha lord: loss to family, trouble, loss of cattle and grain, fear of thieves. As 2nd or 7th lord: danger of an untimely end.', 'चंद्र उच्च, मूलत्रिकोणी, स्वराशि या शुभग्रह युत हो तो राजलाभ, मंत्रीपद, सम्मान, उत्सवों का होना, विवाह, स्त्री-पुत्रों का सुख, माता-पिता से सुख, मनोरथसिद्धि। नीच, शत्रु राशि या अस्तगत होकर दायेश से 6, 8, 12वें स्थान में हो तो स्त्री-पुत्र की हानि, कष्ट, पशु, धान्य का नाश, चोरभय। द्वितीयेश या सप्तमेश हो तो अकालमरण का भय।'],
  ]],
  ['Ra', [
    ['Ra', 'Rahu in Cancer, Taurus, Scorpio, Virgo or Sagittarius: honour, authority, gains in trade. In 3, 6, 11, touched by benefics or exalted: high office in government, zeal, welfare, sons. In 6, 8, 12 touched by malefics: trouble, loss, parting from kin, tangles, worry. In the 7th: illness.', 'कर्क, वृष, वृश्चिक, कन्या और धनु राशि का राहु हो तो सम्मान, शासनलाभ, व्यापार में लाभ। राहु 3, 6, 11वें भाव में हो, शुभग्रह से युत या दृष्ट हो, उच्च का हो तो राज्यशासन में उच्चपद, उत्साह, कल्याण एवं पुत्रलाभ। 6, 8, 12वें भाव में पापग्रह से युत या दृष्ट हो तो कष्ट, हानि, बंधुओं का वियोग, झंझट, चिंताएँ। 7वें भाव में हो तो रोग।'],
    ['Ju', 'Jupiter in 1, 4, 5, 7, 9, 10, own sign, moolatrikona or exalted: enemies destroyed, worship, honour, wealth, vehicles and sons. Debilitated, combust or in an enemy\'s sign in 6, 8, 12: without money, trouble, many obstacles, pain to family.', 'गुरु 1, 4, 5, 7, 9, 10वें स्थान में स्वगृही, मूलत्रिकोणी या उच्च का हो तो शत्रुनाश, पूजा, सम्मान, धनलाभ, सवारी, पुत्र आदि की प्राप्ति। नीच, अस्तगत या शत्रुराशि में होकर 6, 8, 12वें भाव में हो तो धनहीन, कष्ट, विघ्न-बाधाओं का बाहुल्य, स्त्री-पुत्रों को पीड़ा।'],
    ['Sa', 'Saturn in 1, 4, 5, 7, 9, 10, 11, exalted or moolatrikona: festivities, gains, honour, large works, building rest houses and tanks. Debilitated or in an enemy\'s sign in 6, 8, 12: grave trouble to family, fights, many troubles. As 2nd or 7th lord: danger of an untimely end.', 'शनि 1, 4, 5, 7, 9, 10, 11वें भाव में उच्च या मूलत्रिकोणी हो तो उत्सव, लाभ, सम्मान, बड़े कार्य, धर्मशाला-तालाब का निर्माण। नीच, शत्रुक्षेत्री होकर 6, 8, 12वें भाव में हो तो स्त्री-पुत्र पर संकट, लड़ाई और नाना कष्ट। द्वितीयेश या सप्तमेश शनि हो तो अकालमरण का भय।'],
    ['Me', 'Mercury in 1, 4, 5, 7, 9, 10, own sign, exalted and strong: welfare, wealth from trade, learning, fame, marriage festivities. In 6, 8, 12 joined to Saturn\'s sign, or 6th, 8th or 12th from the mahadasha lord: loss, quarrels, crisis, the ruler\'s anger, parting from a son. As 2nd and 7th lord: danger of an untimely end.', 'बुध 1, 4, 5, 7, 9, 10वें स्थान में स्वक्षेत्री, उच्च का, बलवान हो तो कल्याण, व्यापार से धनप्राप्ति, विद्याप्राप्ति, यशलाभ और विवाहोत्सव। 6, 8, 12वें स्थान में शनि की राशि से युत या दृष्ट हो या दायेश से 6, 8, 12वें स्थान में हो तो हानि, कलह, संकट, राजकोप, पुत्र का वियोग। द्वितीयेश और सप्तमेश बुध हो तो अकालमरण का भय।'],
    ['Ke', 'Wind fever, wandering and sorrow; with a benefic: wealth, honour, land and happiness. Ketu in 1, 4, 5, 7, 9, 10, 8, 12: a very hard period.', 'वातज्वर, भ्रमण और दुःख; शुभग्रह से केतु युत हो तो धन की प्राप्ति, सम्मान, भूमिलाभ और सुख। 1, 4, 5, 7, 9, 10, 8, 12वें स्थान में केतु हो तो उसकी दशा महान कष्ट देने वाली।'],
    ['Ve', 'Venus in 1, 4, 5, 7, 9, 10, 11: a son\'s birth, royal honour, splendour, marriage. Debilitated, in an enemy\'s sign or with Saturn or Mars in 6, 8, 12: illness, quarrels, separation, loss of kin, trouble to the wife, colic. 6th, 8th or 12th from the mahadasha lord: sudden misfortune, false blame, urinary disorders. As 2nd and 7th lord: danger of an untimely end.', 'शुक्र 1, 4, 5, 7, 9, 10, 11वें स्थान में हो तो पुत्रोत्सव, राजसम्मान, वैभवप्राप्ति, विवाह आदि उत्सव। 6, 8, 12वें भाव में शुक्र नीच का, शत्रुक्षेत्री, शनि या मंगल से युत हो तो रोग, कलह, वियोग, बंधुहानि, स्त्री को पीड़ा, शूलरोग। दायेश से 6, 8, 12वें स्थान में हो तो अचानक विपत्ति, झूठे दोष, प्रमेह रोग। द्वितीयेश और सप्तमेश हो तो अकालमरण का भय।'],
    ['Su', 'The Sun in its own sign or exalted in the 5th, 9th or 11th: more wealth and grain, fame, travel abroad, money through royal patronage. Debilitated 6th, 8th or 12th from the mahadasha lord: fever, dysentery, quarrels, the ruler\'s hostility, hurt by fire.', 'सूर्य स्वक्षेत्री, उच्च का 5, 9, 11वें भाव में हो तो धन-धान्य की वृद्धि, कीर्ति, परदेशगमन, राजाश्रय से धनप्राप्ति। दायेश से 6, 8, 12वें भाव में नीच का हो तो ज्वर, अतिसार, कलह, राजद्वेष, अग्निपीड़ा।'],
    ['Mo', 'A strong Moon in 1, 4, 5, 7, 9, 10, 11: happiness and plenty. 6th, 8th or 12th from the mahadasha lord: many troubles, loss, disputes, lawsuits.', 'बलवान चंद्रमा 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो सुख-समृद्धि। दायेश से 6, 8, 12वें भाव में हो तो नाना प्रकार के कष्ट, धनहानि, विवाद, मुकदमा आदि से कष्ट।'],
    ['Ma', 'Mars in 1, 4, 5, 7, 9, 10, 11: more house and fields, joy of children, bodily trouble, a sudden mishap, a change of job and high office. 6th, 8th or 12th from the mahadasha lord with malefics: harm to family, trouble to a brother, many tangles.', 'मंगल 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो घर, खेत की वृद्धि, संतानसुख, शारीरिक कष्ट, अकस्मात किसी प्रकार की विपत्ति, नौकरी में परिवर्तन एवं उच्च पद की प्राप्ति। दायेश से 6, 8, 12वें स्थान में पापयुक्त हो तो स्त्री-पुत्र को हानि, सहोदर भाई को पीड़ा और अनेक प्रकार की झंझटें।'],
  ]],
  ['Ju', [
    ['Ju', 'Jupiter exalted and own sign in a kendra: clothes, a car, ornaments, a fine new house; with the 9th and 10th lords: wife, sons, wealth. Debilitated or in 6, 8, 12: sorrow, quarrels, loss, separation. Often Jupiter–Jupiter does not pass well.', 'गुरु उच्च और स्वक्षेत्री होकर केंद्रगत हो तो वस्त्र, मोटर, आभूषण, नवीन सुंदर मकान आदि की प्राप्ति; भाग्येश और कर्मेश से युक्त हो तो स्त्री, पुत्र, धन लाभ। नीच राशि का या 6, 8, 12वें भाव में हो तो दुःख, कलह, हानि, कष्ट और पुत्र-स्त्री का वियोग। प्रायः गुरु में गुरु का अंतर अच्छा नहीं बीतता।'],
    ['Sa', 'Saturn exalted, own sign, moolatrikona or in 1, 4, 5, 7, 9, 10, 11: land, wealth, vehicles, sons, travel to the west, meeting great people. Debilitated, combust, in an enemy\'s sign or in 6, 8, 12: fever, sorrow, trouble to the wife, loss of property; 6th, 8th or 12th from the mahadasha lord: many troubles. As 2nd and 7th lord: bodily trouble or danger of an untimely end.', 'शनि उच्च, स्वक्षेत्री, मूलत्रिकोणी हो या 1, 4, 5, 7, 9, 10, 11वें भाव में स्थित हो तो भूमि, धन, सवारी, पुत्र आदि का लाभ, पश्चिम दिशा में यात्रा और बड़े पुरुषों से मिलना। नीच, अस्तगत या शत्रुक्षेत्री हो या 6, 8, 12वें भाव में हो तो ज्वरबाधा, मानसिक दुःख, स्त्री को कष्ट, संपत्ति की क्षति; दायेश से 6, 8, 12वें हो तो नाना कष्ट। द्वितीयेश और सप्तमेश हो तो शारीरिक कष्ट या अकालमरण का भय।'],
    ['Me', 'Mercury own sign, exalted or moolatrikona, or strong in 1, 4, 5, 7, 9, 10, 11: member of assemblies, minister, officer, happiness, wealth, sons. In 6, 8, 12 or 6th, 8th or 12th from the mahadasha lord: many troubles, illness, the wife\'s loss. As 2nd and 7th lord: great trouble or danger of an untimely end.', 'बुध स्वराशि, उच्च या मूलत्रिकोणी हो अथवा 1, 4, 5, 7, 9, 10, 11वें भाव में बलवान होकर स्थित हो तो धारासभाओं का सदस्य, मंत्री, अफसर, सुख, धनलाभ, पुत्रलाभ। 6, 8, 12वें भाव में हो या दायेश से 6, 8, 12वें भाव में हो तो नाना कष्ट, रोग, भार्यामरण। द्वितीयेश और सप्तमेश हो तो महान कष्ट या अकालमरण का भय।'],
    ['Ke', 'Ketu with a benefic: happiness. 6th, 8th or 12th from the mahadasha lord with malefics: the ruler\'s anger, confinement, loss, illness. In 4, 5, 9, 10 from it: desired gains, gains from effort and from animals.', 'शुभग्रह से केतु युक्त हो तो सुख। दायेश से 6, 8, 12वें स्थान में पापयुक्त हो तो राजकोप, बंधन, धननाश, रोग। दायेश से 4, 5, 9, 10वें स्थान में हो तो अभीष्ट लाभ, उद्यम से लाभ, पशुलाभ।'],
    ['Ve', 'A strong Venus with a kendra lord in the 5th or 11th: happiness, welfare, wealth, building rest houses, tanks and wells, sons, a wife, new work. 6th, 8th or 12th from the mahadasha lord or the lagna: trouble, quarrels, confinement, worry. As 2nd and 7th lord: danger of an untimely end.', 'बलवान शुक्र केंद्रेश से युक्त होकर 5, 11वें भाव में हो तो सुख, कल्याण, धनलाभ, धर्मशाला, तालाब, कुआँ आदि का निर्माण, पुत्रलाभ, स्त्रीलाभ, नवीन कार्य। शुक्र दायेश से या लग्न से 6, 8, 12वें स्थान में हो तो कष्ट, कलह, बंधन, चिंता। द्वितीयेश और सप्तमेश हो तो अकालमरण का भय।'],
    ['Su', 'The Sun exalted or own sign in 1, 4, 5, 7, 9, 10, 11: honour, quick gains, vehicles, sons. 6th, 8th or 12th from the lagna lord or mahadasha lord: head illness, fever, sinful deeds, parting from kin. As 2nd and 7th lord: a very hard time.', 'सूर्य उच्च का स्वक्षेत्री होकर 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो सम्मानप्राप्ति, तत्काल लाभ, सवारी की प्राप्ति, पुत्रप्राप्ति। लग्नेश या दायेश से 6, 8, 12वें स्थान में हो तो सिर में रोग, ज्वरपीड़ा, पापकर्म, बंधु वियोग। द्वितीयेश और सप्तमेश हो तो महाकष्टकारक समय।'],
    ['Mo', 'A strong Moon in 1, 4, 5, 7, 9, 10, 11: good works, honour, fame, growth of sons and grandsons. 6th, 8th or 12th from the lagna lord or mahadasha lord: insult, grief, loss of place, parting from the maternal uncle, sorrow to the mother. As 2nd lord: great trouble.', 'बलवान चंद्रमा 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो सत्कार्य, सम्मान, कीर्ति, पुत्र-पौत्र की वृद्धि। लग्नेश या दायेश से 6, 8, 12वें स्थान में हो तो अपमान, खेद, स्थानच्युति, मातुलवियोग, माता को दुःख। द्वितीयेश हो तो महाकष्ट।'],
    ['Ma', 'Mars exalted or own sign in 1, 4, 5, 7, 9, 10: land, building mills, success; in a kendra from the mahadasha lord touched by benefics: pilgrimage, land through scholarship, fame through new work. 6th, 8th or 12th from it touched by malefics: loss of wealth, grain and house.', 'उच्च या स्वगृही मंगल 1, 4, 5, 7, 9, 10वें भाव में हो तो भूमिलाभ, मिलों का निर्माण और कार्यसिद्धि। दायेश से केंद्र स्थान में शुभग्रह से युत या दृष्ट हो तो तीर्थयात्रा, विद्वत्ता से भूमिलाभ, नवीन कार्यों द्वारा यश लाभ। दायेश से 6, 8, 12वें भाव में पापग्रह से युत या दृष्ट हो तो धन-धान्य और घर का नाश।'],
    ['Ra', 'Rahu exalted, own sign or moolatrikona in 3, 6, 11: fame, honour, learning, travel far, property and welfare. 6th, 8th or 12th from the mahadasha lord: trouble, fear, unease, quarrels, illness, bad dreams, small gains.', 'उच्च, स्वक्षेत्री या मूलत्रिकोणी राहु 3, 6, 11वें भाव में हो तो ख्याति, सम्मान, विद्यालाभ, दूरदेशगमन, संपत्ति और कल्याण। दायेश से 6, 8, 12वें भाव में हो तो कष्ट, भय, व्याकुलता, कलह, रोग, दुःस्वप्न, शारीरिक कष्ट, अल्पलाभ।'],
  ]],
  ['Sa', [
    ['Sa', 'Saturn own sign, exalted or moolatrikona, or in 1, 4, 5, 7, 9, 10, 11: honour, fame, authority, high office, knowledge of foreign languages, growth of family. Debilitated or with malefics in 6, 8, 12: bleeding, dysentery, abdominal lumps. As 2nd and 7th lord: grave danger is possible.', 'स्वराशि, उच्च और मूलत्रिकोण का शनि हो अथवा 1, 4, 5, 7, 9, 10, 11वें भाव में स्थित हो तो सम्मान, ख्याति, शासन-प्राप्ति, उच्चपद की प्राप्ति, विदेशीय भाषाओं का ज्ञान, स्त्री-पुत्र की वृद्धि। नीच या पापयुक्त होकर 6, 8, 12वें भाव में हो तो रक्तस्राव, अतिसार, गुल्मरोग। द्वितीयेश और सप्तमेश हो तो प्राणसंकट भी संभव।'],
    ['Me', 'Mercury in 1, 4, 5, 7, 9, 10: honour, fame, learning, wealth, bodily ease; a new business started now brings large gains. 6th, 8th or 12th from the mahadasha lord: little happiness, success by wit, meeting great people, fear, chills, fever, dysentery.', 'बुध 1, 4, 5, 7, 9, 10वें स्थान में हो तो सम्मान, कीर्ति, विद्या, धन, देहसुख; नवीन व्यापार आरंभ करने से प्रचुर धन लाभ। दायेश से 6, 8, 12वें भाव में बुध हो तो अल्पसुख, बुद्धि से कार्यसिद्धि, बड़े लोगों का समागम, भय, शीतज्वर, अतिसार आदि रोग।'],
    ['Ke', 'Ketu touched by benefics: loss of place, distress, loss of money and grave trouble to family. With the lagna lord, or 6th, 8th or 12th from the mahadasha lord: happiness (as the book has it).', 'शुभग्रह से युत या दृष्ट केतु हो तो स्थानभ्रंश, क्लेश, धनहानि, स्त्री-पुत्र पर संकट। लग्नेश से युत या दायेश से 6, 8, 12वें भाव में केतु हो तो सुख।'],
    ['Ve', 'Venus exalted or own sign in 1, 4, 5, 7, 9, 10, 11 touched by benefics: health, wealth, welfare, respect, progress, happiness. In an enemy\'s sign, debilitated or combust in 6, 8, 12: loss of the wife, loss of place, change of post, small gains. 6th, 8th or 12th from the mahadasha lord: fever, pyorrhoea, a fall from a tree, distress, disputes.', 'उच्च का या स्वक्षेत्री शुक्र 1, 4, 5, 7, 9, 10, 11वें भाव में शुभग्रह से युत या दृष्ट हो तो आरोग्यलाभ, धनप्राप्ति, कल्याण, आदर, उन्नति, सुख। शत्रुक्षेत्री, नीच या अस्तगत शुक्र 6, 8, 12वें स्थान में हो तो स्त्रीमरण, स्थानभ्रंश, पद-परिवर्तन, अल्पलाभ। दायेश से 6, 8, 12वें भाव में हो तो ज्वर, पीड़ा, पायरिया रोग, वृक्ष से पतन, संताप, विरोध और झगड़े।'],
    ['Su', 'The Sun exalted, own sign or with the 9th lord in 1, 4, 5, 7, 9, 10, 11: plenty of milk and curd at home, sons, welfare, promotion, a change in life, fame. 6th, 8th or 12th from the lagna or the mahadasha lord: heart trouble, loss, loss of place, sorrow, regret. As 2nd and 7th lord: great trouble.', 'उच्च का, स्वराशि का या भाग्येश से युत 1, 4, 5, 7, 9, 10, 11वें स्थान में सूर्य हो तो घर में दही-दूध की प्रचुरता, पुत्र की प्राप्ति, कल्याण, पदवृद्धि, जीवन में परिवर्तन, यश की प्राप्ति। सूर्य लग्न या दायेश से 6, 8, 12वें भाव में हो तो हृदय में रोग, हानि, स्थानभ्रंश, दुःख, पश्चात्ताप। द्वितीयेश और सप्तमेश होने पर महान कष्ट।'],
    ['Mo', 'The Moon aspected by Jupiter, exalted, own sign or in 1, 4, 5, 7, 9, 10, 11: more good fortune, joy for the parents, growth in business. Waning or with malefics: loss, separation from parents, trouble to children, spending, illness.', 'चंद्रमा गुरु से दृष्ट हो, उच्च का हो, स्वक्षेत्री हो, 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो सौभाग्य वृद्धि, माता-पिता को सुख, कारोबार में बढ़ती। क्षीण चंद्रमा या पापग्रह से युत चंद्रमा हो तो धननाश, माता-पिता का वियोग, संतान को कष्ट, धन का खर्च और रोग।'],
    ['Ma', 'A strong Mars in 1, 4, 5, 7, 9, 10, 11 or with the lagna lord: happiness, wealth, the ruler\'s favour, property, a new house, setting up mills or factories. Debilitated or combust: travel abroad, loss, imprisonment. As 2nd or 7th lord: danger of an untimely end.', 'बलवान भौम 1, 4, 5, 7, 9, 10, 11वें भाव में हो या लग्नेश से युत हो तो सुख, धनलाभ, राजप्रीति, संपत्तिलाभ, नये घर का निर्माण, मिल या नवीन कारखानों का स्थापन। नीच का या अस्तगत हो तो परदेशगमन, धनहानि, कारागृह का दंड। द्वितीयेश या सप्तमेश होने से अकालमरण का भय।'],
    ['Ra', 'Quarrels, distress, pain, worry, envy, loss, travel abroad, quarrels with friends. Rahu exalted or own sign in the 11th: wealth, property and every comfort.', 'कलह, चित्त में क्लेश, पीड़ा, चिंता, द्वेष, धननाश, परदेशगमन, मित्रों से कलह। उच्च या स्वगृही राहु लाभस्थान में हो तो धनलाभ, संपत्ति की प्राप्ति और अन्य समस्त सुख।'],
    ['Ju', 'A strong Jupiter with benefics in 1, 4, 5, 7, 9, 10, 11: wishes fulfilled, honour, sons, drive for new work. Debilitated, combust or with malefics in 6, 8, 12: skin disease, travel abroad, loss in work, loss of wealth and grain; weak and 6th, 8th or 12th from the mahadasha lord: enmity with brothers, harm to a son, punishment by the state.', 'बलवान गुरु शुभग्रहों से युत होकर 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो मनोरथसिद्धि, सम्मानप्राप्ति, पुत्रलाभ, नवीन कार्यों के करने की प्रेरणा। 6, 8, 12वें स्थान में नीच, अस्तगत या पापग्रह से युत होकर हो तो कुष्ठरोग, परदेशगमन, कार्यहानि, धन-धान्य का नाश। दायेश से 6, 8, 12वें में निर्बल गुरु हो तो भाइयों से द्वेष, पुत्र पर संकट और राजदंड।'],
  ]],
  ['Me', [
    ['Me', 'Gains, happiness, learning, fame and splendour. Debilitated or with a fierce planet in 6, 8, 12: fear, distress, quarrels, illness, grief, loss. As 2nd or 7th lord: a relative may be lost in this period.', 'लाभ, सुख, विद्या, कीर्ति, वैभव की प्राप्ति। नीच या उग्र ग्रह से युक्त होकर बुध 6, 8, 12वें स्थान में हो तो भय, क्लेश, कलह, रोग, शोक, हानि। बुध द्वितीयेश या सप्तमेश हो तो किसी संबंधी का वियोग।'],
    ['Ke', 'Ketu with the lagna lord or mahadasha lord: small gains, bodily ease, learning and fame. 6th, 8th or 12th from the mahadasha lord with malefics: many troubles.', 'लग्नेश या दायेश से केतु युक्त हो तो अल्पलाभ, शारीरिक सुख, विद्या और यश का लाभ। दायेश से 6, 8, 12वें भाव में पापग्रह युत हो तो नाना प्रकार का कष्ट।'],
    ['Ve', 'Wealth and property, fame through learning, saving, gains in business, prosperity. 6th, 8th or 12th from the mahadasha lord: many tangles, small gains, trouble to the wife, parting from kin, distress. As 2nd or 7th lord: grave danger is possible.', 'धन, संपत्ति का लाभ, विद्या द्वारा ख्याति, धन का संचय, व्यवसाय में लाभ, समृद्धि। दायेश से शुक्र 6, 8, 12वें स्थानों में हो तो नाना प्रकार की झंझटें, अल्पलाभ, भार्याकष्ट, बंधुवियोग, मन में संताप। द्वितीयेश या सप्तमेश हो तो प्राणसंकट भी संभव।'],
    ['Su', 'An exalted Sun: happiness; with Mars: land; joined to or aspected by the lagna lord: wealth and land. 6th, 8th or 12th from the mahadasha lord with Mars and Rahu: hurt by thieves, fire or weapons, bile illness, distress. As 2nd or 7th lord: danger of an untimely end.', 'उच्च का सूर्य हो तो सुख, मंगल युत हो तो भूमिलाभ; लग्नेश से युत या दृष्ट हो तो धनप्राप्ति, भूमिलाभ। दायेश से सूर्य 6, 8, 12वें स्थान में मंगल-राहु से युत हो तो चोर, अग्नि या शस्त्र से पीड़ा, पित्तजन्य रोग, संताप। द्वितीयेश या सप्तमेश हो तो अकालमरण का भय।'],
    ['Mo', 'The Moon exalted, own sign and with benefics: happiness, a daughter, wealth, promotion in service. A weak Moon 6th, 8th or 12th from the mahadasha lord: loss, bad deeds, state punishment, money taken by deceit.', 'उच्च, स्वराशि और शुभग्रहों से युत चंद्रमा हो तो सुख, कन्यालाभ, धनप्राप्ति, नौकरी में तरक्की। निर्बल चंद्रमा दायेश से 6, 8, 12वें भाव में हो तो धननाश, बुरे कार्य, राजदंड, छल-कपट द्वारा धन हरण।'],
    ['Ma', 'Mars exalted, own sign and with benefics: a house, land and fields, fame through writing books, a taste for poetry. Debilitated, combust or in an enemy\'s sign: fear of thieves, loss of place, opposition from sons and friends. As 2nd or 7th lord: danger of an untimely end.', 'उच्च, स्वराशि और शुभग्रहों से युत होने पर मकान, भूमि, खेत की प्राप्ति, पुस्तकों के निर्माण द्वारा यश, कविता में अभिरुचि। मंगल नीच का, अस्तगत या शत्रुक्षेत्री हो तो चोर से भय, स्थानभ्रंश, पुत्र-मित्रों से विरोध। द्वितीयेश या सप्तमेश हो तो अकालमरण का भय।'],
    ['Ra', 'Rahu in 6, 8, 12: illness, loss, wind fever. In 3, 6, 10, 11: honour, gains from the ruler, small wealth, growth in trade and fame.', 'राहु 6, 8, 12वें स्थान में हो तो रोग, धननाश, वातज्वर। 3, 6, 10, 11वें भाव में हो तो सम्मान, राजा से लाभ, अल्प धनलाभ, व्यापार में वृद्धि और कीर्ति।'],
    ['Ju', 'Jupiter exalted, own sign or with benefics in 1, 4, 5, 7, 9, 10: standing, writing books, festivities, wealth. 6th, 8th or 12th from the mahadasha lord: loss, insult; with Saturn or Mars: quarrels, pain, the mother\'s loss, fights, loss, bodily trouble.', 'उच्च, स्वराशि या शुभग्रहों से युत गुरु 1, 4, 5, 7, 9, 10वें स्थान में हो तो प्रतिष्ठा, ग्रंथ निर्माण, उत्सव, धनलाभ। गुरु दायेश से 6, 8, 12वें भाव में हो तो हानि, अपमान तथा शनि, मंगल से युत हो तो कलह, पीड़ा, माता पर संकट, झगड़ा, धननाश, शारीरिक कष्ट।'],
    ['Sa', 'Saturn exalted, own sign or moolatrikona: more welfare, gains, royal honour, standing. 6th, 8th or 12th from the mahadasha lord: loss of kin, sorrow, trouble, travel abroad. As 2nd or 7th lord placed in the 2nd or 3rd: grave danger in this period.', 'उच्च, स्वराशि या मूलत्रिकोण का शनि हो तो कल्याण की वृद्धि, लाभ, राजसम्मान, बड़प्पन। दायेश से शनि 6, 8, 12वें भाव में हो तो बंधुनाश, दुःखप्राप्ति, कष्ट, परदेशगमन। शनि द्वितीयेश या सप्तमेश होकर द्वितीय या तृतीय में हो तो इस दशा में प्राणसंकट।'],
  ]],
  ['Ke', [
    ['Ke', 'Ketu in a kendra, trikona or the 11th: land, wealth and grain, cattle, joy of family. Debilitated, combust or in 6, 8, 12: illness, insult, loss of wealth and grain, trouble to family, a restless mind. Linked with the 2nd or 7th lord: great trouble.', 'केतु केंद्र, त्रिकोण और लाभ भाव में हो तो भूमि, धन-धान्य, चतुष्पद आदि का लाभ, स्त्री-पुत्र से सुख। नीच या अस्तगत हो या 6, 8, 12वें स्थान में हो तो रोग, अपमान, धन-धान्य का नाश, स्त्री-पुत्र को पीड़ा, मन चंचल। द्वितीयेश या सप्तमेश के साथ संबंध हो तो महाकष्ट।'],
    ['Ve', 'Venus exalted, own sign, in 1, 4, 5, 7, 9, 10, 11 or with the mahadasha lord: the ruler\'s favour, good fortune, wealth; with the 9th and 10th lords: wealth from the ruler, honour, happiness, progress. 6th, 8th or 12th from the mahadasha lord or with malefics there: disgrace, money trouble, quarrels with the wife, trouble to sons, decline.', 'शुक्र उच्च, स्वराशि का हो या 1, 4, 5, 7, 9, 10, 11वें भाव में या दायेश से युक्त हो तो राजप्रीति, सौभाग्य, धनलाभ; भाग्येश और कर्मेश से युक्त हो तो राजा से धनलाभ, सम्मान, सुख और उन्नति। दायेश से 6, 8, 12वें भाव में हो या पापयुक्त होकर इन स्थानों में हो तो मानहानि, धनकष्ट, स्त्री से झगड़ा, पुत्रों को कष्ट और अवनति।'],
    ['Su', 'The Sun own sign, exalted or in 1, 4, 5, 7, 9, 10, 11: every comfort at first, some trouble in the middle. Debilitated, combust or with malefics in 6, 8, 12: state punishment, trouble, pain, separation from parents, foreign travel. As 2nd lord: troublesome.', 'सूर्य स्वक्षेत्री, उच्च का हो या 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो प्रारंभ में सर्वसुख, मध्य में कुछ कष्ट। नीच, अस्तगत या पापग्रह से युक्त 6, 8, 12वें भाव में हो तो राजदंड, कष्ट, पीड़ा, माता-पिता का वियोग, विदेश गमन। सूर्य द्वितीयेश हो तो कष्टकारक।'],
    ['Mo', 'The Moon exalted or own sign: comfort from the state, wealth, a daughter, welfare, land, success in industry, saving, joy from sons. A debilitated, waning Moon in 6, 8, 11: fear, illness, worry, lawsuits.', 'चंद्रमा उच्च का, स्वराशि का हो तो राज्य से सुख, धनलाभ, कन्या संतान की प्राप्ति, कल्याण, भूमिलाभ, उद्योग में सफलता, धनसंग्रह, पुत्र से सुख। नीच का क्षीण चंद्रमा 6, 8, 11वें भाव में हो तो भय, रोग, चिंता और मुकदमे के झंझट।'],
    ['Ma', 'Mars exalted, own sign or in 1, 4, 5, 7, 9, 10, 11: land, victory, sons, growth in trade; in a kendra or trikona from the mahadasha lord: honour in the land, fame, standing. In 2, 6, 8, 12 from it: travel abroad, decline, loss in business, grave danger, madness, urinary or genital illness.', 'भौम उच्च का, स्वराशि का या 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो भूमिलाभ, विजय, पुत्रलाभ, व्यापार में वृद्धि; दायेश से केंद्र, त्रिकोण में हो तो देश में सम्मान, कीर्ति, बड़प्पन। दायेश से 2, 6, 8, 12वें स्थान में हो तो परदेशगमन, अवनति, कारोबार में हानि, प्राणसंकट, पागलपन, प्रमेह या अन्य जननेंद्रिय-संबंधी रोग।'],
    ['Ra', 'Rahu exalted, own sign or in a friend\'s sign: wealth and grain, happiness, land, promotion. In 7, 8, 12 touched by malefics: loss, trouble at work, urinary disorders, eye illness. As 2nd or 7th lord: chills, quarrels, colic.', 'राहु उच्च का, स्वराशि या मित्रक्षेत्री हो तो धन-धान्य का लाभ, सुख, भूमि का लाभ, नौकरी में तरक्की। 7, 8, 12वें स्थान में पापग्रह से युत या दृष्ट हो तो धनहानि, नौकरी में गड़बड़ी, प्रमेह, नेत्ररोग। द्वितीयेश या सप्तमेश हो तो शीतज्वर, कलह, शूलरोग।'],
    ['Ju', 'Jupiter in 1, 4, 5, 7, 9, 10, 11: learning, fame, honour, blood disorders, travel abroad, sons, loss of place, peace. Debilitated or combust 6th, 8th or 12th from the mahadasha lord: loss of wealth and grain, slack conduct, separation from the wife, many troubles.', 'गुरु 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो विद्यालाभ, कीर्तिलाभ, सम्मान, रक्तविकार, परदेशगमन, पुत्रप्राप्ति, स्थानभ्रंश, शांतिलाभ। गुरु नीच, अस्तगत होकर दायेश से 6, 8, 12वें भाव में हो तो धन-धान्य का नाश, आचार की शिथिलता, स्त्रीवियोग और अनेक कष्ट।'],
    ['Sa', 'Saturn in the 8th or 12th: trouble, distress, loss and fear. Exalted or moolatrikona in 3, 6, 11: ordinary happiness, wishes fulfilled, honour. 6th, 8th or 12th from the mahadasha lord: grave danger, severe illness, loss.', '8, 12वें भाव में शनि हो तो कष्ट, चित्त में संताप, धननाश और भय। उच्च या मूलत्रिकोणी शनि 3, 6, 11वें भाव में हो तो साधारणतः सुख, मनोरथसिद्धि, सम्मानप्राप्ति। दायेश से 6, 8, 12वें भाव में हो तो प्राणसंकट, भयंकर रोग, धनहानि।'],
    ['Me', 'A strong Mercury in 1, 4, 5, 7, 9, 10: prosperity, cleverness, fame, good company. Debilitated or combust 6th, 8th or 12th from the mahadasha lord: heavy spending, confinement, envy, quarrels, living away from home.', 'बलवान बुध 1, 4, 5, 7, 9, 10वें भाव में हो तो ऐश्वर्यप्राप्ति, चतुराई, यशलाभ और सत्संगति की प्राप्ति। दायेश से 6, 8, 12वें भाव में नीच या अस्तगत हो तो खर्च अधिक, बंधन, द्वेष, झगड़ा तथा अपना घर छोड़कर अन्यत्र निवास।'],
  ]],
  ['Ve', [
    ['Ve', 'A strong Venus in 1, 4, 5, 7, 9, 10: wealth, noble work, sons, welfare, honour, sudden money, a new house. Debilitated or combust 6th, 8th or 12th from the mahadasha lord: trouble, illness, fear of the ruler, money trouble, grave danger. Venus in its own or exaltation sign in the 1st, 4th or 5th: writes many new books.', 'बली शुक्र 1, 4, 5, 7, 9, 10वें भाव में हो तो धनप्राप्ति, श्रेष्ठ कार्यों में रत, पुत्र की प्राप्ति, कल्याण, सम्मान, अकस्मात धनप्राप्ति, नये घर का निर्माण। दायेश से 6, 8, 12वें भाव में नीच या अस्तगत हो तो कष्ट, रोग, राजा से भय, आर्थिक कष्ट, प्राणसंकट। शुक्र स्वराशि या उच्च का होकर 1, 4, 5वें भाव में हो तो अनेक नवीन ग्रंथों का निर्माण।'],
    ['Su', 'Quarrels, distress, poverty. The Sun exalted, own sign or in 1, 4, 5, 7, 9, 10, 11 from the mahadasha lord: wealth, honour, authority, joy from parents, gains through a brother. 6th, 8th or 12th from it: pain, worry, trouble, illness.', 'कलह, संताप, दारिद्र्य। सूर्य उच्च या स्वराशि का हो अथवा दायेश से 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो धनलाभ, सम्मान, शासन की प्राप्ति, माता-पिता से सुख, भाई से लाभ। दायेश से 6, 8, 12वें भाव में हो तो पीड़ा, चिंता, कष्ट, रोग।'],
    ['Mo', 'The Moon exalted, own sign or in a friend\'s varga: joy to the wife, wealth, a daughter, progress, high office. 6th, 8th or 12th from the mahadasha lord: many troubles.', 'चंद्रमा उच्च का, स्वराशि का या मित्रवर्ग का हो तो स्त्री को सुख, धनलाभ, पुत्री की प्राप्ति, उन्नति, उच्चपद का लाभ। दायेश से 6, 8, 12वें भाव में हो तो नाना प्रकार के कष्ट।'],
    ['Ma', 'A strong Mars in 1, 4, 5, 7, 9, 10, 11: wishes fulfilled, wealth, loss of place, quarrels. 6th, 8th or 12th from the mahadasha lord: illness, trouble, loss, harm to fields and house.', 'बलवान भौम 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो मनोरथसिद्धि, धनलाभ, स्थानभ्रंश, कलह। दायेश से 6, 8, 12वें भाव में हो तो रोग, कष्ट, धननाश, खेत की हानि और मकान की हानि।'],
    ['Ra', 'A strong Rahu in 1, 4, 5, 7, 9, 10, 11: success, gains in trade, happiness, wealth and prosperity. In 7, 8, 12 from the mahadasha lord: many troubles.', 'बलवान राहु 1, 4, 5, 7, 9, 10, 11वें भाव में हो तो कार्यसिद्धि, व्यापार से लाभ, सुख, धन-ऐश्वर्य की प्राप्ति। दायेश से 7, 8, 12वें भाव में हो तो नाना प्रकार के कष्ट।'],
    ['Ju', 'A strong Jupiter in 1, 4, 5, 7, 9, 10: sons, wealth from farming, fame, joy from parents, meeting friends. In 6, 8, 12: trouble, fear of thieves, pain and loss.', 'बलवान गुरु 1, 4, 5, 7, 9, 10वें भाव में हो तो पुत्रलाभ, कृषि से धनप्राप्ति, यशप्राप्ति, माता-पिता का सुख और इष्ट बंधुओं का समागम। 6, 8, 12वें भाव में हो तो कष्ट, चोरभय, पीड़ा एवं हानि।'],
    ['Sa', 'Distress, sloth, loss in trade, heavy spending. 6th, 8th or 12th from the lagna lord or mahadasha lord: trouble to the wife, loss in industry. As 2nd or 7th lord: illness or danger of an untimely end.', 'क्लेश, आलस्य, व्यापार में हानि, अधिक व्यय। लग्नेश या दायेश से शनि 6, 8, 12वें स्थान में हो तो स्त्री को पीड़ा, उद्योग में हानि। द्वितीयेश या सप्तमेश हो तो बीमारी या अकालमरण का भय।'],
    ['Me', 'A strong Mercury in 1, 4, 5, 7, 9, 10 with the lagna, 4th or 5th lord: wealth and fame through literary work, honest income, great success in large works. 6th, 8th or 12th from the mahadasha lord: ill repute, small gains, family quarrels.', 'बलवान बुध 1, 4, 5, 7, 9, 10वें भाव में हो, लग्नेश, चतुर्थेश या पंचमेश से युक्त हो तो साहित्यिक कार्यों द्वारा धन, कीर्ति लाभ, सन्मार्ग से धनागम, बड़े कार्यों में अधिक सफलता। दायेश से 6, 8, 12वें भाव में हो तो अपकीर्ति, अल्पलाभ, कुटुंबियों से झगड़ा।'],
    ['Ke', 'Quarrels, loss of kin, harm from enemies, fear, loss. 6th, 8th or 12th from the mahadasha lord with malefics: head illness, wounds, boils, parting from kin. An exalted Ketu in 3, 6, 11: income, honour and happiness.', 'कलह, बंधुनाश, शत्रुपीड़ा, भय, धननाश। दायेश से 6, 8, 12वें भाव में पापग्रह से युक्त केतु हो तो सिर में रोग, घाव, फोड़े-फुंसी और बंधुवियोग। उच्च का केतु 3, 6, 11वें भाव में हो तो धनागम, सम्मान और सुख की प्राप्ति।'],
  ]],
]

export const ANTARDASHA: BjTopic = {
  id: 'antardasha',
  part: 'other',
  title: b('Antardashas within each mahadasha', 'प्रत्येक महादशा में अंतर्दशाओं का फल'),
  pages: '497–515',
  intro: b('Placements are from the lagna unless said to be from the mahadasha lord. The period running now is marked as met; read its line alongside the chart.', 'स्थान लग्न से हैं, जब तक दायेश (महादशा के स्वामी) से न कहा गया हो। अभी चल रही दशा की पंक्ति लागू दिखाई गई है; उसे कुंडली के साथ पढ़ें।'),
  rules: ANTAR.flatMap(([md, list]) => list.map(([ad, en, hi]): BjRule => ({
    id: `ad-${md}-${ad}`,
    text: b(`${N(md).en}–${N(ad).en}: ${en}`, `${N(md).hi} में ${N(ad).hi}: ${hi}`),
    tone: 'mixed',
    test: (x) => x.md === md && x.ad === ad,
  }))),
}
