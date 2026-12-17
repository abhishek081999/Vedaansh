// ─────────────────────────────────────────────────────────────
//  src/lib/engine/bharatiyaJyotish/dignityResults.ts
//  Chapter 3, pages 369–372: results by dignity, and by how many
//  planets share one dignity.
// ─────────────────────────────────────────────────────────────

import { bi as b, type Bi, type BjGraha } from './common'

export type BjDignity = 'exalted' | 'moolatrikona' | 'own' | 'friend' | 'neutral' | 'enemy' | 'debilitated'

export const DIGNITY_LABEL: Record<BjDignity, Bi> = {
  exalted: b('exalted', 'उच्च'),
  moolatrikona: b('in moolatrikona', 'मूलत्रिकोण में'),
  own: b('in its own sign', 'स्वगृही'),
  friend: b('in a friend\'s sign', 'मित्रक्षेत्री'),
  neutral: b('in a neutral sign', 'सम राशि में'),
  enemy: b('in an enemy\'s sign', 'शत्रुक्षेत्री'),
  debilitated: b('debilitated', 'नीच'),
}

export const DIGNITY_RESULT: Record<Exclude<BjDignity, 'neutral'>, Partial<Record<BjGraha, Bi>>> = {
  exalted: {
    Su: b('Wealthy, learned, a commander, fortunate, a leader.', 'धनवान्, विद्वान्, सेनापति, भाग्यवान्, नेता।'),
    Mo: b('Respected, eats sweet food, luxurious, fond of ornaments, restless.', 'माननीय, मिष्टान्नभोजी, विलासी, अलंकारप्रिय, चपल।'),
    Ma: b('Heroic, devoted to duty, honoured by the state.', 'शूरवीर, कर्तव्यपरायण, राजमान्य।'),
    Me: b('King-like, intelligent, a writer, an editor, honoured by the state, happy, increases his lineage, destroys enemies.', 'राजा, बुद्धिमान्, लेखक, संपादक, राजमान्य, सुखी, वंशवृद्धिकारक, शत्रुनाशक।'),
    Ju: b('Of good character, clever, learned, dear to the state, prosperous, a minister, a ruler, happy.', 'सुशील, चतुर, विद्वान्, राजप्रिय, ऐश्वर्यवान्, मंत्री, शासक, सुखी।'),
    Ve: b('Luxurious, fond of song and music, lustful, fortunate.', 'विलासी, गीत-वाद्यप्रिय, कामी, भाग्यवान्।'),
    Sa: b('King-like, a landlord, owner of land, a farmer, well reputed.', 'राजा, ज़मींदार, भूमिपति, कृषक, लब्धप्रतिष्ठ।'),
    Ra: b('A chieftain, wealthy, heroic, debauched.', 'सरदार, धनवान्, शूरवीर, लंपट।'),
    Ke: b('Dear to the state, a chieftain, of low nature.', 'राजप्रिय, सरदार, नीच प्रकृति।'),
  },
  moolatrikona: {
    Su: b('Wealthy, respected, well reputed.', 'धनी, पूज्य, लब्धप्रतिष्ठ।'),
    Mo: b('Wealthy, happy, handsome, fortunate.', 'धनवान्, सुखी, सुंदर, भाग्यवान्।'),
    Ma: b('Angry, merciless, wicked, of bad character, selfish, ordinarily wealthy, debauched, a leader of low people.', 'क्रोधी, निर्दयी, दुष्ट, चरित्रहीन, स्वार्थी, साधारण धनी, लंपट, नीचों का सरदार।'),
    Me: b('Wealthy, honoured by the state, ambitious, a soldier, a doctor, skilled in business, a professor, learned.', 'धनवान्, राजमान्य, महत्त्वाकांक्षी, सैनिक, चिकित्सक, व्यवसायकुशल, प्राध्यापक, विद्वान्।'),
    Ju: b('An ascetic, pleasure-loving, dear to the state, famous.', 'तपस्वी, भोगी, राजप्रिय, कीर्तिवान्।'),
    Ve: b('A landholder, wins awards, fond of women.', 'जागीरदार, पुरस्कारविजेता, कामिनीप्रिय।'),
    Sa: b('Heroic, a soldier, a high army officer, a ship\'s captain, a scientist, a maker of weapons, devoted to duty.', 'शूरवीर, सैनिक, उच्च सेना अधिकारी, जहाज चालक, वैज्ञानिक, अस्त्र-शस्त्रों का निर्माता, कर्तव्यपरायण।'),
    Ra: b('Wealthy, a hunter, talkative.', 'धनी, लुब्धक, वाचाल।'),
  },
  own: {
    Su: b('Handsome, adulterous, lustful, prosperous.', 'सुंदर, व्यभिचारी, कामी, ऐश्वर्यवान्।'),
    Mo: b('Radiant, good-looking, wealthy, fortunate.', 'तेजस्वी, रूपवान्, धनवान्, भाग्यवान्।'),
    Ma: b('Strong, famous, a farmer, a landlord.', 'बलवान्, ख्यातिप्राप्त, कृषक, ज़मींदार।'),
    Me: b('Learned, learned in scriptures, a writer, an editor.', 'विद्वान्, शास्त्रज्ञ, लेखक, संपादक।'),
    Ju: b('A lover of poetry, a physician, expert in scriptures.', 'काव्यरसिक, वैद्य, शास्त्रविशारद।'),
    Ve: b('Independent by nature, wealthy, a thinker.', 'स्वतंत्र प्रकृति, धनी, विचारक।'),
    Sa: b('Valorous, bears hardship, of fierce nature.', 'पराक्रमी, कष्टसहिष्णु, उग्र प्रकृति।'),
    Ra: b('Handsome, famous, fortunate.', 'सुंदर, यशस्वी, भाग्यवान्।'),
  },
  friend: {
    Su: b('Famous, charitable, good with people.', 'यशस्वी, दानी, व्यवहारकुशल।'),
    Mo: b('Happy, wealthy, appreciates merit.', 'सुखी, धनवान्, गुणज्ञ।'),
    Ma: b('Fond of friends, wealthy.', 'मित्रप्रिय, धनिक।'),
    Me: b('Learned in scriptures, witty, efficient.', 'शास्त्रज्ञ, विनोदी, कार्यदक्ष।'),
    Ju: b('Progressive, intelligent.', 'उन्नतिशील, बुद्धिमान्।'),
    Ve: b('Has sons, happy.', 'पुत्रवान्, सुखी।'),
    Sa: b('Eats others\' food, wealthy, happy, affectionate.', 'परान्नभोजी, धनवान्, सुखी, प्रेमी।'),
  },
  enemy: {
    Su: b('Unhappy, works in service.', 'दुःखी, नौकरी करनेवाला।'),
    Mo: b('Unhappy through the mother, heart disease.', 'माता से दुःखी, हृद्रोगी।'),
    Ma: b('A disabled limb, anxious, poor and wretched.', 'विकलांगी, व्याकुल, दीन-मलीन।'),
    Me: b('Full of desires, ordinarily happy, neglects duty.', 'वासनायुक्त, साधारणतः सुखी, कर्तव्यहीन।'),
    Ju: b('Fortunate, clever.', 'भाग्यवान्, चतुर।'),
    Ve: b('A servant doing menial work.', 'दासवृत्ति करनेवाला सेवक।'),
    Sa: b('Unhappy.', 'दुःखी।'),
  },
  debilitated: {
    Su: b('Sinful, serves his relatives.', 'पापी, बंधुसेवा करनेवाला।'),
    Mo: b('Sickly, little wealth, low nature.', 'रोगी, अल्प धनवान्, नीच प्रकृति।'),
    Ma: b('Low, ungrateful.', 'नीच, कृतघ्न।'),
    Me: b('Opposed to relatives, restless, fierce.', 'बंधुविरोधी, चंचल, उग्र प्रकृति।'),
    Ju: b('Wicked, slandered, gets a bad name.', 'खल, अपवादी, अपयशभागी।'),
    Ve: b('Unhappy.', 'दुःखी।'),
    Sa: b('Poor, unhappy.', 'दरिद्री, दुःखी।'),
  },
}

/** Index = how many of the seven planets are in their own sign (1–5; 5 or more = the last). */
export const OWN_COUNT: Bi[] = [
  b('One planet in its own sign: the best in his community.', 'एक ग्रह स्वगृही: अपनी जाति में श्रेष्ठ।'),
  b('Two planets in their own signs: dutiful, wealthy, respected.', 'दो ग्रह स्वगृही: कर्तव्यशील, धनवान्, पूज्य।'),
  b('Three planets in their own signs: a royal minister, wealthy, learned.', 'तीन ग्रह स्वगृही: राजमंत्री, धनिक, विद्वान्।'),
  b('Four planets in their own signs: very rich, honoured, a chieftain, a leader.', 'चार ग्रह स्वगृही: अति धनी, सम्मान्य, सरदार, नेता।'),
  b('Five planets in their own signs: a high official equal to a king.', 'पाँच ग्रह स्वगृही: राजतुल्य राज्याधिकारी।'),
]

/** Index = how many of the seven planets are in a friend's sign (1–7). */
export const FRIEND_COUNT: Bi[] = [
  b('One planet in a friend\'s sign: uses other people\'s wealth.', 'एक ग्रह मित्रक्षेत्री: दूसरे के द्रव्य का उपयोगकर्ता।'),
  b('Two planets in friends\' signs: enjoys a friend\'s wealth.', 'दो ग्रह मित्रक्षेत्री: मित्र के द्रव्य का उपभोक्ता।'),
  b('Three planets in friends\' signs: enjoys self-earned wealth.', 'तीन ग्रह मित्रक्षेत्री: स्वोपार्जित धन का उपभोक्ता।'),
  b('Four planets in friends\' signs: a giver.', 'चार ग्रह मित्रक्षेत्री: दाता।'),
  b('Five planets in friends\' signs: a commander, chieftain and leader.', 'पाँच ग्रह मित्रक्षेत्री: सेनानायक, सरदार, नेता।'),
  b('Six planets in friends\' signs: the supreme leader, commander-in-chief, honoured by the state, in high office.', 'छह ग्रह मित्रक्षेत्री: सर्वोच्च नेता, सेनापति, राजमान्य, उच्च पदासीन।'),
  b('Seven planets in friends\' signs: a king or equal to a king.', 'सात ग्रह मित्रक्षेत्री: राजा या राजा के तुल्य।'),
]

export const THREE_WEAK = {
  debilitated: b('Three or more planets debilitated: foolish.', 'तीन ग्रह नीच के: मूर्ख।'),
  combust: b('Three or more planets combust: a servant.', 'तीन ग्रह अस्तगत: दास।'),
  enemy: b('Three or more planets in enemy signs: unhappy, but happy in the last part of life.', 'तीन ग्रह शत्रुराशिगत: दुःखी तथा जीवन के अंतिम भाग में सुखी।'),
}
