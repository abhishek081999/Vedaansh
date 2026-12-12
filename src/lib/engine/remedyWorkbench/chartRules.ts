// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/chartRules.ts
//  The rules the workbench applies only when a chart matches them,
//  written out as text for the Notes tab: "when this shows → do that".
//  Keep in step with the conditions in diagnose.ts, mantra.ts and gems.ts.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

export const CHART_RULE_GROUPS: { title: Bi; items: Bi[] }[] = [
  {
    title: bi('Where to look, by problem', 'समस्या अनुसार कहां देखें'),
    items: [
      bi('General: the lagna, the 9th (dharma, luck) and the running dasha.', 'सामान्य: लग्न, 9वां (धर्म, भाग्य) और चल रही दशा।'),
      bi('Health: 6/8/12 only switch a disease on; the planet giving it may sit anywhere — follow the dasha planet, its nakshatra deity, and D3 / D30.', 'स्वास्थ्य: 6/8/12 केवल रोग को सक्रिय करते हैं; रोग देने वाला ग्रह कहीं भी हो सकता है — दशा ग्रह, उसके नक्षत्र देवता, और D3 / D30 देखें।'),
      bi('Marriage: the 7th house, the darakaraka and their nakshatras → Gauri, Parvati, Lakshmi, Rati, Kamadeva, Shiva or Vishnu.', 'विवाह: 7वां भाव, दारकारक और उनके नक्षत्र → गौरी, पार्वती, लक्ष्मी, रति, कामदेव, शिव या विष्णु।'),
      bi('Children: the 5th house, then Jupiter, then both nakshatras → Santan Gopal, Shiva, Naga, Vishnu or Bhairava.', 'संतान: 5वां भाव, फिर गुरु, फिर दोनों नक्षत्र → संतान गोपाल, शिव, नाग, विष्णु या भैरव।'),
      bi('Career: the 10th house, its lord, the amatyakaraka, then the dasha and its devata (the karma devata).', 'करियर: 10वां भाव, दशमेश, अमात्यकारक, फिर दशा और उसके देवता (कर्म देवता)।'),
      bi('Money: the 2nd and 11th; money remedies face North (Kubera).', 'धन: 2रा और 11वां; धन के उपाय उत्तर मुख (कुबेर)।'),
      bi('Spiritual growth: the atmakaraka, the karakamsha, then the Ishta devata → sadhana.', 'आध्यात्मिक उन्नति: आत्मकारक, कारकांश, फिर इष्ट देवता → साधना।'),
      bi('Past-life karma: 1-5-9 show past karma and punya; confirm with a prashna, D12 and D30 (D6 only with an exact birth time).', 'पूर्व जन्म के कर्म: 1-5-9 पूर्व कर्म और पुण्य दिखाते हैं; प्रश्न, D12 और D30 से पुष्टि (D6 केवल सटीक जन्म समय पर)।'),
      bi('Health or past karma: read the Kota Chakra too — the fort\'s protector, gate and guardian. Protective stars such as Abhijit or Pushya there mean the person is saved.', 'स्वास्थ्य या पूर्व कर्म: कोट चक्र भी पढ़ें — कोट रक्षक, कोट द्वार और कोटपाल। वहां अभिजित या पुष्य जैसे रक्षक नक्षत्र हों तो व्यक्ति बचता है।'),
      bi('Health: read D1 with D3 and D30 (D6 only with a second-exact birth time). Ask about water, sleep, mother and memory before a Moon remedy.', 'स्वास्थ्य: D1 के साथ D3 और D30 पढ़ें (D6 केवल सेकंड-सटीक जन्म समय पर)। चंद्र उपाय से पहले जल, नींद, माता और स्मृति के बारे में पूछें।'),
      bi('Several problems at once: look for the one deity level whose awakening covers all of them, not one remedy per problem.', 'एक साथ कई समस्याएं: हर समस्या का अलग उपाय नहीं, वह एक देवता स्तर खोजें जिसके जागने से सब सधें।'),
    ],
  },
  {
    title: bi('When a planet counts as afflicted', 'ग्रह कब पीड़ित माना जाए'),
    items: [
      bi('In the 6th, 8th or 12th; debilitated; in an enemy sign; combust; with Rahu or Ketu; or in gandanta. Any one of these marks the planet as afflicted.', '6, 8 या 12 में; नीच; शत्रु राशि में; अस्त; राहु या केतु के साथ; या गंडांत में। इनमें से कोई एक भी हो तो ग्रह पीड़ित।'),
      bi('Target planets for the remedy: the mahadasha and antardasha lords, the lords of and planets in the houses of the problem, the natural karaka, and the chara karaka of the problem.', 'उपाय के लक्ष्य ग्रह: महादशा और अंतर्दशा स्वामी, समस्या के भावों के स्वामी और उनमें बैठे ग्रह, नैसर्गिक कारक, और समस्या का चर कारक।'),
    ],
  },
  {
    title: bi('Promise: do blessings fructify?', 'वचन: क्या पुण्य फलित होते हैं?'),
    items: [
      bi('9th lord\'s dispositor strong in its own or exalted sign: small hope — occult and spiritual help can work.', 'नवमेश का राशि स्वामी अपनी या उच्च राशि में बली: छोटी आशा — ओकल्ट और आध्यात्मिक सहायता काम कर सकती है।'),
      bi('8th house active (its lord in a trikona, or a busy 8th): spiritual remedies and alternative medicine can be taken up.', '8वां भाव सक्रिय (स्वामी त्रिकोण में, या 8वें में कई ग्रह): आध्यात्मिक उपाय और वैकल्पिक चिकित्सा अपनाई जा सकती है।'),
      bi('9th lord in a dusthana: the devata of that planet has been ignored — luck stays blocked until the connection is renewed.', 'नवमेश दुःस्थान में: उस ग्रह के देवता की उपेक्षा हुई है — संबंध नवीकृत होने तक भाग्य अवरुद्ध।'),
      bi('6th and 9th lords together in the 8th: divine force, not gemstones, supports the chart — spiritual remedies and alternative medicine.', '6ठे और 9वें के स्वामी साथ 8वें में: रत्न नहीं, दैवी शक्ति कुंडली का सहारा — आध्यात्मिक उपाय और वैकल्पिक चिकित्सा।'),
    ],
  },
  {
    title: bi('Reading a deity from a sign', 'राशि से देवता पढ़ना'),
    items: [
      bi('A sign only summarised in class (Libra, Sagittarius, Capricorn): confirm the form at the nakshatra level.', 'कक्षा में केवल संक्षेप में आई राशि (तुला, धनु, मकर): रूप की पुष्टि नक्षत्र स्तर पर करें।'),
      bi('Empty sign: take its plain deity, then refine by the aspects on it, where its lord sits and the lord\'s nakshatra.', 'खाली राशि: उसका सामान्य देवता लें, फिर उस पर दृष्टि, स्वामी कहां बैठा है और स्वामी के नक्षत्र से सुधारें।'),
      bi('Several planets in the sign: the strongest one gives the form.', 'राशि में कई ग्रह: सबसे बलवान ग्रह रूप देता है।'),
      bi('Moon in the 6th or 8th: give the Devi by paksha — born in the bright half, the nurturing Devi (Durga / Gauri); in the dark half, the fierce Devi (Kali) — not a plain Shiva abhishek.', 'चंद्र 6ठे या 8वें में: पक्ष अनुसार देवी दें — शुक्ल पक्ष में जन्म हो तो पोषक देवी (दुर्गा / गौरी); कृष्ण पक्ष में उग्र देवी (काली) — केवल शिव अभिषेक नहीं।'),
      bi('The dasha lord running the 12th-house energy (12th lord or sitting in the 12th): the Ishta is at work — ego gets hurt, surrender is forced; the more it is resisted, the more it hurts.', 'दशा स्वामी 12वें भाव की ऊर्जा चला रहा हो (द्वादशेश या 12वें में): इष्ट काम पर हैं — अहंकार को चोट, समर्पण अनिवार्य; जितना विरोध, उतनी पीड़ा।'),
      bi('Ugra / Mahavidya signature (the 8th or Scorpio holding Mars with a node, or Venus on the Rahu–Ketu axis): read it to understand the chart only — never give a Mahavidya remedy.', 'उग्र / महाविद्या संकेत (8वें या वृश्चिक में मंगल के साथ राहु/केतु, या शुक्र राहु–केतु अक्ष पर): केवल कुंडली समझने के लिए पढ़ें — महाविद्या का उपाय कभी न दें।'),
      bi('Sun in Aries: if ego and anger show, Aryaman is disturbed — do not give Surya arghya; awaken Aryaman (father, promises, hospitality).', 'मेष का सूर्य: अहंकार और क्रोध दिखे तो अर्यमा विचलित — सूर्य अर्घ्य न दें; अर्यमा जगाएं (पिता, वचन, अतिथि सत्कार)।'),
      bi('Sun, Mars and the lagna all in Aries: if confidence and willpower collapse, Hanuman upasana works at once (Punjikasthali).', 'सूर्य, मंगल और लग्न तीनों मेष में: आत्मविश्वास और इच्छाशक्ति टूटे तो हनुमान उपासना तुरंत फल देती है (पुंजिकस्थली)।'),
    ],
  },
  {
    title: bi('Guru and diksha', 'गुरु और दीक्षा'),
    items: [
      bi('Diksha is supported when the 9th lord is linked to Jupiter (same sign or aspect) and the 5th (mantra, bhakti) is linked to that chain; otherwise a mentor, not diksha.', 'दीक्षा का साथ तब जब नवमेश गुरु से जुड़ा हो (एक राशि या दृष्टि) और 5वां (मंत्र, भक्ति) इस कड़ी से जुड़ा हो; नहीं तो मार्गदर्शक, दीक्षा नहीं।'),
      bi('Sun in the 9th: the purpose is raj dharma — leadership and truth — not renunciation.', 'सूर्य 9वें में: उद्देश्य राज धर्म — नेतृत्व और सत्य — त्याग नहीं।'),
      bi('9th lord Mercury: knowledge is transmitted, not initiation.', 'नवमेश बुध: ज्ञान मिलता है, दीक्षा नहीं।'),
      bi('5th lord combust: mantra, siddhi and bhakti lose direction.', 'पंचमेश अस्त: मंत्र, सिद्धि और भक्ति की दिशा कमजोर।'),
      bi('Jupiter retrograde: guidance comes after much wandering, through many teachers.', 'गुरु वक्री: मार्गदर्शन बहुत भटकने के बाद, कई शिक्षकों से।'),
      bi('Past-life sadhana: the 5th lord in the 9th, Ketu in the 5th of D9, or Jupiter with Ketu. Read D1 with D9 to see what was left unfinished.', 'पूर्व जन्म की साधना: पंचमेश 9वें में, नवांश में केतु 5वें में, या गुरु के साथ केतु। अधूरा क्या रहा यह D1 के साथ D9 में देखें।'),
    ],
  },
  {
    title: bi('Is the person fit for a mantra? (chart checks)', 'क्या व्यक्ति मंत्र के योग्य है? (कुंडली जांच)'),
    items: [
      bi('5th: its lord\'s dignity, benefics in it, Jupiter on it or its lord. D1 5th good but D9 5th broken: the japa will start and be left midway.', '5वां: स्वामी की स्थिति, उसमें शुभ ग्रह, उस पर या स्वामी पर गुरु। D1 का 5वां अच्छा पर नवांश का 5वां टूटा: जप शुरू होगा और बीच में छूटेगा।'),
      bi('9th: its lord, malefics in it, papakartari on it. Faith in the giver and in the mantra matters most.', '9वां: स्वामी, उसमें पाप ग्रह, उस पर पापकर्तरी। देने वाले और मंत्र में श्रद्धा सबसे जरूरी।'),
      bi('12th: a good 12th keeps the mind in dhyana and silent during japa. 6, 8 and 12 are not bad here — they can give the power for the highest mantras.', '12वां: अच्छा 12वां जप के समय मन को ध्यान में और मौन रखता है। यहां 6, 8, 12 बुरे नहीं — ये ऊंचे मंत्रों की शक्ति दे सकते हैं।'),
      bi('Malefics in the 8th: drawn to tantra, tivra and krura mantras — give them only with the vidhan. A quiet 8th is the house of diksha: sadhana is possible.', '8वें में पाप ग्रह: तंत्र, तीव्र और क्रूर मंत्रों की ओर झुकाव — केवल विधान से दें। शांत 8वां दीक्षा का भाव: साधना संभव।'),
      bi('Lagna lord weak or the lagna afflicted: body and will are weak, they cannot sit long — give short mantras. A firm lagna lord can sit for a longer one.', 'लग्नेश कमजोर या लग्न पीड़ित: शरीर और इच्छाशक्ति कमजोर, देर तक नहीं बैठ सकते — छोटे मंत्र दें। सधा लग्नेश लंबे मंत्र के लिए बैठ सकता है।'),
      bi('Moon disturbed (e.g. with a node): the mind wavers and gives up early — a strong Saturn, Jupiter or Venus can help overcome it.', 'चंद्र विचलित (जैसे राहु/केतु के साथ): मन भटकता है और जल्दी छोड़ता है — बलवान शनि, गुरु या शुक्र इससे पार दिला सकते हैं।'),
      bi('Saturn strong: discipline for a long anushthan. Saturn weak: continuity breaks — keep the count small and fixed.', 'शनि बलवान: लंबे अनुष्ठान का अनुशासन। शनि कमजोर: निरंतरता टूटती है — संख्या छोटी और तय रखें।'),
      bi('Venus strong and Jupiter good: success with only a little japa. These two give siddhi; Jupiter gives the faith without which no mantra works.', 'शुक्र बलवान और गुरु अच्छा: थोड़े जप से भी सफलता। ये दोनों सिद्धि देते हैं; गुरु वह श्रद्धा देता है जिसके बिना कोई मंत्र काम नहीं करता।'),
      bi('Mercury or the 2nd afflicted: pronunciation may slip — check the uchcharan and start short.', 'बुध या 2रा पीड़ित: उच्चारण बिगड़ सकता है — उच्चारण जांचें और छोटे से शुरू करें।'),
      bi('A good D20 (its lagna lord well placed, Jupiter or Venus in its trikonas) makes the mantra fruit, and quickly.', 'अच्छा D20 (उसका लग्नेश सुस्थित, उसके त्रिकोण में गुरु या शुक्र) मंत्र को फलित करता है, और जल्दी।'),
    ],
  },
  {
    title: bi('Case rules that switch on with the chart', 'कुंडली से सक्रिय होने वाले केस नियम'),
    items: [
      bi('An exalted planet tied to 6/8/12 (sitting there, or as the 6th or 8th lord) can be the one giving the disease.', '6/8/12 से जुड़ा उच्च ग्रह (वहां बैठा, या षष्ठेश / अष्टमेश) ही रोग देने वाला हो सकता है।'),
      bi('Rahu or Ketu among the targets: they are not planets — a mantra, daan or anushthan alone will not work. Read their nakshatra deity (Ardra → Rudra, Swati → Vayu, Shatabhisha → Varuna) and demand karmic correction.', 'लक्ष्यों में राहु या केतु: ये ग्रह नहीं — केवल मंत्र, दान या अनुष्ठान काम नहीं करेगा। उनके नक्षत्र देवता पढ़ें (आर्द्रा → रुद्र, स्वाति → वायु, शतभिषा → वरुण) और कार्मिक सुधार करवाएं।'),
      bi('Saturn among the targets: discipline first — 15 days of discipline, then watch. Face South; behaviour before mantra.', 'लक्ष्यों में शनि: पहले अनुशासन — 15 दिन अनुशासन, फिर देखें। दक्षिण मुख; मंत्र से पहले व्यवहार।'),
      bi('Bandhan yoga: the 2nd, 6th, 8th and 12th all occupied — the chart is bound; watch the dasha that ties them (confinement, legal trouble). Three of the four: a partial pattern.', 'बंधन योग: 2, 6, 8 और 12 चारों भरे — कुंडली बंधी; इन्हें जोड़ने वाली दशा पर ध्यान दें (बंधन, कानूनी परेशानी)। चार में से तीन: आंशिक।'),
      bi('Saturn in the 2nd (the house of food): fasting delays things further — give speech (mantras and path) instead of vrat.', 'शनि 2रे (भोजन का भाव) में: व्रत चीजों को और देर कराता है — व्रत की जगह वाणी (मंत्र और पाठ) दें।'),
      bi('Saturn colours the chart (its dasha, lagna lord, or in the lagna): long walks of 5–6 km rather than the gym. Walking needs patience (Saturn) and wakes Mars.', 'शनि कुंडली पर हावी (उसकी दशा, लग्नेश, या लग्न में): जिम नहीं, 5–6 किमी की लंबी सैर। चलने में धैर्य (शनि) चाहिए और यह मंगल जगाता है।'),
      bi('Ketu mahadasha (especially with Mars antardasha): yogic remedies — pranayama, kriyas — work faster than medicine for the mind.', 'केतु महादशा (खासकर मंगल अंतर्दशा में): मन के लिए दवा से तेज योग के उपाय — प्राणायाम, क्रियाएं।'),
      bi('Moon with a node: emotions are held in and small hurts carried for days (anxiety, palpitations) — pranayama and sharing feelings before any ritual.', 'चंद्र राहु/केतु के साथ: भावनाएं भीतर रहती हैं, छोटी चोट दिनों तक (चिंता, धड़कन) — किसी भी कर्मकांड से पहले प्राणायाम और मन की बात कहना।'),
      bi('Mercury running from the 8th or a Ketu nakshatra: the form is Uchchhishta (tantric) Ganapati — plain Ganapati mantras will not act. With feminine energy (even sign, or with Moon / Venus) it goes to a fierce Devi instead. Only with the vidhan.', 'बुध 8वें या केतु के नक्षत्र से चल रहा हो: रूप उच्छिष्ट (तांत्रिक) गणपति — सामान्य गणपति मंत्र काम नहीं करेंगे। स्त्री ऊर्जा हो (सम राशि, या चंद्र / शुक्र के साथ) तो उग्र देवी। केवल विधान से।'),
      bi('Mercury in a Mars sign, or Ketu in the lagna: words get stuck under pressure (interviews, stammering, palpitations) — Baglamukhi, who holds the tongue, weekly darshan (Wednesday or Saturday).', 'बुध मंगल की राशि में, या केतु लग्न में: दबाव में शब्द अटकते हैं (इंटरव्यू, हकलाना, धड़कन) — जिह्वा थामने वाली बगलामुखी, साप्ताहिक दर्शन (बुधवार या शनिवार)।'),
      bi('6th lord in the 9th: fortune rises through service — a job first, business later. A remedy "for the business" will not work before that.', 'षष्ठेश 9वें में: भाग्य सेवा से उदय — पहले नौकरी, व्यापार बाद में। उससे पहले "व्यापार के लिए" उपाय काम नहीं करेगा।'),
      bi('Marriage with Jupiter involved (in the 9th or running): worship deities as a couple — Shiva–Parvati tied with kalava, Ram–Sita, Lakshmi–Narayana — never one alone.', 'विवाह में गुरु शामिल (9वें में या दशा में): जोड़े में देवता पूजें — कलावे से बंधे शिव–पार्वती, राम–सीता, लक्ष्मी–नारायण — कभी अकेले नहीं।'),
      bi('Mercury dasha with Mercury in Cancer: both the Vaishnav path and Maa Gauri — the Ramcharitmanas holds Ram Darbar, Gauri, Shiva and Hanuman together.', 'बुध की दशा, बुध कर्क में: वैष्णव मार्ग और मां गौरी दोनों — रामचरितमानस में राम दरबार, गौरी, शिव और हनुमान साथ हैं।'),
      bi('Sun in the 12th on the node axis: cannot stand up for himself and is dominated — behavioural; no ritual fixes it, at most a temple darshan for sadbuddhi.', 'सूर्य 12वें में राहु-केतु अक्ष पर: अपने लिए खड़ा नहीं हो पाता, दबाया जाता है — व्यवहारगत; कोई कर्मकांड ठीक नहीं करता, अधिक से अधिक सद्बुद्धि के लिए मंदिर दर्शन।'),
      bi('Lagna lord debilitated in the 4th: stuck in the comfort zone — no remedy will be done; first get them out of the house.', 'लग्नेश 4थे में नीच: आराम के दायरे में अटका — कोई उपाय नहीं होगा; पहले घर से बाहर निकालें।'),
      bi('Two or more of — 5th lord in the 11th, 9th lord in the 9th, 8th lord in the 12th: a karmic theme from the last birth, one trouble after another. Hold the Ishta\'s hand and be patient; no remedy cuts it.', 'इनमें से दो या अधिक — पंचमेश 11वें, नवमेश 9वें, अष्टमेश 12वें: पिछले जन्म का कार्मिक विषय, एक के बाद एक परेशानी। इष्ट का हाथ थामें और धैर्य रखें; कोई उपाय इसे नहीं काटता।'),
      bi('Rahu in the 12th (the result house of a dispute): illusions of success — "it is going my way" — that do not materialise.', 'राहु 12वें (विवाद के परिणाम का भाव) में: सफलता के भ्रम — "मेरे पक्ष में जा रहा है" — जो साकार नहीं होते।'),
      bi('9th lord in the 8th (12th from itself): the remedy that forms is mantric — mantras and path, not a physical upay.', 'नवमेश 8वें में (अपने से 12वें): जो उपाय बनता है वह मांत्रिक है — मंत्र और पाठ, भौतिक उपाय नहीं।'),
      bi('Venus with Ketu: people of the opposite sex come quickly and go quickly — friends and relatives too. Keep some distance and no expectations.', 'शुक्र केतु के साथ: विपरीत लिंग के लोग जल्दी आते और जल्दी जाते हैं — मित्र और रिश्तेदार भी। थोड़ी दूरी रखें और अपेक्षा नहीं।'),
      bi('Jupiter and Saturn together in a kendra (1, 4, 7): money comes, but with difficulty (in the 10th, an upachaya, the story differs).', 'गुरु और शनि केंद्र (1, 4, 7) में साथ: पैसा आता है, पर मुश्किल से (10वें, उपचय में, बात अलग)।'),
      bi('Rahu mahadasha with Rahu in Cancer: a Krishna temple can open the luck.', 'राहु की महादशा, राहु कर्क में: कृष्ण मंदिर से भाग्य खुल सकता है।'),
      bi('11th lord in the 12th: desires — and any raja yoga — fruit only once the person goes out, away from home and family.', 'एकादशेश 12वें में: इच्छाएं — और कोई राजयोग — तभी फलते हैं जब व्यक्ति घर और परिवार से दूर बाहर जाए।'),
      bi('Four or more planets in kendras: in Jaimini read the Mandooka dasha.', 'केंद्रों में चार या अधिक ग्रह: जैमिनी में मंडूक दशा देखें।'),
      bi('Moon in Revati, a chhidra nakshatra: work keeps getting stuck.', 'चंद्र रेवती में, छिद्र नक्षत्र: काम अटकते रहते हैं।'),
      bi('Ketu in Ashlesha holds on and does not let go: grief and hurt are kept inside — letting go and sharing are part of the remedy.', 'केतु आश्लेषा में पकड़ कर रखता है, छोड़ता नहीं: दुख और चोट भीतर रहते हैं — छोड़ना और साझा करना उपाय का हिस्सा है।'),
      bi('6th lord exalted, 12th lord debilitated: the fight is strong but its result weak — a krura remedy is needed for disputes.', 'षष्ठेश उच्च, द्वादशेश नीच: लड़ाई मजबूत पर परिणाम कमजोर — विवादों के लिए क्रूर उपाय चाहिए।'),
      bi('Earlier random remedies or gems: tell the person why you balance first. Strength returns, then intuition, then the specific remedy.', 'पहले के अंधाधुंध उपाय या रत्न: व्यक्ति को बताएं कि पहले संतुलन क्यों। पहले शक्ति लौटती है, फिर अंतर्ज्ञान, फिर विशेष उपाय।'),
    ],
  },
  {
    title: bi('Gems: who may wear what', 'रत्न: कौन क्या पहने'),
    items: [
      bi('From D1 only. Lord of a trikona (1, 5, 9) and well placed: may wear. Lord of a trikona but in 3/6/8/12, 8th from its own house, or debilitated: only during its own dasha.', 'केवल D1 से। त्रिकोण (1, 5, 9) का स्वामी और सुस्थित: पहन सकते हैं। त्रिकोण का स्वामी पर 3/6/8/12 में, अपने भाव से 8वें में, या नीच: केवल उसकी अपनी दशा में।'),
      bi('Lord of 6, 8 or 12 for the lagna: avoid — the gem strengthens the disease, enemy and loss houses. Any other lord: only in its dasha, after checking the yoga.', 'लग्न के लिए 6, 8 या 12 का स्वामी: न पहनें — रत्न रोग, शत्रु और व्यय भावों को बल देता है। कोई और स्वामी: केवल उसकी दशा में, योग जांचकर।'),
      bi('Rahu / Ketu gems: only in their period, and only if they are giving trouble now.', 'राहु / केतु के रत्न: केवल उनकी दशा में, और तभी जब वे अभी कष्ट दे रहे हों।'),
      bi('Exalted planet: do not assume it cannot harm — today exalted planets often give more negative results (an exalted Jupiter in Cancer wrecked one person\'s health).', 'उच्च ग्रह: यह न मानें कि हानि नहीं देगा — आज उच्च ग्रह अक्सर अधिक नकारात्मक फल देते हैं (कर्क के उच्च गुरु ने एक व्यक्ति का स्वास्थ्य बिगाड़ा)।'),
      bi('Metal: Sun and Jupiter gold; Moon silver; Mars gold or ashtadhatu; Venus yellow gold, not silver; Rahu / Ketu ashtadhatu; Mercury gold if Jupiter is in good dignity, else silver; Saturn silver or ashtadhatu, not gold, when Jupiter and Saturn oppose each other for the lagna.', 'धातु: सूर्य और गुरु सोना; चंद्र चांदी; मंगल सोना या अष्टधातु; शुक्र पीला सोना, चांदी नहीं; राहु / केतु अष्टधातु; बुध सोना यदि गुरु अच्छी स्थिति में, नहीं तो चांदी; शनि चांदी या अष्टधातु, सोना नहीं, जब लग्न के लिए गुरु और शनि विरोधी हों।'),
      bi('Coral is triangular only when Mars both owns and sits in a trikona; otherwise oval.', 'मूंगा त्रिकोण आकार तभी जब मंगल त्रिकोण का स्वामी होकर त्रिकोण में बैठे; नहीं तो अंडाकार।'),
      bi('Never wear enemy gems together. Panna and neelam go together.', 'शत्रु रत्न कभी साथ न पहनें। पन्ना और नीलम साथ चलते हैं।'),
      bi('From the notes: Cancer or Scorpio lagna — coral and pearl together; Libra lagna — panna with diamond in their mahadasha; Capricorn lagna — panna with diamond (Venus is the yogakaraka).', 'नोट्स से: कर्क या वृश्चिक लग्न — मूंगा और मोती साथ; तुला लग्न — उनकी महादशा में पन्ना के साथ हीरा; मकर लग्न — पन्ना के साथ हीरा (शुक्र योगकारक)।'),
    ],
  },
  {
    title: bi('When remedies open', 'उपाय कब खुलते हैं'),
    items: [
      bi('Remedies open in a period of Jupiter, the 9th lord, the 5th lord, or a planet in the 9th. When transit Jupiter and Saturn both fall on the natal 9th (double transit) the 9th activates fully — someone must guide them then, or that window passes too.', 'उपाय गुरु, नवमेश, पंचमेश, या 9वें में बैठे ग्रह की अवधि में खुलते हैं। जब गोचर का गुरु और शनि दोनों जन्म के 9वें पर पड़ें (दोहरा गोचर) तो 9वां पूरा सक्रिय — तब किसी को मार्ग दिखाना होगा, नहीं तो वह अवसर भी निकल जाता है।'),
      bi('No such period in the next 15 years: time the remedy by the target planets instead.', 'अगले 15 वर्षों में ऐसी कोई अवधि नहीं: उपाय का समय लक्ष्य ग्रहों से तय करें।'),
      bi('The third mahadasha of life is the vipat dasha by tara count: troubles come by nature there.', 'जीवन की तीसरी महादशा तारा गणना से विपत दशा है: उसमें कष्ट स्वभाव से आते हैं।'),
      bi('Life\'s dasha began from a debilitated planet: much of the early years were spent there.', 'जीवन की दशा नीच ग्रह से शुरू हुई: शुरुआती वर्षों का बड़ा हिस्सा वहीं गया।'),
      bi('Mahadasha lord debilitated: if the debility is cancelled (neecha bhanga) the results come good but late, with more effort — nothing extra needs "activating".', 'महादशा स्वामी नीच: नीचभंग हो तो फल अच्छे पर देर से, अधिक मेहनत से — कुछ अलग "सक्रिय" नहीं करना।'),
      bi('Same mahadasha and antardasha lord: the platform period — the planet builds its ground before giving results.', 'महादशा और अंतर्दशा का एक ही स्वामी: मंच की अवधि — ग्रह फल देने से पहले अपनी जमीन तैयार करता है।'),
    ],
  },
  {
    title: bi('Grading a day to start a mantra', 'मंत्र आरंभ के दिन की श्रेणी'),
    items: [
      bi('Best: a special day or Guru-Pushya, or all five limbs good (tithi, vara, nakshatra, yoga, karana). Good: tithi, vara and nakshatra good. Avoid: tithi 4, 9 or 14, or a Saturday, Tuesday or Sunday.', 'श्रेष्ठ: विशेष दिन या गुरु-पुष्य, या पांचों अंग शुभ (तिथि, वार, नक्षत्र, योग, करण)। अच्छा: तिथि, वार और नक्षत्र शुभ। टालें: तिथि 4, 9 या 14, या शनि, मंगल या रविवार।'),
      bi('The limbs are taken at sunrise at the birth place; a tithi or nakshatra can change during the day. Magha and Phalguna are for tantrokta mantras.', 'अंग जन्म स्थान के सूर्योदय पर लिए जाते हैं; तिथि या नक्षत्र दिन में बदल सकता है। माघ और फाल्गुन तंत्रोक्त मंत्रों के लिए।'),
    ],
  },
  {
    title: bi('Checks on the "By problem" tab', '"समस्या अनुसार" टैब की जांच'),
    items: [
      bi('Minimum days for a house: planet in it → its nakshatra number × the house; empty → the house where its lord sits × the house, or the lord\'s nakshatra × the house; made odd.', 'भाव के न्यूनतम दिन: उसमें ग्रह → उसकी नक्षत्र संख्या × भाव; खाली → स्वामी जिस भाव में × भाव, या स्वामी का नक्षत्र × भाव; विषम किया हुआ।'),
      bi('Jupiter in 6/8/12, debilitated, retrograde or combust: stretch 40 days to 108.', 'गुरु 6/8/12 में, नीच, वक्री या अस्त: 40 दिन को 108 करें।'),
      bi('Jupiter, Mars or Rahu in the 6th: advise against lending.', '6ठे में गुरु, मंगल या राहु: उधार न देने की सलाह।'),
      bi('Dosha indications: two or more signs = indicated, one = a single sign; confirm in the parents\' charts and the vargas.', 'दोष संकेत: दो या अधिक लक्षण = संकेत है, एक = एक लक्षण; माता-पिता की कुंडली और वर्गों में पुष्टि करें।'),
    ],
  },
]
