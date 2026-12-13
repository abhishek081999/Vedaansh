// ─────────────────────────────────────────────────────────────
//  src/lib/engine/childLab/notesLibrary.ts
//  Child Lab notes library: every Santaan class teaching in one
//  place — mind maps, reference tables, lists, the anonymised cases
//  and the homework. Built from the knowledge tables so notes and
//  analysis never drift apart; every NOTES set lands in exactly one
//  library section (tested). Pure. Server only
//  (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { NoteBlock } from '@/lib/engine/medicalLab/notesLibrary'
import {
  ADOPT_AGE, ADOPT_HOUSE, ADOPT_NAK, ADOPT_REASON, AGE_FLAVOUR, CASES, CHILD_HOUSES, CHILD_KIND, CHILD_TYPE, D7_PARTS, FACTOR,
  FEMALE_NAK, FERTILITY_ROLE, FIFTH_MEANINGS, HOMEWORK, IN_FIFTH, INFERTILITY_TYPES, L5_IN, LAYER, NAK_CHILD, NAK_GROUP_NAME, NOTES,
  PUTRA_TYPES, REMEDY, YOGA,
  bi, type Bi, type ChildKind, type ChildTypeId, type FactorId, type LayerId, type NakGroup, type Nine, type YogaId,
} from '@/lib/engine/childLab/knowledge'

export type { NoteBlock }
export interface LibrarySection { id: string; title: string; intro: string; blocks: NoteBlock[] }

/** What the library needs from the lab context. */
export interface LibCtx {
  t: (x: Bi) => string
  gName: (id: string) => string
  signName: (r: number) => string
  nakName: (i: number) => string
}

const NINE: Nine[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const GROUPS: NakGroup[] = ['blessing', 'neutral', 'debt', 'mixed']
const KINDS: ChildKind[] = ['blessing', 'neutral', 'debt', 'transform']
const TYPES: ChildTypeId[] = ['rin', 'dharmik', 'moksha']
const FACTORS: FactorId[] = ['h5', 'l5', 'Ju', 'Mo', 'Ve', 'Ma']
const LAYERS: LayerId[] = ['D1', 'D9', 'D7', 'moon']
const yogaIds = (p: string) => (Object.keys(YOGA) as YogaId[]).filter((id) => id.startsWith(p))

/** NOTES sets, by library section. Every NOTES id must appear here once (tested). */
export const LIBRARY_NOTES: Record<string, string[]> = {
  fifth: ['what', 'questions'],
  factors: ['factors'],
  soul: ['soul'],
  lineage: ['lineage'],
  nakshatra: ['nakshatra'],
  d7: ['d7'],
  timing: ['timing'],
  sphuta: ['sphuta'],
  fertility: ['male', 'female', 'karmic'],
  yogas: ['yogas'],
  remedies: ['remedies'],
  adoption: ['adoption'],
  special: ['special'],
  counsel: ['counsel'],
}

export function buildChildLibrary(c: LibCtx): LibrarySection[] {
  const t = (x: Bi) => c.t(x)
  const h = (en: string, hi: string) => c.t(bi(en, hi))
  const noteLists = (id: string): NoteBlock[] => (LIBRARY_NOTES[id] ?? []).flatMap((nid) => {
    const s = NOTES.find((x) => x.id === nid)
    return s ? [{ kind: 'list' as const, title: t(s.title), items: s.items.map(t) }] : []
  })

  const sections: LibrarySection[] = []
  const add = (id: string, title: Bi, intro: Bi, blocks: NoteBlock[]) =>
    sections.push({ id, title: t(title), intro: t(intro), blocks: [...blocks, ...noteLists(id)] })

  // 1 ── Key notes
  add('key', bi('Key notes', 'मुख्य नोट्स'), bi('The whole santaan course on one page.', 'पूरा संतान पाठ्यक्रम एक पन्ने पर।'), [
    { kind: 'mindmap', title: h('Reading for a child', 'संतान का पठन'), root: h('Santaan', 'संतान'), branches: [
      { label: h('Promise', 'वादा'), items: LAYERS.map((l) => t(LAYER[l].name)) },
      { label: h('Factors', 'कारक'), items: FACTORS.map((f) => t(FACTOR[f].name)) },
      { label: h('The soul', 'आत्मा'), items: TYPES.map((x) => t(CHILD_TYPE[x].name)) },
      { label: h('The body', 'शरीर'), items: [h('Moon = ritu', 'चंद्र = ऋतु'), h('Venus = beej', 'शुक्र = बीज'), h('Mars = garbha', 'मंगल = गर्भ'), h('Jupiter = jeevan', 'गुरु = जीवन')] },
      { label: h('Timing', 'समय'), items: [h('dasha of the 5th, 9th, lagna lords and Jupiter', '5वें, 9वें, लग्नेश और गुरु की दशा'), h('Jupiter transit on 5 / 9 / 1', '5 / 9 / 1 पर गुरु का गोचर'), h('the Moon involved', 'चंद्र जुड़ा')] },
    ] },
    { kind: 'list', title: h('Things never to forget', 'जो कभी न भूलें'), items: [
      h('Every child is a karmic result; the child chooses you.', 'हर संतान कर्म का फल है; संतान आपको चुनती है।'),
      h('D1 promises, D9 confirms, D7 is the blueprint, the Moon chart shows readiness.', 'D1 वादा करता है, D9 पुष्टि करता है, D7 नक्शा है, चंद्र कुंडली तैयारी दिखाती है।'),
      h('Without the Moon\'s involvement, conception does not happen.', 'चंद्र के जुड़े बिना गर्भधारण नहीं होता।'),
      h('Saturn and Rahu are the heavy afflictions; the Sun gives delay, not denial.', 'शनि और राहु भारी पीड़ा हैं; सूर्य देरी देता है, निषेध नहीं।'),
      h('Never declare denial: send the couple to a doctor, give remedies and a muhurta.', 'कभी निषेध न कहें: दंपति को डॉक्टर के पास भेजें, उपाय और मुहूर्त दें।'),
      h('Sometimes no child is the closing of a lineage\'s karma — only when the line ends there.', 'कभी संतान न होना वंश के कर्म का समापन है — केवल जब वंश वहीं खत्म हो।'),
    ] },
  ])

  // 2 ── The 5th house
  add('fifth', bi('The 5th house', '5वां भाव'), bi('What the 5th holds, and why a child is the soul\'s expansion.', '5वां क्या रखता है, और संतान आत्मा का विस्तार क्यों है।'), [
    { kind: 'table', title: h('Significations of the 5th', '5वें के कारकत्व'), head: [h('Signification', 'कारकत्व'), h('Detail', 'विवरण')], rows: FIFTH_MEANINGS.map((m) => [t(m.what), t(m.detail)]) },
  ])

  // 3 ── Factors and charts
  add('factors', bi('Factors and charts', 'कारक और कुंडलियां'), bi('Six factors read in four layers.', 'चार परतों में पढ़े जाने वाले छह कारक।'), [
    { kind: 'table', title: h('The factors', 'कारक'), head: [h('Factor', 'कारक'), h('Role', 'भूमिका')], rows: FACTORS.map((f) => [t(FACTOR[f].name), t(FACTOR[f].role)]) },
    { kind: 'table', title: h('The four layers', 'चार परतें'), head: [h('Chart', 'कुंडली'), h('What it shows', 'क्या दिखाती है')], rows: LAYERS.map((l) => [t(LAYER[l].name), t(LAYER[l].role)]) },
    { kind: 'table', title: h('Planets in the 5th', '5वें में ग्रह'), head: [h('Planet', 'ग्रह'), h('Reading', 'पठन')], rows: NINE.map((p) => [c.gName(p), t(IN_FIFTH[p])]) },
    { kind: 'table', title: h('The 5th lord by house', 'भाव अनुसार 5वां स्वामी'), head: [h('House', 'भाव'), h('Reading', 'पठन')], rows: Array.from({ length: 12 }, (_, i) => [String(i + 1), t(L5_IN[i + 1]!)]) },
  ])

  // 4 ── The soul
  add('soul', bi('The soul of the child', 'संतान की आत्मा'), bi('Three kinds of children, how a soul chooses, and the debts between parent and child.', 'संतान के तीन प्रकार, आत्मा कैसे चुनती है, और माता-पिता–संतान के ऋण।'), [
    { kind: 'table', title: h('Three kinds of children', 'संतान के तीन प्रकार'), head: [h('Kind', 'प्रकार'), h('Meaning', 'अर्थ')], rows: TYPES.map((x) => [t(CHILD_TYPE[x].name), t(CHILD_TYPE[x].text)]) },
  ])

  // 5 ── Lineage
  add('lineage', bi('Lineage and closure', 'वंश और समापन'), bi('When a line closes through a person, and the signs of blockage.', 'जब किसी व्यक्ति से वंश बंद होता है, और अवरोध के संकेत।'), [])

  // 6 ── Nakshatra
  add('nakshatra', bi('Nakshatra — the soul agenda', 'नक्षत्र — आत्मा का उद्देश्य'), bi('All 27 nakshatras for the 5th, its lord and its occupants.', '5वें, उसके स्वामी और उसमें बैठे ग्रहों के लिए सभी 27 नक्षत्र।'), [
    { kind: 'table', title: h('Child agenda by nakshatra', 'नक्षत्र अनुसार संतान का उद्देश्य'), head: [h('Nakshatra', 'नक्षत्र'), h('Group', 'समूह'), h('Soul agenda', 'आत्मा का उद्देश्य'), h('Parent\'s experience', 'माता-पिता का अनुभव'), h('Hidden karma', 'छिपा कर्म')],
      rows: NAK_CHILD.map((n, i) => [c.nakName(i), t(NAK_GROUP_NAME[n.group]), t(n.agenda), t(n.parent), t(n.hidden)]) },
    { kind: 'table', title: h('Groups', 'समूह'), head: [h('Group', 'समूह'), h('Nakshatras', 'नक्षत्र')], rows: GROUPS.map((g) => [t(NAK_GROUP_NAME[g]), NAK_CHILD.flatMap((n, i) => (n.group === g ? [c.nakName(i)] : [])).join(', ')]) },
    { kind: 'callout', tone: 'info', text: h('The class named four groups (blessing: Pushya, Anuradha, Uttara Bhadrapada, Revati; neutral: Hasta, Shravana, Uttara Phalguni, Swati; heavy debt: Ashlesha, Moola, Ardra, Jyeshtha, Bharani; mixed: Rohini, Chitra, Vishakha, Purva Ashadha …). The rest are placed by their agenda.', 'कक्षा ने चार समूह बताए (आशीर्वाद: पुष्य, अनुराधा, उत्तर भाद्रपद, रेवती; सम: हस्त, श्रवण, उत्तर फाल्गुनी, स्वाति; भारी ऋण: आश्लेषा, मूल, आर्द्रा, ज्येष्ठा, भरणी; मिश्रित: रोहिणी, चित्रा, विशाखा, पूर्वाषाढ़ा …)। बाकी उनके उद्देश्य से रखे गए।') },
  ])

  // 7 ── D7
  add('d7', bi('D7 — child by child', 'D7 — संतान दर संतान'), bi('Which house reads which child, the four kinds, and the seven parts.', 'कौन सा भाव कौन सी संतान पढ़ता है, चार प्रकार, और सात भाग।'), [
    { kind: 'table', title: h('Child by D7 house', 'D7 भाव अनुसार संतान'), head: [h('Child', 'संतान'), h('D7 house', 'D7 भाव')], rows: CHILD_HOUSES.map((hh, i) => [String(i + 1), String(hh)]) },
    { kind: 'table', title: h('Four kinds', 'चार प्रकार'), head: [h('Kind', 'प्रकार'), h('Meaning', 'अर्थ')], rows: KINDS.map((k) => [t(CHILD_KIND[k].name), t(CHILD_KIND[k].text)]) },
    { kind: 'table', title: h('The seven parts of a sign (odd signs; reversed in even)', 'राशि के सात भाग (विषम राशि; सम में उल्टा)'), head: [h('Part', 'भाग'), h('Deity', 'देवता'), h('Nature', 'स्वभाव')], rows: D7_PARTS.map((p, i) => [String(i + 1), t(p.name), t(p.nature)]) },
  ])

  // 8 ── Timing
  add('timing', bi('Timing', 'समय'), bi('Dasha, Jupiter\'s transit and the Moon.', 'दशा, गुरु का गोचर और चंद्र।'), [])

  // 9 ── Sphuta
  add('sphuta', bi('Beej and kshetra sphuta', 'बीज और क्षेत्र स्फुट'), bi('The seed and the field as single points.', 'बीज और क्षेत्र एक-एक बिंदु के रूप में।'), [
    { kind: 'table', head: [h('Sphuta', 'स्फुट'), h('Planets', 'ग्रह'), h('Shows', 'दिखाता है')], rows: [
      [h('Beej (male)', 'बीज (पुरुष)'), [c.gName('Su'), c.gName('Ve'), c.gName('Ju')].join(' + '), h('Seed quality and life-giving capacity', 'बीज की गुणवत्ता और जीवन देने की क्षमता')],
      [h('Kshetra (female)', 'क्षेत्र (स्त्री)'), [c.gName('Mo'), c.gName('Ma'), c.gName('Ju')].join(' + '), h('Ovum, the womb and the ability to conceive', 'अंडाणु, गर्भ और गर्भधारण की क्षमता')],
    ] },
  ])

  // 10 ── Fertility
  add('fertility', bi('Fertility — man and woman', 'प्रजनन — पुरुष और स्त्री'), bi('The planets of the body, the combinations, the nakshatras and the karmic causes.', 'शरीर के ग्रह, योग, नक्षत्र और कर्म के कारण।'), [
    { kind: 'table', title: h('Planets of the body', 'शरीर के ग्रह'), head: [h('Planet', 'ग्रह'), h('Role', 'भूमिका'), h('Man', 'पुरुष'), h('Woman', 'स्त्री')], rows: FERTILITY_ROLE.map((r) => [c.gName(r.id), t(r.role), t(r.male), t(r.female)]) },
    { kind: 'table', title: h('Nakshatras of the Moon, Venus or Mars (woman)', 'चंद्र, शुक्र या मंगल के नक्षत्र (स्त्री)'), head: [h('Nakshatra', 'नक्षत्र'), h('Reading', 'पठन')], rows: Object.entries(FEMALE_NAK).map(([i, x]) => [c.nakName(Number(i)), t(x!)]) },
    { kind: 'list', title: h('Kinds of infertility', 'बांझपन के प्रकार'), items: INFERTILITY_TYPES.map(t) },
  ])

  // 11 ── Yogas
  add('yogas', bi('Blessing, curse and spirit yogas', 'आशीर्वाद, शाप और प्रेत योग'), bi('The class yogas; the Yogas tab checks each condition in the chart.', 'कक्षा के योग; योग टैब कुंडली में हर शर्त जांचता है।'), [
    { kind: 'list', title: h('Divine blessing', 'दैवी आशीर्वाद'), items: yogaIds('b').map((id) => t(YOGA[id])) },
    { kind: 'list', title: h('Spiritual curse (shaap)', 'आध्यात्मिक शाप'), items: yogaIds('c').map((id) => t(YOGA[id])) },
    { kind: 'list', title: h('Spirits and negative energy', 'प्रेत और नकारात्मक ऊर्जा'), items: yogaIds('s').map((id) => t(YOGA[id])) },
  ])

  // 12 ── Remedies
  add('remedies', bi('Remedies', 'उपाय'), bi('By the planet that presses the 5th.', '5वें पर दबाव डालने वाले ग्रह के अनुसार।'), [
    { kind: 'table', head: [h('Planet', 'ग्रह'), h('Remedy', 'उपाय')], rows: NINE.map((p) => [c.gName(p), t(REMEDY[p])]) },
  ])

  // 13 ── Adoption
  add('adoption', bi('Adoption', 'गोद लेना'), bi('Houses, rules, D7 and D9, age windows and gender.', 'भाव, नियम, D7 और D9, उम्र की खिड़कियां और लिंग।'), [
    { kind: 'table', title: h('Which house holds which child', 'कौन सा भाव कौन सी संतान'), head: [h('House', 'भाव'), h('Child', 'संतान')], rows: ADOPT_HOUSE.map((x) => [String(x.house), t(x.text)]) },
    { kind: 'table', title: h('Age windows by planet', 'ग्रह अनुसार उम्र की खिड़की'), head: [h('Planet', 'ग्रह'), h('Ages', 'उम्र')], rows: NINE.filter((p) => ADOPT_AGE[p].from > 0).map((p) => [c.gName(p), `${ADOPT_AGE[p].from}${ADOPT_AGE[p].to ? `–${ADOPT_AGE[p].to}` : '+'}`]).concat([[c.gName('Ju'), h('any age', 'कोई भी उम्र')]]) },
    { kind: 'table', title: h('Age and karmic flavour', 'उम्र और कर्म का रंग'), head: [h('Ages', 'उम्र'), h('Flavour', 'रंग')], rows: AGE_FLAVOUR.map((a) => [`${a.from}${a.to ? `–${a.to}` : '+'}`, t(a.text)]) },
    { kind: 'table', title: h('Why: the sign of the D9 5th lord', 'कारण: D9 के 5वें स्वामी की राशि'), head: [h('Sign', 'राशि'), h('Reason', 'कारण')], rows: Object.entries(ADOPT_REASON).map(([s, x]) => [c.signName(Number(s)), t(x!)]) },
    { kind: 'table', title: h('Janma nakshatra hints', 'जन्म नक्षत्र के संकेत'), head: [h('Nakshatra', 'नक्षत्र'), h('Hint', 'संकेत')], rows: Object.entries(ADOPT_NAK).map(([i, x]) => [c.nakName(Number(i)), t(x!)]) },
  ])

  // 14 ── Special
  add('special', bi('Pregnancy and special cases', 'गर्भावस्था और विशेष स्थितियां'), bi('Twins, premature birth, miscarriage between children, IVF and surrogacy.', 'जुड़वां, समय से पहले जन्म, संतानों के बीच गर्भपात, आईवीएफ और सरोगेसी।'), [])

  // 15 ── Twelve kinds of sons
  add('putra', bi('Twelve kinds of sons', 'बारह प्रकार के पुत्र'), bi('The classical list of how a child comes into a family.', 'संतान परिवार में कैसे आती है, उसकी शास्त्रीय सूची।'), [
    { kind: 'table', head: [h('Kind', 'प्रकार'), h('Meaning', 'अर्थ')], rows: PUTRA_TYPES.map((p) => [t(p.name), t(p.text)]) },
  ])

  // 16 ── Counsel
  add('counsel', bi('The astrologer\'s care', 'ज्योतिषी की सावधानी'), bi('How to speak about children.', 'संतान के बारे में कैसे बोलें।'), [])

  // 17 ── Cases
  add('cases', bi('Cases from class', 'कक्षा के केस'), bi('Anonymised: no names and no birth details, only the combinations and what they showed.', 'नाम और जन्म विवरण हटाए गए: केवल योग और उन्होंने क्या दिखाया।'), [
    { kind: 'cases', items: CASES.map((x) => ({ title: t(x.title), text: t(x.text) })) },
  ])

  // 18 ── Homework
  add('homework', bi('Homework', 'गृहकार्य'), bi('Questions the class set.', 'कक्षा के दिए प्रश्न।'), [
    { kind: 'list', items: HOMEWORK.map(t) },
    { kind: 'callout', tone: 'warn', title: h('Not in this lab yet', 'अभी इस लैब में नहीं'), text: h('Promised for later classes: the Parashari shlokas on santaan decoded in full, the adhana (conception) chart worked step by step, and the age-by-age activation of a child in the parent\'s chart. Marriage, black-magic and death-rite discussions from these classes belong to other labs; personal stories of the teacher and students were left out.', 'बाद की कक्षाओं के लिए कहा गया: संतान पर पराशर के श्लोक पूरे खोलकर, आधान (गर्भधारण) कुंडली चरण दर चरण, और माता-पिता की कुंडली में संतान की उम्र अनुसार सक्रियता। इन कक्षाओं की विवाह, काला जादू और अंतिम संस्कार की चर्चाएं दूसरी लैब की हैं; शिक्षक और विद्यार्थियों की निजी कहानियां छोड़ दी गईं।') },
  ])

  return sections
}
