// ─────────────────────────────────────────────────────────────
//  src/lib/engine/professionLab/knowledge.ts
//  Teaching data for the Profession lab, written in our own words from
//  the class notes: planet roles, combinations (general and medical),
//  sign execution styles, elements, house themes, the method, and notes.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'

export interface Bi { en: string; hi: string }
export const bi = (en: string, hi: string): Bi => ({ en, hi })

export const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

// ── Dignity and friendship tables ──

export const EXALT: Partial<Record<GrahaId, number>> = { Su: 1, Mo: 2, Ma: 10, Me: 6, Ju: 4, Ve: 12, Sa: 7, Ra: 2, Ke: 8 }
export const DEBIL: Partial<Record<GrahaId, number>> = { Su: 7, Mo: 8, Ma: 4, Me: 12, Ju: 10, Ve: 6, Sa: 1, Ra: 8, Ke: 2 }
export const OWN: Partial<Record<GrahaId, number[]>> = {
  Su: [5], Mo: [4], Ma: [1, 8], Me: [3, 6], Ju: [9, 12], Ve: [2, 7], Sa: [10, 11],
}
/** Moolatrikona sign of each planet (used for the dual-lordship check). */
export const MOOLA: Partial<Record<GrahaId, number>> = { Su: 5, Mo: 2, Ma: 1, Me: 6, Ju: 9, Ve: 7, Sa: 11 }

/** Natural (naisargika) friendship. */
export const FRIENDS: Record<string, string[]> = {
  Su: ['Mo', 'Ma', 'Ju'], Mo: ['Su', 'Me'], Ma: ['Su', 'Mo', 'Ju'], Me: ['Su', 'Ve'],
  Ju: ['Su', 'Mo', 'Ma'], Ve: ['Me', 'Sa'], Sa: ['Me', 'Ve'], Ra: ['Me', 'Ve', 'Sa'], Ke: ['Ma', 'Ve', 'Sa'],
}
export const ENEMIES: Record<string, string[]> = {
  Su: ['Ve', 'Sa'], Mo: [], Ma: ['Me'], Me: ['Mo'], Ju: ['Me', 'Ve'], Ve: ['Su', 'Mo'], Sa: ['Su', 'Mo', 'Ma'],
  Ra: ['Su', 'Mo', 'Ma'], Ke: ['Su', 'Mo'],
}

export const NATURAL_BENEFIC = new Set<string>(['Ju', 'Ve', 'Me', 'Mo'])

export type Element = 'fire' | 'earth' | 'air' | 'water'
export const SIGN_ELEMENT = (s: number): Element => (['fire', 'earth', 'air', 'water'] as const)[(s - 1) % 4]!

// ── Planet roles (a planet gives a role, never a profession) ──

export interface PlanetRole {
  role: Bi
  psychology: Bi
  domains: Bi
  /** What it gives when it is the strongest planet and active in dasha (parallel profession). */
  parallel: Bi
  /** Its meaning inside the D10. */
  d10: Bi
}

export const PLANET_ROLE = {
  Su: {
    role: bi('Authority and visibility', 'अधिकार और दृश्यता'),
    psychology: bi('"I am seen, I lead." Wants a chair whose decisions or signature reach other people.', '"मैं दिखता हूं, मैं नेतृत्व करता हूं।" ऐसी कुर्सी चाहता है जिसके निर्णय या हस्ताक्षर दूसरों तक पहुंचें।'),
    domains: bi('Government service, administrative and police services, CEO or founder roles, personal branding, influence, policy, the politics of any workplace, public appearances, physicians.', 'सरकारी सेवा, प्रशासनिक और पुलिस सेवा, सीईओ या संस्थापक, व्यक्तिगत ब्रांडिंग, प्रभाव, नीति, हर कार्यस्थल की राजनीति, सार्वजनिक उपस्थिति, चिकित्सक।'),
    parallel: bi('authority plus a public role', 'अधिकार के साथ सार्वजनिक भूमिका'),
    d10: bi('How much authority the career gives: team size, whether the boss and people listen, extensions after retirement.', 'करियर में कितना अधिकार: टीम का आकार, बॉस और लोग सुनते हैं या नहीं, सेवानिवृत्ति के बाद विस्तार।'),
  },
  Mo: {
    role: bi('Public connection and emotion', 'जन संपर्क और भावना'),
    psychology: bi('"I feel and I connect." Works through audiences, care and the mood of the masses.', '"मैं महसूस करता हूं और जोड़ता हूं।" दर्शकों, देखभाल और जनमानस के माध्यम से काम करता है।'),
    domains: bi('Hospitals, nursing, psychology, healing, hospitality and food, chemistry and research labs, content creation, public engagement, mass media.', 'अस्पताल, नर्सिंग, मनोविज्ञान, उपचार, आतिथ्य और भोजन, रसायन और शोध प्रयोगशाला, कंटेंट निर्माण, जन जुड़ाव, जनसंचार।'),
    parallel: bi('public work plus care', 'जनसेवा के साथ देखभाल'),
    d10: bi('Satisfaction and the public face of the work.', 'काम का संतोष और सार्वजनिक चेहरा।'),
  },
  Ma: {
    role: bi('Action, execution and risk', 'कर्म, क्रियान्वयन और जोखिम'),
    psychology: bi('"I act." Needs execution, speed, physical effort or calculated risk.', '"मैं करता हूं।" क्रियान्वयन, गति, शारीरिक श्रम या सोचा-समझा जोखिम चाहिए।'),
    domains: bi('Defence, police, engineering (mechanical, civil), surgery, sports and fitness, gym training, construction, real estate, startups.', 'रक्षा, पुलिस, इंजीनियरिंग (मैकेनिकल, सिविल), शल्य चिकित्सा, खेल और फिटनेस, जिम प्रशिक्षण, निर्माण, रियल एस्टेट, स्टार्टअप।'),
    parallel: bi('action plus a technical skill', 'कर्म के साथ तकनीकी कौशल'),
    d10: bi('Execution power; strong here, a doctor goes on to surgery.', 'क्रियान्वयन शक्ति; यहां बलवान हो तो डॉक्टर शल्य चिकित्सा की ओर।'),
  },
  Me: {
    role: bi('Intelligence, data and communication', 'बुद्धि, डेटा और संचार'),
    psychology: bi('"I think and I connect ideas." Over-thinks, links things, creates with words and numbers.', '"मैं सोचता हूं और विचार जोड़ता हूं।" अधिक सोचता है, चीज़ें जोड़ता है, शब्दों और अंकों से रचता है।'),
    domains: bi('Commerce, accounts and chartered accountancy, sales, trading (shares, commodities), software, coding, data interpretation, digital marketing, social media, advertising, copywriting, content strategy, startups, diagnosis.', 'वाणिज्य, लेखा और सीए, बिक्री, ट्रेडिंग (शेयर, कमोडिटी), सॉफ्टवेयर, कोडिंग, डेटा विश्लेषण, डिजिटल मार्केटिंग, सोशल मीडिया, विज्ञापन, कॉपीराइटिंग, कंटेंट रणनीति, स्टार्टअप, निदान।'),
    parallel: bi('business plus consultancy', 'व्यापार के साथ परामर्श'),
    d10: bi('Analysis; strong here, the work leans to diagnosis and data.', 'विश्लेषण; यहां बलवान हो तो काम निदान और डेटा की ओर।'),
  },
  Ju: {
    role: bi('Guidance, wisdom and expansion', 'मार्गदर्शन, ज्ञान और विस्तार'),
    psychology: bi('"I give direction." Teaches, advises, mentors, expands what it touches.', '"मैं दिशा देता हूं।" सिखाता, सलाह देता, मार्गदर्शन करता, जो छूता है उसका विस्तार करता है।'),
    domains: bi('Teaching, mentoring, coaching (including sports and wrestling masters), advisory, consultancy, corporate training, law, judiciary, policy, banking, finance, spiritual guidance, cooking.', 'शिक्षण, मार्गदर्शन, कोचिंग (खेल और अखाड़े के उस्ताद भी), सलाह, परामर्श, कॉर्पोरेट प्रशिक्षण, कानून, न्यायपालिका, नीति, बैंकिंग, वित्त, आध्यात्मिक मार्गदर्शन, पाक कला।'),
    parallel: bi('teaching plus advisory', 'शिक्षण के साथ सलाह'),
    d10: bi('Wisdom and growth in the career; needed to revive a fallen business.', 'करियर में ज्ञान और वृद्धि; गिरे हुए व्यापार को फिर से उठाने के लिए ज़रूरी।'),
  },
  Ve: {
    role: bi('Value creation and attraction', 'मूल्य सृजन और आकर्षण'),
    psychology: bi('"I attract." People are drawn to the skill or the product, not only the person.', '"मैं आकर्षित करता हूं।" लोग व्यक्ति से अधिक कौशल या उत्पाद की ओर खिंचते हैं।'),
    domains: bi('Music, entertainment, film (photography, direction, production), fashion and design, jewellery, luxury brands, branding, cosmetics, relationship coaching, money and banking.', 'संगीत, मनोरंजन, फिल्म (फोटोग्राफी, निर्देशन, निर्माण), फैशन और डिज़ाइन, आभूषण, लक्ज़री ब्रांड, ब्रांडिंग, सौंदर्य प्रसाधन, संबंध कोचिंग, धन और बैंकिंग।'),
    parallel: bi('luxury plus creativity', 'विलासिता के साथ रचनात्मकता'),
    d10: bi('Aesthetics; strong here, the work leans to beauty, cosmetics and design.', 'सौंदर्य; यहां बलवान हो तो काम सौंदर्य, कॉस्मेटिक और डिज़ाइन की ओर।'),
  },
  Sa: {
    role: bi('Discipline, system and structure', 'अनुशासन, व्यवस्था और ढांचा'),
    psychology: bi('"I build systems." Steady labour, rules, compliance, duration; decides how long one stays in a field.', '"मैं व्यवस्था बनाता हूं।" निरंतर श्रम, नियम, अनुपालन, अवधि; तय करता है कि व्यक्ति किसी क्षेत्र में कितने समय टिकेगा।'),
    domains: bi('Corporate operations, logistics, manufacturing, project management units, strategy, HR and compliance, government service (clerical to top), labour-heavy and self-built businesses, nursing.', 'कॉर्पोरेट संचालन, लॉजिस्टिक्स, विनिर्माण, परियोजना प्रबंधन इकाइयां, रणनीति, एचआर और अनुपालन, सरकारी सेवा (लिपिक से शीर्ष तक), श्रम प्रधान और स्वयं खड़े किए व्यापार, नर्सिंग।'),
    parallel: bi('operations plus a system of its own', 'संचालन के साथ अपनी व्यवस्था'),
    d10: bi('Slow, steady journey; in the D10 lagna it brings late retirement and repeated effort.', 'धीमी, स्थिर यात्रा; डी10 लग्न में देर से सेवानिवृत्ति और दोहराया श्रम।'),
  },
  Ra: {
    role: bi('Innovation, the unconventional, the foreign', 'नवाचार, अपरंपरागत, विदेशी'),
    psychology: bi('"I break the rule and find the loophole." Walks a different track; decides the future profession.', '"मैं नियम तोड़ता हूं और रास्ता निकालता हूं।" अलग राह चलता है; भविष्य का पेशा तय करता है।'),
    domains: bi('AI and technology, cyber security and hacking (ethical or not), foreign trade, foreign companies, onsite work, film, unconventional careers, politics, online spiritual platforms, telecom.', 'एआई और तकनीक, साइबर सुरक्षा और हैकिंग (नैतिक या नहीं), विदेश व्यापार, विदेशी कंपनियां, ऑनसाइट काम, फिल्म, अपरंपरागत करियर, राजनीति, ऑनलाइन आध्यात्मिक मंच, दूरसंचार।'),
    parallel: bi('a digital or unconventional side line', 'डिजिटल या अपरंपरागत दूसरा काम'),
    d10: bi('Career changes and modern specialisation; not always delay.', 'करियर बदलाव और आधुनिक विशेषज्ञता; हमेशा देरी नहीं।'),
  },
  Ke: {
    role: bi('Depth, research and specialisation', 'गहराई, शोध और विशेषज्ञता'),
    psychology: bi('"I go to the root." Detached, precise, searches for the cause.', '"मैं जड़ तक जाता हूं।" विरक्त, सटीक, कारण खोजता है।'),
    domains: bi('Research, analytics, science, forensics and cyber forensics, back-end coding, astrology and the occult, precision surgery, spiritual life.', 'शोध, विश्लेषण, विज्ञान, फॉरेंसिक और साइबर फॉरेंसिक, बैक-एंड कोडिंग, ज्योतिष और गूढ़ विद्या, सटीक शल्य चिकित्सा, आध्यात्मिक जीवन।'),
    parallel: bi('a research or specialist side line', 'शोध या विशेषज्ञ दूसरा काम'),
    d10: bi('Breaks and specialisation; silent depth in the work.', 'विराम और विशेषज्ञता; काम में मौन गहराई।'),
  },
} as Record<GrahaId, PlanetRole>

// ── House themes in a career ──

export const HOUSE_THEME: Record<number, Bi> = {
  1: bi('personality and direction', 'व्यक्तित्व और दिशा'),
  2: bi('livelihood and first income', 'आजीविका और पहली आय'),
  3: bi('skill of the hands, effort, communication', 'हाथ का कौशल, पराक्रम, संचार'),
  4: bi('home base: stay or leave the birthplace', 'घर का आधार: जन्मस्थान में रहें या छोड़ें'),
  5: bi('intelligence, learning, position and status, past-life karma', 'बुद्धि, सीखना, पद और प्रतिष्ठा, पूर्व जन्म का कर्म'),
  6: bi('service, job, competition, conflict', 'सेवा, नौकरी, प्रतियोगिता, संघर्ष'),
  7: bi('business, trade, public dealing, partners', 'व्यापार, व्यवसाय, जन व्यवहार, साझेदार'),
  8: bi('sudden change, transformation, hidden work', 'अचानक बदलाव, रूपांतरण, छिपा काम'),
  9: bi('dharma, father, boss and government, higher learning', 'धर्म, पिता, बॉस और सरकार, उच्च शिक्षा'),
  10: bi('karma: the field of action', 'कर्म: कार्यक्षेत्र'),
  11: bi('gains, network, results', 'लाभ, नेटवर्क, परिणाम'),
  12: bi('loss, foreign lands, hospitals, release', 'हानि, विदेश, अस्पताल, मुक्ति'),
}

/** Two karmic themes of a dual-lord 10th (or a dual-lord planet in the 10th). */
export const THEME_PAIR = (a: number, b: number): Bi => bi(
  `${HOUSE_THEME[a]!.en} with ${HOUSE_THEME[b]!.en}`,
  `${HOUSE_THEME[a]!.hi} के साथ ${HOUSE_THEME[b]!.hi}`,
)

// ── Signs: the style of execution, not the profession ──

export const SIGN_STYLE: Record<number, Bi> = {
  1: bi('aggressive, front-line leadership', 'आक्रामक, अग्रिम पंक्ति का नेतृत्व'),
  2: bi('builds resources and networks for growth', 'वृद्धि के लिए संसाधन और नेटवर्क बनाता'),
  3: bi('strategist and communicator', 'रणनीतिकार और संवादक'),
  4: bi('nurturing, protective, home-based care', 'पोषण करने वाला, रक्षक, घर से जुड़ी देखभाल'),
  5: bi('commanding, wants the stage and recognition', 'आदेशात्मक, मंच और पहचान चाहता'),
  6: bi('precise, analytical, service and detail', 'सटीक, विश्लेषणात्मक, सेवा और बारीकी'),
  7: bi('balance, negotiation, partnership, trade', 'संतुलन, मोलभाव, साझेदारी, व्यापार'),
  8: bi('secrecy, intelligence, investigation, research', 'गोपनीयता, खुफिया, जांच, शोध'),
  9: bi('principled, teaching, wide horizons', 'सिद्धांतवादी, शिक्षण, विस्तृत क्षितिज'),
  10: bi('structured, step by step, disciplined', 'संरचित, कदम दर कदम, अनुशासित'),
  11: bi('networks, society, technology, large systems', 'नेटवर्क, समाज, तकनीक, बड़ी व्यवस्थाएं'),
  12: bi('imaginative, behind the scenes, foreign or institutional', 'कल्पनाशील, पर्दे के पीछे, विदेशी या संस्थागत'),
}

export const ELEMENT_STYLE: Record<Element, Bi> = {
  fire: bi('Fire: a startup mindset — initiates, introduces something new in whatever work it does.', 'अग्नि: स्टार्टअप मानसिकता — जो भी काम करे उसमें कुछ नया शुरू करता है।'),
  earth: bi('Earth: runs toward stability — a steady increment matters more than a leap.', 'पृथ्वी: स्थिरता की ओर — छलांग से अधिक स्थिर बढ़ोतरी मायने रखती है।'),
  air: bi('Air: networking, media, communication and glamour.', 'वायु: नेटवर्किंग, मीडिया, संचार और ग्लैमर।'),
  water: bi('Water: psychology, healing and care.', 'जल: मनोविज्ञान, उपचार और देखभाल।'),
}

/** Specific sign readings taught in class (planet in sign). */
export const SIGN_SPECIAL: { planet: GrahaId; sign: number; text: Bi }[] = [
  { planet: 'Ma', sign: 1, text: bi('Mars in Aries: aggressive leadership — in the army, a commander.', 'मेष का मंगल: आक्रामक नेतृत्व — सेना में कमांडर।') },
  { planet: 'Ma', sign: 2, text: bi('Mars in Taurus: the resource builder — sets up networks, information and people.', 'वृषभ का मंगल: संसाधन निर्माता — नेटवर्क, जानकारी और लोग जोड़ता है।') },
  { planet: 'Ma', sign: 3, text: bi('Mars in Gemini: the strategist or communicator within the same field.', 'मिथुन का मंगल: उसी क्षेत्र में रणनीतिकार या संवादक।') },
  { planet: 'Me', sign: 8, text: bi('Mercury in Scorpio: intelligence, secrecy, cyber work, agencies, an investigator\'s mind.', 'वृश्चिक का बुध: खुफिया, गोपनीयता, साइबर काम, एजेंसियां, जांचकर्ता का दिमाग।') },
  { planet: 'Ve', sign: 10, text: bi('Venus in Capricorn: structured luxury — brand, team, distribution, step-by-step growth.', 'मकर का शुक्र: संरचित विलासिता — ब्रांड, टीम, वितरण, कदम दर कदम वृद्धि।') },
]

// ── Combinations: the same nine planets, many industries ──

export type ComboGroup = 'tech' | 'media' | 'business' | 'authority' | 'healing' | 'technical' | 'medical'

export interface Combo {
  id: string
  group: ComboGroup
  planets: GrahaId[]
  /** Houses the combination must touch (sit in, rule, or aspect). Empty = any career link. */
  houses: number[]
  fields: Bi
  note: Bi
}

export const COMBOS: Combo[] = [
  // Tech and digital
  { id: 'me-ra', group: 'tech', planets: ['Me', 'Ra'], houses: [], fields: bi('Digital marketing, AI, software development, hacking, telecom, trading', 'डिजिटल मार्केटिंग, एआई, सॉफ्टवेयर विकास, हैकिंग, दूरसंचार, ट्रेडिंग'), note: bi('Which branch depends on the background (technical or arts), the houses, the dasha and the D10 environment.', 'कौन सी शाखा — यह पृष्ठभूमि (तकनीकी या कला), भाव, दशा और डी10 के वातावरण पर निर्भर।') },
  { id: 'me-ra-10', group: 'tech', planets: ['Me', 'Ra'], houses: [10], fields: bi('Startups, hacking, AI, software or a digital agency', 'स्टार्टअप, हैकिंग, एआई, सॉफ्टवेयर या डिजिटल एजेंसी'), note: bi('Check Mercury\'s signs (Gemini, Virgo), its lord\'s placement, its nakshatra and the 11th.', 'बुध की राशियां (मिथुन, कन्या), उनके स्वामी की स्थिति, बुध का नक्षत्र और 11वां देखें।') },
  { id: 'me-ra-11', group: 'tech', planets: ['Me', 'Ra'], houses: [11], fields: bi('Trader, digital marketer, online business owner, community or social platform, money-based games', 'ट्रेडर, डिजिटल मार्केटर, ऑनलाइन व्यापार, समुदाय या सोशल मंच, पैसे वाले खेल'), note: bi('In the 11th it already links to the 5th, so it can earn through trading; speculation still wants the 5th, 8th and 11th together.', '11वें में यह 5वें से जुड़ता है, इसलिए ट्रेडिंग से कमा सकता है; सट्टे के लिए 5, 8, 11 साथ चाहिए।') },
  { id: 'me-ke', group: 'tech', planets: ['Me', 'Ke'], houses: [], fields: bi('Back-end development, data analysis, coding, cyber forensics, astrology', 'बैक-एंड विकास, डेटा विश्लेषण, कोडिंग, साइबर फॉरेंसिक, ज्योतिष'), note: bi('A silent, digital genius mind; Mercury with Rahu is the front end, with Ketu the back end.', 'मौन, डिजिटल प्रतिभा; बुध-राहु फ्रंट एंड, बुध-केतु बैक एंड।') },
  { id: 'me-ke-8-12', group: 'tech', planets: ['Me', 'Ke'], houses: [8, 12], fields: bi('Cyber analyst, AI engineer, data scientist, research in advertising', 'साइबर विश्लेषक, एआई इंजीनियर, डेटा वैज्ञानिक, विज्ञापन में शोध'), note: bi('Tied to the 8th and 12th the depth turns hidden and investigative.', '8वें और 12वें से जुड़कर गहराई छिपी और खोजपूर्ण होती है।') },
  { id: 'me-ju-ra', group: 'tech', planets: ['Me', 'Ju', 'Ra'], houses: [], fields: bi('Teacher, consultant and builder of a digital platform at once', 'एक साथ शिक्षक, सलाहकार और डिजिटल मंच निर्माता'), note: bi('The job title changes from platform to platform; the pattern (knowledge and communication) stays.', 'हर मंच पर पद बदलता है; पैटर्न (ज्ञान और संचार) वही रहता है।') },
  // Media and creative
  { id: 've-me', group: 'media', planets: ['Ve', 'Me'], houses: [], fields: bi('Branding, advertising, media, design, interior decoration', 'ब्रांडिंग, विज्ञापन, मीडिया, डिज़ाइन, इंटीरियर सज्जा'), note: bi('Data reading here is deep and psychological — what catches the human mind.', 'यहां डेटा का विश्लेषण गहरा और मनोवैज्ञानिक — मनुष्य का मन किसे पकड़ता है।') },
  { id: 'mo-ve-ra', group: 'media', planets: ['Mo', 'Ve', 'Ra'], houses: [], fields: bi('Influencer, online celebrity, film, food or health-care startups, food content channels', 'इन्फ्लुएंसर, ऑनलाइन सेलिब्रिटी, फिल्म, भोजन या स्वास्थ्य स्टार्टअप, भोजन कंटेंट चैनल'), note: bi('A position from which it can sway minds — words with attraction and appeal. Check all three are well placed first.', 'ऐसी स्थिति जहां से मन प्रभावित कर सके — बातों में आकर्षण और अपील। पहले तीनों की स्थिति देखें।') },
  { id: 'su-me-ra', group: 'media', planets: ['Su', 'Me', 'Ra'], houses: [], fields: bi('Personal branding, influencer, public relations', 'व्यक्तिगत ब्रांडिंग, इन्फ्लुएंसर, जनसंपर्क'), note: bi('Leans mainly to public relations work.', 'मुख्यतः जनसंपर्क की ओर।') },
  { id: 'mo-me-3', group: 'media', planets: ['Mo', 'Me'], houses: [3], fields: bi('Content creator, writer, communicator', 'कंटेंट निर्माता, लेखक, संवादक'), note: bi('The 3rd adds voice, hands and expression.', '3रा भाव आवाज़, हाथ और अभिव्यक्ति जोड़ता है।') },
  { id: 've-ra-5', group: 'media', planets: ['Ve', 'Ra'], houses: [5], fields: bi('Streaming (OTT) platforms, short films, documentaries, the creative industry', 'स्ट्रीमिंग (ओटीटी) मंच, लघु फिल्म, वृत्तचित्र, रचनात्मक उद्योग'), note: bi('One step below the main film screen — the creative field, but not the silver screen.', 'मुख्य फिल्मी परदे से एक सीढ़ी नीचे — रचनात्मक क्षेत्र, पर सिल्वर स्क्रीन नहीं।') },
  { id: 'ma-me-print', group: 'media', planets: ['Ma', 'Me'], houses: [], fields: bi('Print media, printing and publishing', 'प्रिंट मीडिया, छपाई और प्रकाशन'), note: bi('Saturn adds the ink, the Sun with Rahu adds media and machinery, Venus adds marketing.', 'शनि स्याही जोड़ता है, सूर्य-राहु मीडिया और मशीनरी, शुक्र मार्केटिंग।') },
  { id: 'me-ve-3', group: 'media', planets: ['Me', 'Ve'], houses: [3], fields: bi('Singer, voice artist', 'गायक, आवाज़ कलाकार'), note: bi('A sweet voice wants Mercury and Venus on the 3rd.', 'मधुर आवाज़ के लिए 3रे पर बुध और शुक्र।') },
  // Business and authority
  { id: 'ju-su', group: 'authority', planets: ['Ju', 'Su'], houses: [], fields: bi('Advisor, policy making, banking; civil services, government exams, public-sector jobs', 'सलाहकार, नीति निर्माण, बैंकिंग; सिविल सेवा, सरकारी परीक्षाएं, सार्वजनिक उपक्रम'), note: bi('For government exams confirm with Mars and Saturn. Add Mars, Mercury or Ketu and the outcome changes completely.', 'सरकारी परीक्षा के लिए मंगल और शनि से पुष्टि करें। मंगल, बुध या केतु जुड़े तो परिणाम पूरी तरह बदल जाता है।') },
  { id: 'me-sa-10', group: 'authority', planets: ['Me', 'Sa'], houses: [10], fields: bi('Policy maker, bureaucrat, strategist, consultant', 'नीति निर्माता, नौकरशाह, रणनीतिकार, सलाहकार'), note: bi('Analytical Mercury with structured Saturn; in an air sign it adds communication.', 'विश्लेषक बुध और संरचित शनि; वायु राशि में संचार जुड़ता है।') },
  { id: 'sa-ma', group: 'technical', planets: ['Sa', 'Ma'], houses: [], fields: bi('Engineering, defence, construction, machinery', 'इंजीनियरिंग, रक्षा, निर्माण, मशीनरी'), note: bi('In construction the same pair gives the stone-carrier or the colonizer and builder — the chart\'s strength decides the level.', 'निर्माण में यही जोड़ी पत्थर ढोने वाला या कॉलोनाइज़र-बिल्डर देती है — स्तर कुंडली का बल तय करता है।') },
  { id: 'su-ma', group: 'technical', planets: ['Su', 'Ma'], houses: [], fields: bi('Construction, engineering, command roles; surgeon, army, police, paramilitary, a military hospital', 'निर्माण, इंजीनियरिंग, कमांड भूमिकाएं; सर्जन, सेना, पुलिस, अर्धसैनिक बल, सैन्य अस्पताल'), note: bi('Authority with action.', 'अधिकार के साथ कर्म।') },
  { id: 'ma-ra', group: 'technical', planets: ['Ma', 'Ra'], houses: [], fields: bi('Technical and engineering work, defence technology', 'तकनीकी और इंजीनियरिंग काम, रक्षा तकनीक'), note: bi('Action with the unconventional.', 'अपरंपरागत के साथ कर्म।') },
  { id: 'ma-ke-8', group: 'technical', planets: ['Ma', 'Ke'], houses: [8], fields: bi('Precision engineering, technical research', 'सटीक इंजीनियरिंग, तकनीकी शोध'), note: bi('In a medical chart this pair becomes general surgery.', 'चिकित्सा कुंडली में यही जोड़ी जनरल सर्जरी।') },
  { id: 'me-ma-ve-startup', group: 'business', planets: ['Me', 'Ma'], houses: [], fields: bi('Startups: product, sales or manufacturing based', 'स्टार्टअप: उत्पाद, बिक्री या विनिर्माण आधारित'), note: bi('Mercury with Mars, Venus or Rahu are the startup pairs.', 'बुध के साथ मंगल, शुक्र या राहु स्टार्टअप की जोड़ियां।') },
  { id: 'me-ve-startup', group: 'business', planets: ['Me', 'Ve'], houses: [7, 10, 11], fields: bi('Trade and a branded business', 'व्यापार और ब्रांडेड कारोबार'), note: bi('Tied to the 7th, 10th or 11th it turns into business.', '7वें, 10वें या 11वें से जुड़कर व्यापार बनता है।') },
  // Healing and psychology
  { id: 'sa-mo-8', group: 'healing', planets: ['Sa', 'Mo'], houses: [8], fields: bi('Trauma therapist, team psychology', 'ट्रॉमा थेरेपिस्ट, टीम मनोविज्ञान'), note: bi('Healing and occult charts almost always bring Ketu in somewhere.', 'उपचार और गूढ़ कुंडलियों में लगभग हमेशा केतु कहीं आता है।') },
  { id: 'mo-ke-8', group: 'healing', planets: ['Mo', 'Ke'], houses: [8], fields: bi('Psychologist, emotional leader', 'मनोवैज्ञानिक, भावनात्मक नेता'), note: bi('Reaches the subconscious mind.', 'अवचेतन मन तक पहुंचता है।') },
  // Pairs from the planet-by-planet class
  { id: 'su-ra', group: 'authority', planets: ['Su', 'Ra'], houses: [], fields: bi('Politics and fame', 'राजनीति और प्रसिद्धि'), note: bi('Authority magnified by Rahu: public life, sudden visibility.', 'राहु से बढ़ा अधिकार: सार्वजनिक जीवन, अचानक दृश्यता।') },
  { id: 'sa-ra', group: 'authority', planets: ['Sa', 'Ra'], houses: [], fields: bi('Mass movements, labour and politics', 'जन आंदोलन, श्रमिक और राजनीति'), note: bi('Saturn gives the masses, Rahu the ambition to lead them.', 'शनि जनता देता है, राहु उनका नेतृत्व करने की महत्वाकांक्षा।') },
  { id: 'su-ju', group: 'authority', planets: ['Su', 'Ju'], houses: [9, 10], fields: bi('Spiritual leader, guru, head of an institution of learning', 'आध्यात्मिक नेता, गुरु, शिक्षा संस्थान का प्रमुख'), note: bi('Authority that guides — on the 9th or 10th it becomes a public role.', 'मार्गदर्शन करने वाला अधिकार — 9वें या 10वें पर यह सार्वजनिक भूमिका बनता है।') },
  { id: 'ju-sa', group: 'authority', planets: ['Ju', 'Sa'], houses: [], fields: bi('Judge, the judiciary, court service', 'न्यायाधीश, न्यायपालिका, न्यायालय सेवा'), note: bi('Jupiter alone makes a lawyer; Saturn adds the verdict.', 'अकेला गुरु वकील बनाता है; शनि फ़ैसला जोड़ता है।') },
  { id: 'ju-ve', group: 'business', planets: ['Ju', 'Ve'], houses: [], fields: bi('Wealth and luxury trades: finance for the rich, jewellery, hospitality', 'धन और विलासिता का व्यापार: धनी वर्ग का वित्त, आभूषण, आतिथ्य'), note: bi('Both benefics together: comfort and money through one\'s work.', 'दोनों शुभ ग्रह साथ: काम से सुख और धन।') },
  { id: 'ke-ju', group: 'healing', planets: ['Ke', 'Ju'], houses: [], fields: bi('Spiritual guru, teacher of inner work, philosophy', 'आध्यात्मिक गुरु, अंतर्मुखी साधना के शिक्षक, दर्शन'), note: bi('Ketu amplifies Jupiter\'s wisdom and removes the attachment.', 'केतु गुरु के ज्ञान को बढ़ाता है और आसक्ति हटाता है।') },
  { id: 'mo-ve', group: 'media', planets: ['Mo', 'Ve'], houses: [], fields: bi('Flavours, food, fragrance and taste-led products', 'स्वाद, भोजन, सुगंध और स्वाद पर चलने वाले उत्पाद'), note: bi('The public mood (Moon) meets attraction (Venus).', 'जनता का मन (चंद्र) आकर्षण (शुक्र) से मिलता है।') },
  { id: 'mo-me', group: 'media', planets: ['Mo', 'Me'], houses: [], fields: bi('Content creator; children\'s and girls\' clothing', 'कंटेंट निर्माता; बच्चों और लड़कियों के कपड़े'), note: bi('Catch the energy: the same pair can write for the masses or make fancy dresses for little girls.', 'ऊर्जा पकड़ें: यही जोड़ी जनता के लिए लिख सकती है या छोटी बच्चियों की फैंसी ड्रेस बना सकती है।') },
  { id: 'me-ma-mech', group: 'technical', planets: ['Me', 'Ma'], houses: [], fields: bi('Engineering, the science stream (physics, chemistry, maths), mechanical engineering', 'इंजीनियरिंग, विज्ञान वर्ग (भौतिकी, रसायन, गणित), मैकेनिकल इंजीनियरिंग'), note: bi('Mercury\'s logic with Mars\'s machine.', 'बुध का तर्क मंगल की मशीन के साथ।') },
  { id: 'su-ke', group: 'technical', planets: ['Su', 'Ke'], houses: [], fields: bi('Arms and ammunition, electricity, electrician and technical fields', 'हथियार और गोला-बारूद, बिजली, इलेक्ट्रीशियन और तकनीकी क्षेत्र'), note: bi('Taught for the Sun with Mars or Ketu; read with Mars too.', 'सूर्य के साथ मंगल या केतु के लिए सिखाया; मंगल के साथ भी पढ़ें।') },
  // The fifth profession class: streams and money roles
  { id: 'me-ju', group: 'business', planets: ['Me', 'Ju'], houses: [], fields: bi('Accounts, law, finance, criminal law', 'लेखा, कानून, वित्त, आपराधिक कानून'), note: bi('Not science or maths: Mercury gets no technical support here.', 'विज्ञान या गणित नहीं: यहां बुध को तकनीकी सहारा नहीं मिलता।') },
  { id: 'me-sa', group: 'technical', planets: ['Me', 'Sa'], houses: [], fields: bi('Architecture', 'वास्तुकला'), note: bi('With Mars joined it becomes a very strong architecture line.', 'मंगल जुड़े तो वास्तुकला का बहुत प्रबल योग।') },
  { id: 'me-sa-ma', group: 'technical', planets: ['Me', 'Sa', 'Ma'], houses: [], fields: bi('Architecture (strong), real estate with construction', 'वास्तुकला (प्रबल), निर्माण के साथ रियल एस्टेट'), note: bi('Mars is the land, Mercury the deal, Saturn the building.', 'मंगल भूमि, बुध सौदा, शनि निर्माण।') },
  { id: 'ju-me-sa', group: 'business', planets: ['Ju', 'Me', 'Sa'], houses: [], fields: bi('Banking, the share market', 'बैंकिंग, शेयर बाज़ार'), note: bi('Wisdom, calculation and patience together.', 'ज्ञान, गणना और धैर्य एक साथ।') },
  { id: 'ju-mo', group: 'business', planets: ['Ju', 'Mo'], houses: [], fields: bi('Bakery, a food chain', 'बेकरी, खाद्य श्रृंखला'), note: bi('The Moon is nourishment, Jupiter expansion.', 'चंद्र पोषण, गुरु विस्तार।') },
  { id: 'su-4', group: 'business', planets: ['Su'], houses: [4], fields: bi('Wood, timber and furniture', 'लकड़ी, इमारती लकड़ी और फर्नीचर'), note: bi('The Sun is forest and wood; joined with the 4th it gives furniture.', 'सूर्य वन और लकड़ी है; 4थे से जुड़कर फर्नीचर देता है।') },
]

/** Medical specialisations — read only when the chart already shows a medical line. */
export const MEDICAL_COMBOS: Combo[] = [
  { id: 'med-su-ju-6', group: 'medical', planets: ['Su', 'Ju'], houses: [6], fields: bi('General physician (MD medicine)', 'जनरल फिजिशियन (एमडी मेडिसिन)'), note: bi('Sun is vitality; Jupiter is consultation and chronic care.', 'सूर्य जीवनी शक्ति; गुरु परामर्श और पुराने रोगों की देखभाल।') },
  { id: 'med-mo-ju-6', group: 'medical', planets: ['Mo', 'Ju'], houses: [6], fields: bi('Ayurveda, holistic healer, naturopathy', 'आयुर्वेद, समग्र उपचारक, प्राकृतिक चिकित्सा'), note: bi('Alternative medicine wants the Moon with Jupiter.', 'वैकल्पिक चिकित्सा में चंद्र के साथ गुरु।') },
  { id: 'med-ma-ke-8', group: 'medical', planets: ['Ma', 'Ke'], houses: [8], fields: bi('General surgery', 'जनरल सर्जरी'), note: bi('Add Mercury and it becomes neurosurgery; add Venus and it becomes plastic surgery.', 'बुध जुड़े तो न्यूरो सर्जरी; शुक्र जुड़े तो प्लास्टिक सर्जरी।') },
  { id: 'med-ma-ra-8', group: 'medical', planets: ['Ma', 'Ra'], houses: [8], fields: bi('Robotic surgeon', 'रोबोटिक सर्जन'), note: bi('A short robotic-surgery course, often abroad, suits this chart.', 'रोबोटिक सर्जरी का छोटा कोर्स, अक्सर विदेश में, इस कुंडली के अनुकूल।') },
  { id: 'med-ma-sa-6-10', group: 'medical', planets: ['Ma', 'Sa'], houses: [6, 10], fields: bi('Orthopaedic surgeon', 'ऑर्थोपेडिक सर्जन'), note: bi('Bones (Saturn) and the knife (Mars).', 'हड्डियां (शनि) और चाकू (मंगल)।') },
  { id: 'med-ma-ve-8', group: 'medical', planets: ['Ma', 'Ve'], houses: [8], fields: bi('Plastic or cosmetic surgeon', 'प्लास्टिक या कॉस्मेटिक सर्जन'), note: bi('Mars, Ketu and Venus prominent together point the same way.', 'मंगल, केतु और शुक्र साथ प्रमुख हों तो भी यही।') },
  { id: 'med-su-ma-5-6', group: 'medical', planets: ['Su', 'Ma'], houses: [5, 6], fields: bi('Cardiology', 'हृदय रोग विशेषज्ञ'), note: bi('Heart (Sun) and the blood (Mars).', 'हृदय (सूर्य) और रक्त (मंगल)।') },
  { id: 'med-su-ra-6', group: 'medical', planets: ['Su', 'Ra'], houses: [6], fields: bi('Interventional cardiology (angioplasty, laparoscopic work)', 'इंटरवेंशनल कार्डियोलॉजी (एंजियोप्लास्टी, लैप्रोस्कोपिक काम)'), note: bi('A cardiologist, but not open-heart surgery.', 'हृदय विशेषज्ञ, पर ओपन हार्ट सर्जरी नहीं।') },
  { id: 'med-me-ke-8', group: 'medical', planets: ['Me', 'Ke'], houses: [8], fields: bi('Neuro physician', 'न्यूरो फिजिशियन'), note: bi('Nerves need Mercury.', 'नसों के लिए बुध ज़रूरी।') },
  { id: 'med-ma-me-ke-8', group: 'medical', planets: ['Ma', 'Me', 'Ke'], houses: [8], fields: bi('Neurosurgeon', 'न्यूरो सर्जन'), note: bi('The neuro physician plus Mars.', 'न्यूरो फिजिशियन के साथ मंगल।') },
  { id: 'med-ve-mo-5-8', group: 'medical', planets: ['Ve', 'Mo'], houses: [5, 8], fields: bi('Gynaecology', 'स्त्री रोग विशेषज्ञ'), note: bi('Reproduction (Venus) and fluids (Moon).', 'प्रजनन (शुक्र) और द्रव (चंद्र)।') },
  { id: 'med-ve-ju-5', group: 'medical', planets: ['Ve', 'Ju'], houses: [5], fields: bi('Fertility specialist', 'प्रजनन विशेषज्ञ'), note: bi('The 5th is children.', '5वां संतान है।') },
  { id: 'med-ve-mo-6', group: 'medical', planets: ['Ve', 'Mo'], houses: [6], fields: bi('Dermatology (skin specialist)', 'त्वचा रोग विशेषज्ञ'), note: bi('Skin wants Venus; Mercury is not needed here.', 'त्वचा के लिए शुक्र; यहां बुध की ज़रूरत नहीं।') },
  { id: 'med-ve-ra-10', group: 'medical', planets: ['Ve', 'Ra'], houses: [10], fields: bi('Cosmetic medicine, laser and minor aesthetic procedures', 'कॉस्मेटिक चिकित्सा, लेज़र और छोटी सौंदर्य प्रक्रियाएं'), note: bi('Modern technique (Rahu) with beauty (Venus).', 'आधुनिक तकनीक (राहु) के साथ सौंदर्य (शुक्र)।') },
  { id: 'med-me-ke-6', group: 'medical', planets: ['Me', 'Ke'], houses: [6], fields: bi('Radiology', 'रेडियोलॉजी'), note: bi('Precise reading of images.', 'छवियों का सटीक पठन।') },
  { id: 'med-me-sa-6', group: 'medical', planets: ['Me', 'Sa'], houses: [6], fields: bi('Pathology, laboratory analysis', 'पैथोलॉजी, प्रयोगशाला विश्लेषण'), note: bi('Reports (Mercury) and the routine of the lab (Saturn).', 'रिपोर्ट (बुध) और प्रयोगशाला की दिनचर्या (शनि)।') },
  { id: 'med-me-ra-8', group: 'medical', planets: ['Me', 'Ra'], houses: [8], fields: bi('Microbiology', 'माइक्रोबायोलॉजी'), note: bi('The unseen (8th) through modern tools (Rahu).', 'अदृश्य (8वां) आधुनिक साधनों (राहु) से।') },
  { id: 'med-ma-ra-6', group: 'medical', planets: ['Ma', 'Ra'], houses: [6], fields: bi('Emergency and trauma care, ICU', 'आपात और ट्रॉमा देखभाल, आईसीयू'), note: bi('Speed and machines.', 'गति और मशीनें।') },
  { id: 'med-ju-ke-12', group: 'medical', planets: ['Ju', 'Ke'], houses: [12], fields: bi('Ayurveda with spiritual healing', 'आध्यात्मिक उपचार के साथ आयुर्वेद'), note: bi('Alternative healing through Jupiter and Ketu.', 'गुरु और केतु से वैकल्पिक उपचार।') },
  { id: 'med-mo-ke-9', group: 'medical', planets: ['Mo', 'Ke'], houses: [9], fields: bi('Energy healing', 'ऊर्जा उपचार'), note: bi('Healing through faith and the subtle body.', 'आस्था और सूक्ष्म शरीर से उपचार।') },
  { id: 'med-sa-ra-8', group: 'medical', planets: ['Sa', 'Ra'], houses: [8], fields: bi('Oncology', 'कैंसर रोग विशेषज्ञ'), note: bi('Chronic (Saturn) and the hard to diagnose (Rahu).', 'पुराना (शनि) और कठिन निदान (राहु)।') },
  { id: 'med-dental-2', group: 'medical', planets: ['Me', 'Sa'], houses: [2], fields: bi('Dentistry (Mercury adds aesthetic dentistry)', 'दंत चिकित्सा (बुध से सौंदर्य दंत चिकित्सा)'), note: bi('Teeth sit in the 2nd; Venus, Mercury, Saturn and Mars on the 2nd are the dental pointers.', 'दांत 2रे में; 2रे पर शुक्र, बुध, शनि और मंगल दंत संकेत।') },
  { id: 'med-nursing', group: 'medical', planets: ['Sa', 'Mo'], houses: [6, 12], fields: bi('Nursing and hospital care', 'नर्सिंग और अस्पताल देखभाल'), note: bi('Saturn is steady service; the Moon is care. Saturn alone on the 6th or 12th also leans to nursing.', 'शनि निरंतर सेवा; चंद्र देखभाल। 6ठे या 12वें पर अकेला शनि भी नर्सिंग की ओर।') },
  { id: 'med-pharmacy', group: 'medical', planets: ['Mo', 'Me'], houses: [6, 12], fields: bi('Pharmacy, medicines, a chemist shop', 'फार्मेसी, दवाएं, दवा की दुकान'), note: bi('The Moon is fluids and medicine; Mercury is trade and formulas.', 'चंद्र द्रव और दवा; बुध व्यापार और सूत्र।') },
  { id: 'med-paediatrics', group: 'medical', planets: ['Me', 'Su'], houses: [5], fields: bi('Paediatrics (children\'s doctor)', 'बाल रोग विशेषज्ञ'), note: bi('Mercury is the child; the 5th is children; the Sun makes the doctor.', 'बुध बालक; 5वां संतान; सूर्य डॉक्टर बनाता है।') },
  { id: 'med-neonatal', group: 'medical', planets: ['Mo', 'Ju'], houses: [5], fields: bi('Neonatal and newborn care', 'नवजात शिशु देखभाल'), note: bi('The Moon nurtures the newborn; Jupiter protects; the 5th is children.', 'चंद्र नवजात का पोषण; गुरु रक्षा; 5वां संतान।') },
  { id: 'med-vet', group: 'medical', planets: ['Me', 'Sa'], houses: [], fields: bi('Veterinary doctor (also Mercury with Ketu)', 'पशु चिकित्सक (बुध-केतु भी)'), note: bi('Mercury with Saturn or Ketu.', 'बुध के साथ शनि या केतु।') },
]

/** Nakshatra refinements taught in class (planet + nakshatra index 0–26). */
export const NAK_SPECIAL: { planets: GrahaId[]; nak: number; text: Bi }[] = [
  { planets: ['Me'], nak: 8, text: bi('Mercury in Ashlesha: manipulation and strategy, coding, banking, cyber expertise.', 'अश्लेषा का बुध: रणनीति और चालाकी, कोडिंग, बैंकिंग, साइबर विशेषज्ञता।') },
  { planets: ['Me'], nak: 12, text: bi('Mercury in Hasta: skill of the hands — surgeon or craftsman.', 'हस्त का बुध: हाथ का कौशल — सर्जन या शिल्पकार।') },
  { planets: ['Me'], nak: 6, text: bi('Mercury in Punarvasu: guidance — consultant or advisor.', 'पुनर्वसु का बुध: मार्गदर्शन — सलाहकार।') },
  { planets: ['Ma', 'Ke'], nak: 0, text: bi('Mars with Ketu in Ashwini: emergency doctor.', 'अश्विनी में मंगल-केतु: आपात चिकित्सक।') },
  { planets: ['Ma', 'Ke'], nak: 2, text: bi('Mars with Ketu in Krittika: surgeon.', 'कृत्तिका में मंगल-केतु: सर्जन।') },
  { planets: ['Ma', 'Ke'], nak: 17, text: bi('Mars with Ketu in Jyeshtha: senior surgeon or specialist.', 'ज्येष्ठा में मंगल-केतु: वरिष्ठ सर्जन या विशेषज्ञ।') },
  { planets: ['Su'], nak: 0, text: bi('Sun in Ashwini: quick, surgical medicine.', 'अश्विनी का सूर्य: तेज़, शल्य चिकित्सा।') },
]

export const MEDICAL_ROLES = {
  Su: bi('vitality, the physician', 'जीवनी शक्ति, चिकित्सक'),
  Mo: bi('fluids, mind, nursing, pharmacy', 'द्रव, मन, नर्सिंग, फार्मेसी'),
  Ma: bi('surgery, blood, cutting', 'शल्य चिकित्सा, रक्त, काटना'),
  Me: bi('diagnosis, reports, analysis, children\'s medicine, teeth and smile', 'निदान, रिपोर्ट, विश्लेषण, बाल चिकित्सा, दांत और मुस्कान'),
  Ju: bi('healing, consultation, chronic care, digestion', 'उपचार, परामर्श, पुरानी देखभाल, पाचन'),
  Ve: bi('reproduction, cosmetics, beauty', 'प्रजनन, कॉस्मेटिक, सौंदर्य'),
  Sa: bi('chronic disease, bones, nerves, nursing', 'पुराने रोग, हड्डियां, नसें, नर्सिंग'),
  Ra: bi('advanced machines, undiagnosed disease, robotic and tech-driven treatment', 'उन्नत मशीनें, अज्ञात रोग, रोबोटिक और तकनीकी उपचार'),
  Ke: bi('precision, surgery', 'सटीकता, शल्य चिकित्सा'),
} as Record<GrahaId, Bi>

// ── The method, in order ──

export interface MethodStep { id: string; title: Bi; houses: number[]; text: Bi }

export const METHOD: MethodStep[] = [
  { id: 'lagna', title: bi('Lagna and lagna lord', 'लग्न और लग्नेश'), houses: [1], text: bi('Never skip it: the whole personality sits here, and the lagna lord shows the direction of that personality.', 'कभी न छोड़ें: पूरा व्यक्तित्व यहीं है, और लग्नेश उस व्यक्तित्व की दिशा।') },
  { id: 'karma', title: bi('10th house and 10th lord', '10वां भाव और दशमेश'), houses: [10], text: bi('Decide the karma first: the playground of action, its occupants, its aspects and where its lord sits.', 'पहले कर्म तय करें: कर्म का मैदान, उसमें बैठे ग्रह, दृष्टियां और स्वामी कहां है।') },
  { id: 'mode', title: bi('Job or business: 6th against 7th', 'नौकरी या व्यापार: 6वां बनाम 7वां'), houses: [6, 7], text: bi('The 6th is service, the 7th is trade, the market, public dealing and independent work. Compare their lords.', '6वां सेवा, 7वां व्यापार, बाज़ार, जन व्यवहार और स्वतंत्र काम। उनके स्वामियों की तुलना करें।') },
  { id: 'skill', title: bi('Skill set: 3rd and 5th', 'कौशल: 3रा और 5वां'), houses: [3, 5], text: bi('Skills must line up with the 10th or its lord (or through the nakshatra); otherwise skill and field drift apart.', 'कौशल 10वें या उसके स्वामी से (या नक्षत्र से) मेल खाना चाहिए; नहीं तो कौशल और क्षेत्र अलग हो जाते हैं।') },
  { id: 'income', title: bi('Income: 2nd and 11th', 'आय: 2रा और 11वां'), houses: [2, 11], text: bi('The first income needs the 2nd active together with the 6th or 10th; the 11th is the gain.', 'पहली आय के लिए 6वें या 10वें के साथ 2रा सक्रिय होना चाहिए; 11वां लाभ है।') },
  { id: 'muscles', title: bi('Muscles and bones: 4, 8, 9, 12', 'मांसपेशी और हड्डियां: 4, 8, 9, 12'), houses: [4, 8, 9, 12], text: bi('Stay at the birthplace or leave it, settle abroad or not, sudden turns, the boss and government.', 'जन्मस्थान में रहें या छोड़ें, विदेश में बसें या नहीं, अचानक मोड़, बॉस और सरकार।') },
  { id: 'combos', title: bi('Planets and combinations', 'ग्रह और योग'), houses: [], text: bi('Only after the structure is set: which lords are linked to whom and where. The psychology of the dominant planet comes first.', 'ढांचा तय होने के बाद ही: कौन से स्वामी किससे और कहां जुड़े। प्रमुख ग्रह का मनोविज्ञान पहले।') },
  { id: 'd10', title: bi('D10 to confirm', 'पुष्टि के लिए डी10'), houses: [], text: bi('D1 already shows how and how far; the D10 only confirms. Then integrate the D10 back into the D1.', 'डी1 पहले ही कैसे और कितना दिखाता है; डी10 केवल पुष्टि करता है। फिर डी10 को डी1 से जोड़ें।') },
  { id: 'timing', title: bi('Dasha and transit', 'दशा और गोचर'), houses: [], text: bi('Decision, mindset and timing make the career. Find the planet that drops and lifts, then read its periods.', 'निर्णय, मानसिकता और समय करियर बनाते हैं। गिराने और उठाने वाला ग्रह खोजें, फिर उसकी दशाएं पढ़ें।') },
]

// ── Notes library (class teachings, nothing chart-specific) ──

export interface NoteSection { id: string; title: Bi; items: Bi[] }

export const NOTES: NoteSection[] = [
  { id: 'basics', title: bi('What profession means', 'पेशे का अर्थ'), items: [
    bi('Profession is part of karma: the way a person earns a livelihood and builds wealth.', 'पेशा कर्म का हिस्सा है: व्यक्ति आजीविका कैसे कमाता और धन कैसे बनाता है।'),
    bi('Order of reading: karma → skill set → income → effort → direction; with growth come duties, family and responsibility.', 'पढ़ने का क्रम: कर्म → कौशल → आय → प्रयास → दिशा; आगे बढ़ने के साथ कर्तव्य, परिवार और ज़िम्मेदारी जुड़ते हैं।'),
    bi('A strong 10th does not mean a job, and a strong 6th does not mean only a job.', 'बलवान 10वें का अर्थ नौकरी नहीं, और बलवान 6वें का अर्थ केवल नौकरी नहीं।'),
    bi('A planet is never the profession: it can be the skill, the mindset, the karma or the industry.', 'ग्रह कभी पेशा नहीं: वह कौशल, मानसिकता, कर्म या उद्योग हो सकता है।'),
    bi('The same combination gives the same energy in different industries — the same pair can make a labourer or a builder.', 'एक ही योग अलग उद्योगों में वही ऊर्जा देता है — एक ही जोड़ी मज़दूर भी बना सकती है और बिल्डर भी।'),
    bi('Catch the energy and the pattern, not the significations; significations come last.', 'ऊर्जा और पैटर्न पकड़ें, कारकत्व नहीं; कारकत्व अंत में।'),
  ] },
  { id: 'three', title: bi('Decision, mindset, timing', 'निर्णय, मानसिकता, समय'), items: [
    bi('Only three things make a career: the decision, the mindset and the timing. Breaks, transformations and full turns also run on these three.', 'करियर केवल तीन चीज़ों से बनता है: निर्णय, मानसिकता और समय। विराम, रूपांतरण और पूरा मोड़ भी इन्हीं से।'),
    bi('The dominant planet prepares the mindset; know its psychology first.', 'प्रमुख ग्रह मानसिकता तैयार करता है; पहले उसका मनोविज्ञान समझें।'),
    bi('One event can be taken negatively or positively; the mindset it builds drives the effort, and effort brings results.', 'एक घटना को नकारात्मक या सकारात्मक लिया जा सकता है; उससे बनी मानसिकता प्रयास चलाती है, और प्रयास से परिणाम।'),
    bi('Most people pick a career with no proper decision, mindset or timing; a few are sure from the start.', 'अधिकतर लोग बिना सही निर्णय, मानसिकता या समय के करियर चुनते हैं; कुछ ही शुरू से निश्चित होते हैं।'),
  ] },
  { id: 'layers', title: bi('Layers of a profession', 'पेशे की परतें'), items: [
    bi('Where to go: what to do in life, how many jobs, when stability comes.', 'कहां जाना है: जीवन में क्या करना है, कितनी नौकरियां, स्थिरता कब।'),
    bi('Can the profession sustain me and my family by our social needs?', 'क्या पेशा सामाजिक ज़रूरतों के अनुसार मुझे और मेरे परिवार को पाल सकता है?'),
    bi('Continuous success, or collapse and failure somewhere?', 'निरंतर सफलता, या कहीं पतन और असफलता?'),
    bi('A position from which I can help others besides myself.', 'ऐसी स्थिति जहां से अपने साथ दूसरों का भी भला कर सकूं।'),
    bi('Lineage: which child carries the family line forward, who collapses, who comes back.', 'वंश परंपरा: कौन सी संतान परिवार की परंपरा आगे ले जाएगी, कौन गिरेगा, कौन लौटेगा।'),
    bi('Whether the profession lets one take care of parents.', 'क्या पेशा माता-पिता की देखभाल करने देगा।'),
    bi('A collapse of income collapses identity, authority, stability and social standing together.', 'आय का पतन पहचान, अधिकार, स्थिरता और सामाजिक प्रतिष्ठा को साथ गिरा देता है।'),
  ] },
  { id: 'hierarchy', title: bi('Bottom, middle, top', 'नीचे, बीच, शीर्ष'), items: [
    bi('Bottom to middle is the comfortable phase — everyone gets there.', 'नीचे से बीच तक आरामदायक चरण — सब पहुंचते हैं।'),
    bi('Middle to top is the hard fight: vacuum, lobbying, networking, relations and internal politics begin.', 'बीच से शीर्ष कठिन लड़ाई: खालीपन, लॉबिंग, नेटवर्किंग, संबंध और अंदरूनी राजनीति शुरू।'),
    bi('Check: dignity of the 10th lord, strength of the 10th, career stability of Saturn, dasha support, a strong 11th aligned with the 10th, Saturn or the 2nd.', 'देखें: दशमेश की गरिमा, 10वें का बल, शनि की करियर स्थिरता, दशा का साथ, 10वें, शनि या 2रे से जुड़ा बलवान 11वां।'),
  ] },
  { id: 'd10', title: bi('D10 (dashamsha)', 'डी10 (दशांश)'), items: [
    bi('D10 tells how and how far; D1 tells the same, D10 only confirms.', 'डी10 बताता है कैसे और कितना; डी1 भी यही बताता है, डी10 केवल पुष्टि करता है।'),
    bi('D10 lagna: the personality of the career — the way of working, not the person.', 'डी10 लग्न: करियर का व्यक्तित्व — काम करने का तरीका, व्यक्ति नहीं।'),
    bi('D10 10th: the work environment, recognition and whether one is identified by one\'s karma.', 'डी10 का 10वां: कार्य वातावरण, पहचान और कर्म से पहचाना जाएगा या नहीं।'),
    bi('Link D1 and D10 through planets: is the D1 10th lord strong in the D10?', 'डी1 और डी10 को ग्रहों से जोड़ें: क्या डी1 का दशमेश डी10 में बलवान है?'),
    bi('D1 strong, D10 weak: struggle. D1 weak, D10 strong: early struggle, later success and a good rise. Both weak: an unstable career.', 'डी1 बलवान, डी10 कमज़ोर: संघर्ष। डी1 कमज़ोर, डी10 बलवान: पहले संघर्ष, बाद में सफलता और अच्छा उत्थान। दोनों कमज़ोर: अस्थिर करियर।'),
    bi('Do not read the D10 6th as the job — it shows daily struggles of the work.', 'डी10 के 6ठे को नौकरी न पढ़ें — वह काम के रोज़ के संघर्ष दिखाता है।'),
    bi('Where the D10 10th sign falls in the D1 links the two charts.', 'डी10 की 10वीं राशि डी1 में कहां पड़ती है, यह दोनों कुंडलियों को जोड़ता है।'),
    bi('If D1 is not decoded, jumping to D9, D10 or D12 will not catch anything.', 'डी1 समझे बिना डी9, डी10 या डी12 पर कूदने से कुछ नहीं पकड़ में आएगा।'),
  ] },
  { id: 'karma', title: bi('Three layers of karma', 'कर्म की तीन परतें'), items: [
    bi('Prarabdha: the fixed work pattern one must do — D1 10th house and 10th lord. Whatever the job, this pattern repeats.', 'प्रारब्ध: निश्चित कार्य पैटर्न जो करना ही है — डी1 का 10वां भाव और दशमेश। नौकरी कोई भी हो, यह पैटर्न दोहराता है।'),
    bi('Kriyamana: the current action — the D10.', 'क्रियमाण: वर्तमान कर्म — डी10।'),
    bi('Sanchita: the hidden talent — the nakshatras of the birth Moon and the 10th lord.', 'संचित: छिपी प्रतिभा — जन्म चंद्र और दशमेश के नक्षत्र।'),
    bi('When D1, D10 and the karakamsha line up, the person becomes distinguished; when they do not, life runs with periodic confusion.', 'जब डी1, डी10 और कारकांश मेल खाते हैं, व्यक्ति विशिष्ट बनता है; न मिलें तो जीवन समय-समय की उलझन के साथ चलता है।'),
    bi('Direction of karma: lagna lord (personality), 10th lord (karma) and Moon (emotional engagement). All three aligned — nothing stops success; a clash — confusion and quick career shifts.', 'कर्म की दिशा: लग्नेश (व्यक्तित्व), दशमेश (कर्म) और चंद्र (भावनात्मक जुड़ाव)। तीनों मेल में — सफलता को कोई नहीं रोकता; टकराव — उलझन और जल्दी करियर बदलाव।'),
    bi('A dual-sign 10th (any sign but Cancer or Leo) means the soul balances two karmic themes — the two houses its lord rules.', 'द्वि-स्वामी 10वां (कर्क या सिंह को छोड़ कोई भी राशि) — आत्मा दो कार्मिक विषयों को संतुलित करती है, उसके स्वामी के दो भाव।'),
  ] },
  { id: 'indicators', title: bi('Invisible indicators', 'अदृश्य संकेतक'), items: [
    bi('Rahu decides the future profession, Jupiter the traditional one, Saturn the labour, structure and discipline.', 'राहु भविष्य का पेशा तय करता है, गुरु पारंपरिक, शनि श्रम, ढांचा और अनुशासन।'),
    bi('If Rahu is the strongest across the career systems (10th, its lord, Sun, Saturn, D10, arudha lagna, A10) it makes a creator in an unconventional field; no politician without Rahu.', 'यदि करियर तंत्रों (10वां, उसका स्वामी, सूर्य, शनि, डी10, आरूढ़ लग्न, ए10) में राहु सबसे बलवान हो तो अपरंपरागत क्षेत्र में सर्जक; राहु के बिना कोई राजनेता नहीं।'),
    bi('The Moon is the satisfaction indicator: everything strong but a weak Moon — money stays, satisfaction does not.', 'चंद्र संतोष का संकेतक: सब बलवान पर चंद्र कमज़ोर — पैसा रहेगा, संतोष नहीं।'),
    bi('Saturn decides the duration in a field or industry; an afflicted Saturn brings job changes even without links to the 10th; a strong Saturn gives long-term stability.', 'शनि किसी क्षेत्र या उद्योग में अवधि तय करता है; पीड़ित शनि 10वें से जुड़े बिना भी नौकरी बदलवाता है; बलवान शनि दीर्घकालिक स्थिरता देता है।'),
    bi('A dominant Saturn gives success after 35; Saturn in a kendra lets life grow suddenly after 50.', 'प्रमुख शनि 35 के बाद सफलता देता है; केंद्र में शनि 50 के बाद अचानक वृद्धि देता है।'),
    bi('The strongest planet active in dasha runs a parallel profession — a job plus consultancy, a side business, an app built after office hours.', 'दशा में सक्रिय सबसे बलवान ग्रह साथ-साथ दूसरा पेशा चलाता है — नौकरी के साथ परामर्श, साइड बिज़नेस, दफ्तर के बाद बना ऐप।'),
  ] },
  { id: 'functional', title: bi('Functional nature and lordship', 'कार्यात्मक स्वभाव और स्वामित्व'), items: [
    bi('Functional lordship is greater than natural nature.', 'कार्यात्मक स्वामित्व प्राकृतिक स्वभाव से बड़ा है।'),
    bi('A planet gives results in three layers: natural nature, functional role, context (where, with whom, aspected by whom). Context is where people are fooled.', 'ग्रह तीन परतों में फल देता है: प्राकृतिक स्वभाव, कार्यात्मक भूमिका, संदर्भ (कहां, किसके साथ, कौन देख रहा)। संदर्भ में ही लोग धोखा खाते हैं।'),
    bi('A planet first activates the house it sits in, then the house it owns, then its natural karakatva.', 'ग्रह पहले वह भाव सक्रिय करता है जहां बैठा, फिर जिसका स्वामी, फिर अपना प्राकृतिक कारकत्व।'),
    bi('Kendras are the field of manifestation. A benefic kendra lord gives comfort but not growth; a malefic kendra lord gives no comfort but pushes, and then gives growth.', 'केंद्र प्रकटीकरण का क्षेत्र हैं। शुभ केंद्रेश आराम देता है पर वृद्धि नहीं; पाप केंद्रेश आराम नहीं देता पर धकेलता है, फिर वृद्धि देता है।'),
    bi('Dual lordship: the house that activates first (placement, aspect, dasha, nakshatra, dispositor, moolatrikona, 5th and 9th from the planet) gives first — often both together, with different intensity.', 'द्वि-स्वामित्व: जो भाव पहले सक्रिय हो (स्थिति, दृष्टि, दशा, नक्षत्र, राशीश, मूल त्रिकोण, ग्रह से 5वां और 9वां) वह पहले फल देता है — अक्सर दोनों साथ, अलग तीव्रता से।'),
    bi('Strong planet: its natural nature dominates. Weak planet: its functional role dominates. A strong Jupiter as 8th lord gives secret knowledge; a weak one creates problems.', 'बलवान ग्रह: प्राकृतिक स्वभाव हावी। कमज़ोर ग्रह: कार्यात्मक भूमिका हावी। बलवान गुरु 8वें का स्वामी हो तो गुप्त ज्ञान; कमज़ोर हो तो समस्याएं।'),
    bi('A yoga karaka that is weak gives confusion; strong, extraordinary success. A yoga alone does nothing — strength and the flowing energy matter.', 'कमज़ोर योगकारक उलझन देता है; बलवान, असाधारण सफलता। केवल योग से कुछ नहीं — बल और बहती ऊर्जा मायने रखते हैं।'),
    bi('Malefics give short-term pain and long-term power.', 'पाप ग्रह अल्पकालिक कष्ट और दीर्घकालिक शक्ति देते हैं।'),
    bi('When the house lord and the house karaka disagree, the stronger one wins.', 'जब भावेश और भाव कारक असहमत हों, बलवान जीतता है।'),
    bi('Badhaka is a karmic checkpoint: it does not stop, it redirects — a new start or a new approach after blockages.', 'बाधक कार्मिक चेकपॉइंट है: रोकता नहीं, दिशा बदलता है — रुकावटों के बाद नई शुरुआत या नया तरीका।'),
    bi('Today a debilitated planet does not necessarily give negative results; read where it sits — a debilitated Jupiter is comfortable in the 11th.', 'आज नीच ग्रह आवश्यक रूप से बुरा फल नहीं देता; देखें कहां बैठा — नीच गुरु 11वें में सहज है।'),
  ] },
  { id: 'chain', title: bi('The chain of a house lord', 'भावेश की श्रृंखला'), items: [
    bi('A house lord never works alone; it builds a network: house lord → its dispositor → its nakshatra lord → the dasha lord.', 'भावेश कभी अकेला काम नहीं करता; वह नेटवर्क बनाता है: भावेश → उसका राशीश → उसका नक्षत्र स्वामी → दशा स्वामी।'),
    bi('The last planet of the chain plays an important role — Mercury in Scorpio brings Mars in; Mars in Capricorn brings Saturn in.', 'श्रृंखला का अंतिम ग्रह महत्वपूर्ण — वृश्चिक का बुध मंगल को लाता है; मकर का मंगल शनि को।'),
    bi('A planet in another\'s sign is dependent; that is why one placement gives different results in different charts.', 'दूसरे की राशि में ग्रह आश्रित होता है; इसीलिए एक ही स्थिति अलग कुंडलियों में अलग फल देती है।'),
    bi('The house is the field, its lord the operator or controller.', 'भाव क्षेत्र है, उसका स्वामी संचालक या नियंत्रक।'),
  ] },
  { id: 'timing', title: bi('Triggers and phases', 'ट्रिगर और चरण'), items: [
    bi('A transit planet touching the exact natal degree of the 10th lord, the Sun or Saturn gives an exact-date event.', 'गोचर ग्रह दशमेश, सूर्य या शनि के जन्म अंश को ठीक छुए तो सटीक तिथि की घटना।'),
    bi('The dasha lord transiting its own natal nakshatra shifts the career almost without warning.', 'दशा स्वामी अपने जन्म नक्षत्र से गोचर करे तो लगभग बिना चेतावनी करियर बदलता है।'),
    bi('Activation of the arudhas of the 8th and 10th decides which profession one enters.', '8वें और 10वें के आरूढ़ का सक्रिय होना तय करता है कि व्यक्ति किस पेशे में जाएगा।'),
    bi('Career phases: entry (2nd, 6th, 10th or their lords active), growth (2nd, 5th, 11th and Jupiter), break (6th, 8th, 12th plus Ketu), peak (10th, 5th, Saturn and Sun).', 'करियर चरण: प्रवेश (2, 6, 10 या उनके स्वामी सक्रिय), वृद्धि (2, 5, 11 और गुरु), विराम (6, 8, 12 और केतु), शिखर (10, 5, शनि और सूर्य)।'),
    bi('Hidden failures — even ones coming from the organisation — need the 6th (conflict), 8th (sudden change) and 12th (loss) active together; this triple activation brings job loss or business collapse.', 'छिपी असफलताओं — संस्था की ओर से आने वाली भी — के लिए 6वां (संघर्ष), 8वां (अचानक बदलाव) और 12वां (हानि) साथ सक्रिय; यह त्रिक सक्रियता नौकरी जाना या व्यापार ढहना लाती है।'),
    bi('Karmic houses: 5 (past life), 6 (debts), 8 (transformation), 9 (blessings, father), 10 (own karma), 12 (release). Thirty-odd years of dashas tied to one house is a karmic loop.', 'कार्मिक भाव: 5 (पूर्व जन्म), 6 (ऋण), 8 (रूपांतरण), 9 (आशीर्वाद, पिता), 10 (अपना कर्म), 12 (मुक्ति)। एक ही भाव से जुड़ी तीस-पैंतीस वर्ष की दशाएं कार्मिक चक्र हैं।'),
    bi('A loop breaks when the pattern stops repeating — when the lesson is learnt; read the dasha, the transit, degree activation and the pattern together.', 'चक्र तब टूटता है जब पैटर्न दोहराना बंद करे — जब सबक सीख लिया जाए; दशा, गोचर, अंश सक्रियता और पैटर्न साथ पढ़ें।'),
    bi('Find the planet that drops and lifts; the dasha follows from it — reverse calculation.', 'गिराने और उठाने वाला ग्रह खोजें; दशा उसी से निकलती है — उल्टी गणना।'),
  ] },
  { id: 'family', title: bi('Family karma and lineage', 'पारिवारिक कर्म और वंश'), items: [
    bi('The 9th is the father\'s karma, the 10th one\'s own, the 5th the past life. Connected, one carries the family profession; broken, one breaks the lineage.', '9वां पिता का कर्म, 10वां अपना, 5वां पूर्व जन्म। जुड़े हों तो परिवार का पेशा आगे; टूटे हों तो वंश परंपरा टूटती है।'),
    bi('Children\'s professions are hidden in the parents\' charts; the parents\' 5th and its lord also show what a child brings to their career.', 'संतान का पेशा माता-पिता की कुंडली में छिपा होता है; माता-पिता का 5वां और उसका स्वामी यह भी दिखाता है कि संतान उनके करियर में क्या लाती है।'),
    bi('A field can stay the same while the lineage breaks: the parent wrote poems, the child acts on screen — same karma (art), different line.', 'क्षेत्र वही रह सकता है जबकि वंश टूटे: माता-पिता कविता लिखते, संतान परदे पर अभिनय — वही कर्म (कला), अलग धारा।'),
    bi('Lineage and the father\'s karma are two different things. Lineage is the family profession itself (a doctor\'s child becomes a doctor, a shop passes on). Following the father\'s karma means taking the psychology of his work, not his job.', 'वंश परंपरा और पिता का कर्म दो अलग बातें हैं। वंश परंपरा परिवार का पेशा ही है (डॉक्टर का बच्चा डॉक्टर, दुकान आगे चलती है)। पिता का कर्म अपनाना उसके काम की मानसिकता लेना है, उसकी नौकरी नहीं।'),
    bi('Lineage continues when the 9th and 10th lords exchange signs or sit together in the 9th. A 2nd-house tie carries the family income along; an 8th-house tie breaks the line; a 12th-house tie carries it but with loss.', 'वंश तब चलता है जब नवमेश और दशमेश राशि परिवर्तन करें या साथ 9वें में बैठें। 2रे का संबंध परिवार की आय भी साथ लाता है; 8वें का संबंध धारा तोड़ता है; 12वें का संबंध धारा तो चलाता है पर हानि के साथ।'),
    bi('The lagna lord in the 9th gives the father\'s backing and support, not the family line itself.', 'लग्नेश 9वें में पिता का सहारा और समर्थन देता है, स्वयं वंश की धारा नहीं।'),
    bi('Jupiter and Saturn aspecting each other, while ruling the 5th and 8th, break the lineage and can pull toward renunciation. Confirm with Mars and the lords of its sign — they also show why the home was left.', 'गुरु और शनि की परस्पर दृष्टि, जब वे 5वें और 8वें के स्वामी हों, वंश तोड़ती है और संन्यास की ओर खींच सकती है। मंगल और उसकी राशि के स्वामी से पुष्टि करें — वे घर छोड़ने का कारण भी दिखाते हैं।'),
  ] },
  { id: 'education', title: bi('Education', 'शिक्षा'), items: [
    bi('2nd: values and lessons from home. 4th: schooling to the 12th standard. 5th: graduation — and the root of all education. 9th: post-graduation, specialisation and professional courses, short or long.', '2रा: घर के संस्कार। 4था: 12वीं तक स्कूली शिक्षा। 5वां: स्नातक — और सारी शिक्षा की जड़। 9वां: स्नातकोत्तर, विशेषज्ञता और पेशेवर पाठ्यक्रम, छोटे या लंबे।'),
    bi('For study abroad read the 12th, the 9th and the 5th; the 7th shows whether education outside is completed.', 'विदेश में पढ़ाई के लिए 12वां, 9वां और 5वां; 7वां दिखाता है कि बाहर की शिक्षा पूरी होगी या नहीं।'),
    bi('Getting admission and completing the degree are two different things; a retrograde Mercury makes completion take effort.', 'प्रवेश लेना और डिग्री पूरी करना दो अलग बातें; वक्री बुध पूरा करने में मेहनत कराता है।'),
  ] },
  { id: 'rules', title: bi('Class rules of thumb', 'कक्षा के व्यावहारिक नियम'), items: [
    bi('7th lord in the 8th in Moola: the first business fails badly, the second succeeds.', '8वें में मूल नक्षत्र का सप्तमेश: पहला व्यापार बुरी तरह विफल, दूसरा सफल।'),
    bi('When the 7th does not allow business but the karma and mindset are business: work a job for at least three or seven years first (Saturn exalts in the 7th).', 'जब 7वां व्यापार न होने दे पर कर्म और मानसिकता व्यापार की हो: पहले कम से कम तीन या सात वर्ष नौकरी करें (शनि 7वें में उच्च)।'),
    bi('When Saturn rules the chart (the yogakaraka or the strongest planet), seven years of service come first and business after; a job that will not come is often the native\'s own laziness — today\'s work put off to tomorrow. Name that cause gently.', 'जब शनि कुंडली पर राज करे (योगकारक या सबसे बली ग्रह), पहले सात साल सेवा, व्यापार उसके बाद; जो नौकरी नहीं मिलती वह अक्सर जातक का अपना आलस होता है — आज का काम कल पर। यह कारण नरमी से बताएं।'),
    bi('Some charts do well in business only in a family member\'s name — read it as a counselling option, not a rule.', 'कुछ कुंडलियां केवल परिवार के किसी सदस्य के नाम पर व्यापार में अच्छा करती हैं — इसे परामर्श विकल्प की तरह पढ़ें, नियम नहीं।'),
    bi('No D1–D10 alignment: change the industry or field to find success.', 'डी1–डी10 मेल नहीं: सफलता के लिए उद्योग या क्षेत्र बदलें।'),
    bi('To recover in the same business, Jupiter\'s support is essential. The planet that makes it fall also makes it rise.', 'उसी व्यापार में उबरने के लिए गुरु का साथ ज़रूरी। जो ग्रह गिराता है वही उठाता भी है।'),
    bi('A complete restart or repeated pivots show a strong 8th.', 'पूरी तरह नई शुरुआत या बार-बार दिशा बदलना बलवान 8वां दिखाता है।'),
    bi('Rahu always changes careers but does not always give foreign or multinational work, and it does not always delay.', 'राहु हमेशा करियर बदलता है पर हमेशा विदेशी या बहुराष्ट्रीय काम नहीं देता, और हमेशा देरी नहीं करता।'),
    bi('"Ketu × Gemini = 3 × 3 = nine professions" is a myth; read the pattern, not arithmetic.', '"केतु × मिथुन = 3 × 3 = नौ पेशे" एक भ्रम है; पैटर्न पढ़ें, अंकगणित नहीं।'),
    bi('Speculation (trading, lottery-like lines) needs the 5th, 8th and 11th connected; loss after profit is also seen there.', 'सट्टा (ट्रेडिंग आदि) के लिए 5, 8, 11 जुड़े; लाभ के बाद हानि भी वहीं दिखती है।'),
    bi('Government: the Sun with the 10th, its nakshatras, and a 9th–10th link (dharma plus karma) — where a signature reaches the public. Sun, Saturn and Mars confirm it.', 'सरकार: 10वें से सूर्य, उसके नक्षत्र, और 9–10 संबंध (धर्म और कर्म) — जहां हस्ताक्षर जनता तक पहुंचे। सूर्य, शनि और मंगल पुष्टि करते हैं।'),
    bi('Sports and physical education: the 2nd and 3rd first, then the 10th and 12th.', 'खेल और शारीरिक शिक्षा: पहले 2रा और 3रा, फिर 10वां और 12वां।'),
    bi('Saturn in management gives strategic roles, operations and project management units.', 'प्रबंधन में शनि रणनीतिक भूमिका, संचालन और परियोजना प्रबंधन इकाइयां देता है।'),
    bi('Saturn on the lagna (well placed) makes a person look younger than their age.', 'लग्न पर (अच्छी स्थिति में) शनि व्यक्ति को उम्र से कम दिखाता है।'),
    bi('Job loss: the dasha lords touch the 8th or 12th. If the 4th lord also acts as a maraka (rules or sits in the 2nd or 7th), the next job comes away from home — search after relocating, not from home.', 'नौकरी जाना: दशा स्वामी 8वें या 12वें को छूते हैं। यदि चतुर्थेश मारक भी हो (2रे या 7वें का स्वामी हो या वहां बैठा हो), तो अगली नौकरी घर से दूर मिलती है — घर बैठकर नहीं, स्थान बदलकर खोजें।'),
    bi('A uniform worn for discipline is read from Saturn; a uniform worn for force and action is read from Mars.', 'अनुशासन की वर्दी शनि से पढ़ी जाती है; बल और कार्रवाई की वर्दी मंगल से।'),
    bi('Rahu with the 3rd house points to content creation; the Moon in the 5th or an exchange with it adds creativity.', '3रे भाव के साथ राहु कंटेंट निर्माण की ओर; 5वें में चंद्र या उससे राशि परिवर्तन रचनात्मकता जोड़ता है।'),
    bi('Land and property: Mars, Saturn and the Sun on the 4th give land; Ketu in the 4th can mean farmland. Mars and the 4th must be active in the dasha; Jupiter, Ketu and Saturn periods delay it.', 'भूमि और संपत्ति: 4थे पर मंगल, शनि और सूर्य भूमि देते हैं; 4थे में केतु खेती की ज़मीन भी हो सकता है। दशा में मंगल और 4था सक्रिय हों; गुरु, केतु और शनि की दशाएं देर कराती हैं।'),
    bi('Temple: Jupiter in the 9th aspecting the Sun and Mars in the 3rd — the person builds a temple, small or large.', 'मंदिर: 9वें में गुरु की दृष्टि 3रे में बैठे सूर्य-मंगल पर — व्यक्ति मंदिर बनवाता है, छोटा हो या बड़ा।'),
    bi('The 6th shows promotions (more than the 5th), suspension, termination, being forced to resign and premature retirement: it is the 9th from the 10th, the destiny of the job.', '6ठा पदोन्नति (5वें से अधिक), निलंबन, बर्खास्तगी, इस्तीफ़े पर विवश होना और समय से पहले सेवानिवृत्ति दिखाता है: यह 10वें से 9वां, नौकरी का भाग्य है।'),
    bi('Transfers: read from the 5th to the 6th, with movable and fixed signs. The 4th tied to the 9th or 10th: the job changes and the city is left too.', 'तबादले: 5वें से 6ठे तक, चर और स्थिर राशियों के साथ पढ़ें। 4था 9वें या 10वें से जुड़ा: नौकरी बदलती है और शहर भी छूटता है।'),
    bi('The 3rd is the 9th from the 7th — the fortune of a business. A 3rd-house period is also tense for the father (7th from the 9th).', '3रा 7वें से 9वां है — व्यापार का भाग्य। 3रे भाव की दशा पिता के लिए भी तनाव भरी (9वें से 7वां)।'),
    bi('If D1 has no business yoga, the D10 cannot create one: at most a side business in a spouse\'s, sibling\'s or parent\'s name, which runs only as long as that dasha.', 'यदि डी1 में व्यापार का योग नहीं, तो डी10 उसे नहीं बना सकता: अधिक से अधिक जीवनसाथी, भाई-बहन या माता-पिता के नाम पर साइड बिज़नेस, जो उसी दशा तक चलता है।'),
    bi('A side business with a job: Mercury involved with the 6th and 7th (and the D10 10th); Rahu triggers the side income and Saturn supports it.', 'नौकरी के साथ साइड बिज़नेस: बुध 6ठे और 7वें (और डी10 के 10वें) से जुड़ा; राहु साइड आय का ट्रिगर, शनि सहारा।'),
    bi('Count the planets tied to the wealth houses: many of them mean many jobs or works, not necessarily much money.', 'धन भावों से जुड़े ग्रह गिनें: अधिक ग्रह यानी कई नौकरियां या काम, ज़रूरी नहीं कि अधिक धन।'),
    bi('Moon and Mercury both weak or afflicted (together or apart): responsibility is taken but rarely completed — of a spouse, children, a home or a post.', 'चंद्र और बुध दोनों कमज़ोर या पीड़ित (साथ हों या अलग): ज़िम्मेदारी ली जाती है पर कम ही पूरी होती है — जीवनसाथी, बच्चों, घर या पद की।'),
    bi('A Moon with Ketu escapes Kemadruma, even with no planet on either side: the shadow planets can turn a chart around.', 'केतु के साथ चंद्र केमद्रुम से बचता है, भले दोनों ओर कोई ग्रह न हो: छाया ग्रह पूरी कुंडली पलट सकते हैं।'),
    bi('Gandanta nakshatras (Ashlesha, Magha, Moola and their pairs) and a birth at the junction of two tithis disturb the profession — for example a night birth between Panchami and Shashthi.', 'गंडांत नक्षत्र (अश्लेषा, मघा, मूल और उनके जोड़े) और दो तिथियों के मिलन पर जन्म पेशे को बिगाड़ते हैं — जैसे पंचमी और षष्ठी की रात का जन्म।'),
    bi('Disease is not only the 6th: all twelve houses and all nine planets can give it. Saturn and Mars aspecting together, with Rahu in a trine to Saturn, gives major health issues that interrupt work.', 'रोग केवल 6ठे से नहीं: बारहों भाव और नौ ग्रह दे सकते हैं। शनि और मंगल की साथ दृष्टि, और शनि से त्रिकोण में राहु, काम रोकने वाली बड़ी स्वास्थ्य समस्या देता है।'),
  ] },
  { id: 'medical', title: bi('Medical profession', 'चिकित्सा पेशा'), items: [
    bi('Houses: 6th (disease), 8th (surgery, hidden disease), 12th (hospital), 10th (the main karma). Support: 5th (diagnosis), 3rd (the hand that operates and examines), 11th (income).', 'भाव: 6वां (रोग), 8वां (शल्य, छिपा रोग), 12वां (अस्पताल), 10वां (मुख्य कर्म)। सहायक: 5वां (निदान), 3रा (शल्य और जांच करने वाला हाथ), 11वां (आय)।'),
    bi('No surgeon without Mars, no diagnosis without Mercury, no healing without Jupiter, no modern specialisation without Rahu; the Sun is essential for any medical line.', 'मंगल के बिना सर्जन नहीं, बुध के बिना निदान नहीं, गुरु के बिना उपचार नहीं, राहु के बिना आधुनिक विशेषज्ञता नहीं; किसी भी चिकित्सा पेशे के लिए सूर्य आवश्यक।'),
    bi('D1 shows whether one becomes a doctor; D10 shows which specialist and how successful.', 'डी1 दिखाता है डॉक्टर बनेगा या नहीं; डी10 दिखाता है कौन सा विशेषज्ञ और कितनी सफलता।'),
    bi('D10 strong Mars: after MBBS comes a surgical post-graduation. Strong Mercury: diagnosis. Strong Venus: cosmetics and beauty. Mars debilitated in D10: a surgeon who struggles to operate.', 'डी10 में बलवान मंगल: एमबीबीएस के बाद शल्य स्नातकोत्तर। बलवान बुध: निदान। बलवान शुक्र: कॉस्मेटिक और सौंदर्य। डी10 में नीच मंगल: सर्जन जिसे ऑपरेशन में संघर्ष।'),
    bi('Government doctors usually have the Sun, Saturn and Mars connected; a Moon role points to pharmacy, nursing and paediatric care; physiotherapists and nurses are health-care workers (Moon).', 'सरकारी डॉक्टरों में सामान्यतः सूर्य, शनि और मंगल जुड़े; चंद्र की भूमिका फार्मेसी, नर्सिंग और बाल देखभाल; फिजियोथेरेपिस्ट और नर्स स्वास्थ्यकर्मी (चंद्र)।'),
    bi('Medical astrology catches the disease; the profession catches the doctor. A chemist shop is also a medical line.', 'चिकित्सा ज्योतिष रोग पकड़ता है; पेशा डॉक्टर पकड़ता है। दवा की दुकान भी चिकित्सा पेशा है।'),
  ] },
  { id: 'cycle', title: bi('The professional cycle', 'पेशे का चक्र'), items: [
    bi('Karma first. If it is unclear, look at the 2nd: when does the person first earn, where does it activate, has it happened at all?', 'पहले कर्म। स्पष्ट न हो तो 2रा देखें: पहली कमाई कब, कहां सक्रिय होती है, हुई भी या नहीं?'),
    bi('Then initiation, the process, validation of the skills (every start has its struggle, even in a settled family business), and finally manifestation. No one — labourer, CEO, businessman or politician — steps outside this cycle.', 'फिर आरंभ, प्रक्रिया, कौशल की पुष्टि (हर शुरुआत में संघर्ष, स्थापित पारिवारिक व्यापार में भी), और अंत में प्रकटीकरण। मज़दूर हो, सीईओ, व्यापारी या नेता — कोई इस चक्र से बाहर नहीं।'),
    bi('Mars, the Moon and Saturn decide success, failure, breaks, inconsistency, the speed of decisions and the direction. Read them on a career at least ten years old, not a fresh trainee.', 'मंगल, चंद्र और शनि सफलता, विफलता, विराम, असंगति, निर्णय की गति और दिशा तय करते हैं। इन्हें कम से कम दस साल पुराने करियर पर पढ़ें, नए प्रशिक्षु पर नहीं।'),
    bi('Career breaks and failures are read from the solar and lunar sides (a diagonal cut through the 12th and 6th: the right, brighter side is solar) or from the upper (7–12) and lower (1–6) halves.', 'करियर के विराम और विफलताएं सौर-चांद्र भागों से (12वें और 6ठे से तिरछा कटान: दायां, उजला भाग सौर) या ऊपरी (7–12) और निचले (1–6) भाग से पढ़ी जाती हैं।'),
  ] },
  { id: 'mars', title: bi('Mars in the career', 'करियर में मंगल'), items: [
    bi('Everyone has a battlefield — in the market, in politics, in an office — however introverted or calm. Mars decides it.', 'हर किसी की एक रणभूमि होती है — बाज़ार, राजनीति, दफ़्तर — चाहे कितना ही अंतर्मुखी या शांत हो। मंगल उसे तय करता है।'),
    bi('Mars is the general: before the fight comes strategy, then planning. A good Mars gives the most composed person — and one who can cut you when the time comes.', 'मंगल सेनापति है: युद्ध से पहले रणनीति, फिर योजना। अच्छा मंगल सबसे संयमी व्यक्ति देता है — और समय आने पर काट भी सकता है।'),
    bi('Mars generates conflict so that action is triggered: a complaint at work turns into arguments, data and pressure.', 'मंगल टकराव इसलिए पैदा करता है कि कार्रवाई शुरू हो: दफ़्तर की शिकायत तर्क, आंकड़ों और दबाव में बदलती है।'),
    bi('A prominent Mars gives a strong survival instinct; see such people in survival roles. Mars is fire: high energy and high stress.', 'प्रमुख मंगल अस्तित्व की प्रबल प्रवृत्ति देता है; ऐसे लोगों को अस्तित्व वाली भूमिकाओं में देखें। मंगल अग्नि है: ऊंची ऊर्जा और ऊंचा तनाव।'),
    bi('Only Saturn can balance Mars, and in a career it gives sustainability.', 'केवल शनि मंगल को संतुलित कर सकता है, और करियर में वह टिकाऊपन देता है।'),
    bi('Strong Mars, weak Saturn: starts but cannot sustain. Weak Mars, strong Saturn: plans the whole framework but cannot act; once started, finishes. Balanced and together: the work starts, results come late.', 'बलवान मंगल, कमज़ोर शनि: शुरू करता है पर टिका नहीं पाता। कमज़ोर मंगल, बलवान शनि: पूरा ढांचा योजना में पर कार्रवाई नहीं; एक बार शुरू किया तो पूरा। संतुलित और साथ: काम शुरू होता है, परिणाम देर से।'),
    bi('Mars by house: 10th the profession itself, 6th competition or service, 8th research or hidden work, 3rd effort, risk and media (harsh speech if unbalanced). The planet stays the same; the field changes.', 'भाव से मंगल: 10वां स्वयं पेशा, 6ठा प्रतिस्पर्धा या सेवा, 8वां शोध या छिपा काम, 3रा प्रयास, जोखिम और मीडिया (असंतुलित हो तो कठोर वाणी)। ग्रह वही, क्षेत्र बदलता है।'),
    bi('A planet alone in a nakshatra gives the category; the nakshatra gives the specialisation. Krittika Mars: cutting, surgery, discipline and control — often the person called in for emergencies. Bharani Mars: a post of discipline or control.', 'नक्षत्र में अकेला ग्रह श्रेणी देता है; नक्षत्र विशेषज्ञता। कृत्तिका का मंगल: काटना, शल्य, अनुशासन और नियंत्रण — अक्सर आपात स्थिति में बुलाया जाने वाला। भरणी का मंगल: अनुशासन या नियंत्रण का पद।'),
    bi('Mars with Mercury, and the Sun with them: engineering, coding or trading.', 'मंगल-बुध, और साथ में सूर्य: इंजीनियरिंग, कोडिंग या ट्रेडिंग।'),
    bi('On the lunar side Mars is cautious, not aggressive: the general need not always attack.', 'चांद्र भाग में मंगल सतर्क, आक्रामक नहीं: सेनापति हमेशा हमला करे, ज़रूरी नहीं।'),
    bi('Rahu with Mars fills a person with anger at everything; when Jupiter comes, it gives that anger a direction — often the move away from home.', 'राहु-मंगल व्यक्ति में हर बात पर गुस्सा भरता है; गुरु आने पर वह गुस्से को दिशा देता है — अक्सर घर से बाहर निकलना।'),
  ] },
  { id: 'psychology', title: bi('Catch the psychology first', 'पहले मानसिकता पकड़ें'), items: [
    bi('Before anything else, catch the chart\'s psychology (the Moon first). Once it is caught, everything else lines up; do not keep running from planet to planet.', 'सबसे पहले कुंडली की मानसिकता पकड़ें (पहले चंद्र)। वह पकड़ में आते ही बाकी सब अपने आप जुड़ता है; ग्रह से ग्रह पर भागते न रहें।'),
    bi('Once the baseline is dharma, read every planet through it: the Sun becomes the soul and mantra, not fame or government; Rahu becomes maya, not digital media.', 'जब आधार धर्म हो, हर ग्रह उसी से पढ़ें: सूर्य आत्मा और मंत्र बनता है, प्रसिद्धि या सरकार नहीं; राहु माया बनता है, डिजिटल मीडिया नहीं।'),
    bi('In a dharma chart the first question is: renunciate or householder? A head of a seat or a follower of a sect? An exalted Saturn in the 2nd (in Venus\'s sign, with Venus in the 11th) ties dharma to maya — a householder who earns through dharma.', 'धर्म की कुंडली में पहला प्रश्न: संन्यासी या गृहस्थ? पीठाधीश्वर या किसी पंथ का अनुयायी? 2रे में उच्च का शनि (शुक्र की राशि में, शुक्र 11वें में) धर्म को माया से जोड़ता है — धर्म से कमाने वाला गृहस्थ।'),
    bi('Priest, storyteller of scripture, ritual specialist and temple keeper are professions: every ritual has a fee, temples pay a salary, the offering plate and patrons add income.', 'पुजारी, कथावाचक, अनुष्ठान करने वाले और मंदिर संभालने वाले भी पेशे हैं: हर अनुष्ठान की दक्षिणा, मंदिर का वेतन, आरती की थाली और यजमान आय जोड़ते हैं।'),
    bi('Spirituality is a part of karma too. A chart that shows nothing but renunciation has no other profession written in it.', 'आध्यात्म भी कर्म का हिस्सा है। जिस कुंडली में केवल संन्यास दिखे उसमें कोई और पेशा लिखा ही नहीं।'),
    bi('A profession is never read from one planet. Catch the pattern — for example dharma and karma meeting again and again.', 'पेशा कभी एक ग्रह से नहीं पढ़ा जाता। पैटर्न पकड़ें — जैसे धर्म और कर्म का बार-बार मिलना।'),
  ] },
  { id: 'flow', title: bi('The karma circuit', 'कर्म का परिपथ'), items: [
    bi('Your whole life is karma, earning or not. Earning a living is a small part of it — the part where you support yourself and those who depend on you.', 'पूरा जीवन कर्म है, कमाई हो या न हो। रोज़ी कमाना उसका छोटा हिस्सा है — जहां आप स्वयं को और आश्रितों को पालते हैं।'),
    bi('5th: stored past karma (memory). 9th: the filter that turns it into destiny. Mars: the trigger. 10th: execution — the work you now have to do.', '5वां: संचित पूर्व कर्म (स्मृति)। 9वां: छलनी जो उसे भाग्य बनाती है। मंगल: ट्रिगर। 10वां: क्रियान्वयन — वह काम जो अब करना ही है।'),
    bi('Mars activates karma; Mars and Saturn together give its result — Mars the action, Saturn the outcome (the judge).', 'मंगल कर्म सक्रिय करता है; मंगल और शनि मिलकर फल देते हैं — मंगल कार्रवाई, शनि परिणाम (न्यायाधीश)।'),
    bi('Mars starts, makes one impulsive, fast and ready for risk. Saturn finishes, slows down, holds one to consequences and gives reality checks.', 'मंगल शुरू करता है, आवेगी, तेज़ और जोखिम के लिए तैयार बनाता है। शनि पूरा कराता है, धीमा करता है, परिणामों में बांधता है और बार-बार यथार्थ दिखाता है।'),
    bi('Strong Mars with a weak Saturn: success comes but does not last. Weak Mars: knows the goal and the destination but does not move toward it.', 'बलवान मंगल और कमज़ोर शनि: सफलता आती है पर टिकती नहीं। कमज़ोर मंगल: लक्ष्य और मंज़िल पता है पर उस ओर बढ़ता नहीं।'),
    bi('Mars works in three layers: physical (takes one into action), mental (decision and impulse), dharmic (triggers the activation).', 'मंगल तीन परतों में काम करता है: शारीरिक (कार्रवाई में ले जाता है), मानसिक (निर्णय और आवेग), धार्मिक (सक्रियता का ट्रिगर)।'),
    bi('A strong Mars or a Manglik chart is never seen sitting idle — always doing something.', 'बलवान मंगल या मांगलिक कुंडली वाला कभी खाली बैठा नहीं दिखता — हमेशा कुछ करता रहता है।'),
    bi('A second route to the karma field: with the lagna read the 5th, 9th and 10th and their lords, then the Sun, Mars and Saturn.', 'कर्म क्षेत्र का दूसरा रास्ता: लग्न के साथ 5, 9, 10 और उनके स्वामी पढ़ें, फिर सूर्य, मंगल और शनि।'),
    bi('In work, the Sun is the boss and Saturn the system and its discipline.', 'काम में सूर्य बॉस है और शनि तंत्र और उसका अनुशासन।'),
    bi('Every action runs on intent, action, alignment between them, and then the result. An impure intent poisons the rest.', 'हर कर्म इरादा, कार्रवाई, दोनों का मेल और फिर परिणाम पर चलता है। अशुद्ध इरादा बाकी सबको बिगाड़ देता है।'),
  ] },
  { id: 'sectors', title: bi('Sectors, base planets and the field', 'क्षेत्र, आधार ग्रह और फील्ड'), items: [
    bi('Each sector needs a base planet: medical the Sun (with the Moon or Mars), bureaucracy the Sun, journalism Mercury, IT Mercury with Rahu, banking, teaching and counselling Jupiter, police, army, navy, air force and paramedical Mars.', 'हर क्षेत्र को एक आधार ग्रह चाहिए: चिकित्सा सूर्य (चंद्र या मंगल के साथ), नौकरशाही सूर्य, पत्रकारिता बुध, आईटी बुध-राहु, बैंकिंग, अध्यापन और परामर्श गुरु, पुलिस, सेना, नौसेना, वायुसेना और पैरामेडिकल मंगल।'),
    bi('One base planet opens ten professions. What decides between them is its energy: Mars high gives the army officer or the police chief; Mars low, paramilitary or guard duty.', 'एक आधार ग्रह दस पेशे खोलता है। उनमें फैसला उसकी ऊर्जा करती है: ऊंचा मंगल सेना अधिकारी या पुलिस प्रमुख; नीचा मंगल अर्धसैनिक या पहरेदारी।'),
    bi('The Moon alone can make a farmer, a farmhouse owner, a restaurant or dhaba owner, a chemist, a chemical engineer or a researcher.', 'अकेला चंद्र किसान, फार्महाउस मालिक, रेस्टोरेंट या ढाबा मालिक, केमिस्ट, रासायनिक इंजीनियर या शोधकर्ता बना सकता है।'),
    bi('Catch the field first, not the exact profile. There are now more profiles than anyone knows; precision comes from the behaviour pattern of the work (persona profiling), not a planet\'s list.', 'पहले क्षेत्र पकड़ें, ठीक प्रोफ़ाइल नहीं। आज इतनी प्रोफ़ाइल हैं कि कोई सब नहीं जानता; सटीकता काम के व्यवहार-पैटर्न से आती है, ग्रह की सूची से नहीं।'),
    bi('A career is read from many houses, not only the 10th. Successful musicians show the 3rd active; business is seen from the 3rd, 2nd and 11th, not only the 7th.', 'करियर कई भावों से पढ़ा जाता है, केवल 10वें से नहीं। सफल संगीतकारों में 3रा सक्रिय दिखता है; व्यापार 3रे, 2रे और 11वें से भी देखा जाता है, केवल 7वें से नहीं।'),
    bi('An independent professional (a lawyer, a consultant) earns by self: the lagna lord is strong and the 7th is involved. Clients approach them; a business has to go out and acquire clients.', 'स्वतंत्र पेशेवर (वकील, सलाहकार) स्वयं से कमाता है: लग्नेश बलवान और 7वां शामिल। ग्राहक उसके पास आते हैं; व्यापार को ग्राहक खोजने पड़ते हैं।'),
    bi('Going straight to a planet\'s direct significations catches nothing. Read the flow of energy, then the planet.', 'सीधे ग्रह के कारकत्व पर जाने से कुछ नहीं पकड़ता। पहले ऊर्जा का प्रवाह पढ़ें, फिर ग्रह।'),
  ] },
  { id: 'classical', title: bi('Book yogas — reference only', 'ग्रंथों के योग — केवल संदर्भ'), items: [
    bi('Virgo lagna, Jupiter and Saturn in the 3rd, Venus in the 4th aspecting the 10th: a successful physician.', 'कन्या लग्न, गुरु-शनि 3रे में, शुक्र 4थे में 10वें पर दृष्टि: सफल चिकित्सक।'),
    bi('Scorpio lagna, the 10th lord Sun in the 7th with Mars and the 8th lord Mercury: an ordinary medical practitioner.', 'वृश्चिक लग्न, दशमेश सूर्य 7वें में मंगल और अष्टमेश बुध के साथ: साधारण चिकित्सक।'),
    bi('Capricorn lagna, the 10th lord Venus with the 9th lord Mercury and the 7th lord Moon in the 7th, aspected by Jupiter: a famous film star.', 'मकर लग्न, दशमेश शुक्र नवमेश बुध और सप्तमेश चंद्र के साथ 7वें में, गुरु की दृष्टि: प्रसिद्ध फिल्म सितारा।'),
    bi('Mars with Venus: vehicles and driving, or lower-grade work. Mercury with Jupiter: a minister or industrialist. Jupiter with the Moon: journalism. Mercury with Saturn: broking, postal service, library, books, ceramics, utensils and toys.', 'मंगल-शुक्र: वाहन और ड्राइविंग, या निम्न श्रेणी का काम। बुध-गुरु: मंत्री या उद्योगपति। गुरु-चंद्र: पत्रकारिता। बुध-शनि: दलाली, डाक सेवा, पुस्तकालय, किताबें, चीनी मिट्टी, बर्तन और खिलौने।'),
    bi('These appear in the classical texts, but the class does not read a profession from them alone — too many charts carry the same pairs.', 'ये शास्त्रीय ग्रंथों में मिलते हैं, पर कक्षा केवल इनसे पेशा नहीं पढ़ती — बहुत सी कुंडलियों में यही जोड़े होते हैं।'),
  ] },
  { id: 'counsel', title: bi('Counselling', 'परामर्श'), items: [
    bi('With a tenth-standard child, counsel the parents, not the child — parents bring their own ambitions.', 'दसवीं के बच्चे के साथ माता-पिता को परामर्श दें, बच्चे को नहीं — माता-पिता अपनी महत्वाकांक्षा लाते हैं।'),
    bi('An astrologer is also an emotional counsellor — divert, change and balance emotions, not only hand over a remedy.', 'ज्योतिषी भावनात्मक परामर्शदाता भी है — भावनाओं को मोड़ें, बदलें और संतुलित करें, केवल उपाय न थमाएं।'),
    bi('Be confident enough to tell, not ask; if the person says it is wrong, re-check the birth time.', 'इतना आत्मविश्वास रखें कि पूछें नहीं, बताएं; व्यक्ति कहे गलत है तो जन्म समय दोबारा जांचें।'),
    bi('Do not frighten a believer — a wrong reading can push someone into stress or depression.', 'आस्थावान को डराएं नहीं — गलत पठन किसी को तनाव या अवसाद में धकेल सकता है।'),
    bi('There is no need to count past jobs aloud; read the reason behind every promotion, loss or change.', 'पिछली नौकरियां गिनाने की ज़रूरत नहीं; हर पदोन्नति, हानि या बदलाव के पीछे का कारण पढ़ें।'),
    bi('Two people born at the same moment differ in consciousness, awareness, decisions and environment — catch the energy of the chart.', 'एक ही क्षण में जन्मे दो लोग चेतना, जागरूकता, निर्णय और वातावरण में अलग होते हैं — कुंडली की ऊर्जा पकड़ें।'),
    bi('A student has five decision points: the stream after the 10th, the choice after the 12th, graduation, the professional course, and the line after it. Placement time confuses them most.', 'विद्यार्थी के पांच निर्णय बिंदु: 10वीं के बाद विषय, 12वीं के बाद चुनाव, स्नातक, व्यावसायिक पाठ्यक्रम, और उसके बाद की राह। प्लेसमेंट के समय सबसे अधिक उलझन।'),
    bi('Tell them their own psychology first — what they think in the subconscious but cannot see. Then whether they can work on long-term or short-term goals.', 'पहले उनकी अपनी मानसिकता बताएं — जो अवचेतन में सोचते हैं पर देख नहीं पाते। फिर यह कि वे दीर्घकालिक या अल्पकालिक लक्ष्य पर काम कर सकते हैं।'),
    bi('If consistency, stability or breaks are in the chart, say so, so they prepare: a little effort turns a job left in a year into one left in two.', 'यदि निरंतरता, स्थिरता या विराम कुंडली में हैं, बताएं ताकि वे तैयार रहें: थोड़ा प्रयास एक साल में छूटने वाली नौकरी को दो साल तक चला देता है।'),
    bi('Show that the karma alignment has been the same since childhood — only its form changes. One line, no epics.', 'दिखाएं कि कर्म का मेल बचपन से वही है — केवल रूप बदलता है। एक पंक्ति, कोई लंबी कथा नहीं।'),
    bi('Then the income band: easy, hard or a struggle; early, middle or late in life. Predict five to seven years only — four or five for the very young — but name the stages.', 'फिर आय का स्तर: आसान, कठिन या संघर्ष; जीवन के आरंभ, मध्य या अंत में। केवल पांच से सात साल का कथन — बहुत युवा के लिए चार-पांच — पर चरण अवश्य बताएं।'),
    bi('"What should I do?" is the wrong question: in a career the karma comes first and the desire later. That is the line between free will and karmic compulsion.', '"मुझे क्या करना चाहिए?" गलत प्रश्न है: करियर में कर्म पहले आता है और इच्छा बाद में। यही स्वतंत्र इच्छा और कार्मिक विवशता की रेखा है।'),
    bi('Stuck in the wrong line (peer pressure, parents, a single income to run the house)? First see whether a change is promised at all. If it is, its direction can be diverted; if not, the remedies are of lifestyle, not rituals.', 'गलत लाइन में फंसे (साथियों का दबाव, माता-पिता, घर चलाने की अकेली आय)? पहले देखें कि बदलाव का योग है भी या नहीं। है तो उसकी दिशा मोड़ी जा सकती है; नहीं तो उपाय जीवनशैली के हैं, अनुष्ठान के नहीं।'),
    bi('Short-term predictions confirm the method: predict tomorrow from a chart you know, or check against the past. Long-range claims cannot be confirmed while learning.', 'अल्पकालिक भविष्यवाणी विधि की पुष्टि करती है: जिस कुंडली को जानते हैं उससे कल का बताएं, या बीते समय से जांचें। सीखते समय दूर के दावे जांचे नहीं जा सकते।'),
    bi('"Tunga drishti" (a debilitated planet looking at its exaltation sign) is a regional name, not a separate rule: an aspect is an aspect, and the 7th aspect works for benefic and malefic alike.', '"तुंग दृष्टि" (नीच ग्रह की अपनी उच्च राशि पर दृष्टि) क्षेत्रीय नाम है, अलग नियम नहीं: दृष्टि दृष्टि है, और 7वीं दृष्टि शुभ और पाप दोनों की काम करती है।'),
    bi('For a very weak career chart, do not say it bluntly: say there is struggle, and that the person is self-made.','बहुत कमज़ोर करियर कुंडली को सीधे न कहें: कहें कि संघर्ष है, और व्यक्ति स्वयं के बल पर बना है।'),
  ] },
  { id: 'pillars', title: bi('Three pillars: planet, house, sign', 'तीन स्तंभ: ग्रह, भाव, राशि'), items: [
    bi('The planet gives the skill — what you will do. The house gives the field — where you will do it. The sign gives the style — how you will do it.', 'ग्रह कौशल देता है — क्या करेंगे। भाव क्षेत्र देता है — कहां करेंगे। राशि शैली देती है — कैसे करेंगे।'),
    bi('Two people with the same planet in the same house still have different careers: the sign modifies the whole profession.', 'एक ही भाव में एक ही ग्रह वाले दो लोगों का करियर फिर भी अलग: राशि पूरे पेशे को बदल देती है।'),
    bi('No single planet, sign or house gives the exact profession. Run the mind through all twelve houses; where two or three energies meet, the career can turn a full circle.', 'कोई एक ग्रह, राशि या भाव सटीक पेशा नहीं देता। मन को बारह भावों में घुमाएं; जहां दो-तीन ऊर्जाएं मिलें, करियर पूरा मोड़ ले सकता है।'),
    bi('Nodes on a planet change it: on the Rahu–Ketu axis a planet\'s energy is distorted or its results amplified.', 'ग्रह पर राहु-केतु उसे बदलते हैं: राहु-केतु अक्ष पर ग्रह की ऊर्जा विकृत होती है या परिणाम बढ़ जाते हैं।'),
    bi('Accurate prediction: D1, D9 and D10 (D2 too for education), planet strength, dasha timing and the transit trigger — the full career DNA.', 'सटीक भविष्यवाणी: डी1, डी9 और डी10 (शिक्षा के लिए डी2 भी), ग्रह बल, दशा का समय और गोचर का ट्रिगर — करियर का पूरा डीएनए।'),
  ] },
  { id: 'house-fields', title: bi('Houses as fields of work', 'काम के क्षेत्र के रूप में भाव'), items: [
    bi('1st: the entrepreneur — whether you are one at all; the foundation of everything.', '1ला: उद्यमी — आप हैं या नहीं; हर चीज़ की नींव।'),
    bi('2nd: banking, investment, education, publishing, speech (speakers, discourses), food. The 2nd pays for expression, not for skill — voice modulation is why people listen.', '2रा: बैंकिंग, निवेश, शिक्षा, प्रकाशन, वाणी (वक्ता, प्रवचन), भोजन। 2रा कौशल नहीं, अभिव्यक्ति का पैसा देता है — आवाज़ का उतार-चढ़ाव ही लोगों को सुनने पर मजबूर करता है।'),
    bi('3rd: writing, sales, media, communication, sports, psychology — skill, execution and hustle. It also shows business: it is the 9th from the 7th.', '3रा: लेखन, बिक्री, मीडिया, संचार, खेल, मनोविज्ञान — कौशल, क्रियान्वयन और मेहनत। व्यापार भी दिखाता है: यह 7वें से 9वां है।'),
    bi('4th: land, agriculture, vehicles, education, mass communication — work tied to public emotion. 4th with the 10th: politics and mass influence.', '4था: भूमि, कृषि, वाहन, शिक्षा, जनसंचार — जनभावना से जुड़ा काम। 4था 10वें के साथ: राजनीति और जन प्रभाव।'),
    bi('5th: speculation, mantra, education, guidance, entertainment — creative intelligence that can be monetised. Trading needs combinations; never judge it from the 5th alone. The 5th also holds hidden talent.', '5वां: सट्टा, मंत्र, शिक्षा, मार्गदर्शन, मनोरंजन — रचनात्मक बुद्धि जिसे कमाई में बदला जा सके। ट्रेडिंग के लिए योग चाहिए; केवल 5वें से कभी न बताएं। 5वां छिपी प्रतिभा भी रखता है।'),
    bi('6th: work tied to disease (healing, medicine), services, courts, labour, analysis, law, investment — employment and the service sector. With the 2nd it can show banking.', '6ठा: रोग से जुड़ा काम (उपचार, चिकित्सा), सेवाएं, न्यायालय, श्रम, विश्लेषण, कानून, निवेश — रोज़गार और सेवा क्षेत्र। 2रे के साथ बैंकिंग भी।'),
    bi('7th: business, partnership, litigation, travel — the market and the clients.', '7वां: व्यापार, साझेदारी, मुकदमा, यात्रा — बाज़ार और ग्राहक।'),
    bi('8th: insurance, research, mining, secret services, science.', '8वां: बीमा, शोध, खनन, गुप्त सेवाएं, विज्ञान।'),
    bi('9th: religion, long travel, publishing, law, advisory — the professions that run on fortune.', '9वां: धर्म, लंबी यात्रा, प्रकाशन, कानून, सलाह — भाग्य पर चलने वाले पेशे।'),
    bi('10th: respect, karma, government, position — visible karma. Whatever you do here the world sees; it cannot be hidden.', '10वां: सम्मान, कर्म, सरकार, पद — दिखने वाला कर्म। यहां जो करेंगे दुनिया देखेगी; छिपाया नहीं जा सकता।'),
    bi('11th: income, gains, profit, friends — the income multiplier: it multiplies whatever it touches. A lagna lord in the 11th multiplies the personality.', '11वां: आय, लाभ, मुनाफ़ा, मित्र — आय गुणक: जिसे छूता है उसे गुणा करता है। 11वें में लग्नेश व्यक्तित्व को गुणा करता है।'),
    bi('12th: foreign lands and isolation — hospitals, jails, abroad, expenses; also work with a deep inner satisfaction.', '12वां: विदेश और एकांत — अस्पताल, जेल, विदेश, खर्च; गहरे आंतरिक संतोष वाला काम भी।'),
    bi('Pairs: 2nd + 11th good income; 10th + 6th service, and loans; 5th + 10th government chances, add the 11th for a high post; 10th + 2nd skill-based earning; 10th + 11th gains multiplied; 10th + 6th work capacity; 10th + 1st the career chases identity.', 'जोड़े: 2रा + 11वां अच्छी आय; 10वां + 6ठा सेवा, और ऋण; 5वां + 10वां सरकारी अवसर, 11वां जुड़े तो ऊंचा पद; 10वां + 2रा कौशल से कमाई; 10वां + 11वां लाभ गुणा; 10वां + 6ठा काम की क्षमता; 10वां + 1ला करियर पहचान के पीछे।'),
    bi('Books tie the 10th to profession, the 6th to job, the 7th to business and the 2nd and 11th to income. If the 10th, 6th, 2nd and 11th are not in sync, confusion lasts a lifetime.', 'ग्रंथ 10वें को पेशे, 6ठे को नौकरी, 7वें को व्यापार और 2रे-11वें को आय से जोड़ते हैं। 10, 6, 2, 11 तालमेल में न हों तो जीवन भर उलझन रहती है।'),
  ] },
  { id: 'sign-income', title: bi('Signs: how the income is made', 'राशियां: आय कैसे बनती है'), items: [
    bi('Aries: entrepreneurship, the army — grows as much as it risks.', 'मेष: उद्यमिता, सेना — जितना जोखिम उतनी वृद्धि।'),
    bi('Taurus: value creation — finance, beauty, aesthetics.', 'वृषभ: मूल्य निर्माण — वित्त, सौंदर्य, कलात्मकता।'),
    bi('Gemini: information is the currency — media, writing, communication.', 'मिथुन: सूचना ही मुद्रा — मीडिया, लेखन, संचार।'),
    bi('Cancer: emotions — food, care, hospitality. A restaurant lives on the bond with its food; one bad meal and the guest does not return.', 'कर्क: भावनाएं — भोजन, देखभाल, आतिथ्य। रेस्टोरेंट भोजन से जुड़ाव पर चलता है; एक खराब भोजन और मेहमान लौटता नहीं।'),
    bi('Leo: attention — actor, leader.', 'सिंह: ध्यान आकर्षण — अभिनेता, नेता।'),
    bi('Virgo: precision gives power and income — analysis, health.', 'कन्या: सटीकता से शक्ति और आय — विश्लेषण, स्वास्थ्य।'),
    bi('Libra: balancing — law with beauty; the essence of the work is balance.', 'तुला: संतुलन — सौंदर्य के साथ कानून; काम का सार संतुलन है।'),
    bi('Scorpio: secrets — occult, research, intelligence work; visible work, but the main source of income stays hidden.', 'वृश्चिक: रहस्य — गूढ़ विद्या, शोध, गुप्तचर काम; काम दिखता है पर आय का मुख्य स्रोत छिपा रहता है।'),
    bi('Sagittarius: expansion of knowledge — travel, teaching, in any industry.', 'धनु: ज्ञान का विस्तार — यात्रा, अध्यापन, किसी भी उद्योग में।'),
    bi('Capricorn: administration — success only through discipline.', 'मकर: प्रशासन — सफलता केवल अनुशासन से।'),
    bi('Aquarius: future thinking and innovation build the wealth.', 'कुंभ: भविष्य की सोच और नवाचार से धन।'),
    bi('Pisces: spirituality and art — imagination becomes creation and creation becomes income.', 'मीन: अध्यात्म और कला — कल्पना सृजन बनती है और सृजन आय।'),
  ] },
  { id: 'planet-work', title: bi('Planets: skill, work and study', 'ग्रह: कौशल, काम और पढ़ाई'), items: [
    bi('Sun — authority, visibility, power. Government, administration, medicine, gold and metals, fire and arms, forests and wood, mantra and religious work. Study: political science, medicine, statistics, physics, insurance.', 'सूर्य — अधिकार, दृश्यता, शक्ति। सरकार, प्रशासन, चिकित्सा, सोना और धातु, अग्नि और हथियार, वन और लकड़ी, मंत्र और धार्मिक कार्य। पढ़ाई: राजनीति विज्ञान, चिकित्सा, सांख्यिकी, भौतिकी, बीमा।'),
    bi('Moon — emotions, the masses, flow. Women-related work, art and craft, film, cooking, nursing, agriculture, wholesale cloth, water, milk, chemicals and liquids, shipping, fishing, travel. Study: fine arts, music, paramedical, chemistry, psychology.', 'चंद्र — भावनाएं, जनता, प्रवाह। स्त्रियों से जुड़ा काम, कला और शिल्प, फिल्म, खाना बनाना, नर्सिंग, कृषि, थोक कपड़ा, पानी, दूध, रसायन और तरल, जहाज़रानी, मछली पालन, यात्रा। पढ़ाई: ललित कला, संगीत, पैरामेडिकल, रसायन, मनोविज्ञान।'),
    bi('Mars — action, aggression, execution and risk. Defence, police, engineering, surgery, metal and steel, chemicals, machinery, fire-fighting, real estate and land. Study: surgery, engineering, geology, defence, mining, architecture.', 'मंगल — कर्म, आक्रामकता, क्रियान्वयन और जोखिम। रक्षा, पुलिस, इंजीनियरिंग, शल्य चिकित्सा, धातु और इस्पात, रसायन, मशीनें, अग्निशमन, रियल एस्टेट और भूमि। पढ़ाई: सर्जरी, इंजीनियरिंग, भूविज्ञान, रक्षा, खनन, वास्तुकला।'),
    bi('Mercury — intelligence: money through the mind. Accountant, teacher, writer, journalist, clerk, trader, import-export, astrology, even the lawyer (argument and joining the dots). Study: maths, accounts, journalism, mass communication, software, commerce, astrology. A strong Mercury anywhere can give several incomes.', 'बुध — बुद्धि: दिमाग से पैसा। लेखाकार, शिक्षक, लेखक, पत्रकार, लिपिक, व्यापारी, आयात-निर्यात, ज्योतिष, वकील भी (बहस और बिंदु जोड़ना)। पढ़ाई: गणित, लेखा, पत्रकारिता, जनसंचार, सॉफ़्टवेयर, वाणिज्य, ज्योतिष। कहीं भी बलवान बुध कई आय दे सकता है।'),
    bi('Jupiter — knowledge, dharma, finance: wisdom monetised. Lawyer, professor, teacher, speaker on scripture, pandit, courts, banks, economics. Study: literature, philosophy, management, psychology, finance, economics. A strong Jupiter makes you the advisor in any profession.', 'गुरु — ज्ञान, धर्म, वित्त: ज्ञान से कमाई। वकील, प्राध्यापक, शिक्षक, कथावाचक, पंडित, न्यायालय, बैंक, अर्थशास्त्र। पढ़ाई: साहित्य, दर्शन, प्रबंधन, मनोविज्ञान, वित्त, अर्थशास्त्र। बलवान गुरु किसी भी पेशे में आपको सलाहकार बनाता है।'),
    bi('Venus — glamour, luxury, attraction: income through attraction. Jewellery, clothes, perfume, incense, vehicles, film, music, hotels, hospitality, fashion. Study: fashion design, music, hospitality.', 'शुक्र — ग्लैमर, विलासिता, आकर्षण: आकर्षण से आय। आभूषण, कपड़े, इत्र, अगरबत्ती, वाहन, फिल्म, संगीत, होटल, आतिथ्य, फैशन। पढ़ाई: फैशन डिज़ाइन, संगीत, आतिथ्य।'),
    bi('Saturn — labour, structure, the organised masses: where hard work is needed. Mining, iron, oil, labour, plumbing, farming, jails, security; underground work and night duty. Study: geology, labour law, engineering, the judiciary.', 'शनि — श्रम, ढांचा, संगठित जनता: जहां कड़ी मेहनत चाहिए। खनन, लोहा, तेल, मज़दूरी, प्लंबिंग, खेती, जेल, सुरक्षा; भूमिगत काम और रात की ड्यूटी। पढ़ाई: भूविज्ञान, श्रम कानून, इंजीनियरिंग, न्यायपालिका।'),
    bi('Rahu — illusion, technology, the unconventional, politics. Computer hardware, cameras, social media, mountains and caves, research, flying, photography, space technology. Shortcuts, broken rules and fame overnight are Rahu.', 'राहु — भ्रम, तकनीक, अपरंपरागत, राजनीति। कंप्यूटर हार्डवेयर, कैमरा, सोशल मीडिया, पहाड़ और गुफाएं, शोध, उड़ान, फोटोग्राफी, अंतरिक्ष तकनीक। शॉर्टकट, टूटे नियम और रातों-रात प्रसिद्धि राहु है।'),
    bi('Ketu — detachment and depth: spirituality, philosophy, research, side work, languages, metallurgy. It amplifies the planet it sits with.', 'केतु — वैराग्य और गहराई: अध्यात्म, दर्शन, शोध, साइड काम, भाषाएं, धातु विज्ञान। जिस ग्रह के साथ बैठे उसे बढ़ाता है।'),
  ] },
  { id: 'today', title: bi('Rahu and Saturn in today\'s careers', 'आज के करियर में राहु और शनि'), items: [
    bi('Classically the Sun sets the direction of a career; today Rahu can overwrite it. A strong Sun suggests a government job, but if Rahu is strong too, expect technology instead.', 'शास्त्रीय रूप से सूर्य करियर की दिशा तय करता है; आज राहु उसे बदल सकता है। बलवान सूर्य सरकारी नौकरी दिखाए, पर राहु भी बलवान हो तो तकनीक की अपेक्षा करें।'),
    bi('Saturn gives depth and delay, then a monopoly: struggle first, dominance later. Legacy builders have a good Saturn, and every one of them struggled early — the empire at thirty started at thirteen.', 'शनि गहराई और देर देता है, फिर एकाधिकार: पहले संघर्ष, बाद में प्रभुत्व। विरासत बनाने वालों का शनि अच्छा होता है, और सबने शुरू में संघर्ष किया — तीस पर साम्राज्य तेरह से शुरू हुआ।'),
  ] },
  { id: 'av-career', title: bi('Ashtakavarga for the career', 'करियर के लिए अष्टकवर्ग'), items: [
    bi('10th with fewer points than the 11th: you earn more than the work you put in. 11th lower than the 10th: the income is not justified by the work.', '10वें में 11वें से कम अंक: जितना काम उससे अधिक कमाई। 11वां 10वें से कम: काम के अनुसार आय नहीं मिलती।'),
    bi('The 6th needs at least 24 points; it can reach 40, and 40 is too good.', '6ठे को कम से कम 24 अंक चाहिए; 40 तक जा सकता है, और 40 बहुत अच्छा है।'),
    bi('10th and 6th strong: a job cannot be avoided. 10th and 7th strong: business comes. 5th, 9th and 10th linked: fame in whatever you do.', '10वां और 6ठा बलवान: नौकरी से बच नहीं सकते। 10वां और 7वां बलवान: व्यापार आता है। 5, 9, 10 जुड़े: जो भी करें उसमें प्रसिद्धि।'),
  ] },
  { id: 'politics', title: bi('Politics', 'राजनीति'), items: [
    bi('Houses first: the lagna and its lord (the self), the 4th (the state, land, the people), the 5th (position, followers, strategy, shrewdness), the 9th (ideology, luck, support from above — party and seniors), the 10th (karma and public relations), the 11th (higher posts, gains, networking) and the 7th (the support of the masses).', 'पहले भाव: लग्न और लग्नेश (स्वयं), 4था (राज्य, भूमि, जनता), 5वां (पद, अनुयायी, रणनीति, चतुराई), 9वां (विचारधारा, भाग्य, ऊपर से सहारा — दल और वरिष्ठ), 10वां (कर्म और जनसंपर्क), 11वां (ऊंचे पद, लाभ, नेटवर्क) और 7वां (जनता का समर्थन)।'),
    bi('Then planets: the Sun first, then Rahu. The Moon comes later, for the psychology.', 'फिर ग्रह: पहले सूर्य, फिर राहु। चंद्र बाद में, मनोविज्ञान के लिए।'),
    bi('National politics: the 5th, 9th, 10th and 11th. Local politics: the 2nd, 4th, 6th and 12th.', 'राष्ट्रीय राजनीति: 5, 9, 10, 11। स्थानीय राजनीति: 2, 4, 6, 12।'),
    bi('Saturn\'s influence on the 10th brings a leader back to win after a heavy defeat.', '10वें पर शनि का प्रभाव भारी हार के बाद भी नेता को फिर जिताता है।'),
    bi('The Sun and Rahu in the 8th and 12th: promises are made and not kept.', '8वें और 12वें में सूर्य और राहु: वादे किए जाते हैं, निभाए नहीं जाते।'),
    bi('The idea of politics can sit in the mind for years without action; the planets that act (Mars, the Sun) decide whether it moves.', 'राजनीति का विचार बरसों मन में रह सकता है बिना कदम उठाए; कर्म करने वाले ग्रह (मंगल, सूर्य) तय करते हैं कि आगे बढ़ेगा या नहीं।'),
  ] },
  { id: 'business-traits', title: bi('What a business person needs', 'व्यापारी को क्या चाहिए'), items: [
    bi('Houses: the 3rd and 7th, their lords together, with Mars; then the 10th. To take a wide risk, the 4th, 5th, 7th and 11th must be good.', 'भाव: 3रा और 7वां, उनके स्वामी साथ, मंगल के साथ; फिर 10वां। बड़ा जोखिम लेने के लिए 4, 5, 7 और 11 अच्छे हों।'),
    bi('Traits: negotiation, risk with strategy (Mars), strategy and trade (Mercury), the grind (Saturn), a steady mood (Moon), shrewdness, the nerve to put money at risk, a feel for the market (7th), ideas, and dedication all 365 days.', 'गुण: मोलभाव, रणनीति के साथ जोखिम (मंगल), रणनीति और व्यापार (बुध), घिसाई (शनि), स्थिर मन (चंद्र), चतुराई, पैसा जोखिम पर लगाने का साहस, बाज़ार की समझ (7वां), विचार, और साल के 365 दिन समर्पण।'),
    bi('The fighting spirit — to rise and to compete: Mars, the Moon, the 3rd (courage and skill) and the 6th, which needs a malefic in it.', 'लड़ने का जज़्बा — उठने और प्रतियोगिता का: मंगल, चंद्र, 3रा (साहस और कौशल) और 6ठा, जिसमें पाप ग्रह होना ज़रूरी।'),
    bi('Rules are never fixed in business or in politics; a person who plays only by the rules lacks shrewdness.', 'व्यापार और राजनीति में नियम कभी तय नहीं; केवल नियम से खेलने वाले में चतुराई कम होती है।'),
    bi('A corporate-style business needs client acquisition: the 7th and the 11th. Look for synergy between their lords; an afflicted 11th lord lowers the conversion rate.', 'कॉर्पोरेट शैली के व्यापार को ग्राहक चाहिए: 7वां और 11वां। उनके स्वामियों में तालमेल देखें; पीड़ित एकादशेश रूपांतरण दर घटाता है।'),
    bi('The 10th lord in the 12th: the efforts leak away — ten pitches, one conversion.', '12वें में दशमेश: प्रयास बह जाते हैं — दस प्रस्ताव, एक सौदा।'),
    bi('The 7th lord in the 6th (12th from the 7th, the bedroom): business alone brings loss; a side business with the job brings learning, not profit.', '6ठे में सप्तमेश (7वें से 12वां, शयनकक्ष): अकेला व्यापार हानि देता है; नौकरी के साथ साइड बिज़नेस सीख देता है, मुनाफ़ा नहीं।'),
    bi('The 6th lord in the 7th can do business, but always needs supervision or guidance — someone above. Joining the 6th and 7th alone also points to research, not trade.', '7वें में षष्ठेश व्यापार कर सकता है, पर हमेशा देखरेख या मार्गदर्शन चाहिए — कोई ऊपर। केवल 6-7 का जुड़ना शोध भी दिखाता है, व्यापार नहीं।'),
    bi('Money is the bottom line: the 2nd, 5th, 6th, 7th, 8th, 9th, 10th and 11th all give money, the 5th and 9th most; the 2nd, 6th, 10th and 11th are the money houses; the 1st, 5th and 9th are the Lakshmi houses. Read the 7th as a lagna to see the flow from business.', 'पैसा ही निचोड़ है: 2, 5, 6, 7, 8, 9, 10 और 11 सभी पैसा देते हैं, 5वां और 9वां सबसे अधिक; 2, 6, 10, 11 धन भाव; 1, 5, 9 लक्ष्मी भाव। व्यापार का प्रवाह देखने के लिए 7वें को लग्न मानकर पढ़ें।'),
    bi('Gambling and betting: the 5th, 8th, 9th and 11th all connected make it a sure line. With an afflicted lagna lord (with the Moon in Jyeshtha, for example) let others play; playing oneself brings cases and infamy.', 'जुआ और सट्टा: 5, 8, 9, 11 सब जुड़े हों तो पक्की राह। पीड़ित लग्नेश (जैसे ज्येष्ठा के चंद्र के साथ) हो तो दूसरों को खिलाएं; खुद खेलना मुकदमे और बदनामी लाता है।'),
  ] },
  { id: 'recipes', title: bi('Every profession has its own demands', 'हर पेशे की अपनी मांग'), items: [
    bi('Go into the background of a profession, ask what it demands, and the yoga builds itself — easier than learning book yogas.', 'पेशे की पृष्ठभूमि में जाएं, पूछें वह क्या मांगता है, और योग अपने आप बनता है — ग्रंथों के योग याद करने से आसान।'),
    bi('Pilot: the sky and travel through it (Jupiter, the air houses 3, 7, 11), courage and quick decisions (Mars), the machine (Saturn), controls and communication (Mercury), technology (Rahu). A fighter pilot\'s long arms are Saturn\'s build.', 'पायलट: आकाश और उसमें यात्रा (गुरु, वायु भाव 3, 7, 11), साहस और त्वरित निर्णय (मंगल), मशीन (शनि), नियंत्रण और संचार (बुध), तकनीक (राहु)। लड़ाकू पायलट की लंबी भुजाएं शनि की बनावट हैं।'),
    bi('Cabin crew: Jupiter with Venus.', 'विमान परिचारिका: गुरु के साथ शुक्र।'),
    bi('Chef: fire and spices — Mars is the fire, Saturn the whole spices, Venus the grinding and refining, the Sun too. Taurus, the Moon, Jupiter, the 2nd and the 3rd (the hands) support.', 'शेफ: आग और मसाले — मंगल आग, शनि खड़े मसाले, शुक्र पीसना और निखारना, सूर्य भी। वृषभ, चंद्र, गुरु, 2रा और 3रा (हाथ) सहारा देते हैं।'),
    bi('Priest: Mercury tied to the 5th or the 10th (chanting, mantra, arati, telling the scripture, running the ritual step by step), Venus, and the support of the 9th. Saturn on the 5th gives the same chant repeated every day.', 'पुजारी: 5वें या 10वें से जुड़ा बुध (जप, मंत्र, आरती, कथा, विधि क्रम से कराना), शुक्र, और 9वें का सहारा। 5वें पर शनि रोज़ वही जप दोहराना देता है।'),
    bi('Temple priests at the large shrines are paid by the temple boards — a modest salary for the many, more for the senior few in the sanctum.', 'बड़े मंदिरों के पुजारियों को मंदिर बोर्ड वेतन देते हैं — अधिकांश को साधारण, गर्भगृह के कुछ वरिष्ठों को अधिक।'),
  ] },
  { id: 'nakshatra', title: bi('Nakshatras in the profession', 'पेशे में नक्षत्र'), items: [
    bi('Three ganas, the same as in koota matching. Deva: growth and expansion — teachers, advisors, system builders. Manushya: practical — business, trade, execution, marketing, media and management. Rakshasa: power and control — dominance, transformation, politics, strategy, intelligence, research.', 'तीन गण, वही जो कूट मिलान में। देव: वृद्धि और विस्तार — शिक्षक, सलाहकार, व्यवस्था खड़ी करने वाले। मनुष्य: व्यावहारिक — व्यापार, क्रियान्वयन, मार्केटिंग, मीडिया और प्रबंधन। राक्षस: शक्ति और नियंत्रण — प्रभुत्व, रूपांतरण, राजनीति, रणनीति, खुफिया, शोध।'),
    bi('Each gana has its trap: Deva over-idealism, Manushya greed (this too, that too), Rakshasa too much control. All three pull a career back.', 'हर गण का अपना जाल: देव अति आदर्शवाद, मनुष्य लालच (यह भी, वह भी), राक्षस अति नियंत्रण। तीनों करियर को पीछे खींचते हैं।'),
    bi('The 10th lord\'s nakshatra draws the career blueprint; the Moon\'s shows satisfaction and where the passion is; the nakshatra Rahu sits in shows sudden rise or fall and the unconventional. Where the three meet is the profession.', 'दशमेश का नक्षत्र करियर का खाका देता है; चंद्र का नक्षत्र संतोष और जुनून बताता है; राहु जिस नक्षत्र में है वह अचानक उत्थान या पतन और अपरंपरागत राह बताता है। जहां तीनों मिलते हैं, वही पेशा है।'),
    bi('Also see which lord is strong — the 10th, the lagna, the 9th, the 6th or the 5th — and read its nakshatra. Few charts are read through the 10th lord at all; read it.', 'यह भी देखें कि कौन सा स्वामी बलवान है — दशमेश, लग्नेश, नवमेश, षष्ठेश या पंचमेश — और उसका नक्षत्र पढ़ें। दशमेश से बहुत कम चार्ट पढ़े जाते हैं; उसे पढ़ें।'),
    bi('Four layers: the planet is the skill, the nakshatra the behaviour, the house the field, the dasha the timing. The same planet in the same house gives a different career in a different nakshatra.', 'चार परतें: ग्रह कौशल, नक्षत्र व्यवहार, भाव क्षेत्र, दशा समय। एक ही ग्रह एक ही भाव में अलग नक्षत्र में अलग करियर देता है।'),
    bi('Roughly 70% of the profession is fixed by the nakshatras, the rest by the planets and the dasha.', 'पेशे का लगभग 70% नक्षत्रों से तय होता है, बाकी ग्रहों और दशा से।'),
    bi('Nine groups. Starters: Ashwini, Pushya, Hasta. Builders: Rohini, Uttara Phalguni, Uttara Ashadha. Analysers: Mrigashira, Chitra, Dhanishtha. Destroyers: Ardra, Mula, Shatabhisha. Controllers: Ashlesha, Jyeshtha, Magha. Networkers: Swati, Anuradha, Revati. Performers: the three Purvas. Strategists: Vishakha, Bharani, Uttara Bhadrapada. Listeners: Shravana, Punarvasu. Krittika was not placed in a group.', 'नौ समूह। आरंभकर्ता: अश्विनी, पुष्य, हस्त। निर्माता: रोहिणी, उत्तरा फाल्गुनी, उत्तराषाढ़ा। विश्लेषक: मृगशिरा, चित्रा, धनिष्ठा। विध्वंसक: आर्द्रा, मूल, शतभिषा। नियंत्रक: अश्लेषा, ज्येष्ठा, मघा। संपर्क बनाने वाले: स्वाती, अनुराधा, रेवती। प्रदर्शक: तीनों पूर्वा। रणनीतिकार: विशाखा, भरणी, उत्तरा भाद्रपद। श्रोता: श्रवण, पुनर्वसु। कृत्तिका किसी समूह में नहीं रखा गया।'),
    bi('A nakshatra\'s energy stays the same; the profession and personal life read it differently, and it can run upward, downward or in between — not everyone becomes a tycoon.', 'नक्षत्र की ऊर्जा वही रहती है; पेशे और निजी जीवन में उसकी व्याख्या अलग होती है, और वह ऊपर, नीचे या बीच में चल सकती है — हर कोई बड़ा उद्योगपति नहीं बनता।'),
    bi('A debilitated planet turns the nakshatra\'s energy to its other side: Mars in Pushya leans to destruction instead of nourishment. In the 6th or 11th the same Mars gives heavy competition — tire out or cross over.', 'नीच ग्रह नक्षत्र की ऊर्जा को उलटी ओर मोड़ देता है: पुष्य का मंगल पोषण के बजाय विध्वंस की ओर। 6ठे या 11वें में वही मंगल भारी प्रतिस्पर्धा देता है — थक जाएं या पार कर जाएं।'),
    bi('Mars in Jyeshtha (Scorpio): an intelligent, strategic Mars with a spy\'s eye, even in public work. In Anuradha it becomes trustworthy networking; in Ardra (Gemini) creative action — script writing, law, language interpreting.', 'ज्येष्ठा (वृश्चिक) का मंगल: बुद्धिमान, रणनीतिक, जासूस जैसी दृष्टि, सार्वजनिक काम में भी। अनुराधा में भरोसेमंद नेटवर्किंग; आर्द्रा (मिथुन) में रचनात्मक कर्म — पटकथा लेखन, कानून, भाषा अनुवाद।'),
    bi('No need to memorise every planet in every pada (nine planets, 27 nakshatras, four padas): know the nakshatras well and take the skill from the planet.', 'हर ग्रह को हर पाद में याद करने की ज़रूरत नहीं (नौ ग्रह, 27 नक्षत्र, चार पाद): नक्षत्रों को अच्छी तरह जानें और कौशल ग्रह से लें।'),
  ] },
  { id: 'pada', title: bi('Padas: the style of execution', 'पाद: काम करने की शैली'), items: [
    bi('Each nakshatra has four padas of 3°20′; each pada falls in a navamsha sign, and that sign is the style of execution.', 'हर नक्षत्र के चार पाद 3°20′ के; हर पाद एक नवांश राशि में पड़ता है, और वह राशि काम की शैली है।'),
    bi('Aries: action, risk, startups. Taurus: finance, value, assets. Gemini: communication, media, ideas. Cancer: care, the public, hospitality, homes. Leo: authority, leadership. Virgo: analysis, procedure. Libra: business, negotiation. Scorpio: research, secrecy. Sagittarius: teaching, law, travel. Capricorn: administration, structure. Aquarius: technology, innovation. Pisces: creativity, spirituality.', 'मेष: कर्म, जोखिम, स्टार्टअप। वृषभ: वित्त, मूल्य, संपत्ति। मिथुन: संचार, मीडिया, विचार। कर्क: देखभाल, जनता, आतिथ्य, घर। सिंह: अधिकार, नेतृत्व। कन्या: विश्लेषण, प्रक्रिया। तुला: व्यापार, मोलभाव। वृश्चिक: शोध, गोपनीयता। धनु: अध्यापन, कानून, यात्रा। मकर: प्रशासन, संरचना। कुंभ: तकनीक, नवाचार। मीन: रचनात्मकता, अध्यात्म।'),
    bi('Ashwini: the 1st pada (Aries) gives emergency action — emergency doctor, disaster management; the 2nd (Taurus) healing with assets — one\'s own clinic; the 3rd (Gemini) ideas — startup, marketing, branding; the 4th (Cancer) care — therapist.', 'अश्विनी: पहला पाद (मेष) आपात कर्म — आपात चिकित्सक, आपदा प्रबंधन; दूसरा (वृषभ) संपत्ति के साथ उपचार — अपना क्लिनिक; तीसरा (मिथुन) विचार — स्टार्टअप, मार्केटिंग, ब्रांडिंग; चौथा (कर्क) देखभाल — थेरेपिस्ट।'),
    bi('Aries padas compared: Rohini gives aggressive growth — business, or out-of-turn promotions in the police and paramilitary; Punarvasu a consultant who restarts things; Magha politics; Hasta skilled, quick action; Vishakha goal-driven work.', 'मेष पादों की तुलना: रोहिणी आक्रामक वृद्धि — व्यापार, या पुलिस और अर्धसैनिक बलों में समय से पहले पदोन्नति; पुनर्वसु फिर से शुरू कराने वाला सलाहकार; मघा राजनीति; हस्त कुशल, तेज़ कर्म; विशाखा लक्ष्य पर चलने वाला काम।'),
  ] },
  { id: 'streams', title: bi('Streams and career fields', 'विषय वर्ग और करियर क्षेत्र'), items: [
    bi('First look at the 10th lord and its nakshatra: that gives the basic direction.', 'पहले दशमेश और उसका नक्षत्र देखें: वही मूल दिशा देता है।'),
    bi('Mercury with Jupiter: accounts, law, finance, criminal law — not science or maths, because Mercury gets no technical support.', 'बुध के साथ गुरु: लेखा, कानून, वित्त, आपराधिक कानून — विज्ञान या गणित नहीं, क्योंकि बुध को तकनीकी सहारा नहीं।'),
    bi('Mercury with Mars: engineering, the science stream. Mercury with Venus: media, design, interior decoration. Mercury with Saturn: architecture — with Mars also, very strong.', 'बुध के साथ मंगल: इंजीनियरिंग, विज्ञान वर्ग। बुध के साथ शुक्र: मीडिया, डिज़ाइन, इंटीरियर सज्जा। बुध के साथ शनि: वास्तुकला — मंगल भी हो तो बहुत प्रबल।'),
    bi('Jupiter with the Sun: civil services, government exams, public-sector jobs — confirm with Mars and Saturn.', 'गुरु के साथ सूर्य: सिविल सेवा, सरकारी परीक्षाएं, सार्वजनिक उपक्रम — मंगल और शनि से पुष्टि करें।'),
    bi('Rahu with Mercury: digital media, pure software, hardware — the positions and the coming dashas decide which.', 'राहु के साथ बुध: डिजिटल मीडिया, शुद्ध सॉफ्टवेयर, हार्डवेयर — स्थिति और आने वाली दशाएं तय करती हैं कौन सा।'),
    bi('Education and career can run on different lines. Ask where the energy to work comes from — the planets that keep a person working — and not only which planet is strongest.', 'शिक्षा और करियर अलग राहों पर चल सकते हैं। पूछें कि काम करने की ऊर्जा कहां से आ रही है — कौन से ग्रह व्यक्ति को काम में लगाए रखते हैं — केवल यह नहीं कि सबसे बलवान ग्रह कौन है।'),
    bi('Ketu amplifies the planet it sits with; in education it gives depth without attachment — metallurgy, languages, logistics. The 5th also shows a hidden talent.', 'केतु जिस ग्रह के साथ बैठे उसे बढ़ा देता है; शिक्षा में आसक्ति के बिना गहराई देता है — धातु विज्ञान, भाषाएं, लॉजिस्टिक्स। 5वां छिपी प्रतिभा भी दिखाता है।'),
  ] },
  { id: 'roles', title: bi('Money roles and special lines', 'धन वाली भूमिकाएं और विशेष राहें'), items: [
    bi('Banking and the share market: Jupiter, Mercury and Saturn together. A bakery or a food chain: Jupiter with the Moon.', 'बैंकिंग और शेयर बाज़ार: गुरु, बुध और शनि एक साथ। बेकरी या खाद्य श्रृंखला: गुरु के साथ चंद्र।'),
    bi('Commission income: Jupiter gives commission — a strong Jupiter tied to the 2nd or 11th.', 'कमीशन की आय: गुरु कमीशन देता है — 2रे या 11वें से जुड़ा बलवान गुरु।'),
    bi('Loans: the 6th takes loans; the 8th is other people\'s money and loans given — bankers in good positions have a strong 8th. Loan advisor: the 6th. Bank, insurance or a loan agent: the 8th with Jupiter. Loan manager: the 6th, 8th and Saturn. Property agent: Mars and Mercury strong.', 'ऋण: 6ठा ऋण लेना; 8वां दूसरों का धन और दिया गया ऋण — अच्छे पद वाले बैंकरों का 8वां बलवान। ऋण सलाहकार: 6ठा। बैंक, बीमा या ऋण एजेंट: गुरु के साथ 8वां। ऋण प्रबंधक: 6ठा, 8वां और शनि। प्रॉपर्टी एजेंट: बलवान मंगल और बुध।'),
    bi('Job or business: the birth chart shows whether a business will run and when. If the 6th is stronger than the 7th and a 6th-house dasha is running, do a job first and start the business later.', 'नौकरी या व्यापार: जन्म कुंडली बताती है कि व्यापार चलेगा या नहीं, और कब। 6ठा 7वें से बलवान हो और 6ठे भाव की दशा चल रही हो तो पहले नौकरी, व्यापार बाद में।'),
    bi('Land: Mars and Mercury must be good for property dealing; Saturn is needed for construction — with a weak Saturn, only dealing and brokerage.', 'भूमि: प्रॉपर्टी के सौदे के लिए मंगल और बुध अच्छे हों; निर्माण के लिए शनि चाहिए — कमज़ोर शनि हो तो केवल सौदा और दलाली।'),
    bi('Saturn and service: a strong Saturn with no tie to the 6th, 8th or 12th makes a good service provider; tied to them, or weak, service is a struggle and one\'s own work suits better.', 'शनि और सेवा: 6, 8 या 12 से न जुड़ा बलवान शनि अच्छा सेवा देने वाला बनाता है; इनसे जुड़ा या कमज़ोर हो तो सेवा में संघर्ष, अपना काम बेहतर।'),
    bi('Astrologer: the 5th linked with the 8th (hidden knowledge, research) and with the 9th (intelligence, dharma); Jupiter on or ruling the 2nd; Mercury; a strong, even exalted, Jupiter; Rahu with Jupiter.', 'ज्योतिषी: 5वां 8वें (गूढ़ ज्ञान, शोध) और 9वें (बुद्धि, धर्म) से जुड़ा; 2रे पर या 2रे का स्वामी गुरु; बुध; बलवान, उच्च तक का गुरु; गुरु के साथ राहु।'),
    bi('Veterinarian: the Sun is the doctor and four-legged animals, Saturn domestic animals, Ketu animals; read the 4th, 6th and 12th.', 'पशु चिकित्सक: सूर्य चिकित्सक और चौपाए, शनि पालतू पशु, केतु पशु; 4था, 6ठा और 12वां पढ़ें।'),
    bi('Purohit and religious advisor: Sun, Moon, Mars and Rahu. Social service (seva): Jupiter, Mercury, Saturn, Venus and Ketu.', 'पुरोहित और धार्मिक परामर्श: सूर्य, चंद्र, मंगल और राहु। समाज सेवा: गुरु, बुध, शनि, शुक्र और केतु।'),
    bi('A child\'s name: read the 9th (luck, dharma, the future) and the 11th (gains), the nakshatra of the strongest planet and the Moon\'s (birth) nakshatra. The name\'s nakshatra must not be Vipat, Pratyari or Naidhana — the 3rd, 5th or 7th tara from the birth star.', 'संतान का नाम: 9वां (भाग्य, धर्म, भविष्य) और 11वां (लाभ), सबसे बलवान ग्रह का नक्षत्र और चंद्र का (जन्म) नक्षत्र पढ़ें। नाम का नक्षत्र विपत, प्रत्यरि या नैधन — जन्म नक्षत्र से 3रा, 5वां या 7वां तारा — न हो।'),
  ] },
]

export const CASES: { title: Bi; text: Bi }[] = [
  { title: bi('Four jobs, one stable chair', 'चार नौकरियां, एक स्थिर कुर्सी'), text: bi('Capricorn lagna, Mars in the 6th, the 6th lord Mercury with Rahu and the Sun, the 10th lord Venus in the 8th with the Moon. Early jobs were taken at random and left in haste (ego, salary, a quick temper). Stability came only after the father\'s blessing — a word from the father led to the exam for the present government post. Each job showed up in the dasha of the planet the reasoning pointed to.', 'मकर लग्न, 6ठे में मंगल, 6ठे का स्वामी बुध राहु और सूर्य के साथ, दशमेश शुक्र 8वें में चंद्र के साथ। शुरुआती नौकरियां बेतरतीब लीं और जल्दी छोड़ीं (अहं, वेतन, तेज़ स्वभाव)। स्थिरता पिता के आशीर्वाद के बाद ही — पिता के एक शब्द से वर्तमान सरकारी पद की परीक्षा दी। हर नौकरी उसी ग्रह की दशा में आई जिसकी ओर तर्क गया।') },
  { title: bi('The founder who resets', 'बार-बार नई शुरुआत करने वाला संस्थापक'), text: bi('The 10th lord Mercury sits in the 8th with an exalted Jupiter; Mars rules the 5th from the 6th. Engineering first, then education sales, then real-estate sales, then a startup that pivoted again and again. Mercury drops and Mercury lifts — a reset every two or three years. Stability grows as the mindset turns to building the business for the child.', 'दशमेश बुध 8वें में उच्च गुरु के साथ; मंगल 6ठे से 5वें का स्वामी। पहले इंजीनियरिंग, फिर शिक्षा उपकरण बिक्री, फिर रियल एस्टेट बिक्री, फिर स्टार्टअप जो बार-बार दिशा बदलता रहा। बुध गिराता है और बुध उठाता है — हर दो-तीन साल में नई शुरुआत। मानसिकता जब संतान के लिए व्यापार खड़ा करने की ओर मुड़ती है, स्थिरता बढ़ती है।') },
  { title: bi('Karma tied to the father', 'पिता से बंधा कर्म'), text: bi('The Sun in the 10th, a weak Moon, the 10th lord Saturn in Shravana. Doctor parents wanted a doctor; the native took commerce and management, tried the civil-services exam for four years, left a good job when it felt mechanical. The whole karma circles around making the father proud; health management suits better than chasing another line.', '10वें में सूर्य, कमज़ोर चंद्र, दशमेश शनि श्रवण में। डॉक्टर माता-पिता डॉक्टर चाहते थे; जातक ने वाणिज्य और प्रबंधन लिया, चार साल सिविल सेवा की तैयारी की, अच्छी नौकरी यांत्रिक लगने पर छोड़ी। पूरा कर्म पिता को गर्व महसूस कराने के इर्द-गिर्द घूमता है; दूसरी राह के पीछे भागने से स्वास्थ्य प्रबंधन अधिक उपयुक्त।') },
  { title: bi('Bored with repetition', 'दोहराव से ऊब'), text: bi('Mars in a Virgo lagna, Ketu in the 10th, lagna and 10th lord Mercury in the 12th. Works in health care, leaves whenever the work repeats or politics rises. The 9th lord in the 12th with the lagna and 10th lord points to specialisation abroad — that would multiply income and stability.', 'कन्या लग्न में मंगल, 10वें में केतु, लग्नेश और दशमेश बुध 12वें में। स्वास्थ्य सेवा में काम, जब भी काम दोहराए या राजनीति बढ़े, छोड़ देता है। 12वें में लग्नेश-दशमेश के साथ नवमेश विदेश में विशेषज्ञता की ओर — इससे आय और स्थिरता कई गुना।') },
  { title: bi('Government ayurvedic doctor', 'सरकारी आयुर्वेदिक डॉक्टर'), text: bi('The 10th lord Saturn with Mars, Jupiter in the 6th, the Sun linking every key point (D1 and D10). Sun, Saturn and Mars gave the government link; Jupiter with the Moon in dasha gave alternative medicine.', 'दशमेश शनि मंगल के साथ, 6ठे में गुरु, सूर्य हर मुख्य बिंदु (डी1 और डी10) को जोड़ता। सूर्य, शनि और मंगल ने सरकारी संबंध दिया; दशा में गुरु और चंद्र ने वैकल्पिक चिकित्सा।') },
  { title: bi('Paediatrician and professor', 'बाल रोग विशेषज्ञ और प्राध्यापक'), text: bi('Mercury repeats everywhere: the Sun in Virgo in the 5th (children), the Sun with Mercury in the D10, Saturn with Mars in a Mercury sign. Jupiter adds teaching; government doctors usually have to teach too.', 'बुध हर जगह दोहराता: 5वें (संतान) में कन्या का सूर्य, डी10 में सूर्य-बुध, बुध की राशि में शनि-मंगल। गुरु शिक्षण जोड़ता है; सरकारी डॉक्टरों को सामान्यतः पढ़ाना भी पड़ता है।') },
  { title: bi('The age kept hidden', 'छिपाई गई उम्र'), text: bi('A screen actor: the lagna lord Jupiter debilitated in the 11th in Saturn\'s sign, Mars aspecting it. A bodily untruth for the work (age cut by ten years). The planet that gave the gain also brings the loss; advice: move to character roles.', 'परदे का अभिनेता: लग्नेश गुरु शनि की राशि में 11वें में नीच, मंगल की दृष्टि। काम के लिए शरीर से जुड़ा झूठ (उम्र दस साल कम)। जिस ग्रह ने लाभ दिया वही हानि लाता है; सलाह: चरित्र भूमिकाओं की ओर।') },
  { title: bi('The pontiff who left home at eight', 'आठ वर्ष में घर छोड़ने वाले पीठाधीश्वर'), text: bi('Jupiter (5th lord) and Saturn (8th lord) aspect each other from Mars\'s sign: the lineage breaks and a renunciate path opens. Mars and its sign lords confirm why the home was left. The boy left home at eight for an ashram, was initiated, and later headed two seats at once. Here the work is dharma itself; there is no profession to hunt for.', 'गुरु (पंचमेश) और शनि (अष्टमेश) मंगल की राशि से परस्पर दृष्टि में: वंश टूटता है और संन्यास की राह खुलती है। मंगल और उसकी राशि के स्वामी घर छोड़ने का कारण दिखाते हैं। बालक आठ वर्ष में आश्रम गया, दीक्षा ली, और आगे चलकर एक साथ दो पीठों का प्रमुख बना। यहां काम ही धर्म है; कोई पेशा खोजना नहीं।') },
  { title: bi('The engineer who became a renunciate', 'संन्यासिनी बनी इंजीनियर'), text: bi('Aquarius lagna; a retrograde Jupiter with Ketu; the 1st, 5th, 9th and 12th aligned; the 10th lord Mars in the 5th in Mercury\'s sign, Mercury in the 6th; in the D9 the D1 5th lord reaches the 10th. Engineering and an MBA, never a job. She left home at 27 as Jupiter\'s period began and took formal renunciation. Nothing but renunciation is written in the chart.', 'कुंभ लग्न; वक्री गुरु केतु के साथ; 1, 5, 9 और 12 एक सीध में; दशमेश मंगल 5वें में बुध की राशि में, बुध 6ठे में; डी9 में डी1 का पंचमेश 10वें में। इंजीनियरिंग और एमबीए, नौकरी कभी नहीं। गुरु की दशा शुरू होते ही 27 वर्ष में घर छोड़ा और विधिवत संन्यास लिया। कुंडली में संन्यास के सिवा कुछ लिखा ही नहीं।') },
  { title: bi('The pandit who turned storyteller', 'कथावाचक बने पंडित'), text: bi('The lagna and 10th lord sit in the 9th, the 9th lord in the 11th, the 11th lord in the lagna: dharma and karma meet. The 5th lord sits in the 10th with the Sun and Rahu — speech and mantra. Jupiter aspects the 10th lord. An exalted Saturn in the 2nd, in Venus\'s sign with Venus in the 11th: a householder, not a renunciate, earning through dharma. Ketu in the 4th aspected by the Sun, Saturn and Mars promises land; Jupiter, Ketu and Saturn periods delay it.', 'लग्नेश-दशमेश 9वें में, नवमेश 11वें में, एकादशेश लग्न में: धर्म और कर्म मिलते हैं। पंचमेश 10वें में सूर्य और राहु के साथ — वाणी और मंत्र। गुरु की दृष्टि दशमेश पर। 2रे में उच्च का शनि, शुक्र की राशि में और शुक्र 11वें में: संन्यासी नहीं, धर्म से कमाने वाला गृहस्थ। 4थे में केतु पर सूर्य, शनि और मंगल की दृष्टि भूमि का वादा करती है; गुरु, केतु और शनि की दशाएं देर कराती हैं।') },
  { title: bi('The pandit with foreign patrons', 'विदेशी यजमानों वाले पंडित'), text: bi('The lagna lord and the 10th lord join in the 11th: community service. The Sun with Mercury gives mantra and speech. Jupiter, lord of the 9th and 12th, sits in the 2nd with Rahu: income from dharma, spirituality and abroad. The 5th lord in the 10th completes the pattern — service, speech, mantra and the 2nd and 7th all show.', 'लग्नेश और दशमेश 11वें में साथ: समाज सेवा। सूर्य-बुध मंत्र और वाणी देते हैं। 9वें और 12वें का स्वामी गुरु 2रे में राहु के साथ: धर्म, आध्यात्म और विदेश से आय। 10वें में पंचमेश पैटर्न पूरा करता है — सेवा, वाणी, मंत्र, 2रा और 7वां सब दिखते हैं।') },
  { title: bi('The finance man who moved to telecom', 'वित्त से दूरसंचार तक'), text: bi('The lagna, the 10th and the 10th lord all point to finance. Jupiter gives networking and policy making — the growth came from both. Mercury and Rahu are prominent and Mars weak: finance first (an MBA, a first job through the father\'s influence), then telecom and a global role.', 'लग्न, 10वां और दशमेश सब वित्त की ओर। गुरु नेटवर्किंग और नीति निर्माण देता है — विकास दोनों से आया। बुध और राहु प्रमुख, मंगल कमज़ोर: पहले वित्त (एमबीए, पिता के प्रभाव से पहली नौकरी), फिर दूरसंचार और वैश्विक भूमिका।') },
  { title: bi('The timid creative', 'डरपोक रचनाकार'), text: bi('The Sun in the lagna makes everyone guess a proud, authoritative man, but Mars is weak in Virgo in the 11th: confident outside, frightened inside — he knows the goal but does not act. Income runs through the 2nd. A graphic designer who needs a brief and two or three rounds. The job went soon after the Sun sub-period began and he moved; with the 4th lord acting as a maraka the next job comes away from home.', 'लग्न में सूर्य देखकर सब अहंकारी, अधिकारपूर्ण व्यक्ति मानते हैं, पर मंगल 11वें में कन्या में कमज़ोर: बाहर से आत्मविश्वासी, भीतर से डरा हुआ — लक्ष्य पता है पर कदम नहीं उठाता। आय 2रे से। ग्राफ़िक डिज़ाइनर जिसे निर्देश और दो-तीन दौर चाहिए। सूर्य की अंतर्दशा शुरू होते ही स्थान बदला और नौकरी गई; चतुर्थेश मारक होने से अगली नौकरी घर से दूर मिलती है।') },
  { title: bi('Lawyer, journalist, NGO', 'वकील, पत्रकार, एनजीओ'), text: bi('A Cancer lagna with Mercury active, Rahu with the 3rd for content, and the Moon in the 5th in exchange: many incomes — law, courses, NGOs for children and women, a local news channel. The main line is media, and the government income it chases matters to it more than the rest.', 'कर्क लग्न, सक्रिय बुध, कंटेंट के लिए 3रे से राहु, और 5वें में चंद्र राशि परिवर्तन में: कई आय — वकालत, पाठ्यक्रम, बच्चों और महिलाओं के एनजीओ, स्थानीय समाचार चैनल। मुख्य धारा मीडिया है, और जिस सरकारी आय के पीछे यह भागता है वह इसके लिए बाकी सबसे बड़ी है।') },
  { title: bi('Print media and marketing', 'प्रिंट मीडिया और मार्केटिंग'), text: bi('Mars in Libra in the 10th with Mercury: print. Saturn adds the ink, the Sun with Rahu adds media and machinery, Venus adds marketing, and the 11th brings the masses. The Sun also gives repeated breaks — leaving one place, joining another; Jupiter adds licensing and commission work.', '10वें में तुला का मंगल बुध के साथ: छपाई। शनि स्याही जोड़ता है, सूर्य-राहु मीडिया और मशीनरी, शुक्र मार्केटिंग, और 11वां जनसमूह लाता है। सूर्य बार-बार विराम भी देता है — एक जगह छोड़ना, दूसरी पकड़ना; गुरु लाइसेंस और कमीशन का काम जोड़ता है।') },
  { title: bi('The criminal lawyer', 'फौजदारी वकील'), text: bi('A strong lagna lord with the 7th involved: an independent professional whom clients approach. Saturn rules both the 9th and 10th, but that is not lineage: the 2nd lord sits in the 8th, the 8th lord in the lagna and the 9th lord in the 3rd — the father gives support, not his line.', 'बलवान लग्नेश और 7वां शामिल: स्वतंत्र पेशेवर जिसके पास ग्राहक आते हैं। शनि 9वें और 10वें दोनों का स्वामी, पर यह वंश परंपरा नहीं: द्वितीयेश 8वें में, अष्टमेश लग्न में और नवमेश 3रे में — पिता सहारा देता है, अपनी धारा नहीं।') },
  { title: bi('Starts fast, quits in six months', 'तेज़ शुरुआत, छह महीने में छोड़ना'), text: bi('Taurus lagna with Mars, Saturn and Venus in the 9th: every job came quickly and every plan started fast, but after six or eight months it was always "I cannot do this". A sibling with both Mars and Saturn weak in Virgo is the opposite — slow to plan and slow to act.', 'वृषभ लग्न, 9वें में मंगल, शनि और शुक्र: हर नौकरी जल्दी मिली और हर योजना तेज़ी से शुरू हुई, पर छह-आठ महीने बाद हमेशा "मुझसे नहीं होगा"। कन्या में मंगल और शनि दोनों कमज़ोर वाला भाई-बहन उल्टा है — योजना में भी धीमा, कार्रवाई में भी।') },
  { title: bi('The emergency hire', 'आपात स्थिति का कर्मचारी'), text: bi('Mars in Krittika: the career went up and down with a change every two years — either let go or leaving before being let go. Every post came in a crisis, when a company needed someone to fight a fire.', 'कृत्तिका का मंगल: करियर ऊपर-नीचे, हर दो साल में बदलाव — या तो निकाले गए या निकाले जाने से पहले खुद चले गए। हर पद संकट में मिला, जब कंपनी को आग बुझाने वाला चाहिए था।') },
  { title: bi('Many jobs, little money', 'कई नौकरियां, थोड़ा धन'), text: bi('Many planets sit on the wealth houses: transport, real estate and more — job after job, but no large wealth. Health fell after the transport job when Saturn and Mars were active together, with Rahu in a trine to Saturn.', 'कई ग्रह धन भावों पर: परिवहन, अचल संपत्ति और भी — एक के बाद एक नौकरी, पर बड़ा धन नहीं। परिवहन की नौकरी के बाद स्वास्थ्य गिरा जब शनि और मंगल साथ सक्रिय थे, और शनि से त्रिकोण में राहु था।') },
  { title: bi('A doctor\'s child with a side business', 'साइड बिज़नेस वाली डॉक्टर की संतान'), text: bi('Mercury in Leo in the 6th, in the D10 10th, with Rahu in Virgo in the 7th: a job and a business together. Rahu triggers the side income and Saturn supports it.', '6ठे में सिंह का बुध, डी10 के 10वें में, 7वें में कन्या का राहु: नौकरी और व्यापार साथ। राहु साइड आय का ट्रिगर, शनि सहारा।') },
  { title: bi('The bookmaker who must not bet', 'सट्टा खिलाने वाला जो खुद न खेले'), text: bi('The 5th and 9th lords exchange, the 8th lord sits exalted in the lagna under the 10th lord\'s aspect, the 11th lord aspects the 8th: the 5th, 8th, 9th and 11th all meet. The lagna lord sits with the Moon in Jyeshtha — playing himself brought a police case and infamy, so he was told to make others play (the 7th, the public). Running the book for others multiplied the income.', '5वें और 9वें के स्वामी का परिवर्तन, अष्टमेश लग्न में उच्च और दशमेश की दृष्टि, एकादशेश की 8वें पर दृष्टि: 5, 8, 9, 11 सब मिलते हैं। लग्नेश ज्येष्ठा के चंद्र के साथ — खुद खेलने से पुलिस केस और बदनामी हुई, इसलिए दूसरों को खिलाने को कहा गया (7वां, जनता)। दूसरों का दांव संभालने से आय कई गुना हुई।') },
  { title: bi('The analyst who wants to paint', 'चित्र बनाना चाहने वाली विश्लेषक'), text: bi('A Rohini energy with a strong Mercury: years of back-end research — industry and sustainability studies, the research behind fund ratings. The 6th lord sits in the 7th, so she can run a business but will always need supervision; joining the 6th and 7th alone would only point back to research. Venus pulls her to art; the paintings carry a bright, aggressive ego. A partner who handles framing and courier helps — with someone above.', 'बलवान बुध के साथ रोहिणी की ऊर्जा: वर्षों तक पर्दे के पीछे का शोध — उद्योग और स्थिरता अध्ययन, फ़ंड रेटिंग के पीछे का शोध। षष्ठेश 7वें में, इसलिए व्यापार कर सकती है पर हमेशा देखरेख चाहिए; केवल 6-7 का जुड़ना शोध की ओर ही ले जाता। शुक्र उसे कला की ओर खींचता है; चित्रों में चमकीला, आक्रामक अहं दिखता है। फ्रेमिंग और कूरियर संभालने वाला साथी मदद करता है — कोई ऊपर हो।') },
  { title: bi('Hydroponics on the side', 'साइड में हाइड्रोपोनिक खेती'), text: bi('The lagna lord in the 12th, Rahu in the 2nd with its dispositor in the 10th, and the 10th lord in the 12th: efforts leak — ten pitches, one conversion. The 7th lord in the 6th (12th from the 7th) and the 11th lord afflicted: a primary business does not suit. The Sun with Mercury in the 3rd in Venus\'s sign fits growing leafy greens by hand as a side hustle — for learning, and for content. Mars and Venus aspect each other across the 2nd, 3rd, 4th and 10th: a second income from rent. The past Jupiter dasha explains why Jupiter\'s events matched her life so well.', 'लग्नेश 12वें में, 2रे में राहु और उसका स्वामी 10वें में, और दशमेश 12वें में: प्रयास बह जाते हैं — दस प्रस्ताव, एक सौदा। सप्तमेश 6ठे में (7वें से 12वां) और एकादशेश पीड़ित: मुख्य व्यापार उपयुक्त नहीं। शुक्र की राशि में 3रे में सूर्य-बुध हाथ से पत्तेदार सब्ज़ियां उगाने को साइड काम के रूप में ठीक बताते हैं — सीख और कंटेंट के लिए। मंगल और शुक्र की परस्पर दृष्टि 2, 3, 4 और 10 को जोड़ती है: किराये से दूसरी आय। बीती गुरु महादशा बताती है कि गुरु की घटनाएं उसके जीवन से इतनी क्यों मिलीं।') },
  { title: bi('A career that stalled after marriage', 'विवाह के बाद रुका करियर'), text: bi('Rahu in the 7th and the 7th lord in the 6th (12th from the 7th): the career block shows after the wedding. A retrograde Jupiter turns the career direction back and Saturn\'s pressure delays — hard work, poorly timed results, interviews that do not convert. A fixed government-style structure would bring delay and frustration; a flexible model (a visiting consultant, a partnership with a specialty centre) suits, once the ego melts. In the spouse\'s chart Saturn sits 9th from the 9th: her fortune begins to clear things about nine months after the wedding.', '7वें में राहु और सप्तमेश 6ठे में (7वें से 12वां): विवाह के बाद करियर में रुकावट दिखती है। वक्री गुरु करियर की दिशा उलटता है और शनि का दबाव देर कराता है — कड़ी मेहनत, गलत समय पर परिणाम, साक्षात्कार जो सौदे में नहीं बदलते। तय सरकारी ढांचा देर और निराशा लाएगा; लचीला मॉडल (विज़िटिंग सलाहकार, विशेष केंद्र के साथ साझेदारी) ठीक बैठता है, जब अहं पिघले। जीवनसाथी की कुंडली में शनि 9वें से 9वां: विवाह के लगभग नौ महीने बाद उसका भाग्य रास्ता खोलने लगता है।') },
  { title: bi('The teacher who wants a business', 'व्यापार चाहने वाला शिक्षक'), text: bi('Saturn with Mercury and the Moon near the lagna degree, a lunar-side chart: plans and reasons before acting. Business alone is hard — he steps back from a fight, and a partner\'s advice will not be heard. Teaching, advisory and sales talk fit; the first lesson is to set his own value — quote higher so the bargaining lands where he wants. A Mercury sub-period started and the change came within a day.', 'लग्न अंश के पास शनि के साथ बुध और चंद्र, चंद्र पक्ष की कुंडली: करने से पहले योजना और तर्क। अकेला व्यापार कठिन — झगड़े से पीछे हटता है, और साथी की सलाह सुनेगा नहीं। अध्यापन, सलाह और बिक्री की बातचीत ठीक; पहला पाठ अपनी कीमत तय करना — ऊंचा बताएं ताकि मोलभाव वहीं रुके जहां चाहिए। बुध की अंतर्दशा शुरू हुई और एक दिन में बदलाव आ गया।') },
  { title: bi('Two priests', 'दो पुजारी'), text: bi('In both, Mercury is tied to the 10th and the 5th and the 9th supports. One has a Gemini lagna with Mercury in the 9th beside Venus and Saturn in the 5th — the same chant, the same arati, every day. The other, abroad for large fees, has the 5th involved through Venus\'s aspect.', 'दोनों में बुध 10वें और 5वें से जुड़ा और 9वां सहारा देता है। एक का मिथुन लग्न, बुध 9वें में शुक्र के साथ और शनि 5वें में — रोज़ वही जप, वही आरती। दूसरा, बड़ी दक्षिणा पर विदेश जाने वाला, शुक्र की दृष्टि से 5वें को जोड़ता है।') },
  { title: bi('A politician in the mind', 'मन में राजनेता'), text: bi('The 2nd, 4th and 8th are active, the Moon in Jyeshtha in Scorpio in the 2nd: the wish for a local post through networking and community has sat in the mind for years, along with a wish for power and to change things at home. Action is the hard part; the middle of the coming Sun dasha, not its struggling start, is the window to watch.', '2रा, 4था और 8वां सक्रिय, 2रे में वृश्चिक का ज्येष्ठा चंद्र: नेटवर्क और समुदाय से स्थानीय पद की इच्छा बरसों से मन में है, साथ में शक्ति और घर में बदलाव की चाह। कदम उठाना कठिन है; आने वाली सूर्य दशा का मध्य, उसकी संघर्ष भरी शुरुआत नहीं, देखने की खिड़की है।') },
  { title: bi('Commerce on paper, a technical mind', 'कागज़ पर कॉमर्स, दिमाग तकनीकी'), text: bi('Studied commerce and management, but Mars in the 10th, a strong Rahu and Saturn with Venus pull toward technology — creating, systematising, finding a way through. The 4th and 5th lords sit together in the 8th: interest and education ran together and then broke. The lagna lord Mercury, also the 4th lord, sits in the 8th with Saturn in both D1 and D9: a jolt and a change after graduation. The stream was chosen in a Rahu–Mercury period; a retrograde Mercury kept commerce from continuing. Rahu gives the current action, but the energy to work comes from Saturn and Venus. Dashboards and visual reporting suit; tutoring stays a side line.', 'कॉमर्स और प्रबंधन पढ़ा, पर 10वें में मंगल, बलवान राहु और शुक्र के साथ शनि तकनीक की ओर खींचते हैं — कुछ बनाना, व्यवस्थित करना, जुगाड़ से राह निकालना। चतुर्थेश और पंचमेश साथ 8वें में: रुचि और शिक्षा साथ चले और फिर टूटे। लग्नेश बुध, जो चतुर्थेश भी है, D1 और D9 दोनों में शनि के साथ 8वें में: स्नातक के बाद झटका और बदलाव। विषय राहु–बुध की दशा में चुना गया; वक्री बुध ने कॉमर्स जारी नहीं रहने दिया। राहु वर्तमान कर्म देता है, पर काम की ऊर्जा शनि और शुक्र से आती है। डैशबोर्ड और दृश्य रिपोर्टिंग उपयुक्त; ट्यूशन साइड में रहता है।') },
  { title: bi('Tax work, not core finance', 'कर का काम, मूल वित्त नहीं'), text: bi('The lagna points to finance and a strong 7th backs one\'s own effort, yet the work was income tax and GST in an office whose clients were technical, last-minute cases that had tried everywhere else. Money-related, not core finance. Rahu here first gives competition and then ends it — with much running around; an older mentor helps.', 'लग्न वित्त की ओर इशारा करता है और बलवान 7वां अपनी मेहनत को सहारा देता है, फिर भी काम आयकर और जीएसटी का था, ऐसे दफ्तर में जहां ग्राहक तकनीकी, अंतिम समय के मामले थे जो हर जगह कोशिश कर चुके थे। पैसे से जुड़ा, मूल वित्त नहीं। राहु यहां पहले प्रतिस्पर्धा देता है फिर उसे खत्म करता है — बहुत भागदौड़ के साथ; कोई वरिष्ठ मार्गदर्शक मदद करता है।') },
  { title: bi('Settled abroad, back for a job', 'विदेश में बसी, नौकरी के लिए लौटी'), text: bi('Gave up Indian citizenship and came back only to work. Mars, the land of birth, is combust close to the Sun, so it cannot act on the native soil — restless and criticised in India, at ease abroad. Saturn in the 3rd sits 12th from the 4th and pulls away from the roots; the Moon in Uttara Bhadrapada in a kendra is troubled. Venus, the 7th lord, in Swati in the 12th points to a foreign partner. Read: abroad suits this chart; the move back comes within about a year, and marriage waits for the Venus period, not the running Ketu period.', 'भारतीय नागरिकता छोड़ी और केवल काम के लिए लौटीं। जन्मभूमि का कारक मंगल सूर्य के पास अस्त है, इसलिए अपनी मिट्टी पर कर्म नहीं दिला पाता — भारत में बेचैनी और बातें सुनना, विदेश में सहजता। 3रे में शनि 4थे से 12वां है और जड़ों से दूर खींचता है; केंद्र में उत्तरा भाद्रपद का चंद्र परेशान है। सप्तमेश शुक्र स्वाती में 12वें में विदेशी साथी दिखाता है। निष्कर्ष: विदेश ही ठीक; लगभग एक साल में फिर बाहर जाना, और विवाह चल रही केतु दशा में नहीं, शुक्र की दशा में।') },
  { title: bi('A visa that keeps failing', 'बार-बार अटकता वीज़ा'), text: bi('Working abroad, but the visa extension was refused twice — once through the agent, once for a misspelt name — so no job meanwhile. The Moon is weak and the 3rd lord (documents) sits with Saturn in the 9th (long journeys, foreign rules): paperwork and visa trouble. Mars, the land of birth, also rules the 12th and the 7th, so the spouse\'s visa is stuck too. Help comes when transiting Jupiter enters Cancer and reaches the natal Jupiter\'s degree, with the Moon sub-period: act as soon as that period begins.', 'विदेश में काम, पर वीज़ा विस्तार दो बार अस्वीकार — एक बार एजेंट से, एक बार नाम की गलत वर्तनी से — इसलिए इस बीच नौकरी नहीं। चंद्र कमज़ोर है और तृतीयेश (दस्तावेज़) शनि के साथ 9वें (लंबी यात्रा, विदेशी नियम) में: कागज़ और वीज़ा की परेशानी। जन्मभूमि का कारक मंगल 12वें और 7वें का स्वामी भी है, इसलिए पत्नी का वीज़ा भी अटका। सहारा तब, जब गोचर का गुरु कर्क में आकर जन्म गुरु की अंश तक पहुंचे, चंद्र की अंतर्दशा के साथ: वह दशा शुरू होते ही काम करें।') },
  { title: bi('Seven years of service before business', 'व्यापार से पहले सात साल सेवा'), text: bi('A man near thirty, Taurus lagna with Saturn as the yogakaraka, Mars, Mercury, Jupiter and Venus together in the 8th, Ketu in the 10th. He tried job after job and kept none, then started a business with his sister that does not run, while his retired parents press him. The chart wants seven years of service under Saturn first; business later, finally as government contracting. Mercury\'s coming dasha brings the jolt, through family and position, that steadies him.', 'तीस के पास एक पुरुष, वृषभ लग्न जिसमें शनि योगकारक, 8वें में मंगल, बुध, गुरु और शुक्र साथ, 10वें में केतु। उसने नौकरी पर नौकरी आजमाई और कोई नहीं टिकी, फिर बहन के साथ व्यापार शुरू किया जो चल नहीं रहा, जबकि सेवानिवृत्त माता-पिता दबाव डाल रहे हैं। कुंडली पहले शनि के अधीन सात साल सेवा चाहती है; व्यापार बाद में, अंत में सरकारी ठेकेदारी के रूप में। बुध की आने वाली दशा परिवार और पद के रास्ते वह झटका देती है जो उसे स्थिर करता है।') },
]

// ── Three pillars: what a planet does, where a house puts it, how a sign runs it ──

/** Short planet lines for the pillar table (the full lists live in the notes). */
export const PLANET_WORK = {
  Su: { skill: bi('authority and visibility', 'अधिकार और दृश्यता'), work: bi('government, administration, medicine, metals, arms, wood, religious work', 'सरकार, प्रशासन, चिकित्सा, धातु, हथियार, लकड़ी, धार्मिक कार्य'), study: bi('political science, medicine, statistics, physics', 'राजनीति विज्ञान, चिकित्सा, सांख्यिकी, भौतिकी') },
  Mo: { skill: bi('connection with the masses', 'जनता से जुड़ाव'), work: bi('food, care, nursing, art, film, liquids, shipping, travel', 'भोजन, देखभाल, नर्सिंग, कला, फिल्म, तरल पदार्थ, जहाज़रानी, यात्रा'), study: bi('fine arts, music, paramedical, chemistry, psychology', 'ललित कला, संगीत, पैरामेडिकल, रसायन, मनोविज्ञान') },
  Ma: { skill: bi('action, execution and risk', 'कर्म, क्रियान्वयन और जोखिम'), work: bi('defence, police, arms, engineering, surgery, dentistry, steel, machinery operation, fire, cooking, land', 'रक्षा, पुलिस, हथियार, इंजीनियरिंग, सर्जरी, दंत चिकित्सा, इस्पात, मशीन संचालन, अग्नि, रसोई, भूमि'), study: bi('engineering, surgery, geology, mining, architecture', 'इंजीनियरिंग, सर्जरी, भूविज्ञान, खनन, वास्तुकला') },
  Me: { skill: bi('intelligence — money through the mind', 'बुद्धि — दिमाग से पैसा'), work: bi('accounts, teaching, writing, journalism, trade, law, astrology', 'लेखा, अध्यापन, लेखन, पत्रकारिता, व्यापार, कानून, ज्योतिष'), study: bi('maths, accounts, mass communication, software, commerce', 'गणित, लेखा, जनसंचार, सॉफ़्टवेयर, वाणिज्य') },
  Ju: { skill: bi('direction and knowledge — wisdom monetised', 'दिशा और ज्ञान — ज्ञान से कमाई'), work: bi('law, teaching, scripture, banking, finance, auditing, courts, advisory, philosophy, a grocery business', 'कानून, अध्यापन, कथा, बैंकिंग, वित्त, ऑडिट, न्यायालय, सलाह, दर्शन, किराना व्यापार'), study: bi('literature, philosophy, management, finance, economics', 'साहित्य, दर्शन, प्रबंधन, वित्त, अर्थशास्त्र') },
  Ve: { skill: bi('attraction — income through appeal', 'आकर्षण — आकर्षण से आय'), work: bi('jewellery, fashion, perfume, film, music, hotels, vehicles', 'आभूषण, फैशन, इत्र, फिल्म, संगीत, होटल, वाहन'), study: bi('fashion design, music, hospitality', 'फैशन डिज़ाइन, संगीत, आतिथ्य') },
  Sa: { skill: bi('labour, system and discipline', 'श्रम, व्यवस्था और अनुशासन'), work: bi('mining, tunnels, coal, iron, oil, labour, mechanics and repair, farming, security, night work', 'खनन, सुरंग, कोयला, लोहा, तेल, श्रम, मैकेनिक और मरम्मत, खेती, सुरक्षा, रात का काम'), study: bi('geology, labour law, engineering, judiciary', 'भूविज्ञान, श्रम कानून, इंजीनियरिंग, न्यायपालिका') },
  Ra: { skill: bi('innovation, shortcuts and technology', 'नवाचार, शॉर्टकट और तकनीक'), work: bi('hardware, cameras, social media, flying, research, politics', 'हार्डवेयर, कैमरा, सोशल मीडिया, उड़ान, शोध, राजनीति'), study: bi('computing, aviation, photography, space technology', 'कंप्यूटिंग, विमानन, फोटोग्राफी, अंतरिक्ष तकनीक') },
  Ke: { skill: bi('depth without attachment', 'आसक्ति के बिना गहराई'), work: bi('spirituality, philosophy, research, side work', 'अध्यात्म, दर्शन, शोध, साइड काम'), study: bi('languages, metallurgy, philosophy', 'भाषाएं, धातु विज्ञान, दर्शन') },
} as Record<GrahaId, { skill: Bi; work: Bi; study: Bi }>

/** The field each house opens (short form of the notes). */
export const HOUSE_FIELD: Record<number, Bi> = {
  1: bi('entrepreneurship, identity', 'उद्यमिता, पहचान'),
  2: bi('banking, speech, food, publishing', 'बैंकिंग, वाणी, भोजन, प्रकाशन'),
  3: bi('writing, sales, media, sports', 'लेखन, बिक्री, मीडिया, खेल'),
  4: bi('land, vehicles, agriculture, mass emotion', 'भूमि, वाहन, कृषि, जनभावना'),
  5: bi('speculation, mantra, education, entertainment', 'सट्टा, मंत्र, शिक्षा, मनोरंजन'),
  6: bi('service, healing, courts, labour', 'सेवा, उपचार, न्यायालय, श्रम'),
  7: bi('business, partners, the market', 'व्यापार, साझेदार, बाज़ार'),
  8: bi('insurance, research, mining, secret work', 'बीमा, शोध, खनन, गुप्त काम'),
  9: bi('religion, law, publishing, advisory', 'धर्म, कानून, प्रकाशन, सलाह'),
  10: bi('visible karma, government, position', 'दिखने वाला कर्म, सरकार, पद'),
  11: bi('gains, networks — the multiplier', 'लाभ, नेटवर्क — गुणक'),
  12: bi('foreign lands, hospitals, isolation', 'विदेश, अस्पताल, एकांत'),
}

/** How each sign makes its income (short form of the notes). */
export const SIGN_INCOME: Record<number, Bi> = {
  1: bi('grows by taking risk', 'जोखिम लेकर बढ़ता है'),
  2: bi('earns by creating value', 'मूल्य बनाकर कमाता है'),
  3: bi('turns information into currency', 'सूचना को मुद्रा बनाता है'),
  4: bi('earns through emotions and care', 'भावना और देखभाल से कमाता है'),
  5: bi('earns through attention', 'ध्यान आकर्षण से कमाता है'),
  6: bi('earns through precision', 'सटीकता से कमाता है'),
  7: bi('earns by balancing', 'संतुलन से कमाता है'),
  8: bi('earns through secrets; the source stays hidden', 'रहस्य से कमाता है; स्रोत छिपा रहता है'),
  9: bi('earns by expanding knowledge', 'ज्ञान के विस्तार से कमाता है'),
  10: bi('earns through discipline', 'अनुशासन से कमाता है'),
  11: bi('earns through future thinking', 'भविष्य की सोच से कमाता है'),
  12: bi('imagination becomes creation becomes income', 'कल्पना सृजन, सृजन आय'),
}

// ── Profession recipes: what a profession demands ──

export interface RecipePart {
  planet?: GrahaId
  houses?: number[]
  signs?: number[]
  /** The lords of these two houses must be linked. */
  link?: [number, number]
  /** With `planet`: it must be joined with this planet. */
  with?: GrahaId
  why: Bi
  weight: number
}
export interface Recipe { id: string; name: Bi; parts: RecipePart[]; note: Bi }

/** Houses each part looks at: the planet sits in, rules, or aspects one of them. Without houses, its strength counts. */
export const RECIPES: Recipe[] = [
  { id: 'pilot', name: bi('Pilot', 'पायलट'), note: bi('A fighter pilot\'s long arms are Saturn\'s build; defence adds Mars.', 'लड़ाकू पायलट की लंबी भुजाएं शनि की बनावट; रक्षा में मंगल जुड़ता है।'), parts: [
    { planet: 'Ju', houses: [3, 7, 11, 10], why: bi('Jupiter for the sky, on an air house or the 10th', 'आकाश के लिए गुरु, वायु भाव या 10वें पर'), weight: 2 },
    { planet: 'Ma', why: bi('Mars for courage and quick decisions', 'साहस और त्वरित निर्णय के लिए मंगल'), weight: 2 },
    { planet: 'Ra', houses: [3, 7, 9, 10, 11, 12], why: bi('Rahu for technology and flight', 'तकनीक और उड़ान के लिए राहु'), weight: 1.5 },
    { planet: 'Me', why: bi('Mercury for controls and communication', 'नियंत्रण और संचार के लिए बुध'), weight: 1 },
    { planet: 'Sa', why: bi('Saturn for the machine and discipline', 'मशीन और अनुशासन के लिए शनि'), weight: 1 },
    { signs: [3, 7, 11], why: bi('the 10th or its lord in an air sign', '10वां या दशमेश वायु राशि में'), weight: 1 },
  ] },
  { id: 'cabin-crew', name: bi('Cabin crew and air hospitality', 'विमान परिचारिका और हवाई आतिथ्य'), note: bi('Jupiter with Venus is the core; travel houses add.', 'गुरु के साथ शुक्र मूल है; यात्रा भाव जोड़ते हैं।'), parts: [
    { planet: 'Ju', houses: [3, 7, 9, 10, 11, 12], why: bi('Jupiter for the sky', 'आकाश के लिए गुरु'), weight: 2 },
    { planet: 'Ve', houses: [3, 7, 9, 10, 11, 12], why: bi('Venus for service with grace', 'शालीन सेवा के लिए शुक्र'), weight: 2 },
    { planet: 'Mo', houses: [3, 9, 12], why: bi('the Moon for travel and care', 'यात्रा और देखभाल के लिए चंद्र'), weight: 1 },
  ] },
  { id: 'chef', name: bi('Chef', 'शेफ'), note: bi('Hotel management adds the Sun and Venus.', 'होटल प्रबंधन में सूर्य और शुक्र जुड़ते हैं।'), parts: [
    { planet: 'Ma', houses: [2, 3, 6, 10], why: bi('Mars for the fire', 'आग के लिए मंगल'), weight: 2 },
    { planet: 'Sa', why: bi('Saturn for the whole spices', 'खड़े मसालों के लिए शनि'), weight: 1 },
    { planet: 'Ve', houses: [2, 3, 10], why: bi('Venus to grind and refine', 'पीसने और निखारने के लिए शुक्र'), weight: 1.5 },
    { planet: 'Mo', houses: [2, 4, 10], why: bi('the Moon for food', 'भोजन के लिए चंद्र'), weight: 1 },
    { planet: 'Ju', houses: [2], why: bi('Jupiter on the 2nd', '2रे पर गुरु'), weight: 0.5 },
    { signs: [2, 4], houses: [2, 3, 10], why: bi('Taurus or Cancer on the 2nd, 3rd or 10th', '2रे, 3रे या 10वें पर वृषभ या कर्क'), weight: 1 },
  ] },
  { id: 'priest', name: bi('Priest and ritual work', 'पुजारी और कर्मकांड'), note: bi('Saturn on the 5th: the same chant every day.', '5वें पर शनि: रोज़ वही जप।'), parts: [
    { planet: 'Me', houses: [5, 10], why: bi('Mercury tied to the 5th or 10th — chanting, mantra, scripture', '5वें या 10वें से जुड़ा बुध — जप, मंत्र, कथा'), weight: 3 },
    { planet: 'Ve', houses: [5, 9, 10], why: bi('Venus for arati and ritual', 'आरती और विधि के लिए शुक्र'), weight: 1 },
    { planet: 'Ju', houses: [9, 10, 5], why: bi('Jupiter or the 9th lord supports', 'गुरु या नवमेश सहारा देता है'), weight: 1.5 },
    { planet: 'Sa', houses: [5], why: bi('Saturn on the 5th — repetition', '5वें पर शनि — दोहराव'), weight: 1 },
  ] },
  { id: 'purohit', name: bi('Purohit and religious advisor', 'पुरोहित और धार्मिक परामर्श'), note: bi('Sun, Moon, Mars and Rahu together make the class combination; each counts when it touches the 10th.', 'सूर्य, चंद्र, मंगल और राहु मिलकर कक्षा का योग बनाते हैं; हर ग्रह 10वें को छूने पर गिना जाता है।'), parts: [
    { planet: 'Su', houses: [10], why: bi('the Sun tied to the 10th', '10वें से जुड़ा सूर्य'), weight: 1 },
    { planet: 'Mo', houses: [10], why: bi('the Moon tied to the 10th', '10वें से जुड़ा चंद्र'), weight: 1 },
    { planet: 'Ma', houses: [10], why: bi('Mars tied to the 10th', '10वें से जुड़ा मंगल'), weight: 1 },
    { planet: 'Ra', houses: [10], why: bi('Rahu tied to the 10th', '10वें से जुड़ा राहु'), weight: 1 },
  ] },
  { id: 'seva', name: bi('Social service (seva)', 'समाज सेवा'), note: bi('Jupiter, Mercury, Saturn, Venus and Ketu make the class combination; each counts when it touches the 10th.', 'गुरु, बुध, शनि, शुक्र और केतु मिलकर कक्षा का योग बनाते हैं; हर ग्रह 10वें को छूने पर गिना जाता है।'), parts: [
    { planet: 'Ju', houses: [10], why: bi('Jupiter tied to the 10th', '10वें से जुड़ा गुरु'), weight: 1 },
    { planet: 'Me', houses: [10], why: bi('Mercury tied to the 10th', '10वें से जुड़ा बुध'), weight: 1 },
    { planet: 'Sa', houses: [10], why: bi('Saturn tied to the 10th', '10वें से जुड़ा शनि'), weight: 1 },
    { planet: 'Ve', houses: [10], why: bi('Venus tied to the 10th', '10वें से जुड़ा शुक्र'), weight: 1 },
    { planet: 'Ke', houses: [10], why: bi('Ketu tied to the 10th', '10वें से जुड़ा केतु'), weight: 1 },
  ] },
  { id: 'astrologer', name: bi('Astrologer', 'ज्योतिषी'), note: bi('An astrologer is also a counsellor of emotions.', 'ज्योतिषी भावनाओं का परामर्शदाता भी है।'), parts: [
    { link: [5, 8], why: bi('the 5th and 8th lords linked — hidden knowledge, research', 'पंचमेश और अष्टमेश जुड़े — गूढ़ ज्ञान, शोध'), weight: 2 },
    { link: [5, 9], why: bi('the 5th and 9th lords linked — intelligence and dharma', 'पंचमेश और नवमेश जुड़े — बुद्धि और धर्म'), weight: 2 },
    { planet: 'Ju', houses: [2], why: bi('Jupiter on the 2nd or ruling it', '2रे पर या 2रे का स्वामी गुरु'), weight: 1 },
    { planet: 'Me', houses: [5, 8, 10], why: bi('Mercury involved through the 5th, 8th or 10th', '5वें, 8वें या 10वें से बुध जुड़ा'), weight: 1 },
    { planet: 'Ju', why: bi('a strong Jupiter', 'बलवान गुरु'), weight: 1 },
    { planet: 'Ra', with: 'Ju', why: bi('Rahu joined with Jupiter', 'गुरु के साथ जुड़ा राहु'), weight: 1 },
  ] },
  { id: 'vet', name: bi('Veterinarian', 'पशु चिकित्सक'), note: bi('Mercury with Saturn or Ketu also points to animal medicine.', 'शनि या केतु के साथ बुध भी पशु चिकित्सा दिखाता है।'), parts: [
    { planet: 'Su', houses: [4, 6, 12], why: bi('the Sun (the doctor, four-legged animals) on the 4th, 6th or 12th', '4थे, 6ठे या 12वें पर सूर्य (चिकित्सक, चौपाए)'), weight: 2 },
    { planet: 'Sa', houses: [4, 6, 12], why: bi('Saturn (domestic animals) on the 4th, 6th or 12th', '4थे, 6ठे या 12वें पर शनि (पालतू पशु)'), weight: 1 },
    { planet: 'Ke', houses: [4, 6, 12], why: bi('Ketu (animals) on the 4th, 6th or 12th', '4थे, 6ठे या 12वें पर केतु (पशु)'), weight: 1 },
  ] },
]

// ── Nakshatras in the profession (the nakshatra class) ──

export type Gana = 'dev' | 'manushya' | 'rakshasa'
export type NakGroup = 'starter' | 'builder' | 'analyser' | 'destroyer' | 'controller' | 'networker' | 'performer' | 'strategist' | 'listener'

/** Classical gana by nakshatra (0–26), the same one koota matching uses. */
export const NAK_GANA: Gana[] = [
  'dev', 'manushya', 'rakshasa', 'manushya', 'dev', 'manushya', 'dev', 'dev', 'rakshasa',
  'rakshasa', 'manushya', 'manushya', 'dev', 'rakshasa', 'dev', 'rakshasa', 'dev', 'rakshasa',
  'rakshasa', 'manushya', 'manushya', 'dev', 'rakshasa', 'rakshasa', 'manushya', 'manushya', 'dev',
]

export const GANA_INFO: Record<Gana, { name: Bi; theme: Bi; pitfall: Bi; fix: Bi }> = {
  dev: { name: bi('Deva', 'देव'), theme: bi('growth and expansion — teachers, advisors, system builders', 'वृद्धि और विस्तार — शिक्षक, सलाहकार, व्यवस्था खड़ी करने वाले'), pitfall: bi('over-idealism', 'अति आदर्शवाद'), fix: bi('keep the expectations on the ground', 'अपेक्षाएं ज़मीन पर रखें') },
  manushya: { name: bi('Manushya', 'मनुष्य'), theme: bi('practical — business, trade, execution, marketing, media and management', 'व्यावहारिक — व्यापार, क्रियान्वयन, मार्केटिंग, मीडिया और प्रबंधन'), pitfall: bi('greed — this too, that too', 'लालच — यह भी, वह भी'), fix: bi('one main path, depth before width', 'एक मुख्य राह, पहले गहराई फिर विस्तार') },
  rakshasa: { name: bi('Rakshasa', 'राक्षस'), theme: bi('power and control — dominance, transformation, politics, strategy, intelligence, research', 'शक्ति और नियंत्रण — प्रभुत्व, रूपांतरण, राजनीति, रणनीति, खुफिया, शोध'), pitfall: bi('too much control', 'अति नियंत्रण'), fix: bi('learn to hand work over', 'काम सौंपना सीखें') },
}

export const NAK_GROUP_INFO: Record<NakGroup, { name: Bi; role: Bi }> = {
  starter: { name: bi('Starters', 'आरंभकर्ता'), role: bi('initiate and launch — startups, emergency services, new projects', 'शुरू करना — स्टार्टअप, आपात सेवाएं, नई परियोजनाएं') },
  builder: { name: bi('Builders', 'निर्माता'), role: bi('create and sustain — finance, administration, construction, long-term corporate work', 'बनाना और टिकाना — वित्त, प्रशासन, निर्माण, लंबा कॉरपोरेट काम') },
  analyser: { name: bi('Analysers', 'विश्लेषक'), role: bi('search, explore and time it right — research, sales, design, operations', 'खोजना और सही समय पकड़ना — शोध, बिक्री, डिज़ाइन, संचालन') },
  destroyer: { name: bi('Destroyers', 'विध्वंसक'), role: bi('break down and innovate — technology, research, innovation', 'तोड़कर नया बनाना — तकनीक, शोध, नवाचार') },
  controller: { name: bi('Controllers', 'नियंत्रक'), role: bi('control and administer — intelligence, politics, senior management', 'नियंत्रण और प्रशासन — खुफिया, राजनीति, वरिष्ठ प्रबंधन') },
  networker: { name: bi('Networkers', 'संपर्क बनाने वाले'), role: bi('connect — human resources, diplomacy, business development', 'जोड़ना — मानव संसाधन, कूटनीति, व्यापार विकास') },
  performer: { name: bi('Performers', 'प्रदर्शक'), role: bi('persuade, perform, push to the extreme — entertainment, marketing, philosophy', 'मनाना, प्रदर्शन, चरम तक ले जाना — मनोरंजन, मार्केटिंग, दर्शन') },
  strategist: { name: bi('Strategists', 'रणनीतिकार'), role: bi('plan, endure and master — politics, high-pressure administration, deep consulting', 'योजना, सहनशक्ति और महारत — राजनीति, दबाव वाला प्रशासन, गहन परामर्श') },
  listener: { name: bi('Listeners', 'श्रोता'), role: bi('absorb and restore — media, teaching, advisory, policy', 'सुनकर ग्रहण और पुनर्स्थापना — मीडिया, अध्यापन, सलाह, नीति') },
}

export interface NakCareer { core: Bi; style: Bi; power: Bi; fields: Bi; group: NakGroup | null }

/** The profession energy of each nakshatra (0 = Ashwini). */
export const NAK_CAREER: NakCareer[] = [
  { group: 'starter', core: bi('beginning, initiation, healing', 'आरंभ, पहल, उपचार'), style: bi('fast, instant action', 'तेज़, तुरंत कर्म'), power: bi('speed is the success', 'गति ही सफलता'), fields: bi('doctor, emergency medicine, healer, startup founder, disaster management', 'डॉक्टर, आपात चिकित्सा, उपचारक, स्टार्टअप संस्थापक, आपदा प्रबंधन') },
  { group: 'strategist', core: bi('endurance and control', 'सहनशक्ति और नियंत्रण'), style: bi('works under pressure, carries the pain', 'दबाव में काम, पीड़ा सहना'), power: bi('endurance is the strength', 'सहनशक्ति ही बल'), fields: bi('administration, authority roles, corporate, government, high-volume retail', 'प्रशासन, अधिकार वाले पद, कॉरपोरेट, सरकार, भारी बिक्री वाला खुदरा व्यापार') },
  { group: null, core: bi('cutting, purification, sharp decisions', 'काटना, शुद्धि, तीखे निर्णय'), style: bi('all or nothing', 'आर या पार'), power: bi('separation creates clarity', 'अलगाव से स्पष्टता'), fields: bi('surgeon, the military, analyst', 'सर्जन, सेना, विश्लेषक') },
  { group: 'builder', core: bi('growth and attraction', 'वृद्धि और आकर्षण'), style: bi('beautifies and builds', 'सुंदर बनाता और खड़ा करता है'), power: bi('wealth through multiplication — value creation', 'गुणा से धन — मूल्य सृजन'), fields: bi('design, luxury, finance', 'डिज़ाइन, विलासिता, वित्त') },
  { group: 'analyser', core: bi('searching and curiosity', 'खोज और जिज्ञासा'), style: bi('explores without end', 'बिना अंत के खोजता है'), power: bi('the search never ends — targets always rise', 'खोज कभी खत्म नहीं — लक्ष्य हमेशा ऊपर'), fields: bi('research, marketing, sales', 'शोध, मार्केटिंग, बिक्री') },
  { group: 'destroyer', core: bi('destruction that rebuilds', 'पुनर्निर्माण वाला विध्वंस'), style: bi('breaks the system, then innovates', 'व्यवस्था तोड़कर फिर नवाचार'), power: bi('chaos first, then something new', 'पहले उथल-पुथल, फिर कुछ नया'), fields: bi('information technology, technology, coding', 'सूचना प्रौद्योगिकी, तकनीक, कोडिंग') },
  { group: 'listener', core: bi('restoration, back to the basics', 'पुनर्स्थापना, मूल की ओर वापसी'), style: bi('repeat, improve, repeat', 'दोहराना, सुधारना, दोहराना'), power: bi('improvement through repetition — slow masterwork', 'दोहराव से सुधार — धीमी उत्कृष्ट रचना'), fields: bi('teacher, advisor, policy maker, strategist', 'शिक्षक, सलाहकार, नीति निर्माता, रणनीतिकार') },
  { group: 'starter', core: bi('nourishment and silent support', 'पोषण और मौन सहारा'), style: bi('builds support systems', 'सहारे की व्यवस्था बनाता है'), power: bi('support is its power', 'सहारा ही शक्ति'), fields: bi('support roles, care and nurturing professions', 'सहयोगी भूमिकाएं, देखभाल और पोषण वाले पेशे') },
  { group: 'controller', core: bi('binding and invisible control', 'बांधना और अदृश्य नियंत्रण'), style: bi('binds and steers unseen', 'बिना दिखे बांधता और चलाता है'), power: bi('invisible control', 'अदृश्य नियंत्रण'), fields: bi('politics, psychology, intelligence', 'राजनीति, मनोविज्ञान, खुफिया') },
  { group: 'controller', core: bi('legacy and authority', 'विरासत और अधिकार'), style: bi('carries forward the power behind it', 'पीछे की शक्ति को आगे बढ़ाता है'), power: bi('legacy power', 'विरासत की शक्ति'), fields: bi('bureaucracy, politics, leadership, a family business', 'नौकरशाही, राजनीति, नेतृत्व, पारिवारिक व्यापार') },
  { group: 'performer', core: bi('pleasure and charm', 'आनंद और आकर्षण'), style: bi('works through charm', 'आकर्षण से काम'), power: bi('charm is the earning', 'आकर्षण ही कमाई'), fields: bi('media, management, jewellery, modelling, apparel', 'मीडिया, प्रबंधन, आभूषण, मॉडलिंग, परिधान') },
  { group: 'builder', core: bi('agreement, structure, sustainability', 'अनुबंध, संरचना, टिकाऊपन'), style: bi('structured and consistent', 'व्यवस्थित और निरंतर'), power: bi('an invisible discipline', 'अदृश्य अनुशासन'), fields: bi('long-term structured roles, administration, contracts', 'लंबी व्यवस्थित भूमिकाएं, प्रशासन, अनुबंध') },
  { group: 'starter', core: bi('skill of the hands', 'हाथ का कौशल'), style: bi('hands-on', 'हाथ से काम'), power: bi('the hands make the fortune', 'हाथ ही भाग्य बनाते हैं'), fields: bi('surgery, craft, technology, manual labour', 'सर्जरी, शिल्प, तकनीक, शारीरिक श्रम') },
  { group: 'analyser', core: bi('beautiful structures', 'सुंदर संरचनाएं'), style: bi('beauty with precision', 'सटीकता के साथ सौंदर्य'), power: bi('creating structure and space', 'संरचना और जगह रचना'), fields: bi('architecture, design, interior decoration', 'वास्तुकला, डिज़ाइन, इंटीरियर सज्जा') },
  { group: 'networker', core: bi('independence and flexibility', 'स्वतंत्रता और लचीलापन'), style: bi('needs freedom, adapts easily', 'स्वतंत्रता चाहिए, आसानी से ढलता है'), power: bi('freedom breeds growth', 'स्वतंत्रता से वृद्धि'), fields: bi('business, independent trade', 'व्यापार, स्वतंत्र कारोबार') },
  { group: 'strategist', core: bi('the target', 'लक्ष्य'), style: bi('obsessive focus', 'जुनूनी एकाग्रता'), power: bi('focus is the power', 'एकाग्रता ही शक्ति'), fields: bi('politics, business, a passion or hobby carried forward', 'राजनीति, व्यापार, किसी जुनून या शौक को आगे ले जाना') },
  { group: 'networker', core: bi('friendship and networking', 'मित्रता और नेटवर्किंग'), style: bi('builds through relations', 'संबंधों से बनाता है'), power: bi('the network is the net worth', 'नेटवर्क ही धन'), fields: bi('diplomacy, human resources, politics, business', 'कूटनीति, मानव संसाधन, राजनीति, व्यापार') },
  { group: 'controller', core: bi('seniority and secrecy', 'वरिष्ठता और गोपनीयता'), style: bi('power through concealment', 'छिपाकर शक्ति'), power: bi('secrecy is the power', 'गोपनीयता ही शक्ति'), fields: bi('administration, chief executive roles, intelligence', 'प्रशासन, शीर्ष अधिकारी पद, खुफिया') },
  { group: 'destroyer', core: bi('the root cause', 'जड़'), style: bi('uproots things to understand them', 'समझने के लिए जड़ से उखाड़ता है'), power: bi('breaking down to the root', 'जड़ तक तोड़ना'), fields: bi('research, testing, breaking systems, policy', 'शोध, परीक्षण, व्यवस्था तोड़ना, नीति') },
  { group: 'performer', core: bi('victory through persuasion', 'मनाकर जीत'), style: bi('keeps convincing', 'मनाता रहता है'), power: bi('the power to convince — selling the idea before the product', 'मनाने की शक्ति — उत्पाद से पहले विचार बेचना'), fields: bi('marketing, sales, politics, events, concept selling', 'मार्केटिंग, बिक्री, राजनीति, आयोजन, विचार बेचना') },
  { group: 'builder', core: bi('lasting victory through discipline', 'अनुशासन से स्थायी जीत'), style: bi('consistent', 'निरंतर'), power: bi('staying is the strategy — leaving is the biggest mistake', 'टिके रहना ही रणनीति — छोड़ना सबसे बड़ी भूल'), fields: bi('government service, long corporate careers, administration', 'सरकारी सेवा, लंबा कॉरपोरेट करियर, प्रशासन') },
  { group: 'listener', core: bi('learning by listening', 'सुनकर सीखना'), style: bi('listens and absorbs', 'सुनकर ग्रहण करता है'), power: bi('listening is knowledge', 'सुनना ही ज्ञान'), fields: bi('communication, media, teaching', 'संचार, मीडिया, अध्यापन') },
  { group: 'analyser', core: bi('rhythm, timing and wealth', 'लय, समय और धन'), style: bi('works by timing', 'सही समय से काम'), power: bi('timing is wealth', 'समय ही धन'), fields: bi('music, operations, engineering, production', 'संगीत, संचालन, इंजीनियरिंग, उत्पादन') },
  { group: 'destroyer', core: bi('healing in isolation', 'एकांत में उपचार'), style: bi('works alone', 'अकेले काम करता है'), power: bi('isolation is discovery', 'एकांत ही खोज'), fields: bi('research, medicine, psychology', 'शोध, चिकित्सा, मनोविज्ञान') },
  { group: 'performer', core: bi('extreme transformation', 'चरम रूपांतरण'), style: bi('takes things to the extreme', 'चीज़ों को चरम तक ले जाता है'), power: bi('the extreme gives the breakthrough', 'चरम से ही सफलता'), fields: bi('philosophy, the occult', 'दर्शन, गूढ़ विद्या') },
  { group: 'strategist', core: bi('stability and depth', 'स्थिरता और गहराई'), style: bi('masters through depth', 'गहराई से महारत'), power: bi('depth is mastery', 'गहराई ही महारत'), fields: bi('deep consulting, philosophy, fields that need mastery', 'गहन परामर्श, दर्शन, महारत मांगने वाले क्षेत्र') },
  { group: 'networker', core: bi('completion and guidance', 'पूर्णता और मार्गदर्शन'), style: bi('moves through guidance', 'मार्गदर्शन से आगे बढ़ता है'), power: bi('guidance is the path — giving it and seeking it', 'मार्गदर्शन ही राह — देना भी, लेना भी'), fields: bi('mentoring, counselling, spiritual guidance', 'मार्गदर्शन, परामर्श, आध्यात्मिक मार्गदर्शन') },
]

/** Navamsha sign of a pada (1–12) → the style of execution. */
export const PADA_STYLE: Record<number, Bi> = {
  1: bi('action, risk, startups', 'कर्म, जोखिम, स्टार्टअप'),
  2: bi('finance, value, assets', 'वित्त, मूल्य, संपत्ति'),
  3: bi('communication, media, ideas', 'संचार, मीडिया, विचार'),
  4: bi('care, the public, hospitality, homes', 'देखभाल, जनता, आतिथ्य, घर'),
  5: bi('authority, leadership', 'अधिकार, नेतृत्व'),
  6: bi('analysis, procedure', 'विश्लेषण, प्रक्रिया'),
  7: bi('business, negotiation', 'व्यापार, मोलभाव'),
  8: bi('research, secrecy', 'शोध, गोपनीयता'),
  9: bi('teaching, law, travel', 'अध्यापन, कानून, यात्रा'),
  10: bi('administration, structure', 'प्रशासन, संरचना'),
  11: bi('technology, innovation', 'तकनीक, नवाचार'),
  12: bi('creativity, spirituality', 'रचनात्मकता, अध्यात्म'),
}

/** A planet in a nakshatra, as taught (nakshatra 0–26). */
export const PLANET_NAK: { planet: GrahaId; nak: number; text: Bi }[] = [
  { planet: 'Su', nak: 9, text: bi('Sun in Magha: authority in government or corporate systems — administrative and foreign services.', 'मघा का सूर्य: सरकारी या कॉरपोरेट व्यवस्था में अधिकार — प्रशासनिक और विदेश सेवा।') },
  { planet: 'Su', nak: 20, text: bi('Sun in Uttara Ashadha: administrative service, disciplined authority.', 'उत्तराषाढ़ा का सूर्य: प्रशासनिक सेवा, अनुशासित अधिकार।') },
  { planet: 'Su', nak: 15, text: bi('Sun in Vishakha: political strategist, policy making.', 'विशाखा का सूर्य: राजनीतिक रणनीतिकार, नीति निर्माण।') },
  { planet: 'Su', nak: 21, text: bi('Sun in Shravana: public speaker, authority in the media.', 'श्रवण का सूर्य: वक्ता, मीडिया में अधिकार।') },
  { planet: 'Su', nak: 8, text: bi('Sun in Ashlesha: hidden power and intelligence.', 'अश्लेषा का सूर्य: छिपी शक्ति और खुफिया।') },
  { planet: 'Mo', nak: 3, text: bi('Moon in Rohini: luxury and hospitality.', 'रोहिणी का चंद्र: विलासिता और आतिथ्य।') },
  { planet: 'Mo', nak: 14, text: bi('Moon in Swati: business and trade.', 'स्वाती का चंद्र: व्यापार और कारोबार।') },
  { planet: 'Mo', nak: 23, text: bi('Moon in Shatabhisha: psychology and healing — always healing something.', 'शतभिषा का चंद्र: मनोविज्ञान और उपचार — हमेशा कुछ न कुछ ठीक करना।') },
  { planet: 'Mo', nak: 16, text: bi('Moon in Anuradha: a networking-based career.', 'अनुराधा का चंद्र: नेटवर्किंग पर टिका करियर।') },
  { planet: 'Ma', nak: 2, text: bi('Mars in Krittika: surgeon or the military — or, turned wrong, crime.', 'कृत्तिका का मंगल: सर्जन या सेना — या गलत दिशा में अपराध।') },
  { planet: 'Ma', nak: 22, text: bi('Mars in Dhanishtha: operations and engineering, on-floor production — even a dance instructor.', 'धनिष्ठा का मंगल: संचालन और इंजीनियरिंग, उत्पादन — नृत्य प्रशिक्षक भी।') },
  { planet: 'Ma', nak: 18, text: bi('Mars in Mula: research and demolition work — breaking buildings and systems.', 'मूल का मंगल: शोध और तोड़फोड़ का काम — इमारतें और व्यवस्थाएं तोड़ना।') },
  { planet: 'Ma', nak: 17, text: bi('Mars in Jyeshtha: an intelligent, strategic Mars with a spy\'s eye, even in public work.', 'ज्येष्ठा का मंगल: बुद्धिमान, रणनीतिक, जासूस जैसी दृष्टि, सार्वजनिक काम में भी।') },
  { planet: 'Ma', nak: 16, text: bi('Mars in Anuradha: trustworthy, strong networking.', 'अनुराधा का मंगल: भरोसेमंद, मज़बूत नेटवर्किंग।') },
  { planet: 'Ma', nak: 5, text: bi('Mars in Ardra: creative, innovative action — script writing, law, language interpreting.', 'आर्द्रा का मंगल: रचनात्मक, नवोन्मेषी कर्म — पटकथा लेखन, कानून, भाषा अनुवाद।') },
  { planet: 'Me', nak: 0, text: bi('Mercury in Ashwini: startups — quick, intelligent moves.', 'अश्विनी का बुध: स्टार्टअप — तेज़, बुद्धिमान कदम।') },
  { planet: 'Me', nak: 5, text: bi('Mercury in Ardra: software, coding, hacking.', 'आर्द्रा का बुध: सॉफ्टवेयर, कोडिंग, हैकिंग।') },
  { planet: 'Me', nak: 12, text: bi('Mercury in Hasta: skill-based work, design.', 'हस्त का बुध: कौशल वाला काम, डिज़ाइन।') },
  { planet: 'Me', nak: 21, text: bi('Mercury in Shravana: communication and media.', 'श्रवण का बुध: संचार और मीडिया।') },
  { planet: 'Ju', nak: 6, text: bi('Jupiter in Punarvasu: advisor and teacher.', 'पुनर्वसु का गुरु: सलाहकार और शिक्षक।') },
  { planet: 'Ju', nak: 15, text: bi('Jupiter in Vishakha: political advisor.', 'विशाखा का गुरु: राजनीतिक सलाहकार।') },
  { planet: 'Ju', nak: 25, text: bi('Jupiter in Uttara Bhadrapada: philosopher, deep consultant.', 'उत्तरा भाद्रपद का गुरु: दार्शनिक, गहन सलाहकार।') },
  { planet: 'Ve', nak: 3, text: bi('Venus in Rohini: works very well — luxury businesses.', 'रोहिणी का शुक्र: बहुत अच्छा — विलासिता के व्यापार।') },
  { planet: 'Ve', nak: 10, text: bi('Venus in Purva Phalguni: entertainment.', 'पूर्वा फाल्गुनी का शुक्र: मनोरंजन।') },
  { planet: 'Ve', nak: 13, text: bi('Venus in Chitra: design and architecture.', 'चित्रा का शुक्र: डिज़ाइन और वास्तुकला।') },
  { planet: 'Sa', nak: 20, text: bi('Saturn in Uttara Ashadha: administration.', 'उत्तराषाढ़ा का शनि: प्रशासन।') },
  { planet: 'Sa', nak: 23, text: bi('Saturn in Shatabhisha: research or creative work done alone in a closed room.', 'शतभिषा का शनि: बंद कमरे में अकेले शोध या रचनात्मक काम।') },
  { planet: 'Sa', nak: 16, text: bi('Saturn in Anuradha: does very well in corporate management.', 'अनुराधा का शनि: कॉरपोरेट प्रबंधन में बहुत अच्छा।') },
  { planet: 'Ra', nak: 5, text: bi('Rahu in Ardra: a revolution in technology or any other field.', 'आर्द्रा का राहु: तकनीक या किसी भी क्षेत्र में क्रांति।') },
  { planet: 'Ra', nak: 14, text: bi('Rahu in Swati: global business or a global organisation.', 'स्वाती का राहु: वैश्विक व्यापार या वैश्विक संगठन।') },
  { planet: 'Ra', nak: 23, text: bi('Rahu in Shatabhisha: artificial intelligence, research, even space engineering.', 'शतभिषा का राहु: कृत्रिम बुद्धि, शोध, अंतरिक्ष इंजीनियरिंग तक।') },
  { planet: 'Ke', nak: 18, text: bi('Ketu in Mula: the occult or deep research.', 'मूल का केतु: गूढ़ विद्या या गहन शोध।') },
  { planet: 'Ke', nak: 0, text: bi('Ketu in Ashwini: spiritual healer.', 'अश्विनी का केतु: आध्यात्मिक उपचारक।') },
  { planet: 'Ke', nak: 26, text: bi('Ketu in Revati: a guide who shows the way to liberation.', 'रेवती का केतु: मोक्ष की राह दिखाने वाला मार्गदर्शक।') },
]
