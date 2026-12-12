// ─────────────────────────────────────────────────────────────
//  src/lib/engine/professionLab/notesLibrary.ts
//  Profession Lab notes library: every class teaching in one
//  place — key notes, mind maps, reference tables, lists and the
//  anonymised cases. Built from the knowledge tables so the notes
//  and the analysis never drift apart; every NOTES section lands
//  in exactly one library section. Pure. Server only
//  (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'
import type { NoteBlock } from '@/lib/engine/medicalLab/notesLibrary'
import {
  CASES, COMBOS, ELEMENT_STYLE, GANA_INFO, HOUSE_FIELD, HOUSE_THEME, MEDICAL_COMBOS, MEDICAL_ROLES, METHOD, NAK_CAREER,
  NAK_GANA, NAK_GROUP_INFO, NAK_SPECIAL, NINE, NOTES, PADA_STYLE, PLANET_NAK, PLANET_ROLE, PLANET_WORK, RECIPES,
  SIGN_ELEMENT, SIGN_INCOME, SIGN_SPECIAL, SIGN_STYLE, bi, type Bi, type ComboGroup, type Element, type NakGroup,
} from '@/lib/engine/professionLab/knowledge'

export type { NoteBlock }
export interface LibrarySection { id: string; title: string; intro: string; blocks: NoteBlock[] }

/** What the library needs from the lab context. */
export interface LibCtx {
  t: (x: Bi) => string
  gName: (id: string) => string
  signName: (r: number) => string
  nakName: (i: number) => string
}

const NAK_LORDS: GrahaId[] = ['Ke', 'Ve', 'Su', 'Mo', 'Ma', 'Ra', 'Ju', 'Sa', 'Me']

const ELEMENT_NAME: Record<Element, Bi> = { fire: bi('Fire', 'अग्नि'), earth: bi('Earth', 'पृथ्वी'), air: bi('Air', 'वायु'), water: bi('Water', 'जल') }

const COMBO_GROUP: Record<ComboGroup, Bi> = {
  tech: bi('Tech and digital', 'तकनीक और डिजिटल'),
  media: bi('Media and creative', 'मीडिया और रचनात्मक'),
  business: bi('Business and finance', 'व्यापार और वित्त'),
  authority: bi('Authority and service', 'अधिकार और सेवा'),
  healing: bi('Healing and care', 'उपचार और देखभाल'),
  technical: bi('Technical and engineering', 'तकनीकी और इंजीनियरिंग'),
  medical: bi('Medical', 'चिकित्सा'),
}

const GROUP_ORDER: NakGroup[] = ['starter', 'builder', 'analyser', 'destroyer', 'controller', 'networker', 'performer', 'strategist', 'listener']

/** NOTES sections, by library section. Every NOTES id must appear here once (tested). */
export const LIBRARY_NOTES: Record<string, string[]> = {
  foundation: ['basics', 'three', 'layers', 'hierarchy', 'psychology'],
  karma: ['karma', 'flow', 'cycle'],
  houses: ['house-fields', 'av-career'],
  planets: ['planet-work', 'indicators', 'today', 'mars', 'functional', 'chain'],
  signs: ['pillars', 'sign-income'],
  nakshatras: ['nakshatra', 'pada'],
  combos: ['streams', 'sectors', 'classical'],
  d10: ['d10'],
  money: ['business-traits', 'roles', 'politics'],
  recipes: ['recipes', 'medical'],
  family: ['family', 'education'],
  timing: ['timing'],
  rules: ['rules'],
  counsel: ['counsel'],
}

export function buildProfessionLibrary(c: LibCtx): LibrarySection[] {
  const t = (x: Bi) => c.t(x)
  const h = (en: string, hi: string) => c.t(bi(en, hi))
  const planets = (ids: readonly string[]) => ids.map((p) => c.gName(p)).join(' + ')
  const houses = (hs: readonly number[]) => hs.length ? hs.join(', ') : '—'
  const noteLists = (id: string): NoteBlock[] => (LIBRARY_NOTES[id] ?? []).flatMap((nid) => {
    const s = NOTES.find((x) => x.id === nid)
    return s ? [{ kind: 'list' as const, title: t(s.title), items: s.items.map(t) }] : []
  })

  const sections: LibrarySection[] = []
  const add = (id: string, title: Bi, intro: Bi, blocks: NoteBlock[]) =>
    sections.push({ id, title: t(title), intro: t(intro), blocks: [...blocks, ...noteLists(id)] })

  // 1 ── Key notes: the whole course on one page
  add('key', bi('Key notes', 'मुख्य नोट्स'), bi('The whole course on one page: the points to revise before reading any chart.', 'पूरा पाठ्यक्रम एक पन्ने पर: कोई भी कुंडली पढ़ने से पहले दोहराने वाले बिंदु।'), [
    { kind: 'mindmap', title: h('Reading a profession', 'पेशे का पठन'), root: h('Profession', 'पेशा'), branches: [
      { label: h('Foundation', 'आधार'), items: [h('lagna and its lord: the person', 'लग्न और लग्नेश: व्यक्ति'), h('10th and its lord: the karma', '10वां और दशमेश: कर्म'), h('6th against 7th: job or business', '6वां बनाम 7वां: नौकरी या व्यापार')] },
      { label: h('Skill and income', 'कौशल और आय'), items: [h('3rd and 5th: skill', '3रा और 5वां: कौशल'), h('2nd and 11th: income', '2रा और 11वां: आय'), h('4, 8, 9, 12: muscles and bones', '4, 8, 9, 12: मांसपेशी और हड्डियां')] },
      { label: h('Three pillars', 'तीन स्तंभ'), items: [h('planet: what (the skill)', 'ग्रह: क्या (कौशल)'), h('house: where (the field)', 'भाव: कहां (क्षेत्र)'), h('sign: how (the style)', 'राशि: कैसे (शैली)')] },
      { label: h('Nakshatra: about 70%', 'नक्षत्र: लगभग 70%'), items: [h('10th lord: blueprint', 'दशमेश: खाका'), h('Moon: satisfaction', 'चंद्र: संतोष'), h('Rahu: sudden rise or fall', 'राहु: अचानक उत्थान या पतन'), h('pada: style of execution', 'पाद: काम की शैली')] },
      { label: h('Confirm', 'पुष्टि'), items: [h('D10: how and how far', 'डी10: कैसे और कितना'), h('D9 and D2 support', 'डी9 और डी2 सहारा'), h('ashtakavarga points', 'अष्टकवर्ग अंक')] },
      { label: h('Timing', 'समय'), items: [h('dasha opens', 'दशा खोलती है'), h('transit on natal degree triggers', 'जन्म अंश पर गोचर ट्रिगर'), h('entry, growth, break, peak', 'प्रवेश, वृद्धि, विराम, शिखर')] },
    ] },
    { kind: 'list', title: h('Ten things never to forget', 'दस बातें जो कभी न भूलें'), items: [
      h('A planet is never the profession: it is the skill, mindset, karma or industry.', 'ग्रह कभी पेशा नहीं: वह कौशल, मानसिकता, कर्म या उद्योग है।'),
      h('Only three things make a career: decision, mindset and timing.', 'करियर तीन चीज़ों से बनता है: निर्णय, मानसिकता और समय।'),
      h('Catch the psychology first (the Moon), then the pattern, significations last.', 'पहले मानसिकता पकड़ें (चंद्र), फिर पैटर्न, कारकत्व सबसे अंत में।'),
      h('Functional lordship is greater than natural nature; context fools people.', 'कार्यात्मक स्वामित्व प्राकृतिक स्वभाव से बड़ा; संदर्भ लोगों को भटकाता है।'),
      h('Rahu decides the future profession, Jupiter the traditional one, Saturn the duration.', 'राहु भविष्य का पेशा तय करता है, गुरु पारंपरिक, शनि अवधि।'),
      h('Mars starts, Saturn finishes: strong Mars with weak Saturn does not last.', 'मंगल शुरू करता है, शनि पूरा करता है: प्रबल मंगल और कमज़ोर शनि टिकता नहीं।'),
      h('The 11th multiplies whatever it touches.', '11वां जिसे छूता है उसे गुणा कर देता है।'),
      h('D10 only confirms what D1 promises; no D1 business yoga, no D10 business.', 'डी10 केवल डी1 के वादे की पुष्टि करता है; डी1 में व्यापार योग नहीं तो डी10 में भी नहीं।'),
      h('Ask what a profession demands and the yoga builds itself.', 'पूछें कि पेशा क्या मांगता है, योग अपने आप बन जाता है।'),
      h('Predict five to seven years, name the stages, never frighten.', 'पांच से सात साल बताएं, चरण बताएं, कभी डराएं नहीं।'),
    ] },
    { kind: 'table', title: h('The method, in order', 'विधि, क्रम से'), head: [h('Step', 'चरण'), h('Look at', 'क्या देखें'), h('Houses', 'भाव'), h('Why', 'क्यों')],
      rows: METHOD.map((m, i) => [String(i + 1), t(m.title), houses(m.houses), t(m.text)]) },
  ])

  // 2 ── Foundation
  add('foundation', bi('Profession and mindset', 'पेशा और मानसिकता'), bi('What a profession is, the three forces behind every career and how the climb works.', 'पेशा क्या है, हर करियर के पीछे की तीन शक्तियां और चढ़ाई कैसे होती है।'), [
    { kind: 'mindmap', title: h('Decision, mindset, timing', 'निर्णय, मानसिकता, समय'), root: h('Career', 'करियर'), branches: [
      { label: h('Decision', 'निर्णय'), items: [h('five points for a student', 'विद्यार्थी के पांच मोड़'), h('karma first, desire later', 'पहले कर्म, बाद में इच्छा')] },
      { label: h('Mindset', 'मानसिकता'), items: [h('the dominant planet prepares it', 'प्रबल ग्रह उसे बनाता है'), h('the Moon: satisfaction', 'चंद्र: संतोष')] },
      { label: h('Timing', 'समय'), items: [h('dasha and transit', 'दशा और गोचर'), h('breaks and turns run on it', 'विराम और मोड़ इसी पर')] },
    ] },
    { kind: 'table', title: h('Bottom, middle, top', 'नीचे, बीच, शीर्ष'), head: [h('Stage', 'चरण'), h('What it takes', 'क्या चाहिए')], rows: [
      [h('Bottom to middle', 'नीचे से बीच'), h('the comfortable phase — everyone gets there', 'आरामदायक चरण — सब पहुंचते हैं')],
      [h('Middle to top', 'बीच से शीर्ष'), h('10th lord dignity, a strong 10th, Saturn, dasha support, an 11th aligned with the 10th', 'दशमेश की गरिमा, प्रबल 10वां, शनि, दशा का साथ, 10वें से मेल खाता 11वां')],
    ] },
  ])

  // 3 ── Karma
  add('karma', bi('Karma and its circuit', 'कर्म और उसका परिपथ'), bi('The three layers of karma, how past karma becomes today\'s work, and the professional cycle.', 'कर्म की तीन परतें, पिछला कर्म आज का काम कैसे बनता है, और पेशे का चक्र।'), [
    { kind: 'mindmap', title: h('The karma circuit', 'कर्म का परिपथ'), root: h('Karma', 'कर्म'), branches: [
      { label: h('5th: memory', '5वां: स्मृति'), items: [h('stored past karma', 'संचित पिछला कर्म'), h('hidden talent', 'छिपी प्रतिभा')] },
      { label: h('9th: filter', '9वां: छलनी'), items: [h('turns it into destiny', 'उसे भाग्य बनाता है'), h('father, dharma', 'पिता, धर्म')] },
      { label: h('Mars: trigger', 'मंगल: ट्रिगर'), items: [h('physical, mental, dharmic', 'शारीरिक, मानसिक, धार्मिक'), h('starts, takes the risk', 'शुरू करता है, जोखिम लेता है')] },
      { label: h('10th: execution', '10वां: क्रियान्वयन'), items: [h('the work you now do', 'जो काम अब करना है'), h('visible karma', 'दिखने वाला कर्म')] },
      { label: h('Saturn: result', 'शनि: परिणाम'), items: [h('the judge', 'न्यायाधीश'), h('reality checks, duration', 'वास्तविकता की जांच, अवधि')] },
    ] },
    { kind: 'table', title: h('Three layers of karma', 'कर्म की तीन परतें'), head: [h('Layer', 'परत'), h('Meaning', 'अर्थ'), h('Read from', 'कहां से पढ़ें')], rows: [
      [h('Prarabdha', 'प्रारब्ध'), h('the fixed work pattern that repeats', 'तय कार्य पैटर्न जो दोहराता है'), h('D1 10th and its lord', 'डी1 का 10वां और दशमेश')],
      [h('Kriyamana', 'क्रियमाण'), h('the current action', 'वर्तमान कर्म'), 'D10'],
      [h('Sanchita', 'संचित'), h('the hidden talent', 'छिपी प्रतिभा'), h('nakshatras of the Moon and the 10th lord', 'चंद्र और दशमेश के नक्षत्र')],
    ] },
    { kind: 'callout', tone: 'info', title: h('Direction of karma', 'कर्म की दिशा'), text: h('Lagna lord (personality), 10th lord (karma) and the Moon (emotional engagement): all three aligned, nothing stops success; a clash gives confusion and quick shifts.', 'लग्नेश (व्यक्तित्व), दशमेश (कर्म) और चंद्र (भावनात्मक जुड़ाव): तीनों मिलें तो सफलता नहीं रुकती; टकराव हो तो भ्रम और जल्दी बदलाव।') },
  ])

  // 4 ── Houses
  add('houses', bi('Houses as fields of work', 'काम के क्षेत्र के रूप में भाव'), bi('What each house means for a career, the field it opens, and the money houses.', 'करियर में हर भाव का अर्थ, वह कौन सा क्षेत्र खोलता है, और धन भाव।'), [
    { kind: 'table', title: h('Twelve houses', 'बारह भाव'), head: [h('House', 'भाव'), h('Theme', 'विषय'), h('Field', 'क्षेत्र')],
      rows: Array.from({ length: 12 }, (_, i) => [String(i + 1), t(HOUSE_THEME[i + 1]!), t(HOUSE_FIELD[i + 1]!)]) },
    { kind: 'mindmap', title: h('Money and work houses', 'धन और काम के भाव'), root: h('Houses', 'भाव'), branches: [
      { label: h('Money houses', 'धन भाव'), items: ['2, 6, 10, 11'] },
      { label: h('Lakshmi houses', 'लक्ष्मी भाव'), items: ['1, 5, 9'] },
      { label: h('Job', 'नौकरी'), items: [h('6th (and the 10th)', '6वां (और 10वां)')] },
      { label: h('Business', 'व्यापार'), items: [h('7th, 3rd, 2nd, 11th', '7वां, 3रा, 2रा, 11वां')] },
      { label: h('Speculation', 'सट्टा'), items: ['5, 8, 11 (+9)'] },
      { label: h('Karmic houses', 'कार्मिक भाव'), items: ['5, 6, 8, 9, 10, 12'] },
    ] },
  ])

  // 5 ── Planets
  add('planets', bi('Planets: role, skill and work', 'ग्रह: भूमिका, कौशल और काम'), bi('A planet gives a role and a skill, never a profession by itself.', 'ग्रह भूमिका और कौशल देता है, अपने आप पेशा नहीं।'), [
    { kind: 'table', title: h('Planet roles', 'ग्रहों की भूमिका'), head: [h('Planet', 'ग्रह'), h('Role', 'भूमिका'), h('Psychology', 'मानसिकता'), h('Domains', 'क्षेत्र'), h('In the D10', 'डी10 में')],
      rows: NINE.map((p) => { const r = PLANET_ROLE[p]!; return [c.gName(p), t(r.role), t(r.psychology), t(r.domains), t(r.d10)] }) },
    { kind: 'table', title: h('Skill, work and study', 'कौशल, काम और पढ़ाई'), head: [h('Planet', 'ग्रह'), h('Skill', 'कौशल'), h('Work', 'काम'), h('Study', 'पढ़ाई')],
      rows: NINE.map((p) => { const w = PLANET_WORK[p]!; return [c.gName(p), t(w.skill), t(w.work), t(w.study)] }) },
    { kind: 'mindmap', title: h('Invisible indicators', 'अदृश्य संकेतक'), root: h('Indicators', 'संकेतक'), branches: [
      { label: c.gName('Ra'), items: [h('the future profession', 'भविष्य का पेशा'), h('no politician without it', 'इसके बिना राजनेता नहीं')] },
      { label: c.gName('Ju'), items: [h('the traditional profession', 'पारंपरिक पेशा'), h('recovery in the same business', 'उसी व्यापार में वापसी')] },
      { label: c.gName('Sa'), items: [h('duration in a field', 'क्षेत्र में अवधि'), h('success after 35', '35 के बाद सफलता')] },
      { label: c.gName('Mo'), items: [h('satisfaction', 'संतोष')] },
      { label: c.gName('Ma'), items: [h('the battlefield', 'रणभूमि'), h('only Saturn balances it', 'केवल शनि संतुलित करता है')] },
      { label: c.gName('Su'), items: [h('authority, the boss', 'अधिकार, बॉस')] },
    ] },
    { kind: 'table', title: h('Mars and Saturn', 'मंगल और शनि'), head: [h('Mars', 'मंगल'), h('Saturn', 'शनि'), h('Result', 'परिणाम')], rows: [
      [h('strong', 'प्रबल'), h('weak', 'कमज़ोर'), h('starts but cannot sustain', 'शुरू करता है पर टिका नहीं पाता')],
      [h('weak', 'कमज़ोर'), h('strong', 'प्रबल'), h('plans the framework, slow to act; once started, finishes', 'ढांचा बनाता है, काम में धीमा; शुरू हुआ तो पूरा करता है')],
      [h('balanced', 'संतुलित'), h('balanced', 'संतुलित'), h('starts, results come late', 'शुरू होता है, परिणाम देर से')],
    ] },
  ])

  // 6 ── Signs
  add('signs', bi('Signs: the style', 'राशियां: शैली'), bi('The sign is how the work is done and how the income is made.', 'राशि बताती है काम कैसे होता है और आय कैसे बनती है।'), [
    { kind: 'mindmap', title: h('Three pillars', 'तीन स्तंभ'), root: h('Career DNA', 'करियर डीएनए'), branches: [
      { label: h('Planet', 'ग्रह'), items: [h('what — the skill', 'क्या — कौशल')] },
      { label: h('House', 'भाव'), items: [h('where — the field', 'कहां — क्षेत्र')] },
      { label: h('Sign', 'राशि'), items: [h('how — the style', 'कैसे — शैली')] },
      { label: h('Nodes', 'राहु-केतु'), items: [h('distort or amplify', 'विकृत या बढ़ाते हैं')] },
    ] },
    { kind: 'table', title: h('Twelve signs', 'बारह राशियां'), head: [h('Sign', 'राशि'), h('Element', 'तत्व'), h('Style', 'शैली'), h('Income', 'आय')],
      rows: Array.from({ length: 12 }, (_, i) => [c.signName(i + 1), t(ELEMENT_NAME[SIGN_ELEMENT(i + 1)]), t(SIGN_STYLE[i + 1]!), t(SIGN_INCOME[i + 1]!)]) },
    { kind: 'list', title: h('Elements', 'तत्व'), items: (['fire', 'earth', 'air', 'water'] as const).map((e) => t(ELEMENT_STYLE[e])) },
    { kind: 'list', title: h('A planet in a sign', 'राशि में ग्रह'), items: SIGN_SPECIAL.map((x) => t(x.text)) },
  ])

  // 7 ── Nakshatras
  const groupMembers = (g: NakGroup) => NAK_CAREER.map((k, i) => (k.group === g ? c.nakName(i) : null)).filter(Boolean).join(', ')
  add('nakshatras', bi('Nakshatras and padas', 'नक्षत्र और पाद'), bi('About 70% of a profession is fixed by the nakshatras: the planet gives the skill, the nakshatra the behaviour, the pada the style.', 'पेशे का लगभग 70% नक्षत्र तय करते हैं: ग्रह कौशल देता है, नक्षत्र व्यवहार, पाद शैली।'), [
    { kind: 'mindmap', title: h('Four layers', 'चार परतें'), root: h('Nakshatra reading', 'नक्षत्र पठन'), branches: [
      { label: h('Planet', 'ग्रह'), items: [h('the skill', 'कौशल')] },
      { label: h('Nakshatra', 'नक्षत्र'), items: [h('the behaviour', 'व्यवहार'), h('10th lord, Moon, Rahu', 'दशमेश, चंद्र, राहु')] },
      { label: h('House', 'भाव'), items: [h('the field', 'क्षेत्र')] },
      { label: h('Dasha', 'दशा'), items: [h('the timing', 'समय')] },
      { label: h('Pada', 'पाद'), items: [h('navamsha sign: the style', 'नवांश राशि: शैली')] },
    ] },
    { kind: 'table', title: h('Three ganas', 'तीन गण'), head: [h('Gana', 'गण'), h('Theme', 'विषय'), h('Trap', 'जाल'), h('Fix', 'उपाय'), h('Nakshatras', 'नक्षत्र')],
      rows: (['dev', 'manushya', 'rakshasa'] as const).map((g) => [t(GANA_INFO[g].name), t(GANA_INFO[g].theme), t(GANA_INFO[g].pitfall), t(GANA_INFO[g].fix),
        NAK_GANA.map((x, i) => (x === g ? c.nakName(i) : null)).filter(Boolean).join(', ')]) },
    { kind: 'table', title: h('Nine groups', 'नौ समूह'), head: [h('Group', 'समूह'), h('Role', 'भूमिका'), h('Nakshatras', 'नक्षत्र')],
      rows: GROUP_ORDER.map((g) => [t(NAK_GROUP_INFO[g].name), t(NAK_GROUP_INFO[g].role), groupMembers(g)]) },
    { kind: 'table', title: h('The 27 nakshatras in the profession', 'पेशे में 27 नक्षत्र'), head: [h('#', '#'), h('Nakshatra', 'नक्षत्र'), h('Lord', 'स्वामी'), h('Gana', 'गण'), h('Group', 'समूह'), h('Energy', 'ऊर्जा'), h('Style', 'शैली'), h('Power', 'शक्ति'), h('Fields', 'क्षेत्र')],
      rows: NAK_CAREER.map((k, i) => [String(i + 1), c.nakName(i), c.gName(NAK_LORDS[i % 9]!), t(GANA_INFO[NAK_GANA[i]!].name), k.group ? t(NAK_GROUP_INFO[k.group].name) : '—', t(k.core), t(k.style), t(k.power), t(k.fields)]) },
    { kind: 'table', title: h('Pada by navamsha sign', 'नवांश राशि से पाद'), head: [h('Navamsha sign', 'नवांश राशि'), h('Style of execution', 'काम की शैली')],
      rows: Array.from({ length: 12 }, (_, i) => [c.signName(i + 1), t(PADA_STYLE[i + 1]!)]) },
    { kind: 'table', title: h('A planet in a nakshatra', 'नक्षत्र में ग्रह'), head: [h('Planet', 'ग्रह'), h('Nakshatra', 'नक्षत्र'), h('Reading', 'अर्थ')],
      rows: [...PLANET_NAK.map((x) => [c.gName(x.planet), c.nakName(x.nak), t(x.text)]), ...NAK_SPECIAL.map((x) => [planets(x.planets), c.nakName(x.nak), t(x.text)])] },
  ])

  // 8 ── Combinations
  const groups = [...new Set(COMBOS.map((x) => x.group))]
  add('combos', bi('Planet combinations and streams', 'ग्रह योग और विषय वर्ग'), bi('Pairs and triples that point to a field, the study streams, and each sector\'s base planet.', 'जोड़े और तिकड़ी जो क्षेत्र दिखाते हैं, पढ़ाई के वर्ग, और हर क्षेत्र का आधार ग्रह।'), [
    { kind: 'mindmap', title: h('Streams', 'विषय वर्ग'), root: h('Study stream', 'पढ़ाई का वर्ग'), branches: [
      { label: planets(['Me', 'Ju']), items: [h('accounts, law, finance', 'लेखा, कानून, वित्त')] },
      { label: planets(['Me', 'Ma']), items: [h('engineering, science', 'इंजीनियरिंग, विज्ञान')] },
      { label: planets(['Me', 'Ve']), items: [h('media, design, interiors', 'मीडिया, डिज़ाइन, इंटीरियर')] },
      { label: planets(['Me', 'Sa']), items: [h('architecture (+ Mars)', 'वास्तुकला (+ मंगल)')] },
      { label: planets(['Ju', 'Su']), items: [h('civil services', 'सिविल सेवा')] },
      { label: planets(['Ra', 'Me']), items: [h('digital, software, hardware', 'डिजिटल, सॉफ्टवेयर, हार्डवेयर')] },
    ] },
    ...groups.map((g): NoteBlock => ({ kind: 'table', title: t(COMBO_GROUP[g]), head: [h('Planets', 'ग्रह'), h('Houses', 'भाव'), h('Fields', 'क्षेत्र'), h('Note', 'टिप्पणी')],
      rows: COMBOS.filter((x) => x.group === g).map((x) => [planets(x.planets), houses(x.houses), t(x.fields), t(x.note)]) })),
  ])

  // 9 ── D10
  add('d10', bi('D10 and the vargas', 'डी10 और वर्ग'), bi('D1 promises, D10 confirms how and how far.', 'डी1 वादा करता है, डी10 पुष्टि करता है कैसे और कितना।'), [
    { kind: 'table', title: h('D1 against D10', 'डी1 बनाम डी10'), head: ['D1', 'D10', h('Career', 'करियर')], rows: [
      [h('strong', 'प्रबल'), h('strong', 'प्रबल'), h('distinguished, aligned', 'विशिष्ट, संरेखित')],
      [h('strong', 'प्रबल'), h('weak', 'कमज़ोर'), h('struggle', 'संघर्ष')],
      [h('weak', 'कमज़ोर'), h('strong', 'प्रबल'), h('early struggle, later a good rise', 'शुरू में संघर्ष, बाद में अच्छी उन्नति')],
      [h('weak', 'कमज़ोर'), h('weak', 'कमज़ोर'), h('an unstable career', 'अस्थिर करियर')],
    ] },
  ])

  // 10 ── Money, business, politics
  add('money', bi('Job, business, money and politics', 'नौकरी, व्यापार, धन और राजनीति'), bi('What a business person needs, money roles, and how politics is read.', 'व्यापारी को क्या चाहिए, धन वाली भूमिकाएं, और राजनीति कैसे पढ़ें।'), [
    { kind: 'mindmap', title: h('Job or business', 'नौकरी या व्यापार'), root: h('Mode of work', 'काम का तरीका'), branches: [
      { label: h('Job', 'नौकरी'), items: [h('6th stronger, 6th dasha running', '6वां प्रबल, 6वें की दशा'), h('10th and 6th strong in points', 'अंकों में 10वां और 6वां प्रबल')] },
      { label: h('Business', 'व्यापार'), items: [h('3rd and 7th lords with Mars', 'मंगल के साथ 3रे और 7वें के स्वामी'), h('7th and 11th: clients', '7वां और 11वां: ग्राहक')] },
      { label: h('Both', 'दोनों'), items: [h('Mercury on the 6th and 7th: side business', '6वें और 7वें पर बुध: साइड व्यापार')] },
      { label: h('Leaks', 'रिसाव'), items: [h('10th lord in the 12th', '12वें में दशमेश'), h('7th lord in the 6th', '6वें में सप्तमेश')] },
    ] },
    { kind: 'table', title: h('Ashtakavarga for the career', 'करियर के लिए अष्टकवर्ग'), head: [h('Pattern', 'पैटर्न'), h('Meaning', 'अर्थ')], rows: [
      [h('10th fewer points than the 11th', '10वें में 11वें से कम अंक'), h('you earn more than the work you put in', 'मेहनत से अधिक कमाई')],
      [h('11th fewer than the 10th', '11वें में 10वें से कम'), h('income not justified by the work', 'काम के अनुसार आय नहीं')],
      [h('6th at least 24', '6वें में कम से कम 24'), h('enough for service; 40 is too good', 'सेवा के लिए पर्याप्त; 40 बहुत अच्छा')],
      [h('10th and 6th strong', '10वां और 6वां प्रबल'), h('a job cannot be avoided', 'नौकरी टल नहीं सकती')],
      [h('10th and 7th strong', '10वां और 7वां प्रबल'), h('business comes', 'व्यापार आता है')],
      [h('5th, 9th and 10th linked', '5, 9, 10 जुड़े'), h('fame in whatever you do', 'जो भी करें उसमें यश')],
    ] },
  ])

  // 11 ── Recipes
  add('recipes', bi('Profession recipes', 'पेशों के नुस्खे'), bi('Ask what a profession demands; the combination builds itself.', 'पूछें कि पेशा क्या मांगता है; योग अपने आप बनता है।'), [
    { kind: 'table', title: h('Recipes the lab checks', 'लैब जिन नुस्खों को जांचती है'), head: [h('Profession', 'पेशा'), h('Ingredients', 'घटक'), h('Note', 'टिप्पणी')],
      rows: RECIPES.map((r) => [t(r.name), r.parts.map((p) => t(p.why)).join('; '), t(r.note)]) },
    { kind: 'table', title: h('Medical combinations', 'चिकित्सा योग'), head: [h('Planets', 'ग्रह'), h('Houses', 'भाव'), h('Line', 'शाखा'), h('Note', 'टिप्पणी')],
      rows: MEDICAL_COMBOS.map((x) => [planets(x.planets), houses(x.houses), t(x.fields), t(x.note)]) },
    { kind: 'table', title: h('Planets in medicine', 'चिकित्सा में ग्रह'), head: [h('Planet', 'ग्रह'), h('Role', 'भूमिका')],
      rows: NINE.map((p) => [c.gName(p), t(MEDICAL_ROLES[p]!)]) },
  ])

  // 12 ── Family and education
  add('family', bi('Family, lineage and education', 'परिवार, वंश और शिक्षा'), bi('The 9th, 10th and 5th for the family line; the 2nd, 4th, 5th and 9th for study.', 'वंश के लिए 9, 10, 5; पढ़ाई के लिए 2, 4, 5, 9।'), [
    { kind: 'mindmap', title: h('Lineage', 'वंश परंपरा'), root: h('Family karma', 'पारिवारिक कर्म'), branches: [
      { label: h('9th: father\'s karma', '9वां: पिता का कर्म'), items: [h('lagna lord here: backing, not the line', 'लग्नेश यहां: सहारा, वंश नहीं')] },
      { label: h('10th: own karma', '10वां: अपना कर्म'), items: [h('9th–10th exchange: the line continues', '9–10 परिवर्तन: वंश चलता है')] },
      { label: h('5th: past life', '5वां: पूर्व जन्म'), items: [h('what children bring', 'संतान क्या लाती है')] },
      { label: h('Ties of the link', 'संबंध का भाव'), items: [h('2nd: family income carried', '2रा: पारिवारिक आय साथ'), h('8th: the line breaks', '8वां: वंश टूटता है'), h('12th: carried with loss', '12वां: हानि के साथ')] },
    ] },
    { kind: 'table', title: h('Education houses', 'शिक्षा के भाव'), head: [h('House', 'भाव'), h('Stage', 'चरण')], rows: [
      ['2', h('values and lessons from home', 'घर के संस्कार और सीख')],
      ['4', h('schooling to the 12th standard', '12वीं तक की स्कूली पढ़ाई')],
      ['5', h('graduation — the root of all education', 'स्नातक — सारी शिक्षा की जड़')],
      ['9', h('post-graduation, specialisation, professional courses', 'स्नातकोत्तर, विशेषज्ञता, व्यावसायिक कोर्स')],
      ['12, 9, 5 (+7)', h('study abroad, and whether it is completed', 'विदेश में पढ़ाई, और पूरी होती है या नहीं')],
    ] },
  ])

  // 13 ── Timing
  add('timing', bi('Timing and phases', 'समय और चरण'), bi('When the career moves: dasha, transit, degree triggers and the four phases.', 'करियर कब चलता है: दशा, गोचर, अंश ट्रिगर और चार चरण।'), [
    { kind: 'mindmap', title: h('What triggers a career event', 'करियर की घटना का ट्रिगर'), root: h('Trigger', 'ट्रिगर'), branches: [
      { label: h('Dasha', 'दशा'), items: [h('opens the promise', 'वादा खोलती है'), h('lord crosses its own natal nakshatra: a sudden shift', 'स्वामी अपने जन्म नक्षत्र पर: अचानक बदलाव')] },
      { label: h('Transit', 'गोचर'), items: [h('on the natal degree of the 10th lord, Sun or Saturn: exact date', 'दशमेश, सूर्य या शनि के जन्म अंश पर: सटीक तिथि')] },
      { label: h('Arudhas', 'आरूढ़'), items: [h('A8 and A10 decide which profession', 'A8 और A10 तय करते हैं कौन सा पेशा')] },
      { label: h('6, 8, 12 together', '6, 8, 12 साथ'), items: [h('job loss or business collapse', 'नौकरी जाना या व्यापार डूबना')] },
    ] },
    { kind: 'table', title: h('Career phases', 'करियर के चरण'), head: [h('Phase', 'चरण'), h('Active', 'सक्रिय')], rows: [
      [h('Entry', 'प्रवेश'), h('2nd, 6th, 10th or their lords', '2रा, 6ठा, 10वां या उनके स्वामी')],
      [h('Growth', 'वृद्धि'), h('2nd, 5th, 11th and Jupiter', '2रा, 5वां, 11वां और गुरु')],
      [h('Break', 'विराम'), h('6th, 8th, 12th plus Ketu', '6ठा, 8वां, 12वां और केतु')],
      [h('Peak', 'शिखर'), h('10th, 5th, Saturn and the Sun', '10वां, 5वां, शनि और सूर्य')],
    ] },
  ])

  // 14 ── Rules of thumb
  add('rules', bi('Class rules of thumb', 'कक्षा के व्यावहारिक नियम'), bi('Short rules from the cases, to test against real charts.', 'केस से निकले छोटे नियम, असली कुंडलियों पर परखने के लिए।'), [])

  // 15 ── Counselling
  add('counsel', bi('Counselling', 'परामर्श'), bi('How to tell a person what the chart shows.', 'व्यक्ति को कुंडली की बात कैसे बताएं।'), [
    { kind: 'callout', tone: 'warn', title: h('Never', 'कभी नहीं'), text: h('Never frighten a believer, never say a weak career bluntly — say there is struggle and that the person is self-made.', 'आस्थावान को कभी न डराएं, कमज़ोर करियर सीधे न कहें — कहें कि संघर्ष है और व्यक्ति स्वयं बना है।') },
  ])

  // 16 ── Cases
  add('cases', bi('Cases from class', 'कक्षा के केस'), bi('Anonymised charts discussed in class: no names, no birth details.', 'कक्षा में चर्चित कुंडलियां: न नाम, न जन्म विवरण।'), [
    { kind: 'cases', items: CASES.map((x) => ({ title: t(x.title), text: t(x.text) })) },
  ])

  return sections
}
