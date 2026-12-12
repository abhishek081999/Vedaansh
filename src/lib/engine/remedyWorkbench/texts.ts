// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/texts.ts
//  Mantra and stotra texts given in the remedy classes.
//  Texts are Devanagari in both languages. Where the recording is
//  clear and the text is a standard one (Vedic nakshatra mantras,
//  navagraha namaskar / beej / tantric, Sankatnashan stotra, belpatra),
//  the standard spelling is used. Where the recording is garbled or
//  incomplete, the text is given as heard and marked `heard` — confirm
//  those with the teacher before giving them to anyone.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi, type RemedyGraha } from '@/lib/engine/remedyWorkbench/knowledge'

export interface MantraText { name: Bi; text: string; note?: Bi; heard?: boolean }
export interface MantraTextGroup { id: string; title: Bi; items: MantraText[] }

/** Navagraha mantras from the gem class: namaskar (only where it was given), beej, tantric. */
export const PLANET_MANTRAS: Record<RemedyGraha, { namaskar?: string; beej: string; tantric: string; note?: Bi }> = {
  Su: {
    namaskar: 'जपाकुसुमसंकाशं काश्यपेयं महाद्युतिम्। तमोऽरिं सर्वपापघ्नं प्रणतोऽस्मि दिवाकरम्॥',
    beej: 'ॐ आदित्याय नमः',
    tantric: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    note: bi('Also said in class: ॐ घृणि सूर्याय नमः.', 'कक्षा में यह भी: ॐ घृणि सूर्याय नमः।'),
  },
  Mo: { beej: 'ॐ ऐं सोमाय नमः (या ॐ सोमाय नमः)', tantric: 'ॐ श्रां श्रीं श्रौं सः चन्द्राय नमः', note: bi('The recording has only "shom sah chandraya" for the tantric form.', 'रिकॉर्डिंग में तांत्रिक रूप का केवल "शोम सः चन्द्राय" सुनाई देता है।') },
  Ma: { beej: 'ॐ भौं भौमाय नमः', tantric: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः' },
  Me: { beej: 'ॐ बुं बुधाय नमः', tantric: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः' },
  Ju: { beej: 'ॐ बृं बृहस्पतये नमः', tantric: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः' },
  Ve: { beej: 'ॐ शुक्राय नमः', tantric: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः' },
  Sa: { beej: 'ॐ शं शनैश्चराय नमः', tantric: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः' },
  Ra: {
    namaskar: 'अर्धकायं महावीर्यं चन्द्रादित्यविमर्दनम्। सिंहिकागर्भसम्भूतं तं राहुं प्रणमाम्यहम्॥',
    beej: 'ॐ रां राहवे नमः',
    tantric: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
    note: bi('The teacher: its namaskar mantra alone shows how powerful Rahu is.', 'गुरुजी: इसका नमस्कार मंत्र ही बताता है कि राहु कितना शक्तिशाली है।'),
  },
  Ke: {
    namaskar: 'पलाशपुष्पसंकाशं तारकाग्रहमस्तकम्। रौद्रं रौद्रात्मकं घोरं तं केतुं प्रणमाम्यहम्॥',
    beej: 'ॐ कें केतवे नमः',
    tantric: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
  },
}

export const MANTRA_TEXT_GROUPS: MantraTextGroup[] = [
  {
    id: 'rashi',
    title: bi('Rashi mantras (Vishnu forms, by Moon sign)', 'राशि मंत्र (विष्णु रूप, चंद्र राशि अनुसार)'),
    items: [
      { name: bi('Aries', 'मेष'), text: 'ॐ विष्णवे नमः' },
      { name: bi('Taurus', 'वृषभ'), text: 'ॐ वासुदेवाय नमः' },
      { name: bi('Gemini', 'मिथुन'), text: 'ॐ केशवाय नमः' },
      { name: bi('Cancer', 'कर्क'), text: 'ॐ श्री राधाकृष्णाय नमः' },
      { name: bi('Leo', 'सिंह'), text: 'ॐ हरिहराय नमः / ॐ बालमुकुन्दाय नमः' },
      { name: bi('Virgo', 'कन्या'), text: 'ॐ ह्रीं पीताम्बराय परमात्मने नमः' },
      { name: bi('Libra', 'तुला'), text: 'ॐ श्री रामाय दाशरथाय नमः', heard: true },
      { name: bi('Scorpio', 'वृश्चिक'), text: 'ॐ नारायणाय नमः' },
      { name: bi('Sagittarius', 'धनु'), text: 'ॐ श्रीं क्रीं …', heard: true, note: bi('Cut off in the recording.', 'रिकॉर्डिंग में अधूरा।') },
      { name: bi('Capricorn', 'मकर'), text: 'ॐ श्री वत्सलाय नमः' },
      { name: bi('Aquarius', 'कुंभ'), text: 'ॐ श्री उपेन्द्राय अच्युताय नमः / ॐ कं गोविन्दगोपालाय नमः', heard: true },
      { name: bi('Pisces', 'मीन'), text: 'ॐ क्लीं रथाङ्गचक्राय नमः', heard: true },
    ],
  },
  {
    id: 'nakshatra',
    title: bi('Nakshatra mantras given in class', 'कक्षा में दिए नक्षत्र मंत्र'),
    items: [
      { name: bi('Ashwini', 'अश्विनी'), text: 'ॐ अश्विना तेजसा चक्षुः प्राणेन सरस्वती वीर्यम्। वाचेन्द्रो बलेनेन्द्राय दधुरिन्द्रियम्॥ ॐ अश्विनीकुमाराभ्यां नमः' },
      { name: bi('Magha — pitru dosha (seven generations)', 'मघा — पितृ दोष (सात पीढ़ियां)'), text: 'ॐ पितृभ्यः स्वधायिभ्यः स्वधा नमः। पितामहेभ्यः स्वधायिभ्यः स्वधा नमः। प्रपितामहेभ्यः स्वधायिभ्यः स्वधा नमः। अक्षन्पितरोऽमीमदन्त पितरोऽतीतृपन्त पितरः पितरः शुन्धध्वम्॥' },
      { name: bi('Vishakha — when a pregnancy does not hold', 'विशाखा — जब गर्भ न ठहरे'), text: 'ॐ इन्द्राग्नी आ गतं सुतं गीर्भिर्नभो वरेण्यम्। अस्य पातं धियेषिता॥ ॐ इन्द्राग्निभ्यां नमः' },
    ],
  },
  {
    id: 'vedic',
    title: bi('Rig Veda (Gayatri forms)', 'ऋग्वेद (गायत्री के रूप)'),
    items: [
      { name: bi('No appetite, feeling low, no wish to see a doctor', 'भूख न लगे, तबीयत ढीली, डॉक्टर के पास जाने का मन न हो'), text: 'ॐ तत्सवितुर्वृणीमहे वयं देवस्य भोजनम्। श्रेष्ठं सर्वधातमं तुरं भगस्य धीमहि॥' },
      { name: bi('Wealth and prosperity', 'धन और समृद्धि'), text: 'ॐ स्वशस्तं सत्प्रिय नति स्वराज …', heard: true, note: bi('Garbled in the recording — get the exact verse from the teacher.', 'रिकॉर्डिंग में अस्पष्ट — सही ऋचा गुरु से लें।') },
    ],
  },
  {
    id: 'ganesha',
    title: bi('Ganesha', 'गणेश'),
    items: [
      {
        name: bi('Sankatnashan stotra (Narada)', 'संकटनाशन गणेश स्तोत्र (नारद)'),
        text: 'प्रणम्य शिरसा देवं गौरीपुत्रं विनायकम्। भक्तावासं स्मरेन्नित्यमायुःकामार्थसिद्धये॥ प्रथमं वक्रतुण्डं च एकदन्तं द्वितीयकम्। तृतीयं कृष्णपिङ्गाक्षं गजवक्त्रं चतुर्थकम्॥ लम्बोदरं पञ्चमं च षष्ठं विकटमेव च। सप्तमं विघ्नराजं च धूम्रवर्णं तथाष्टमम्॥ नवमं भालचन्द्रं च दशमं तु विनायकम्। एकादशं गणपतिं द्वादशं तु गजाननम्॥ द्वादशैतानि नामानि त्रिसन्ध्यं यः पठेन्नरः। न च विघ्नभयं तस्य सर्वसिद्धिकरः प्रभो॥ विद्यार्थी लभते विद्यां धनार्थी लभते धनम्। पुत्रार्थी लभते पुत्रान्मोक्षार्थी लभते गतिम्॥ जपेद्गणपतिस्तोत्रं षड्भिर्मासैः फलं लभेत्। संवत्सरेण सिद्धिं च लभते नात्र संशयः॥ अष्टभ्यो ब्राह्मणेभ्यश्च लिखित्वा यः समर्पयेत्। तस्य विद्या भवेत्सर्वा गणेशस्य प्रसादतः॥',
      },
      { name: bi('Mantra siddhi (to become strong in mantra)', 'मंत्र सिद्धि (मंत्र में निपुण होने के लिए)'), text: 'ॐ अन्तरिक्षाय स्वाहा', heard: true },
      { name: bi('To get a task done', 'काम करवाने के लिए'), text: 'नमो गणपतये तुभ्यं ज्येष्ठज्येष्ठाय ते नमः', heard: true },
      { name: bi('Dhyana — formless', 'ध्यान — निराकार'), text: 'अजं निर्विकल्पं निराकारमेकं …', note: bi('Opening line only.', 'केवल पहली पंक्ति।') },
      { name: bi('Dhyana — remover of obstacles', 'ध्यान — विघ्नहर्ता'), text: 'सर्वविघ्नहरं देवं …', note: bi('Opening line only.', 'केवल पहली पंक्ति।') },
      { name: bi('Dhyana — Shuklambaradharam', 'ध्यान — शुक्लांबरधरं'), text: 'शुक्लाम्बरधरं विष्णुं शशिवर्णं चतुर्भुजम्। प्रसन्नवदनं ध्यायेत् सर्वविघ्नोपशान्तये॥' },
      { name: bi('Mohan — when boss and colleagues do not listen', 'मोहन — जब बॉस और सहकर्मी न सुनें'), text: 'ॐ वक्रतुण्डैकदंष्ट्राय क्लीं ह्रीं श्रीं गं गणपते वरवरद सर्वजनं मे वशमानय स्वाहा', heard: true, note: bi('Its dhyana opens "shula chakra gada …" (as heard). Where a mantra has "amuk", put the person\'s name.', 'इसका ध्यान "शूल चक्र गदा …" से शुरू (जैसा सुना)। जहां मंत्र में "अमुक" हो वहां व्यक्ति का नाम।') },
      { name: bi('Fierce Ganapati — enemies, adverse situations (dhyana)', 'उग्र गणपति — शत्रु, विपरीत स्थिति (ध्यान)'), text: 'सिन्दूरवर्णसंकाशं लम्बोदरं महाकायं …', heard: true, note: bi('Opening only, as heard.', 'केवल आरंभ, जैसा सुना।') },
      { name: bi('Uchchhishta Ganapati (dhyana as heard)', 'उच्छिष्ट गणपति (ध्यान, जैसा सुना)'), text: 'सिन्दूरवर्णसंकाशं लम्बोदरं महाकायं … अष्टबाहुं त्रिलोचनम् … मोक्षकामाय पूजयेत्', heard: true, note: bi('Sphatik mala (rudraksha works); the dwadashakshari mantra; only with the vidhan. The teacher has five to seven mantras for this form.', 'स्फटिक माला (रुद्राक्ष भी चलेगी); द्वादशाक्षरी मंत्र; केवल विधान सहित। गुरुजी के पास इस रूप के पांच-सात मंत्र हैं।') },
      { name: bi('Plain Ganapati (does not act where the chart asks for Uchchhishta)', 'सामान्य गणपति (जहां कुंडली उच्छिष्ट मांगे वहां असर नहीं)'), text: 'ॐ गं गणपतये नमः' },
    ],
  },
  {
    id: 'shiva',
    title: bi('Shiva and belpatra', 'शिव और बेलपत्र'),
    items: [
      { name: bi('Before plucking belpatra', 'बेलपत्र तोड़ने से पहले'), text: 'अमृतोद्भव श्रीवृक्ष महादेवप्रियः सदा। गृह्णामि तव पत्राणि शिवपूजार्थमादरात्॥' },
      { name: bi('Offering belpatra', 'बेलपत्र अर्पण'), text: 'त्रिदलं त्रिगुणाकारं त्रिनेत्रं च त्रियायुधम्। त्रिजन्मपापसंहारं एकबिल्वं शिवार्पणम्॥' },
      { name: bi('Panchakshari', 'पंचाक्षरी'), text: 'ॐ नमः शिवाय', note: bi('Three times in one breath.', 'एक सांस में तीन बार।') },
    ],
  },
  {
    id: 'karma',
    title: bi('Karma and Devi', 'कर्म और देवी'),
    items: [
      { name: bi('When karma is going wrong (Narayana) — no Om', 'जब कर्म बिगड़ रहे हों (नारायण) — ॐ नहीं लगता'), text: 'नमो अनन्ताय' },
      { name: bi('Rahu and Ketu together — karmic cleansing beej', 'राहु और केतु साथ — कार्मिक शुद्धि बीज'), text: 'ॐ रां रीं रौं … ॐ शौं श्यां शं श्यां सः', heard: true, note: bi('Must be said with the proper sound and vibration.', 'सही ध्वनि और कंपन के साथ ही बोलें।') },
      { name: bi('Kalpavriksha / Durga (given in the depression case)', 'कल्पवृक्ष / दुर्गा (अवसाद वाले केस में दिया)'), text: 'ॐ ह्रीं श्रीं क्लीं दुर्गा … महामाया स्वाहा', heard: true },
    ],
  },
  {
    id: 'roots',
    title: bi('Taking a root', 'जड़ लेना'),
    items: [
      { name: bi('Invitation — the day / evening before', 'आमंत्रण — एक दिन / शाम पहले'), text: 'मम कार्यं सिद्धिं कुरु कुरु स्वाहा' },
      { name: bi('Digging the root', 'जड़ खोदते समय'), text: 'ॐ नमस्ते अमृतसम्भूते बलवीर्यविवर्धिनि। बलमायुश्च मे देहि पापान्मे त्राहि दूरतः॥' },
      { name: bi('Once it is cut from the plant — 7 times', 'पौधे से अलग होने पर — 7 बार'), text: 'ॐ वनदण्डाय महादण्डाय स्वाहा', heard: true },
      { name: bi('A plant tied to spirits or snakes', 'भूत-प्रेत या सर्प से जुड़ा पौधा'), text: 'ॐ वेताल पिशाच राक्षस सर्पाः अपसर्पन्तु ते सर्वे वृक्षादस्मात् …', heard: true, note: bi('The teacher did not recall it fully.', 'गुरुजी को पूरा याद नहीं था।') },
    ],
  },
]
