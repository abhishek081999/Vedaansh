// Hindi display names for the yogas detected in src/lib/engine/yogas.ts.
// Engine ids and English names never change; these are display-only.

const BASE_HI: Record<string, string> = {
  Amala: 'अमला', Anapha: 'अनफा', Budhaditya: 'बुधादित्य', 'Chandra Adhi': 'चंद्र अधि',
  'Chandra-Mangala': 'चंद्र-मंगल', Dhana: 'धन', Durudhara: 'दुरुधरा', Gajakesari: 'गजकेसरी',
  Kemadruma: 'केमद्रुम', 'Papa Kartari': 'पाप कर्तरी', Raja: 'राज', Sarasvati: 'सरस्वती',
  Shakata: 'शकट', 'Shubha Kartari': 'शुभ कर्तरी', Sunapha: 'सुनफा', Ubhayachari: 'उभयचरी',
  Vesi: 'वेशि', Vosi: 'वोशि', Harsha: 'हर्ष', Sarala: 'सरल', Vimala: 'विमल',
  Bhadra: 'भद्र', Hamsa: 'हंस', Malavya: 'मालव्य', Ruchaka: 'रुचक', Shasha: 'शश',
  Dama: 'दाम', Gola: 'गोल', Kedara: 'केदार', Pasha: 'पाश', Shula: 'शूल', Veena: 'वीणा', Yuga: 'युग',
  Parivartana: 'परिवर्तन', 'Maha Parivartana': 'महा परिवर्तन', 'Dainya Parivartana': 'दैन्य परिवर्तन',
  'Khala Parivartana': 'खल परिवर्तन', 'Viparita Raja': 'विपरीत राज', 'Neecha Bhanga Raja': 'नीचभंग राज',
  Rajju: 'रज्जु', Musala: 'मुसल', Nala: 'नल', Mala: 'माला', Sarpa: 'सर्प',
  Gada: 'गदा', 'Shakata Nabhasa': 'शकट नाभस', Vihaga: 'विहग', Shringataka: 'शृंगाटक', Hala: 'हल',
  Vajra: 'वज्र', Yava: 'यव', Kamala: 'कमल', Vapi: 'वापी', Yupa: 'यूप', Shara: 'शर', Shakti: 'शक्ति',
  Danda: 'दण्ड', Nauka: 'नौका', Kuta: 'कूट', Chhatra: 'छत्र', Chapa: 'चाप', 'Ardha Chandra': 'अर्धचंद्र',
  Chakra: 'चक्र', Samudra: 'समुद्र',
  Lakshmi: 'लक्ष्मी', Vasumati: 'वसुमती', Mahabhagya: 'महाभाग्य', Daridra: 'दरिद्र',
  'Yogakaraka Raja': 'योगकारक राज', 'Dharma-Karmadhipati': 'धर्म-कर्माधिपति', Garuda: 'गरुड़',
  Lagnadhi: 'लग्नाधि', 'Raja Bhanga': 'राजभंग',
}

export const YOGA_CATEGORY_HI: Record<string, string> = {
  mahapurusha: 'पंच महापुरुष', raja: 'राज योग', dhana: 'धन योग', special: 'विशेष योग',
  viparita: 'विपरीत राज', lunar: 'चंद्र योग', nabhasa: 'नाभस योग', malefic: 'अशुभ योग', parivartana: 'परिवर्तन',
}

export const YOGA_STRENGTH_HI: Record<string, string> = { strong: 'प्रबल', moderate: 'मध्यम', weak: 'निर्बल' }

/** "Gajakesari Yoga" → "गजकेसरी योग"; "Maha Parivartana (H2 ⇄ H9)" → "महा परिवर्तन (भाव 2 ⇄ भाव 9)". Unknown names pass through. */
export function yogaNameHi(name: string): string {
  const m = /^(.*?)(\s+Yoga)?(\s*\(H(\d+) ⇄ H(\d+)\))?$/.exec(name.trim())
  if (!m) return name
  const base = BASE_HI[m[1]]
  if (!base) return name
  const suffix = m[2] || (!m[3] && !/Parivartana|Viparita/.test(m[1])) ? ' योग' : ''
  const houses = m[3] ? ` (भाव ${m[4]} ⇄ भाव ${m[5]})` : ''
  return `${base}${suffix}${houses}`
}

// ── Effects and descriptions ────────────────────────────────
// Yogas are stored on the chart in English, so Hindi text is rebuilt on display
// from the English name and description patterns. Unknown text falls back to English.

const G: Record<string, string> = {
  Su: 'सूर्य', Mo: 'चंद्र', Ma: 'मंगल', Me: 'बुध', Ju: 'गुरु', Ve: 'शुक्र', Sa: 'शनि', Ra: 'राहु', Ke: 'केतु',
  Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगल', Mercury: 'बुध', Jupiter: 'गुरु', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु',
}
const DIG: Record<string, string> = { own: 'स्वराशि', moolatrikona: 'मूलत्रिकोण', exalted: 'उच्च' }
const ids = (list: string) => list.split(/,\s*/).map(x => G[x] ?? x).join(', ')

const EFFECT_HI: Record<string, string> = {
  Ruchaka: 'योद्धा स्वभाव, शारीरिक बल, साहस, सेना या पुलिस में नेतृत्व',
  Bhadra: 'तीक्ष्ण बुद्धि, वाक्पटुता, व्यापार, वाणिज्य और गणित में निपुणता',
  Hamsa: 'ज्ञान, आध्यात्मिकता, अध्यापन की क्षमता, निर्मल चरित्र, सबसे सम्मान',
  Malavya: 'कलात्मक प्रतिभा, इंद्रिय सुख, सौंदर्य, वाहन, विलासी जीवन',
  Shasha: 'जनसमूह पर प्रभाव, राजनीति, भूमि या प्राकृतिक संसाधनों से जुड़ा काम',
  Raja: 'अधिकार, शक्ति, करियर और सामाजिक प्रतिष्ठा में उन्नति, नेतृत्व और पहचान',
  Dhana: 'धन संचय, आर्थिक समृद्धि, आय के कई स्रोत',
  Gajakesari: 'बुद्धिमत्ता, यश, समृद्धि, दीर्घायु, समाज में सम्मानित पद',
  Budhaditya: 'तीक्ष्ण बुद्धि, विश्लेषणात्मक मन, अच्छा संवाद, बुद्धि से सफलता',
  Sarasvati: 'असाधारण बुद्धि, कलात्मक प्रतिभा, वाक्पटुता, कलाओं और विज्ञानों में निपुणता',
  'Chandra-Mangala': 'साहसी कर्म से धन, व्यापारिक समझ, दृढ़ इच्छाशक्ति, व्यावहारिक बुद्धि',
  Amala: 'निष्कलंक प्रतिष्ठा, निर्मल चरित्र, धर्मपूर्ण कर्मों से स्थायी यश',
  Ubhayachari: 'सुडौल शरीर, कुशल वक्ता, धनवान और स्थिर मन।',
  Vesi: 'संतुलित व्यक्तित्व, अच्छी स्मरणशक्ति, सुख, सत्यनिष्ठा।',
  Vosi: 'कुशल, दानशील, अच्छा वक्ता, प्रसिद्ध, और कार्यों में सफल।',
  'Chandra Adhi': 'दूसरों का अगुवा, प्रसिद्ध, स्थिर धन, प्रतिस्पर्धियों पर विजय।',
  Harsha: 'शत्रुओं पर विजय, अच्छा स्वास्थ्य, बाधाओं के बावजूद सुख',
  Sarala: 'दीर्घायु, निर्भयता, विद्वत्ता, प्रसिद्धि',
  Vimala: 'स्वतंत्र स्वभाव, संयमित व्यय, मुक्ति, निर्मल चरित्र',
  Durudhara: 'धन, ज्ञान, यश, वाहन और सुखी जीवन।',
  Sunapha: 'स्वअर्जित धन, बुद्धिमान, अच्छी प्रतिष्ठा, राजसी पद',
  Anapha: 'अच्छा स्वास्थ्य, प्रसिद्धि, उदार, सुखी, सदाचारी चरित्र',
  Kemadruma: 'अकेलापन, संघर्ष, अस्थिर भाग्य — चंद्र बलवान हो या उस पर गुरु की दृष्टि हो तो प्रभाव घटता है।',
  Shakata: 'अस्थिर भाग्य, धन और पद की हानि, पर प्रयास से फिर प्राप्ति।',
  'Maha Parivartana': 'सफलता, शक्ति, और जीवन के क्षेत्रों के बीच परस्पर सहयोग।',
  'Dainya Parivartana': 'बाधाएँ, उतार-चढ़ाव, और संघर्ष से विकास।',
  'Khala Parivartana': 'अस्थिर भाग्य, कभी ऊँचा, कभी नीचा।',
  Gola: 'अल्पायु, निर्धनता, निम्न पद (वास्तव में दुर्लभ)',
  Yuga: 'आर्थिक संघर्ष, अपरंपरागत मार्ग',
  Shula: 'साहसी पर संभवतः आक्रामक, दृढ़ इच्छाशक्ति',
  Kedara: 'कृषि में सफलता, सत्यनिष्ठा, भूमि से धन',
  Pasha: 'बाँधने वाला स्वभाव, बहुत से अनुयायी, संभवतः बातूनी',
  Dama: 'दानशील, धनवान, दूसरों के सहायक',
  Veena: 'संगीत और कलाओं से प्रेम, ज्ञान, नेतृत्व के गुण',
  'Shubha Kartari': 'रक्षा, स्वास्थ्य, परिवेश का सहयोग, बाधाएँ आसानी से पार होती हैं।',
  'Neecha Bhanga Raja': 'नीचता भंग होती है: इस ग्रह के विषयों में आरंभिक संघर्ष बाद में बल और उन्नति में बदलता है।',
  'Papa Kartari': 'दबाव, स्वास्थ्य संबंधी समस्याएँ, परिस्थितियों में बँधा या फँसा हुआ महसूस होना।',
  Rajju: 'यात्रा और परदेस से प्रेम, महत्वाकांक्षी, अस्थिर मन',
  Musala: 'स्थिर, स्वाभिमानी, धनवान और प्रसिद्ध, दृढ़ संकल्प',
  Nala: 'कुशल और लचीला, कई स्रोतों से लाभ',
  Mala: 'सुख, वाहन, अच्छा भोजन, सम्मान और सुखी पारिवारिक जीवन',
  Sarpa: 'कठिनाइयाँ, कटु वाणी, दूसरों पर निर्भरता और दुःख के दौर',
  Gada: 'परिश्रमी, निरंतर प्रयास से धनवान, कर्मकांड और विद्या में रुचि',
  'Shakata Nabhasa': 'श्रम या वाहनों से आय; भाग्य आता-जाता रहता है, कठिनाई के दौर',
  Vihaga: 'यात्रा का शौक, दूत या मध्यस्थ का काम, बेचैन स्वभाव',
  Shringataka: 'सुखी, सत्ताधारियों का प्रिय, अच्छा विवाह, सुखी उत्तर जीवन',
  Hala: 'खेती या व्यावहारिक श्रम से जीविका, अच्छा भोजन, दूसरों के लिए काम',
  Vajra: 'जीवन के आरंभ और अंत में सुख, साहसी और सुंदर; मध्य जीवन कठिन',
  Yava: 'अनुशासित और दानशील; मध्य जीवन में सबसे अधिक सुख और धन',
  Kamala: 'धन, सदाचार, दीर्घायु और व्यापक यश; ऊँचा पद',
  Vapi: 'धन का संचय, सुख-सुविधा, स्थिर पर प्रसिद्ध नहीं',
  Yupa: 'उदार, यज्ञ और कर्तव्य में रुचि, संयमी',
  Shara: 'औज़ारों या शस्त्रों से जुड़ा काम, बाहरी काम, कठोर स्वभाव',
  Shakti: 'आरंभ में संघर्ष, फिर दृढ़ता; विवाद में सक्षम, सुख में आलसी',
  Danda: 'दूसरों की सेवा, स्वजनों से दूरी, कठिन मार्ग',
  Nauka: 'जल, यात्रा या व्यापार से आय; धन के साथ कुछ अस्थिरता',
  Kuta: 'चतुर, कभी-कभी छलपूर्ण, दूर या दुर्गम स्थानों में निवास',
  Chhatra: 'बहुतों का रक्षक और सहारा, दयालु, उत्तर जीवन में सुखी',
  Chapa: 'साहसी, दूसरों का रक्षक, जीवन के आरंभ और अंत में सुखी',
  'Ardha Chandra': 'सुंदर, दूसरों का अगुवा, धन और अच्छी प्रतिष्ठा',
  Chakra: 'ऊँचे पद तक उन्नति; सत्ताधारियों से सम्मान',
  Samudra: 'प्रचुर धन और सुख-सुविधा, उदार, विस्तृत संपर्क',
  Lakshmi: 'लक्ष्मी की कृपा से धन, अच्छा नाम और सुखी जीवन',
  Vasumati: 'लगातार बढ़ता धन; शुभ ग्रह समय के साथ सुधरने वाले भावों में हैं',
  Mahabhagya: 'महान भाग्य: धन, प्रतिष्ठा और लंबा, उदार जीवन',
  Daridra: 'लाभ टिकता नहीं; आय कर्ज़, हानि या खर्च में बह जाती है',
  'Yogakaraka Raja': 'एक ही ग्रह पुरुषार्थ और भाग्य दोनों का स्वामी: उसकी दशा में पद और प्रतिष्ठा में बड़ी उन्नति',
  'Dharma-Karmadhipati': 'धर्म और कर्म का मेल: धर्मपूर्ण करियर, ऊँचा पद और स्थायी सार्वजनिक प्रतिष्ठा',
  Garuda: 'धार्मिक, परिष्कृत वाणी, शत्रु भय मानते हैं; शास्त्र 34वें वर्ष में विष से सावधानी बताते हैं',
  Lagnadhi: 'महान और विद्वान व्यक्ति, उदार, प्रसिद्ध, ऊँचे पद पर और सुखी जीवन',
  'Raja Bhanga': 'कुंडली के राज योग वादे से कम फल देते हैं; उन्नति के साथ रुकावटें आती हैं',
}

const RASHI_HI: Record<string, string> = {
  Aries: 'मेष', Taurus: 'वृषभ', Gemini: 'मिथुन', Cancer: 'कर्क', Leo: 'सिंह', Virgo: 'कन्या',
  Libra: 'तुला', Scorpio: 'वृश्चिक', Sagittarius: 'धनु', Capricorn: 'मकर', Aquarius: 'कुंभ', Pisces: 'मीन',
}
const DIG_ALL: Record<string, string> = { exalted: 'उच्च', moolatrikona: 'मूलत्रिकोण', own: 'स्वराशि', debilitated: 'नीच' }
const BHANGA_HI: Record<string, string> = {
  'Sun debilitated': 'सूर्य नीच',
  'Jupiter debilitated with no exalted planet': 'गुरु नीच और कोई ग्रह उच्च नहीं',
  'Waning Moon in the last degrees of a sign': 'क्षीण चंद्र राशि के अंतिम अंशों में',
  'Moon and Lagna unaspected': 'चंद्र और लग्न पर किसी ग्रह की दृष्टि नहीं',
  'No planet in a kendra': 'केंद्र में कोई ग्रह नहीं',
  'Debilitated planet in Lagna with a malefic in H10': 'लग्न में नीच ग्रह और दशम भाव में पाप ग्रह',
}
const g = (x: string) => G[x] ?? x

const SIGN_MODE: Record<string, string> = { movable: 'चर', fixed: 'स्थिर', dual: 'द्विस्वभाव' }
const DIG_HI: Record<string, string> = { exalted: 'उच्च', moolatrikona: 'मूलत्रिकोण', own: 'स्वराशि' }
const SIDE: Record<string, string> = { Benefics: 'शुभ ग्रह', Malefics: 'पाप ग्रह', benefics: 'शुभ ग्रह', malefics: 'पाप ग्रह' }
const FROM_HI: Record<string, string> = { Lagna: 'लग्न', Moon: 'चंद्र', 'Lagna and Moon': 'लग्न और चंद्र' }

const GAJA_REL: Record<string, string> = {
  conjunct: 'चंद्र (भाव {mo}) के साथ युति में',
  'in 4th from': 'चंद्र (भाव {mo}) से चतुर्थ',
  opposite: 'चंद्र (भाव {mo}) के सामने',
  'in 10th from': 'चंद्र (भाव {mo}) से दशम',
}

const DESC_RULES: Array<[RegExp, (m: RegExpExecArray) => string]> = [
  [/^(\w+) in (own|moolatrikona|exalted) in house (\d+) \(kendra\)$/, m => `${G[m[1]] ?? m[1]} ${DIG[m[2]]} में भाव ${m[3]} में (केंद्र)`],
  [/^(\w+) \(lord H(\d+)\) conjunct (\w+) \(lord H(\d+)\) in house (\d+)$/, m => `${G[m[1]] ?? m[1]} (भाव ${m[2]} का स्वामी) और ${G[m[3]] ?? m[3]} (भाव ${m[4]} का स्वामी) की भाव ${m[5]} में युति`],
  [/^(\w+) \(lord H(\d+)\) and (\w+) \(lord H(\d+)\) in Parivartana \(H(\d+) ⇄ H(\d+)\)$/, m => `${G[m[1]] ?? m[1]} (भाव ${m[2]} का स्वामी) और ${G[m[3]] ?? m[3]} (भाव ${m[4]} का स्वामी) में परिवर्तन (भाव ${m[5]} ⇄ भाव ${m[6]})`],
  [/^(\w+) \(lord H(\d+)\) in house (\d+) associated by aspect with (\w+) \(lord H(\d+)\) in house (\d+)$/, m => `भाव ${m[3]} में ${G[m[1]] ?? m[1]} (भाव ${m[2]} का स्वामी) का भाव ${m[6]} में स्थित ${G[m[4]] ?? m[4]} (भाव ${m[5]} का स्वामी) से दृष्टि संबंध`],
  [/^Lords of H(\d+) \((\w+)\) and H(\d+) \((\w+)\) conjunct in house (\d+)$/, m => `भाव ${m[1]} (${G[m[2]] ?? m[2]}) और भाव ${m[3]} (${G[m[4]] ?? m[4]}) के स्वामियों की भाव ${m[5]} में युति`],
  [/^Jupiter \(H(\d+)\) (conjunct|in 4th from|opposite|in 10th from) Moon \(H(\d+)\) — kendra from Moon$/, m => `गुरु (भाव ${m[1]}) ${GAJA_REL[m[2]].replace('{mo}', m[3])} — चंद्र से केंद्र में`],
  [/^Sun and Mercury conjunct in house (\d+)$/, m => `सूर्य और बुध की भाव ${m[1]} में युति`],
  [/^Jupiter \(H(\d+)\), Venus \(H(\d+)\), Mercury \(H(\d+)\) all in kendras\/trikonas$/, m => `गुरु (भाव ${m[1]}), शुक्र (भाव ${m[2]}), बुध (भाव ${m[3]}) सभी केंद्र/त्रिकोण में`],
  [/^Moon and Mars conjunct in house (\d+)$/, m => `चंद्र और मंगल की भाव ${m[1]} में युति`],
  [/^Only helpful planets \(([^)]*)\) in H10$/, m => `दशम भाव में केवल शुभ ग्रह (${ids(m[1])})`],
  [/^Planets in both 2nd and 12th from Sun\.$/, () => 'सूर्य से द्वितीय और द्वादश, दोनों में ग्रह।'],
  [/^(.+) in 2nd house from Sun$/, m => `सूर्य से द्वितीय भाव में ${ids(m[1])}`],
  [/^(.+) in 12th house from Sun$/, m => `सूर्य से द्वादश भाव में ${ids(m[1])}`],
  [/^Helpful planets \(([^)]*)\) in 6th, 7th, or 8th from Moon$/, m => `चंद्र से षष्ठ, सप्तम या अष्टम में शुभ ग्रह (${ids(m[1])})`],
  [/^Lord of H(\d+) \((\w+)\) placed in dusthana H(\d+)$/, m => `भाव ${m[1]} का स्वामी (${G[m[2]] ?? m[2]}) दुःस्थान भाव ${m[3]} में`],
  [/^Planets in both 2nd and 12th from Moon$/, () => 'चंद्र से द्वितीय और द्वादश, दोनों में ग्रह'],
  [/^(.+) in 2nd from Moon$/, m => `चंद्र से द्वितीय में ${ids(m[1])}`],
  [/^(.+) in 12th from Moon$/, m => `चंद्र से द्वादश में ${ids(m[1])}`],
  [/^No planet in 2nd or 12th from Moon \(H(\d+)\)$/, m => `चंद्र (भाव ${m[1]}) से द्वितीय या द्वादश में कोई ग्रह नहीं`],
  [/^Moon in house (\d+) is in (\d+)th from Jupiter in house (\d+)$/, m => `भाव ${m[1]} में चंद्र, भाव ${m[3]} में स्थित गुरु से ${m[2]}वें स्थान पर है`],
  [/^Lord of H(\d+) \((\w+)\) in house (\d+) and Lord of H(\d+) \((\w+)\) in house (\d+)$/, m => `भाव ${m[1]} का स्वामी (${G[m[2]] ?? m[2]}) भाव ${m[3]} में और भाव ${m[4]} का स्वामी (${G[m[5]] ?? m[5]}) भाव ${m[6]} में`],
  [/^All main planets occupy exactly (\d+) signs\.$/, m => `सभी मुख्य ग्रह ठीक ${m[1]} राशियों में स्थित हैं।`],
  [/^Lagna hemmed in by naturally helpful planet\.$/, () => 'लग्न नैसर्गिक शुभ ग्रहों के बीच घिरा है।'],
  [/^(\w+) debilitated in house (\d+); cancelled by (.+)$/, m => `भाव ${m[2]} में ${G[m[1]] ?? m[1]} नीच है; भंग करने वाले: ${m[3].split(', ').map(p => p.replace(/^(\w+) in H(\d+) from (Lagna|Moon)$/, (_, g, h, f) => `${G[g] ?? g} (${f === 'Lagna' ? 'लग्न' : 'चंद्र'} से भाव ${h})`)).join(', ')}`],
  [/^Lagna hemmed in by naturally difficult planet\.$/, () => 'लग्न नैसर्गिक पाप ग्रहों के बीच घिरा है।'],
  [/^All seven planets in (movable|fixed|dual) signs\.$/, m => `सातों ग्रह ${SIGN_MODE[m[1]]} राशियों में।`],
  [/^All seven planets in houses ([\d, ]+)\.$/, m => `सातों ग्रह भाव ${m[1]} में।`],
  [/^(Benefics|Malefics) alone in kendras ([\d, ]+)\.$/, m => `केंद्र ${m[2]} में केवल ${SIDE[m[1]]}।`],
  [/^(Benefics|Malefics) in houses ([\d, ]+), (benefics|malefics) in houses ([\d, ]+)\.$/, m => `भाव ${m[2]} में ${SIDE[m[1]]}, भाव ${m[4]} में ${SIDE[m[3]]}।`],
  [/^Lord of H9 \((\w+)\) (exalted|moolatrikona|own) in house (\d+); Lagna lord \((\w+)\) not afflicted$/, m => `नवमेश (${G[m[1]] ?? m[1]}) भाव ${m[3]} में ${DIG_HI[m[2]]}; लग्नेश (${G[m[4]] ?? m[4]}) पीड़ित नहीं`],
  [/^Jupiter, Venus and Mercury in upachayas from the (Lagna and Moon|Lagna|Moon)$/, m => `गुरु, शुक्र और बुध ${FROM_HI[m[1]]} से उपचय भावों में`],
  [/^Day birth with Lagna, Sun and Moon in odd signs$/, () => 'दिन का जन्म, लग्न, सूर्य और चंद्र विषम राशियों में'],
  [/^Night birth with Lagna, Sun and Moon in even signs$/, () => 'रात का जन्म, लग्न, सूर्य और चंद्र सम राशियों में'],
  [/^11th lord \((\w+)\) in house (\d+)$/, m => `एकादशेश (${G[m[1]] ?? m[1]}) भाव ${m[2]} में`],
  [/^Only helpful planets \(([^)]*)\) in 10th from Moon$/, m => `चंद्र से दशम में केवल शुभ ग्रह (${ids(m[1])})`],
  [/^Jupiter \(H(\d+)\) in kendra from Lagna, joined or aspected by (.+)$/, m => `गुरु (भाव ${m[1]}) लग्न से केंद्र में, ${ids(m[2])} की युति या दृष्टि सहित`],
  [/^(\w+) rules H(\d+) and H(\d+), placed in house (\d+)$/, m => `${g(m[1])} भाव ${m[2]} और भाव ${m[3]} का स्वामी, भाव ${m[4]} में स्थित`],
  [/^(Ra|Ke) in house (\d+) with (\w+) \(lord H(\d+)\)$/, m => `भाव ${m[2]} में ${g(m[1])}, ${g(m[3])} (भाव ${m[4]} का स्वामी) के साथ`],
  [/^(\w+) rules both H9 and H10$/, m => `${g(m[1])} नवम और दशम दोनों भावों का स्वामी`],
  [/^Lords of H9 \((\w+)\) and H10 \((\w+)\) exchange signs$/, m => `नवमेश (${g(m[1])}) और दशमेश (${g(m[2])}) में राशि परिवर्तन`],
  [/^Lords of H9 \((\w+)\) and H10 \((\w+)\) in their own houses$/, m => `नवमेश (${g(m[1])}) नवम में और दशमेश (${g(m[2])}) दशम में`],
  [/^Lords of H9 \((\w+)\) and H10 \((\w+)\) aspect each other$/, m => `नवमेश (${g(m[1])}) और दशमेश (${g(m[2])}) की परस्पर दृष्टि`],
  [/^Lord of H(\d+) \((\w+)\) placed in house (\d+)$/, m => `भाव ${m[1]} का स्वामी (${g(m[2])}) भाव ${m[3]} में स्थित`],
  [/^Lord of H5 \((\w+)\) in Lagna; lord of H(\d+) \((\w+)\) with lord of H(\d+) \((\w+)\)$/, m => `पंचमेश (${g(m[1])}) लग्न में; भाव ${m[2]} का स्वामी (${g(m[3])}) भाव ${m[4]} के स्वामी (${g(m[5])}) के साथ`],
  [/^Lord of H(\d+) \((\w+)\) (exalted|moolatrikona|own|debilitated) in house (\d+), aspecting the Lagna$/, m => `भाव ${m[1]} का स्वामी (${g(m[2])}) भाव ${m[4]} में ${DIG_ALL[m[3]]}, लग्न पर दृष्टि`],
  [/^Lords of H4 \((\w+)\) and H10 \((\w+)\) exchange signs, aspected by lords of H5 and H9$/, m => `चतुर्थेश (${g(m[1])}) और दशमेश (${g(m[2])}) में परिवर्तन, पंचमेश और नवमेश की दृष्टि`],
  [/^Moon and Venus 3rd\/11th from each other$/, () => 'चंद्र और शुक्र एक-दूसरे से तीसरे/ग्यारहवें'],
  [/^Moon and Venus in mutual aspect$/, () => 'चंद्र और शुक्र की परस्पर दृष्टि'],
  [/^(\d+) planets exalted \(([^)]*)\)$/, m => `${m[1]} ग्रह उच्च (${ids(m[2])})`],
  [/^(\d+) of Sun, Mars, Jupiter, Saturn exalted, one in the Lagna$/, m => `सूर्य, मंगल, गुरु, शनि में से ${m[1]} उच्च, एक लग्न में`],
  [/^Benefics in houses 1, 2, 4 and a malefic in house 3$/, () => 'भाव 1, 2, 4 में शुभ ग्रह और भाव 3 में पाप ग्रह'],
  [/^Debilitated planets in houses 3, 6, 8; Lagna lord \((\w+)\) strong and aspecting the Lagna$/, m => `भाव 3, 6, 8 में नीच ग्रह; लग्नेश (${g(m[1])}) बली और लग्न पर दृष्टि`],
  [/^(\w+) occupies or aspects the Lagna, Hora Lagna and Ghati Lagna$/, m => `${g(m[1])} लग्न, होरा लग्न और घटी लग्न तीनों में स्थित या उन पर दृष्टि`],
  [/^(Lagna|Moon) vargottama, aspected by (\d+) planets$/, m => `${m[1] === 'Lagna' ? 'लग्न' : 'चंद्र'} वर्गोत्तम, ${m[2]} ग्रहों की दृष्टि`],
  [/^Moon in house (\d+) with strong Jupiter and Venus$/, m => `भाव ${m[1]} में चंद्र, बली गुरु और शुक्र सहित`],
  [/^Exalted Sun with the Moon in Aries Lagna$/, () => 'मेष लग्न में उच्च सूर्य और चंद्र'],
  [/^Saravali pattern: (.+)$/, m => `सारावली योग: ${m[1].split(', ').map(p => p.replace(/^(?:Lagna|(\w+)) in (\w+)$/, (all, pl, r) => `${pl ? g(pl) : 'लग्न'} ${RASHI_HI[r] ?? r} में`)).join(', ')}`],
  [/^Day birth, waxing Moon; lord of the Moon's navamsha \((\w+)\) exalted$/, m => `दिन का जन्म, शुक्ल पक्ष का चंद्र; चंद्र के नवांश का स्वामी (${g(m[1])}) उच्च`],
  [/^Benefics \(([^)]*)\) in 6th, 7th or 8th from Lagna, free of malefics$/, m => `लग्न से षष्ठ, सप्तम या अष्टम में शुभ ग्रह (${ids(m[1])}), पाप प्रभाव से मुक्त`],
  [/^((?:Sun debilitated|Jupiter debilitated with no exalted planet|Waning Moon in the last degrees of a sign|Moon and Lagna unaspected|No planet in a kendra|Debilitated planet in Lagna with a malefic in H10)(?:; )?)+$/, m => m[0].split('; ').map(r => BHANGA_HI[r] ?? r).join('; ')],
]

export function yogaDescriptionHi(description: string): string {
  for (const [re, build] of DESC_RULES) {
    const m = re.exec(description)
    if (m) return build(m)
  }
  return description
}

/** Hindi effect for a yoga, keyed by its English name ("Gajakesari Yoga", "Maha Parivartana (H2 ⇄ H9)"). */
export function yogaEffectHi(name: string, effect: string): string {
  const base = name.replace(/\s*\(H\d+ ⇄ H\d+\)$/, '').replace(/\s+Yoga$/, '').trim()
  return EFFECT_HI[base] ?? effect
}
