// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/knowledge.ts
//  Remedy Workbench knowledge base (power users + admins only).
//  Teaching source: Vedaansh remedies classes (Parashara, Jaimini,
//  Navagraha shanti tradition, Dikpala, Aries micro-analysis).
//  Server only: listed in scripts/readingBoundary.mjs.
//  Every text is { en, hi }; ids stay English.
// ─────────────────────────────────────────────────────────────

import type { EngineLang } from '@/lib/engine/lang'

export interface Bi { en: string; hi: string }
export const bi = (en: string, hi: string): Bi => ({ en, hi })
export const pick = (lang: EngineLang, text: Bi): string => (lang === 'hi' ? text.hi : text.en)

export type RemedyGraha = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export const REMEDY_GRAHAS: RemedyGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

export type Guna = 'sattva' | 'rajas' | 'tamas'
export type Element = 'fire' | 'earth' | 'air' | 'water' | 'ether'
export type DirectionId = 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'N' | 'NE' | 'UP' | 'DOWN'
export type RemedyKind = 'mantra' | 'puja' | 'path' | 'daan' | 'seva' | 'behaviour' | 'havan' | 'abhishek' | 'practice'

export interface RemedyItem { kind: RemedyKind; text: Bi; when?: Bi }

export interface PlanetRemedyKb {
  id: RemedyGraha
  /** Jaimini deity (used for Ishta devata). */
  jaimini: Bi
  /** Parashara deity. */
  parashara: Bi
  /** Adhi-devata / pratyadhi-devata (Navagraha shanti). */
  adhi: Bi
  pratyadhi: Bi
  /** Dashavatara form: HOW the planet works (karmic level). */
  avatar: Bi
  avatarWhy: Bi
  /** Devata to approach for the remedy (psychological level). */
  devata: Bi
  guna: Guna
  element: Element
  direction: DirectionId
  timeOfDay: Bi
  /** Vedic japa count. */
  japa: number
  /** Havan samidha that must be in the samagri. */
  samidha: Bi
  /** Gem (Varahamihira) — health issues only. */
  gem: Bi
  /** Planet-level weak signs. */
  weakSigns: Bi
  /** Behavioural / karmic correction. */
  behaviour: Bi
  remedies: RemedyItem[]
  avoid: Bi[]
}

export const PLANET_KB: Record<RemedyGraha, PlanetRemedyKb> = {
  Su: {
    id: 'Su',
    jaimini: bi('Shiva', 'शिव'),
    parashara: bi('Vishnu', 'विष्णु'),
    adhi: bi('Agni', 'अग्नि'),
    pratyadhi: bi('Rudra', 'रुद्र'),
    avatar: bi('Rama', 'राम'),
    avatarWhy: bi('Dharma, maryada, rajdharma, atmabal, truth and sacrifice — the solar qualities at their peak in Rama.', 'धर्म, मर्यादा, राजधर्म, आत्मबल, सत्य और त्याग — सूर्य के गुण राम में अपने शिखर पर।'),
    devata: bi('Vishnu / Rama', 'विष्णु / राम'),
    guna: 'sattva', element: 'fire', direction: 'E',
    timeOfDay: bi('Morning, facing East', 'प्रातः, पूर्व मुख'),
    japa: 7000,
    samidha: bi('Arka (aak)', 'अर्क (आक)'),
    gem: bi('Ruby (manik)', 'माणिक'),
    weakSigns: bi('Loss of respect and status, distance from father, low confidence, loss of leadership.', 'मान-सम्मान और पद में कमी, पिता से दूरी, आत्मविश्वास में कमी, नेतृत्व की हानि।'),
    behaviour: bi('Honour the father, keep your word, own your duty.', 'पिता का सम्मान, वचन का पालन, अपने कर्तव्य को स्वीकारना।'),
    remedies: [
      { kind: 'path', text: bi('Valmiki Ramayana — Yuddhakanda (Rama at his solar peak; results in 8–10 days)', 'वाल्मीकि रामायण — युद्धकांड (राम का सौर शिखर; 8–10 दिन में परिणाम)') },
      { kind: 'path', text: bi('Ram Raksha Stotra', 'राम रक्षा स्तोत्र') },
      { kind: 'abhishek', text: bi('Rudrabhishek (Namakam-Chamakam) when the Sun is afflicted — pratyadhi devata is Rudra', 'सूर्य पीड़ित हो तो रुद्राभिषेक (नमक-चमक) — प्रत्यधि देवता रुद्र'), when: bi('Sun under malefic influence', 'सूर्य पाप प्रभाव में') },
      { kind: 'practice', text: bi('Sunrise darshan, 90 days without a break', 'सूर्योदय दर्शन, बिना टूटे 90 दिन') },
      { kind: 'havan', text: bi('Agnihotra at sunrise and sunset', 'सूर्योदय और सूर्यास्त पर अग्निहोत्र') },
    ],
    avoid: [
      bi('Surya arghya / Aditya Hridayam alone are only partial.', 'केवल सूर्य अर्घ्य या आदित्य हृदय स्तोत्र आंशिक उपाय हैं।'),
      bi('Sun in Aries with ego and anger: Surya arghya feeds the ego — awaken Aryaman instead.', 'मेष का सूर्य, अहंकार और क्रोध के साथ: सूर्य अर्घ्य अहंकार बढ़ाता है — अर्यमा तत्व जगाएं।'),
    ],
  },
  Mo: {
    id: 'Mo',
    jaimini: bi('Gauri (Parvati)', 'गौरी (पार्वती)'),
    parashara: bi('Gauri (Parvati)', 'गौरी (पार्वती)'),
    adhi: bi('Apah (Water / Varuna)', 'आपः (जल / वरुण)'),
    pratyadhi: bi('Uma (Gauri)', 'उमा (गौरी)'),
    avatar: bi('Krishna', 'कृष्ण'),
    avatarWhy: bi('Yogeshwar who masters the mind; the Moon\'s 16 phases are Krishna\'s 16 kalas — music, love, rasa, niti.', 'योगेश्वर जो मन को वश में रखते हैं; चंद्र की 16 कलाएं कृष्ण की 16 कलाएं — संगीत, प्रेम, रस, नीति।'),
    devata: bi('Gauri; Shiva (Moon sits on his head)', 'गौरी; शिव (चंद्र उनके शीश पर)'),
    guna: 'sattva', element: 'water', direction: 'W',
    timeOfDay: bi('Evening, facing West', 'सायंकाल, पश्चिम मुख'),
    japa: 11000,
    samidha: bi('Palasha', 'पलाश'),
    gem: bi('Pearl (moti)', 'मोती'),
    weakSigns: bi('Unstable mind, emotional imbalance, poor memory, issues with mother, poor sleep.', 'अस्थिर मन, भावनात्मक असंतुलन, स्मृति दोष, माता से समस्या, नींद की कमी।'),
    behaviour: bi('Respect water (do not waste it), mend the bond with mother, regular sleep.', 'जल का सम्मान (व्यर्थ न करें), माता से संबंध सुधारें, नियमित नींद।'),
    remedies: [
      { kind: 'abhishek', text: bi('Jal abhishek on the Shivling', 'शिवलिंग पर जलाभिषेक') },
      { kind: 'path', text: bi('Hear or read the Bhagavata Purana', 'श्रीमद्भागवत का श्रवण या पाठ') },
      { kind: 'puja', text: bi('Devi by paksha: Shukla Moon → Durga / Gauri (nurturing); Krishna Moon → Kali (fierce)', 'पक्ष अनुसार देवी: शुक्ल चंद्र → दुर्गा / गौरी (पोषक); कृष्ण चंद्र → काली (उग्र)'), when: bi('Moon afflicted in 6th / 8th', 'चंद्र 6 / 8 में पीड़ित') },
    ],
    avoid: [bi('A Shiva abhishek alone, without reading the paksha, only gives satisfaction — not results.', 'पक्ष देखे बिना केवल शिव अभिषेक मन को संतोष देता है, परिणाम नहीं।')],
  },
  Ma: {
    id: 'Ma',
    jaimini: bi('Skanda (Kartikeya)', 'स्कंद (कार्तिकेय)'),
    parashara: bi('Skanda (Kartikeya)', 'स्कंद (कार्तिकेय)'),
    adhi: bi('Bhumi (Earth)', 'भूमि'),
    pratyadhi: bi('Skanda', 'स्कंद'),
    avatar: bi('Narasimha', 'नरसिंह'),
    avatarWhy: bi('Explosive, instant, protective transformation — evil destroyed at once to protect Prahlad.', 'विस्फोटक, तत्काल और रक्षक रूपांतरण — प्रह्लाद की रक्षा के लिए तुरंत संहार।'),
    devata: bi('Skanda (warrior) / Hanuman (devotional)', 'स्कंद (योद्धा) / हनुमान (भक्ति)'),
    guna: 'tamas', element: 'fire', direction: 'S',
    timeOfDay: bi('Evening (Hanuman); Tuesday', 'सायंकाल (हनुमान); मंगलवार'),
    japa: 10000,
    samidha: bi('Khair (khadira)', 'खैर (खदिर)'),
    gem: bi('Red coral (moonga)', 'मूंगा'),
    weakSigns: bi('Enemies, surgery, blood issues, property disputes, accidents, debts.', 'शत्रु, शल्य चिकित्सा, रक्त विकार, भूमि विवाद, दुर्घटना, कर्ज़।'),
    behaviour: bi('Control anger — this is the Mars remedy.', 'क्रोध पर नियंत्रण — यही मंगल का उपाय है।'),
    remedies: [
      { kind: 'path', text: bi('Narasimha stotra / worship — fastest results', 'नरसिंह स्तोत्र / उपासना — सबसे शीघ्र परिणाम') },
      { kind: 'puja', text: bi('Skanda / Kartikeya (Skanda Shashti, Vel) for police, military, surgery, competition, leadership, accidents', 'पुलिस, सेना, सर्जरी, प्रतियोगिता, नेतृत्व, दुर्घटना हेतु स्कंद / कार्तिकेय (स्कंद षष्ठी, वेल)') },
      { kind: 'puja', text: bi('Hanuman for fear and general Mars trouble', 'भय और सामान्य मंगल पीड़ा में हनुमान जी') },
      { kind: 'practice', text: bi('Advanced: 22-day red-masoor-flour lamps at one temple (1→11→1), evenings, no travel — only at the right time', 'उन्नत: एक ही मंदिर में 22 दिन लाल मसूर आटे के दीपक (1→11→1), सायं, यात्रा नहीं — केवल सही समय पर'), when: bi('Wrong timing makes the person destructive', 'गलत समय पर देने से व्यक्ति विनाशकारी हो सकता है') },
    ],
    avoid: [bi('Never prescribe coral when Mars sits in the 6th / 8th / 12th — it feeds disease (blood infection case).', 'मंगल 6 / 8 / 12 में हो तो मूंगा कभी नहीं — यह रोग को बल देता है (रक्त संक्रमण उदाहरण)।')],
  },
  Me: {
    id: 'Me',
    jaimini: bi('Vishnu', 'विष्णु'),
    parashara: bi('Vishnu', 'विष्णु'),
    adhi: bi('Vishnu', 'विष्णु'),
    pratyadhi: bi('Narayana', 'नारायण'),
    avatar: bi('Buddha', 'बुद्ध'),
    avatarWhy: bi('Discriminative wisdom (viveka). When Mercury is weak, knowledge stays but decision-making goes first.', 'विवेक बुद्धि। बुध कमजोर हो तो ज्ञान रहता है पर सबसे पहले निर्णय क्षमता जाती है।'),
    devata: bi('Vishnu', 'विष्णु'),
    guna: 'rajas', element: 'earth', direction: 'N',
    timeOfDay: bi('Morning, facing North', 'प्रातः, उत्तर मुख'),
    japa: 9000,
    samidha: bi('Apamarga (chirchiri)', 'अपामार्ग (चिरचिड़ी)'),
    gem: bi('Emerald (panna)', 'पन्ना'),
    weakSigns: bi('Indecision first; then weak thought process, speech, writing, studies, business.', 'पहले अनिर्णय; फिर विचार प्रक्रिया, वाणी, लेखन, पढ़ाई, व्यापार में कमजोरी।'),
    behaviour: bi('Find which Mercury function is hit (decision, speech, study, trade, memory) before remedying.', 'उपाय से पहले देखें बुध का कौन सा कार्य प्रभावित है (निर्णय, वाणी, पढ़ाई, व्यापार, स्मृति)।'),
    remedies: [
      { kind: 'path', text: bi('Vishnu Sahasranama', 'विष्णु सहस्रनाम') },
      { kind: 'puja', text: bi('Vishnu puja, facing North', 'विष्णु पूजा, उत्तर मुख') },
    ],
    avoid: [bi('Do not run to Vishnu for one visible symptom (e.g. stuttering) — ask and investigate first.', 'एक दिखते लक्षण (जैसे हकलाना) पर सीधे विष्णु उपाय नहीं — पहले पूछें और जांचें।')],
  },
  Ju: {
    id: 'Ju',
    jaimini: bi('Shiva', 'शिव'),
    parashara: bi('Brahma', 'ब्रह्मा'),
    adhi: bi('Indra', 'इंद्र'),
    pratyadhi: bi('Brahma', 'ब्रह्मा'),
    avatar: bi('Vamana', 'वामन'),
    avatarWhy: bi('First humble and small, then expands over three worlds — wisdom with expansion.', 'पहले विनम्र और छोटे, फिर तीनों लोकों में विस्तार — ज्ञान के साथ विस्तार।'),
    devata: bi('Indra (Vajra = decisiveness)', 'इंद्र (वज्र = निर्णायकता)'),
    guna: 'sattva', element: 'ether', direction: 'E',
    timeOfDay: bi('Morning, facing East (North for finance)', 'प्रातः, पूर्व मुख (धन हेतु उत्तर)'),
    japa: 19000,
    samidha: bi('Peepal (ashvattha)', 'पीपल (अश्वत्थ)'),
    gem: bi('Yellow sapphire (pukhraj)', 'पुखराज'),
    weakSigns: bi('Knowledge remains but cannot be shared or applied; authority and decisions weaken.', 'ज्ञान रहता है पर बांटा या लागू नहीं हो पाता; अधिकार और निर्णय कमजोर।'),
    behaviour: bi('Teach and share what you know; respect teachers.', 'जो जानते हैं उसे सिखाएं और बांटें; गुरुजनों का सम्मान।'),
    remedies: [
      { kind: 'puja', text: bi('Activate Indra tattva — Indra worship', 'इंद्र तत्व जगाएं — इंद्र उपासना') },
    ],
    avoid: [bi('An exalted Jupiter can still give disease (liver cirrhosis case) — do not read exaltation as blessing by default.', 'उच्च का गुरु भी रोग दे सकता है (लिवर सिरोसिस उदाहरण) — उच्चता को स्वतः आशीर्वाद न मानें।')],
  },
  Ve: {
    id: 'Ve',
    jaimini: bi('Lakshmi', 'लक्ष्मी'),
    parashara: bi('Lakshmi', 'लक्ष्मी'),
    adhi: bi('Indrani (Shachi)', 'इंद्राणी (शची)'),
    pratyadhi: bi('Indra', 'इंद्र'),
    avatar: bi('Parashurama', 'परशुराम'),
    avatarWhy: bi('Balance between two people; when weak, every relationship tilts.', 'दो लोगों के बीच संतुलन; कमजोर हो तो हर संबंध असंतुलित।'),
    devata: bi('Lakshmi / Shachi (Indrani)', 'लक्ष्मी / शची (इंद्राणी)'),
    guna: 'rajas', element: 'water', direction: 'W',
    timeOfDay: bi('Evening, facing West', 'सायंकाल, पश्चिम मुख'),
    japa: 16000,
    samidha: bi('Gular (udumbara)', 'गूलर (उदुम्बर)'),
    gem: bi('Diamond (heera)', 'हीरा'),
    weakSigns: bi('Imbalance in all relationships (not only romance); grace and respect go.', 'सभी संबंधों में असंतुलन (केवल प्रेम नहीं); शालीनता और सम्मान घटते हैं।'),
    behaviour: bi('Control indulgence.', 'भोग-विलास पर नियंत्रण।'),
    remedies: [
      { kind: 'path', text: bi('Indrani Sukta / Shachi worship — for marriage (has saved many divorces)', 'इंद्राणी सूक्त / शची उपासना — विवाह हेतु (कई तलाक रोके हैं)'), when: bi('Only if the chart has the yoga to save the marriage', 'केवल यदि कुंडली में विवाह बचाने का योग हो') },
      { kind: 'path', text: bi('Lakshmi puja, Sri Sukta', 'लक्ष्मी पूजा, श्री सूक्त') },
    ],
    avoid: [],
  },
  Sa: {
    id: 'Sa',
    jaimini: bi('Vishnu', 'विष्णु'),
    parashara: bi('Yama / Mahakala', 'यम / महाकाल'),
    adhi: bi('Yama', 'यम'),
    pratyadhi: bi('Prajapati', 'प्रजापति'),
    avatar: bi('Kurma', 'कूर्म'),
    avatarWhy: bi('Karma auditor, not punisher — bears the weight and audits it.', 'कर्म का लेखा-परीक्षक, दंड देने वाला नहीं — भार उठाकर हिसाब करता है।'),
    devata: bi('Shiva (Saturn\'s guru) / Kala Bhairava / Hanuman', 'शिव (शनि के गुरु) / काल भैरव / हनुमान'),
    guna: 'tamas', element: 'air', direction: 'S',
    timeOfDay: bi('Evening / dusk; Saturday', 'सायं / गोधूलि; शनिवार'),
    japa: 23000,
    samidha: bi('Shami leaves', 'शमी पत्र'),
    gem: bi('Blue sapphire (neelam)', 'नीलम'),
    weakSigns: bi('Delay, long diseases, blockages, karmic audit through dasha, Sade Sati, Dhaiya.', 'विलंब, दीर्घ रोग, अवरोध, दशा / साढ़ेसाती / ढैय्या से कर्म का हिसाब।'),
    behaviour: bi('Bring discipline for 15 days and watch the change. No Saturn remedy works without it.', '15 दिन अनुशासन लाएं और बदलाव देखें। इसके बिना शनि का कोई उपाय नहीं चलता।'),
    remedies: [
      { kind: 'behaviour', text: bi('Behavioural correction first — mandatory', 'पहले व्यवहार सुधार — अनिवार्य') },
      { kind: 'puja', text: bi('Shiva worship (the guru calms the student)', 'शिव उपासना (गुरु शिष्य को शांत करते हैं)') },
      { kind: 'mantra', text: bi('If the chart\'s Saturn deity is Rudra / Shiva: one mala of Mahamrityunjaya daily with sankalpa (mental japa allowed)', 'यदि कुंडली में शनि के देवता रुद्र / शिव हों: संकल्प के साथ प्रतिदिन एक माला महामृत्युंजय (मानसिक जप भी)') },
      { kind: 'puja', text: bi('Hanuman / Kala Bhairava', 'हनुमान / काल भैरव') },
    ],
    avoid: [
      bi('Saturn is tamasic: a sattvic remedy here increases the delay.', 'शनि तामसिक है: यहां सात्विक उपाय विलंब बढ़ाता है।'),
      bi('Not every remedy can be done at Mahakala — Shiva\'s Kala form can reverse the effect.', 'हर उपाय महाकाल में नहीं — शिव का काल स्वरूप उल्टा प्रभाव दे सकता है।'),
      bi('Do not give a stock "oil on Saturday / peepal lamp" to everyone.', 'हर किसी को एक जैसा "शनिवार तेल / पीपल दीपक" न दें।'),
    ],
  },
  Ra: {
    id: 'Ra',
    jaimini: bi('Durga', 'दुर्गा'),
    parashara: bi('Sarpa (Naga)', 'सर्प (नाग)'),
    adhi: bi('Kala', 'काल'),
    pratyadhi: bi('Sarpa', 'सर्प'),
    avatar: bi('Varaha', 'वराह'),
    avatarWhy: bi('Obsession, material desire, illusion and sudden change.', 'आसक्ति, भौतिक इच्छा, माया और अचानक परिवर्तन।'),
    devata: bi('Durga / Bhairava / Naga devata / Varaha — read from Rahu\'s nakshatra deity', 'दुर्गा / भैरव / नाग देवता / वराह — राहु के नक्षत्र देवता से तय करें'),
    guna: 'tamas', element: 'air', direction: 'S',
    timeOfDay: bi('Night / after dark', 'रात्रि / अंधेरा होने के बाद'),
    japa: 18000,
    samidha: bi('Durva', 'दूर्वा'),
    gem: bi('Hessonite (gomed)', 'गोमेद'),
    weakSigns: bi('Not a planet — mantra or daan alone does not work. Hardest remedy; most astrologers get stuck here.', 'ग्रह नहीं है — केवल मंत्र या दान काम नहीं करता। सबसे कठिन उपाय; अधिकांश ज्योतिषी यहीं अटकते हैं।'),
    behaviour: bi('Karmic correction is the remedy; the beej mantra reprograms the subconscious.', 'कार्मिक सुधार ही उपाय है; बीज मंत्र अवचेतन की प्रोग्रामिंग बदलता है।'),
    remedies: [
      { kind: 'behaviour', text: bi('Karmic / behavioural correction — mandatory', 'कार्मिक / व्यवहार सुधार — अनिवार्य') },
      { kind: 'mantra', text: bi('Rahu–Ketu beej for karmic cleansing, with correct sound and vibration (as taught in class)', 'कार्मिक शुद्धि हेतु राहु–केतु बीज, सही उच्चारण और कंपन के साथ (कक्षा अनुसार)') },
      { kind: 'puja', text: bi('Naga puja / Nag Bali (e.g. Trimbakeshwar), Durga Saptashati, Bhairava — by nakshatra', 'नाग पूजा / नागबलि (जैसे त्र्यंबकेश्वर), दुर्गा सप्तशती, भैरव — नक्षत्र अनुसार') },
    ],
    avoid: [bi('Rahu also pulls toward occult and tantra — never answer it with tamasic totkas.', 'राहु ओकल्ट और तंत्र की ओर खींचता है — इसका उत्तर तामसिक टोटकों से कभी न दें।')],
  },
  Ke: {
    id: 'Ke',
    jaimini: bi('Ganesha', 'गणेश'),
    parashara: bi('Chitragupta / Brahma', 'चित्रगुप्त / ब्रह्मा'),
    adhi: bi('Chitragupta', 'चित्रगुप्त'),
    pratyadhi: bi('Brahma', 'ब्रह्मा'),
    avatar: bi('Matsya', 'मत्स्य'),
    avatarWhy: bi('Liberation, detachment, past karma, spirituality.', 'मोक्ष, वैराग्य, पूर्व कर्म, आध्यात्मिकता।'),
    devata: bi('Ganesha / Matsya / Varaha', 'गणेश / मत्स्य / वराह'),
    guna: 'tamas', element: 'fire', direction: 'NE',
    timeOfDay: bi('Early morning', 'प्रातःकाल'),
    japa: 17000,
    samidha: bi('Kusha', 'कुशा'),
    gem: bi('Cat\'s eye (lahsuniya)', 'लहसुनिया'),
    weakSigns: bi('Not a planet — needs karmic correction; records of past karma surface.', 'ग्रह नहीं है — कार्मिक सुधार चाहिए; पूर्व कर्मों का लेखा सामने आता है।'),
    behaviour: bi('Karmic correction; detachment without escape.', 'कार्मिक सुधार; पलायन के बिना वैराग्य।'),
    remedies: [
      { kind: 'behaviour', text: bi('Karmic / behavioural correction — mandatory', 'कार्मिक / व्यवहार सुधार — अनिवार्य') },
      { kind: 'puja', text: bi('Ganesha puja; Matsya / Varaha worship', 'गणेश पूजा; मत्स्य / वराह उपासना') },
      { kind: 'mantra', text: bi('Rahu–Ketu beej for karmic cleansing (as taught in class)', 'कार्मिक शुद्धि हेतु राहु–केतु बीज (कक्षा अनुसार)') },
    ],
    avoid: [],
  },
}

// ── Guna → remedy family ─────────────────────────────────────

export const GUNA_REMEDY: Record<Guna, { label: Bi; family: Bi; effect: Bi }> = {
  sattva: { label: bi('Sattva', 'सत्व'), family: bi('Mantra and puja', 'मंत्र और पूजा'), effect: bi('Permanent solution; Vishnu\'s grace on the giver.', 'स्थायी समाधान; देने वाले पर विष्णु कृपा।') },
  rajas: { label: bi('Rajas', 'रजस'), family: bi('Daan and karma (action, seva)', 'दान और कर्म (सेवा)'), effect: bi('Temporary relief.', 'अस्थायी राहत।') },
  tamas: { label: bi('Tamas', 'तमस'), family: bi('Tantra / aggressive remedies — avoid', 'तंत्र / आक्रामक उपाय — बचें'), effect: bi('Increases bad karma; Rudra punishes the giver.', 'पाप बढ़ाता है; देने वाले को रुद्र दंड देते हैं।') },
}

/** Sign guna: movable rajas, fixed tamas, dual sattva. */
export const SIGN_GUNA = (rashi: number): Guna => (rashi % 3 === 1 ? 'rajas' : rashi % 3 === 2 ? 'tamas' : 'sattva')

/** Sign element: 1-5-9 fire, 2-6-10 earth, 3-7-11 air, 4-8-12 water. */
export const SIGN_ELEMENT = (rashi: number): Exclude<Element, 'ether'> =>
  (['fire', 'earth', 'air', 'water'] as const)[(rashi - 1) % 4]!

export const ELEMENT_KB: Record<Element, { label: Bi; beej: Bi; tools: Bi }> = {
  earth: { label: bi('Earth (Prithvi)', 'पृथ्वी'), beej: bi('Lam', 'लं'), tools: bi('Grounding practices, tree service', 'ग्राउंडिंग अभ्यास, वृक्ष सेवा') },
  water: { label: bi('Water (Jal)', 'जल'), beej: bi('Vam', 'वं'), tools: bi('Abhishek, jal arghya', 'अभिषेक, जल अर्घ्य') },
  fire: { label: bi('Fire (Agni)', 'अग्नि'), beej: bi('Ram', 'रं'), tools: bi('Deepak, havan, agnihotra', 'दीपक, हवन, अग्निहोत्र') },
  air: { label: bi('Air (Vayu)', 'वायु'), beej: bi('Yam', 'यं'), tools: bi('Pranayama, breath practices', 'प्राणायाम, श्वास अभ्यास') },
  ether: { label: bi('Ether (Akash)', 'आकाश'), beej: bi('Ham', 'हं'), tools: bi('Mantra, sound, silence', 'मंत्र, ध्वनि, मौन') },
}

export const BEEJ_MEANINGS: { beej: Bi; meaning: Bi }[] = [
  { beej: bi('Hreem', 'ह्रीं'), meaning: bi('Mahamaya, Bhuvaneshwari — active, awakened Shakti of the heart (Anahata)', 'महामाया, भुवनेश्वरी — हृदय (अनाहत) की जागृत शक्ति') },
  { beej: bi('Shreem', 'श्रीं'), meaning: bi('Lakshmi — prosperity, attraction', 'लक्ष्मी — समृद्धि, आकर्षण') },
  { beej: bi('Kleem', 'क्लीं'), meaning: bi('Krishna, Kamadeva — attraction', 'कृष्ण, कामदेव — आकर्षण') },
  { beej: bi('Aim', 'ऐं'), meaning: bi('Saraswati — knowledge', 'सरस्वती — ज्ञान') },
  { beej: bi('Dum', 'दुं'), meaning: bi('Durga — protection', 'दुर्गा — रक्षा') },
  { beej: bi('Gam', 'गं'), meaning: bi('Ganapati — remover of obstacles', 'गणपति — विघ्ननाशक') },
  { beej: bi('Hum', 'हुं'), meaning: bi('Rudra, Agni — dissolution', 'रुद्र, अग्नि — संहार') },
  { beej: bi('Phat', 'फट्'), meaning: bi('Cutting; protection from excess energy', 'छेदन; अतिरिक्त ऊर्जा से रक्षा') },
  { beej: bi('Kreem', 'क्रीं'), meaning: bi('Kali, Kala — breaks realised past karma', 'काली, काल — पहचाने हुए बुरे कर्मों का भंग') },
  { beej: bi('Haum', 'हौं'), meaning: bi('Shiva, Sadashiva', 'शिव, सदाशिव') },
  { beej: bi('Glaum', 'ग्लौं'), meaning: bi('Tantric Ganesha', 'तांत्रिक गणेश') },
]

// ── Directions (Dikpalas) ────────────────────────────────────

export const DIRECTION_KB: Record<DirectionId, { label: Bi; dikpala: Bi; use: Bi }> = {
  E: { label: bi('East (Purva)', 'पूर्व'), dikpala: bi('Indra', 'इंद्र'), use: bi('New beginnings, career, authority, recognition — Sun and Jupiter', 'नई शुरुआत, करियर, अधिकार, पहचान — सूर्य और गुरु') },
  SE: { label: bi('South-East (Agneya)', 'आग्नेय'), dikpala: bi('Agni', 'अग्नि'), use: bi('Deep-daan, agnihotra, havan', 'दीपदान, अग्निहोत्र, हवन') },
  S: { label: bi('South (Dakshina)', 'दक्षिण'), dikpala: bi('Yama (niyam — discipline, law)', 'यम (नियम — अनुशासन, विधान)'), use: bi('Saturn, Mars, Rahu, Ketu — only with behavioural reform', 'शनि, मंगल, राहु, केतु — केवल व्यवहार सुधार के साथ') },
  SW: { label: bi('South-West (Nairitya)', 'नैऋत्य'), dikpala: bi('Nirriti', 'निऋति'), use: bi('Karmic waste — never do the main puja facing here', 'कार्मिक अवशेष — मुख्य पूजा इस ओर कभी नहीं') },
  W: { label: bi('West (Paschim)', 'पश्चिम'), dikpala: bi('Varuna', 'वरुण'), use: bi('Moon and Venus, abhishek, evening remedies', 'चंद्र और शुक्र, अभिषेक, सायंकालीन उपाय') },
  NW: { label: bi('North-West (Vayavya)', 'वायव्य'), dikpala: bi('Vayu', 'वायु'), use: bi('Movement, communication, breathing — Saturn, Rahu', 'गति, संचार, श्वास — शनि, राहु') },
  N: { label: bi('North (Uttar)', 'उत्तर'), dikpala: bi('Kubera (keeper of the divine treasury)', 'कुबेर (देव कोष के रक्षक)'), use: bi('Finance, Mercury, Jupiter', 'धन, बुध, गुरु') },
  NE: { label: bi('North-East (Ishaan)', 'ईशान'), dikpala: bi('Shiva', 'शिव'), use: bi('Best for all puja and meditation — where earth meets sky', 'हर पूजा और ध्यान के लिए श्रेष्ठ — धरती और आकाश का मिलन'),
  },
  UP: { label: bi('Up (Urdhva)', 'ऊर्ध्व'), dikpala: bi('Brahma', 'ब्रह्मा'), use: bi('Established in havan', 'हवन में स्थापित') },
  DOWN: { label: bi('Down (Adho)', 'अधो'), dikpala: bi('Ananta (Shesha)', 'अनंत (शेष)'), use: bi('Established in havan', 'हवन में स्थापित') },
}

// ── Sankat-mochan forms by afflicting planet ─────────────────

export const SANKAT_FORMS: Record<RemedyGraha, Bi> = {
  Su: bi('Rudra (Rudrabhishek)', 'रुद्र (रुद्राभिषेक)'),
  Mo: bi('Durga (Shukla) / Kali (Krishna)', 'दुर्गा (शुक्ल) / काली (कृष्ण)'),
  Ma: bi('Narasimha / Hanuman', 'नरसिंह / हनुमान'),
  Me: bi('Vishnu', 'विष्णु'),
  Ju: bi('Indra / Shiva', 'इंद्र / शिव'),
  Ve: bi('Shachi (Indrani) / Lakshmi', 'शची (इंद्राणी) / लक्ष्मी'),
  Sa: bi('Shiva / Kala Bhairava / Hanuman', 'शिव / काल भैरव / हनुमान'),
  Ra: bi('Hanuman / Bhairava / Durga / Naga devata', 'हनुमान / भैरव / दुर्गा / नाग देवता'),
  Ke: bi('Ganesha / Varaha / Narasimha', 'गणेश / वराह / नरसिंह'),
}

// ── Aries (Mesha) micro-analysis: Vaishakha ensemble ─────────

export type AriesElementId = 'aryaman' | 'pulaha' | 'punjikasthali' | 'kacchanira' | 'urjaa' | 'praheti' | 'narada'

export interface AriesElementKb {
  id: AriesElementId
  role: Bi
  name: Bi
  represents: Bi
  disturbed: Bi
  remedy: Bi
  /** Planets whose significations wake this element first (inferred focus). */
  planets: (RemedyGraha | 'Lagna')[]
}

export const ARIES_KB: AriesElementKb[] = [
  {
    id: 'aryaman', role: bi('Aditya', 'आदित्य'), name: bi('Aryaman', 'अर्यमा'),
    represents: bi('Social dharma, marriage vows, hospitality, commitments, lineage, guru–shishya, father.', 'सामाजिक धर्म, विवाह वचन, अतिथि सत्कार, प्रतिबद्धता, वंश, गुरु-शिष्य, पिता।'),
    disturbed: bi('Broken promises, poor hospitality, family separation, distance from father, damaged reputation.', 'टूटे वचन, अतिथि सत्कार में कमी, परिवार से अलगाव, पिता से दूरी, प्रतिष्ठा हानि।'),
    remedy: bi('Honour the father, keep promises, welcome guests, keep family traditions under pressure. Not Surya puja.', 'पिता का सम्मान, वचन पालन, अतिथि सत्कार, दबाव में भी कुल परंपरा। सूर्य पूजा नहीं।'),
    planets: ['Su', 'Ve'],
  },
  {
    id: 'pulaha', role: bi('Rishi', 'ऋषि'), name: bi('Pulaha', 'पुलह'),
    represents: bi('Tapas, silent slow growth like a tree, ashrams, herbs.', 'तप, वृक्ष जैसी मौन धीमी वृद्धि, आश्रम, औषधियां।'),
    disturbed: bi('Ready to fight everyone, no discipline, no patience for slow growth.', 'हर किसी से लड़ने को तैयार, अनुशासन नहीं, धीमी वृद्धि का धैर्य नहीं।'),
    remedy: bi('Tree plantation and care, gochar-bhoomi / fodder, ashram seva, Ayurveda, Brahma muhurta routine.', 'वृक्षारोपण और देखभाल, गोचर भूमि / चारा, आश्रम सेवा, आयुर्वेद, ब्रह्म मुहूर्त दिनचर्या।'),
    planets: ['Sa', 'Ju'],
  },
  {
    id: 'punjikasthali', role: bi('Apsara', 'अप्सरा'), name: bi('Punjikasthali (Anjana)', 'पुंजिकस्थली (अंजना)'),
    represents: bi('Bala, prana, willpower — sleeping powers channelled positively. Mother of Hanuman.', 'बल, प्राण, इच्छाशक्ति — सोई शक्तियों का सकारात्मक प्रवाह। हनुमान जी की माता।'),
    disturbed: bi('Fear, weakness, collapse of confidence and courage.', 'भय, दुर्बलता, आत्मविश्वास और साहस का टूटना।'),
    remedy: bi('Hanuman upasana / darshan — instant, when Sun, Mars and Lagna are weak in Aries.', 'हनुमान उपासना / दर्शन — मेष में सूर्य, मंगल, लग्न कमजोर हों तो तुरंत फल।'),
    planets: ['Ma'],
  },
  {
    id: 'kacchanira', role: bi('Naga', 'नाग'), name: bi('Kacchanira', 'कच्छनीर'),
    represents: bi('Kundalini and prana shakti rising from Muladhara to the head.', 'मूलाधार से शीश तक उठती कुंडलिनी और प्राण शक्ति।'),
    disturbed: bi('Pranic weakness; health issues in Sun dasha with Sun in Aries.', 'प्राण दुर्बलता; मेष के सूर्य की दशा में स्वास्थ्य समस्या।'),
    remedy: bi('Naga pujan; pranayama.', 'नाग पूजन; प्राणायाम।'),
    planets: ['Ke', 'Lagna'],
  },
  {
    id: 'urjaa', role: bi('Yaksha', 'यक्ष'), name: bi('Urjaa', 'ऊर्जा'),
    represents: bi('Fuel of the fire: aura, tejas, food energy, the capacity to carry one\'s life.', 'अग्नि का ईंधन: आभामंडल, तेज, अन्न शक्ति, जीवन धारण क्षमता।'),
    disturbed: bi('"I cannot carry this life" — survival instinct weakens.', '"मैं यह जीवन ढो नहीं पा रहा" — जीवन रक्षा वृत्ति कमजोर।'),
    remedy: bi('Cow milk, cow ghee, yajna with cow ghee, anna-daan, sattvic food.', 'गाय का दूध, गाय का घी, गौघृत से यज्ञ, अन्नदान, सात्विक आहार।'),
    planets: ['Lagna', 'Mo'],
  },
  {
    id: 'praheti', role: bi('Rakshasa (shadow)', 'राक्षस (छाया)'), name: bi('Praheti', 'प्रहेति'),
    represents: bi('Shadow of Aries: ego, aggression, violence, misuse of authority, adharma.', 'मेष की छाया: अहंकार, आक्रामकता, हिंसा, अधिकार का दुरुपयोग, अधर्म।'),
    disturbed: bi('Only Praheti runs the show — anger, ego, power misuse.', 'केवल प्रहेति हावी — क्रोध, अहंकार, शक्ति का दुरुपयोग।'),
    remedy: bi('Never worshipped. Balance by awakening Aryaman (Vedic remedy only) and inner work on anger.', 'इसकी पूजा कभी नहीं। अर्यमा जगाकर संतुलन (केवल वैदिक उपाय) और क्रोध पर आंतरिक कार्य।'),
    planets: ['Ra', 'Ma', 'Su'],
  },
  {
    id: 'narada', role: bi('Gandharva', 'गंधर्व'), name: bi('Narada', 'नारद'),
    represents: bi('Bhakti, the divine spark within, music and sound frequency, a positive mind.', 'भक्ति, भीतर की दिव्य चेतना, संगीत और ध्वनि आवृत्ति, सकारात्मक मन।'),
    disturbed: bi('Negative, meaningless, restless mind; ill intentions.', 'नकारात्मक, अर्थहीन, बेचैन मन; दुर्भावना।'),
    remedy: bi('Kirtan, bhajan, Vishnu naam japa (Narayana), satsang, devotional music.', 'कीर्तन, भजन, विष्णु नाम जप (नारायण), सत्संग, भक्ति संगीत।'),
    planets: ['Mo', 'Me', 'Ve'],
  },
]

// ── Reference: principles, checklist, timing, vargas ─────────

export const PRE_REMEDY_QUESTIONS: Bi[] = [
  bi('Which planet is afflicted right now?', 'इस समय कौन सा ग्रह पीड़ित है?'),
  bi('Who is the devata of that planet?', 'उस ग्रह के देवता कौन हैं?'),
  bi('What is that devata\'s function?', 'उस देवता का कार्य क्या है?'),
  bi('Is the problem the planet itself, or one of its functions?', 'समस्या ग्रह में है या उसके किसी कार्य में?'),
  bi('What form should the remedy take — mantra, behaviour, daan, yajna or a psychological change?', 'उपाय का रूप क्या हो — मंत्र, व्यवहार, दान, यज्ञ या मानसिक बदलाव?'),
]

export const REMEDY_LEVELS: { id: 'graha' | 'devata' | 'avatar'; label: Bi; works: Bi }[] = [
  { id: 'graha', label: bi('Planet (graha)', 'ग्रह'), works: bi('Physical / material problems', 'शारीरिक / भौतिक समस्याएं') },
  { id: 'devata', label: bi('Devata', 'देवता'), works: bi('Psychological / emotional problems', 'मानसिक / भावनात्मक समस्याएं') },
  { id: 'avatar', label: bi('Avatar', 'अवतार'), works: bi('Karmic root causes', 'कार्मिक मूल कारण') },
]

export const PRINCIPLES: Bi[] = [
  bi('Astrology balances life; it cannot change fate — only direction, intensity and probability.', 'ज्योतिष जीवन को संतुलित करता है; भाग्य नहीं बदलता — केवल दिशा, तीव्रता और संभावना।'),
  bi('A remedy without activation (dasha, transit, nakshatra) is zero.', 'सक्रियता (दशा, गोचर, नक्षत्र) के बिना उपाय शून्य है।'),
  bi('Wrong devata = reverse effect. Wrong guna = the problem worsens.', 'गलत देवता = उल्टा प्रभाव। गलत गुण = समस्या बढ़ती है।'),
  bi('Faith + correct devata + correct timing + right intention. One missing and the remedy fails.', 'श्रद्धा + सही देवता + सही समय + सही संकल्प। एक भी चूके तो उपाय विफल।'),
  bi('The strongest remedy is behavioural / karmic correction.', 'सबसे शक्तिशाली उपाय व्यवहार / कार्मिक सुधार है।'),
  bi('This life\'s karma cannot be cut — delayed, it returns doubled. Past-life karma can be reduced.', 'इस जन्म के कर्म कटते नहीं — टालने पर दुगने लौटते हैं। पूर्व जन्म के कर्म कुछ घटते हैं।'),
  bi('Gems are not Vedic; they filter a planet\'s frequency and help mainly in health.', 'रत्न वैदिक नहीं; वे ग्रह की आवृत्ति छानते हैं और मुख्यतः स्वास्थ्य में सहायक हैं।'),
  bi('Astrology never replaces medicine.', 'ज्योतिष कभी दवा का विकल्प नहीं।'),
  bi('Too many remedies have side effects; doing all nine planets creates energy conflict.', 'अधिक उपायों के दुष्प्रभाव होते हैं; नौ के नौ ग्रहों के उपाय ऊर्जा टकराव बनाते हैं।'),
  bi('Never give a tamasic remedy unless absolutely required. A wrong remedy damages the astrologer\'s own karma, usually within 90–100 days.', 'अत्यावश्यक न हो तो तामसिक उपाय कभी नहीं। गलत उपाय ज्योतिषी के अपने कर्म बिगाड़ता है, प्रायः 90–100 दिन में।'),
  bi('Consistency: at least 90 days; a vrata follows Vedic time (sunrise), not the midnight clock.', 'निरंतरता: कम से कम 90 दिन; व्रत वैदिक समय (सूर्योदय) से, आधी रात की घड़ी से नहीं।'),
  bi('Muhurta + mantra is the most powerful pairing — about ten times the effect, if the dasha is active.', 'मुहूर्त + मंत्र सबसे शक्तिशाली जोड़ी — दशा सक्रिय हो तो लगभग दस गुना प्रभाव।'),
  bi('Without sankalpa nothing completes: the person does at least one mala a day themselves (mental japa if they cannot speak it) rather than paying someone to do it.', 'संकल्प के बिना कोई काम पूरा नहीं: व्यक्ति स्वयं रोज कम से कम एक माला करे (बोल न सके तो मानसिक जप), किसी और से न करवाए।'),
  bi('Planet → its devata → that devata\'s mantra. A fixed formula per planet (Shani → Shani mantra, peepal, Chalisa) ignores the chart.', 'ग्रह → उसका देवता → उस देवता का मंत्र। हर ग्रह का बंधा फार्मूला (शनि → शनि मंत्र, पीपल, चालीसा) कुंडली की अनदेखी है।'),
  bi('Vanaspati (plant) remedies are very strong, but only if the person nurtures the plant themselves; results take 2–4 years.', 'वनस्पति उपाय बहुत शक्तिशाली हैं, पर तभी जब व्यक्ति पौधे को स्वयं पाले; फल 2–4 वर्ष में आते हैं।'),
  bi('Om is A-U-M (creation, sustenance, dissolution); without all three sounds it does not balance.', 'ॐ अ-उ-म है (सृष्टि, पालन, संहार); तीनों ध्वनियों के बिना संतुलन नहीं बनता।'),
  bi('A sattvic remedy gives a permanent solution, a rajasic one temporary relief, a tamasic one adds to bad karma.', 'सात्विक उपाय स्थायी समाधान देता है, राजसिक अस्थायी राहत, तामसिक बुरे कर्म बढ़ाता है।'),
]

// ── The 12 Adityas: the Sun's form changes every solar month ─
// Vishnu Purana 2.10 order, keyed to the sidereal sign the Sun is in
// (Sun in Mesha = solar Vaishakha = Aryaman, as taught in class).
export const ADITYAS: { name: Bi; month: Bi }[] = [
  { name: bi('Aryaman', 'अर्यमा'), month: bi('Vaishakha', 'वैशाख') },
  { name: bi('Mitra', 'मित्र'), month: bi('Jyeshtha', 'ज्येष्ठ') },
  { name: bi('Varuna', 'वरुण'), month: bi('Ashadha', 'आषाढ़') },
  { name: bi('Indra', 'इंद्र'), month: bi('Shravana', 'श्रावण') },
  { name: bi('Vivasvan', 'विवस्वान'), month: bi('Bhadrapada', 'भाद्रपद') },
  { name: bi('Pushan', 'पूषा'), month: bi('Ashvin', 'आश्विन') },
  { name: bi('Parjanya', 'पर्जन्य'), month: bi('Kartika', 'कार्तिक') },
  { name: bi('Amshu', 'अंशु'), month: bi('Margashirsha', 'मार्गशीर्ष') },
  { name: bi('Bhaga', 'भग'), month: bi('Pausha', 'पौष') },
  { name: bi('Tvashta', 'त्वष्टा'), month: bi('Magha', 'माघ') },
  { name: bi('Vishnu', 'विष्णु'), month: bi('Phalguna', 'फाल्गुन') },
  { name: bi('Dhata', 'धाता'), month: bi('Chaitra', 'चैत्र') },
]

// ── Belpatra (bilva) rules for Shiva abhishek ──
export const BELPATRA_RULES: Bi[] = [
  bi('Anyone in the household may offer water on the Shivling, any number of times — more is more auspicious.', 'घर का कोई भी सदस्य शिवलिंग पर जल चढ़ा सकता है, कितनी भी बार — जितना अधिक उतना शुभ।'),
  bi('Pluck after bathing, between sunrise and noon; never at night.', 'स्नान के बाद, सूर्योदय से दोपहर तक तोड़ें; रात में कभी नहीं।'),
  bi('Do not pluck on Monday, Chaturthi, Ashtami, Navami, Chaturdashi, Pradosh (Trayodashi), Amavasya or Sankranti — pluck a day before.', 'सोमवार, चतुर्थी, अष्टमी, नवमी, चतुर्दशी, प्रदोष (त्रयोदशी), अमावस्या या संक्रांति को न तोड़ें — एक दिन पहले तोड़ लें।'),
  bi('Before plucking, ask the tree\'s permission and forgiveness: the leaves are for Shiva\'s worship.', 'तोड़ने से पहले वृक्ष से अनुमति और क्षमा मांगें: पत्ते शिव पूजा के लिए हैं।'),
  bi('The three lobes are the three gunas and Shiva\'s three eyes; one bilva offered removes the sins of three births.', 'तीन पत्तियां तीन गुण और शिव के तीन नेत्र हैं; एक बिल्व अर्पण तीन जन्मों के पाप हरता है।'),
  bi('An offered belpatra can be taken back, washed and offered again — it does not become nirmalya.', 'चढ़ाया बेलपत्र उतारकर, धोकर फिर चढ़ाया जा सकता है — वह निर्माल्य नहीं होता।'),
]

// ── Sources the teacher drew from, and how to verify a rule ──
export const SOURCES: Bi[] = [
  bi('Valmiki Ramayana (the original, not Ramcharitmanas) — original stories, Ashvamedha, bali traditions', 'वाल्मीकि रामायण (मूल, रामचरितमानस नहीं) — मूल कथाएं, अश्वमेध, बलि परंपरा'),
  bi('Agni Purana', 'अग्नि पुराण'),
  bi('Brahmanda Purana (both volumes) — the complete Shri Vidya', 'ब्रह्मांड पुराण (दोनों खंड) — पूरी श्री विद्या'),
  bi('Rig Veda — health mantras (kidney, liver, heart, eyes, bones, muscles, intestine)', 'ऋग्वेद — स्वास्थ्य मंत्र (गुर्दा, यकृत, हृदय, आंख, हड्डी, मांसपेशी, आंत)'),
  bi('Yajur Veda — sacrifice procedures and mantras for specific purposes', 'यजुर्वेद — यज्ञ विधि और विशेष उद्देश्यों के मंत्र'),
  bi('Shankaracharya\'s works — many remedies come from here; Vivekachudamani for shaktipat (only a sadguru can give it)', 'शंकराचार्य के ग्रंथ — अनेक उपाय यहीं से; शक्तिपात के लिए विवेकचूड़ामणि (केवल सद्गुरु दे सकते हैं)'),
  bi('Vashishtha Samhita — Vashishtha teaching Rama how shaktipat happens', 'वशिष्ठ संहिता — वशिष्ठ राम को शक्तिपात समझाते हैं'),
  bi('Rudrayamala Tantra — the Bhairava Tantra is part of it; rini–dhani chakra', 'रुद्रयामल तंत्र — भैरव तंत्र इसी का भाग; ऋणी–धनी चक्र'),
  bi('Mantreshwar\'s Phaladeepika — the strongest planet and its upasana', 'मंत्रेश्वर की फलदीपिका — सबसे बलवान ग्रह और उसकी उपासना'),
  bi('Ramcharitmanas — extensive, layered remedies', 'रामचरितमानस — व्यापक, परतदार उपाय'),
  bi('Durga Saptashati — problem-wise mantras at the back; they need the samputa method', 'दुर्गा सप्तशती — पीछे समस्यानुसार मंत्र; संपुट विधि चाहिए'),
  bi('Vishnu Purana (with the Matsya Purana: Vishnu\'s Pauranic Gayatri)', 'विष्णु पुराण (मत्स्य पुराण के साथ: विष्णु की पौराणिक गायत्री)'),
  bi('Bhagavata Purana', 'भागवत पुराण'),
  bi('Narada Samhita', 'नारद संहिता'),
  bi('Shiva Purana', 'शिव पुराण'),
  bi('Matsya Purana', 'मत्स्य पुराण'),
  bi('Narada Pancharatra', 'नारद पांचरात्र'),
  bi('Narada Bhakti Sutras', 'नारद भक्ति सूत्र'),
]
export const VERIFY_METHOD: Bi = bi(
  'Verify every rule on real charts (e.g. 10 charts from each of 11 people = 110). If one point fails in one chart, the rule has failed.',
  'हर नियम असली कुंडलियों पर जांचें (जैसे 11 लोगों से 10-10 = 110 कुंडलियां)। एक भी कुंडली में एक भी बिंदु न मिले तो नियम विफल।',
)


export const REMEDY_OBJECTIVES: Bi[] = [
  bi('Re-establish the person (put life back on track)', 'व्यक्ति को पुनः स्थापित करना (जीवन को पटरी पर लाना)'),
  bi('Change the track', 'दिशा बदलना'),
  bi('Transform', 'रूपांतरण'),
]

export const YUGA_TIMING: { time: Bi; yuga: Bi; sign: Bi }[] = [
  { time: bi('6 AM', 'प्रातः 6 बजे'), yuga: bi('Satya yuga', 'सत्य युग'), sign: bi('Aries', 'मेष') },
  { time: bi('Noon', 'दोपहर 12 बजे'), yuga: bi('Treta yuga', 'त्रेता युग'), sign: bi('Cancer', 'कर्क') },
  { time: bi('6 PM', 'सायं 6 बजे'), yuga: bi('Dwapara yuga', 'द्वापर युग'), sign: bi('Libra', 'तुला') },
  { time: bi('Midnight', 'मध्यरात्रि'), yuga: bi('Kali yuga', 'कलि युग'), sign: bi('Capricorn', 'मकर') },
]

export const VARGA_LAYERS: { range: string; label: Bi }[] = [
  { range: 'D1–D12', label: bi('Physical', 'भौतिक') },
  { range: 'D13–D24', label: bi('Conscious', 'चेतन') },
  { range: 'D25–D36', label: bi('Subconscious', 'अवचेतन') },
  { range: 'D37–D48', label: bi('Superconscious', 'अतिचेतन') },
  { range: 'D49–D60', label: bi('Highest layer', 'सर्वोच्च स्तर') },
]
