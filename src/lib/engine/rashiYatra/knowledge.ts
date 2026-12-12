// ─────────────────────────────────────────────────────────────
//  src/lib/engine/rashiYatra/knowledge.ts
//  Rashi Yatra lab: the class teaching as tables. The twelve rashis
//  as mental and emotional life stages along the Kalapurusha's
//  seven-year age arc (0–84), how a planet delivers through its
//  sign's stage, and the yogas taught in the same class (Dhan, Raja,
//  Rahu–Ketu Raja, Neech Bhang, Vipreet, Moon yogas). Every string is
//  English + Hindi. Cases are anonymised. Pure. Server only
//  (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, type Bi } from '@/lib/engine/remedyWorkbench/knowledge'

export { bi, type Bi }

/** The nine grahas the classes use (no outer planets). */
export type Nine = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export type Phase = 'entry' | 'growth' | 'relation' | 'return'
export type ArcId = 'childhood' | 'society' | 'return'
export type YogaGroupId = 'dhana' | 'raja' | 'viparita' | 'lunar' | 'neecha' | 'special'

export const NINE: Nine[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
export const YEARS_PER_SIGN = 7
export const ARC_END = 84

export interface Stage {
  rashi: number
  name: Bi
  title: Bi
  /** Inclusive age band in years: the stage starts at ageFrom and hands over at ageTo. */
  ageFrom: number
  ageTo: number
  phase: Phase
  arc: ArcId
  /** What the mind says in this stage. */
  mind: Bi
  /** What the soul says in this stage. */
  soul: Bi
  theme: Bi
  tendencies: Bi[]
  /** How a planet placed in this sign behaves and delivers its significations. */
  delivery: Bi
}

const band = (r: number) => ({ ageFrom: (r - 1) * YEARS_PER_SIGN, ageTo: r * YEARS_PER_SIGN })

// ── The twelve stages ──

export const STAGES: Stage[] = [
  {
    rashi: 1, ...band(1), phase: 'entry', arc: 'childhood',
    name: bi('Aries', 'मेष'), title: bi('The birth portal', 'जन्म का द्वार'),
    mind: bi('"I am."', '"मैं हूं।"'),
    soul: bi('"I have come into a body; let me act."', '"मैं शरीर में आया हूं; मुझे कर्म करने दो।"'),
    theme: bi('Birth and the awakening of the ego: raw energy, fearlessness and innocence.', 'जन्म और अहं का जागरण: कच्ची ऊर्जा, निर्भयता और मासूमियत।'),
    tendencies: [bi('energy and initiative', 'ऊर्जा और पहल'), bi('fearless, innocent', 'निर्भय, मासूम'), bi('self-centred child energy', 'स्व-केंद्रित बाल ऊर्जा'), bi('acts first, thinks later', 'पहले करता है, बाद में सोचता है')],
    delivery: bi('A planet here acts like a child: direct, quick, energetic and fearless. It starts things and wants results now; its significations come raw and self-centred, and need patience to mature.', 'यहां ग्रह बच्चे की तरह काम करता है: सीधा, तेज, ऊर्जावान और निर्भय। वह शुरुआत करता है और फल तुरंत चाहता है; उसके कारकत्व कच्चे और स्व-केंद्रित आते हैं, और परिपक्व होने के लिए धैर्य चाहिए।'),
  },
  {
    rashi: 2, ...band(2), phase: 'entry', arc: 'childhood',
    name: bi('Taurus', 'वृषभ'), title: bi('Rooting in the body', 'देह में जड़ें'),
    mind: bi('"What do I need?"', '"मुझे क्या चाहिए?"'),
    soul: bi('"Let me feel safe in the body and on the earth."', '"मुझे शरीर और धरती पर सुरक्षित महसूस करने दो।"'),
    theme: bi('Stability, the senses and material comfort: learning what is mine.', 'स्थिरता, इंद्रियां और भौतिक सुख: यह सीखना कि मेरा क्या है।'),
    tendencies: [bi('stability and routine', 'स्थिरता और दिनचर्या'), bi('sensory and material pleasure', 'इंद्रिय और भौतिक सुख'), bi('possession, holding on', 'स्वामित्व, पकड़े रहना'), bi('slow to change', 'बदलने में धीमा')],
    delivery: bi('A planet here seeks to hold and secure: it delivers through stability, the senses, possessions and steady accumulation. Slow to start, slow to let go.', 'यहां ग्रह पकड़ना और सुरक्षित करना चाहता है: स्थिरता, इंद्रियों, संपत्ति और धीमे संचय से फल देता है। शुरू करने में धीमा, छोड़ने में भी धीमा।'),
  },
  {
    rashi: 3, ...band(3), phase: 'entry', arc: 'childhood',
    name: bi('Gemini', 'मिथुन'), title: bi('The awakening mind', 'जागता मन'),
    mind: bi('"I know everything."', '"मैं सब जानता हूं।"'),
    soul: bi('"Let me learn to think and to see both sides."', '"मुझे सोचना और दोनों पक्ष देखना सीखने दो।"'),
    theme: bi('Curiosity, speech and the first awareness of duality: learning to think and to see.', 'जिज्ञासा, वाणी और द्वैत का पहला बोध: सोचना और देखना सीखना।'),
    tendencies: [bi('curiosity and questions', 'जिज्ञासा और प्रश्न'), bi('speech, writing, contacts', 'वाणी, लेखन, संपर्क'), bi('awareness of duality', 'द्वैत का बोध'), bi('overconfidence in knowing', 'जानने का अति आत्मविश्वास')],
    delivery: bi('A planet here is curious and communicative: it delivers through learning, speech, writing, contacts and comparison. It sees both sides and can scatter or doubt.', 'यहां ग्रह जिज्ञासु और संवादी है: विद्या, वाणी, लेखन, संपर्क और तुलना से फल देता है। दोनों पक्ष देखता है और बिखर या संदेह में पड़ सकता है।'),
  },
  {
    rashi: 4, ...band(4), phase: 'growth', arc: 'childhood',
    name: bi('Cancer', 'कर्क'), title: bi('The home', 'घर'),
    mind: bi('"I need safety."', '"मुझे सुरक्षा चाहिए।"'),
    soul: bi('"Build a home."', '"एक घर बनाओ।"'),
    theme: bi('Roots, mother and emotional security: the need to belong.', 'जड़ें, माता और भावनात्मक सुरक्षा: अपनेपन की आवश्यकता।'),
    tendencies: [bi('roots and family', 'जड़ें और परिवार'), bi('mother and nurture', 'माता और पोषण'), bi('emotional security', 'भावनात्मक सुरक्षा'), bi('belonging, protectiveness', 'अपनापन, संरक्षण')],
    delivery: bi('A planet here seeks safety and belonging: it delivers through home, mother, roots and emotional care. Protective, and sensitive to insecurity.', 'यहां ग्रह सुरक्षा और अपनापन चाहता है: घर, माता, जड़ों और भावनात्मक देखभाल से फल देता है। रक्षक है, और असुरक्षा के प्रति संवेदनशील।'),
  },
  {
    rashi: 5, ...band(5), phase: 'growth', arc: 'society',
    name: bi('Leo', 'सिंह'), title: bi('The hero', 'नायक'),
    mind: bi('"I am special."', '"मैं विशेष हूं।"'),
    soul: bi('"Let me express what I am, then share it."', '"मुझे जो मैं हूं उसे व्यक्त करने दो, फिर बांटने दो।"'),
    theme: bi('The ego completes itself: creativity, leadership and the hero identity, which needs balance.', 'अहं स्वयं को पूर्ण करता है: रचनात्मकता, नेतृत्व और नायक की पहचान, जिसे संतुलन चाहिए।'),
    tendencies: [bi('creativity and play', 'रचनात्मकता और क्रीड़ा'), bi('leadership, recognition', 'नेतृत्व, मान्यता'), bi('hero identity', 'नायक की पहचान'), bi('pride when unbalanced', 'असंतुलन में अभिमान')],
    delivery: bi('A planet here wants to be seen: it delivers through creativity, leadership, recognition and heart. Generous at its best, proud or self-important without balance.', 'यहां ग्रह दिखना चाहता है: रचनात्मकता, नेतृत्व, मान्यता और हृदय से फल देता है। सर्वश्रेष्ठ में उदार, संतुलन के बिना अभिमानी या आत्म-मुग्ध।'),
  },
  {
    rashi: 6, ...band(6), phase: 'growth', arc: 'society',
    name: bi('Virgo', 'कन्या'), title: bi('The servant', 'सेवक'),
    mind: bi('"Serve and improve."', '"सेवा करो और सुधारो।"'),
    soul: bi('"Let me purify through work."', '"मुझे कर्म से शुद्ध होने दो।"'),
    theme: bi('Service, purity and clarity: social responsibility, professionalism and analysis.', 'सेवा, शुद्धता और स्पष्टता: सामाजिक दायित्व, व्यावसायिकता और विश्लेषण।'),
    tendencies: [bi('service and duty', 'सेवा और कर्तव्य'), bi('purity, clarity', 'शुद्धता, स्पष्टता'), bi('professional skill', 'व्यावसायिक कौशल'), bi('analysis, criticism, worry', 'विश्लेषण, आलोचना, चिंता')],
    delivery: bi('A planet here works to serve and improve: it delivers through analysis, skill, routine, health and professional duty. Precise, and prone to worry or criticism.', 'यहां ग्रह सेवा और सुधार के लिए काम करता है: विश्लेषण, कौशल, दिनचर्या, स्वास्थ्य और व्यावसायिक कर्तव्य से फल देता है। सटीक, और चिंता या आलोचना की ओर झुका।'),
  },
  {
    rashi: 7, ...band(7), phase: 'relation', arc: 'society',
    name: bi('Libra', 'तुला'), title: bi('The partner', 'साथी'),
    mind: bi('"We."', '"हम।"'),
    soul: bi('"Let me learn balance with the other."', '"मुझे दूसरे के साथ संतुलन सीखने दो।"'),
    theme: bi('Balance and justice: dependence on the partner, co-existence, balancing relationships under social load.', 'संतुलन और न्याय: साथी पर निर्भरता, सह-अस्तित्व, सामाजिक भार में संबंधों का संतुलन।'),
    tendencies: [bi('balance and fairness', 'संतुलन और न्याय'), bi('partnership', 'साझेदारी'), bi('dependence on the other', 'दूसरे पर निर्भरता'), bi('social obligations', 'सामाजिक दायित्व')],
    delivery: bi('A planet here thinks in terms of "we": it delivers through partnership, fairness, negotiation and social grace. It balances, but can depend on the other.', 'यहां ग्रह "हम" में सोचता है: साझेदारी, न्याय, समझौते और सामाजिक शिष्टता से फल देता है। संतुलन करता है, पर दूसरे पर निर्भर हो सकता है।'),
  },
  {
    rashi: 8, ...band(8), phase: 'relation', arc: 'society',
    name: bi('Scorpio', 'वृश्चिक'), title: bi('Death and rebirth', 'मृत्यु और पुनर्जन्म'),
    mind: bi('"Why must I lose this?"', '"मुझे यह क्यों खोना पड़ रहा है?"'),
    soul: bi('"Let me die to the old and be reborn."', '"मुझे पुराने के प्रति मरने और फिर जन्म लेने दो।"'),
    theme: bi('The deepest sign: death and rebirth, depth, the loss of the ego\'s fear, intuition and transformation through emotional and mental struggle.', 'सबसे गहरी राशि: मृत्यु और पुनर्जन्म, गहराई, अहं के भय का अंत, अंतर्ज्ञान, और भावनात्मक व मानसिक संघर्ष से रूपांतरण।'),
    tendencies: [bi('depth and secrecy', 'गहराई और गोपनीयता'), bi('crisis, loss, renewal', 'संकट, हानि, नवीनीकरण'), bi('intuition', 'अंतर्ज्ञान'), bi('emotional and mental struggle', 'भावनात्मक और मानसिक संघर्ष')],
    delivery: bi('A planet here goes deep: it delivers through crisis, research, hidden matters and transformation. Intense and intuitive, it is tested by loss before it renews.', 'यहां ग्रह गहराई में जाता है: संकट, शोध, गुप्त विषयों और रूपांतरण से फल देता है। तीव्र और अंतर्ज्ञानी, नवीनीकरण से पहले हानि से परखा जाता है।'),
  },
  {
    rashi: 9, ...band(9), phase: 'return', arc: 'return',
    name: bi('Sagittarius', 'धनु'), title: bi('The pilgrim of truth', 'सत्य का यात्री'),
    mind: bi('"What is truth?"', '"सत्य क्या है?"'),
    soul: bi('"Let me walk the path of dharma."', '"मुझे धर्म के मार्ग पर चलने दो।"'),
    theme: bi('Dharma and philosophy: a pilgrimage of knowledge, and the pull towards knowledge of Brahman (Brahma-jnana).', 'धर्म और दर्शन: ज्ञान की तीर्थयात्रा, और ब्रह्मज्ञान की ओर खिंचाव।'),
    tendencies: [bi('dharma and faith', 'धर्म और श्रद्धा'), bi('philosophy, teaching', 'दर्शन, शिक्षण'), bi('pilgrimage, long journeys', 'तीर्थ, लंबी यात्राएं'), bi('idealism, preaching', 'आदर्शवाद, उपदेश')],
    delivery: bi('A planet here asks what is true: it delivers through dharma, teaching, faith, travel and higher learning. Idealistic, sometimes preachy.', 'यहां ग्रह पूछता है कि सत्य क्या है: धर्म, शिक्षण, श्रद्धा, यात्रा और उच्च विद्या से फल देता है। आदर्शवादी, कभी-कभी उपदेशक।'),
  },
  {
    rashi: 10, ...band(10), phase: 'return', arc: 'return',
    name: bi('Capricorn', 'मकर'), title: bi('The builder', 'निर्माता'),
    mind: bi('"What must I become?"', '"मुझे क्या बनना है?"'),
    soul: bi('"Let me leave something that lasts."', '"मुझे कुछ स्थायी छोड़ जाने दो।"'),
    theme: bi('Duty and social responsibility: discipline and lasting structure, while the nature softens.', 'कर्तव्य और सामाजिक दायित्व: अनुशासन और स्थायी संरचना, जबकि स्वभाव नरम होता है।'),
    tendencies: [bi('duty and discipline', 'कर्तव्य और अनुशासन'), bi('lasting structure', 'स्थायी संरचना'), bi('social responsibility', 'सामाजिक दायित्व'), bi('the hard edge softens', 'कठोरता नरम होती है')],
    delivery: bi('A planet here asks what must be built: it delivers through duty, discipline, structure and lasting work. Mature and patient; results come late and stay.', 'यहां ग्रह पूछता है कि क्या बनाना है: कर्तव्य, अनुशासन, संरचना और स्थायी कार्य से फल देता है। परिपक्व और धैर्यवान; फल देर से आते हैं और टिकते हैं।'),
  },
  {
    rashi: 11, ...band(11), phase: 'return', arc: 'return',
    name: bi('Aquarius', 'कुंभ'), title: bi('The reformer', 'सुधारक'),
    mind: bi('"How do I change the world?"', '"मैं संसार को कैसे बदलूं?"'),
    soul: bi('"Let me serve beyond myself."', '"मुझे स्वयं से परे सेवा करने दो।"'),
    theme: bi('Collective liberation and innovation: breaking social limits for service, and adaptability.', 'सामूहिक मुक्ति और नवाचार: सेवा के लिए सामाजिक सीमाएं तोड़ना, और अनुकूलनशीलता।'),
    tendencies: [bi('the collective', 'सामूहिकता'), bi('innovation, reform', 'नवाचार, सुधार'), bi('breaks limits for service', 'सेवा के लिए सीमाएं तोड़ता है'), bi('adaptable, can turn detached', 'अनुकूल, विरक्त हो सकता है')],
    delivery: bi('A planet here looks to the collective: it delivers through networks, innovation, causes and service beyond the self. It breaks limits and adapts, and can turn detached.', 'यहां ग्रह सामूहिकता की ओर देखता है: नेटवर्क, नवाचार, उद्देश्यों और स्वयं से परे सेवा से फल देता है। सीमाएं तोड़ता और ढलता है, और विरक्त हो सकता है।'),
  },
  {
    rashi: 12, ...band(12), phase: 'return', arc: 'return',
    name: bi('Pisces', 'मीन'), title: bi('The exit portal', 'मुक्ति का द्वार'),
    mind: bi('"All is one."', '"सब एक है।"'),
    soul: bi('"Let me surrender and go home."', '"मुझे समर्पण करने और घर लौटने दो।"'),
    theme: bi('Surrender and readiness for moksha: compassion, dissolution and the exit portal.', 'समर्पण और मोक्ष की तैयारी: करुणा, विलय और मुक्ति का द्वार।'),
    tendencies: [bi('surrender', 'समर्पण'), bi('compassion', 'करुणा'), bi('dissolution of boundaries', 'सीमाओं का विलय'), bi('readiness for moksha', 'मोक्ष की तैयारी')],
    delivery: bi('A planet here lets go: it delivers through surrender, compassion, retreat, imagination and spiritual seeking. Wise and detached, though weak in the worldly sense.', 'यहां ग्रह छोड़ देता है: समर्पण, करुणा, एकांत, कल्पना और आध्यात्मिक खोज से फल देता है। ज्ञानी और विरक्त, यद्यपि सांसारिक अर्थ में कमजोर।'),
  },
]

export const PHASE_NAME: Record<Phase, Bi> = {
  entry: bi('Entry', 'प्रवेश'),
  growth: bi('Growth', 'विकास'),
  relation: bi('Relation', 'संबंध'),
  return: bi('Return', 'वापसी'),
}

// ── Three arcs of four signs ──

export const ARC_ORDER: ArcId[] = ['childhood', 'society', 'return']

export const ARCS: Record<ArcId, { signs: number[]; name: Bi; word: Bi; text: Bi }> = {
  childhood: {
    signs: [1, 2, 3, 4], name: bi('Childhood: establishing the self', 'बाल्यावस्था: स्व की स्थापना'), word: bi('"main" (I)', '"मैं"'),
    text: bi('Aries to Cancer, 0–28: the self is born, rooted, taught to think and given a home. Everything is about "I".', 'मेष से कर्क, 0–28: स्व का जन्म, जड़ें, सोचना सीखना और घर मिलना। सब कुछ "मैं" के बारे में।'),
  },
  society: {
    signs: [5, 6, 7, 8], name: bi('Society: living with others', 'समाज: दूसरों के साथ जीवन'), word: bi('"hum" (we)', '"हम"'),
    text: bi('Leo to Scorpio, 28–56: the established self meets the world — the hero, the servant, the partner — and is broken open in Scorpio. Life becomes "we".', 'सिंह से वृश्चिक, 28–56: स्थापित स्व संसार से मिलता है — नायक, सेवक, साथी — और वृश्चिक में टूटकर खुलता है। जीवन "हम" बनता है।'),
  },
  return: {
    signs: [9, 10, 11, 12], name: bi('Return: going back to the source', 'वापसी: स्रोत की ओर'), word: bi('"woh" (That, God)', '"वह" (ईश्वर)'),
    text: bi('Sagittarius to Pisces, 56–84: truth, duty that lasts, service to all, and surrender. The road turns towards "That".', 'धनु से मीन, 56–84: सत्य, स्थायी कर्तव्य, सबकी सेवा और समर्पण। रास्ता "वह" की ओर मुड़ता है।'),
  },
}

/** Short significations each planet delivers through the stage of its sign. */
export const PLANET_GIVES: Record<Nine, Bi> = {
  Su: bi('soul, authority, father and self-respect', 'आत्मा, अधिकार, पिता और आत्मसम्मान'),
  Mo: bi('mind, mother, feelings and comfort', 'मन, माता, भावनाएं और सुख'),
  Ma: bi('energy, courage, siblings and land', 'ऊर्जा, साहस, भाई-बहन और भूमि'),
  Me: bi('speech, intellect, trade and learning', 'वाणी, बुद्धि, व्यापार और विद्या'),
  Ju: bi('wisdom, the guru, children and grace', 'ज्ञान, गुरु, संतान और कृपा'),
  Ve: bi('love, the partner, beauty and art', 'प्रेम, जीवनसाथी, सौंदर्य और कला'),
  Sa: bi('duty, time, labour and endurance', 'कर्तव्य, समय, श्रम और धैर्य'),
  Ra: bi('craving, the new and foreign, incomplete memory', 'लालसा, नया और विदेशी, अधूरी स्मृति'),
  Ke: bi('detachment, past mastery and insight', 'वैराग्य, पूर्व की सिद्धि और अंतर्दृष्टि'),
}

// ── Why seven years ──

export const WHY_SEVEN: Bi[] = [
  bi('Shastra holds 84 as the age by which the fullest spiritual unfolding is possible; the Kalapurusha arc runs from birth to 84.', 'शास्त्र 84 वर्ष को वह आयु मानते हैं जिस तक पूर्ण आध्यात्मिक विकास संभव है; कालपुरुष की यात्रा जन्म से 84 तक चलती है।'),
  bi('84 years over 12 signs gives 7 years to each sign.', '84 वर्ष को 12 राशियों में बांटने पर हर राशि को 7 वर्ष मिलते हैं।'),
  bi('Seven is the number of completeness: seven chakras, seven lokas, seven rishis (saptarishi), seven colours, seven swaras (sa re ga ma pa dha ni) and seven visible grahas (Sun to Saturn).', 'सात पूर्णता की संख्या है: सात चक्र, सात लोक, सात ऋषि (सप्तर्षि), सात रंग, सात स्वर (सा रे ग म प ध नि) और सात दृश्य ग्रह (सूर्य से शनि)।'),
  bi('The class cited the Taittiriya Upanishad for this frame; check the exact passage before quoting it.', 'कक्षा ने इस ढांचे के लिए तैत्तिरीय उपनिषद का संदर्भ दिया; उद्धृत करने से पहले मूल अंश जांच लें।'),
]

// ── Principles ──

export const PRINCIPLES: Bi[] = [
  bi('The twelve signs are twelve stages of the mind and emotions, from the birth portal (Aries) to the exit portal (Pisces): the Kalapurusha\'s life read as one journey. Western psychology teaches the same twelve as the Archetypes of Life.', 'बारह राशियां मन और भावनाओं की बारह अवस्थाएं हैं, जन्म के द्वार (मेष) से मुक्ति के द्वार (मीन) तक: कालपुरुष का जीवन एक यात्रा के रूप में। पाश्चात्य मनोविज्ञान इन्हीं बारह को जीवन के आदिरूप (Archetypes of Life) के रूप में पढ़ाता है।'),
  bi('A natal chart should show the movement: birth, growth, transformation, liberation. Read where the planets sit on this road.', 'जन्म कुंडली में यह गति दिखनी चाहिए: जन्म, विकास, रूपांतरण, मुक्ति। देखें कि ग्रह इस रास्ते पर कहां बैठे हैं।'),
  bi('A planet takes on the age of its sign: in Aries it acts like a child — energetic, direct, impatient; in Pisces it acts detached and wise. The same planet delivers its significations through the stage it sits in.', 'ग्रह अपनी राशि की आयु धारण करता है: मेष में वह बच्चे जैसा — ऊर्जावान, सीधा, अधीर; मीन में विरक्त और ज्ञानी। वही ग्रह अपने कारकत्व उस अवस्था से देता है जिसमें वह बैठा है।'),
  bi('The first dasha at birth and the Moon\'s nakshatra hint at the pattern of the life: which lessons arrive first.', 'जन्म के समय की पहली दशा और चंद्र का नक्षत्र जीवन के ढर्रे का संकेत देते हैं: कौन से पाठ पहले आते हैं।'),
  bi('Psychological astrology and Western archetype work use this frame rigorously; in Jyotish it is a teaching lens beside house, lord and dasha, not a replacement for them.', 'मनोवैज्ञानिक ज्योतिष और पाश्चात्य आदिरूप पद्धति इस ढांचे का कठोरता से उपयोग करती हैं; ज्योतिष में यह भाव, स्वामी और दशा के साथ एक शिक्षण दृष्टि है, उनका विकल्प नहीं।'),
  bi('The age band is a mirror: the stage running now is the lesson in front of the person, whatever the lagna.', 'आयु खंड एक दर्पण है: अभी चल रही अवस्था व्यक्ति के सामने का पाठ है, लग्न चाहे जो हो।'),
]

// ── Yogas taught in the same class ──

export const YOGA_GROUP_ORDER: YogaGroupId[] = ['dhana', 'raja', 'neecha', 'viparita', 'lunar', 'special']

export const YOGA_GROUP: Record<YogaGroupId, { title: Bi; intro: Bi; rules: Bi[] }> = {
  dhana: {
    title: bi('Dhan yogas', 'धन योग'),
    intro: bi('Wealth yogas join the Lakshmi houses (1, 5, 9) with the wealth houses (2, 11).', 'धन योग लक्ष्मी स्थानों (1, 5, 9) को धन भावों (2, 11) से जोड़ते हैं।'),
    rules: [
      bi('Lakshmi sthana: the 1st, 5th and 9th houses (trikonas) — grace and merit. Wealth houses: the 2nd (what is held) and the 11th (gains).', 'लक्ष्मी स्थान: 1, 5 और 9वां भाव (त्रिकोण) — कृपा और पुण्य। धन भाव: 2रा (संचित) और 11वां (लाभ)।'),
      bi('A Dhan yoga forms when a lord of 1, 5 or 9 links with a lord of 2 or 11: conjunction, mutual aspect or exchange of signs.', 'धन योग तब बनता है जब 1, 5 या 9 का स्वामी 2 या 11 के स्वामी से जुड़े: युति, परस्पर दृष्टि या राशि परिवर्तन।'),
      bi('The full yoga needs the link both ways — the two lords connected to each other. One lord merely sitting in the other\'s house is a one-sided link and gives a partial result.', 'पूर्ण योग के लिए संबंध दोनों ओर से चाहिए — दोनों स्वामी आपस में जुड़े हों। एक स्वामी का केवल दूसरे के भाव में बैठना एकतरफा संबंध है और आंशिक फल देता है।'),
      bi('Results flow in the dashas of the linked lords; the 2nd and 11th, and D2 and D9, show how much is held.', 'फल जुड़े स्वामियों की दशा में आता है; 2रा और 11वां भाव, तथा D2 और D9 बताते हैं कि कितना टिकता है।'),
    ],
  },
  raja: {
    title: bi('Raja yogas', 'राज योग'),
    intro: bi('Power and status come when the Vishnu houses meet the Lakshmi houses.', 'शक्ति और पद तब आते हैं जब विष्णु स्थान लक्ष्मी स्थानों से मिलते हैं।'),
    rules: [
      bi('Vishnu sthana: the kendras 1, 4, 7, 10 — effort and the structure of life. Lakshmi sthana: the trikonas 1, 5, 9 — grace and fortune.', 'विष्णु स्थान: केंद्र 1, 4, 7, 10 — प्रयास और जीवन की संरचना। लक्ष्मी स्थान: त्रिकोण 1, 5, 9 — कृपा और भाग्य।'),
      bi('A Raja yoga forms when a kendra lord and a trikona lord join, aspect each other or exchange signs.', 'राज योग तब बनता है जब केंद्रेश और त्रिकोणेश युति करें, परस्पर देखें या राशि परिवर्तन करें।'),
      bi('A planet that lords both a kendra and a trikona (yogakaraka) is a Raja yoga by itself. The lagna lord is both, so its links add weight.', 'जो ग्रह केंद्र और त्रिकोण दोनों का स्वामी हो (योगकारक) वह स्वयं राज योग है। लग्नेश दोनों है, इसलिए उसके संबंध भार बढ़ाते हैं।'),
      bi('Rahu and Ketu give Raja yoga by three principles: (1) in a trikona, joined with a kendra lord; (2) in a kendra, joined with a trikona lord; (3) outside both, but joined with a kendra lord and a trikona lord together.', 'राहु और केतु तीन सिद्धांतों से राज योग देते हैं: (1) त्रिकोण में, केंद्रेश के साथ; (2) केंद्र में, त्रिकोणेश के साथ; (3) दोनों से बाहर, पर केंद्रेश और त्रिकोणेश दोनों के साथ।'),
      bi('Raja Bhanga and affliction reduce it; read the dasha and D10 before promising a position.', 'राजभंग और पीड़ा इसे घटाते हैं; पद का वादा करने से पहले दशा और D10 पढ़ें।'),
    ],
  },
  neecha: {
    title: bi('Neech Bhang', 'नीचभंग'),
    intro: bi('When debilitation is cancelled, early struggle turns into later strength.', 'जब नीचता भंग होती है, आरंभिक संघर्ष बाद में बल बनता है।'),
    rules: [
      bi('The lord of the sign the planet is debilitated in sits in a kendra from the lagna or the Moon.', 'जिस राशि में ग्रह नीच है उसका स्वामी लग्न या चंद्र से केंद्र में हो।'),
      bi('The lord of the planet\'s exaltation sign sits in a kendra from the lagna or the Moon.', 'ग्रह की उच्च राशि का स्वामी लग्न या चंद्र से केंद्र में हो।'),
      bi('The planet that is exalted in that sign sits in a kendra from the lagna or the Moon.', 'उस राशि में उच्च होने वाला ग्रह लग्न या चंद्र से केंद्र में हो।'),
      bi('The debilitated planet is joined or aspected by its dispositor, or exchanges signs with it.', 'नीच ग्रह अपने राशि स्वामी के साथ हो, उससे दृष्ट हो, या उससे राशि परिवर्तन करे।'),
      bi('Exaltation or own sign in the navamsha (D9) strengthens the planet over the life.', 'नवांश (D9) में उच्च या स्वराशि होना जीवन भर ग्रह को बल देता है।'),
      bi('Cancellation gives rise after difficulty; it is not an automatic Raja yoga. The more rules met, the stronger the rise.', 'भंग कठिनाई के बाद उन्नति देता है; यह स्वतः राज योग नहीं। जितने अधिक नियम पूरे, उतनी प्रबल उन्नति।'),
    ],
  },
  viparita: {
    title: bi('Vipreet Raja yogas', 'विपरीत राज योग'),
    intro: bi('Rise through reversal: the lords of the dusthanas 6, 8 and 12 placed in dusthanas.', 'उलटफेर से उन्नति: दुःस्थान 6, 8 और 12 के स्वामी दुःस्थानों में।'),
    rules: [
      bi('Harsha: the 6th lord in the 6th, 8th or 12th — victory over enemies, health that returns.', 'हर्ष: षष्ठेश 6, 8 या 12 में — शत्रुओं पर विजय, लौटता स्वास्थ्य।'),
      bi('Sarala: the 8th lord in the 6th, 8th or 12th — fearlessness, longevity, surviving crises.', 'सरल: अष्टमेश 6, 8 या 12 में — निर्भयता, दीर्घायु, संकटों से पार।'),
      bi('Vimala: the 12th lord in the 6th, 8th or 12th — frugality, independence, a clean conscience.', 'विमल: द्वादशेश 6, 8 या 12 में — मितव्ययिता, स्वतंत्रता, निर्मल अंतःकरण।'),
      bi('The logic: a trouble-house lord in another trouble house damages trouble itself. If the lord also joins kendra or trikona lords, or is badly afflicted, the yoga mixes.', 'तर्क: एक दुःस्थान का स्वामी दूसरे दुःस्थान में स्वयं कष्ट को ही नष्ट करता है। यदि वह केंद्रेश या त्रिकोणेश से भी जुड़े, या बुरी तरह पीड़ित हो, तो योग मिश्रित होता है।'),
      bi('Results usually arrive after a setback: gain through another\'s loss, or a crisis turned around.', 'फल प्रायः किसी झटके के बाद आते हैं: दूसरे की हानि से लाभ, या पलटा हुआ संकट।'),
    ],
  },
  lunar: {
    title: bi('Moon yogas', 'चंद्र योग'),
    intro: bi('The Moon is the mind; its neighbours decide whether it feels supported or alone.', 'चंद्र मन है; उसके पड़ोसी तय करते हैं कि वह सहारा पाता है या अकेला है।'),
    rules: [
      bi('Gajakesari: Jupiter in a kendra (1, 4, 7, 10) from the Moon — wisdom, protection, reputation; weaker if either is debilitated or afflicted.', 'गजकेसरी: चंद्र से केंद्र (1, 4, 7, 10) में गुरु — ज्ञान, रक्षा, प्रतिष्ठा; दोनों में से कोई नीच या पीड़ित हो तो कमजोर।'),
      bi('Sunapha: a planet other than the Sun and the nodes in the 2nd from the Moon — self-earned wealth, a resourceful mind.', 'सुनफा: सूर्य और राहु-केतु के अतिरिक्त कोई ग्रह चंद्र से 2रे में — स्वअर्जित धन, साधन संपन्न मन।'),
      bi('Anapha: such a planet in the 12th from the Moon — health, poise, a generous nature.', 'अनफा: ऐसा ग्रह चंद्र से 12वें में — स्वास्थ्य, संतुलन, उदार स्वभाव।'),
      bi('Durudhara: planets both in the 2nd and the 12th from the Moon — comfort, support, many resources.', 'दुरुधरा: चंद्र से 2रे और 12वें दोनों में ग्रह — सुख, सहारा, अनेक साधन।'),
      bi('Kemadruma: no planet (Sun and nodes excluded) in the 2nd or 12th from the Moon — a lonely, struggling mind; cancelled by planets in kendras from the Moon or the lagna, or a strong Moon.', 'केमद्रुम: चंद्र से 2रे या 12वें में कोई ग्रह नहीं (सूर्य और राहु-केतु छोड़कर) — अकेला, संघर्षरत मन; चंद्र या लग्न से केंद्र में ग्रह, या बलवान चंद्र इसे भंग करते हैं।'),
      bi('Amala: a natural benefic in the 10th from the Moon or the lagna — a clean name and good conduct.', 'अमला: चंद्र या लग्न से 10वें में नैसर्गिक शुभ ग्रह — निर्मल यश और सदाचार।'),
      bi('Shakata: the Moon in the 6th, 8th or 12th from Jupiter — fortune rises and falls like a cart wheel; eased when the Moon is in a kendra from the lagna.', 'शकट: गुरु से 6, 8 या 12वें में चंद्र — भाग्य गाड़ी के पहिए की तरह ऊपर-नीचे; लग्न से केंद्र में चंद्र हो तो शमन।'),
      bi('Adhi (Chandra Adhi): benefics (Mercury, Jupiter, Venus) in the 6th, 7th and 8th from the Moon — leadership, comfort, a respected position.', 'अधि (चंद्र अधि): चंद्र से 6, 7 और 8वें में शुभ ग्रह (बुध, गुरु, शुक्र) — नेतृत्व, सुख, सम्मानित पद।'),
    ],
  },
  special: {
    title: bi('Other classical yogas', 'अन्य शास्त्रीय योग'),
    intro: bi('Mahapurusha yogas, sign exchanges and the other named combinations the chart carries.', 'महापुरुष योग, राशि परिवर्तन और कुंडली के अन्य नामित योग।'),
    rules: [
      bi('Pancha Mahapurusha: Mars, Mercury, Jupiter, Venus or Saturn in its own or exaltation sign in a kendra.', 'पंच महापुरुष: मंगल, बुध, गुरु, शुक्र या शनि केंद्र में स्वराशि या उच्च राशि में।'),
      bi('Parivartana: two lords in each other\'s signs bind both houses together; read which houses meet.', 'परिवर्तन: दो स्वामी एक-दूसरे की राशि में दोनों भावों को बांधते हैं; देखें कौन से भाव मिलते हैं।'),
      bi('A yoga is a promise. Whether and when it gives fruit is read from dasha, transit and the divisional charts.', 'योग एक वचन है। वह फल देगा या नहीं, और कब, यह दशा, गोचर और वर्ग कुंडलियों से पढ़ा जाता है।'),
    ],
  },
}

export const YOGA_GENERAL: Bi[] = [
  bi('Learn each yoga as a rule on lords and houses, then check it in the chart yourself; the cards below are what the engine detects.', 'हर योग को स्वामियों और भावों के नियम के रूप में सीखें, फिर कुंडली में स्वयं जांचें; नीचे के कार्ड वे हैं जो इंजन पहचानता है।'),
  bi('A link means conjunction, mutual aspect or exchange; one lord merely sitting in the other\'s house is a one-sided link.', 'संबंध का अर्थ है युति, परस्पर दृष्टि या परिवर्तन; एक स्वामी का केवल दूसरे के भाव में बैठना एकतरफा संबंध है।'),
  bi('Yogas are common. Fruition (phalita) depends on the dasha of the planets that form them and on their strength in the divisional charts.', 'योग आम हैं। फलित इस पर निर्भर है कि योग बनाने वाले ग्रहों की दशा कब है और वर्ग कुंडलियों में उनका बल कैसा है।'),
  bi('A bridge between the two halves of the class, offered as a lens rather than a classical rule: read the yoga\'s planets through their life stage too — the same yoga in Aries tends to arrive raw and early, in Capricorn late and lasting.', 'कक्षा के दोनों भागों के बीच एक सेतु, शास्त्रीय नियम नहीं बल्कि दृष्टि के रूप में: योग के ग्रहों को उनकी जीवन अवस्था से भी पढ़ें — वही योग मेष में कच्चा और जल्दी, मकर में देर से और स्थायी आता है।'),
]

// ── Caveats and the anonymised case ──

export const CAVEATS: Bi[] = [
  bi('This lab is built from shrutva — class teaching heard and noted. Practise it on many charts before relying on it.', 'यह लैब श्रुत्व से बनी है — कक्षा में सुनी और लिखी शिक्षा। इस पर भरोसा करने से पहले कई कुंडलियों पर अभ्यास करें।'),
  bi('The stages are a lens, not a verdict: do not tell a person what they "are" from one sign.', 'अवस्थाएं एक दृष्टि हैं, निर्णय नहीं: एक राशि से किसी को यह न बताएं कि वह "क्या है"।'),
  bi('Ages are approximate bands. Individual development varies, and dasha timing overrides the clock.', 'आयु अनुमानित खंड हैं। हर व्यक्ति का विकास अलग होता है, और दशा का समय घड़ी से ऊपर है।'),
  bi('Yogas are common; almost every chart has several. Phalita needs the dasha and support in the divisional charts.', 'योग आम हैं; लगभग हर कुंडली में कई होते हैं। फलित के लिए दशा और वर्ग कुंडलियों का समर्थन चाहिए।'),
  bi('Cases are anonymised: no names or birth details are kept.', 'केस गुमनाम हैं: कोई नाम या जन्म विवरण नहीं रखा गया।'),
]

export const CASE_FATHER_DEBT: { title: Bi; text: Bi } = {
  title: bi('Class case (anonymised): the father\'s debt', 'कक्षा का केस (गुमनाम): पिता का ऋण'),
  text: bi('A chart with a father\'s-debt theme was read through the stages: the sign of the planets showing the debt, and the age band of that sign, pointed to the years when the family burden became the person\'s own work. The lesson taught was to read the stage before the event, and to treat it as a lesson rather than a sentence.', 'पिता के ऋण वाली एक कुंडली अवस्थाओं से पढ़ी गई: ऋण दिखाने वाले ग्रहों की राशि, और उस राशि का आयु खंड, उन वर्षों की ओर संकेत करते थे जब पारिवारिक भार व्यक्ति का अपना कर्म बना। सिखाया गया पाठ यह था कि घटना से पहले अवस्था पढ़ें, और उसे दंड नहीं, पाठ मानें।'),
}

export const PRACTICE: Bi[] = [
  bi('Mark the current age band and read its mind and soul statements against the person\'s present questions.', 'वर्तमान आयु खंड चिह्नित करें और उसके मन व आत्मा के कथनों को व्यक्ति के अभी के प्रश्नों से मिलाएं।'),
  bi('See which planets sit in that sign and in the lagna sign: they show what the stage is working with.', 'देखें कि उस राशि में और लग्न राशि में कौन से ग्रह हैं: वे बताते हैं कि अवस्था किससे काम कर रही है।'),
  bi('Read each planet\'s significations through its sign\'s stage: Saturn in Aries learns duty the way a child learns patience; Mars in Pisces fights for surrender.', 'हर ग्रह के कारकत्व उसकी राशि की अवस्था से पढ़ें: मेष का शनि कर्तव्य वैसे सीखता है जैसे बच्चा धैर्य; मीन का मंगल समर्पण के लिए लड़ता है।'),
  bi('Note where the planets cluster across the three arcs: self ("main"), society ("hum"), return ("woh").', 'देखें कि ग्रह तीन चापों में कहां इकट्ठे हैं: स्व ("मैं"), समाज ("हम"), वापसी ("वह")।'),
  bi('Add the birth dasha and the Moon\'s nakshatra for the opening pattern, then confirm everything with dasha timing.', 'आरंभिक ढर्रे के लिए जन्म दशा और चंद्र नक्षत्र जोड़ें, फिर सब कुछ दशा के समय से पुष्ट करें।'),
  bi('Read the yogas in the same sitting: find the lords, check that the links run both ways, then ask which dasha delivers them.', 'योग उसी बैठक में पढ़ें: स्वामी खोजें, जांचें कि संबंध दोनों ओर हैं, फिर पूछें कि कौन सी दशा उन्हें देती है।'),
]
