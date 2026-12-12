// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/deities.ts
//  Deity identification from the class: the SIGN gives the spiritual
//  field (domain), the PLANET in it gives the FORM (swarupa) of the deity.
//  Only the sign × planet pairs taught in class are listed; any other
//  pair is derived from the domain plus the planet's quality and is
//  marked as derived. Pure data, server only.
// ─────────────────────────────────────────────────────────────

import { bi, type Bi, type RemedyGraha } from '@/lib/engine/remedyWorkbench/knowledge'

export interface SignDomainKb {
  /** Spiritual field of the sign. */
  domain: Bi
  /** Default (plain) deities of the field. */
  deities: Bi
  /** False when the class only summarised the sign (Libra, Sagittarius, Capricorn). */
  taught: boolean
}

/** Index 0 = Aries … 11 = Pisces. */
export const SIGN_DOMAINS: SignDomainKb[] = [
  {
    domain: bi('Dharma raksha — courage, justice, standing up against injustice done to others', 'धर्म रक्षा — साहस, न्याय, दूसरों के साथ हो रहे अन्याय के विरुद्ध खड़े होना'),
    deities: bi('Narasimha, Kartikeya, Virabhadra, Chandi form of Durga — fierce forms, not soumya', 'नरसिंह, कार्तिकेय, वीरभद्र, दुर्गा का चंडी रूप — उग्र रूप, सौम्य नहीं'),
    taught: true,
  },
  {
    domain: bi('Sri — beauty, abundance, devotion through beauty', 'श्री — सौंदर्य, समृद्धि, सौंदर्य से भक्ति'),
    deities: bi('Lakshmi, Lakshmi Narayan, Annapurna, Mahalakshmi', 'लक्ष्मी, लक्ष्मी नारायण, अन्नपूर्णा, महालक्ष्मी'),
    taught: true,
  },
  {
    domain: bi('Knowledge — Veda, mantra, shastra, speech; study itself is the spiritual karma', 'ज्ञान — वेद, मंत्र, शास्त्र, वाणी; पढ़ना ही आध्यात्मिक कर्म'),
    deities: bi('Hayagriva, Saraswati, Ganesha; Vedavyasa by default', 'हयग्रीव, सरस्वती, गणेश; वेदव्यास स्वतः'),
    taught: true,
  },
  {
    domain: bi('Nurturance — giving wisdom and care, devotion through the mother\'s heart', 'पोषण — ज्ञान और स्नेह देना, माँ के हृदय से भक्ति'),
    deities: bi('Gauri, Parvati, Yashoda, Bal Krishna, Ganga', 'गौरी, पार्वती, यशोदा, बाल कृष्ण, गंगा'),
    taught: true,
  },
  {
    domain: bi('Raj dharma — inner aura, truth, authority and leadership', 'राज धर्म — आंतरिक आभा, सत्य, अधिकार और नेतृत्व'),
    deities: bi('Rama, Surya Narayan, Aditya, royal (rajasi) form of Vishnu', 'राम, सूर्य नारायण, आदित्य, विष्णु का राजसी रूप'),
    taught: true,
  },
  {
    domain: bi('Purity, seva, healing, order, viveka and tapa', 'शुद्धि, सेवा, उपचार, व्यवस्था, विवेक और तप'),
    deities: bi('Parvati, Kumari / Kanya puja, Navadurga, Dhanvantari, Saraswati, Ganesha', 'पार्वती, कुमारी / कन्या पूजा, नवदुर्गा, धन्वंतरि, सरस्वती, गणेश'),
    taught: true,
  },
  {
    domain: bi('Balance, harmony, beauty and partnership', 'संतुलन, सामंजस्य, सौंदर्य और साझेदारी'),
    deities: bi('Lalita (balanced form), Lakshmi', 'ललिता (संतुलित रूप), लक्ष्मी'),
    taught: false,
  },
  {
    domain: bi('Deep transformation — tapasya, the mysteries of death, kundalini, tantra, hidden knowledge', 'गहन रूपांतरण — तपस्या, मृत्यु के रहस्य, कुंडलिनी, तंत्र, गुप्त ज्ञान'),
    deities: bi('Mahakal, Kal Bhairava, Bhairava, Aghor Shiva, Mahadeva, Kundalini Shakti', 'महाकाल, काल भैरव, भैरव, अघोर शिव, महादेव, कुंडलिनी शक्ति'),
    taught: true,
  },
  {
    domain: bi('Dharma guidance — teaching and guiding people', 'धर्म मार्गदर्शन — सिखाना और लोगों को राह दिखाना'),
    deities: bi('Vishnu as Dharma Rakshak, guru-tradition deities', 'धर्म रक्षक विष्णु, गुरु परंपरा के देवता'),
    taught: false,
  },
  {
    domain: bi('Discipline, tapasya, structure and patient karma', 'अनुशासन, तपस्या, संरचना और धैर्यपूर्ण कर्म'),
    deities: bi('Austere Shiva, disciplined forms of Vishnu', 'तपस्वी शिव, विष्णु के अनुशासित रूप'),
    taught: false,
  },
  {
    domain: bi('Service of humanity — whether they want it or not, people\'s welfare happens through their hands', 'मानवता की सेवा — चाहे-अनचाहे इनके हाथों लोगों का कल्याण होता ही है'),
    deities: bi('Dattatreya, yogi Shiva, Hanuman in meditation, rishi traditions', 'दत्तात्रेय, योगी शिव, ध्यानस्थ हनुमान, ऋषि परंपरा'),
    taught: true,
  },
  {
    domain: bi('Vaishnava kshetra — moksha, devotion, surrender', 'वैष्णव क्षेत्र — मोक्ष, भक्ति, समर्पण'),
    deities: bi('Vishnu, Narayan, Rama, Krishna, Matsya', 'विष्णु, नारायण, राम, कृष्ण, मत्स्य'),
    taught: true,
  },
]

/** Sign (1–12) × planet forms exactly as taught. */
export const SIGN_PLANET_FORMS: Partial<Record<number, Partial<Record<RemedyGraha, Bi>>>> = {
  1: {
    Su: bi('Surya Narayan; Rama as the just king (raj dharma)', 'सूर्य नारायण; न्यायी राजा राम (राज धर्म)'),
    Mo: bi('Gauri — the courageous, nurturing aspect', 'गौरी — साहसी, पोषक पक्ष'),
    Ma: bi('Narasimha, Parashurama, Varaha', 'नरसिंह, परशुराम, वराह'),
    Ju: bi('Vishnu as Dharma Rakshak, Vamana', 'धर्म रक्षक विष्णु, वामन'),
    Ve: bi('Lalita (strategic form), Parvati, soumya Durga', 'ललिता (रणनीतिक रूप), पार्वती, सौम्य दुर्गा'),
    Sa: bi('Tapasvi warriors — Parashurama, Hanuman, Kartikeya', 'तपस्वी योद्धा — परशुराम, हनुमान, कार्तिकेय'),
    Ra: bi('Ugra Narasimha', 'उग्र नरसिंह'),
    Ke: bi('Kartikeya (yogi-warrior), Mahadeva as Virabhadra, Parashurama', 'कार्तिकेय (योगी-योद्धा), वीरभद्र रूप महादेव, परशुराम'),
  },
  2: {
    Mo: bi('Go-mata, Gauri', 'गौ माता, गौरी'),
    Ma: bi('Durga — the soumya, motherly form', 'दुर्गा — सौम्य, मातृ रूप'),
    Ju: bi('Mahalakshmi', 'महालक्ष्मी'),
    Ve: bi('Lalita Tripura Sundari, Lalita Sahasranama, Sri Vidya', 'ललिता त्रिपुर सुंदरी, ललिता सहस्रनाम, श्री विद्या'),
  },
  3: {
    Me: bi('Ganapati', 'गणपति'),
    Ju: bi('Hayagriva', 'हयग्रीव'),
    Ve: bi('Saraswati', 'सरस्वती'),
    Ke: bi('Neel Saraswati (Tara), Dakshinamurti', 'नील सरस्वती (तारा), दक्षिणामूर्ति'),
  },
  4: {
    Mo: bi('Laddoo Gopal, Nanda-Damodara', 'लड्डू गोपाल, नंद-दामोदर'),
    Ju: bi('Gauri', 'गौरी'),
    Ve: bi('Lalita — soumya form only', 'ललिता — केवल सौम्य रूप'),
  },
  5: {
    Ma: bi('Narasimha with Rama', 'नरसिंह के साथ राम'),
    Ju: bi('Rama with Vishnu', 'विष्णु के साथ राम'),
    Sa: bi('The yoga and tapasya path — patience', 'योग और तपस्या का मार्ग — धैर्य'),
  },
  6: {
    Mo: bi('Annapurna, Gauri, soumya Durga', 'अन्नपूर्णा, गौरी, सौम्य दुर्गा'),
    Ma: bi('Hanuman — seva form', 'हनुमान — सेवा रूप'),
    Me: bi('Ganesha with Hayagriva', 'हयग्रीव के साथ गणेश'),
    Ve: bi('Lalita, Durga, Tripura Sundari', 'ललिता, दुर्गा, त्रिपुर सुंदरी'),
    Sa: bi('Hanuman — sevak form', 'हनुमान — सेवक रूप'),
    Ra: bi('Chamunda', 'चामुंडा'),
  },
  8: {
    Mo: bi('Someshwara, Chandrashekhar — the cooling face inside a fierce sign', 'सोमेश्वर, चंद्रशेखर — उग्र राशि में शीतल रूप'),
    Ve: bi('Lalita Tripura Sundari, Kamakshi, Bhuvaneshwari', 'ललिता त्रिपुर सुंदरी, कामाक्षी, भुवनेश्वरी'),
    Ra: bi('Ugra forms — read only, never prescribe', 'उग्र रूप — केवल पढ़ें, कभी न दें'),
    Ke: bi('Tantric-tradition Ganapati, Dakshinamurti', 'तंत्र परंपरा के गणपति, दक्षिणामूर्ति'),
  },
  12: {
    Su: bi('Rama, Surya Narayan, Aditya Narayan', 'राम, सूर्य नारायण, आदित्य नारायण'),
    Mo: bi('Gopal Krishna, Laddoo Gopal, Nanda-Damodara', 'गोपाल कृष्ण, लड्डू गोपाल, नंद-दामोदर'),
    Ma: bi('Ugra Narasimha, Vishnu holding the Sudarshana, Parashurama', 'उग्र नरसिंह, सुदर्शनधारी विष्णु, परशुराम'),
    Me: bi('Hayagriva, Krishna, Narayan', 'हयग्रीव, कृष्ण, नारायण'),
    Ju: bi('Narayan, Vishnu, Satyanarayana, Krishna, Vamana — the clearest path', 'नारायण, विष्णु, सत्यनारायण, कृष्ण, वामन — सबसे स्पष्ट मार्ग'),
    Ve: bi('Lakshmi Narayan', 'लक्ष्मी नारायण'),
    Sa: bi('Tapasvi Vishnu — Badri Narayan, Jagannath, Shesha Narayan, yogi (Achyuta) Krishna, not royal Krishna', 'तपस्वी विष्णु — बद्री नारायण, जगन्नाथ, शेष नारायण, योगी (अच्युत) कृष्ण, राजसी कृष्ण नहीं'),
    Ra: bi('Varaha, Ugra Narasimha, Varahi Devi, Kali-rupa Vishnu, Sudarshana alone', 'वराह, उग्र नरसिंह, वाराही देवी, काली रूपी विष्णु, केवल सुदर्शन'),
    Ke: bi('Matsya, Kurma, Dattatreya, Ananta, Shesha-shayi Narayan (Virat Swarupa)', 'मत्स्य, कूर्म, दत्तात्रेय, अनंत, शेषशायी नारायण (विराट स्वरूप)'),
  },
}

/** How a planet shapes the form when the pair was not taught. */
export const PLANET_FORM_QUALITY: Record<RemedyGraha, Bi> = {
  Su: bi('royal, solar, raj-dharma form', 'राजसी, सौर, राज धर्म वाला रूप'),
  Mo: bi('gentle, motherly or child form', 'सौम्य, मातृ या बाल रूप'),
  Ma: bi('fierce protector, warrior form', 'उग्र रक्षक, योद्धा रूप'),
  Me: bi('knowledge and teaching form', 'ज्ञान और शिक्षा वाला रूप'),
  Ju: bi('full, clear, default form of the field', 'क्षेत्र का पूर्ण, स्पष्ट, मूल रूप'),
  Ve: bi('Sri, beauty, Devi form', 'श्री, सौंदर्य, देवी रूप'),
  Sa: bi('tapasvi, austere, seva form', 'तपस्वी, कठोर, सेवा रूप'),
  Ra: bi('ugra (fierce) form', 'उग्र रूप'),
  Ke: bi('yogi, moksha form', 'योगी, मोक्ष रूप'),
}

export const EMPTY_SIGN_NOTE: Bi = bi(
  'Empty: take the plain form of the field, then refine it by the aspects on the sign, where its lord sits and the lord\'s nakshatra.',
  'रिक्त: क्षेत्र का सामान्य रूप लें, फिर राशि पर दृष्टि, स्वामी कहां बैठा है और स्वामी के नक्षत्र से रूप तय करें।',
)

export const MULTI_PLANET_NOTE: Bi = bi(
  'Several planets: weigh graha bala first, then the tie to the Atmakaraka, aspects, the lagna connection and the sign lord\'s position.',
  'कई ग्रह: पहले ग्रह बल, फिर आत्मकारक से संबंध, दृष्टि, लग्न से संबंध और राशि स्वामी की स्थिति देखें।',
)

export const VENUS_KETU_SCORPIO: Bi = bi(
  'Venus with Ketu in Scorpio: the path leads to Lalita Tripura Sundari, Kamakshi, Bhuvaneshwari. Venus (the guru) is stronger than Ketu (the disciple) — keep away from ghora tantra; Mahakal, Dakshinamurti and tantric Ganapati temples are fine. Bhoga becomes yoga.',
  'वृश्चिक में शुक्र के साथ केतु: मार्ग ललिता त्रिपुर सुंदरी, कामाक्षी, भुवनेश्वरी तक जाता है। शुक्र (गुरु) केतु (शिष्य) से बलवान है — घोर तंत्र से दूर रहें; महाकाल, दक्षिणामूर्ति और तांत्रिक गणपति के मंदिर ठीक हैं। भोग से योग।',
)

// ── Deity levels (hierarchy taught in class) ──────────────────

export type DeityLevelId =
  | 'ishta' | 'atma' | 'dharma' | 'guru' | 'palan' | 'kula' | 'gram' | 'sthan'
  | 'upasya' | 'raksha' | 'dasha' | 'sankat' | 'janma'

export const DEITY_LEVEL_KB: Record<DeityLevelId, { label: Bi; how: Bi }> = {
  ishta: { label: bi('Ishta devata', 'इष्ट देवता'), how: bi('12th sign from Karakamsha (Atmakaraka in D9). Leads the soul to God and slowly wears the ego away; it does not solve worldly problems.', 'कारकांश (नवांश में आत्मकारक) से 12वीं राशि। आत्मा को ईश्वर तक ले जाते हैं और अहंकार धीरे-धीरे घिसते हैं; सांसारिक समस्याएं हल नहीं करते।') },
  atma: { label: bi('Atma devata', 'आत्म देवता'), how: bi('12th from the Atmakaraka\'s own sign in D1. Same purpose as the Ishta, but can be a different form.', 'D1 में आत्मकारक की राशि से 12वीं। इष्ट जैसा ही उद्देश्य, पर रूप अलग हो सकता है।') },
  dharma: { label: bi('Dharma devata', 'धर्म देवता'), how: bi('9th sign from Karakamsha. Brings life back on track — without it Ishta worship keeps breaking. Shows the path.', 'कारकांश से 9वीं राशि। जीवन को पटरी पर लाते हैं — इनके बिना इष्ट पूजा बार-बार टूटती है। मार्ग दिखाते हैं।') },
  guru: { label: bi('Guru devata', 'गुरु देवता'), how: bi('9th lord and the planets on the 9th. Teaches how to walk the path — a person, an enemy, a spouse, an illness, a book or silence.', 'नवमेश और 9वें भाव पर ग्रह। मार्ग पर चलना सिखाते हैं — कोई व्यक्ति, शत्रु, जीवनसाथी, रोग, पुस्तक या मौन।') },
  palan: { label: bi('Palan / Karma devata', 'पालन / कर्म देवता'), how: bi('10th house and its lord. Sustains you through your work — knowledge, business, service, farming or a job.', '10वां भाव और उसका स्वामी। कर्म से पालन — ज्ञान, व्यापार, सेवा, कृषि या नौकरी।') },
  kula: { label: bi('Kula devata', 'कुल देवता'), how: bi('Memory of the lineage — not readable from the chart. In immediate impact it stands above the Ishta. If unknown, keep the Panchayatan.', 'वंश की स्मृति — कुंडली से नहीं निकलते। तात्कालिक प्रभाव में इष्ट से ऊपर। अज्ञात हों तो पंचायतन रखें।') },
  gram: { label: bi('Grama devata', 'ग्राम देवता'), how: bi('Deity of the place you live (Ujjain → Mahakal, Kashi → Vishwanath, Puri → Jagannath). In cities, the oldest temple of the area.', 'जहां रहते हैं उस स्थान के देवता (उज्जैन → महाकाल, काशी → विश्वनाथ, पुरी → जगन्नाथ)। शहर में क्षेत्र का सबसे पुराना मंदिर।') },
  sthan: { label: bi('Sthana devata', 'स्थान देवता'), how: bi('Energy of the specific home or office (the vastu devas). Changes when you move.', 'विशेष घर या कार्यालय की ऊर्जा (वास्तु देवता)। स्थान बदलने पर बदलती है।') },
  upasya: { label: bi('Upasya devata', 'उपास्य देवता'), how: bi('5th house and 5th lord — the deity of daily worship and mantra.', '5वां भाव और पंचमेश — नित्य पूजा और मंत्र के देवता।') },
  raksha: { label: bi('Raksha devata', 'रक्षा देवता'), how: bi('6th and 8th houses — shield from enemies, obstacles and hidden dangers.', '6ठा और 8वां भाव — शत्रु, बाधा और छिपे संकट से रक्षा।') },
  dasha: { label: bi('Dasha devata', 'दशा देवता'), how: bi('Running Mahadasha lord, read through its sign and nakshatra — the deity this period needs.', 'चल रही महादशा का स्वामी, उसकी राशि और नक्षत्र से — इस समय जिस देवता की आवश्यकता।') },
  sankat: { label: bi('Sankat-mochan devata', 'संकट मोचन देवता'), how: bi('The form that pulls you out of the running trouble.', 'जो रूप चल रहे संकट से निकाले।') },
  janma: { label: bi('Janma devata', 'जन्म देवता'), how: bi('Deity of the birth nakshatra — the basic energy you were born with.', 'जन्म नक्षत्र के देवता — जिस मूल ऊर्जा के साथ जन्म हुआ।') },
}

/** Parabrahma → … → event, and the matrix order of the levels. */
export const DEITY_HIERARCHY: Bi[] = [
  bi('Parabrahma — the way to your own Ishwar', 'परब्रह्म — आपके ईश्वर तक का मार्ग'),
  bi('Devata — conscious intelligence (makes the policy)', 'देवता — चेतन बुद्धि (नीति बनाते हैं)'),
  bi('Graha — the execution force (what it does in its dasha)', 'ग्रह — क्रियान्वयन शक्ति (दशा में क्या करता है)'),
  bi('Rashi — field of experience', 'राशि — अनुभव का क्षेत्र'),
  bi('Bhava — the specific area of life', 'भाव — जीवन का विशेष क्षेत्र'),
  bi('Event', 'घटना'),
]
export const LEVEL_ORDER: Bi = bi(
  'Matrix: Parabrahma → Ishta → Dharma → Guru → Palan → Kula → Grama / Sthana (the physical, material end). Every problem sits inside these levels.',
  'मैट्रिक्स: परब्रह्म → इष्ट → धर्म → गुरु → पालन → कुल → ग्राम / स्थान (भौतिक छोर)। हर समस्या इन्हीं स्तरों के बीच है।',
)

// ── Panchayatan (when the Kula devata is unknown) ─────────────

export const PANCHAYATAN: { deity: Bi; element: Bi; form: Bi }[] = [
  { deity: bi('Shiva', 'शिव'), element: bi('Akasha (ether)', 'आकाश'), form: bi('Narmadeshwar Shivling', 'नर्मदेश्वर शिवलिंग') },
  { deity: bi('Vishnu', 'विष्णु'), element: bi('Jala (water)', 'जल'), form: bi('Shaligram (Gandaki)', 'शालिग्राम (गंडकी)') },
  { deity: bi('Devi', 'देवी'), element: bi('Prakriti (nature)', 'प्रकृति'), form: bi('Golden / amber shila', 'सुनहरी / अंबर शिला') },
  { deity: bi('Surya', 'सूर्य'), element: bi('Agni (fire)', 'अग्नि'), form: bi('Sphatik (crystal)', 'स्फटिक') },
  { deity: bi('Ganesha', 'गणेश'), element: bi('Prithvi (earth)', 'पृथ्वी'), form: bi('Red stone (Sonbhadra)', 'लाल पत्थर (सोनभद्र)') },
]

export const KULA_RULES: Bi[] = [
  bi('The Kula devata is always one of these five; no deity outside the Panchadeva is a Kula devata.', 'कुल देवता सदा इन्हीं पांच में से एक हैं; पंचदेव के बाहर कोई कुल देवता नहीं।'),
  bi('Put the Ishta in the centre of the Panchayatan and the other four around.', 'पंचायतन के बीच में इष्ट रखें, बाकी चार चारों ओर।'),
  bi('A formally installed Kula devata needs a house that is never locked, regular bhog and morning and evening puja. In a nuclear family keep a photo, do manasik puja and visit the temple.', 'विधिवत स्थापित कुल देवता के लिए घर कभी बंद न हो, नियमित भोग और सुबह-शाम पूजा चाहिए। एकल परिवार में फोटो रखें, मानसिक पूजा करें और मंदिर जाते रहें।'),
  bi('A daughter follows her father\'s Kula devata until marriage, then her husband\'s.', 'बेटी विवाह तक पिता के कुल देवता, फिर पति के कुल देवता मानती है।'),
  bi('If neither the Kula devata nor the Panchayatan is known, the family may formally adopt the oldest temple nearby.', 'न कुल देवता ज्ञात हों न पंचायतन, तो परिवार पास का सबसे पुराना मंदिर विधिवत अपना सकता है।'),
  bi('Abandoning the Kula devata weakens the lineage\'s merit; then no other puja gives its full result.', 'कुल देवता छोड़ने से वंश का पुण्य कमजोर होता है; फिर कोई और पूजा पूरा फल नहीं देती।'),
]

// ── Same deity, different swarupa by function ─────────────────

export const SWARUPAS: { deity: Bi; level: Bi; form: Bi }[] = [
  { deity: bi('Rama', 'राम'), level: bi('Ishta', 'इष्ट'), form: bi('Vanvasi Rama on the bhakti path', 'भक्ति मार्ग के वनवासी राम') },
  { deity: bi('Rama', 'राम'), level: bi('Dharma', 'धर्म'), form: bi('Rama ending the rakshasas', 'राक्षसों का अंत करते राम') },
  { deity: bi('Rama', 'राम'), level: bi('Palan', 'पालन'), form: bi('King Rama upholding raj dharma', 'राज धर्म का पालन करते राजा राम') },
  { deity: bi('Rama', 'राम'), level: bi('Guru', 'गुरु'), form: bi('Rama as Vasishtha\'s disciple', 'वसिष्ठ के शिष्य राम') },
  { deity: bi('Krishna', 'कृष्ण'), level: bi('Moon / Cancer', 'चंद्र / कर्क'), form: bi('Natkhat (playful) Krishna', 'नटखट कृष्ण') },
  { deity: bi('Krishna', 'कृष्ण'), level: bi('Venus', 'शुक्र'), form: bi('Mohana Krishna', 'मोहन कृष्ण') },
  { deity: bi('Krishna', 'कृष्ण'), level: bi('Saturn / Ketu', 'शनि / केतु'), form: bi('Yogi Krishna of the Gita', 'गीता के योगी कृष्ण') },
  { deity: bi('Krishna', 'कृष्ण'), level: bi('Mars', 'मंगल'), form: bi('Warrior Krishna at Kurukshetra', 'कुरुक्षेत्र के योद्धा कृष्ण') },
  { deity: bi('Krishna', 'कृष्ण'), level: bi('Sun / Leo', 'सूर्य / सिंह'), form: bi('Raja Krishna of Dwarka', 'द्वारका के राजा कृष्ण') },
]

// ── Guru channels ─────────────────────────────────────────────

export const GURU_CHANNELS: Partial<Record<RemedyGraha, Bi>> = {
  Ju: bi('Formal guru — acharya, scripture, school and university', 'औपचारिक गुरु — आचार्य, शास्त्र, विद्यालय और विश्वविद्यालय'),
  Ke: bi('Silence, meditation and tapasya — the guru of stillness', 'मौन, ध्यान और तपस्या — स्थिरता के गुरु'),
  Sa: bi('Teaches through suffering, hard work and karma', 'कष्ट, परिश्रम और कर्म से सिखाते हैं'),
  Ra: bi('Teaches through unforgettable experiences', 'कभी न भूलने वाले अनुभवों से सिखाते हैं'),
}

export const GURU_TEACHINGS: Bi[] = [
  bi('Gu = darkness (ignorance), Ru = its destroyer (Skanda Purana). Whatever destroys your ignorance is your guru.', 'गु = अंधकार (अज्ञान), रु = उसका नाश करने वाला (स्कंद पुराण)। जो आपका अज्ञान मिटाए वही गुरु।'),
  bi('Dharma devata shows the road; guru devata teaches how to walk it (Krishna was Arjuna\'s dharma guide, Drona his skill teacher).', 'धर्म देवता रास्ता दिखाते हैं; गुरु देवता चलना सिखाते हैं (कृष्ण अर्जुन के धर्म मार्गदर्शक, द्रोण कौशल गुरु)।'),
  bi('Strong dharma, weak guru: many gurus, none tells you which path or how. Weak dharma, strong guru: many teachers, the purpose stays unclear.', 'धर्म बलवान, गुरु कमजोर: अनेक गुरु, कोई नहीं बताता कौन सा मार्ग और कैसे। धर्म कमजोर, गुरु बलवान: अनेक शिक्षक, पर उद्देश्य अस्पष्ट।'),
  bi('No diksha taken? Take Shiva as Adi Guru — or Dattatreya, who carries Brahma, Vishnu and Mahesh and is accepted by every tradition.', 'दीक्षा नहीं ली? शिव को आदि गुरु मानें — या दत्तात्रेय को, जिनमें ब्रह्मा, विष्णु, महेश तीनों हैं और जिन्हें हर परंपरा मानती है।'),
]

// ── Gita 17.4: the guna of worship ────────────────────────────

export const WORSHIP_GUNAS: { guna: Bi; worship: Bi; use: Bi }[] = [
  { guna: bi('Sattvic', 'सात्विक'), worship: bi('Devas', 'देव'), use: bi('Permanent solution; the default for remedies', 'स्थायी समाधान; उपाय का सामान्य मार्ग') },
  { guna: bi('Rajasic', 'राजसिक'), worship: bi('Yakshas and rakshasas', 'यक्ष और राक्षस'), use: bi('Yaksha (Kubera) gives money and resources — business, job, promotion. Rakshasa is an intense force: right identification protects, wrong one destroys.', 'यक्ष (कुबेर) धन और साधन देते हैं — व्यापार, नौकरी, पदोन्नति। राक्षस तीव्र शक्ति: सही पहचान रक्षा करती है, गलत विनाश।') },
  { guna: bi('Tamasic', 'तामसिक'), worship: bi('Pretas and bhutas', 'प्रेत और भूत'), use: bi('Worship of unresolved consciousness — what chases you like a ghost. Avoid.', 'अनसुलझी चेतना की पूजा — जो भूत की तरह पीछा करे। बचें।') },
]

// ── Steps, purposes and rules from the class ──────────────────

export const REMEDY_STEPS: Bi[] = [
  bi('Identify the dasha planet behind the problem.', 'समस्या के पीछे का दशा ग्रह पहचानें।'),
  bi('Find its sign and nakshatra.', 'उसकी राशि और नक्षत्र देखें।'),
  bi('Take the field (domain deity) of that sign.', 'उस राशि का क्षेत्र (मूल देवता) लें।'),
  bi('Let the planet set the form of that deity.', 'ग्रह से उस देवता का रूप तय करें।'),
  bi('Check whether the energy is already disturbed by past random remedies or gems.', 'देखें कि पुराने अंधाधुंध उपायों या रत्नों से ऊर्जा पहले से बिगड़ी तो नहीं।'),
  bi('If disturbed, balance first.', 'बिगड़ी हो तो पहले संतुलन।'),
  bi('Give the targeted remedy with its niyamas.', 'लक्षित उपाय नियमों के साथ दें।'),
  bi('Warn that obstacles will come — do not stop.', 'बताएं कि बाधाएं आएंगी — रुकें नहीं।'),
  bi('Watch for the first small shifts.', 'पहले छोटे बदलावों पर ध्यान दें।'),
]

export const REMEDY_PURPOSES: Bi[] = [
  bi('Remove the suffering', 'कष्ट दूर करना'),
  bi('Or give the strength to bear it and reduce its intensity', 'या उसे सहने की शक्ति देना और तीव्रता घटाना'),
  bi('At the end of life, let the person leave the body in peace (e.g. touching grain that is then fed to birds) — only when the chart clearly shows recovery is not possible', 'जीवन के अंत में व्यक्ति शांति से शरीर छोड़े (जैसे अनाज छूकर पक्षियों को खिलाना) — केवल तब जब कुंडली स्पष्ट दिखाए कि ठीक होना संभव नहीं'),
]

export const DEITY_PRINCIPLES: Bi[] = [
  bi('No Veda, Purana or shastra says to worship the planet. Planets execute; you approach the devata behind them.', 'कोई वेद, पुराण या शास्त्र ग्रह की पूजा नहीं कहता। ग्रह क्रियान्वयन करते हैं; उनके पीछे के देवता के पास जाएं।'),
  bi('Fix only the event and the karma binding stays — the problem returns in a new form. Reach the deity level.', 'केवल घटना ठीक करें तो कर्म बंधन बना रहता है — समस्या नए रूप में लौटती है। देवता स्तर तक पहुंचें।'),
  bi('Several problems at once: find the one deity whose awakening covers all of them, not four separate remedies.', 'एक साथ कई समस्याएं: चार अलग उपाय नहीं, वह एक देवता खोजें जिसके जागने से सब सधें।'),
  bi('The sign gives the field, the planet gives the form. Never hand out a generic mantra (e.g. "Om Namo Narayanaya" for every Pisces).', 'राशि क्षेत्र देती है, ग्रह रूप। कभी सामान्य मंत्र न दें (जैसे हर मीन को "ॐ नमो नारायणाय")।'),
  bi('The image or murti matters — posture, weapons and mudra (e.g. Hanuman in dhyana, vajra or veer mudra, standing, panchmukhi or 11-mukhi).', 'छवि या मूर्ति मायने रखती है — मुद्रा, शस्त्र, आसन (जैसे हनुमान ध्यान, वज्र या वीर मुद्रा में, खड़े, पंचमुखी या एकादशमुखी)।'),
  bi('When unsure at the sign level, go to the nakshatra — it always confirms the sign.', 'राशि स्तर पर संशय हो तो नक्षत्र देखें — वह सदा राशि की पुष्टि करता है।'),
  bi('The mantra is 50%, shraddha the other 50% (Gita 17.3: as the faith, so the person). For a selfish goal the result comes only with niyama — give every mantra with its rules.', 'मंत्र 50%, श्रद्धा 50% (गीता 17.3: जैसी श्रद्धा वैसा व्यक्ति)। स्वार्थ के लक्ष्य में फल नियम से ही मिलता है — हर मंत्र नियमों के साथ दें।'),
  bi('Obstacles during a remedy are the best sign — the target is hit. Warn the person not to stop; a broken anushthan takes longer to restart.', 'उपाय के दौरान बाधा सबसे अच्छा संकेत है — निशाना सही लगा। व्यक्ति को रुकने से मना करें; खंडित अनुष्ठान फिर शुरू करने में अधिक समय लगता है।'),
  bi('Past random remedies or wrong gems: balance the energy first, then give the targeted remedy.', 'पहले के अंधाधुंध उपाय या गलत रत्न: पहले ऊर्जा संतुलित करें, फिर लक्षित उपाय दें।'),
  bi('Never give any of the 10 Mahavidya remedies to a client — it harms both the client and the astrologer. A Mahavidya signature is never a single planet.', 'किसी जातक को दस महाविद्याओं का उपाय कभी न दें — इससे जातक और ज्योतिषी दोनों की हानि। महाविद्या का संकेत कभी अकेला ग्रह नहीं होता।'),
  bi('Remedies need no expensive gems — correct identification, simple doable practice, niyama and dasha-appropriate timing.', 'उपाय के लिए महंगे रत्न नहीं चाहिए — सही पहचान, सरल करने योग्य साधना, नियम और दशा अनुसार समय।'),
]

export const SITUATIONAL_REMEDIES: Bi[] = [
  bi('11 parikramas at a Hanuman temple', 'हनुमान मंदिर में 11 परिक्रमा'),
  bi('A coconut with dakshina at the temple', 'मंदिर में दक्षिणा के साथ नारियल'),
  bi('A visit to a Shiva temple', 'शिव मंदिर दर्शन'),
  bi('A temple facing the planet\'s direction (south-facing, east-facing …)', 'ग्रह की दिशा वाला मंदिर (दक्षिणमुखी, पूर्वमुखी …)'),
  bi('Feeding birds or animals chosen by the planet', 'ग्रह अनुसार पक्षियों या पशुओं को भोजन'),
  bi('Vedic suktas exist for organs and conditions (kidney, liver, fever, money …; e.g. the Mutra-mochana sukta)', 'अंगों और रोगों के लिए वैदिक सूक्त हैं (किडनी, लिवर, ज्वर, धन …; जैसे मूत्र मोचन सूक्त)'),
]

export const MAHAVIDYA_NOTE: Bi = bi(
  'Ugra Mahavidyas: Kali, Tara, Bhairavi, Chinnamasta, Baglamukhi. The ten are split into Kali-kula and Sri-kula; each has vama and dakshina paths. Read them in a chart only to understand it — never prescribe.',
  'उग्र महाविद्याएं: काली, तारा, भैरवी, छिन्नमस्ता, बगलामुखी। दस महाविद्याएं काली कुल और श्री कुल में बंटी हैं; हर एक के वाम और दक्षिण मार्ग हैं। कुंडली में इन्हें केवल समझने के लिए पढ़ें — कभी न दें।',
)
