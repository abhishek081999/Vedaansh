// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/yuti.ts
//  Chapter 3, pages 379–385: two to six of the seven planets in one
//  house. Keys list planets in Su→Sa order (see yutiKey).
//  Pages 382–383 are missing from the scan: most four-planet and the
//  first five-planet combinations are not available.
// ─────────────────────────────────────────────────────────────

import { bi as b, type Bi } from './common'

export const YUTI: Record<string, Bi> = {
  // Two planets (all 21)
  'Su-Mo': b('A dealer in iron and stone, a craftsman, an expert in architecture (vastu) and sculpture.', 'लोहे-पत्थर का व्यापारी, शिल्पकार, वास्तु एवं मूर्तिकला का मर्मज्ञ।'),
  'Su-Ma': b('Heroic, famous, a liar, hard-working, persevering.', 'शूरवीर, यशस्वी, मिथ्याभाषी, परिश्रमी, अध्यवसायी।'),
  'Su-Me': b('Sweet-spoken, learned, prosperous, fortunate, an artist, a writer, a researcher, a thinker.', 'मधुरभाषी, विद्वान्, ऐश्वर्यवान्, भाग्यशाली, कलाकार, लेखक, संशोधक, विचारक।'),
  'Su-Ju': b('A believer, a preacher, honoured by the state, wise.', 'आस्तिक, उपदेशक, राजमान्य, ज्ञानवान्।'),
  'Su-Ve': b('A painter, eye disease, luxurious, lustful, thoughtless.', 'चित्रकार, नेत्ररोगी, विलासी, कामुक, अविचारक।'),
  'Su-Sa': b('Weak virility, knows metals, a believer.', 'अल्पवीर्य, धातुओं का ज्ञाता, आस्तिक।'),
  'Mo-Ma': b('Victorious, a skilful speaker, patient, heroic, skilled in the arts, bold.', 'विजयी, कुशल वक्ता, धीर, शूरवीर, कलाकुशल, साहसी।'),
  'Mo-Me': b('Loves religion, learned, charming, pure intellect, a researcher.', 'धर्मप्रेमी, विद्वान्, मनोज्ञ, निर्मल बुद्धि, संशोधक।'),
  'Mo-Ju': b('Of good character, loving, religious, of good conduct, devoted to service.', 'शीलसंपन्न, प्रेमी, धार्मिक, सदाचारी, सेवावृत्तिवाला।'),
  'Mo-Ve': b('A trader, happy, pleasure-loving, wealthy.', 'व्यापारी, सुखी, भोगी, धनी।'),
  'Mo-Sa': b('Without wealth, foolish, a cheat (one word is unreadable in the scan).', 'धनहीन, मूर्ख, वंचक (मूल पाठ का एक शब्द अपठनीय है)।'),
  'Ma-Me': b('Wealthy, a speaker, a physician, skilled in crafts, learned in scriptures.', 'धनिक, वक्ता, वैद्य, शिल्पज्ञ, शास्त्रज्ञ।'),
  'Ma-Ju': b('A mathematician, skilled in crafts, learned, fond of music.', 'गणितज्ञ, शिल्पज्ञ, विद्वान्, वाद्यप्रिय।'),
  'Ma-Ve': b('Skilled in trade, refines metals, practises yoga, devoted to work, a pilot.', 'व्यापारकुशल, धातुशोधक, योगाभ्यासी, कार्यपरायण, विमानचालक।'),
  'Ma-Sa': b('Deceitful, cunning, a magician, a hypocrite, untrustworthy.', 'कपटी, धूर्त, जादूगर, ढोंगी, अविश्वासी।'),
  'Me-Ju': b('A speaker, a pandit, clever in assemblies, famous, a poet, a creator of poetry, a researcher.', 'वक्ता, पंडित, सभाचतुर, प्रख्यात, कवि, काव्यस्रष्टा, संशोधक।'),
  'Me-Ve': b('A clerk (munshi), luxurious, happy, honoured by the state, fond of love-making, a ruler.', 'मुंशी, विलासी, सुखी, राजमान्य, रतिप्रिय, शासक।'),
  'Me-Sa': b('A poet, a speaker, clever in assemblies, a lecturer, an artist.', 'कवि, वक्ता, सभापंडित, व्याख्याता, कलाकार।'),
  'Ju-Ve': b('An enjoyer, happy, strong, clever, ethical.', 'भोक्ता, सुखी, बलवान्, चतुर, नीतिवान्।'),
  'Ju-Sa': b('Honoured by people, efficient, very wealthy, famous, renowned, worthy of respect.', 'लोकमान्य, कार्यदक्ष, धनाढ्य, यशस्वी, कीर्तिवान्, आदरपात्र।'),
  'Ve-Sa': b('A painter, a wrestler, keeps animals, a craftsman, sickly, disorders of semen, little wealth.', 'चित्रकार, मल्ल, पशुपालक, शिल्पी, रोगी, वीर्यविकारी, अल्पधनी।'),

  // Three planets (28 of 35)
  'Su-Mo-Ma': b('Heroic, patient, wise, strong, a scientist, a craftsman, efficient.', 'शूरवीर, धीर, ज्ञानी, बली, वैज्ञानिक, शिल्पी, कार्यदक्ष।'),
  'Su-Mo-Me': b('Radiant, learned, loves scriptures, honoured by the state, fortunate, expert in policy.', 'तेजस्वी, विद्वान्, शास्त्रप्रेमी, राजमान्य, भाग्यशाली, नीतिविशारद।'),
  'Su-Mo-Ju': b('A yogi, wise, knows inner secrets, gentle, happy, affectionate, a thinker, a skilful worker, a believer.', 'योगी, ज्ञानी, मर्मज्ञ, सौम्यवृत्ति, सुखी, स्नेही, विचारक, कुशल कार्यकर्ता, आस्तिक।'),
  'Su-Mo-Ve': b('Weak virility, a trader, happy, childless or few children, greedy, ordinarily wealthy.', 'हीनवीर्य, व्यापारी, सुखी, निस्संतान या अल्पसंतान, लोभी, साधारण धनी।'),
  'Su-Mo-Sa': b('Knowledgeable, cunning, talkative, hypocritical, lacking discretion, restless, untrustworthy.', 'ज्ञानी, धूर्त, वाचाल, पाखंडी, अविवेकी, चंचल, अविश्वासी।'),
  'Su-Ma-Me': b('Bold, cruel, without prosperity, tamasic, lacking discretion, egoistic, talks nonsense.', 'साहसी, निष्ठुर, ऐश्वर्यहीन, तामसी, अविवेकी, अहंकारी, व्यर्थ बकवादी।'),
  'Su-Ma-Ju': b('Honoured by the state, truthful, radiant, wealthy, influential, honest.', 'राजमान्य, सत्यवादी, तेजस्वी, धनिक, प्रभावशाली, ईमानदार।'),
  'Su-Ma-Ve': b('Of good family, harsh, prosperous, eye disease, skilled.', 'कुलीन, कठोर, वैभवशाली, नेत्ररोगी, प्रवीण।'),
  'Su-Ma-Sa': b('Without wealth or relatives, unhappy, greedy, insulted.', 'धन-जनहीन, दुःखी, लोभी, अपमानित होनेवाला।'),
  'Su-Me-Ju': b('Learned, clever, a craftsman, writer and poet, author of scriptures, eye and wind disease, prosperous.', 'विद्वान्, चतुर, शिल्पी, लेखक, कवि, शास्त्ररचयिता, नेत्ररोगी, वातरोगी, ऐश्वर्यवान्।'),
  'Su-Me-Ve': b('Unhappy, talkative, a wanderer, hateful, does disgusting work.', 'दुःखी, वाचाल, भ्रमणशील, द्वेषी, घृणित कार्य करनेवाला।'),
  'Su-Me-Sa': b('Hostile to the arts, crooked, destroys wealth, handsome when young but with a deformed body at 36, low work.', 'कलाद्वेषी, कुटिल, धननाशक, छोटी अवस्था में सुंदर पर 36 वर्ष की अवस्था में विकृतदेही, नीचकर्मरत।'),
  'Su-Ju-Ve': b('Helpful, a gentleman, honoured by the state, eye disorders, well reputed, a successful manager.', 'परोपकारी, सज्जन, राजमान्य, नेत्रविकारी, लब्धप्रतिष्ठ, सफल कार्य संचालक।'),
  'Su-Ju-Sa': b('Of bad character, unhappy, troubled by enemies, anxious, leprosy, fond of low company.', 'चरित्रहीन, दुःखी, शत्रुपीड़ित, उद्विग्न, कुष्ठरोगी, नीच संगतिप्रिय।'),
  'Su-Ve-Sa': b('Of bad character, low work, suffers a disgusting disease, condemned by people.', 'दुश्चरित्र, नीचकार्यरत, घृणित रोग से पीड़ित, लोकनिंदित।'),
  'Mo-Ma-Me': b('Harsh, sinful, cunning, cruel, of wicked nature.', 'कठोर, पापी, धूर्त, क्रूर, दुष्टस्वभाव।'),
  'Mo-Me-Ju': b('Wealthy, happy, cheerful, radiant, skilled in speech, skilful.', 'धनी, सुखी, प्रसन्नचित्त, तेजस्वी, वाक्पटु, कार्यकुशल।'),
  'Mo-Me-Ve': b('Greedy for money, jealous, without good conduct, arrogant, deceptive, cunning.', 'धनलोभी, ईर्ष्यालु, आचारहीन, दांभिक, मायावी, धूर्त।'),
  'Mo-Me-Sa': b('Restless, wise, skilled in speech, honoured by the state, devoted to work.', 'अशांत, प्राज्ञ, वचनपटु, राजमान्य, कार्यपरायण।'),
  'Mo-Ju-Ve': b('Happy, of good conduct, wealthy, prosperous, a leader, dutiful, sharp intellect.', 'सुखी, सदाचारी, धनी, ऐश्वर्यवान्, नेता, कर्तव्यशील, कुशाग्रबुद्धि।'),
  'Mo-Ju-Sa': b('Ethical, a leader, good intellect, learned in scriptures, in business, a teacher, a lawyer.', 'नीतिवान्, नेता, सुबुद्धि, शास्त्रज्ञ, व्यवसायी, अध्यापक, वकील।'),
  'Mo-Ve-Sa': b('A writer, a teacher, does good deeds, an astrologer, an editor, in business, hard-working.', 'लेखक, शिक्षक, सुकर्मरत, ज्योतिषी, संपादक, व्यवसायी, परिश्रमी।'),
  'Ma-Me-Ju': b('A poet, an excellent person, skilled in singing, happy with his wife, helpful, progressive, ambitious, does great things in life.', 'कवि, श्रेष्ठ पुरुष, गायननिपुण, स्त्रीसुख से युक्त, परोपकारी, उन्नतिशील, महत्त्वाकांक्षी, जीवन में बड़े-बड़े कार्य करनेवाला।'),
  'Ma-Me-Ve': b('Of low family, a disabled limb, fickle, helpful, hasty.', 'कुलहीन, विकलांगी, चपल, परोपकारी, जल्दबाज़।'),
  'Ma-Me-Sa': b('Addicted, lives away, mouth disease, neglects duty.', 'व्यसनी, प्रवासी, मुखरोगी, कर्तव्यच्युत।'),
  'Ma-Ju-Ve': b('A friend of the king, luxurious, good sons, prosperous, happy, in business.', 'राजमित्र, विलासी, सुपुत्रवान्, ऐश्वर्यवान्, सुखी, व्यवसायी।'),
  'Ma-Ju-Sa': b('Fully prosperous, well-off, of good conduct, happy, does great deeds late in life.', 'पूर्ण ऐश्वर्यवान्, संपन्न, सदाचारी, सुखी, अंतिम जीवन में महान् कार्य करनेवाला।'),
  'Ju-Ve-Sa': b('Of good character, the light of the family, a ruler, a high official, founds new enterprises, gives shelter to others.', 'शीलवान्, कुलदीपक, शासक, उच्चपदाधिकारी, नवीन कार्य संस्थापक, आश्रयदाता।'),

  // Four planets (only these survive in the scan)
  'Su-Mo-Ma-Me': b('A writer, deluded by attachment, sickly, skilful, clever.', 'लेखक, मोही, रोगी, कार्यकुशल, चतुर।'),
  'Su-Mo-Ma-Ju': b('A ruler of land, wealthy, knows ethics, a chieftain.', 'भूपति, धनी, नीतिज्ञ, सरदार।'),
  'Su-Mo-Ma-Ve': b('Wealthy, radiant, ethical, efficient, witty, appreciates merit.', 'धनी, तेजस्वी, नीतिमान्, कार्यदक्ष, विनोदी, गुणज्ञ।'),
  'Su-Mo-Ma-Sa': b('Eye disease, a craftsman, a goldsmith, wealthy, patient, learned in scriptures.', 'नेत्ररोगी, शिल्पकार, स्वर्णकार, धनी, धैर्यवान्, शास्त्रज्ञ।'),
  'Su-Mo-Me-Ju': b('Happy, of good conduct, famous, a pandit… (the rest is on the missing pages).', 'सुखी, सदाचारी, प्रख्यात, पंडित… (आगे का पाठ लुप्त पृष्ठों में है)।'),

  // Five planets (from page 384)
  'Su-Mo-Me-Ju-Ve': b('A minister, wealthy, strong, famous, majestic.', 'मंत्री, धनवान्, बलवान्, यशस्वी, प्रतापवान्।'),
  'Su-Mo-Me-Ju-Sa': b('A beggar, timid, fierce, eats others\' food, sinful.', 'भिक्षुक, डरपोक, उग्रस्वभाव, परान्नभोजी, पापी।'),
  'Su-Mo-Me-Ve-Sa': b('Poor, without sons, sickly, tall, self-destructive.', 'दरिद्री, पुत्रहीन, रोगी, दीर्घदेही, आत्मघाती।'),
  'Su-Mo-Ju-Ve-Sa': b('Happy with his wife, strong, clever, fearless, a magician, of unsteady mind.', 'स्त्रीसुखयुक्त, बली, चतुर, निर्भय, जादूगर, अस्थिर चित्तवृत्ति।'),
  'Su-Ma-Me-Ju-Ve': b('A commander, a chieftain, attached to others\' spouses, witty, happy, majestic, brave.', 'सेनानायक, सरदार, परकामिनीरत, विनोदी, सुखी, प्रतापी, वीर।'),
  'Su-Ma-Me-Ju-Sa': b('Sickly, always anxious, unclean, little wealth.', 'रोगी, नित्य उद्विग्न, मलिन, अल्पधनी।'),
  'Su-Me-Ju-Ve-Sa': b('Wise, religious, learned in scriptures, learned, fortunate.', 'ज्ञानी, धर्मात्मा, शास्त्रज्ञ, विद्वान्, भाग्यवान्।'),
  'Mo-Ma-Me-Ju-Ve': b('A gentleman, happy, learned, strong, a writer, a researcher, dutiful.', 'सज्जन, सुखी, विद्वान्, बलवान्, लेखक, संशोधक, कर्तव्यशील।'),
  'Mo-Ma-Me-Ve-Sa': b('Unhappy, sickly, helpful, steady-minded, famous.', 'दुःखी, रोगी, परोपकारी, स्थिरचित्त, यशस्वी।'),
  'Mo-Me-Ju-Ve-Sa': b('Respected, an inventor of machines, honoured by people, a king or as prosperous as one, eye disease.', 'पूज्य, यंत्रकर्ता (नवीन मशीन बनानेवाला), लोकमान्य, राजा या तत्तुल्य ऐश्वर्यवान्, नेत्ररोगी।'),
  'Ma-Me-Ju-Ve-Sa': b('Always cheerful, contented, well reputed.', 'सदा प्रसन्नचित्त, संतोषी, लब्धप्रतिष्ठ।'),

  // Six planets (all 7)
  'Su-Mo-Ma-Me-Ju-Ve': b('Goes on pilgrimages, pure (sattvic), charitable, blessed with wife and sons, wealthy, lives in forests and mountains, of good fame.', 'तीर्थयात्रा करनेवाला, सात्त्विक, दानी, स्त्री-पुत्रयुक्त, धनी, अरण्य-पर्वत आदि में निवास करनेवाला, सत्कीर्तिवान्।'),
  'Su-Mo-Me-Ju-Ve-Sa': b('Head disease, lives abroad, a crazed temperament, lives in holy places, loose character.', 'शिररोगी, परदेशी, उन्माद प्रकृतिवाला, देवभूमि में निवास करनेवाला, शिथिल चरित्र।'),
  'Su-Ma-Me-Ju-Ve-Sa': b('Intelligent, a wanderer, serves others, hostile to relatives, sickly.', 'बुद्धिमान्, भ्रमणशील, परसेवी, बंधुद्वेषी, रोगी।'),
  'Su-Mo-Ma-Me-Ju-Sa': b('Leprosy, condemned by his brothers, unhappy, without sons, serves others.', 'कुष्ठरोगी, भाइयों से निंदित, दुःखी, पुत्ररहित, परसेवी।'),
  'Su-Mo-Ma-Ju-Ve-Sa': b('A minister, a leader, respected, low work, consumption and sinusitis, little wealth.', 'मंत्री, नेता, मान्य, नीचकर्मरत, क्षय तथा पीनस के रोग से दुःखी, स्वल्पधनी।'),
  'Su-Mo-Ma-Me-Ve-Sa': b('Calm, generous, wealthy, proud, a ruler. (The book prints this list as Sun–Moon–Mars–Jupiter–Venus–Saturn a second time; it can only be the set without Jupiter.)', 'शांत, उदार, धनी, मानी, शासक। (पुस्तक में यह सूची दोबारा रवि-चंद्र-मंगल-गुरु-शुक्र-शनि छपी है; यह गुरु-रहित योग ही हो सकता है।)'),
  'Mo-Ma-Me-Ju-Ve-Sa': b('Wealthy, religious, prosperous, of good character.', 'धनिक, धर्मात्मा, ऐश्वर्यवान्, चरित्रवान्।'),
}

export const MARS_MERCURY_RULE = b(
  'Mars and Mercury together with any other planet make the native a speaker, a physician, a craftsman and learned in scriptures.',
  'किसी भी ग्रह के साथ मंगल-बुध का योग वक्ता, वैद्य, कारीगर और शास्त्रज्ञ होने की सूचना देता है।',
)

export const MISSING_YUTI = b(
  'The book\'s result for this combination was on pages 382–383, which are missing from the scan.',
  'इस योग का फल पृष्ठ 382–383 पर था, जो स्कैन में उपलब्ध नहीं हैं।',
)
