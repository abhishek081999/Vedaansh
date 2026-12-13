// ─────────────────────────────────────────────────────────────
//  src/lib/engine/marriageLab/notesLibrary.ts
//  Marriage Lab notes library: every marriage class teaching in one
//  place — mind maps, reference tables, lists, the anonymised cases
//  and the homework (including Ashtakoot / match-making). Built from
//  the knowledge tables so notes and analysis never drift apart; every
//  NOTES set lands in exactly one library section (tested). Pure.
//  Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { NoteBlock } from '@/lib/engine/medicalLab/notesLibrary'
import {
  CASES, EIGHT_MARRIAGES, HOMEWORK, MARRIAGE_TYPE, MATURITY, MOON_COMBO, MOON_STAGES, NOTES, RIN_KIND, SEVENTH_QUAD,
  TYPE_ORDER, VJ_QUAD, VJ_RAHU, bi, type Bi, type RinKind,
} from '@/lib/engine/marriageLab/knowledge'
import {
  CASES_MORE, ELEMENT_OF, HOMEWORK_MORE, LAYERS, MARRIAGE_HOUSES, MARS_ELEMENT, MARS_VENUS, MARS_WITH, NOTES_MORE, REL_TYPES, RITUALS,
  SAPTAPADI, SEVENTH_TENDENCY, YAMA_QUALITIES, type Layer,
} from '@/lib/engine/marriageLab/knowledgeMore'
import { CASES_BOND, ENERGY, ENERGY_ORDER, HOMEWORK_BOND, NOTES_BOND, SATURN_PHASES, SUPPORT, THREADS } from '@/lib/engine/marriageLab/knowledgeBond'
import {
  ASHTAKOOT_BAND, CASES_MILAN, HOMEWORK_MILAN, KOOTA, KOOTA_ORDER, MATCH_HOUSES, MATCH_STAGES, NOTES_MILAN,
  SEVENTH_LORD_MATCH, VARNA_BY_RASHI,
} from '@/lib/engine/marriageLab/knowledgeMilan'

export type { NoteBlock }
export interface LibrarySection { id: string; title: string; intro: string; blocks: NoteBlock[] }

/** What the library needs from the lab context. */
export interface LibCtx {
  t: (x: Bi) => string
  gName: (id: string) => string
  ord: (n: number) => string
}

/** NOTES sets, by library section. Every NOTES id must appear here once (tested). */
export const LIBRARY_NOTES: Record<string, string[]> = {
  foundation: ['what', 'sukh'],
  promise: ['promise'],
  alone: ['alone'],
  exam: ['exam'],
  rin: ['rin'],
  venus: ['venus'],
  jupiter: ['jupiter'],
  moon: ['moon'],
  saturnMoon: ['saturnMoon'],
  unmarried: ['unmarried'],
  abuse: ['abuse'],
  mars: ['mars', 'marsWoman'],
  marsCombos: ['marsCombos', 'marsSaturn'],
  houses: ['eightHouses', 'mangalya'],
  layers: ['layers'],
  shastra: ['shastra'],
  bphs: ['bphs'],
  relTypes: ['relTypes'],
  roots: ['roots', 'energyFirst'],
  stability: ['stability'],
  collapse: ['collapse'],
  saturnCycle: ['saturnCycle'],
  secondMarriage: ['secondMarriage'],
  ashtakootIntro: ['ashtakootIntro'],
  kootPsychology: ['kootPsychology'],
  ganaBhakootNadi: ['ganaBhakootNadi'],
  beyondAshtakoot: ['beyondAshtakoot'],
  affairsAndSecond: ['affairsAndSecond'],
  matchPractice: ['matchPractice'],
  timing: ['timing'],
  children: ['children'],
  method: ['method', 'ahead'],
}

/** Every class-notes set, first through fourth series. */
export const ALL_NOTES = [...NOTES, ...NOTES_MORE, ...NOTES_BOND, ...NOTES_MILAN]
const NINE_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const
const LAYER_ORDER: Layer[] = ['inner', 'manifest', 'binding']

const RIN_ORDER: RinKind[] = ['service', 'transformation', 'loss', 'node', 'guru', 'children', 'partner']

export function buildMarriageLibrary(c: LibCtx): LibrarySection[] {
  const t = (x: Bi) => c.t(x)
  const h = (en: string, hi: string) => c.t(bi(en, hi))
  const noteLists = (id: string): NoteBlock[] => (LIBRARY_NOTES[id] ?? []).flatMap((nid) => {
    const s = ALL_NOTES.find((x) => x.id === nid)
    return s ? [{ kind: 'list' as const, title: t(s.title), items: s.items.map(t) }] : []
  })
  const sections: LibrarySection[] = []
  const add = (id: string, title: Bi, intro: Bi, blocks: NoteBlock[]) => sections.push({ id, title: t(title), intro: t(intro), blocks })

  add('foundation', bi('What marriage is', 'विवाह क्या है'), bi('Karma bond, the journey from "I" to "we", the grihastha ashrama, and why marriage gives experience rather than sukh.', 'कर्म बंधन, "मैं" से "हम" की यात्रा, गृहस्थ आश्रम, और विवाह सुख के बजाय अनुभव क्यों देता है।'), [
    { kind: 'mindmap', title: h('Marriage', 'विवाह'), root: h('Marriage', 'विवाह'), branches: [
      { label: h('Karma bond', 'कर्म बंधन'), items: [h('two karmas tied', 'दो कर्म बंधे'), h('the gathbandhan knot', 'गठबंधन की गांठ'), h('soul partner', 'आत्मिक साथी')] },
      { label: h('"I" to "we"', '"मैं" से "हम"'), items: [h('milestones, no destination', 'पड़ाव, मंजिल नहीं'), h('if it stops — trouble', 'रुकी तो परेशानी'), h('ego dissolves', 'अहंकार घुलता')] },
      { label: h('Grihastha exam', 'गृहस्थ परीक्षा'), items: [h('base of the other ashramas', 'बाकी आश्रमों का आधार'), h('maturity, not punishment', 'परिपक्वता, दंड नहीं'), h('nearly everyone enters', 'लगभग सब प्रवेश करते')] },
      { label: h('Lagna and the 7th', 'लग्न और सातवां'), items: [h('the soul and its mirror', 'आत्मा और उसका दर्पण'), h('4th, 2nd, 8th, 5th also read', 'चौथा, दूसरा, आठवां, पांचवां भी')] },
    ] },
    ...noteLists('foundation'),
  ])

  add('promise', bi('Promise before event', 'घटना से पहले वचन'), bi('Is marriage in the destiny at all? Combinations, their modern relevance, and why the same yoga gives different lives.', 'क्या भाग्य में विवाह है भी? योग, उनकी आज की प्रासंगिकता, और एक ही योग अलग जीवन क्यों देता है।'), [
    { kind: 'table', title: h('The order of reading', 'पढ़ने का क्रम'), head: [h('Step', 'चरण'), h('What to see', 'क्या देखें')], rows: [
      [h('1. Promise', '1. वचन'), h('benefic planets and houses tied to marriage in D1 and D9; 7th sarvashtakavarga 25+', 'D1 और नवांश में विवाह से जुड़े शुभ ग्रह और भाव; सातवें का सर्वाष्टक 25+')],
      [h('2. Why', '2. क्यों'), h('loneliness ending, desire, duty, pressure, or a debt', 'अकेलेपन का अंत, इच्छा, कर्तव्य, दबाव, या ऋण')],
      [h('3. Prominent planet', '3. प्रमुख ग्रह'), h('confirm it in D1, D9, dasha, SAV and the 7th lord\'s BAV', 'D1, नवांश, दशा, सर्वाष्टक और सप्तमेश के भिन्नाष्टक में पुष्टि')],
      [h('4. Event', '4. घटना'), h('dasha of that planet, the house of the year, double transit', 'उस ग्रह की दशा, वर्ष का भाव, दोहरा गोचर')],
      [h('5. Month and day', '5. महीना और दिन'), h('finer degrees, then the Moon', 'बारीक अंश, फिर चंद्र')],
    ] },
    ...noteLists('promise'),
  ])

  add('alone', bi('The soul\'s time alone', 'आत्मा का अकेलापन'), bi('Marriage comes when the soul\'s time of living alone ends — and how to find that time in a chart.', 'विवाह तब आता है जब आत्मा का अकेले रहने का समय खत्म होता है — और उसे कुंडली में कैसे खोजें।'), noteLists('alone'))

  add('exam', bi('The grihastha exam', 'गृहस्थ की परीक्षा'), bi('Readiness, passing and failing, and the traps of ego and fear.', 'तैयारी, पास और फेल, और अहंकार व डर के जाल।'), [
    { kind: 'mindmap', title: h('The flow', 'प्रवाह'), root: h('Soul ready — done living alone', 'आत्मा तैयार — अकेलापन पूरा'), branches: [
      { label: h('Marriage', 'विवाह'), items: [h('karma bond begins', 'कर्म बंधन शुरू'), h('the exam begins the same day', 'उसी दिन परीक्षा शुरू')] },
      { label: h('Pass', 'पास'), items: [h('cooperation, coordination, communication improve', 'सहयोग, तालमेल, संवाद बेहतर'), h('honesty, kindness, viveka', 'ईमानदारी, दया, विवेक'), h('debt cleared by completing', 'पूरा करके ऋण उतरता')] },
      { label: h('Fail', 'फेल'), items: [h('toxic, separation', 'विषाक्त, अलगाव'), h('spiritual ego, fear, compromise addiction', 'आध्यात्मिक अहंकार, डर, समझौते की लत'), h('debt cleared by suffering', 'कष्ट से ऋण उतरता')] },
    ] },
    ...noteLists('exam'),
  ])

  add('rin', bi('Karma bond and debt', 'कर्म बंधन और ऋण'), bi('Every marriage is a bond; some are a debt. How a debt shows, how it ends, and why remedies fail there.', 'हर विवाह बंधन है; कुछ ऋण हैं। ऋण कैसे दिखता है, कैसे खत्म होता है, और वहां उपाय क्यों विफल होते हैं।'), [
    ...noteLists('rin'),
    { kind: 'table', title: h('Kinds of debt the lab marks', 'लैब जिन ऋणों को चिह्नित करती है'), head: [h('Kind', 'प्रकार')], rows: RIN_ORDER.map((k) => [t(RIN_KIND[k])]) },
    { kind: 'callout', tone: 'warn', title: h('Remedies', 'उपाय'), text: h('If a debt is confirmed, no remedy works for that relationship. Guide towards acceptance, Mahadev\'s shelter and bhakti; counsel, do not prescribe.', 'ऋण पक्का हो तो उस रिश्ते के लिए कोई उपाय काम नहीं करता। स्वीकार्यता, महादेव की शरण और भक्ति की ओर ले जाएं; परामर्श दें, नुस्खा नहीं।') },
  ])

  add('venus', bi('Venus in marriage', 'विवाह में शुक्र'), bi('Read only after marriage: Venus gives experiences, not sukh.', 'केवल विवाह के बाद पढ़ें: शुक्र अनुभव देता है, सुख नहीं।'), [
    { kind: 'mindmap', title: h('Venus after marriage', 'विवाह के बाद शुक्र'), root: h('Experiences', 'अनुभव'), branches: [
      { label: h('Physical', 'शारीरिक'), items: [h('touch, closeness', 'स्पर्श, निकटता'), h('excitement → restlessness', 'उत्साह → बेचैनी')] },
      { label: h('Emotional', 'भावनात्मक'), items: [h('satisfaction → boredom', 'संतोष → ऊब'), h('protection → suffocation', 'सुरक्षा → घुटन')] },
      { label: h('Ego, identity, expectations', 'अहं, पहचान, अपेक्षाएं'), items: [h('the list of expectations', 'अपेक्षाओं की सूची'), h('dependency style', 'निर्भरता का ढंग'), h('incompleteness exposed', 'अपूर्णता उजागर')] },
    ] },
    ...noteLists('venus'),
  ])

  add('jupiter', bi('Venus and Jupiter', 'शुक्र और गुरु'), bi('Venus starts the marriage; Jupiter makes it meaningful. The four combinations and the Rahu overlay.', 'शुक्र विवाह शुरू करता है; गुरु उसे सार्थक बनाता है। चार संयोजन और राहु का प्रभाव।'), [
    ...noteLists('jupiter'),
    { kind: 'table', title: h('Venus × Jupiter', 'शुक्र × गुरु'), head: [h('Combination', 'संयोजन'), h('The marriage', 'विवाह')], rows: Object.values(VJ_QUAD).map((q) => [t(q.name), t(q.text)]) },
    { kind: 'callout', tone: 'warn', title: t(VJ_RAHU.title), text: `${t(VJ_RAHU.text)} ${t(VJ_RAHU.remedy)}` },
    { kind: 'table', title: h('The five marriage energies', 'विवाह की पांच ऊर्जाएं'), head: [h('Energy', 'ऊर्जा'), h('Core', 'मूल'), h('Watch', 'सावधानी')], rows: TYPE_ORDER.map((id) => [t(MARRIAGE_TYPE[id].name), t(MARRIAGE_TYPE[id].core), t(MARRIAGE_TYPE[id].watch)]) },
  ])

  add('moon', bi('The Moon in marriage', 'विवाह में चंद्र'), bi('The mirror of emotional insecurity, the self-sufficient Moon, and its three stages.', 'भावनात्मक असुरक्षा का दर्पण, आत्मनिर्भर चंद्र, और उसकी तीन अवस्थाएं।'), [
    ...noteLists('moon'),
    { kind: 'table', title: h('Self-sufficient Moon with…', 'आत्मनिर्भर चंद्र और…'), head: [h('Combination', 'संयोजन'), h('Result', 'परिणाम')], rows: MOON_COMBO.map((m) => [t(m.when), t(m.result)]) },
    { kind: 'table', title: h('Three stages of a self-sufficient Moon', 'आत्मनिर्भर चंद्र की तीन अवस्थाएं'), head: [h('Stage', 'अवस्था'), h('In marriage', 'विवाह में')], rows: MOON_STAGES.map((m) => [t(m.name), t(m.text)]) },
  ])

  add('saturnMoon', bi('Saturn and the Moon', 'शनि और चंद्र'), bi('When Saturn steadies the Moon and when it presses it; love that comes late.', 'शनि कब चंद्र को स्थिर करता है और कब दबाता है; देर से आने वाला प्रेम।'), noteLists('saturnMoon'))

  add('unmarried', bi('When marriage may not come', 'जब विवाह न आए'), bi('The 7th without struggle or attachment, Jupiter-Ketu, the self-sufficient Moon, the loud 5th.', 'संघर्ष या आसक्ति के बिना सातवां, गुरु-केतु, आत्मनिर्भर चंद्र, मुखर पांचवां।'), [
    ...noteLists('unmarried'),
    { kind: 'table', title: h('The 7th: struggle × attachment', 'सातवां: संघर्ष × आसक्ति'), head: [h('State', 'अवस्था'), h('Marriage', 'विवाह')], rows: Object.values(SEVENTH_QUAD).map((q) => [t(q.name), t(q.text)]) },
  ])

  add('abuse', bi('Abuse, speech and the hidden', 'दुर्व्यवहार, वाणी और छिपी बातें'), bi('Mars for abuse, Mercury for words, Ketu in the mangalya for what is hidden, and identity marriages.', 'दुर्व्यवहार के लिए मंगल, शब्दों के लिए बुध, छिपी बात के लिए मांगल्य में केतु, और पहचान के लिए विवाह।'), noteLists('abuse'))

  add('mars', bi('Mars in marriage', 'विवाह में मंगल'), bi('Mars gives the fire, not the love: sexual chemistry, how conflict runs, and the power equation — and what it means in a man\'s chart and a woman\'s.', 'मंगल आग देता है, प्रेम नहीं: यौन रसायन, टकराव का ढंग, और शक्ति का समीकरण — और पुरुष व स्त्री की कुंडली में उसका अर्थ।'), [
    { kind: 'mindmap', title: h('What Mars brings out', 'मंगल क्या निकालता है'), root: h('Mars in marriage', 'विवाह में मंगल'), branches: [
      { label: h('Fire', 'आग'), items: [h('sexual chemistry', 'यौन रसायन'), h('a wedding in a rush of passion', 'जोश में शादी'), h('stability (Bhumi-putra)', 'स्थिरता (भूमि पुत्र)')] },
      { label: h('Conflict', 'टकराव'), items: [h('emotional explosions', 'भावनात्मक विस्फोट'), h('verbal wars', 'शब्दों के युद्ध'), h('pressed anger', 'दबा गुस्सा')] },
      { label: h('Power', 'शक्ति'), items: [h('who leads, who reacts', 'कौन नेतृत्व, कौन प्रतिक्रिया'), h('"I am right" on both sides', 'दोनों ओर "मैं सही"'), h('transformation', 'रूपांतरण')] },
      { label: h('Not alone', 'अकेला नहीं'), items: [h('needs Venus, Jupiter, dasha, the 7th', 'शुक्र, गुरु, दशा, सातवां चाहिए'), h('breaks opportunities, not marriages', 'विवाह नहीं, अवसर तोड़ता')] },
    ] },
    ...noteLists('mars'),
    { kind: 'table', title: h('Mars by element', 'तत्व के अनुसार मंगल'), head: [h('Element', 'तत्व'), h('Signs', 'राशियां'), h('In a quarrel', 'झगड़े में')], rows: (['fire', 'earth', 'air', 'water'] as const).map((e) => [t(MARS_ELEMENT[e].name), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((x) => ELEMENT_OF(x) === e).join(', '), t(MARS_ELEMENT[e].text)]) },
    { kind: 'table', title: h('Mars × Venus', 'मंगल × शुक्र'), head: [h('Mars · Venus', 'मंगल · शुक्र'), h('The marriage', 'विवाह')], rows: Object.entries(MARS_VENUS).map(([k, v]) => [`${h(k.startsWith('strong') ? 'strong' : 'weak', k.startsWith('strong') ? 'बली' : 'दुर्बल')} · ${h(k.endsWith('strong') ? 'strong' : 'weak', k.endsWith('strong') ? 'बली' : 'दुर्बल')} — ${t(v.name)}`, t(v.text)]) },
  ])

  add('marsCombos', bi('Mars with the other planets', 'मंगल और अन्य ग्रह'), bi('Mars with Saturn, Rahu, the Moon, Venus, Ketu, Mercury, the Sun and Jupiter — and Mars and Saturn as fire and brick.', 'मंगल के साथ शनि, राहु, चंद्र, शुक्र, केतु, बुध, सूर्य और गुरु — और आग व ईंट के रूप में मंगल-शनि।'), [
    { kind: 'table', title: h('Mars with…', 'मंगल के साथ…'), head: [h('Planet', 'ग्रह'), h('In marriage', 'विवाह में')], rows: NINE_ORDER.filter((id) => MARS_WITH[id]).map((id) => [c.gName(id), t(MARS_WITH[id]!)]) },
    { kind: 'mindmap', title: h('Fire and brick', 'आग और ईंट'), root: h('Mars + Saturn', 'मंगल + शनि'), branches: [
      { label: h('Mars', 'मंगल'), items: [h('speed', 'गति'), h('action', 'कर्म'), h('ego and self-respect', 'अहं और आत्मसम्मान'), h('"say yes now"', '"अभी हां बोल"')] },
      { label: h('Saturn', 'शनि'), items: [h('direction', 'दिशा'), h('patience', 'धैर्य'), h('responsibilities', 'जिम्मेदारियां'), h('"wait a while"', '"थोड़ा रुक"')] },
      { label: h('Balanced', 'संतुलित'), items: [h('a marathon runner', 'मैराथन धावक'), h('struggles, but it holds', 'संघर्ष, पर टिकता')] },
      { label: h('Imbalanced', 'असंतुलित'), items: [h('issues for years', 'वर्षों तक समस्याएं'), h('breaks in weeks', 'हफ्तों में टूटता')] },
    ] },
    ...noteLists('marsCombos'),
  ])

  add('houses', bi('The eight houses of marriage', 'विवाह के आठ भाव'), bi('The 7th is not enough: eight houses run the relationship system and the 11th gives the timing. The 8th as mangalya.', 'सातवां पर्याप्त नहीं: आठ भाव रिश्तों का तंत्र चलाते हैं और ग्यारहवां समय देता है। मांगल्य के रूप में आठवां।'), [
    { kind: 'table', title: h('Houses in the relationship system', 'रिश्तों के तंत्र में भाव'), head: [h('House', 'भाव'), h('What it holds', 'क्या संभालता है')], rows: MARRIAGE_HOUSES.map((x) => [c.ord(x.house), t(x.role)]) },
    ...noteLists('houses'),
  ])

  add('layers', bi('The activation cycle', 'सक्रियता का चक्र'), bi('Inner readiness, manifestation and binding; the dasha lord at the wedding; why a marriage dasha can pass with no wedding.', 'भीतरी तैयारी, प्रकट होना और बंधन; शादी के समय का दशा स्वामी; विवाह की दशा बिना शादी के क्यों निकल सकती है।'), [
    { kind: 'table', title: h('Three layers', 'तीन परतें'), head: [h('Layer', 'परत'), h('What activates', 'क्या सक्रिय होता है')], rows: LAYER_ORDER.map((l) => [t(LAYERS[l].name), t(LAYERS[l].text)]) },
    ...noteLists('layers'),
  ])

  add('shastra', bi('Marriage in the shastras', 'शास्त्रों में विवाह'), bi('Why marriage, the debts, sapinda and gotra, the qualities sought in a groom, and every step of the wedding samskara.', 'विवाह क्यों, ऋण, सपिंड और गोत्र, वर में देखे जाने वाले गुण, और विवाह संस्कार का हर चरण।'), [
    ...noteLists('shastra'),
    { kind: 'table', title: h('Yama\'s seven qualities in a groom', 'वर में यम के सात गुण'), head: [h('Quality', 'गुण'), h('Meaning', 'अर्थ')], rows: YAMA_QUALITIES.map((x) => [t(x.name), t(x.text)]) },
    { kind: 'table', title: h('The wedding samskara, in order', 'विवाह संस्कार, क्रम से'), head: [h('Rite', 'संस्कार'), h('What happens', 'क्या होता है')], rows: RITUALS.map((x) => [t(x.name), t(x.text)]) },
    { kind: 'table', title: h('The seven steps', 'सात फेरे'), head: [h('Step', 'फेरा'), h('Vow of', 'किसका वचन'), h('For', 'किसके लिए')], rows: SAPTAPADI.map((x, i) => [String(i + 1), t(x.side), t(x.vow)]) },
  ])

  add('bphs', bi('Parashara on the 7th, decoded', 'सातवें पर पाराशर, खोलकर'), bi('The 7th-house verses read as relationship dynamics: the partner\'s psychology, the sexual dynamics and the karmic bond.', 'सप्तम भाव के श्लोक रिश्तों की गतिशीलता की तरह: साथी का मनोविज्ञान, यौन गतिशीलता और कार्मिक बंधन।'), [
    ...noteLists('bphs'),
    { kind: 'table', title: h('A planet in the 7th', 'सातवें में ग्रह'), head: [h('Planet', 'ग्रह'), h('Partner tendency', 'साथी की प्रवृत्ति'), h('The verse, decoded', 'श्लोक, खोलकर')], rows: NINE_ORDER.map((id) => [c.gName(id), t(SEVENTH_TENDENCY[id].tendency), t(SEVENTH_TENDENCY[id].bphs)]) },
    { kind: 'callout', tone: 'warn', title: h('Never literal', 'कभी शाब्दिक नहीं'), text: h('"Death of the wife", "barren", "ill" — these words are never said to a client. Decode them into the dynamics of the relationship.', '"पत्नी की मृत्यु", "वंध्या", "रोगिणी" — ये शब्द कभी जातक से नहीं कहे जाते। इन्हें रिश्ते की गतिशीलता में खोलें।') },
  ])

  add('relTypes', bi('Kinds of relationship', 'रिश्तों के प्रकार'), bi('Karmic, soul, linear and cyclic — and the signs of a karmic tie in Venus and the nakshatras.', 'कार्मिक, आत्मिक, रैखिक और चक्रीय — और शुक्र व नक्षत्रों में कार्मिक बंधन के संकेत।'), [
    { kind: 'table', title: h('Four kinds', 'चार प्रकार'), head: [h('Kind', 'प्रकार'), h('How it runs', 'कैसे चलता है')], rows: REL_TYPES.map((x) => [t(x.name), t(x.text)]) },
    ...noteLists('relTypes'),
  ])

  add('roots', bi('Why marriages break', 'विवाह क्यों टूटते हैं'), bi('Three energies hold a marriage; the rest are triggers. Find the root, then the dasha.', 'तीन ऊर्जाएं विवाह को थामती हैं; बाकी ट्रिगर हैं। पहले जड़ पकड़ें, फिर दशा।'), [
    { kind: 'mindmap', title: h('Root and trigger', 'जड़ और ट्रिगर'), root: h('Separation or divorce', 'अलगाव या तलाक'), branches: [
      ...ENERGY_ORDER.map((id) => ({ label: `${c.gName(id)} · ${t(ENERGY[id].name)}`, items: [t(ENERGY[id].holds), t(ENERGY[id].breaks)] })),
      { label: h('Triggers', 'ट्रिगर'), items: [h('Sun: ego', 'सूर्य: अहं'), h('Mercury: words', 'बुध: शब्द'), h('Mars, Rahu: speed', 'मंगल, राहु: गति'), h('never the root alone', 'अकेले कभी जड़ नहीं')] },
    ] },
    { kind: 'table', title: h('How many energies fail', 'कितनी ऊर्जाएं विफल'), head: [h('Imbalanced', 'असंतुलित'), h('Likely outcome', 'संभावित परिणाम')], rows: [
      ['0', h('holds — struggles are growth', 'टिकता है — संघर्ष विकास है')],
      ['1', h('strain; one thread still holds it', 'दबाव; एक डोर अब भी थामे')],
      ['2', h('separation is near certain', 'अलगाव लगभग तय')],
      ['3', h('divorce', 'तलाक')],
    ] },
    ...noteLists('roots'),
  ])

  add('stability', bi('Will it last?', 'क्या टिकेगा?'), bi('The three-stage read — D1 matrix, the 7th with Venus, D9 — and the four support systems.', 'तीन चरण का पाठ — D1 का जाल, शुक्र के साथ सातवां, नवांश — और चार सहारे।'), [
    { kind: 'table', title: h('The three stages', 'तीन चरण'), head: [h('Stage', 'चरण'), h('Chart', 'कुंडली'), h('What to see', 'क्या देखें')], rows: [
      ['1', 'D1', h('Venus, Moon, Saturn, Jupiter — balance, whatever houses they hold', 'शुक्र, चंद्र, शनि, गुरु — संतुलन, भाव कोई भी')],
      ['2', 'D1', h('the 7th house, the 7th lord and Venus — their relation', 'सातवां भाव, सप्तमेश और शुक्र — आपसी संबंध')],
      ['3', 'D9', h('both again — confirm, or see what improves', 'दोनों फिर — पुष्टि, या क्या सुधरता है')],
    ] },
    { kind: 'table', title: h('Support systems', 'सहारे'), head: [h('Planet', 'ग्रह'), h('How it supports', 'कैसे सहारा देता')], rows: (['Sa', 'Ju', 'Ma', 'Ra'] as const).map((id) => [c.gName(id), t(SUPPORT[id])]) },
    ...noteLists('stability'),
  ])

  add('collapse', bi('Collapse and the one thread', 'ढहना और एक डोर'), bi('How the Moon and Venus fade, why Saturn gets the blame, and the thread that keeps a marriage going.', 'चंद्र और शुक्र कैसे फीके पड़ते हैं, दोष शनि पर क्यों जाता है, और वह डोर जो विवाह चलाती है।'), [
    { kind: 'mindmap', title: h('The Moon collapses', 'चंद्र ढहता है'), root: h('Silent, slow', 'चुपचाप, धीरे'), branches: [
      { label: h('1. Disconnect', '1. दूरी'), items: [h('missing less', 'कमी कम खलती'), h('absence stops mattering', 'अनुपस्थिति से फर्क नहीं')] },
      { label: h('2. Not understanding', '2. न समझना'), items: [h('the partner\'s words stop landing', 'साथी की बात नहीं पहुंचती')] },
      { label: h('3. Loneliness in marriage', '3. विवाह में अकेलापन'), items: [h('one roof, not one', 'एक छत, एक नहीं'), h('Moon-Rahu, Moon-Saturn', 'चंद्र-राहु, चंद्र-शनि')] },
    ] },
    { kind: 'table', title: h('The thread that holds', 'जो डोर थामती है'), head: [h('Planet', 'ग्रह'), h('Thread', 'डोर')], rows: ENERGY_ORDER.map((id) => [c.gName(id), t(THREADS[id])]) },
    ...noteLists('collapse'),
  ])

  add('saturnCycle', bi('Saturn through a marriage', 'विवाह में शनि का चक्र'), bi('The reality check, the four Saturn phases, and how transits trigger.', 'सच्चाई की जांच, शनि के चार चरण, और गोचर कैसे ट्रिगर करता है।'), [
    { kind: 'table', title: h('Years of marriage', 'विवाह के वर्ष'), head: [h('Years', 'वर्ष'), h('Phase', 'चरण'), h('What happens', 'क्या होता है')], rows: SATURN_PHASES.map((p) => [`${p.from}–${p.to}`, t(p.name), t(p.text)]) },
    ...noteLists('saturnCycle'),
  ])

  add('secondMarriage', bi('Second marriages, other influences', 'दूसरा विवाह, दूसरे प्रभाव'), bi('One 7th, many marriages; the 9th for the second partner; Venus with Rahu and affairs.', 'एक सातवां, कई विवाह; दूसरे साथी के लिए नवां; शुक्र-राहु और संबंध।'), [
    ...noteLists('secondMarriage'),
  ])

  add('ashtakootIntro', bi('Ashtakoot: first stage of matching', 'अष्टकूट: मिलान की पहली सीढ़ी'), bi('The eight kutas, 36 guns, the 18–32 band, and why a score alone never decides a marriage.', 'आठ कूट, 36 गुण, 18–32 की सीमा, और केवल अंक विवाह तय क्यों नहीं करते।'), [
    { kind: 'table', title: h('The eight kutas', 'आठ कूट'), head: [h('Kuta', 'कूट'), h('Points', 'अंक'), h('Measures', 'माप')], rows: KOOTA_ORDER.map((id) => [t(KOOTA[id].name), String(KOOTA[id].points), t(KOOTA[id].means)]) },
    { kind: 'table', title: h('Score bands', 'अंक सीमाएं'), head: [h('Band', 'सीमा'), h('Range', 'दायरा'), h('Read', 'पाठ')], rows: ASHTAKOOT_BAND.map((b) => [t(b.band), b.range, t(b.text)]) },
    { kind: 'callout', tone: 'warn', title: h('Moon only', 'केवल चंद्र'), text: h('All eight kutas rest on the Moon sign and Moon nakshatra. Venus, Mars, Jupiter and Saturn must still speak before you advise a wedding.', 'सभी आठ कूट चंद्र राशि और चंद्र नक्षत्र पर टिके हैं। विवाह सलाह से पहले शुक्र, मंगल, गुरु और शनि भी बोलें।') },
    ...noteLists('ashtakootIntro'),
  ])

  add('kootPsychology', bi('Psychology of the kutas', 'कूटों का मनोविज्ञान'), bi('Varna elements, Vashya dominance, Tara luck-vs-effort, Yoni affection, and what each kuta is really for.', 'वर्ण तत्व, वश्य प्रभुत्व, तारा भाग्य-बनाम-मेहनत, योनि स्नेह, और हर कूट असल में किस लिए।'), [
    { kind: 'table', title: h('Varna from Moon sign', 'चंद्र राशि से वर्ण'), head: [h('Varna', 'वर्ण'), h('Signs', 'राशियां'), h('Element', 'तत्व'), h('Psychology', 'मनोविज्ञान')], rows: VARNA_BY_RASHI.map((v) => [t(v.varna), v.rashis, t(v.element), t(v.psych)]) },
    { kind: 'mindmap', title: h('Eight measures', 'आठ माप'), root: h('Ashtakoot', 'अष्टकूट'), branches: KOOTA_ORDER.map((id) => ({ label: t(KOOTA[id].name), items: [t(KOOTA[id].means)] })) },
    ...noteLists('kootPsychology'),
  ])

  add('ganaBhakootNadi', bi('Gana, Bhakoot and Nadi', 'गण, भकूट और नाड़ी'), bi('Scoring, the two named doshas, and the classical cancellations the class uses.', 'अंक, नाम से दो दोष, और कक्षा की शास्त्रीय निवृत्तियां।'), [
    ...noteLists('ganaBhakootNadi'),
    { kind: 'callout', tone: 'info', title: h('Two doshas you will hear', 'दो दोष जो सुनेंगे'), text: h('Nadi dosha and Bhakoot dosha are named most often. Both matter for the person and for the couple — and both have cancellations; do not stop at zero points.', 'नाड़ी दोष और भकूट दोष सबसे अधिक नाम से आते हैं। दोनों व्यक्ति और जोड़े के लिए मायने रखते हैं — और दोनों की निवृत्तियां हैं; शून्य अंक पर न रुकें।') },
  ])

  add('beyondAshtakoot', bi('Beyond the guns', 'गुणों से आगे'), bi('D1–D9, Venus–Mars chemistry, longevity, vaidhavya yogas, and house-affliction matching.', 'लग्न–नवांश, शुक्र–मंगल रसायन, आयु, वैधव्य योग, और भाव-पीड़ा मिलान।'), [
    { kind: 'table', title: h('Match-making stages', 'मिलान के चरण'), head: [h('Step', 'चरण'), h('Stage', 'सीढ़ी'), h('What to see', 'क्या देखें')], rows: MATCH_STAGES.map((s) => [String(s.step), t(s.name), t(s.text)]) },
    { kind: 'table', title: h('Houses for a match', 'मिलान के भाव'), head: [h('House', 'भाव'), h('Role', 'भूमिका')], rows: MATCH_HOUSES.map((x) => [c.ord(x.house), t(x.role)]) },
    ...noteLists('beyondAshtakoot'),
  ])

  add('affairsAndSecond', bi('Affairs and second marriage', 'संबंध और दूसरा विवाह'), bi('5th–7th–8th–11th patterns, separation vs divorce, open vs hidden bonds, and when the 9th opens.', 'पांचवां–सातवां–आठवां–ग्यारहवां ढर्रे, अलगाव बनाम तलाक, खुले बनाम छिपे बंधन, और नवां कब खुलता है।'), [
    { kind: 'table', title: h('7th lord placements', 'सप्तमेश की स्थितियां'), head: [h('Placement', 'स्थिति'), h('Tendency', 'प्रवृत्ति')], rows: SEVENTH_LORD_MATCH.map((x) => [t(x.place), t(x.text)]) },
    ...noteLists('affairsAndSecond'),
  ])

  add('matchPractice', bi('Live matching practice', 'लाइव मिलान अभ्यास'), bi('Moon–Ketu overlays, same Venus nakshatra, karmic ties, Manglik checks, and protecting the weaker chart.', 'चंद्र–केतु ओवरले, एक शुक्र नक्षत्र, कार्मिक जुड़ाव, मांगलिक जांच, और कमजोर कुंडली की रक्षा।'), [
    ...noteLists('matchPractice'),
  ])

  add('timing', bi('Timing', 'समय निर्धारण'), bi('Ripening ages, the house of the year, double transit and the legal process.', 'परिपक्वता की आयु, वर्ष का भाव, दोहरा गोचर और कानूनी प्रक्रिया।'), [
    ...noteLists('timing'),
    { kind: 'table', title: h('Classical ripening ages', 'शास्त्रीय परिपक्वता आयु'), head: [h('Planet', 'ग्रह'), h('Age', 'आयु')], rows: MATURITY.map((m) => [c.gName(m.id), String(m.age)]) },
    { kind: 'table', title: h('The house of the year', 'वर्ष का भाव'), head: [h('House', 'भाव'), h('Years of life', 'जीवन के वर्ष')], rows: Array.from({ length: 12 }, (_, i) => [c.ord(i + 1), [1, 2, 3, 4, 5].map((k) => String(i + 1 + (k - 1) * 12)).join(', ')]) },
  ])

  add('children', bi('After marriage: children', 'विवाह के बाद: संतान'), bi('What the marriage classes said about children. The full santaan reading — promise, D7 child by child, sphuta, fertility, adoption and timing — is in the Child Lab.', 'विवाह की कक्षाओं में संतान के बारे में जो कहा गया। पूरा संतान पठन — वादा, D7 में संतान दर संतान, स्फुट, प्रजनन, गोद लेना और समय — संतान प्रयोगशाला में है।'), noteLists('children'))

  add('method', bi('Method and the road ahead', 'पद्धति और आगे का रास्ता'), bi('How to read a marriage, the eight classical forms, and the topics still to come.', 'विवाह कैसे पढ़ें, आठ शास्त्रीय रूप, और आने वाले विषय।'), [
    ...noteLists('method'),
    { kind: 'table', title: h('The eight forms of marriage', 'विवाह के आठ रूप'), head: [h('Form', 'रूप'), h('Meaning', 'अर्थ')], rows: EIGHT_MARRIAGES.map((m) => [t(m.name), t(m.text)]) },
  ])

  add('cases', bi('Cases from the classes', 'कक्षा के उदाहरण'), bi('Anonymised: no names, no birth details. Read each for the method, not the verdict.', 'गुमनाम: कोई नाम नहीं, कोई जन्म विवरण नहीं। हर एक को निर्णय के लिए नहीं, पद्धति के लिए पढ़ें।'), [
    { kind: 'cases', items: [...CASES, ...CASES_MORE, ...CASES_BOND, ...CASES_MILAN].map((x) => ({ title: t(x.title), text: t(x.text) })) },
  ])

  add('homework', bi('Homework', 'गृहकार्य'), bi('Practise on charts of people you know well — a hundred charts, not one.', 'उन लोगों की कुंडलियों पर अभ्यास करें जिन्हें आप अच्छी तरह जानते हैं — सौ कुंडलियां, एक नहीं।'), [
    { kind: 'list', items: [...HOMEWORK, ...HOMEWORK_MORE, ...HOMEWORK_BOND, ...HOMEWORK_MILAN].map(t) },
  ])

  return sections
}
