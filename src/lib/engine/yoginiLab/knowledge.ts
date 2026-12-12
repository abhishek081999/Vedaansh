// ─────────────────────────────────────────────────────────────
//  src/lib/engine/yoginiLab/knowledge.ts
//  Yogini Dasha lab (power users + admins): the class method for
//  reading an event from the yogini dasha, the yogini qualities from
//  the class notes, and the house rules used to match events.
//  Pure. Server only (scripts/readingBoundary.mjs). Every text is { en, hi }.
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

export type YoginiId = 'mangala' | 'pingala' | 'dhanya' | 'bhramari' | 'bhadrika' | 'ulka' | 'siddha' | 'sankata'
export type YoginiNature = 'benefic' | 'mixed' | 'malefic' | 'highly_benefic' | 'highly_malefic'

export interface Rating { stars: number; note?: Bi }

export interface YoginiKb {
  id: YoginiId
  name: Bi
  planet: 'Mo' | 'Su' | 'Ju' | 'Ma' | 'Me' | 'Sa' | 'Ve' | 'Ra'
  years: number
  nature: YoginiNature
  /** 1 = most favourable (Siddha) … 8 = least (Sankata). */
  rank: number
  theme: Bi
  summary: Bi
  positive: Bi[]
  mind: Bi[]
  negative: Bi[]
  health: Bi | null
  risks: Bi | null
  triggers: Bi[]
  events: Bi[]
  ratings: { career: Rating; finance: Rating; relationships: Rating; spirituality: Rating }
  /** What was said in class about this yogini. */
  classNotes: Bi[]
}

const r = (stars: number, note?: Bi): Rating => (note ? { stars, note } : { stars })

/** Dasha order (Mangala → Sankata), 1 + 2 + … + 8 = 36 years. */
export const YOGINI_KB: YoginiKb[] = [
  {
    id: 'mangala', name: bi('Mangala', 'मंगला'), planet: 'Mo', years: 1, nature: 'benefic', rank: 3,
    theme: bi('Emotions and new beginnings', 'भावनाएं और नई शुरुआत'),
    summary: bi('Emotional awakening and family blessings.', 'भावनात्मक जागरण और परिवार का आशीर्वाद।'),
    positive: [bi('Auspicious karmas and dharma activities', 'शुभ कर्म और धार्मिक कार्य'), bi('Property gains, honour, a chance of marriage', 'संपत्ति लाभ, सम्मान, विवाह की संभावना')],
    mind: [bi('Quick emotional changes, more sensitivity', 'भावनाओं में तेज बदलाव, अधिक संवेदनशीलता'), bi('Memories active, mind highly activated', 'स्मृतियां सक्रिय, मन बहुत सक्रिय')],
    negative: [bi('Childish behaviour, emotional dependency', 'बचकाना व्यवहार, भावनात्मक निर्भरता')],
    health: bi('Emotional instability', 'भावनात्मक अस्थिरता'),
    risks: bi('Decisions by intuition rather than logic', 'तर्क की जगह अंतर्ज्ञान से निर्णय'),
    triggers: [bi('Events around the mother', 'माता से जुड़ी घटनाएं')],
    events: [bi('House changes, the family becomes active', 'घर बदलना, परिवार सक्रिय')],
    ratings: { career: r(3), finance: r(3, bi('property', 'संपत्ति')), relationships: r(4, bi('marriage', 'विवाह')), spirituality: r(4, bi('dharma', 'धर्म')) },
    classNotes: [],
  },
  {
    id: 'pingala', name: bi('Pingala', 'पिंगला'), planet: 'Su', years: 2, nature: 'mixed', rank: 5,
    theme: bi('Identity and authority', 'पहचान और अधिकार'),
    summary: bi('"Who am I?" — a test of identity and authority.', '"मैं कौन हूं?" — पहचान और अधिकार की परीक्षा।'),
    positive: [bi('Fame, authority, promotion', 'यश, अधिकार, पदोन्नति'), bi('Awards, government appreciation, position', 'पुरस्कार, सरकारी सराहना, पद')],
    mind: [bi('Ego activated, identity formed or in crisis', 'अहं सक्रिय, पहचान बनती या संकट में'), bi('Questions about who one is', 'स्वयं की पहचान के प्रश्न')],
    negative: [bi('Identity crisis, possible defamation', 'पहचान का संकट, बदनामी संभव')],
    health: bi('Heart-related disease', 'हृदय संबंधी रोग'),
    risks: bi('Dominance issues, conflict with seniors', 'वर्चस्व की समस्या, वरिष्ठों से टकराव'),
    triggers: [bi('Events around the father', 'पिता से जुड़ी घटनाएं')],
    events: [bi('Promotion or demotion, changes of authority', 'पदोन्नति या पदावनति, अधिकार में बदलाव')],
    ratings: { career: r(4, bi('authority', 'अधिकार')), finance: r(3), relationships: r(2), spirituality: r(2) },
    classNotes: [],
  },
  {
    id: 'dhanya', name: bi('Dhanya', 'धान्या'), planet: 'Ju', years: 3, nature: 'benefic', rank: 4,
    theme: bi('Wealth and wisdom', 'धन और ज्ञान'),
    summary: bi('Wealth through wisdom and patience.', 'ज्ञान और धैर्य से धन।'),
    positive: [bi('Wealth builds up, wisdom', 'धन संचय, ज्ञान'), bi('Marriage, childbirth, education switched on', 'विवाह, संतान जन्म, शिक्षा सक्रिय')],
    mind: [bi('Weighing right and wrong, ethical judgement', 'सही-गलत का मूल्यांकन, नैतिक विवेक'), bi('A long-term vision develops', 'दीर्घकालीन दृष्टि बनती है')],
    negative: [bi('Struggles alongside wealth, delays at work', 'धन के साथ संघर्ष, काम में देरी')],
    health: null,
    risks: bi('Projects get blocked', 'परियोजनाएं अटकती हैं'),
    triggers: [bi('Education, marriage or children — whichever suits the age', 'शिक्षा, विवाह या संतान — जो आयु के अनुकूल हो')],
    events: [bi('Ethical leadership develops', 'नैतिक नेतृत्व का विकास')],
    ratings: { career: r(3), finance: r(4, bi('wealth', 'धन')), relationships: r(4), spirituality: r(4, bi('wisdom', 'ज्ञान')) },
    classNotes: [],
  },
  {
    id: 'bhramari', name: bi('Bhramari', 'भ्रामरी'), planet: 'Ma', years: 4, nature: 'malefic', rank: 6,
    theme: bi('Aggression and competition', 'आक्रामकता और प्रतिस्पर्धा'),
    summary: bi('Channel your fire or get burned.', 'अपनी अग्नि को दिशा दें, नहीं तो वही जलाएगी।'),
    positive: [bi('Victories in competition, exploration', 'प्रतिस्पर्धा में जीत, खोज'), bi('Travel to mountains and hills, adventure', 'पहाड़ों की यात्रा, साहसिक कार्य')],
    mind: [bi('Anger builds up inside, more aggression', 'भीतर क्रोध जमा, आक्रामकता बढ़ती'), bi('A competitive mindset', 'प्रतिस्पर्धी मानसिकता')],
    negative: [bi('A marked rise in aggression', 'आक्रामकता में स्पष्ट वृद्धि')],
    health: bi('Anger held inside', 'भीतर दबा क्रोध'),
    risks: bi('Restlessness, wandering', 'बेचैनी, भटकना'),
    triggers: [bi('Competitive situations', 'प्रतिस्पर्धा की स्थितियां')],
    events: [bi('Travel and exploration', 'यात्रा और खोज')],
    ratings: { career: r(2, bi('competitive', 'प्रतिस्पर्धी')), finance: r(2), relationships: r(2), spirituality: r(2) },
    classNotes: [],
  },
  {
    id: 'bhadrika', name: bi('Bhadrika', 'भद्रिका'), planet: 'Me', years: 5, nature: 'benefic', rank: 2,
    theme: bi('Business and communication', 'व्यापार और संवाद'),
    summary: bi('Business mind switched on — document everything.', 'व्यापारी बुद्धि सक्रिय — सब कुछ लिखित में रखें।'),
    positive: [bi('Business profits, steady income', 'व्यापार में लाभ, स्थिर आय'), bi('Multitasking, auspicious events at home', 'एक साथ कई काम, घर में शुभ कार्य')],
    mind: [bi('Business thinking, ideas of expansion', 'व्यापारिक सोच, विस्तार के विचार'), bi('A negotiating mindset', 'मोलभाव की मानसिकता')],
    negative: [],
    health: null,
    risks: bi('A document problem can break a situation', 'दस्तावेज की गड़बड़ी स्थिति बिगाड़ सकती है'),
    triggers: [bi('Negotiations and agreements', 'मोलभाव और अनुबंध')],
    events: [bi('Business deals, personal and professional', 'व्यापारिक सौदे, निजी और व्यावसायिक')],
    ratings: { career: r(4, bi('business', 'व्यापार')), finance: r(4), relationships: r(3), spirituality: r(2) },
    classNotes: [
      bi('A good dasha: honour and respect, auspicious events at home, interest in business, profit and a steady income.', 'अच्छी दशा: मान-सम्मान, घर में शुभ कार्य, व्यापार में रुचि, लाभ और स्थिर आय।'),
      bi('One becomes a multitasker: thinks of a second business or a branch of the same one.', 'व्यक्ति कई काम साथ करता है: दूसरा व्यापार या उसी की शाखा खोलने की सोचता है।'),
      bi('Trigger points are negotiations, agreements and deals — personal or professional, in business, corporate or government work alike.', 'ट्रिगर बिंदु मोलभाव, अनुबंध और सौदे हैं — निजी या व्यावसायिक, व्यापार, कॉर्पोरेट या सरकारी, तीनों में।'),
      bi('Documentation plays a big role here: it can make you or break you. Education also shows here.', 'यहां दस्तावेजों की बड़ी भूमिका: वही बना भी सकते हैं, बिगाड़ भी सकते हैं। शिक्षा भी यहीं दिखती है।'),
    ],
  },
  {
    id: 'ulka', name: bi('Ulka', 'उल्का'), planet: 'Sa', years: 6, nature: 'malefic', rank: 7,
    theme: bi('Karma and challenges', 'कर्म और चुनौतियां'),
    summary: bi('Karma comes calling — pay your dues.', 'कर्म हिसाब मांगता है — अपना ऋण चुकाएं।'),
    positive: [bi('Money comes (with losses too)', 'पैसा आता है (हानि के साथ)'), bi('Karmic lessons are learned', 'कर्म के सबक मिलते हैं')],
    mind: [bi('Stress from many problems at once', 'एक साथ कई समस्याओं का तनाव'), bi('Fear and anxiety about authority', 'सत्ता और अधिकारियों का डर')],
    negative: [bi('Honour and respect at risk, money lost', 'मान-सम्मान खतरे में, धन हानि')],
    health: bi('Heart, stomach, eyes, teeth and feet', 'हृदय, पेट, आंखें, दांत और पैर'),
    risks: bi('Trouble from the government: ED, income tax or excise raids, traffic fines', 'सरकार से परेशानी: ED, आयकर या एक्साइज के छापे, चालान'),
    triggers: [bi('Dealings with the government', 'सरकार से व्यवहार')],
    events: [bi('Legal and tax matters, karmic debts', 'कानूनी और कर मामले, कार्मिक ऋण')],
    ratings: { career: r(2, bi('struggles', 'संघर्ष')), finance: r(2, bi('mixed', 'मिश्रित')), relationships: r(2), spirituality: r(3, bi('lessons', 'सबक')) },
    classNotes: [
      bi('You get money here, and you lose money here.', 'इसमें पैसा मिलता भी है और जाता भी है।'),
      bi('The honour earned so far is at risk if Saturn is not well placed in the chart: read Ulka through Saturn.', 'अब तक कमाया मान-सम्मान खतरे में, यदि कुंडली में शनि ठीक नहीं बैठा: उल्का को शनि से पढ़ें।'),
      bi('Any one of heart, stomach, eyes, teeth or feet can give trouble.', 'हृदय, पेट, आंखें, दांत या पैर — इनमें से किसी में भी परेशानी हो सकती है।'),
    ],
  },
  {
    id: 'siddha', name: bi('Siddha', 'सिद्धा'), planet: 'Ve', years: 7, nature: 'highly_benefic', rank: 1,
    theme: bi('Success and fulfilment', 'सफलता और पूर्णता'),
    summary: bi('The golden period — desires fulfilled.', 'स्वर्णिम काल — इच्छाएं पूरी।'),
    positive: [bi('Every work is accomplished, success', 'सारे काम सिद्ध, सफलता'), bi('Money, position and relationships fulfilled', 'धन, पद और संबंध पूरे')],
    mind: [bi('Contentment, satisfaction', 'संतोष, तृप्ति'), bi('Desire-fulfilment mode', 'इच्छापूर्ति की अवस्था')],
    negative: [],
    health: null,
    risks: null,
    triggers: [bi('Relationships switched on', 'संबंध सक्रिय')],
    events: [bi('All desires manifest', 'सभी इच्छाएं साकार')],
    ratings: { career: r(5), finance: r(5), relationships: r(5), spirituality: r(4) },
    classNotes: [
      bi('As the name, so the work: it makes every task succeed — money, post, spouse, partner, friends.', 'जैसा नाम वैसा काम: हर काम सिद्ध कराती है — पैसा, पद, जीवनसाथी, मित्र।'),
    ],
  },
  {
    id: 'sankata', name: bi('Sankata', 'संकटा'), planet: 'Ra', years: 8, nature: 'highly_malefic', rank: 8,
    theme: bi('Crisis and transformation', 'संकट और रूपांतरण'),
    summary: bi('Crisis as a catalyst — transform or suffer.', 'संकट ही उत्प्रेरक — बदलें या भुगतें।'),
    positive: [bi('Transformation (if it goes the positive way), foreign travel', 'रूपांतरण (यदि सकारात्मक दिशा में), विदेश यात्रा'), bi('Sudden positive changes are possible', 'अचानक अच्छे बदलाव संभव')],
    mind: [bi('The hardest yogini on the mind', 'मन पर सबसे कठिन योगिनी'), bi('Shadow karma and hidden fears switched on', 'छाया कर्म और छिपे डर सक्रिय')],
    negative: [bi('Betrayal or deception, money lost', 'धोखा या छल, धन हानि')],
    health: null,
    risks: bi('Fear of fire, sudden bad events, leaving home', 'अग्नि भय, अचानक बुरी घटनाएं, घर छूटना'),
    triggers: [bi('Sudden, unexpected events', 'अचानक, अप्रत्याशित घटनाएं')],
    events: [bi('Foreign travel, long journeys', 'विदेश यात्रा, लंबी यात्राएं')],
    ratings: { career: r(1, bi('unstable', 'अस्थिर')), finance: r(1, bi('risk of loss', 'हानि का खतरा')), relationships: r(1, bi('risk of betrayal', 'धोखे का खतरा')), spirituality: r(3, bi('transformation', 'रूपांतरण')) },
    classNotes: [
      bi('Psychologically a tough dasha: it makes you leave home.', 'मनोवैज्ञानिक रूप से कठिन दशा: घर छुड़वा देती है।'),
      bi('It gives far journeys. In old times a small region was a "country": going from Delhi to Agra was already "abroad" — read it as distance, not only as a foreign country.', 'यह दूर की यात्रा कराती है। पुराने समय में छोटा क्षेत्र ही "देश" था: दिल्ली से आगरा जाना भी "विदेश" था — इसे दूरी के रूप में पढ़ें, केवल विदेश नहीं।'),
      bi('It also brings losses and a fear of fire.', 'यह हानि और अग्नि भय भी लाती है।'),
    ],
  },
]

export const YOGINI_BY_PLANET: Record<string, YoginiKb> = Object.fromEntries(YOGINI_KB.map((y) => [y.planet, y]))

/** How to read an event from the yogini dasha, step by step (class method). */
export const METHOD: Bi[] = [
  bi('The yogini dasha tells the nature of an event. Find the event in it, then confirm it in Vimshottari (and later in Jaimini). An event must show in every dasha system.', 'योगिनी दशा घटना का स्वभाव बताती है। घटना इसमें खोजें, फिर विंशोत्तरी में (और आगे जैमिनी में) पुष्टि करें। घटना हर दशा पद्धति में दिखनी चाहिए।'),
  bi('Take the yogini mahadasha and antardasha running on the event date. Stop at MD–AD; use the pratyantar only to fine-time something like a delivery — go deeper and you will "match" anything.', 'घटना की तिथि पर चल रही योगिनी महादशा और अंतर्दशा लें। MD–AD पर रुकें; प्रत्यंतर केवल प्रसव जैसी सटीक तिथि के लिए — और गहरे जाएंगे तो कुछ भी "मिल" जाएगा।'),
  bi('Find the phase. The yogini cycle is 36 years: up to 36 years of age is the 1st phase, 36–72 the 2nd, 72–108 the 3rd.', 'चरण निकालें। योगिनी चक्र 36 वर्ष का है: 36 वर्ष की आयु तक पहला चरण, 36–72 दूसरा, 72–108 तीसरा।'),
  bi('Each yogini rules nakshatras 8 apart. Phase 1 uses its first nakshatra, phase 2 adds 8, phase 3 adds 16 — e.g. Ulka: Krittika (3) → Purva Phalguni (11) → Mula (19).', 'हर योगिनी 8-8 के अंतर पर नक्षत्रों की स्वामी है। पहले चरण में उसका पहला नक्षत्र, दूसरे में 8 जोड़ें, तीसरे में 16 — जैसे उल्का: कृत्तिका (3) → पूर्व फाल्गुनी (11) → मूल (19)।'),
  bi('Use the yogini\'s nakshatra, not the nakshatra\'s lord or deity: Dhanya (Jupiter) in phase 1 is Pushya, though Pushya\'s lord is Saturn and its deity is Brihaspati.', 'योगिनी का नक्षत्र लें, नक्षत्र का स्वामी या देवता नहीं: धान्या (गुरु) का पहला चरण पुष्य है, यद्यपि पुष्य का स्वामी शनि और देवता बृहस्पति हैं।'),
  bi('Make the sign of that nakshatra the lagna (rotate the chart). If the nakshatra spans two signs, the dasha moves through it in proportion: the early part reads from the first sign, the later part from the second.', 'उस नक्षत्र की राशि को लग्न बनाएं (कुंडली घुमाएं)। नक्षत्र दो राशियों में हो तो दशा उसमें अनुपात से चलती है: आरंभ का भाग पहली राशि से, बाद का भाग दूसरी राशि से पढ़ें।'),
  bi('From that lagna, the mahadasha planet\'s house and aspects tell what the event is (Jupiter in the 7th → marriage). The antardasha planet tells its type (Venus in the 11th aspecting the 5th → a love marriage through the social circle).', 'उस लग्न से महादशा ग्रह का भाव और दृष्टि बताते हैं कि घटना क्या है (गुरु 7वें में → विवाह)। अंतर्दशा ग्रह उसका प्रकार बताता है (शुक्र 11वें में, 5वें पर दृष्टि → मित्र मंडली से प्रेम विवाह)।'),
  bi('Then read Vimshottari from the natal lagna: the MD and AD planets\' houses, aspects and dispositors must show the same event (Rahu in the 4th → leaves home; its dispositor in the 12th → far away, for study).', 'फिर जन्म लग्न से विंशोत्तरी पढ़ें: MD और AD ग्रहों के भाव, दृष्टि और राशि स्वामी वही घटना दिखाएं (राहु 4थे में → घर छूटा; उसका राशि स्वामी 12वें में → दूर, पढ़ाई के लिए)।'),
  bi('If an event does not match in one of the systems, the birth time is off. Do not carry on with "two out of three matched, we must be doing something wrong in the third".', 'यदि किसी एक पद्धति में घटना न मिले तो जन्म समय गड़बड़ है। "दो में मिल गई, तीसरे में हम ही कुछ गलत कर रहे होंगे" — ऐसा मानकर आगे न बढ़ें।'),
  bi('Next: match the same events with transit (gochar) and with events in relatives\' lives — mother, father, siblings. All of it, A to Z, must match.', 'आगे: इन्हीं घटनाओं को गोचर से और रिश्तेदारों के जीवन की घटनाओं से मिलाएं — माता, पिता, भाई-बहन। सब कुछ, शुरू से अंत तक, मिलना चाहिए।'),
]

/** Which houses show which event (as used when matching events in class). */
export const HOUSE_RULES: Bi[] = [
  bi('Leaving home: the 4th (home, family) is hit — e.g. Saturn in the 10th aspecting the 4th: leaves home because of work or study; Rahu in the 4th makes one leave.', 'घर छोड़ना: 4था (घर, परिवार) प्रभावित — जैसे 10वें का शनि 4थे को देखे: काम या पढ़ाई के कारण घर छूटता है; 4थे का राहु घर छुड़वाता है।'),
  bi('Short travel within the country: the 3rd.', 'देश के भीतर छोटी यात्रा: 3रा भाव।'),
  bi('Far travel: the 12th — which does not by itself mean abroad.', 'दूर की यात्रा: 12वां — इसका अर्थ अपने आप विदेश नहीं।'),
  bi('Going abroad: the 12th plus the 9th (the visa) and the 3rd (the documents).', 'विदेश जाना: 12वें के साथ 9वां (वीजा) और 3रा (दस्तावेज)।'),
  bi('Marriage: the 7th. For a woman the 8th also switches on at marriage. Rahu is a natural significator of marriage.', 'विवाह: 7वां। स्त्री के विवाह के समय 8वां भी सक्रिय होता है। राहु विवाह का नैसर्गिक कारक है।'),
  bi('Child: the 5th (it shows at the pratyantar of the delivery); Jupiter is the jiva karaka; Ketu gives the child (lineage, DNA); the 2nd — the family grows.', 'संतान: 5वां (प्रसव के प्रत्यंतर में दिखता है); गुरु जीव कारक; केतु संतान देता है (वंश, डीएनए); 2रा — परिवार बढ़ता है।'),
  bi('Property: the 4th. A house bought in the spouse\'s name links to the 7th rather than the 4th.', 'संपत्ति: 4था। जीवनसाथी के नाम पर लिया घर 4थे की जगह 7वें से जुड़ता है।'),
  bi('Education: the 4th is early education (up to the 12th class); higher studies the 5th and 9th.', 'शिक्षा: 4था आरंभिक शिक्षा (12वीं तक); उच्च शिक्षा 5वां और 9वां।'),
  bi('The 11th: desires, acquaintances, community and the social circle.', '11वां: इच्छाएं, जान-पहचान, समुदाय और मित्र मंडली।'),
  bi('A sibling\'s event (e.g. a brother\'s child): the 3rd.', 'भाई-बहन की घटना (जैसे भाई की संतान): 3रा।'),
  bi('Illness: Rahu gives infection, a wrong diagnosis and wrong medicine.', 'बीमारी: राहु संक्रमण, गलत निदान और गलत दवा देता है।'),
]

/** Other rules from the class. */
export const RULES: Bi[] = [
  bi('There is no Ketu among the yoginis: Rahu and Ketu are one body (Svarbhanu), and Ketu has no voice of its own. The yoginis give bhoga — experiences, karma to be lived — not moksha.', 'योगिनियों में केतु नहीं: राहु और केतु एक ही शरीर (स्वर्भानु) हैं, और केतु का अपना स्वर नहीं। योगिनियां भोग देती हैं — अनुभव, भोगने वाले कर्म — मोक्ष नहीं।'),
  bi('Software dates: some programs list each period\'s end date, others can be set to the start date. Check which yours shows before matching an event.', 'सॉफ्टवेयर की तिथियां: कुछ प्रोग्राम हर अवधि की समाप्ति तिथि दिखाते हैं, कुछ में आरंभ तिथि चुनी जा सकती है। घटना मिलाने से पहले देख लें कि आपका कौन सी दिखाता है।'),
  bi('Twins are born only 3–5 minutes apart: lean on D6 for them, but the broad events must still show from the lagna, since D6 is built from it.', 'जुड़वां 3–5 मिनट के अंतर पर जन्मते हैं: उनके लिए D6 पर अधिक भरोसा करें, पर मोटी घटनाएं लग्न से भी दिखनी चाहिए, क्योंकि D6 उसी से बनता है।'),
  bi('Rahu and marriage: Rahu is a natural significator of marriage; a Venus or Jupiter sub-period inside Rahu makes it firm. If marriage is delayed in the chart and Rahu comes first, it makes relationships and loses them. In childhood Rahu gives more friends of the opposite sex.', 'राहु और विवाह: राहु विवाह का नैसर्गिक कारक; राहु में शुक्र या गुरु की अंतर्दशा इसे पक्का करती है। कुंडली में विवाह विलंबित हो और राहु पहले आ जाए, तो संबंध बनाता और गंवाता है। बचपन में राहु विपरीत लिंग के मित्र अधिक देता है।'),
  bi('Do not stretch logic to fit an event (e.g. "education, so look at Mercury too"): read the houses of the running dashas. With enough logic anything will fit.', 'घटना बैठाने के लिए तर्क न खींचें (जैसे "शिक्षा है तो बुध भी देखो"): चल रही दशाओं के भाव पढ़ें। तर्क लगाते जाएंगे तो कुछ भी बैठ जाएगा।'),
  bi('Graha yuddha: planets within 1° of each other are at war. Generally the one with the lower longitude wins; Mars, the commander, mostly wins. Between Sun and Mars neither loses: they eat each other\'s energy.', 'ग्रह युद्ध: 1° के भीतर के ग्रह युद्ध में। सामान्यतः कम अंश वाला जीतता है; सेनापति मंगल अधिकतर जीतता है। सूर्य और मंगल में कोई नहीं हारता: दोनों एक-दूसरे की ऊर्जा खाते हैं।'),
  bi('Prashna for a lost item (a quick read in class; prashna has its own method): the asker is the Moon — Moon with Ketu in the 12th means something lost or invisible. Mars is the karaka of theft: transit Mars combust in the 4th → taken from home. The 7th shows recovery: Saturn there → comes back with great difficulty, if at all.', 'खोई वस्तु का प्रश्न (कक्षा में संक्षिप्त; प्रश्न की अपनी विधि है): पूछने वाला चंद्र है — 12वें में चंद्र केतु के साथ यानी कुछ खोया या अदृश्य। मंगल चोरी का कारक: गोचर का अस्त मंगल 4थे में → घर से गया। 7वां वापसी दिखाता है: वहां शनि → बड़ी मुश्किल से, यदि मिले तो।'),
]

/** Anonymised class examples (no names or birth details). */
export const EXAMPLES: Bi[] = [
  bi('Left home at 17 for engineering — Ulka MD, phase 1 → Krittika → Aries lagna. Saturn in the 10th aspects the 4th: left home for study or work, and to a place by water (the college stood by the Ganga). Vimshottari Rahu–Rahu: Rahu in the 4th, its dispositor in the 12th. Both matched.', '17 वर्ष में इंजीनियरिंग के लिए घर छोड़ा — उल्का MD, पहला चरण → कृत्तिका → मेष लग्न। 10वें का शनि 4थे को देखता है: पढ़ाई या काम के लिए घर छूटा, और पानी वाली जगह (कॉलेज गंगा किनारे था)। विंशोत्तरी राहु–राहु: राहु 4थे में, उसका राशि स्वामी 12वें में। दोनों मिले।'),
  bi('Marriage — Dhanya MD, phase 1 → Pushya → Cancer lagna. Jupiter in the 7th: marriage. AD Venus in the 11th aspecting the 5th: a love marriage through acquaintances. Rahu in the 3rd (12th from the 4th): moved away from home. Vimshottari Jupiter–Venus agreed.', 'विवाह — धान्या MD, पहला चरण → पुष्य → कर्क लग्न। 7वें में गुरु: विवाह। AD शुक्र 11वें में, 5वें पर दृष्टि: जान-पहचान से प्रेम विवाह। 3रे में राहु (4थे से 12वां): घर से दूर गई। विंशोत्तरी गुरु–शुक्र से भी मिला।'),
  bi('Marriage at 30 — Ulka MD ran six years; the event fell after its first quarter, past Krittika\'s 3°20\' in Aries → Taurus lagna. Saturn aspects the 7th and the AD was Venus. The child two years later: Vimshottari Rahu–Ketu with a Venus pratyantar — Ketu gives the child.', '30 वर्ष में विवाह — उल्का MD छह वर्ष चली; घटना उसके पहले चौथाई के बाद हुई, मेष में कृत्तिका के 3°20\' के आगे → वृषभ लग्न। शनि 7वें को देखता है और AD शुक्र की थी। दो वर्ष बाद संतान: विंशोत्तरी राहु–केतु, शुक्र का प्रत्यंतर — केतु संतान देता है।'),
  bi('College and a friendship that later hurt — Bhadrika MD, phase 1 → Bharani → Aries lagna. Mercury in the 10th, its signs on the 3rd and 6th (a daily short commute), aspecting the 4th.', 'कॉलेज और एक मित्रता जिसने बाद में चोट दी — भद्रिका MD, पहला चरण → भरणी → मेष लग्न। बुध 10वें में, उसकी राशियां 3रे और 6ठे पर (रोज की छोटी यात्रा), 4थे पर दृष्टि।'),
  bi('A serious illness — Sankata → Mrigashira → Taurus lagna; Rahu in the 5th: infection, a wrong diagnosis, wrong medicine.', 'गंभीर बीमारी — संकटा → मृगशिरा → वृषभ लग्न; 5वें में राहु: संक्रमण, गलत निदान, गलत दवा।'),
  bi('Where events did not match — a move to another city with no 3rd house, a property purchase with no 4th — the birth time was taken as off by a few minutes and set aside for rectification, not read around.', 'जहां घटनाएं नहीं मिलीं — दूसरे शहर जाना पर 3रा सक्रिय नहीं, संपत्ति खरीद पर 4था नहीं — वहां जन्म समय कुछ मिनट गड़बड़ माना गया और शोधन के लिए रखा गया, घुमाकर नहीं पढ़ा गया।'),
]

/** Natural friendship as written in the notes. */
export const FRIENDSHIP: { planet: string; friends: string[]; neutral: string[]; enemies: string[] }[] = [
  { planet: 'Su', friends: ['Mo', 'Ma', 'Ju'], neutral: ['Me'], enemies: ['Ve', 'Sa'] },
  { planet: 'Mo', friends: ['Su', 'Me'], neutral: ['Ma', 'Ju', 'Ve', 'Sa'], enemies: [] },
  { planet: 'Ma', friends: ['Su', 'Mo', 'Ju'], neutral: ['Ve', 'Sa'], enemies: ['Me'] },
  { planet: 'Me', friends: ['Su', 'Ve'], neutral: ['Ma', 'Ju', 'Sa'], enemies: ['Mo'] },
  { planet: 'Ju', friends: ['Su', 'Mo', 'Ma'], neutral: ['Sa'], enemies: ['Ve', 'Me'] },
  { planet: 'Ve', friends: ['Sa', 'Me'], neutral: ['Ju', 'Ma'], enemies: ['Su', 'Mo'] },
  { planet: 'Sa', friends: ['Me', 'Ve'], neutral: ['Ju'], enemies: ['Su', 'Mo', 'Ma'] },
]

export type EventKind = 'marriage' | 'child' | 'leave_home' | 'short_travel' | 'far_travel' | 'foreign' | 'property' | 'health' | 'education' | 'career' | 'money' | 'sibling' | 'friendship'

export const EVENT_KINDS: EventKind[] = ['marriage', 'child', 'leave_home', 'short_travel', 'far_travel', 'foreign', 'property', 'health', 'education', 'career', 'money', 'sibling', 'friendship']

/** Houses an event must touch (all of `need` when `all`, else any), with helpful houses and karakas. */
export const EVENT_RULES: Record<EventKind, { need: number[]; all?: boolean; help: number[]; karakas: string[] }> = {
  marriage: { need: [7], help: [2, 5, 8, 11], karakas: ['Ve', 'Ju', 'Ra'] },
  child: { need: [5], help: [2, 9], karakas: ['Ju', 'Ke'] },
  leave_home: { need: [4, 12], help: [3], karakas: ['Ra', 'Sa'] },
  short_travel: { need: [3], help: [9], karakas: [] },
  far_travel: { need: [12], help: [9, 3], karakas: ['Ra'] },
  foreign: { need: [12, 9], all: true, help: [3], karakas: ['Ra'] },
  property: { need: [4], help: [2, 11, 7], karakas: ['Ma'] },
  health: { need: [6, 8], help: [1, 12], karakas: [] },
  education: { need: [4, 5, 9], help: [3], karakas: ['Me', 'Ju'] },
  career: { need: [10, 6], help: [2, 11], karakas: ['Sa', 'Su'] },
  money: { need: [2, 11], help: [5, 9], karakas: ['Ju', 'Ve'] },
  sibling: { need: [3], help: [11], karakas: ['Ma'] },
  friendship: { need: [11], help: [3, 7], karakas: [] },
}

export const HOUSE_MEANING: Record<number, Bi> = {
  1: bi('self, body', 'स्वयं, शरीर'),
  2: bi('family, money, speech', 'परिवार, धन, वाणी'),
  3: bi('short travel, documents, siblings', 'छोटी यात्रा, दस्तावेज, भाई-बहन'),
  4: bi('home, mother, early education, property', 'घर, माता, आरंभिक शिक्षा, संपत्ति'),
  5: bi('children, love, higher learning', 'संतान, प्रेम, उच्च शिक्षा'),
  6: bi('service, disease, disputes', 'सेवा, रोग, विवाद'),
  7: bi('marriage, partner', 'विवाह, साथी'),
  8: bi('sudden change, in-laws', 'अचानक बदलाव, ससुराल'),
  9: bi('luck, father, long travel, visa', 'भाग्य, पिता, लंबी यात्रा, वीजा'),
  10: bi('work, status', 'कर्म, प्रतिष्ठा'),
  11: bi('gains, desires, social circle', 'लाभ, इच्छाएं, मित्र मंडली'),
  12: bi('far places, loss, expense', 'दूर स्थान, हानि, व्यय'),
}

/** Corrections made to the pasted notes table. */
export const DATA_NOTES: Bi[] = [
  bi('The notes\' nakshatra table gave Uttara Bhadrapada 6 years; it belongs to Bhadrika, so it is 5.', 'नोट्स की नक्षत्र तालिका में उत्तर भाद्रपद के 6 वर्ष लिखे थे; यह भद्रिका का है, इसलिए 5 वर्ष।'),
  bi('The notes\' spirituality column was shifted by one row; it is realigned so that Mangala = dharma, Dhanya = wisdom, Ulka = lessons and Sankata = transformation.', 'नोट्स में आध्यात्म का स्तंभ एक पंक्ति खिसका था; उसे ठीक किया गया: मंगला = धर्म, धान्या = ज्ञान, उल्का = सबक, संकटा = रूपांतरण।'),
  bi('Phase by age follows the class. Where a nakshatra spans two signs, the switch date is worked out in proportion to the degrees; check both signs when an event falls near it.', 'आयु से चरण कक्षा के अनुसार। जहां नक्षत्र दो राशियों में है, वहां राशि बदलने की तिथि अंशों के अनुपात से निकाली गई है; घटना उसके पास हो तो दोनों राशियां देखें।'),
]

export type { Bi }
