// ─────────────────────────────────────────────────────────────
//  src/lib/engine/marriageLab/knowledgeMilan.ts
//  Marriage lab, fourth set of classes: Ashtakoot (Gun Milan) as the
//  first stage of match-making — the eight kutas, their psychology,
//  Gana / Bhakoot / Nadi rules, why a score alone never decides, and
//  the deeper chart work (D1–D9, Venus–Mars, longevity, vaidhavya,
//  second marriage and affairs). English + Hindi. Cases anonymised.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

// ── The eight kutas (points 1…8 → 36) ──

export const KOOTA_ORDER = [
  'varna', 'vashya', 'tara', 'yoni', 'maitri', 'gana', 'bhakoot', 'nadi',
] as const
export type KootaId = (typeof KOOTA_ORDER)[number]

export const KOOTA: Record<KootaId, { name: Bi; points: number; means: Bi }> = {
  varna: {
    name: bi('Varna', 'वर्ण'),
    points: 1,
    means: bi('Spiritual layer and elemental temperament from the Moon sign.', 'चंद्र राशि से आध्यात्मिक परत और तत्व स्वभाव।'),
  },
  vashya: {
    name: bi('Vashya', 'वश्य'),
    points: 2,
    means: bi('Who holds influence and how much freedom each needs in the bond.', 'रिश्ते में प्रभाव किसके पास, और कितनी स्वतंत्रता चाहिए।'),
  },
  tara: {
    name: bi('Tara', 'तारा'),
    points: 3,
    means: bi('Luck and energy balance between the two birth nakshatras.', 'दोनों जन्म नक्षत्रों के बीच भाग्य और ऊर्जा का संतुलन।'),
  },
  yoni: {
    name: bi('Yoni', 'योनि'),
    points: 4,
    means: bi('Biological behaviour, physical affection and sexual compatibility.', 'जैविक व्यवहार, शारीरिक स्नेह और यौन अनुकूलता।'),
  },
  maitri: {
    name: bi('Graha Maitri', 'ग्रह मैत्री'),
    points: 5,
    means: bi('Emotional friendship — how the two Moon-sign lords relate.', 'भावनात्मक मित्रता — दोनों चंद्र राशि स्वामियों का संबंध।'),
  },
  gana: {
    name: bi('Gana', 'गण'),
    points: 6,
    means: bi('Response pattern: Deva, Manushya or Rakshasa temperament.', 'प्रतिक्रिया का ढंग: देव, मनुष्य या राक्षस स्वभाव।'),
  },
  bhakoot: {
    name: bi('Bhakoot', 'भकूट'),
    points: 7,
    means: bi('Life perspective, karmic struggle and whether fortune runs smooth or jagged.', 'जीवन दृष्टि, कार्मिक संघर्ष, और भाग्य सहज है या टेढ़ा।'),
  },
  nadi: {
    name: bi('Nadi', 'नाड़ी'),
    points: 8,
    means: bi('Pranic energy and progeny — the three nadis must not match.', 'प्राण ऊर्जा और संतति — तीन नाड़ियां एक जैसी नहीं होनी चाहिए।'),
  },
}

/** Moon-sign → Varna (classical). */
export const VARNA_BY_RASHI: { varna: Bi; rashis: string; element: Bi; psych: Bi }[] = [
  {
    varna: bi('Brahmin', 'ब्राह्मण'),
    rashis: '4, 8, 12',
    element: bi('Water', 'जल'),
    psych: bi('Knowledge and an inner spiritual compass in the native\'s own circle; emotions run deep; adaptable.', 'अपने घेरे में ज्ञान और भीतरी आध्यात्मिक दिशा; भावनाएं गहरी; अनुकूलनशील।'),
  },
  {
    varna: bi('Kshatriya', 'क्षत्रिय'),
    rashis: '1, 5, 9',
    element: bi('Fire', 'अग्नि'),
    psych: bi('Leadership, power as endurance, and courage — not only force.', 'नेतृत्व, सहनशक्ति के रूप में शक्ति, और साहस — केवल बल नहीं।'),
  },
  {
    varna: bi('Vaishya', 'वैश्य'),
    rashis: '2, 6, 10',
    element: bi('Earth', 'पृथ्वी'),
    psych: bi('Practical, stable, diplomatic — gets the work done politely.', 'व्यावहारिक, स्थिर, विनम्र — काम शिष्टाचार से निकलवाता है।'),
  },
  {
    varna: bi('Shudra', 'शूद्र'),
    rashis: '3, 7, 11',
    element: bi('Air', 'वायु'),
    psych: bi('Service-minded, social, networking — moves and connects.', 'सेवा भाव, सामाजिक, जुड़ाव — घूमता और जोड़ता रहता है।'),
  },
]

/** Score band the class uses for Ashtakoot alone. */
export const ASHTAKOOT_BAND: { band: Bi; range: string; text: Bi }[] = [
  {
    band: bi('Below minimum', 'न्यूनतम से कम'),
    range: '< 18',
    text: bi('Classically refused for marriage on Ashtakoot alone — yet many low-gun marriages run well when the karmic bond is strong.', 'केवल अष्टकूट पर शास्त्रीय रूप से मना — फिर भी कम गुण वाले कई विवाह कार्मिक बंधन मजबूत होने पर अच्छे चलते हैं।'),
  },
  {
    band: bi('Eligible band', 'योग्य सीमा'),
    range: '18–32',
    text: bi('Traditionally accepted. Still only the first stage — never the last word.', 'पारंपरिक रूप से स्वीकृत। फिर भी केवल पहली सीढ़ी — अंतिम शब्द कभी नहीं।'),
  },
  {
    band: bi('Above ideal', 'आदर्श से ऊपर'),
    range: '> 32',
    text: bi('Often refused too: too mechanical a match. High scores still divorce when Venus, Mars and the houses disagree.', 'अक्सर मना भी: अत्यधिक यांत्रिक मिलान। ऊंचे अंक भी तब तलाक देते हैं जब शुक्र, मंगल और भाव न मिलें।'),
  },
]

/** Stages after Ashtakoot. */
export const MATCH_STAGES: { step: number; name: Bi; text: Bi }[] = [
  {
    step: 1,
    name: bi('Ashtakoot', 'अष्टकूट'),
    text: bi('Moon and nakshatra psychology — emotional, energy and karmic layers in outline.', 'चंद्र और नक्षत्र मनोविज्ञान — भावना, ऊर्जा और कर्म की रूपरेखा।'),
  },
  {
    step: 2,
    name: bi('D1 and D9', 'लग्न और नवांश'),
    text: bi('Both charts in full: lagna, the 2nd, 4th, 5th, 7th, 8th, 9th, 11th and 12th.', 'दोनों कुंडलियां पूरी: लग्न, दूसरा, चौथा, पांचवां, सातवां, आठवां, नवां, ग्यारहवां और बारहवां।'),
  },
  {
    step: 3,
    name: bi('Venus–Mars chemistry', 'शुक्र–मंगल रसायन'),
    text: bi('How Venus and Mars of each chart meet the other — attraction, conflict and balance.', 'हर कुंडली का शुक्र-मंगल दूसरी से कैसे मिलता है — आकर्षण, टकराव और संतुलन।'),
  },
  {
    step: 4,
    name: bi('Longevity and dasha', 'आयु और दशा'),
    text: bi('Both people\'s longevity, current and coming dashas, and how each affects the other.', 'दोनों की आयु, चालू और आने वाली दशाएं, और एक-दूसरे पर प्रभाव।'),
  },
]

/** Houses the class insists on reading for a match. */
export const MATCH_HOUSES: { house: number; role: Bi }[] = [
  { house: 1, role: bi('Personality and physical compatibility', 'व्यक्तित्व और शारीरिक अनुकूलता') },
  { house: 2, role: bi('Family, speech, wealth of the house', 'परिवार, वाणी, घर की संपत्ति') },
  { house: 3, role: bi('Desires, courage, communication (first of Kama trikona)', 'इच्छाएं, साहस, संवाद (काम त्रिकोण का पहला)') },
  { house: 4, role: bi('Domestic happiness, mother, rootedness', 'घरेलू सुख, माता, जड़ें') },
  { house: 5, role: bi('Romance, children, creativity', 'प्रेम, संतान, सृजन') },
  { house: 7, role: bi('Spouse and partnership', 'जीवनसाथी और साझेदारी') },
  { house: 8, role: bi('Longevity of marriage, intimacy, secrets', 'विवाह की आयु, निकटता, रहस्य') },
  { house: 9, role: bi('Dharma, fortune, second marriage after the first ends', 'धर्म, भाग्य, पहला खत्म होने पर दूसरा विवाह') },
  { house: 11, role: bi('Fulfilment of desires, gains (third of Kama trikona)', 'इच्छाओं की पूर्ति, लाभ (काम त्रिकोण का तीसरा)') },
  { house: 12, role: bi('Bedroom, losses, foreign ties', 'शय्या, हानि, विदेशी संबंध') },
]

/** 7th-lord placement notes from the live matching class. */
export const SEVENTH_LORD_MATCH: { place: Bi; text: Bi }[] = [
  {
    place: bi('7th lord in the 5th', 'सप्तमेश पांचवें में'),
    text: bi('Seeks maturity and a soul-level bond; may look outside the marriage for that connection.', 'परिपक्वता और आत्मिक जुड़ाव खोजता है; वह जुड़ाव शादी के बाहर भी खोज सकता है।'),
  },
  {
    place: bi('5th lord in the 7th', 'पंचमेश सातवें में'),
    text: bi('Romance converts into marriage.', 'प्रेम विवाह में बदलता है।'),
  },
  {
    place: bi('7th lord in the 8th', 'सप्तमेश आठवें में'),
    text: bi('Hidden or secretive partner dynamics.', 'छिपे या रहस्यमय साथी की गतिशीलता।'),
  },
  {
    place: bi('7th lord in Ketu\'s nakshatra', 'सप्तमेश केतु के नक्षत्र में'),
    text: bi('Separation is likely — the bond may hold legally while living apart.', 'अलगाव संभावित — कानूनी बंधन रहते हुए भी अलग रहना।'),
  },
  {
    place: bi('7th lord in a dual sign', 'सप्तमेश द्विस्वभाव राशि में'),
    text: bi('Possibility of two marriages — one factor among many, not a verdict.', 'दो विवाह की संभावना — कई कारकों में एक, निर्णय नहीं।'),
  },
]

// ── Class notes ──

export const NOTES_MILAN: { id: string; title: Bi; items: Bi[] }[] = [
  {
    id: 'ashtakootIntro',
    title: bi('Ashtakoot is only the first stage', 'अष्टकूट केवल पहली सीढ़ी है'),
    items: [
      bi('The eight kutas — Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi — score 1 through 8 and total 36. A classical minimum of 18 is the eligibility floor for marriage on this matrix alone.', 'आठ कूट — वर्ण, वश्य, तारा, योनि, ग्रह मैत्री, गण, भकूट, नाड़ी — एक से आठ अंक और कुल 36। केवल इसी जाल पर विवाह के लिए शास्त्रीय न्यूनतम 18 है।'),
      bi('The whole of Ashtakoot rests on the Moon — Moon signs and Moon nakshatras. You cannot marry on Moon psychology alone: Venus, Mars, Jupiter and Saturn must all speak.', 'पूरा अष्टकूट चंद्र पर टिका है — चंद्र राशि और चंद्र नक्षत्र। केवल चंद्र मनोविज्ञान पर शादी नहीं होती: शुक्र, मंगल, गुरु और शनि सब बोलें।'),
      bi('People stop at the score: "thirty-two guns, do it." That is mechanical. Charts with 4, 9, 13 guns have run beautifully for years; charts with 28–32 have ended in divorce. The number is a threshold, not a verdict.', 'लोग अंक पर रुक जाते हैं: "बत्तीस गुण, कर दो।" वह यांत्रिक है। चार, नौ, तेरह गुण वाले चार्ट वर्षों से सुंदर चलते हैं; अट्ठाईस-बत्तीस वाले तलाक में खत्म होते हैं। अंक देहली है, निर्णय नहीं।'),
      bi('Refuse both below 18 and above 32 when Ashtakoot is the only tool — and still refuse a "perfect" score when D1, D9 and Venus–Mars disagree.', 'केवल अष्टकूट हो तो 18 से कम और 32 से ऊपर दोनों मना करें — और जब लग्न, नवांश और शुक्र–मंगल न मिलें तो "पूर्ण" अंक भी मना करें।'),
      bi('Bhakoot weighs heavy in Brahmin traditions; Nadi and Bhakoot both weigh heavy in the South and the North. The sequence of points is fixed; the weight you give each kuta is not.', 'ब्राह्मण परंपरा में भकूट भारी; दक्षिण और उत्तर दोनों में नाड़ी और भकूट भारी। अंकों का क्रम तय है; हर कूट को आप कितना भार दें वह नहीं।'),
      bi('Ashtakoot mixes psychology, energy and karma theory. That mix is real — and still incomplete without the rest of the charts.', 'अष्टकूट मनोविज्ञान, ऊर्जा और कर्म सिद्धांत मिलाता है। वह मिश्रण सच्चा है — और बाकी कुंडलियों के बिना अधूरा भी।'),
    ],
  },
  {
    id: 'kootPsychology',
    title: bi('What each kuta is really measuring', 'हर कूट असल में क्या मापता है'),
    items: [
      bi('Varna: the spiritual layer and the element flowing in you — water knowledge, fire leadership, earth practicality, air networking. Fire can boil water into steam: identity loss for the water partner if unmatched.', 'वर्ण: आध्यात्मिक परत और आपके अंदर बहता तत्व — जल ज्ञान, अग्नि नेतृत्व, पृथ्वी व्यावहारिकता, वायु जुड़ाव। अग्नि जल को भाप बना सकती है: बेमेल हो तो जल साथी की पहचान मिटे।'),
      bi('Vashya: control, attraction and who dominates — Manav, Chatushpad, Jalchar, Vanchar, Keet. Leo with Pisces is fire over water: the Leo side tends to overpower.', 'वश्य: नियंत्रण, आकर्षण और कौन हावी — मानव, चतुष्पद, जलचर, वनचर, कीट। सिंह-मीन अग्नि पर जल: सिंह पक्ष दबाता है।'),
      bi('Tara: luck versus the will to work. Strong luck without effort favours once or twice — not forever. Count both ways (boy→girl and girl→boy); remainder 3, 5 or 7 after ÷9 is inauspicious — both sides should clear.', 'तारा: भाग्य बनाम मेहनत की इच्छा। बिना प्रयास के बलवान भाग्य एक-दो बार ही साथ देता है। दोनों ओर गिनें; 9 से भाग पर शेष 3, 5 या 7 अशुभ — दोनों ओर साफ होना चाहिए।'),
      bi('Yoni: sexual life and biological expression — how you touch, need space, or stay. Same yoni = 4; friend = 3; neutral = 2; enemy = 1; great enemy = 0. Weighed heavily in some communities.', 'योनि: यौन जीवन और जैविक अभिव्यक्ति — कैसे छूते, जगह चाहते या ठहरते। एक योनि = 4; मित्र = 3; सम = 2; शत्रु = 1; अति शत्रु = 0। कुछ समुदायों में बहुत भार।'),
      bi('Graha Maitri: emotional friendship between the Moon-sign lords. Same or friendly lords = full 5; one-sided friendliness less; mutual neutrals middling.', 'ग्रह मैत्री: चंद्र राशि स्वामियों की भावनात्मक मित्रता। एक या मित्र स्वामी = पूरे 5; एकतरफा मित्रता कम; आपसी सम मध्यम।'),
      bi('Gana: response pattern — Deva calm, Manushya balanced, Rakshasa intense. Two Rakshasas can score full points and still eat each other; Deva boy + Manushya girl scores well, the reverse less.', 'गण: प्रतिक्रिया — देव शांत, मनुष्य संतुलित, राक्षस तीव्र। दो राक्षस पूरे अंक भी खा सकते हैं; देव वर + मनुष्य वधू अच्छा, उल्टा कम।'),
      bi('Bhakoot: life perspective and karmic jaggedness from Moon-sign distance — 2/12, 5/9, 6/8 score 0 unless cancelled; same rashi is auspicious if nakshatra (or pada) differs.', 'भकूट: चंद्र राशि दूरी से जीवन दृष्टि और कार्मिक टेढ़ापन — 2/12, 5/9, 6/8 बिना निवृत्ति के 0; एक राशि शुभ अगर नक्षत्र (या पद) अलग।'),
      bi('Nadi: pranic energy and progeny. Same nadi = Nadi dosha (0 of 8). Different = full 8. Often compared to matching blood groups in folk talk — the real read is energy, not medicine.', 'नाड़ी: प्राण ऊर्जा और संतति। एक नाड़ी = नाड़ी दोष (8 में से 0)। अलग = पूरे 8। लोक में रक्त समूह से तुलना — असल पाठ ऊर्जा का है, चिकित्सा का नहीं।'),
    ],
  },
  {
    id: 'ganaBhakootNadi',
    title: bi('Gana, Bhakoot and Nadi — rules and cancellations', 'गण, भकूट और नाड़ी — नियम और निवृत्ति'),
    items: [
      bi('Gana from birth nakshatra only (again the Moon), never from lagna. Same gana = 6. Boy Deva + girl Manushya = 6; girl Deva + boy Manushya = 5. Boy Rakshasa + girl Deva = 1; the reverse = 0. Two Rakshasas = 6.', 'गण केवल जन्म नक्षत्र से (फिर चंद्र), लग्न से नहीं। एक गण = 6। वर देव + वधू मनुष्य = 6; वधू देव + वर मनुष्य = 5। वर राक्षस + वधू देव = 1; उल्टा = 0। दोनों राक्षस = 6।'),
      bi('Bhakoot dosha on 2/12, 5/9, 6/8. Cheat codes: boy\'s Moon 2nd from girl is worse than the reverse; boy 5th from girl softens 5/9, boy 9th worsens it (santana). Friendly 2/12 pairs and friendly 6/8 lords can cancel.', 'भकूट दोष 2/12, 5/9, 6/8 पर। चीट: लड़के का चंद्र लड़की से दूसरा बदतर; लड़का पांचवां 5/9 को नरम, नौवां बिगाड़ता (संतति)। मित्र 2/12 जोड़े और मित्र 6/8 स्वामी निवृत्त कर सकते हैं।'),
      bi('4/10 is generally good but some pairs give daridra yoga in married life (e.g. Taurus–Leo, Cancer–Libra, Virgo–Sagittarius, Scorpio–Aquarius, Capricorn–Aries, Pisces–Gemini).', '4/10 सामान्यतः शुभ पर कुछ जोड़े विवाहित जीवन में दरिद्र योग देते हैं (जैसे वृषभ–सिंह, कर्क–तुला, कन्या–धनु, वृश्चिक–कुंभ, मकर–मेष, मीन–मिथुन)।'),
      bi('Cancel Bhakoot when sign lords are friends, Nadi is clean, navamsha of the signs are friendly, or Vashya and Nadi support — especially in Brahmin reads that weigh Bhakoot hard.', 'भकूट तब छोड़ें जब राशि स्वामी मित्र हों, नाड़ी शुद्ध हो, राशियों के नवांश मित्र हों, या वश्य-नाड़ी सहारा दें — खासकर जहां भकूट भारी माना जाता है।'),
      bi('Nadi dosha cancelled when: same Moon rashi but different nakshatra; same nakshatra but different rashi (edge nakshatras); same nakshatra but different pada.', 'नाड़ी दोष निवृत्त: एक चंद्र राशि पर अलग नक्षत्र; एक नक्षत्र पर अलग राशि (किनारे के नक्षत्र); एक नक्षत्र पर अलग पद।'),
      bi('Girl\'s nakshatra to boy\'s as the 2nd is very inauspicious. Distance girl→boy: up to 9 inauspicious, 10–18 medium, beyond 18 auspicious.', 'लड़की के नक्षत्र से लड़के का दूसरा बहुत अशुभ। दूरी लड़की→लड़का: 9 तक अशुभ, 10–18 मध्यम, 18 से अधिक शुभ।'),
      bi('You will hear only two doshas named aloud most often: Nadi dosha and Bhakoot dosha. Both matter for the individual and for the couple.', 'अक्सर दो ही दोष नाम से सुनेंगे: नाड़ी दोष और भकूट दोष। दोनों व्यक्ति और जोड़े के लिए मायने रखते हैं।'),
    ],
  },
  {
    id: 'beyondAshtakoot',
    title: bi('After the guns: how to actually match', 'गुणों के बाद: असल मिलान कैसे'),
    items: [
      bi('Stage order: Ashtakoot → full D1 and D9 of both → Venus–Mars chemistry across the two charts → longevity and mutual dasha impact. Skipping to the score alone is why "good" matches fail.', 'क्रम: अष्टकूट → दोनों की पूरी लग्न व नवांश → दो कुंडलियों में शुक्र–मंगल रसायन → आयु और आपसी दशा प्रभाव। केवल अंक पर कूदना इसलिए "अच्छे" मिलान टूटते हैं।'),
      bi('Ask love-match couples first: if the score fails, will you still marry? If yes, why are you here for matching?', 'प्रेम विवाह जोड़ों से पहले पूछें: अंक न मिलें तो भी शादी करोगे? हां हो तो मिलान के लिए आए क्यों?'),
      bi('Low-gun marriages that thrive often show a strong karmic bond the matrix cannot see. High-gun divorces often show Moon agreement with Venus–Mars war.', 'कम गुण पर टिके विवाह अक्सर मजबूत कार्मिक बंधन दिखाते हैं जो जाल नहीं देखता। ऊंचे गुण पर तलाक अक्सर चंद्र सहमति के साथ शुक्र–मंगल युद्ध दिखाते हैं।'),
      bi('Rotate each chart from the 7th as lagna and read the 7th-from-7th, 5th, 4th and 12th from there — to test how strong widowhood / widower yogas really are.', 'हर कुंडली को सातवें से लग्न बनाकर वहां से सातवां, पांचवां, चौथा और बारहवां पढ़ें — वैधव्य / विधुर योग कितने पक्के हैं, जांचने को।'),
      bi('Jataka Parijata note: if an important house (2nd, 4th, 7th, 12th…) is badly afflicted in one chart, match a chart where the same house is also afflicted — house affliction can cancel house affliction (unlike planets, which should balance).', 'जातक पारिजात: अगर महत्वपूर्ण भाव (दूसरा, चौथा, सातवां, बारहवां…) एक में बुरी तरह पीड़ित हो, तो वैसी कुंडली मिलाएं जहां वही भाव भी पीड़ित हो — भाव पीड़ा भाव पीड़ा काट सकती है (ग्रहों की तरह संतुलन नहीं)।'),
      bi('Vaidhavya (widowhood) and Vidhura (widower) yogas: if one is strong, match intensity with the other chart\'s matching yoga — otherwise the yoga can still fire even when the partner\'s longevity looks fine (akala mrityu among the eight deaths).', 'वैधव्य और विधुर योग: एक बलवान हो तो दूसरी कुंडली के मेल खाते योग की तीव्रता मिलाएं — वरना साथी की आयु अच्छी दिखे तब भी योग चल सकता है (आठ मृत्युओं में अकाल मृत्यु)।'),
    ],
  },
  {
    id: 'affairsAndSecond',
    title: bi('Affairs, separation and second marriage', 'संबंध, अलगाव और दूसरा विवाह'),
    items: [
      bi('One lasting marriage: strong 7th with balanced benefics, strong 7th lord, Venus (man) / Jupiter (woman) sound. Multiple planets on the 7th, or dual-sign 7th lord, raise the chance of more than one marriage.', 'एक टिकाऊ विवाह: बलवान सातवां संतुलित शुभों के साथ, बलवान सप्तमेश, पुरुष में शुक्र / स्त्री में गुरु ठीक। सातवें पर कई ग्रह, या द्विस्वभाव सप्तमेश, एक से अधिक विवाह की संभावना बढ़ाते हैं।'),
      bi('Read the 9th for a second marriage only after the first has ended. A strong 9th in everyone does not mean everyone remarries.', 'दूसरे विवाह के लिए नवां तभी पढ़ें जब पहला खत्म हो चुका हो। हर किसी का बलवान नवां हर किसी का पुनर्विवाह नहीं।'),
      bi('Affairs and multiple partners: watch the 5th and 11th strongly, with the 8th for hidden dynamics and the 7th weak or also active. Multiple planets on the 5th/11th multiply short bonds.', 'संबंध और कई साथी: पांचवां और ग्यारहवां बलवान देखें, छिपे के लिए आठवां, और सातवां कमजोर या भी सक्रिय। पांचवें/ग्यारहवें पर कई ग्रह छोटे बंधन बढ़ाते हैं।'),
      bi('5th and 7th both active: first bond breaks, then marriage in the next — often affair → break → wedding. 5th strong + 7th strong can also mean marriage continues while a post-marital bond runs.', 'पांचवां और सातवां दोनों सक्रिय: पहला बंधन टूटे, फिर अगले में शादी — अक्सर संबंध → टूटन → विवाह। बलवान पांचवां + बलवान सातवां विवाह चलाते हुए वैवाहिक-पश्च संबंध भी दे सकता है।'),
      bi('Post-marital / hidden: 5th, 8th, 11th, 12th and lagna involved; 8th marks secrecy. Open relationship needs the pattern in both charts with mutual acceptance; one chart alone becomes hidden betrayal.', 'वैवाहिक-पश्च / छिपा: पांचवां, आठवां, ग्यारहवां, बारहवां और लग्न; आठवां गोपनीयता। खुला रिश्ता दोनों कुंडलियों में स्वीकृति के साथ; एक अकेली छिपा विश्वासघात बनती है।'),
      bi('5th lord and 7th lord linked, with Saturn or Rahu on that link: the first bond breaks, the second can become marriage — a clear karmic pattern in many charts.', 'पंचमेश और सप्तमेश जुड़े, उस पर शनि या राहु: पहला बंधन टूटे, दूसरा विवाह बन सकता है — कई कुंडलियों में साफ कार्मिक ढर्रा।'),
      bi('Separation without divorce: often 7th lord in Ketu\'s nakshatra or 6/8 from the 5th lord, while Saturn–Jupiter still bind the 2nd / family — the structure holds, the couple lives apart.', 'बिना तलाक अलगाव: अक्सर सप्तमेश केतु के नक्षत्र में या पंचमेश से 6/8, जबकि शनि–गुरु दूसरा/परिवार बांधे — ढांचा टिकता, जोड़ा अलग।'),
      bi('D1 strong on marriage yogas but D9 weak on the same: entry into a second chapter is easier. Divorce and separation are different endings — read which one the chart supports.', 'लग्न पर विवाह योग बलवान पर नवांश पर वही कमजोर: दूसरे अध्याय में प्रवेश आसान। तलाक और अलगाव अलग अंत — कुंडली किसका समर्थन करती है पढ़ें।'),
    ],
  },
  {
    id: 'matchPractice',
    title: bi('Practice rules from live matching', 'लाइव मिलान से अभ्यास नियम'),
    items: [
      bi('Never decide from Ashtakoot score alone. If Tara is Pratyari from the girl\'s side and other factors do not support her, protect the weaker chart — today\'s times are not twenty-five years ago.', 'केवल अष्टकूट अंक से निर्णय न करें। लड़की की ओर से तारा प्रत्यारी हो और अन्य कारक न सहारा दें तो कमजोर कुंडली की रक्षा करें — आज का समय पच्चीस साल पहले का नहीं।'),
      bi('Moon–Ketu overlay between charts (by house or by superposition): emotional bond can arrive, but the relationship often stabilises only after about three years.', 'कुंडलियों में चंद्र–केतु ओवरले (भाव या अध्यारोपण से): भावनात्मक जुड़ाव आ सकता है, पर रिश्ता अक्सर लगभग तीन साल बाद स्थिर होता है।'),
      bi('Same Venus nakshatra in both charts: attraction is almost guaranteed — it does not guarantee long compatibility.', 'दोनों में एक शुक्र नक्षत्र: आकर्षण लगभग तय — दीर्घ अनुकूलता तय नहीं।'),
      bi('Karmic (rinanubandha) ties: intense, sudden, purpose-serving — often not meant for marriage. They complete and end; do not force a wedding on them.', 'कार्मिक (ऋणानुबंध) जुड़ाव: तीव्र, अचानक, उद्देश्य पूरा करने वाले — अक्सर विवाह के लिए नहीं। पूरे होकर खत्म होते हैं; उन पर शादी न थोपें।'),
      bi('After a breakup, advise waiting about one to one and a half years before considering marriage — especially on emotionally vulnerable charts.', 'टूटन के बाद विवाह सोचने से पहले लगभग एक से डेढ़ साल प्रतीक्षा सलाह दें — खासकर भावनात्मक रूप से नाजुक कुंडलियों पर।'),
      bi('Manglik: check from lagna, Moon and Venus. Two of three make it strong. Saturn in lagna, 7th or 6th (or Rahu/Jupiter in those seats) can cancel Mars dosha — still read the energy, not only the cancel.', 'मांगलिक: लग्न, चंद्र और शुक्र से देखें। तीन में दो बलवान बनाते हैं। लग्न, सातवें या छठे में शनि (या वहां राहु/गुरु) मंगल दोष काट सकते हैं — फिर भी केवल निवृत्ति नहीं, ऊर्जा पढ़ें।'),
      bi('A Kshatriya girl with a Shudra boy can look "serviceable" on paper and fail today if the boy\'s chart dominates and hers cannot yield — match mindset, not only Varna points.', 'क्षत्रिय लड़की–शूद्र लड़का कागज पर "सेवा योग्य" लग सकता है और आज फेल हो अगर लड़का दबाए और लड़की न झुके — मानसिकता मिलाएं, केवल वर्ण अंक नहीं।'),
      bi('Read the whole chart for a match: lagna through the Kama trikona and the bond houses. In modern times you can drop almost nothing.', 'मिलान में पूरी कुंडली पढ़ें: लग्न से काम त्रिकोण और बंधन भाव। आज लगभग कुछ भी नहीं छोड़ सकते।'),
    ],
  },
]

// ── Anonymised cases ──

export const CASES_MILAN: { title: Bi; text: Bi }[] = [
  {
    title: bi('Hypersexual pattern, many short bonds', 'अतियौन ढर्रा, कई छोटे बंधन'),
    text: bi('A woman with a very strong 5th–11th axis (Saturn–Mars mutual), Moon in a Rahu nakshatra, Mars aspecting the 8th, Venus under Saturn\'s eye. Impulse and obsession without emotional string: meeting, physical contact, gone. Recently married; the lab does not predict the marriage yet — the pattern before it is the lesson. Channel the 8th or it runs wild.', 'एक स्त्री, बहुत बलवान पांचवां–ग्यारहवां अक्ष (शनि–मंगल आपसी), राहु नक्षत्र में चंद्र, मंगल आठवें पर दृष्टि, शुक्र शनि की नजर में। भावना की डोर के बिना आवेग और जुनून: मिलना, शारीरिक संपर्क, जाना। हाल में विवाह; लैब अभी विवाह नहीं बताती — उससे पहले का ढर्रा पाठ है। आठवें को मोड़ें वरना वह बेकाबू दौड़े।'),
  },
  {
    title: bi('Multiple post-marital bonds, one obsession', 'कई वैवाहिक-पश्च बंधन, एक जुनून'),
    text: bi('Moon–Rahu–Ketu linking 5th and 7th; Mercury involved; Venus–Rahu in D9. Left home, business, even jail after one obsession (a trainer). Multiple hidden bonds; one made her abandon everything. The 5th–7th–8th cocktail with nodes shows the secrecy and the cost.', 'चंद्र–राहु–केतु पांचवें-सातवें को जोड़ते; बुध शामिल; नवांश में शुक्र–राहु। एक जुनून (प्रशिक्षक) के बाद घर, व्यापार, जेल तक। कई छिपे बंधन; एक ने सब छोड़वा दिया। नोड्स के साथ पांचवां–सातवां–आठवां गोपनीयता और कीमत दिखाता है।'),
  },
  {
    title: bi('Divorce coming, child already there', 'तलाक आने वाला, बच्चा पहले से'),
    text: bi('Venus weak in Capricorn in Shravana; Jupiter–Ketu; Mars heavy on the 5th; 8th lord in the 7th. Multiple relationships before marriage, one converted to marriage then divorce; remarriage ahead while a child exists. Hidden flavour from the 8th–7th link — not after marriage, before.', 'मकर में श्रवण का कमजोर शुक्र; गुरु–केतु; पांचवें पर भारी मंगल; अष्टमेश सातवें में। शादी से पहले कई रिश्ते, एक विवाह फिर तलाक; बच्चा होते हुए पुनर्विवाह आगे। आठवां–सातवां लिंक छिपा स्वाद — शादी के बाद नहीं, पहले।'),
  },
  {
    title: bi('Separated, not divorced — child with father', 'अलग, तलाक नहीं — बच्चा पिता के पास'),
    text: bi('Architect / engineer wife, truck-driver husband; status gap. Saturn holds the 7th and will not let go; Jupiter supports family. 7th lord in the 5th (seeks mature outside bond that does not materialise); 11th lord in the 3rd in a fighting nakshatra with dispositor locked by Saturn–Jupiter in the 2nd. Mars agitates 8th/11th/12th. Separation without divorce; child stays with father.', 'वास्तु / अभियंता पत्नी, ट्रक चालक पति; स्तर का अंतर। शनि सातवां थामे नहीं छोड़ता; गुरु परिवार सहारा। सप्तमेश पांचवें में (बाहर परिपक्व बंधन जो आकार नहीं लेता); ग्यारहवें का स्वामी तीसरे में लड़ाकू नक्षत्र में, राशि स्वामी दूसरे में शनि–गुरु से बंधा। मंगल आठवां/ग्यारहवां/बारहवां उद्वेलित। बिना तलाक अलगाव; बच्चा पिता के पास।'),
  },
  {
    title: bi('Happy marriage, long secret affair', 'सुखी विवाह, लंबा छिपा संबंध'),
    text: bi('Woman with a sound 7th and good job; long physical bond with a man eleven years younger — husband never knew. Jupiter–Ketu expands desire; 8th lord in the 12th cools intimacy with the husband; 3rd (first of Kama) and age gap both speak. Saturn failed as a boundary. The affair ended; contact remains.', 'स्त्री, ठीक सातवां और अच्छी नौकरी; ग्यारह साल छोटे पुरुष से लंबा शारीरिक बंधन — पति को पता नहीं। गुरु–केतु इच्छा फैलाते; अष्टमेश बारहवें में पति से निकटता ठंडी; तीसरा (काम का पहला) और आयु अंतर दोनों बोलते। शनि सीमा न बना सका। संबंध खत्म; संपर्क बाकी।'),
  },
  {
    title: bi('Twenty-two and a half guns — still no', 'बाईस दशमलव पांच गुण — फिर भी नहीं'),
    text: bi('Live match: Ashtakoot 22.5 (above 18). Boy Shudra Varna, girl Kshatriya; Gana Rakshasa–Manushya; Graha Maitri weak; girl\'s side Tara Pratyari. Charts confirm what the kutas whisper — fire and air Moon signs, no real psychological profitability. Twenty-five years ago the class might have said yes; today protect the girl. She needs a partner who serves or equals, not one who suppresses; wait after her recent breakup.', 'लाइव मिलान: अष्टकूट 22.5 (18 से ऊपर)। लड़का शूद्र वर्ण, लड़की क्षत्रिय; गण राक्षस–मनुष्य; ग्रह मैत्री कमजोर; लड़की की ओर तारा प्रत्यारी। कुंडलियां कूट की फुसफुसाहट पुष्टि करती हैं — अग्नि-वायु चंद्र राशि, सही मनोवैज्ञानिक लाभ नहीं। पच्चीस साल पहले कक्षा हां कह सकती थी; आज लड़की की रक्षा। उसे सेवा या समता वाला साथी चाहिए, दबाने वाला नहीं; हाल की टूटन के बाद प्रतीक्षा।'),
  },
]

export const HOMEWORK_MILAN: Bi[] = [
  bi('Take one couple you know well. Compute Ashtakoot, then ignore the total and write one sentence for each of the eight kutas in psychological language.', 'एक जाना-पहचाना जोड़ा लें। अष्टकूट निकालें, कुल अंक छोड़कर आठ कूटों में से हर एक पर मनोवैज्ञानिक भाषा में एक वाक्य लिखें।'),
  bi('Find a marriage with under 18 guns that runs well and one with over 28 that struggled. Name what the Moon matrix missed — Venus, Mars, or a house.', 'अठारह से कम गुण पर अच्छा चलता विवाह और अट्ठाईस से ऊपर संघर्ष वाला खोजें। चंद्र जाल ने क्या छोड़ा — शुक्र, मंगल, या कोई भाव।'),
  bi('On a chart with Nadi or Bhakoot dosha, list every classical cancellation that applies — and say whether you would still advise caution.', 'नाड़ी या भकूट दोष वाली कुंडली पर हर शास्त्रीय निवृत्ति लिखें — और बताएं क्या फिर भी सावधानी कहेंगे।'),
  bi('For a second-marriage question, first prove the first marriage has ended in the chart, then open the 9th — never the reverse.', 'दूसरे विवाह के प्रश्न पर पहले चार्ट में सिद्ध करें कि पहला खत्म हो चुका, तब नवां खोलें — उल्टा कभी नहीं।'),
]
