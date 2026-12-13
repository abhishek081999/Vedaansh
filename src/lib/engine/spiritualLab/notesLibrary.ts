// ─────────────────────────────────────────────────────────────
//  src/lib/engine/spiritualLab/notesLibrary.ts
//  Spiritual Lab notes library: every Adhyatma Jyotish class
//  teaching in one place — mind maps, reference tables, lists, the
//  anonymised cases and the homework. Built from the knowledge
//  tables so notes and analysis never drift apart; every NOTES set
//  lands in exactly one library section (tested). Pure. Server only
//  (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { NoteBlock } from '@/lib/engine/medicalLab/notesLibrary'
import {
  AVATAR, CASES, DASHA_THEME, ELEMENT_NAME, HOMEWORK, JIVAMSHA, KETU_SIGN, LADDER, LAGNA_END, MOON_COMBO, MOON_ELEMENT, MOON_QUESTION,
  MOON_STALL, NOTES, PLANET_FEAR, RAHU_EIGHTH, SHANIVAT_RAHU, SOUL_STAGES, TRIKONA, TRIKONA_ORDER,
  bi, type Bi, type Element, type MoonComboId, type Nine,
} from '@/lib/engine/spiritualLab/knowledge'

export type { NoteBlock }
export interface LibrarySection { id: string; title: string; intro: string; blocks: NoteBlock[] }

/** What the library needs from the lab context. */
export interface LibCtx {
  t: (x: Bi) => string
  gName: (id: string) => string
  signName: (r: number) => string
}

const NINE: Nine[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const ELEMENTS: Element[] = ['fire', 'earth', 'air', 'water']
const SIGNS = Array.from({ length: 12 }, (_, i) => i + 1)

/** NOTES sets, by library section. Every NOTES id must appear here once (tested). */
export const LIBRARY_NOTES: Record<string, string[]> = {
  foundation: ['what'],
  yantra: ['trikona'],
  divine: ['gods', 'blessings', 'bhakti', 'shivratri'],
  moon: ['moon'],
  ketu: ['ketu', 'nodes'],
  saturn: ['saturn'],
  mercury: ['mercury'],
  jupiter: ['jupiter'],
  venus: ['venus'],
  mars: ['mars'],
  rahu: ['rahu'],
  death: ['death'],
  dasha: ['dasha'],
  practice: ['practice', 'guru'],
  ethics: ['ethics', 'vayu'],
}

export function buildSpiritualLibrary(c: LibCtx): LibrarySection[] {
  const t = (x: Bi) => c.t(x)
  const h = (en: string, hi: string) => c.t(bi(en, hi))
  const ladderName = (id: string) => (id === 'La' ? h('Lagna', 'लग्न') : c.gName(id))
  const noteLists = (id: string): NoteBlock[] => (LIBRARY_NOTES[id] ?? []).flatMap((nid) => {
    const s = NOTES.find((x) => x.id === nid)
    return s ? [{ kind: 'list' as const, title: t(s.title), items: s.items.map(t) }] : []
  })

  const sections: LibrarySection[] = []
  const add = (id: string, title: Bi, intro: Bi, blocks: NoteBlock[]) =>
    sections.push({ id, title: t(title), intro: t(intro), blocks: [...blocks, ...noteLists(id)] })

  // 1 ── Key notes
  add('key', bi('Key notes', 'मुख्य नोट्स'), bi('The whole course on one page: the road from the body to release.', 'पूरा पाठ्यक्रम एक पन्ने पर: शरीर से मुक्ति तक का रास्ता।'), [
    { kind: 'mindmap', title: h('The planetary ladder', 'ग्रहों की सीढ़ी'), root: h('Adhyatma', 'अध्यात्म'), branches: [
      { label: h('Identity', 'पहचान'), items: LADDER.slice(0, 3).map((s) => `${ladderName(s.id)}: ${t(s.role)}`) },
      { label: h('Letting go', 'छोड़ना'), items: LADDER.slice(3, 5).map((s) => `${ladderName(s.id)}: ${t(s.role)}`) },
      { label: h('The door', 'द्वार'), items: LADDER.slice(5, 7).map((s) => `${ladderName(s.id)}: ${t(s.role)}`) },
      { label: h('The last steps', 'अंतिम सीढ़ियां'), items: LADDER.slice(7).map((s) => `${ladderName(s.id)}: ${t(s.role)}`) },
    ] },
    { kind: 'list', title: h('Things never to forget', 'जो कभी न भूलें'), items: [
      h('All nine planets, twelve signs and 27 nakshatras are spiritual; only the flow differs.', 'नौ ग्रह, बारह राशियां और 27 नक्षत्र सब आध्यात्मिक हैं; केवल बहाव अलग है।'),
      h('Moksha comes last, after kama: until desire is fulfilled, moksha does not come.', 'मोक्ष अंत में, काम के बाद: जब तक काम की पूर्ति नहीं, मोक्ष नहीं।'),
      h('Ketu never gives a direction; it tells you your directions are finished.', 'केतु कभी दिशा नहीं देता; बताता है कि आपकी दिशाएं खत्म हो चुकीं।'),
      h('Saturn does not give moksha; it makes you worthy of it.', 'शनि मोक्ष नहीं देता; उसके योग्य बनाता है।'),
      h('Mercury opens the door; the guru only stands there.', 'बुध द्वार खोलता है; गुरु केवल वहां खड़ा होता है।'),
      h('The stronger your Jupiter, the further moksha.', 'गुरु जितना बलवान, मोक्ष उतना दूर।'),
      h('Rahu is not desire; it is incomplete memory. Watch it, never suppress it.', 'राहु इच्छा नहीं, अधूरी स्मृति है। इसे देखो, कभी दबाओ मत।'),
      h('Chart combinations are inspection; the energy is read by introspection.', 'कुंडली के योग निरीक्षण हैं; ऊर्जा आत्मनिरीक्षण से पढ़ी जाती है।'),
    ] },
  ])

  // 2 ── Foundation
  add('foundation', bi('What Adhyatma Jyotish is', 'अध्यात्म ज्योतिष क्या है'), bi('Why it is a bigger responsibility than ordinary astrology, and how it reads the same chart differently.', 'यह सामान्य ज्योतिष से बड़ी जिम्मेदारी क्यों है, और एक ही कुंडली को अलग कैसे पढ़ता है।'), [
    { kind: 'callout', tone: 'info', title: h('Inspection and introspection', 'निरीक्षण और आत्मनिरीक्षण'), text: h('Texts tell you which planet sits on the Moon; adhyatma asks which energy sits on it. This lab shows the combinations — the reading of energy stays with the astrologer.', 'शास्त्र बताते हैं कि चंद्र पर कौन सा ग्रह बैठा है; अध्यात्म पूछता है कि कौन सी ऊर्जा बैठी है। यह लैब योग दिखाती है — ऊर्जा का पठन ज्योतिषी के पास रहता है।') },
  ])

  // 3 ── Yantra
  add('yantra', bi('Four trikonas — the yantra', 'चार त्रिकोण — यंत्र'), bi('Dharma, artha, kama and moksha drawn together become the chart\'s yantra.', 'धर्म, अर्थ, काम और मोक्ष साथ बनाने पर कुंडली का यंत्र बनता है।'), [
    { kind: 'table', title: h('The four trikonas', 'चार त्रिकोण'), head: [h('Trikona', 'त्रिकोण'), h('Houses', 'भाव'), h('Goal', 'लक्ष्य'), h('Teaching', 'शिक्षा')],
      rows: TRIKONA_ORDER.map((id) => [t(TRIKONA[id].name), TRIKONA[id].houses.join(', '), t(TRIKONA[id].goal), t(TRIKONA[id].text)]) },
  ])

  // 4 ── The divine
  add('divine', bi('The divine in the chart', 'कुंडली में ईश्वर'), bi('Brahma, Vishnu and Shiva with their shaktis, the avatars of the planets, and the 9th house of blessings.', 'अपनी शक्तियों के साथ ब्रह्मा, विष्णु और शिव, ग्रहों के अवतार, और आशीर्वाद का नवम भाव।'), [
    { kind: 'table', title: h('Planets and avatars (BPHS)', 'ग्रह और अवतार (बीपीएचएस)'), head: [h('Planet', 'ग्रह'), h('Avatar', 'अवतार'), h('Full avatar', 'पूर्ण अवतार')],
      rows: NINE.map((id) => [c.gName(id), t(AVATAR[id].name), AVATAR[id].full ? h('yes', 'हां') : '—']) },
    { kind: 'list', title: h('Jivamsha planets (as taught)', 'जीवांश ग्रह (जैसा बताया)'), items: JIVAMSHA.map(c.gName) },
  ])

  // 5 ── Ladder
  add('ladder', bi('The planetary ladder', 'ग्रहों की सीढ़ी'), bi('The order in which the class took the planets: from the body to the last test.', 'जिस क्रम में कक्षा ने ग्रह लिए: शरीर से अंतिम परीक्षा तक।'), [
    { kind: 'table', title: h('Step by step', 'सीढ़ी दर सीढ़ी'), head: [h('Step', 'सीढ़ी'), h('Planet', 'ग्रह'), h('Role', 'भूमिका'), h('Teaching', 'शिक्षा')],
      rows: LADDER.map((s, i) => [String(i + 1), ladderName(s.id), t(s.role), t(s.text)]) },
    { kind: 'table', title: h('The fear each planet gives', 'हर ग्रह का भय'), head: [h('Planet', 'ग्रह'), h('Fear', 'भय')], rows: PLANET_FEAR.map((x) => [c.gName(x.id), t(x.fear)]) },
  ])

  // 6 ── Moon
  const combos: MoonComboId[] = ['Sa', 'Ra', 'Ke', 'Su', 'Ma']
  add('moon', bi('The Moon', 'चंद्र'), bi('Memory, the soul\'s question at death, mantra by element, and its combinations read both ways.', 'स्मृति, मृत्यु के समय आत्मा का प्रश्न, तत्व से मंत्र, और दोनों ओर पढ़े जाने वाले योग।'), [
    { kind: 'table', title: h('Moon by element', 'तत्व से चंद्र'), head: [h('Element', 'तत्व'), h('Reading', 'पठन')], rows: ELEMENTS.map((e) => [t(ELEMENT_NAME[e]), t(MOON_ELEMENT[e])]) },
    { kind: 'table', title: h('The soul\'s question by Moon sign', 'चंद्र राशि से आत्मा का प्रश्न'), head: [h('Sign', 'राशि'), h('Question', 'प्रश्न'), h('Where it stalls', 'कहां अटकता है')],
      rows: SIGNS.map((s) => [c.signName(s), t(MOON_QUESTION[s]!), MOON_STALL[s] ? t(MOON_STALL[s]!) : '—']) },
    { kind: 'table', title: h('Combinations: ordinary and spiritual', 'योग: साधारण और आध्यात्मिक'), head: [h('Combination', 'योग'), h('In an ordinary Moon', 'साधारण चंद्र में'), h('In a purified Moon', 'शुद्ध चंद्र में')],
      rows: combos.map((id) => [t(MOON_COMBO[id].name), t(MOON_COMBO[id].ordinary), t(MOON_COMBO[id].spiritual)]) },
  ])

  // 7 ── Ketu and the axis
  add('ketu', bi('Ketu and the node axis', 'केतु और राहु–केतु धुरी'), bi('Cutting the past, silence, cold ash, its test — and how strong each node is by house.', 'अतीत काटना, मौन, ठंडी राख, उसकी परीक्षा — और भाव से हर छाया ग्रह का बल।'), [
    { kind: 'table', title: h('Ketu by sign', 'राशि से केतु'), head: [h('Sign', 'राशि'), h('Detachment', 'विरक्ति')], rows: SIGNS.map((s) => [c.signName(s), t(KETU_SIGN[s]!)]) },
    { kind: 'table', title: h('Node strength by trikona', 'त्रिकोण से छाया ग्रहों का बल'), head: [h('Houses', 'भाव'), h('Rahu', 'राहु'), h('Ketu', 'केतु')], rows: [
      ['3, 7, 11', h('very strong', 'बहुत बलवान'), h('weak — caught between desires', 'कमजोर — इच्छाओं में फंसा')],
      ['2, 6, 10', h('good', 'अच्छा'), '—'],
      ['4, 8, 12', h('conditional — needs Jupiter or Mars', 'सशर्त — गुरु या मंगल चाहिए'), h('works best (8, 12, and lagna)', 'सबसे अच्छा (8, 12, और लग्न)')],
    ] },
  ])

  // 8 ── Saturn
  add('saturn', bi('Saturn — the final initiation', 'शनि — अंतिम दीक्षा'), bi('Stopping time, invisible isolation, the tired doer and the witness, the two silences.', 'समय रोकना, अदृश्य एकांत, थका कर्ता और साक्षी, दो मौन।'), [
    { kind: 'table', title: h('Saturn by soul stage', 'आत्मा की अवस्था से शनि'), head: [h('Soul', 'आत्मा'), h('Saturn', 'शनि')], rows: SOUL_STAGES.map((x) => [t(x.name), t(x.saturn)]) },
    { kind: 'table', title: h('Two silences', 'दो मौन'), head: [h('Planet', 'ग्रह'), h('Silence', 'मौन')], rows: [
      [c.gName('Ke'), h('detaches you from words — you stop speaking', 'शब्दों से अलग करता है — बोलना बंद')],
      [c.gName('Sa'), h('no idle talk — only what is needed, no need to prove yourself', 'फालतू बात नहीं — केवल जरूरी, स्वयं को सिद्ध करने की जरूरत नहीं')],
    ] },
  ])

  // 9 ── Mercury
  add('mercury', bi('Mercury — the door', 'बुध — द्वार'), bi('Questions, distance, purification and the wish to see.', 'प्रश्न, दूरी, शुद्धि और देखने की चाह।'), [
    { kind: 'mindmap', title: h('Four stages of Mercury', 'बुध के चार चरण'), root: c.gName('Me'), branches: [
      { label: h('Questions', 'प्रश्न'), items: [h('who am I?', 'मैं कौन हूं?'), h('why is this happening?', 'यह क्यों हो रहा है?')] },
      { label: h('Distance', 'दूरी'), items: [h('old answers feel hollow', 'पुराने उत्तर खोखले'), h('rituals fall away', 'कर्मकांड छूटते हैं')] },
      { label: h('Purification', 'शुद्धि'), items: [h('quiet, solitude', 'शांति, एकांत'), h('crowds feel useless', 'भीड़ बेकार लगती है')] },
      { label: h('Seeing', 'देखना'), items: [h('not knowing — seeing', 'जानना नहीं — देखना'), h('realisation', 'बोध')] },
    ] },
  ])

  // 10 ── Jupiter
  add('jupiter', bi('Jupiter — meaning', 'गुरु — अर्थ'), bi('Two gurus, five states, four hidden states of meaning, and Jupiter\'s last work.', 'दो गुरु, पांच अवस्थाएं, अर्थ की चार गुप्त अवस्थाएं, और गुरु का अंतिम काम।'), [
    { kind: 'table', title: h('Two gurus', 'दो गुरु'), head: [h('Guru', 'गुरु'), h('Comes', 'कैसे आता है'), h('Gives', 'क्या देता है')], rows: [
      [h('Dehik (bodily)', 'दैहिक'), h('after Mercury, as a teacher', 'बुध के बाद, शिक्षक बनकर'), h('upadesh, methods, knowledge', 'उपदेश, विधि, ज्ञान')],
      [h('Sadguru', 'सद्गुरु'), h('by grace, after silence, sight and touch', 'कृपा से, मौन, दृष्टि और स्पर्श के बाद'), h('takes your hand through every stage', 'हर स्टेज में हाथ पकड़कर ले जाता है')],
    ] },
    { kind: 'mindmap', title: h('Hidden states of meaning', 'अर्थ की गुप्त अवस्थाएं'), root: c.gName('Ju'), branches: [
      { label: h('Search', 'खोज'), items: [h('"life must have a purpose"', '"जीवन का कोई उद्देश्य होना चाहिए"')] },
      { label: h('Establishing', 'स्थापना'), items: [h('purpose becomes identity', 'उद्देश्य पहचान बनता है')] },
      { label: h('Burden', 'बोझ'), items: [h('"my path alone is right"', '"मेरा मार्ग ही सही"')] },
      { label: h('Dissolution', 'विसर्जन'), items: [h('very rare', 'बहुत दुर्लभ')] },
    ] },
  ])

  // 11 ── Venus
  add('venus', bi('Venus — rasa', 'शुक्र — रस'), bi('Walking beside you, prem rasa and bhakti rasa, and where Venus stops.', 'साथ चलना, प्रेम रस और भक्ति रस, और शुक्र कहां रुकता है।'), [])

  // 12 ── Mars
  add('mars', bi('Mars — fire', 'मंगल — अग्नि'), bi('Tapas, the fierce seeker, the last rite of the samskaras, and the best Mars.', 'तप, उग्र साधक, संस्कारों का अंतिम संस्कार, और सबसे अच्छा मंगल।'), [
    { kind: 'table', title: h('Mars deities', 'मंगल के देव'), head: [h('Deity', 'देव'), h('Form', 'स्वरूप')], rows: [
      [h('Hanuman', 'हनुमान'), h('valour, brahmacharya, rules the cremation ground', 'वीरता, ब्रह्मचर्य, श्मशान पर अधिकार')],
      [h('Bhairava', 'भैरव'), h('fierce protector of boundaries', 'सीमाओं के उग्र रक्षक')],
      [h('Kartikeya / Murugan', 'कार्तिकेय / मुरुगन'), h('commander, full of vairagya', 'सेनापति, वैराग्य से भरे')],
    ] },
  ])

  // 13 ── Rahu
  add('rahu', bi('Rahu — the last test', 'राहु — अंतिम परीक्षा'), bi('Bhakti and its stages, incomplete memory, decoding Rahu, and Rahu against Saturn.', 'भक्ति और उसके चरण, अधूरी स्मृति, राहु को पढ़ना, और राहु बनाम शनि।'), [
    { kind: 'table', title: h('"Rahu is like Saturn"', '"शनिवत राहु"'), head: [h('Aspect', 'पक्ष'), c.gName('Sa'), c.gName('Ra')], rows: SHANIVAT_RAHU.map((x) => [t(x.aspect), t(x.saturn), t(x.rahu)]) },
    { kind: 'table', title: h('Rahu in the 8th by sign', 'राशि से 8वें भाव का राहु'), head: [h('Sign', 'राशि'), h('Reading', 'पठन')],
      rows: SIGNS.filter((s) => RAHU_EIGHTH[s]).map((s) => [c.signName(s), t(RAHU_EIGHTH[s]!)]) },
  ])

  // 14 ── Death and lineage
  add('death', bi('Death, rebirth and lineage', 'मृत्यु, पुनर्जन्म और कुल'), bi('Fixed and untimely death, moksha and return, ancestors and their representatives.', 'अटल और अकाल मृत्यु, मोक्ष और लौटना, पूर्वज और उनके प्रतिनिधि।'), [
    { kind: 'table', title: h('Lagna element and the end', 'लग्न तत्व और अंत'), head: [h('Element', 'तत्व'), h('Reading', 'पठन')], rows: ELEMENTS.map((e) => [t(ELEMENT_NAME[e]), t(LAGNA_END[e])]) },
  ])

  // 15 ── Dasha
  add('dasha', bi('Dasha — the spiritual theme', 'दशा — आध्यात्मिक विषय'), bi('What each period brings on the inner road, and lessons from real dashas.', 'हर अवधि भीतर के रास्ते पर क्या लाती है, और असली दशाओं से सीख।'), [
    { kind: 'table', title: h('Dasha themes', 'दशा के विषय'), head: [h('Planet', 'ग्रह'), h('Theme', 'विषय')], rows: NINE.map((id) => [c.gName(id), t(DASHA_THEME[id])]) },
  ])

  // 16 ── Practice
  add('practice', bi('Sadhana, guru and diksha', 'साधना, गुरु और दीक्षा'), bi('Puja with heart, fixed time, sankalpa, aarti, rudraksha, and how a guru and a mantra really come.', 'मन से पूजा, तय समय, संकल्प, आरती, रुद्राक्ष, और गुरु व मंत्र वास्तव में कैसे आते हैं।'), [])

  // 17 ── Ethics
  add('ethics', bi('The astrologer\'s dharma', 'ज्योतिषी का धर्म'), bi('How much to say, remedies, detaching after healing, cleansing — and the vayus that carry words.', 'कितना बताना, उपाय, उपचार के बाद अलग होना, सफाई — और शब्दों को ले चलने वाली वायु।'), [])

  // 18 ── Cases
  add('cases', bi('Cases from class', 'कक्षा के केस'), bi('Anonymised: no names and no birth details, only the combinations and what they showed.', 'नाम और जन्म विवरण हटाए गए: केवल योग और उन्होंने क्या दिखाया।'), [
    { kind: 'cases', items: CASES.map((x) => ({ title: t(x.title), text: t(x.text) })) },
  ])

  // 19 ── Homework
  add('homework', bi('Homework', 'गृहकार्य'), bi('Questions the class set — the Revisit card in the Timing tab fills in your own periods.', 'कक्षा के दिए प्रश्न — समय टैब का "दोबारा देखें" कार्ड आपकी अपनी अवधियां भरता है।'), [
    { kind: 'list', items: HOMEWORK.map(t) },
    { kind: 'callout', tone: 'warn', title: h('Not in this lab yet', 'अभी इस लैब में नहीं'), text: h('Siblings, miscarriage and adoption were mentioned in class but not taught in detail. Also promised for later: the form of the 12 houses used in ashtanga yoga, the nakshatra layer of adhyatma, Mars sign by sign beyond Leo, and a full remedies class. Personal stories of the teacher and students were left out.', 'भाई बहन, गर्भपात और गोद लेना कक्षा में आए पर विस्तार से नहीं पढ़ाए गए। बाद के लिए भी कहा गया: अष्टांग योग में काम आने वाला 12 भावों का स्वरूप, अध्यात्म में नक्षत्रों की परत, सिंह के अलावा हर राशि में मंगल, और उपायों की पूरी कक्षा। शिक्षक और विद्यार्थियों की निजी कहानियां छोड़ दी गईं।') },
  ])

  return sections
}
