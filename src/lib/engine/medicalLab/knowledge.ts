// ─────────────────────────────────────────────────────────────
//  src/lib/engine/medicalLab/knowledge.ts
//  Advanced Medical Astrology lab — knowledge base (power users + admins).
//  Teaching source: the Vedaansh medical-astrology classes (nakshatra
//  energy and body parts, mukha nakshatras, 22nd drekkana, 64th navamsha,
//  balarishta, classical combinations with their logic, organ-by-organ
//  sessions on brain, eyes, lungs, heart, digestion, skin, spine, cancer).
//  Every text is { en, hi }; ids stay English.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

export { bi, type Bi }

export type SystemId =
  | 'brain' | 'mind' | 'nerves' | 'eyes' | 'ears' | 'face' | 'throat' | 'lungs' | 'heart' | 'breast'
  | 'digestion' | 'liver' | 'metabolic' | 'intestines' | 'kidneys' | 'reproductive' | 'excretory'
  | 'spine' | 'limbs' | 'skin' | 'blood' | 'hormones'

export const SYSTEM_IDS: SystemId[] = [
  'brain', 'mind', 'nerves', 'eyes', 'ears', 'face', 'throat', 'lungs', 'heart', 'breast',
  'digestion', 'liver', 'metabolic', 'intestines', 'kidneys', 'reproductive', 'excretory',
  'spine', 'limbs', 'skin', 'blood', 'hormones',
]

export type Zone = 'upper' | 'middle' | 'lower'
export type Mukha = 'urdhva' | 'tiryak' | 'adho'

/** Mukha (facing) of the 27 nakshatras, 0-based. Urdhva → above the neck, tiryak → neck to navel, adho → below the navel. */
export const NAK_MUKHA: Mukha[] = [
  'tiryak', // 0 Ashwini
  'adho', // 1 Bharani
  'adho', // 2 Krittika
  'urdhva', // 3 Rohini
  'tiryak', // 4 Mrigashira
  'urdhva', // 5 Ardra
  'tiryak', // 6 Punarvasu
  'urdhva', // 7 Pushya
  'adho', // 8 Ashlesha
  'adho', // 9 Magha
  'adho', // 10 Purva Phalguni
  'urdhva', // 11 Uttara Phalguni
  'tiryak', // 12 Hasta
  'tiryak', // 13 Chitra
  'tiryak', // 14 Swati
  'adho', // 15 Vishakha
  'tiryak', // 16 Anuradha
  'tiryak', // 17 Jyeshtha
  'adho', // 18 Mula
  'adho', // 19 Purva Ashadha
  'urdhva', // 20 Uttara Ashadha
  'urdhva', // 21 Shravana
  'urdhva', // 22 Dhanishta
  'urdhva', // 23 Shatabhisha
  'adho', // 24 Purva Bhadrapada
  'urdhva', // 25 Uttara Bhadrapada
  'tiryak', // 26 Revati
]

export const MUKHA_ZONE: Record<Mukha, Zone> = { urdhva: 'upper', tiryak: 'middle', adho: 'lower' }

export const MUKHA_TEXT: Record<Mukha, { name: Bi; zone: Bi; psyche: Bi }> = {
  urdhva: {
    name: bi('Urdhvamukhi (looking up)', 'ऊर्ध्वमुखी (ऊपर देखने वाले)'),
    zone: bi('above the neck: head, brain, face', 'गर्दन से ऊपर: सिर, मस्तिष्क, चेहरा'),
    psyche: bi('Overthinking and mental pressure land in the brain.', 'अति-चिंतन और मानसिक दबाव मस्तिष्क में उतरता है।'),
  },
  tiryak: {
    name: bi('Tiryakmukhi (looking sideways)', 'तिर्यकमुखी (सामने और बगल देखने वाले)'),
    zone: bi('neck to navel: chest, heart, lungs, stomach', 'गर्दन से नाभि तक: छाती, हृदय, फेफड़े, पेट'),
    psyche: bi('Emotional stress hits the heart and the gut directly.', 'भावनात्मक तनाव सीधे हृदय और पेट पर असर डालता है।'),
  },
  adho: {
    name: bi('Adhomukhi (looking down)', 'अधोमुखी (नीचे देखने वाले)'),
    zone: bi('below the navel: lower body, genitals, legs', 'नाभि से नीचे: निचला शरीर, गुप्तांग, पैर'),
    psyche: bi('Fear and insecurity come out as sexual or karmic illness.', 'डर और असुरक्षा यौन या कार्मिक रोग बनकर निकलते हैं।'),
  },
}

export const ZONE_TEXT: Record<Zone, Bi> = {
  upper: bi('Upper body (above the neck)', 'ऊपरी शरीर (गर्दन से ऊपर)'),
  middle: bi('Middle body (neck to navel)', 'मध्य शरीर (गर्दन से नाभि)'),
  lower: bi('Lower body (below the navel)', 'निचला शरीर (नाभि से नीचे)'),
}

/** Body systems each nakshatra points to (class list + the nakshatra body-part profiles). */
export const NAK_SYSTEMS: SystemId[][] = [
  ['brain', 'mind', 'limbs'], // Ashwini: headache, mental issues, epilepsy, knees
  ['reproductive', 'eyes', 'limbs', 'brain', 'spine'], // Bharani: sexual disease, eyes, knee pain, cerebellum, lower back
  ['blood', 'digestion', 'eyes'], // Krittika: fever, inflammation
  ['throat', 'eyes', 'lungs', 'metabolic', 'brain'], // Rohini: neck, cold / sinus, obesity, vision, cerebral
  ['throat', 'limbs', 'nerves'], // Mrigashira: throat, shoulder pain
  ['lungs', 'nerves'], // Ardra: asthma, nervous disorder
  ['lungs'], // Punarvasu: TB, bronchitis
  ['lungs', 'digestion', 'face'], // Pushya
  ['digestion', 'limbs', 'mind', 'metabolic'], // Ashlesha: obesity, arthritis, digestion, anxiety
  ['heart', 'spine'], // Magha
  ['heart', 'blood', 'reproductive'], // Purva Phalguni: BP, blood
  ['digestion', 'intestines'], // Uttara Phalguni: digestive system
  ['heart', 'lungs', 'intestines', 'limbs'], // Hasta: BP, breathing control, hands
  ['kidneys', 'skin', 'face'], // Chitra
  ['kidneys', 'lungs', 'skin'], // Swati: urinary tract, breath imbalance
  ['excretory', 'metabolic'], // Vishakha: piles, diabetes
  ['mind', 'heart', 'brain'], // Anuradha: depression, anxiety, brain, heart, BP
  ['reproductive', 'blood', 'lungs'], // Jyeshtha: fertility, immunity, TB activation
  ['spine', 'limbs', 'excretory'], // Mula: root, tissue damage, hips
  ['kidneys', 'reproductive'], // Purva Ashadha: kidney, fluids
  ['limbs', 'metabolic'], // Uttara Ashadha: strength / protein turns harmful, thighs
  ['ears', 'limbs'], // Shravana: hearing, slow recovery
  ['heart', 'limbs', 'blood'], // Dhanishta: BP, heart, ankles
  ['lungs', 'kidneys', 'limbs'], // Shatabhisha: hidden chronic asthma, fluids, calves
  ['limbs', 'heart'], // Purva Bhadrapada: ankles, transformation
  ['limbs', 'blood'], // Uttara Bhadrapada: feet, infection
  ['limbs', 'lungs', 'nerves'], // Revati: feet, sensitivity, weak lungs
]

/** Class layer on nakshatra deities: why a disease comes and how it behaves. Only those taught in class. */
export const NAK_DEITY_KARMA: Partial<Record<number, Bi>> = {
  0: bi('Ashwini Kumars: an incomplete or wrong treatment in a past life — sudden disease, and sudden healing.', 'अश्विनी कुमार: पिछले जन्म का अधूरा या गलत इलाज — अचानक रोग, और अचानक हीलिंग।'),
  1: bi('Yama: disease from lack of discipline and wrong deeds. A morally imbalanced person suffers physically, 100%. Reproductive organs, toxins.', 'यम: अनुशासन की कमी और गलत कामों से रोग। नैतिक असंतुलन है तो शारीरिक कष्ट 100% है। प्रजनन अंग, विषाक्तता।'),
  2: bi('Agni: energy that burns when afflicted — strong anger that, over years, ends in BP, blood infection and blockages in the brain or heart nerves; inflammation and digestion.', 'अग्नि: पीड़ित होने पर ऊर्जा जलाती है — तेज़ गुस्सा जो वर्षों में बीपी, रक्त संक्रमण और मस्तिष्क या हृदय की नसों में ब्लॉकेज बनता है; इनफ्लेमेशन और पाचन।'),
  16: bi('Mitra (a form of Aditya): excess attachment, from which come depression, anxiety, brain, heart and BP issues.', 'मित्र (आदित्य का एक स्वरूप): अत्यधिक लगाव, उसी से डिप्रेशन, एंग्जायटी, मस्तिष्क, हृदय और बीपी की समस्याएं।'),
  17: bi('Indra: disease comes into the body because of some wrong act of one\'s own. Fertility issues.', 'इंद्र: अपने किसी गलत काम के कारण रोग शरीर पर आता है। प्रजनन क्षमता की समस्या।'),
  18: bi('Nirriti (destruction): you destroy your own body — ignoring symptoms, the belly growing, staying in ignorance mode.', 'नृति (विनाश): आप स्वयं अपने शरीर का विनाश करते हैं — लक्षणों की अनदेखी, पेट बढ़ना, लापरवाही का मोड।'),
  19: bi('Jala (waters): water- and fluid-related issues; kidneys. Venus here makes it worse.', 'जल: जल और तरल से जुड़ी समस्याएं; किडनी। यहां शुक्र बैठे तो और भारी।'),
  20: bi('Vishvedevas (power): the body has strength, and that same strength — protein — turns harmful.', 'विश्वदेव (शक्ति): शरीर में ताकत होगी, और वही ताकत — प्रोटीन — नुकसानदायक बन जाएगी।'),
  21: bi('Vishnu (nourishing): when ill, recovery is very slow — the person nurses the illness.', 'विष्णु (पोषण): बीमार होने पर रिकवरी बहुत धीमी — व्यक्ति अपनी बीमारी को पालता है।'),
  22: bi('Ashta Vasus: protect and give good health, but extra protection itself upsets health. BP, heart.', 'अष्टवसु: रक्षा भी, अच्छा स्वास्थ्य भी, पर अतिरिक्त सुरक्षा ही स्वास्थ्य बिगाड़ देती है। बीपी, हृदय।'),
  23: bi('Varuna: water-related immunity breaks — some fluid disorder; hidden disease, chronic asthma that is hard to diagnose.', 'वरुण: जल से जुड़ी इम्युनिटी टूटती है — कोई तरल गड़बड़ी; छुपा रोग, क्रॉनिक अस्थमा जिसका डायग्नोसिस कठिन।'),
  24: bi('Aja Ekapada (transformation): an illness after which life or lifestyle transforms completely.', 'अज एकपाद (रूपांतरण): ऐसा रोग जिसके बाद जीवन या जीवनशैली पूरी बदल जाए।'),
  25: bi('Ahirbudhnya: both protection and destruction — the serpent holds venom and anger, so infection comes easily.', 'अहिर्बुध्न्य: रक्षा भी और विनाश भी — नाग में विष और क्रोध दोनों, इसलिए संक्रमण आसानी से।'),
  26: bi('Pushan: the advice is to change the treatment being taken.', 'पूषा: जो इलाज चल रहा है उसे बदलने का सुझाव।'),
}

/** Disease-group nakshatras from the lungs and cancer classes. 0-based. */
export const NAK_GROUPS = {
  /** Rahu nakshatras: asthma (Ardra the strongest). */
  asthma: [5, 14, 23],
  /** Ketu Mula + Mercury Ashlesha / Jyeshtha: TB tendency, infection, immunity drop. */
  tb: [8, 17, 18],
  /** Moon nakshatras: fluid imbalance, mucus. */
  fluid: [3, 12, 21],
  /** Lungs: Rohini, Hasta (Moon), Revati (Mercury). */
  lungs: [3, 12, 26],
  /** Blood cancer: Ardra, Shatabhisha, Ashlesha, Jyeshtha. */
  bloodCancer: [5, 23, 8, 17],
} as const

// ── Body maps ──

/** Kalapurusha houses → body (class teaching where it differs: 9th = optic nerve, 10th = knees, 12th = feet). */
export const HOUSE_BODY: Record<number, { body: Bi; role: Bi }> = {
  1: { body: bi('head, brain, overall body, skin', 'सिर, मस्तिष्क, संपूर्ण शरीर, त्वचा'), role: bi('the body itself — birth and death both come from it', 'शरीर स्वयं — जन्म भी यहीं से, मृत्यु भी'), },
  2: { body: bi('face, right eye, mouth, tongue, teeth, nose, speech, food intake', 'चेहरा, दाहिनी आंख, मुंह, जीभ, दांत, नाक, वाणी, भोजन'), role: bi('maraka house', 'मारक भाव') },
  3: { body: bi('throat, right ear, shoulders, arms, breathing mechanism', 'गला, दाहिना कान, कंधे, भुजाएं, श्वास तंत्र'), role: bi('breathing mechanism', 'श्वास प्रक्रिया') },
  4: { body: bi('chest, lungs, heart, breasts', 'छाती, फेफड़े, हृदय, स्तन'), role: bi('chest — treatment means opening this area', 'छाती — इलाज में यही क्षेत्र खुलता है') },
  5: { body: bi('upper abdomen, stomach, liver, heart (with the Sun), memory', 'ऊपरी पेट, आमाशय, लीवर, हृदय (सूर्य के साथ), स्मृति'), role: bi('mind, memory, past-life merit', 'बुद्धि, स्मृति, पूर्व पुण्य') },
  6: { body: bi('intestines, navel, digestion, immunity', 'आंतें, नाभि, पाचन, इम्युनिटी'), role: bi('the natural house of disease and its activation', 'रोग का प्राकृतिक भाव और उसका सक्रियण') },
  7: { body: bi('lower abdomen, kidneys, bladder, uterus', 'निचला पेट, किडनी, मूत्राशय, गर्भाशय'), role: bi('maraka house', 'मारक भाव') },
  8: { body: bi('genitals, excretory organs, chronic and hidden disease, longevity', 'गुप्तांग, उत्सर्जन अंग, पुराने और छुपे रोग, आयु'), role: bi('chronic disease, degeneration, sudden events, surgery', 'क्रॉनिक रोग, डीजनरेशन, अचानक घटनाएं, सर्जरी') },
  9: { body: bi('hips, thighs, optic nerve (divine sight)', 'कूल्हे, जांघें, ऑप्टिक नर्व (दिव्य दृष्टि)'), role: bi('blessings — treatment, the right doctor', 'आशीर्वाद — इलाज, सही डॉक्टर') },
  10: { body: bi('knees, joints, bones of the back', 'घुटने, जोड़, पीठ की हड्डियां'), role: bi('structure carried in work', 'काम में ढोई गई संरचना') },
  11: { body: bi('calves, ankles, left ear, circulation', 'पिंडलियां, टखने, बायां कान, रक्त संचार'), role: bi('recovery and gains', 'स्वास्थ्य-लाभ और लाभ') },
  12: { body: bi('feet, left eye, sleep', 'पैर, बायीं आंख, नींद'), role: bi('hospitalisation, loss, bed', 'अस्पताल, हानि, शय्या') },
}

/** Kalapurusha signs → region. */
export const SIGN_BODY: Record<number, Bi> = {
  1: bi('head, brain', 'सिर, मस्तिष्क'),
  2: bi('face, throat, neck, eyes', 'चेहरा, गला, गर्दन, आंखें'),
  3: bi('shoulders, arms, breathing', 'कंधे, भुजाएं, श्वास'),
  4: bi('chest, lungs, breasts', 'छाती, फेफड़े, स्तन'),
  5: bi('heart, upper back, stomach', 'हृदय, ऊपरी पीठ, आमाशय'),
  6: bi('intestines, digestion', 'आंतें, पाचन'),
  7: bi('kidneys, lower back', 'किडनी, कमर'),
  8: bi('genitals, excretory organs', 'गुप्तांग, उत्सर्जन अंग'),
  9: bi('hips, thighs, liver', 'कूल्हे, जांघें, लीवर'),
  10: bi('knees, bones, skeleton, spine', 'घुटने, हड्डियां, कंकाल, रीढ़'),
  11: bi('calves, ankles, circulation', 'पिंडलियां, टखने, रक्त संचार'),
  12: bi('feet, lymph, sleep', 'पैर, लसीका, नींद'),
}

/** What each planet means in the body (class logic) and its dosha. */
export const PLANET_BODY: Record<string, { body: Bi; logic: Bi; dosha: Bi }> = {
  Su: { body: bi('prana, heart, bones, right eye, digestive fire, brain', 'प्राण, हृदय, हड्डियां, दाहिनी आंख, जठराग्नि, मस्तिष्क'), logic: bi('Heat and light. The Sun is always involved when the brain is involved.', 'ताप और प्रकाश। जहां मस्तिष्क आएगा वहां सूर्य ज़रूर मिलेगा।'), dosha: bi('pitta', 'पित्त') },
  Mo: { body: bi('mind, fluids, blood, left eye, breasts, lung moisture, lubrication of joints', 'मन, तरल, रक्त, बायीं आंख, स्तन, फेफड़ों की नमी, जोड़ों का स्नेहन'), logic: bi('Moisture and emotion. Never leave out the Moon in any disease.', 'नमी और भाव। किसी भी रोग में चंद्र को मत छोड़ो।'), dosha: bi('kapha, vata', 'कफ, वात') },
  Ma: { body: bi('blood, bone marrow, muscle movement, inflammation, infection, cuts', 'रक्त, अस्थि मज्जा, गति, सूजन, संक्रमण, कट'), logic: bi('Inflammation plus heat; a cut that bleeds. Hard lumps.', 'इनफ्लेमेशन और ताप; ऐसा कट जिसमें खून आए। कठोर गांठ।'), dosha: bi('pitta', 'पित्त') },
  Me: { body: bi('nerves, nervous system, skin, speech, breathing pattern, immune signalling, intelligence', 'नसें, तंत्रिका तंत्र, त्वचा, वाणी, श्वास का पैटर्न, इम्युनिटी के संकेत, बुद्धि'), logic: bi('Signals. When Mercury is spoiled, the signal is lost or slow — allergy, autism, memory loss.', 'संकेत। बुध बिगड़ा तो संकेत खो जाता है या धीमा — एलर्जी, ऑटिज़्म, स्मृति-लोप।'), dosha: bi('tridosha', 'त्रिदोष') },
  Ju: { body: bi('liver, fat, growth, glucose, lymph, ears, heart muscle', 'लीवर, चर्बी, वृद्धि, ग्लूकोज़, लसीका, कान, हृदय की मांसपेशी'), logic: bi('Expansion. Gall bladder, liver, diabetes and uncontrolled growth when afflicted.', 'विस्तार। पीड़ित हो तो पित्ताशय, लीवर, डायबिटीज़ और अनियंत्रित वृद्धि।'), dosha: bi('kapha', 'कफ') },
  Ve: { body: bi('kidneys (purification), reproductive fluids, vision, face, taste, sweetness', 'किडनी (शुद्धिकरण), प्रजनन द्रव, दृष्टि, चेहरा, स्वाद, मिठास'), logic: bi('Filtering and fluids; a benefic that still gives kidney trouble.', 'छानना और तरल; शुभ ग्रह फिर भी किडनी की समस्या देता है।'), dosha: bi('kapha, vata', 'कफ, वात') },
  Sa: { body: bi('muscle power, spine, joints, teeth, nerves going dry, chronic disease', 'मांसपेशी शक्ति, रीढ़, जोड़, दांत, सूखती नसें, पुराने रोग'), logic: bi('Dryness, blockage, delay, degeneration. Makes any disease chronic and slow.', 'शुष्कता, अवरोध, देरी, क्षय। किसी भी रोग को पुराना और धीमा बना देता है।'), dosha: bi('vata', 'वात') },
  Ra: { body: bi('infection, toxins, abnormal breathing, abnormal growth, allergy', 'संक्रमण, विषाक्तता, असामान्य श्वास, असामान्य वृद्धि, एलर्जी'), logic: bi('The foreign element and illusion; spreads what it touches.', 'बाहरी तत्व और भ्रम; जिसे छूता है उसे फैलाता है।'), dosha: bi('vata', 'वात') },
  Ke: { body: bi('obstruction, surgery without blood, nerves, mysterious illness', 'अवरोध, बिना खून की सर्जरी, नसें, रहस्यमय रोग'), logic: bi('Obstruction and separation; decides the surgery.', 'अवरोध और अलगाव; सर्जरी तय करता है।'), dosha: bi('pitta', 'पित्त') },
}

// ── Organ systems ──

export interface SystemKb {
  id: SystemId
  name: Bi
  houses: number[]
  karakas: string[]
  signs: number[]
  diseases: Bi
  logic: Bi
  /** Show only for this gender. */
  gender?: 'female'
}

export const SYSTEMS: SystemKb[] = [
  { id: 'brain', name: bi('Brain and head', 'मस्तिष्क और सिर'), houses: [1], karakas: ['Su', 'Me', 'Mo', 'Ju'], signs: [1],
    diseases: bi('headache, migraine, epilepsy, tumour, haemorrhage, meningitis, coma', 'सिरदर्द, माइग्रेन, अपस्मार, ट्यूमर, रक्तस्राव, मेनिन्जाइटिस, कोमा'),
    logic: bi('Brain planets are Mercury, Jupiter and the Moon; the Sun is always involved; lagna is the brain, Aries the head.', 'मस्तिष्क के ग्रह बुध, गुरु और चंद्र; सूर्य हमेशा शामिल; लग्न मस्तिष्क, मेष सिर।') },
  { id: 'mind', name: bi('Mind and emotions', 'मन और भावनाएं'), houses: [4, 5], karakas: ['Mo', 'Me'], signs: [4],
    diseases: bi('anxiety, depression, hysteria, mental disorders, memory loss, sleeplessness', 'एंग्जायटी, डिप्रेशन, हिस्टीरिया, मानसिक विकार, स्मृति-लोप, अनिद्रा'),
    logic: bi('The Moon is the mind; Saturn brings depression, Rahu illusion, Mars agitation; the 5th is memory.', 'चंद्र मन है; शनि डिप्रेशन, राहु भ्रम, मंगल उत्तेजना देता है; पंचम स्मृति।') },
  { id: 'nerves', name: bi('Nervous system', 'तंत्रिका तंत्र'), houses: [1, 3], karakas: ['Me', 'Mo', 'Sa', 'Ra'], signs: [3, 6],
    diseases: bi('nerve weakness, paralysis, tremor, numbness, autoimmune signalling', 'नसों की कमज़ोरी, लकवा, कंपन, सुन्नपन, ऑटोइम्यून'),
    logic: bi('Mercury is the nerves, the Moon the mind, lagna the brain; Saturn collapses muscle power, Rahu disturbs.', 'बुध नसें, चंद्र मन, लग्न मस्तिष्क; शनि मांसपेशी शक्ति गिराता है, राहु व्यवधान।') },
  { id: 'eyes', name: bi('Eyes and vision', 'आंखें और दृष्टि'), houses: [2, 12, 9], karakas: ['Su', 'Mo', 'Ve'], signs: [2],
    diseases: bi('weak sight, cataract, redness, squint, night blindness, optic nerve, blindness', 'कमज़ोर दृष्टि, मोतियाबिंद, लालिमा, भेंगापन, रतौंधी, ऑप्टिक नर्व, अंधापन'),
    logic: bi('2nd = right eye, 12th = left eye, 9th = optic nerve; Sun right, Moon left, Venus vision. Saturn dries, Mars inflames.', 'द्वितीय = दाहिनी आंख, द्वादश = बायीं, नवम = ऑप्टिक नर्व; सूर्य दाहिनी, चंद्र बायीं, शुक्र दृष्टि। शनि सुखाता, मंगल सूजन।') },
  { id: 'ears', name: bi('Ears and hearing', 'कान और श्रवण'), houses: [3, 11], karakas: ['Me', 'Ju'], signs: [3],
    diseases: bi('hearing loss, ear infection, tinnitus', 'कम सुनना, कान का संक्रमण, कान में आवाज़'),
    logic: bi('3rd = right ear, 11th = left ear; Mercury is hearing power.', 'तृतीय = दाहिना कान, एकादश = बायां; बुध श्रवण शक्ति।') },
  { id: 'face', name: bi('Face, mouth, teeth, speech', 'चेहरा, मुंह, दांत, वाणी'), houses: [2], karakas: ['Me', 'Ve', 'Ra', 'Sa'], signs: [2],
    diseases: bi('teeth, root canal, speech defects, nose, sinus, eating disorders', 'दांत, रूट कैनाल, वाणी दोष, नाक, साइनस, खान-पान विकार'),
    logic: bi('2nd is face and intake; Rahu always for teeth, Mercury / Venus alignment, Saturn breaking, Sun growth.', 'द्वितीय चेहरा और भोजन; दांतों में राहु हमेशा, बुध / शुक्र संरेखण, शनि टूटना, सूर्य वृद्धि।') },
  { id: 'throat', name: bi('Throat and neck', 'गला और गर्दन'), houses: [3, 2], karakas: ['Mo', 'Ma', 'Me', 'Ju', 'Ve'], signs: [2],
    diseases: bi('tonsils, throat infection, voice, neck pain', 'टॉन्सिल, गले का संक्रमण, आवाज़, गर्दन दर्द'),
    logic: bi('Moon and Venus swelling (water), Mars a hard lump, Mercury pitta, Jupiter muscle.', 'चंद्र और शुक्र सूजन (जल), मंगल कठोर गांठ, बुध पित्त, गुरु मांसपेशी।') },
  { id: 'lungs', name: bi('Lungs and breathing', 'फेफड़े और श्वास'), houses: [4, 3], karakas: ['Mo', 'Me', 'Ju', 'Ra'], signs: [4, 3],
    diseases: bi('asthma, bronchitis, pneumonia, TB, cough, breathlessness', 'अस्थमा, ब्रोंकाइटिस, निमोनिया, टीबी, खांसी, सांस फूलना'),
    logic: bi('4th = lungs, 3rd = breathing mechanism, Cancer = lungs, Moon = moisture, Mercury = breathing pattern, Jupiter = oxygen, Rahu = toxicity.', 'चतुर्थ = फेफड़े, तृतीय = श्वास तंत्र, कर्क = फेफड़े, चंद्र = नमी, बुध = श्वास पैटर्न, गुरु = ऑक्सीजन, राहु = विषाक्तता।') },
  { id: 'heart', name: bi('Heart and circulation', 'हृदय और रक्त संचार'), houses: [4, 5], karakas: ['Su', 'Mo'], signs: [5],
    diseases: bi('BP, palpitation, blockage, enlarged heart, valve, stroke', 'बीपी, धड़कन, ब्लॉकेज, बढ़ा हृदय, वाल्व, स्ट्रोक'),
    logic: bi('4th, 5th, Sun and Moon. Mars and Ketu = blood and blockage; Jupiter expands the heart muscle; Saturn puts pressure.', 'चतुर्थ, पंचम, सूर्य और चंद्र। मंगल और केतु = रक्त और ब्लॉकेज; गुरु हृदय की मांसपेशी फैलाता; शनि दबाव।') },
  { id: 'breast', name: bi('Breasts and glands', 'स्तन और ग्रंथियां'), houses: [4], karakas: ['Mo', 'Ve', 'Ma'], signs: [4], gender: 'female',
    diseases: bi('lumps, cysts, glandular disease', 'गांठ, सिस्ट, ग्रंथि रोग'),
    logic: bi('Moon = breast, 4th house, Mars = glands, Venus = disease of the breast.', 'चंद्र = स्तन, चतुर्थ भाव, मंगल = ग्रंथियां, शुक्र = स्तन रोग।') },
  { id: 'digestion', name: bi('Stomach and digestion', 'आमाशय और पाचन'), houses: [5, 6], karakas: ['Su', 'Ju', 'Ve', 'Mo'], signs: [5, 6],
    diseases: bi('acidity, indigestion, food poisoning, constipation, ulcers', 'एसिडिटी, अपच, फूड पॉइज़निंग, कब्ज़, अल्सर'),
    logic: bi('The Sun is the digestive fire; Venus and Jupiter digestion; 6th house the system; Virgo the intestines.', 'सूर्य जठराग्नि; शुक्र और गुरु पाचन; षष्ठ भाव तंत्र; कन्या आंतें।') },
  { id: 'liver', name: bi('Liver and gall bladder', 'लीवर और पित्ताशय'), houses: [5], karakas: ['Ju', 'Su', 'Ma', 'Me'], signs: [9, 5],
    diseases: bi('jaundice, fatty liver, cirrhosis, gall stones, gall bladder removal, cholesterol', 'पीलिया, फैटी लीवर, सिरोसिस, पथरी, पित्ताशय हटना, कोलेस्ट्रॉल'),
    logic: bi('Jupiter + 5th house; Sun and Mars are bile (digestive fluid). Mercury, lagna lord and 6th lord for the gall bladder.', 'गुरु + पंचम भाव; सूर्य और मंगल पित्त (पाचक द्रव)। पित्ताशय के लिए बुध, लग्नेश और षष्ठेश।') },
  { id: 'metabolic', name: bi('Sugar, fat and metabolism', 'शुगर, चर्बी और चयापचय'), houses: [5, 6], karakas: ['Ju', 'Ve', 'Ra'], signs: [9, 12],
    diseases: bi('diabetes, obesity, cholesterol, insulin resistance', 'डायबिटीज़, मोटापा, कोलेस्ट्रॉल, इंसुलिन प्रतिरोध'),
    logic: bi('Jupiter = glucose and fat, Venus = sweetness, Rahu = imbalance. Jupiter alone can give diabetes.', 'गुरु = ग्लूकोज़ और चर्बी, शुक्र = मिठास, राहु = असंतुलन। अकेला गुरु भी डायबिटीज़ दे सकता है।') },
  { id: 'intestines', name: bi('Intestines', 'आंतें'), houses: [6], karakas: ['Me', 'Mo'], signs: [6],
    diseases: bi('diarrhoea, intestinal infection, IBS, growths in the abdomen', 'दस्त, आंतों का संक्रमण, आईबीएस, पेट में ग्रोथ'),
    logic: bi('6th house and Virgo; Rahu-Ketu here show uncontrolled growth.', 'षष्ठ भाव और कन्या; यहां राहु-केतु अनियंत्रित वृद्धि दिखाते हैं।') },
  { id: 'kidneys', name: bi('Kidneys and urinary tract', 'किडनी और मूत्र मार्ग'), houses: [7], karakas: ['Ve', 'Mo', 'Sa'], signs: [7],
    diseases: bi('kidney stones, infection, failure, dialysis, urinary issues', 'पथरी, संक्रमण, किडनी फेल, डायलिसिस, मूत्र समस्याएं'),
    logic: bi('Venus purifies; 7th house and 7th lord; Moon fluids, Saturn blockage.', 'शुक्र शुद्ध करता है; सप्तम भाव और सप्तमेश; चंद्र तरल, शनि अवरोध।') },
  { id: 'reproductive', name: bi('Reproductive organs', 'प्रजनन अंग'), houses: [7, 8], karakas: ['Ve', 'Ma'], signs: [8],
    diseases: bi('sexual disease, fertility issues, fibroids, PCOD / PCOS, impotency', 'यौन रोग, प्रजनन समस्या, फाइब्रॉइड, पीसीओडी / पीसीओएस, नपुंसकता'),
    logic: bi('Sexual power from Venus and Mars; Saturn brings the blockages.', 'यौन शक्ति शुक्र और मंगल से; अवरोध शनि लाता है।') },
  { id: 'excretory', name: bi('Excretory organs', 'उत्सर्जन अंग'), houses: [8], karakas: ['Sa', 'Ma'], signs: [8],
    diseases: bi('piles, fistula, constipation, hidden infections', 'बवासीर, भगंदर, कब्ज़, छुपे संक्रमण'),
    logic: bi('Piles = Saturn (pressure) + Mars (blockage); 8th house.', 'बवासीर = शनि (दबाव) + मंगल (ब्लॉकेज); अष्टम भाव।') },
  { id: 'spine', name: bi('Spine, bones and joints', 'रीढ़, हड्डियां और जोड़'), houses: [10, 8], karakas: ['Sa', 'Su', 'Me', 'Mo'], signs: [10],
    diseases: bi('spondylitis, slip disc, arthritis, bone TB, fractures, osteoporosis', 'स्पॉन्डिलाइटिस, स्लिप डिस्क, गठिया, हड्डी टीबी, फ्रैक्चर, ऑस्टियोपोरोसिस'),
    logic: bi('Sun = bone, Saturn = spine and dryness, Capricorn = skeleton, Mercury = nerves, Moon = joint fluid, 8th = degeneration.', 'सूर्य = हड्डी, शनि = रीढ़ और शुष्कता, मकर = कंकाल, बुध = नसें, चंद्र = जोड़ों का द्रव, अष्टम = क्षय।') },
  { id: 'limbs', name: bi('Legs, feet and limbs', 'पैर, तलवे और अंग'), houses: [10, 11, 12], karakas: ['Sa', 'Ma', 'Ra'], signs: [11, 12],
    diseases: bi('leg pain, knee and ligament injury, cold feet, disability', 'पैरों में दर्द, घुटने और लिगामेंट चोट, ठंडे पैर, विकलांगता'),
    logic: bi('Saturn = structure, Mars = movement; when both spoil, disability. Saturn in the 6th gives leg trouble — take it literally.', 'शनि = संरचना, मंगल = गति; दोनों बिगड़ें तो विकलांगता। षष्ठ में शनि पैरों की समस्या देगा ही — इसे शाब्दिक लो।') },
  { id: 'skin', name: bi('Skin', 'त्वचा'), houses: [1], karakas: ['Me', 'Ve', 'Sa', 'Ra', 'Su'], signs: [],
    diseases: bi('allergy, eczema, psoriasis, fungal infection, white patches, chronic skin disease', 'एलर्जी, एक्ज़िमा, सोरायसिस, फंगल संक्रमण, सफेद दाग, पुराने त्वचा रोग'),
    logic: bi('Rahu gives allergy, Saturn makes it chronic, Venus spoils beauty, Mercury and Sun the skin itself; Moon is skin moisture.', 'राहु एलर्जी देता, शनि पुराना बनाता, शुक्र सुंदरता बिगाड़ता, बुध और सूर्य स्वयं त्वचा; चंद्र त्वचा की नमी।') },
  { id: 'blood', name: bi('Blood and immunity', 'रक्त और इम्युनिटी'), houses: [1, 6], karakas: ['Ma', 'Mo', 'Me'], signs: [],
    diseases: bi('anaemia, blood infection, fever, low immunity, blood disorders', 'खून की कमी, रक्त संक्रमण, बुखार, कम इम्युनिटी, रक्त विकार'),
    logic: bi('Mars = bone marrow, Moon = blood, Mercury = immunity; Saturn and Rahu on them make it serious.', 'मंगल = अस्थि मज्जा, चंद्र = रक्त, बुध = इम्युनिटी; उन पर शनि और राहु हों तो गंभीर।') },
  { id: 'hormones', name: bi('Hormones and thyroid', 'हार्मोन और थायरॉइड'), houses: [3, 5], karakas: ['Mo', 'Me', 'Ve'], signs: [2],
    diseases: bi('thyroid, hormonal imbalance, PCOS (with Rahu / Mars / Saturn)', 'थायरॉइड, हार्मोनल असंतुलन, पीसीओएस (राहु / मंगल / शनि के साथ)'),
    logic: bi('Moon and Mercury (3rd house) give hormonal imbalance and thyroid; the same planets give PCOS with the Moon involved.', 'चंद्र और बुध (तृतीय भाव) हार्मोनल असंतुलन और थायरॉइड देते; चंद्र के साथ वही ग्रह पीसीओएस।') },
]

// ── Chakras (spine session) ──

export interface ChakraKb { id: string; name: Bi; place: Bi; planets: string[]; effect: Bi }
export const CHAKRAS: ChakraKb[] = [
  { id: 'muladhara', name: bi('Muladhara', 'मूलाधार'), place: bi('tailbone', 'रीढ़ का निचला सिरा'), planets: ['Sa', 'Ma'], effect: bi('overall survival, bones', 'संपूर्ण अस्तित्व, हड्डियां') },
  { id: 'svadhisthana', name: bi('Svadhisthana', 'स्वाधिष्ठान'), place: bi('lower abdomen', 'निचला पेट'), planets: ['Ve', 'Mo'], effect: bi('pelvic pain, pelvic nerve issues, dehydrated discs', 'पेल्विक दर्द, पेल्विक नस की समस्या, डिस्क का सूखना') },
  { id: 'manipura', name: bi('Manipura', 'मणिपुर'), place: bi('above the navel', 'नाभि के ऊपर'), planets: ['Su', 'Ma'], effect: bi('energy flow; all nerves are activated from here', 'ऊर्जा प्रवाह; सारी नसें यहीं से सक्रिय होती हैं') },
  { id: 'anahata', name: bi('Anahata', 'अनाहत'), place: bi('heart, upper spine', 'हृदय, ऊपरी रीढ़'), planets: ['Mo', 'Ve', 'Ju'], effect: bi('emotional flow and circulation; grief, guilt and emotional blocks make physical disease; upper back pain, stiffness', 'भावनात्मक प्रवाह और संचार; शोक, अपराधबोध और भावनात्मक ब्लॉकेज शारीरिक रोग बनाते हैं; ऊपरी पीठ दर्द, अकड़न') },
  { id: 'vishuddha', name: bi('Vishuddha', 'विशुद्ध'), place: bi('throat', 'गला'), planets: ['Me'], effect: bi('cervical spine', 'सर्वाइकल रीढ़') },
  { id: 'ajna', name: bi('Ajna', 'आज्ञा'), place: bi('between the eyebrows', 'भौंहों के बीच'), planets: ['Sa', 'Ra'], effect: bi('control system — nervous coordination', 'नियंत्रण प्रणाली — तंत्रिका समन्वय') },
  { id: 'sahasrara', name: bi('Sahasrara', 'सहस्रार'), place: bi('crown of the head', 'सिर का शीर्ष'), planets: ['Ke', 'Ju'], effect: bi('consciousness; all nerves integrate here — nervous collapse or full-body paralysis comes from here', 'चेतना; सारी नसें यहां मिलती हैं — तंत्रिका पतन या पूरे शरीर का लकवा यहीं से') },
]

// ── Method and class notes ──

export const METHOD: Bi[] = [
  bi('To pinpoint a disease take five things together: planet, nakshatra, house, sign and dasha. Everyone forgets the nakshatra — don\'t.', 'रोग को पिन-पॉइंट करने के लिए पांच चीज़ें साथ लो: ग्रह, नक्षत्र, भाव, राशि और दशा। नक्षत्र सब भूल जाते हैं — तुम मत भूलना।'),
  bi('Nakshatra gives the exact organ (micro-location), the sign gives the region (head, neck, chest, stomach, back, legs), the house gives the function — the type of disease.', 'नक्षत्र सटीक अंग (सूक्ष्म स्थान) बताता है, राशि क्षेत्र (सिर, गर्दन, छाती, पेट, पीठ, पैर), भाव कार्य — रोग का प्रकार।'),
  bi('Moon\'s nakshatra = mental karma; lagna\'s nakshatra = physical karma; the nakshatras of the 6th and 8th = the karma of disease. Also read the nakshatra of the planet whose dasha runs.', 'चंद्र का नक्षत्र = मानसिक कर्म; लग्न का नक्षत्र = शारीरिक कर्म; छठे और आठवें का नक्षत्र = रोग का कर्म। जिस ग्रह की दशा चल रही है उसका नक्षत्र भी देखो।'),
  bi('A disease is made of three things: mind (Moon), energy / prana (Sun) and body (lagna). Check lagna, Moon, the 6th house and its lord, the influence of Saturn, Rahu or a benefic, and the dasha.', 'रोग तीन चीज़ों से बनता है: मन (चंद्र), ऊर्जा / प्राण (सूर्य) और शरीर (लग्न)। लग्न, चंद्र, षष्ठ भाव और षष्ठेश, शनि, राहु या शुभ ग्रह का प्रभाव, और दशा देखो।'),
  bi('Never leave out the lagna, the Moon, the 6th, the 8th or the 12th — wherever the disease comes from (even the 3rd, 4th or 5th).', 'लग्न, चंद्र, छठा, आठवां और बारहवां कभी मत छोड़ो — रोग कहीं से भी आ रहा हो (तीसरे, चौथे या पांचवें से भी)।'),
  bi('The chart gives probability; the dasha confirms; transit pinpoints. Without the dasha do not announce a disease.', 'चार्ट संभावना देता है; दशा पुष्टि करती है; गोचर सटीक करता है। दशा के बिना रोग मत बताओ।'),
  bi('Organ house affected but not linked to 6, 8 or 12 → the trouble is temporary. Linked to 6, 8 or 12 → the disease is confirmed. Then name the planets (Mars, Saturn, Rahu, Moon, Mercury) to know which disease.', 'अंग का भाव पीड़ित पर 6, 8 या 12 से जुड़ाव नहीं → समस्या अस्थायी। 6, 8 या 12 से जुड़ा → रोग पक्का। फिर ग्रह पहचानो (मंगल, शनि, राहु, चंद्र, बुध) कि कौन-सा रोग।'),
  bi('Severity ladder: organ house afflicted but with a benefic aspect → manageable; linked to the 6th and a weak Moon → keeps coming back; linked to 6/8/12 or with Saturn / Rahu → severe; organ house, lagna and Moon all afflicted with the dasha active → life-threatening.', 'गंभीरता की सीढ़ी: अंग भाव पीड़ित पर शुभ दृष्टि → संभालने योग्य; छठे से जुड़ा और कमज़ोर चंद्र → बार-बार लौटेगा; 6/8/12 से या शनि / राहु के साथ → गंभीर; अंग भाव, लग्न और चंद्र सब पीड़ित और दशा सक्रिय → प्राणघातक।'),
  bi('Recovery: Jupiter aspecting the organ house or the Moon, a strong lagna lord and a benefic dasha → recovery. Hard when Saturn and Rahu dominate, the 8th is active and Jupiter is weak.', 'रिकवरी: गुरु की दृष्टि अंग भाव या चंद्र पर, बलवान लग्नेश और शुभ दशा → रिकवरी। कठिन जब शनि और राहु हावी, अष्टम सक्रिय और गुरु कमज़ोर।'),
  bi('Confirm only after houses, planets, dasha, aspects and positions agree; then validate with the nakshatra. A disease is severe or life-threatening only when planets, houses and nakshatras all point to the same disease.', 'भाव, ग्रह, दशा, दृष्टि और स्थिति मिलें तभी पुष्टि करो; फिर नक्षत्र से सत्यापन। रोग गंभीर या प्राणघातक तभी जब ग्रह, भाव और नक्षत्र सब एक ही रोग की ओर इशारा करें।'),
  bi('Open D30 at least; D27 shows whether the body has the strength to fight; D3 and D9 hold the 22nd drekkana and the 64th navamsha. Look at Yogini and Jaimini dashas too.', 'कम से कम D30 खोलो; D27 बताता है कि शरीर में लड़ने की शक्ति है या नहीं; D3 और D9 में 22वां द्रेष्काण और 64वां नवमांश। योगिनी और जैमिनी दशा भी देखो।'),
  bi('Day and time: dasha + transit + Moon in a sensitive nakshatra + a critical tithi (Ashtami, Amavasya) fix the day; a transit at the same degree (within one degree) fixes the time.', 'दिन और समय: दशा + गोचर + संवेदनशील नक्षत्र में चंद्र + कठिन तिथि (अष्टमी, अमावस्या) दिन तय करते हैं; उसी अंश (एक अंश के भीतर) पर गोचर समय तय करता है।'),
]

export const PERSPECTIVE: Bi[] = [
  bi('For health turn your perspective around. First find where the trouble comes from — affliction, influences — and only then how far the supporting planet can support.', 'स्वास्थ्य के लिए नज़रिया पलटो। पहले देखो गड़बड़ कहां से है — पीड़ा, प्रभाव — फिर देखो सहायक ग्रह कितना सहारा दे पाएगा।'),
  bi('In health, the better placed a planet, the readier it is to ruin you. An exalted planet gives comfort and ignorance — the disease is taken lightly. A debilitated planet gives the power to fight.', 'स्वास्थ्य में जितना अच्छा ग्रह, उतना ही वह बिगाड़ने को तैयार। उच्च का ग्रह आराम और लापरवाही देता है — रोग हल्के में लिया जाता है। नीच का ग्रह लड़ने की शक्ति देता है।'),
  bi('Benefics and exalted planets give more trouble here: Venus gives kidney trouble, Jupiter removes the gall bladder and starts liver disease. When you see an exalted planet, the alarm should ring — it may be the one that harms.', 'यहां शुभ और उच्च ग्रह ज़्यादा परेशानी देते हैं: शुक्र किडनी की समस्या, गुरु पित्ताशय निकलवा देता है और लीवर रोग शुरू करता है। उच्च ग्रह दिखे तो अलार्म बजना चाहिए — वही नुकसान कर सकता है।'),
  bi('A 1-5-9 link gives treatment and leads to the right doctor; it does not save from the disease. Even an exalted Jupiter aspecting the 6th and 8th does not make anyone immortal.', '1-5-9 का संबंध इलाज देता है और सही डॉक्टर तक ले जाता है; रोग से नहीं बचाता। छठे और आठवें पर दृष्टि वाला उच्च गुरु भी किसी को अमर नहीं बनाता।'),
  bi('Combinations are patterns and indicators, not fixed formulas. Apply them liberally, not literally — except where the class says "take it literally".', 'योग पैटर्न और संकेतक हैं, तय फॉर्मूले नहीं। इन्हें उदार भाव से लगाओ, शाब्दिक नहीं — सिवाय जहां कक्षा कहे "शाब्दिक लो"।'),
  bi('Understand the logic behind each combination; then you will not need to memorise and can build combinations for any disease yourself.', 'हर योग के पीछे का तर्क समझो; फिर रटना नहीं पड़ेगा और किसी भी रोग का योग खुद बना सकोगे।'),
  bi('Whatever disease a person must die of, the Sun suffers at the end — the heart stops last. Controlled lifestyle diseases (BP, sugar) are the first to go out of control near death.', 'किसी भी रोग से जाना हो, अंत में सूर्य बिगड़ता है — हृदय सबसे आखिर में रुकता है। नियंत्रित जीवनशैली रोग (बीपी, शुगर) मृत्यु के निकट सबसे पहले बेकाबू होते हैं।'),
]

export const COUNSEL: Bi[] = [
  bi('Health and death are predicted only after thinking ten times. Say it only when your own confidence and intuition confirm it; with even half a percent of doubt, do not say it.', 'स्वास्थ्य और मृत्यु की भविष्यवाणी दस बार सोचकर ही। तभी कहो जब तुम्हारा आत्मविश्वास और अंतर्ज्ञान पुष्टि करे; आधा प्रतिशत भी संदेह हो तो मत कहो।'),
  bi('Do not frighten: a careless statement can plant a disease in the person through fear.', 'डराओ मत: लापरवाह बात डर के कारण व्यक्ति में रोग जगा सकती है।'),
  bi('Most people come after a diagnosis. When the chart shows something strongly that the person did not ask about, advise a check-up of that organ without naming the disease.', 'अधिकतर लोग डायग्नोसिस के बाद आते हैं। जो पूछा नहीं गया वह चार्ट में ज़ोर से दिखे, तो रोग का नाम लिए बिना उस अंग की जांच की सलाह दो।'),
  bi('Past-life karma behind a disease is for your knowledge. The person cannot connect it to their health; tell them what they can understand — the behaviour patterns to control before the dasha comes.', 'रोग के पीछे का पूर्व-जन्म कर्म तुम्हारी जानकारी के लिए है। व्यक्ति उसे अपने स्वास्थ्य से नहीं जोड़ पाएगा; वह बताओ जो वह समझ सके — दशा आने से पहले नियंत्रित करने वाले व्यवहार।'),
  bi('Before any chart, note the age and the first dasha.', 'किसी भी चार्ट से पहले आयु और पहली दशा देखो।'),
  bi('Astrology locates and times; the doctor diagnoses and treats. Always send the person to a qualified doctor.', 'ज्योतिष स्थान और समय बताता है; डायग्नोसिस और इलाज डॉक्टर करता है। व्यक्ति को सदा योग्य डॉक्टर के पास भेजो।'),
]

export const CHILD_KARMA: Bi[] = [
  bi('Balarishta is problematic up to age 12. Age 0–4: the past-life karma of the mother acts on the child. 4–8: the father\'s karma. 8–12: the child\'s own.', 'बालारिष्ट 12 वर्ष तक समस्या देता है। 0–4 वर्ष: मां के पूर्व-जन्म कर्म बच्चे पर। 4–8: पिता के कर्म। 8–12: बच्चे के अपने।'),
  bi('Balarishta need not mean death: it can mean suffering, illness, trouble. It also means the mind itself is afflicted.', 'बालारिष्ट का अर्थ हमेशा मृत्यु नहीं: कष्ट, रोग, परेशानी भी। इसका एक अर्थ यह भी कि मन स्वयं पीड़ित है।'),
  bi('Vajramushti (the clenched fist) is extreme pressure in life; a birth at an eclipse means a very big karma has come to be cut.', 'वज्रमुष्टि (कसी हुई मुट्ठी) जीवन में अत्यधिक दबाव है; ग्रहण में जन्म मतलब कोई बहुत बड़ा कर्म काटने आए हो।'),
  bi('Good past-life karma of the parents keeps the child well till age eight.', 'माता-पिता के पूर्व-जन्म कर्म अच्छे हों तो बच्चा आठ वर्ष तक अच्छा रहता है।'),
]

export const SPECIAL_POINTS: Bi[] = [
  bi('22nd drekkana: 0–10° = 1st drekkana (Narada) stays in its sign; 10–20° = 2nd (Agastya) goes to the 5th sign; 20–30° = 3rd (Durvasa) goes to the 9th sign. Put the lagna degree in the 8th house and apply the rule: the sign you land on is the 22nd drekkana; its lord is fully capable of giving death, and planets in it join it.', '22वां द्रेष्काण: 0–10° = पहला (नारद) अपनी ही राशि में; 10–20° = दूसरा (अगस्त्य) पांचवीं राशि में; 20–30° = तीसरा (दुर्वासा) नौवीं राशि में। लग्न का अंश अष्टम भाव में रखो और नियम लगाओ: जो राशि आए वह 22वां द्रेष्काण; उसका स्वामी मृत्यु देने में पूरी तरह सक्षम, और उसमें बैठे ग्रह भी।'),
  bi('64th navamsha: put the Moon\'s degree in the 8th from the Moon. A movable sign counts from itself, a fixed sign from its 9th, a dual sign from its 5th; count as many signs as the Moon\'s navamsha number. Shortcut: the 4th from the Moon in D9.', '64वां नवमांश: चंद्र का अंश चंद्र से अष्टम में रखो। चर राशि से उसी से गिनो, स्थिर से उसकी नौवीं से, द्विस्वभाव से उसकी पांचवीं से; चंद्र के नवमांश क्रमांक जितनी राशियां गिनो। शॉर्टकट: D9 में चंद्र से चौथा।'),
  bi('Use the 22nd drekkana, the 64th navamsha, mrityu bhaga, Gulika and balarishta only for health — never in general prediction. Their dasha or antardasha can bring serious disease.', '22वां द्रेष्काण, 64वां नवमांश, मृत्यु भाग, गुलिक और बालारिष्ट केवल स्वास्थ्य में — सामान्य फलादेश में कभी नहीं। इनकी दशा या अंतर्दशा गंभीर रोग ला सकती है।'),
  bi('Pakshi drekkana: the third drekkana of Taurus.', 'पक्षी द्रेष्काण: वृषभ का तीसरा द्रेष्काण।'),
  bi('Gulika poisons whatever point it joins. In mental disorders: Gulika in a kendra; Moon, Saturn and Gulika in kendras; Sun and Gulika in the 2nd under malefic influence.', 'गुलिक जिस बिंदु से जुड़े उसे विषैला कर देता है। मानसिक विकार में: गुलिक केंद्र में; चंद्र, शनि और गुलिक केंद्रों में; सूर्य और गुलिक द्वितीय में पाप प्रभाव में।'),
  bi('8th lord in the lagna raises the chances of a long life — still check its strength. Saturn in the 8th alone does not promise a long life.', 'अष्टमेश लग्न में हो तो लंबी आयु की संभावना बढ़ती है — फिर भी बल देखो। अकेला अष्टम शनि लंबी आयु का वचन नहीं।'),
]

export const CANCER_NOTES: Bi[] = [
  bi('Cancer needs Mars, Rahu, Saturn and Jupiter — without these four there is no cancer. A Jupiter–Rahu combination gives uncontrolled growth; otherwise cysts come and are controlled with medicine.', 'कैंसर में मंगल, राहु, शनि और गुरु — इन चारों के बिना कैंसर नहीं। गुरु–राहु का संयोग अनियंत्रित वृद्धि देता है; वरना सिस्ट आते हैं और दवा से नियंत्रित होते हैं।'),
  bi('Saturn decides the stage: the stronger Saturn, the later the diagnosis. Jupiter decides the speed: the stronger Jupiter, the faster the growth — and the same Jupiter starts the healing when activated as a benefic. Ketu decides the surgery.', 'शनि स्टेज तय करता है: जितना बलवान शनि, उतना देर से डायग्नोसिस। गुरु गति तय करता है: जितना बलवान गुरु, उतनी तेज़ वृद्धि — और वही गुरु शुभ रूप में सक्रिय होकर हीलिंग शुरू करता है। केतु सर्जरी तय करता है।'),
  bi('Brain cancer adds Mercury. Blood cancer: Moon (blood), Mars (bone marrow), Mercury (immunity), Venus, Jupiter (fat) with Saturn and Rahu; Moon in a Rahu nakshatra with Mars afflicted and Mercury weak is enough.', 'मस्तिष्क कैंसर में बुध जुड़ता है। ब्लड कैंसर: चंद्र (रक्त), मंगल (अस्थि मज्जा), बुध (इम्युनिटी), शुक्र, गुरु (चर्बी) के साथ शनि और राहु; राहु के नक्षत्र में चंद्र, पीड़ित मंगल और कमज़ोर बुध पर्याप्त।'),
  bi('Never announce cancer from the dasha alone. Check that the house and the karaka are afflicted with Mars, Rahu and Saturn influence; the dasha double-confirms.', 'केवल दशा से कैंसर मत बताओ। देखो कि भाव और कारक मंगल, राहु और शनि के प्रभाव से पीड़ित हैं; दशा दोहरी पुष्टि करती है।'),
]

export const AYURVEDA: Bi[] = [
  bi('Vata = ether and air — the nervous system, chest, breathing, circulation. Saturn in an air sign disturbs it.', 'वात = आकाश और वायु — तंत्रिका तंत्र, छाती, श्वास, संचार। वायु राशि में शनि इसे बिगाड़ता है।'),
  bi('Pitta = fire and water — heart, liver, digestion. Sun and Mars in fire signs disturb it.', 'पित्त = अग्नि और जल — हृदय, लीवर, पाचन। अग्नि राशियों में सूर्य और मंगल इसे बिगाड़ते हैं।'),
  bi('Kapha = water and earth — lungs, mucus. Venus and Moon are the water planets.', 'कफ = जल और पृथ्वी — फेफड़े, बलगम। शुक्र और चंद्र जल ग्रह हैं।'),
]

export const VANASPATI: Bi[] = [
  bi('Each nakshatra has its own plant. For treatment the part matters — root, inner stem, fluid, leaf or twig; planting the tree alone does nothing.', 'हर नक्षत्र का अपना पौधा है। उपचार में भाग मायने रखता है — जड़, तने का भीतरी भाग, द्रव, पत्ती या टहनी; केवल पेड़ लगाने से कुछ नहीं होता।'),
  bi('The Vedic way: go a day before and request the plant, give it your word; take it the next day reciting the mantra — then there is consent, not the curse of nature. Flowers bought from a gardener carry no fault.', 'वैदिक विधि: एक दिन पहले जाकर पौधे से निवेदन करो, वचन दो; अगले दिन मंत्र पढ़ते हुए लो — तब स्वीकृति होती है, प्रकृति का शाप नहीं। माली से लिए फूल में दोष नहीं।'),
]

export const LIFESTYLE: Bi[] = [
  bi('A controlled BP or sugar is a lifestyle disease; once it goes out of control it is life-threatening — BP hits the brain and the heart; a sudden drop in sugar takes a person into coma.', 'नियंत्रित बीपी या शुगर जीवनशैली रोग है; बेकाबू होते ही प्राणघातक — बीपी मस्तिष्क और हृदय पर चोट करता है; शुगर अचानक गिरे तो व्यक्ति कोमा में।'),
  bi('That many people have the same disease is not collective karma. Death is collective; how one dies follows one\'s own karma. Align karma at activation and at death, not through the whole course of treatment.', 'बहुत लोगों को एक ही रोग होना सामूहिक कर्म नहीं। मृत्यु सामूहिक है; कैसे होगी यह अपने कर्म से। कर्म को सक्रियण और मृत्यु के समय मिलाओ, पूरे इलाज की प्रक्रिया में नहीं।'),
  bi('By-birth disease and disease that comes later are told apart in the chart: when the trouble shows from childhood (first dashas), it began early even if surgery came later.', 'जन्मजात रोग और बाद में आए रोग का भेद चार्ट में दिखता है: समस्या बचपन (पहली दशाओं) से दिखे तो वह जल्दी शुरू हुई, भले सर्जरी बाद में हुई।'),
  bi('Thyroid and PCOD show in every fourth or fifth chart; locate the principle instead of naming every case.', 'थायरॉइड और पीसीओडी हर चौथे-पांचवें चार्ट में दिखेंगे; हर केस का नाम लेने के बजाय सिद्धांत से स्थान पहचानो।'),
]

/** Anonymised teaching cases from the classes (no names, no birth data). */
export const CASES: { title: Bi; text: Bi }[] = [
  { title: bi('Liver cirrhosis to multi-organ failure', 'लीवर सिरोसिस से कई अंगों की विफलता'),
    text: bi('A man of 37: Jupiter in a water sign on the Rahu–Ketu axis, Mars in the lagna, the 5th aspected by Saturn; Jupiter afflicted in D9, D3, D30 and D27; Saturn in the 8th. Cirrhosis began in Saturn–Moon–Mercury and spread to lungs, kidneys and brain. Jupiter, though exalted in a varga, gave ignorance — treatment never really started.', '37 वर्ष का पुरुष: जल राशि में गुरु राहु–केतु अक्ष पर, लग्न में मंगल, पंचम पर शनि की दृष्टि; D9, D3, D30 और D27 में गुरु पीड़ित; अष्टम में शनि। शनि–चंद्र–बुध में सिरोसिस शुरू होकर फेफड़े, किडनी और मस्तिष्क तक फैला। वर्ग में उच्च होकर भी गुरु ने लापरवाही दी — इलाज ठीक से शुरू ही नहीं हुआ।') },
  { title: bi('Knee ligament tear', 'घुटने के लिगामेंट का फटना'),
    text: bi('A sportsman of 26: earlier head and eye injury in an accident (Venus–Jupiter); a full ligament tear while playing in Venus–Mercury with the Sun active. 10th = knees; Mars gives the bleeding cut, Ketu the bloodless one, Saturn the ligament.', '26 वर्ष का खिलाड़ी: पहले दुर्घटना में सिर और आंख में चोट (शुक्र–गुरु); शुक्र–बुध में सूर्य सक्रिय होने पर खेलते हुए पूरा लिगामेंट फटा। दशम = घुटने; मंगल खून वाला कट, केतु बिना खून का, शनि लिगामेंट।') },
  { title: bi('Kidney failure on dialysis', 'डायलिसिस पर किडनी फेल'),
    text: bi('A man of 43 on dialysis four times a week: Venus prominent and afflicted — Venus is purification. Students first read heart or brain; the dasha settled it.', '43 वर्ष का पुरुष, सप्ताह में चार बार डायलिसिस: शुक्र प्रमुख और पीड़ित — शुक्र शुद्धिकरण है। विद्यार्थियों ने पहले हृदय या मस्तिष्क पढ़ा; दशा ने तय किया।') },
  { title: bi('Brain tumour surgeries and slow recovery', 'ब्रेन ट्यूमर की सर्जरी और धीमी रिकवरी'),
    text: bi('A woman of 30, Scorpio lagna, Amavasya birth, Saturn in the 12th, lagna lord in gandanta, Moon in Pushya weak, Sun and Mars weak. Trouble from childhood (Sun–Mercury), surgeries at 18 and 22. After surgery memory, eyes and posture suffer; headache after an hour of study. Not black magic — her own chart and the parents\' karma in childhood.', '30 वर्ष की स्त्री, वृश्चिक लग्न, अमावस्या जन्म, द्वादश में शनि, लग्नेश गंडांत में, पुष्य में चंद्र कमज़ोर, सूर्य और मंगल कमज़ोर। बचपन (सूर्य–बुध) से समस्या, 18 और 22 पर सर्जरी। सर्जरी के बाद स्मृति, आंखें और मुद्रा प्रभावित; एक घंटे पढ़ाई के बाद सिरदर्द। जादू-टोना नहीं — उसका अपना चार्ट और बचपन में माता-पिता के कर्म।') },
  { title: bi('Gall bladder removal at a young age', 'कम उम्र में पित्ताशय हटना'),
    text: bi('Libra lagna, Saturn, Jupiter and Venus in the 12th, exalted Moon in the 8th aspected by Mars (7th and 8th lord). Jupiter (gall bladder) in the house of loss; doctor\'s negligence. A second case: Jupiter retrograde in the 3rd as 12th lord, 7th lord on the Rahu–Ketu axis, surgery in Rahu–Jupiter.', 'तुला लग्न, द्वादश में शनि, गुरु और शुक्र, अष्टम में उच्च चंद्र पर मंगल (सप्तमेश और अष्टमेश) की दृष्टि। गुरु (पित्ताशय) हानि भाव में; डॉक्टर की लापरवाही। दूसरा केस: द्वादशेश गुरु वक्री होकर तृतीय में, सप्तमेश राहु–केतु अक्ष पर, राहु–गुरु में सर्जरी।') },
  { title: bi('Lung and breast cancer', 'फेफड़े और स्तन कैंसर'),
    text: bi('3rd, 4th and the Moon afflicted; Mercury with Rahu; debilitated Mars aspecting the Moon and the 3rd lord; Moon with Saturn; the same pattern repeats in D9 and D30 — the whole chest area afflicted.', 'तृतीय, चतुर्थ और चंद्र पीड़ित; बुध राहु के साथ; नीच मंगल की दृष्टि चंद्र और तृतीयेश पर; चंद्र शनि के साथ; यही पैटर्न D9 और D30 में दोहराता है — पूरा छाती क्षेत्र पीड़ित।') },
  { title: bi('Fibroids, migraine and growths', 'फाइब्रॉइड, माइग्रेन और ग्रोथ'),
    text: bi('8th house heavily afflicted → surgery 100%; Moon with Ketu in a sign of Mars aspected by Jupiter from the 6th; Jupiter afflicted in D9 gives multiple growths (Jupiter = growth). Moon with Mars → migraine.', 'अष्टम भाव भारी पीड़ित → सर्जरी 100%; मंगल की राशि में केतु के साथ चंद्र पर षष्ठ से गुरु की दृष्टि; D9 में पीड़ित गुरु कई ग्रोथ देता है (गुरु = वृद्धि)। चंद्र के साथ मंगल → माइग्रेन।') },
  { title: bi('Lymph-node TB (cyst)', 'लसीका ग्रंथि टीबी (सिस्ट)'),
    text: bi('Rahu, Saturn, Jupiter and Mars together in the 7th; triggered in Rahu dasha.', 'सप्तम में राहु, शनि, गुरु और मंगल एक साथ; राहु दशा में ट्रिगर।') },
  { title: bi('Sleeplessness after 52', '52 के बाद अनिद्रा'),
    text: bi('Read from a son\'s chart: Moon in its own sign but 12th from itself, Rahu 12th from the Moon, Mars and Saturn 3rd from the Moon. In Venus–Rahu (Rahu in Gemini) the mother lost sleep and withdrew. Not black magic — her pattern since youth was sleep only after 2–3 am.', 'पुत्र के चार्ट से पढ़ा: चंद्र स्वराशि में पर अपने से 12वें, चंद्र से 12वें राहु, चंद्र से तीसरे मंगल और शनि। शुक्र–राहु (राहु मिथुन में) में मां की नींद गई और वे अलग-थलग हुईं। जादू-टोना नहीं — युवावस्था से उनका पैटर्न 2–3 बजे के बाद ही नींद।') },
  { title: bi('Typhoid that reached the brain', 'मस्तिष्क तक पहुंचा टाइफाइड'),
    text: bi('Kalapurusha\'s 12th in the 8th with Mercury, Jupiter and Mars there (all combust), exalted Moon in the 10th → very high fever; Rahu dasha, infection from Rahu. Jupiter saved him though combust; Saturn in the 2nd is both maraka and longevity — its dasha will be tough.', 'कालपुरुष का द्वादश अष्टम में, वहां बुध, गुरु और मंगल (सब अस्त), दशम में उच्च चंद्र → बहुत तेज़ बुखार; राहु दशा, संक्रमण राहु से। अस्त होकर भी गुरु ने बचाया; द्वितीय में शनि मारक भी और आयु भी — उसकी दशा कठिन होगी।') },
]

/** Tithi lords: Pratipada Sun … Saptami Saturn, Ashtami Rahu, repeating; Purnima Saturn, Amavasya Rahu. */
export const TITHI_LORD = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
export const tithiLordOf = (n: number) => (n === 30 ? 'Ra' : TITHI_LORD[((n - 1) % 15)]!)
