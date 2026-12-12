// ─────────────────────────────────────────────────────────────
//  src/lib/engine/medicalLab/rules.ts
//  Classical health combinations from the medical-astrology classes,
//  each with the logic behind it and the chart facts that matched.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import { bi, NAK_GROUPS, type Bi, type SystemId } from '@/lib/engine/medicalLab/knowledge'
import { DUSTHANA, KENDRA, TRIKONA, type MedCtx } from '@/lib/engine/medicalLab/ctx'

export type RuleGroup = 'vitality' | 'brain' | 'senses' | 'chest' | 'abdomen' | 'pelvis' | 'frame' | 'skin' | 'serious'
export const RULE_GROUPS: RuleGroup[] = ['vitality', 'brain', 'senses', 'chest', 'abdomen', 'pelvis', 'frame', 'skin', 'serious']

export type RuleTone = 'risk' | 'protect'

interface Rule {
  id: string
  group: RuleGroup
  system: SystemId | null
  tone: RuleTone
  /** 1 mild · 2 moderate · 3 severe (before dasha and protection). */
  weight: 1 | 2 | 3
  name: Bi
  logic: Bi
  /** The class said this one gives results literally. */
  literal?: boolean
  female?: boolean
  /** Planets whose dasha switches the rule on. */
  planets: (c: MedCtx) => string[]
  test: (c: MedCtx) => string[] | null
}

export interface RuleHit {
  id: string
  group: RuleGroup
  system: SystemId | null
  tone: RuleTone
  weight: 1 | 2 | 3
  name: string
  logic: string
  literal: boolean
  evidence: string[]
  planets: string[]
}

// ── Evidence helpers ──

const pn = (c: MedCtx, id: string) => c.gName(id)

function link(c: MedCtx, a: string, b: string): string | null {
  if (a === b || !c.g(a) || !c.g(b)) return null
  if (c.conj(a, b)) return c.f(bi('{a} with {b} in the {h} house ({s})', '{a} और {b} साथ — {h} भाव ({s})'), { a: pn(c, a), b: pn(c, b), h: c.ord(c.house(a)), s: c.signName(c.rashi(a)) })
  if (c.aspects(a, c.rashi(b))) return c.f(bi('{a} aspects {b}', '{a} की {b} पर दृष्टि'), { a: pn(c, a), b: pn(c, b) })
  if (c.aspects(b, c.rashi(a))) return c.f(bi('{b} aspects {a}', '{b} की {a} पर दृष्टि'), { a: pn(c, a), b: pn(c, b) })
  if (c.linked(a, b)) return c.f(bi('{a} and {b} exchange signs', '{a} और {b} का राशि परिवर्तन'), { a: pn(c, a), b: pn(c, b) })
  return null
}

function conjText(c: MedCtx, a: string, b: string): string | null {
  return c.conj(a, b) ? link(c, a, b) : null
}

function at(c: MedCtx, id: string, hs: number[]): string | null {
  if (!c.g(id) || !hs.includes(c.house(id))) return null
  return c.f(bi('{p} in the {h} house ({s})', '{p} {h} भाव में ({s})'), { p: pn(c, id), h: c.ord(c.house(id)), s: c.signName(c.rashi(id)) })
}

/** Planet occupies, aspects, rules, or joins the lord of house h. */
function touches(c: MedCtx, id: string, h: number): string | null {
  if (!c.g(id)) return null
  const vars = { p: pn(c, id), h: c.ord(h) }
  if (c.house(id) === h) return c.f(bi('{p} sits in the {h}', '{p} {h} भाव में'), vars)
  if (c.lordOf(h) === id) return c.f(bi('{p} rules the {h}', '{p} {h} भाव का स्वामी'), vars)
  if (c.aspects(id, c.signOfHouse(h))) return c.f(bi('{p} aspects the {h}', '{p} की {h} भाव पर दृष्टि'), vars)
  if (c.conj(id, c.lordOf(h))) return c.f(bi('{p} joins the {h} lord', '{p} {h} भाव के स्वामी के साथ'), vars)
  return null
}

function afflText(c: MedCtx, id: string, min = 2): string | null {
  const a = c.planetAffl(id)
  if (a.score < min) return null
  return c.f(bi('{p} afflicted: {r}', '{p} पीड़ित: {r}'), { p: pn(c, id), r: a.reasons.slice(0, 4).join(', ') })
}

function houseText(c: MedCtx, h: number, min = 2): string | null {
  const a = c.houseAffl(h)
  if (a.score < min) return null
  return c.f(bi('{h} house afflicted: {r}', '{h} भाव पीड़ित: {r}'), { h: c.ord(h), r: a.reasons.slice(0, 4).join(', ') })
}

const all = (xs: (string | null)[]): string[] | null => (xs.every(Boolean) ? (xs as string[]) : null)
const any = (xs: (string | null)[]): string | null => xs.find(Boolean) ?? null
const keep = (xs: (string | null)[]): string[] => xs.filter(Boolean) as string[]
/** Every fact that holds, or null when none does. */
const some = (xs: (string | null)[]): string[] | null => { const k = keep(xs); return k.length ? k : null }

function weakText(c: MedCtx, id: string): string | null {
  if (!c.weak(id)) return null
  const p = c.g(id)
  const why: string[] = []
  if (p?.dignity === 'debilitated') why.push(c.t(bi('debilitated', 'नीच')))
  if (p?.isCombust && !['Su', 'Mo'].includes(id)) why.push(c.t(bi('combust', 'अस्त')))
  if (DUSTHANA.includes(c.house(id))) why.push(c.f(bi('in the {h}', '{h} भाव में'), { h: c.ord(c.house(id)) }))
  const r = c.ratio(id)
  if (r != null && r < 1) why.push(c.f(bi('shadbala {r} of the minimum', 'षड्बल न्यूनतम का {r}'), { r: r.toFixed(2) }))
  if (id === 'Mo' && c.moonWeak) why.push(c.t(bi('weak in paksha bala (near new moon) or debilitated', 'पक्ष बल में कमज़ोर (अमावस्या के निकट) या नीच')))
  return c.f(bi('{p} weak: {r}', '{p} कमज़ोर: {r}'), { p: pn(c, id), r: why.join(', ') })
}

function nakIn(c: MedCtx, id: string, list: readonly number[]): string | null {
  const p = c.g(id)
  if (!p || !list.includes(p.nakshatraIndex)) return null
  return c.f(bi('{p} in {n}', '{p} {n} नक्षत्र में'), { p: pn(c, id), n: c.nakName(p.nakshatraIndex) })
}

function lagnaNakIn(c: MedCtx, list: readonly number[]): string | null {
  const i = Math.floor((((c.ascLon % 360) + 360) % 360) / (360 / 27))
  return list.includes(i) ? c.f(bi('lagna in {n}', 'लग्न {n} नक्षत्र में'), { n: c.nakName(i) }) : null
}

// ── Rules ──

const NINE_MAL = ['Sa', 'Ma', 'Ra', 'Ke']

const L = (c: MedCtx, h: number) => c.lordOf(h)

const RULES: Rule[] = [
  // ── Vitality and constitution ──
  {
    id: 'good-health', group: 'vitality', system: null, tone: 'protect', weight: 2,
    name: bi('Strong constitution', 'मज़बूत शारीरिक बनावट'),
    logic: bi('The lagna lord strong in a kendra or trikona, a benefic on the lagna and an unafflicted Moon: body, mind and prana all hold — disease does not stay long.', 'लग्नेश बलवान होकर केंद्र या त्रिकोण में, लग्न पर शुभ ग्रह और चंद्र अपीड़ित: शरीर, मन और प्राण तीनों टिके रहते हैं — रोग अधिक देर नहीं रुकता।'),
    planets: (c) => [L(c, 1)],
    test: (c) => {
      const l1 = L(c, 1)
      if (![...KENDRA, ...TRIKONA].includes(c.house(l1)) || c.afflicted(l1) || c.weak(l1)) return null
      const ben = ['Ju', 'Ve', 'Me'].find((b) => c.house(b) === 1 || c.aspects(b, c.asc))
      if (!ben || c.moonWeak || c.afflicted('Mo')) return null
      return [
        c.f(bi('lagna lord {p} in the {h}, not afflicted', 'लग्नेश {p} {h} भाव में, अपीड़ित'), { p: pn(c, l1), h: c.ord(c.house(l1)) }),
        c.f(bi('{p} on the lagna', 'लग्न पर {p}'), { p: pn(c, ben) }),
        c.t(bi('Moon strong and unafflicted', 'चंद्र बलवान और अपीड़ित')),
      ]
    },
  },
  {
    id: 'jupiter-shield', group: 'vitality', system: null, tone: 'protect', weight: 2,
    name: bi('Jupiter guards the lagna', 'गुरु लग्न की रक्षा करता है'),
    logic: bi('Jupiter in or aspecting the lagna is the great healer: even when disease comes, treatment and recovery come with it.', 'लग्न में या लग्न पर दृष्टि डालता गुरु सबसे बड़ा उपचारक है: रोग आए तो भी इलाज और रिकवरी साथ आती है।'),
    planets: () => ['Ju'],
    test: (c) => {
      if (!c.jupiterOn(c.asc) || c.debil('Ju')) return null
      return keep([at(c, 'Ju', [1]) ?? c.t(bi('Jupiter aspects the lagna', 'गुरु की लग्न पर दृष्टि')), c.g('Ju')?.isCombust ? null : c.t(bi('Jupiter not combust', 'गुरु अस्त नहीं'))])
    },
  },
  {
    id: 'harsha', group: 'vitality', system: null, tone: 'protect', weight: 2,
    name: bi('6th lord in a dusthana (Harsha / Viparita)', '6ठे का स्वामी दुःस्थान में (हर्ष / विपरीत)'),
    logic: bi('The lord of disease sitting in the 6th, 8th or 12th destroys itself: illnesses come and are defeated; fighting power is good.', 'रोग का स्वामी 6, 8 या 12 में बैठकर स्वयं को नष्ट करता है: रोग आते हैं और हारते हैं; लड़ने की ताकत अच्छी।'),
    planets: (c) => [L(c, 6)],
    test: (c) => {
      const l6 = L(c, 6)
      if (!DUSTHANA.includes(c.house(l6)) || c.conj(l6, L(c, 1))) return null
      return [c.f(bi('6th lord {p} in the {h}', '6ठे का स्वामी {p} {h} भाव में'), { p: pn(c, l6), h: c.ord(c.house(l6)) })]
    },
  },
  {
    id: 'lagna-lord-dusthana', group: 'vitality', system: null, tone: 'risk', weight: 2,
    name: bi('Lagna lord in a dusthana', 'लग्नेश दुःस्थान में'),
    logic: bi('The body\'s own planet sits in the house of disease, death or loss and is afflicted: resistance is low and illness recurs.', 'शरीर का अपना ग्रह रोग, मृत्यु या हानि के भाव में पीड़ित बैठा है: प्रतिरोध कम, रोग बार-बार लौटता है।'),
    planets: (c) => [L(c, 1)],
    test: (c) => {
      const l1 = L(c, 1)
      if (!DUSTHANA.includes(c.house(l1))) return null
      const a = afflText(c, l1, 1.5)
      if (!a) return null
      return [c.f(bi('lagna lord {p} in the {h}', 'लग्नेश {p} {h} भाव में'), { p: pn(c, l1), h: c.ord(c.house(l1)) }), a]
    },
  },
  {
    id: 'lagna-afflicted', group: 'vitality', system: 'brain', tone: 'risk', weight: 2,
    name: bi('Afflicted lagna', 'पीड़ित लग्न'),
    logic: bi('The lagna is the body itself. Malefics in or on it, with no Jupiter, weaken the head, skin and general resistance.', 'लग्न ही शरीर है। उसमें या उस पर पाप ग्रह और गुरु न हो तो सिर, त्वचा और सामान्य प्रतिरोध कमज़ोर।'),
    planets: (c) => c.occ(1).filter((x) => ['Sa', 'Ma', 'Ra', 'Ke'].includes(x)),
    test: (c) => { const h = houseText(c, 1, 2.5); return h ? [h] : null },
  },
  {
    id: 'weak-moon', group: 'vitality', system: 'mind', tone: 'risk', weight: 2,
    name: bi('Weak and afflicted Moon', 'कमज़ोर और पीड़ित चंद्र'),
    logic: bi('The Moon is the mind and the fluids. Weak in paksha and afflicted, it lowers immunity and lets every other disease grow; mental karma is heavy.', 'चंद्र मन और शरीर के तरल हैं। पक्ष में कमज़ोर और पीड़ित हो तो इम्युनिटी घटती है और बाकी हर रोग बढ़ता है; मानसिक कर्म भारी।'),
    planets: () => ['Mo'],
    test: (c) => (c.moonWeak ? all([weakText(c, 'Mo'), afflText(c, 'Mo', 1.5)]) : null),
  },
  {
    id: 'weak-sun', group: 'vitality', system: 'heart', tone: 'risk', weight: 2,
    name: bi('Weak Sun — low prana', 'कमज़ोर सूर्य — कम प्राण'),
    logic: bi('The Sun is prana, energy and the heart. Debilitated or in a dusthana with malefics, vitality and recovery speed fall.', 'सूर्य प्राण, ऊर्जा और हृदय है। नीच या पाप ग्रहों संग दुःस्थान में हो तो जीवनी शक्ति और रिकवरी की गति गिरती है।'),
    planets: () => ['Su'],
    test: (c) => {
      if (!(c.debil('Su') || DUSTHANA.includes(c.house('Su')))) return null
      return all([weakText(c, 'Su') ?? at(c, 'Su', DUSTHANA), afflText(c, 'Su', 1.5)])
    },
  },
  {
    id: 'sixth-lord-lagna', group: 'vitality', system: null, tone: 'risk', weight: 2,
    name: bi('6th and lagna lords joined', 'छठे और लग्न के स्वामी जुड़े'),
    logic: bi('When the lord of disease sits in the lagna (or the lagna lord in the 6th), disease becomes part of the body\'s nature — frequent small illnesses, digestion and immunity to watch.', 'रोग का स्वामी लग्न में (या लग्नेश छठे में) हो तो रोग शरीर के स्वभाव का हिस्सा बनता है — बार-बार छोटे रोग, पाचन और इम्युनिटी पर नज़र।'),
    planets: (c) => [L(c, 6), L(c, 1)],
    test: (c) => {
      const l6 = L(c, 6), l1 = L(c, 1)
      if (l6 === l1) return null
      return some([
        c.house(l6) === 1 ? c.f(bi('6th lord {p} in the lagna', '6ठे का स्वामी {p} लग्न में'), { p: pn(c, l6) }) : null,
        c.house(l1) === 6 ? c.f(bi('lagna lord {p} in the 6th', 'लग्नेश {p} 6ठे भाव में'), { p: pn(c, l1) }) : null,
        conjText(c, l1, l6),
      ])
    },
  },
  {
    id: 'eighth-lord-lagna', group: 'vitality', system: null, tone: 'risk', weight: 2,
    name: bi('8th lord on the lagna', '8वें का स्वामी लग्न पर'),
    logic: bi('The 8th is chronic, hidden and sudden. Its lord in the lagna brings long-running or hard-to-diagnose trouble to the body.', '8वां भाव पुराना, छुपा और अचानक है। उसका स्वामी लग्न में हो तो शरीर में लंबे या कठिन डायग्नोसिस वाले रोग।'),
    planets: (c) => [L(c, 8)],
    test: (c) => {
      const l8 = L(c, 8)
      if (l8 === L(c, 1) || c.house(l8) !== 1) return null
      return keep([c.f(bi('8th lord {p} in the lagna', '8वें का स्वामी {p} लग्न में'), { p: pn(c, l8) }), afflText(c, l8, 1.5)])
    },
  },
  {
    id: 'inborn-weakness', group: 'vitality', system: null, tone: 'risk', weight: 3,
    name: bi('Inborn weakness / birth defect signature', 'जन्मजात कमज़ोरी / जन्म दोष का संकेत'),
    logic: bi('Lagna lord and Moon both afflicted, a hard malefic in the lagna and the 8th lord on the lagna: the body arrives with a weakness (check the 5th and 8th, D9 and D3 before saying anything).', 'लग्नेश और चंद्र दोनों पीड़ित, लग्न में कठोर पाप ग्रह और 8वें का स्वामी लग्न पर: शरीर कोई कमज़ोरी लेकर आता है (कुछ कहने से पहले 5वां, 8वां, D9 और D3 देखें)।'),
    planets: (c) => [L(c, 1), 'Mo', L(c, 8)],
    test: (c) => {
      const mal = c.occ(1).find((x) => ['Sa', 'Ma', 'Ra', 'Ke'].includes(x))
      if (!mal) return null
      const l8 = L(c, 8)
      const on8 = c.house(l8) === 1 || c.aspects(l8, c.asc) ? c.f(bi('8th lord {p} on the lagna', '8वें का स्वामी {p} लग्न पर'), { p: pn(c, l8) }) : null
      return all([afflText(c, L(c, 1)), afflText(c, 'Mo'), at(c, mal, [1]), on8])
    },
  },
  {
    id: 'obesity', group: 'vitality', system: 'metabolic', tone: 'risk', weight: 1,
    name: bi('Heavy body / obesity tendency', 'भारी शरीर / मोटापे की प्रवृत्ति'),
    logic: bi('Jupiter expands. Jupiter in the lagna, or with the lagna lord in a water sign, or a water-sign lagna holding the Moon or Jupiter, builds kapha and fat.', 'गुरु फैलाता है। गुरु लग्न में, या लग्नेश के साथ जल राशि में, या जल राशि लग्न में चंद्र या गुरु — कफ और चर्बी बढ़ती है।'),
    planets: () => ['Ju', 'Mo'],
    test: (c) => {
      const l1 = L(c, 1)
      return some([
        at(c, 'Ju', [1]),
        c.conj('Ju', l1) && c.inWater('Ju') ? c.f(bi('Jupiter with the lagna lord in water sign {s}', 'गुरु लग्नेश के साथ जल राशि {s} में'), { s: c.signName(c.rashi('Ju')) }) : null,
        [4, 8, 12].includes(c.asc) && c.house('Mo') === 1 ? c.f(bi('Moon in a water-sign lagna ({s})', 'जल राशि लग्न ({s}) में चंद्र'), { s: c.signName(c.asc) }) : null,
      ])
    },
  },
  {
    id: 'lean-body', group: 'vitality', system: null, tone: 'risk', weight: 1,
    name: bi('Lean, dry body', 'दुबला, रूखा शरीर'),
    logic: bi('Saturn dries and contracts. Saturn in the lagna, or the lagna lord with Saturn in a fire or air sign: vata body, thin frame, low reserves.', 'शनि सुखाता और सिकोड़ता है। शनि लग्न में, या लग्नेश शनि के साथ अग्नि या वायु राशि में: वात शरीर, पतला ढांचा, कम संचित बल।'),
    planets: () => ['Sa'],
    test: (c) => {
      const l1 = L(c, 1)
      const dry = [1, 5, 9, 3, 7, 11].includes(c.rashi(l1))
      return some([
        !c.jupiterOn(c.asc) ? at(c, 'Sa', [1]) : null,
        c.conj('Sa', l1) && dry ? c.f(bi('lagna lord with Saturn in dry sign {s}', 'लग्नेश शनि के साथ रूखी राशि {s} में'), { s: c.signName(c.rashi(l1)) }) : null,
      ])
    },
  },

  // ── Brain, nerves and mind ──
  {
    id: 'migraine', group: 'brain', system: 'brain', tone: 'risk', weight: 2,
    name: bi('Migraine / severe headache (Moon + Mars)', 'माइग्रेन / तेज़ सिरदर्द (चंद्र + मंगल)'),
    logic: bi('Moon (fluid, mind) with Mars (heat, pressure): pressure in the head\'s fluids. Stronger in the lagna, 3rd or Aries, or when the lagna is afflicted.', 'चंद्र (तरल, मन) के साथ मंगल (गर्मी, दबाव): सिर के तरल में दबाव। लग्न, 3रे या मेष में, या लग्न पीड़ित हो तो अधिक।'),
    planets: () => ['Mo', 'Ma'],
    test: (c) => {
      const l = conjText(c, 'Mo', 'Ma') ?? (c.aspects('Ma', c.rashi('Mo')) ? link(c, 'Mo', 'Ma') : null)
      return l ? keep([l, at(c, 'Mo', [1, 3]), c.rashi('Mo') === 1 ? c.t(bi('in Aries, the head sign', 'मेष में, सिर की राशि')) : null, houseText(c, 1)]) : null
    },
  },
  {
    id: 'epilepsy', group: 'brain', system: 'nerves', tone: 'risk', weight: 3,
    name: bi('Epilepsy / seizures', 'अपस्मार / दौरे'),
    logic: bi('The Moon (mind) eclipsed by a node and hit by Saturn or Mars, with Mercury (nerves) or the lagna lord afflicted: sudden loss of the mind\'s control.', 'चंद्र (मन) राहु-केतु से ग्रसित और शनि या मंगल से पीड़ित, बुध (नसें) या लग्नेश भी पीड़ित: मन के नियंत्रण का अचानक टूटना।'),
    planets: () => ['Mo', 'Ra', 'Ke', 'Me'],
    test: (c) => all([
      any([conjText(c, 'Mo', 'Ra'), conjText(c, 'Mo', 'Ke')]),
      any([link(c, 'Mo', 'Sa'), link(c, 'Mo', 'Ma')]),
      any([afflText(c, 'Me'), afflText(c, L(c, 1))]),
    ]),
  },
  {
    id: 'meningitis', group: 'brain', system: 'brain', tone: 'risk', weight: 3,
    name: bi('Brain inflammation (meningitis type)', 'मस्तिष्क की सूजन (मेनिन्जाइटिस प्रकार)'),
    logic: bi('Mars (fire, infection) in the lagna joined by a node or Saturn, with the lagna lord afflicted: inflammation of the brain\'s covering.', 'लग्न में मंगल (अग्नि, संक्रमण) राहु-केतु या शनि के साथ, लग्नेश पीड़ित: मस्तिष्क के आवरण में सूजन।'),
    planets: () => ['Ma'],
    test: (c) => all([at(c, 'Ma', [1]), any([conjText(c, 'Ma', 'Ra'), conjText(c, 'Ma', 'Ke'), conjText(c, 'Ma', 'Sa')]), afflText(c, L(c, 1))]),
  },
  {
    id: 'grahan-mind', group: 'brain', system: 'mind', tone: 'risk', weight: 2,
    name: bi('Moon with a node — anxiety, fear, hysteria', 'चंद्र राहु-केतु के साथ — चिंता, भय, हिस्टीरिया'),
    logic: bi('Grahan on the Moon: the mind is clouded. With Rahu — fear, phobias, overthinking, hysteria; with Ketu — detachment, confusion, panic.', 'चंद्र पर ग्रहण: मन पर बादल। राहु के साथ — भय, फोबिया, अधिक सोच, हिस्टीरिया; केतु के साथ — विरक्ति, भ्रम, घबराहट।'),
    planets: () => ['Mo', 'Ra', 'Ke'],
    test: (c) => { const l = any([conjText(c, 'Mo', 'Ra'), conjText(c, 'Mo', 'Ke')]); return l ? keep([l, at(c, 'Mo', [1, 4, 5, 8, 12])]) : null },
  },
  {
    id: 'mental-literal', group: 'brain', system: 'mind', tone: 'risk', weight: 3, literal: true,
    name: bi('Saturn in the 5th with afflicted lagna lord', '5वें में शनि और पीड़ित लग्नेश'),
    logic: bi('The class said this gives literal results: Saturn on the house of intelligence and the body\'s lord afflicted — mental disorder, depression, slow thought.', 'कक्षा में कहा गया कि यह शाब्दिक फल देता है: बुद्धि के भाव पर शनि और शरीर का स्वामी पीड़ित — मानसिक विकार, अवसाद, धीमी सोच।'),
    planets: (c) => ['Sa', L(c, 1)],
    test: (c) => all([at(c, 'Sa', [5]), afflText(c, L(c, 1))]),
  },
  {
    id: 'depression', group: 'brain', system: 'mind', tone: 'risk', weight: 2,
    name: bi('Moon with Saturn — melancholy (vish yoga)', 'चंद्र-शनि — उदासी (विष योग)'),
    logic: bi('Saturn freezes the Moon: heaviness, long sadness, cold body and slow fluids. Worse in the 4th, 8th or 12th or with a weak Moon.', 'शनि चंद्र को जमा देता है: भारीपन, लंबी उदासी, ठंडा शरीर और धीमे तरल। 4थे, 8वें या 12वें में या कमज़ोर चंद्र के साथ अधिक।'),
    planets: () => ['Mo', 'Sa'],
    test: (c) => { const l = conjText(c, 'Mo', 'Sa'); return l ? keep([l, at(c, 'Mo', [4, 8, 12]), weakText(c, 'Mo')]) : null },
  },
  {
    id: 'memory', group: 'brain', system: 'brain', tone: 'risk', weight: 2,
    name: bi('Memory and learning trouble', 'स्मृति और सीखने में कठिनाई'),
    logic: bi('Mercury (intellect) afflicted and the 5th house (memory, intelligence) afflicted: retention and concentration suffer.', 'बुध (बुद्धि) पीड़ित और 5वां भाव (स्मृति, बुद्धि) पीड़ित: याद रखना और एकाग्रता प्रभावित।'),
    planets: (c) => ['Me', L(c, 5)],
    test: (c) => all([afflText(c, 'Me'), houseText(c, 5)]),
  },
  {
    id: 'alzheimer', group: 'brain', system: 'brain', tone: 'risk', weight: 3,
    name: bi('Degeneration of memory in old age (Alzheimer\'s type)', 'बुढ़ापे में स्मृति का क्षय (अल्ज़ाइमर प्रकार)'),
    logic: bi('Saturn (age, decay) on both Mercury and the Moon, with the 5th or lagna afflicted: memory slowly wears away later in life.', 'शनि (आयु, क्षय) बुध और चंद्र दोनों पर, 5वां या लग्न पीड़ित: जीवन के उत्तरार्ध में स्मृति धीरे-धीरे घिसती है।'),
    planets: () => ['Sa', 'Me', 'Mo'],
    test: (c) => all([link(c, 'Sa', 'Me'), link(c, 'Sa', 'Mo'), any([houseText(c, 5), houseText(c, 1)])]),
  },
  {
    id: 'developmental', group: 'brain', system: 'brain', tone: 'risk', weight: 3,
    name: bi('Developmental / chromosomal signature (Down-syndrome type)', 'विकास / क्रोमोसोम संबंधी संकेत (डाउन सिंड्रोम प्रकार)'),
    logic: bi('A 5th–8th link (intelligence tied to the house of defect) with Mars involved, as shown in class. Read only for children, and only with D9 and the 5th from the Moon agreeing.', '5वें–8वें का संबंध (बुद्धि दोष के भाव से जुड़ी) और मंगल शामिल, जैसा कक्षा में दिखाया। केवल बच्चों के लिए, और D9 व चंद्र से 5वें की सहमति हो तब।'),
    planets: (c) => [L(c, 5), L(c, 8), 'Ma'],
    test: (c) => {
      const l5 = L(c, 5), l8 = L(c, 8)
      const tie = any([
        c.house(l5) === 8 ? c.f(bi('5th lord {p} in the 8th', '5वें का स्वामी {p} 8वें में'), { p: pn(c, l5) }) : null,
        c.house(l8) === 5 ? c.f(bi('8th lord {p} in the 5th', '8वें का स्वामी {p} 5वें में'), { p: pn(c, l8) }) : null,
        l5 !== l8 ? link(c, l5, l8) : null,
      ])
      const mars = any([
        at(c, 'Ma', [5]),
        c.aspects('Ma', c.signOfHouse(5)) ? c.t(bi('Mars aspects the 5th', 'मंगल की 5वें भाव पर दृष्टि')) : null,
        l5 !== 'Ma' && c.conj('Ma', l5) ? conjText(c, 'Ma', l5) : null,
      ])
      return all([tie, mars])
    },
  },
  {
    id: 'coma', group: 'brain', system: 'brain', tone: 'risk', weight: 3,
    name: bi('Coma / long unconsciousness', 'कोमा / लंबी बेहोशी'),
    logic: bi('The brain planets are Mercury, Jupiter and the Moon. When Saturn (stops, freezes) and Jupiter both act on them and the lagna (the brain) is afflicted, the person can go into coma — short or long.', 'मस्तिष्क के ग्रह बुध, गुरु और चंद्र। जब शनि (रोकता, जमाता) और गुरु दोनों इन पर असर करें और लग्न (मस्तिष्क) पीड़ित हो, व्यक्ति कोमा में जा सकता है — थोड़े या लंबे समय के लिए।'),
    planets: () => ['Sa', 'Ju', 'Me', 'Mo'],
    test: (c) => {
      const sa = any([conjText(c, 'Sa', 'Me'), conjText(c, 'Sa', 'Mo')])
      const ju = any([link(c, 'Ju', 'Me'), link(c, 'Ju', 'Mo'), link(c, 'Ju', 'Sa')])
      return all([sa, ju, any([afflText(c, 'Me', 3), afflText(c, 'Mo', 3)]), any([houseText(c, 1), afflText(c, L(c, 1))])])
    },
  },
  {
    id: 'brain-tumour', group: 'brain', system: 'brain', tone: 'risk', weight: 3,
    name: bi('Brain tumour signature (cancer planets + Mercury on the lagna)', 'मस्तिष्क ट्यूमर का संकेत (कैंसर ग्रह + लग्न पर बुध)'),
    logic: bi('Cancer needs Mars, Rahu, Saturn and Jupiter; brain cancer adds Mercury. The lagna is the brain and the Sun is always involved in the brain. Never announce it — confirm with D30, dasha and a check-up.', 'कैंसर में मंगल, राहु, शनि और गुरु; मस्तिष्क कैंसर में बुध जुड़ता है। लग्न मस्तिष्क है और मस्तिष्क में सूर्य हमेशा शामिल। कभी घोषणा न करें — D30, दशा और जांच से पुष्टि करें।'),
    planets: () => ['Me', 'Ra', 'Ju', 'Ma', 'Sa'],
    test: (c) => {
      const s = c.asc
      const on = (id: string) => c.g(id) && (c.rashi(id) === s || c.aspects(id, s))
      const four = ['Ma', 'Ra', 'Sa', 'Ju'].filter(on)
      if (four.length < 3 || !on('Ra')) return null
      const me = any([at(c, 'Me', [1]), conjText(c, 'Me', 'Ra'), afflText(c, 'Me')])
      const su = any([afflText(c, 'Su'), weakText(c, 'Su')])
      if (!me) return null
      return keep([c.f(bi('{p} act on the lagna (the brain)', '{p} लग्न (मस्तिष्क) पर'), { p: four.map((x) => pn(c, x)).join(', ') }), me, su])
    },
  },
  {
    id: 'fever-brain', group: 'brain', system: 'brain', tone: 'risk', weight: 2,
    name: bi('High fever from infection, can reach the brain', 'संक्रमण से तेज़ बुखार, मस्तिष्क तक पहुंच सकता है'),
    logic: bi('Mars and the Sun are heat; Rahu is infection — fever comes from infection. When the fire planets sit in the 8th or the lagna with Mercury (nerves), or an exalted Moon is pressed, the fever runs very high and can reach the brain (typhoid, brain fever).', 'मंगल और सूर्य गर्मी; राहु संक्रमण — बुखार संक्रमण से आता है। जब अग्नि ग्रह 8वें या लग्न में बुध (नसें) के साथ हों, या उच्च चंद्र दबाव में हो, बुखार बहुत तेज़ होकर मस्तिष्क तक पहुंच सकता है (टाइफाइड, ब्रेन फीवर)।'),
    planets: () => ['Ma', 'Su', 'Ra', 'Me'],
    test: (c) => {
      const heat = any([conjText(c, 'Ma', 'Su'), c.g('Ma')?.isCombust ? c.t(bi('Mars combust — heat', 'मंगल अस्त — गर्मी')) : null])
      if (!heat || ![1, 6, 8].includes(c.house('Ma'))) return null
      const inf = any([link(c, 'Ra', 'Ma'), link(c, 'Ra', 'Mo'), link(c, 'Ra', 'Su')])
      const brain = any([c.conj('Me', 'Ma') ? conjText(c, 'Me', 'Ma') : null, houseText(c, 1), c.g('Mo')?.dignity === 'exalted' ? c.t(bi('exalted Moon — very high fever', 'उच्च चंद्र — बहुत तेज़ बुखार')) : null])
      return inf ? keep([heat, at(c, 'Ma', [1, 6, 8]), inf, brain]) : null
    },
  },
  {
    id: 'paralysis', group: 'brain', system: 'nerves', tone: 'risk', weight: 3,
    name: bi('Paralysis / nerve block (Mercury + Saturn)', 'लकवा / नस अवरोध (बुध + शनि)'),
    logic: bi('Mercury carries the nerve signal, Saturn blocks it. Together — especially in a dusthana or with Rahu — the signal stops: paralysis, numbness, tremor.', 'बुध नसों का संदेश ले जाता है, शनि रोकता है। साथ हों — विशेषकर दुःस्थान में या राहु के साथ — संदेश रुकता है: लकवा, सुन्नता, कंपन।'),
    planets: () => ['Me', 'Sa'],
    test: (c) => { const l = conjText(c, 'Me', 'Sa'); return l ? keep([l, at(c, 'Me', DUSTHANA), conjText(c, 'Me', 'Ra'), afflText(c, 'Me', 3)]) : null },
  },

  // ── Eyes, ears, face ──
  {
    id: 'eye-right', group: 'senses', system: 'eyes', tone: 'risk', weight: 2,
    name: bi('Right eye trouble (2nd house)', 'दाहिनी आंख की परेशानी (2रा भाव)'),
    logic: bi('The 2nd is the right eye; the Sun and Moon are the eyes\' karakas. An afflicted 2nd with an afflicted luminary weakens the right eye.', '2रा भाव दाहिनी आंख है; सूर्य और चंद्र आंखों के कारक। पीड़ित 2रा भाव और पीड़ित प्रकाश ग्रह दाहिनी आंख को कमज़ोर करते हैं।'),
    planets: (c) => [L(c, 2), 'Su', 'Mo'],
    test: (c) => all([houseText(c, 2), any([afflText(c, 'Su'), afflText(c, 'Mo')])]),
  },
  {
    id: 'eye-left', group: 'senses', system: 'eyes', tone: 'risk', weight: 2,
    name: bi('Left eye trouble (12th house)', 'बाईं आंख की परेशानी (12वां भाव)'),
    logic: bi('The 12th is the left eye. An afflicted 12th with an afflicted Sun or Moon weakens the left eye.', '12वां भाव बाईं आंख है। पीड़ित 12वां और पीड़ित सूर्य या चंद्र बाईं आंख को कमज़ोर करते हैं।'),
    planets: (c) => [L(c, 12), 'Su', 'Mo'],
    test: (c) => all([houseText(c, 12), any([afflText(c, 'Su'), afflText(c, 'Mo')])]),
  },
  {
    id: 'blindness', group: 'senses', system: 'eyes', tone: 'risk', weight: 3,
    name: bi('Serious vision loss', 'गंभीर दृष्टि हानि'),
    logic: bi('The lagna lord and the 2nd lord with the Sun or Venus in a dusthana: the classical blindness combination. Needs D2 / D3 and a weak Sun to confirm.', 'लग्नेश और 2रे का स्वामी सूर्य या शुक्र के साथ दुःस्थान में: अंधत्व का शास्त्रीय योग। पुष्टि के लिए D2 / D3 और कमज़ोर सूर्य चाहिए।'),
    planets: (c) => [L(c, 1), L(c, 2), 'Su', 'Ve'],
    test: (c) => {
      const l1 = L(c, 1), l2 = L(c, 2)
      if (!DUSTHANA.includes(c.house(l1)) || c.rashi(l1) !== c.rashi(l2)) return null
      const k = ['Su', 'Ve'].find((x) => c.rashi(x) === c.rashi(l1) && x !== l1 && x !== l2) ?? (['Su', 'Ve'].includes(l1) || ['Su', 'Ve'].includes(l2) ? l1 : null)
      if (!k) return null
      return [c.f(bi('lagna lord {a} and 2nd lord {b} together in the {h} with {k}', 'लग्नेश {a} और 2रे का स्वामी {b} {k} के साथ {h} भाव में'), { a: pn(c, l1), b: pn(c, l2), k: pn(c, k), h: c.ord(c.house(l1)) })]
    },
  },
  {
    id: 'one-eye', group: 'senses', system: 'eyes', tone: 'risk', weight: 2,
    name: bi('Damage to one eye', 'एक आंख में क्षति'),
    logic: bi('A luminary in the 2nd (right) or 12th (left) joined by Saturn, Mars or Rahu: injury or loss on that side.', 'प्रकाश ग्रह 2रे (दाहिनी) या 12वें (बाईं) में शनि, मंगल या राहु के साथ: उस ओर चोट या हानि।'),
    planets: () => ['Su', 'Mo'],
    test: (c) => {
      for (const lum of ['Su', 'Mo']) {
        const h = c.house(lum)
        if (h !== 2 && h !== 12) continue
        const m = ['Sa', 'Ma', 'Ra'].find((x) => c.conj(lum, x))
        if (m) return [c.f(bi('{l} with {m} in the {h} — {side} eye', '{l} {m} के साथ {h} भाव में — {side} आंख'), { l: pn(c, lum), m: pn(c, m), h: c.ord(h), side: c.t(h === 2 ? bi('right', 'दाहिनी') : bi('left', 'बाईं')) })]
      }
      return null
    },
  },
  {
    id: 'cataract', group: 'senses', system: 'eyes', tone: 'risk', weight: 2,
    name: bi('Cataract (Sun + Ketu)', 'मोतियाबिंद (सूर्य + केतु)'),
    logic: bi('Ketu clouds the Sun\'s light: cataract or a film on the lens, more so in the 2nd or 12th.', 'केतु सूर्य के प्रकाश को धुंधला करता है: मोतियाबिंद या लेंस पर परत, 2रे या 12वें में अधिक।'),
    planets: () => ['Su', 'Ke'],
    test: (c) => { const l = conjText(c, 'Su', 'Ke'); return l ? keep([l, at(c, 'Su', [2, 12])]) : null },
  },
  {
    id: 'night-blind', group: 'senses', system: 'eyes', tone: 'risk', weight: 1,
    name: bi('Night blindness / weak eyes in low light', 'रतौंधी / कम रोशनी में कमज़ोर आंखें'),
    logic: bi('The Moon is sight at night. Moon in the 2nd or 12th with Saturn, or a weak Moon in the 12th.', 'चंद्र रात की दृष्टि है। चंद्र 2रे या 12वें में शनि के साथ, या 12वें में कमज़ोर चंद्र।'),
    planets: () => ['Mo'],
    test: (c) => {
      if (![2, 12].includes(c.house('Mo'))) return null
      const why = any([conjText(c, 'Mo', 'Sa'), c.house('Mo') === 12 ? weakText(c, 'Mo') : null])
      return why ? keep([at(c, 'Mo', [2, 12]), why]) : null
    },
  },
  {
    id: 'red-eyes', group: 'senses', system: 'eyes', tone: 'risk', weight: 1,
    name: bi('Red, inflamed eyes / squint', 'लाल, सूजी आंखें / भेंगापन'),
    logic: bi('Mars in the 2nd or 12th heats the eye — redness, inflammation; with Saturn\'s aspect the muscle pulls — squint or injury.', '2रे या 12वें में मंगल आंख को गर्म करता है — लाली, सूजन; शनि की दृष्टि हो तो मांसपेशी खिंचती है — भेंगापन या चोट।'),
    planets: () => ['Ma'],
    test: (c) => { const a = at(c, 'Ma', [2, 12]); return a ? keep([a, conjText(c, 'Ma', 'Su'), c.aspects('Sa', c.rashi('Ma')) ? c.t(bi('Saturn aspects Mars', 'शनि की मंगल पर दृष्टि')) : null]) : null },
  },
  {
    id: 'optic', group: 'senses', system: 'eyes', tone: 'risk', weight: 2,
    name: bi('Optic nerve (9th house)', 'दृष्टि तंत्रिका (9वां भाव)'),
    logic: bi('The class used the 9th for the optic nerve. A luminary in the 9th with a node, or an afflicted 9th with an afflicted Sun.', 'कक्षा में 9वें भाव से दृष्टि तंत्रिका देखी गई। 9वें में प्रकाश ग्रह राहु-केतु के साथ, या पीड़ित 9वां और पीड़ित सूर्य।'),
    planets: () => ['Su', 'Mo'],
    test: (c) => {
      for (const lum of ['Su', 'Mo']) {
        const n = any([conjText(c, lum, 'Ra'), conjText(c, lum, 'Ke')])
        if (c.house(lum) === 9 && n) return [n]
      }
      return all([houseText(c, 9, 2.5), afflText(c, 'Su')])
    },
  },
  {
    id: 'ear-right', group: 'senses', system: 'ears', tone: 'risk', weight: 1,
    name: bi('Right ear (3rd house)', 'दाहिना कान (3रा भाव)'),
    logic: bi('The 3rd is the right ear; Mercury and Jupiter rule hearing.', '3रा भाव दाहिना कान; बुध और गुरु श्रवण के स्वामी।'),
    planets: (c) => [L(c, 3), 'Me'],
    test: (c) => all([houseText(c, 3), any([afflText(c, 'Me'), afflText(c, 'Ju')])]),
  },
  {
    id: 'ear-left', group: 'senses', system: 'ears', tone: 'risk', weight: 1,
    name: bi('Left ear (11th house)', 'बायां कान (11वां भाव)'),
    logic: bi('The 11th is the left ear; Mercury and Jupiter rule hearing.', '11वां भाव बायां कान; बुध और गुरु श्रवण के स्वामी।'),
    planets: (c) => [L(c, 11), 'Me'],
    test: (c) => all([houseText(c, 11), any([afflText(c, 'Me'), afflText(c, 'Ju')])]),
  },
  {
    id: 'deafness', group: 'senses', system: 'ears', tone: 'risk', weight: 3,
    name: bi('Hearing loss', 'श्रवण हानि'),
    logic: bi('Both ears (3rd and 11th) afflicted and Mercury with Saturn in a dusthana.', 'दोनों कान (3रा और 11वां) पीड़ित और बुध शनि के साथ दुःस्थान में।'),
    planets: () => ['Me', 'Sa'],
    test: (c) => all([houseText(c, 3), houseText(c, 11), at(c, 'Me', DUSTHANA), conjText(c, 'Me', 'Sa')]),
  },
  {
    id: 'teeth', group: 'senses', system: 'face', tone: 'risk', weight: 1,
    name: bi('Teeth and gums', 'दांत और मसूड़े'),
    logic: bi('Rahu or Saturn in the 2nd, or an afflicted 2nd lord: decay, crooked or weak teeth, gum trouble.', '2रे में राहु या शनि, या पीड़ित 2रे का स्वामी: सड़न, टेढ़े या कमज़ोर दांत, मसूड़ों की परेशानी।'),
    planets: () => ['Ra', 'Sa'],
    test: (c) => { const a = any([at(c, 'Ra', [2]), at(c, 'Sa', [2])]); return a ? keep([a, afflText(c, L(c, 2))]) : null },
  },
  {
    id: 'speech', group: 'senses', system: 'face', tone: 'risk', weight: 2,
    name: bi('Speech trouble / stammering', 'वाणी दोष / हकलाना'),
    logic: bi('Mercury is speech, the 2nd its house. Mercury afflicted in the 2nd, or the 2nd lord with Mercury and a malefic.', 'बुध वाणी, 2रा उसका भाव। 2रे में पीड़ित बुध, या 2रे का स्वामी बुध और पाप ग्रह के साथ।'),
    planets: () => ['Me'],
    test: (c) => {
      const a = afflText(c, 'Me')
      const where = any([at(c, 'Me', [2]), L(c, 2) !== 'Me' ? conjText(c, 'Me', L(c, 2)) : null])
      return a && where ? [where, a] : null
    },
  },
  {
    id: 'sinus', group: 'senses', system: 'face', tone: 'risk', weight: 1,
    name: bi('Nose and sinus (Moon in the 2nd)', 'नाक और साइनस (2रे में चंद्र)'),
    logic: bi('The Moon\'s fluid in the face house, blocked by Rahu or Saturn: sinus, catarrh, nasal blockage.', 'चेहरे के भाव में चंद्र का तरल, राहु या शनि से अवरुद्ध: साइनस, बलगम, नाक बंद।'),
    planets: () => ['Mo'],
    test: (c) => { const a = at(c, 'Mo', [2]); return a ? all([a, any([conjText(c, 'Mo', 'Ra'), conjText(c, 'Mo', 'Sa'), c.aspects('Sa', c.rashi('Mo')) ? c.t(bi('Saturn aspects the Moon', 'शनि की चंद्र पर दृष्टि')) : null])]) : null },
  },
  {
    id: 'throat', group: 'senses', system: 'throat', tone: 'risk', weight: 1,
    name: bi('Throat, tonsils, voice', 'गला, टॉन्सिल, आवाज़'),
    logic: bi('A malefic in the 3rd (throat) with the Moon or Mars afflicted, or Taurus (the neck sign) afflicted.', '3रे (गला) में पाप ग्रह और चंद्र या मंगल पीड़ित, या वृषभ (गर्दन की राशि) पीड़ित।'),
    planets: (c) => [L(c, 3)],
    test: (c) => {
      const m = c.occ(3).find((x) => ['Sa', 'Ma', 'Ra', 'Ke'].includes(x))
      const tau = c.inSign(2).filter((x) => ['Sa', 'Ra', 'Ke'].includes(x))
      if (m) { const a = any([afflText(c, 'Mo'), afflText(c, 'Ma')]); return a ? [at(c, m, [3]) as string, a] : null }
      if (tau.length && !c.jupiterOn(2)) return [c.f(bi('{p} in Taurus, the neck sign', '{p} वृषभ (गर्दन की राशि) में'), { p: tau.map((x) => pn(c, x)).join(', ') })]
      return null
    },
  },

  // ── Chest ──
  {
    id: 'pneumonia', group: 'chest', system: 'lungs', tone: 'risk', weight: 2,
    name: bi('Pneumonia / chest infection (Mars + Moon + 4th)', 'निमोनिया / छाती संक्रमण (मंगल + चंद्र + 4था)'),
    logic: bi('Mars (infection, heat) on the Moon (fluid) with the 4th house (lungs) involved: fluid and infection in the lungs.', 'मंगल (संक्रमण, गर्मी) चंद्र (तरल) पर और 4था भाव (फेफड़े) शामिल: फेफड़ों में तरल और संक्रमण।'),
    planets: () => ['Ma', 'Mo'],
    test: (c) => all([link(c, 'Ma', 'Mo'), any([touches(c, 'Mo', 4), touches(c, 'Ma', 4)])]),
  },
  {
    id: 'tb', group: 'chest', system: 'lungs', tone: 'risk', weight: 3,
    name: bi('Tuberculosis tendency (Saturn + Rahu + weak Moon + 4th)', 'टीबी की प्रवृत्ति (शनि + राहु + कमज़ोर चंद्र + 4था)'),
    logic: bi('Saturn (chronic wasting) with Rahu (infection, foreign agent), a weak Moon (immunity) and the 4th house involved: slow, wasting lung disease.', 'शनि (पुराना क्षय) राहु (संक्रमण, बाहरी कारक) के साथ, कमज़ोर चंद्र (इम्युनिटी) और 4था भाव शामिल: धीमा, क्षय करने वाला फेफड़ों का रोग।'),
    planets: () => ['Sa', 'Ra', 'Mo'],
    test: (c) => all([link(c, 'Sa', 'Ra'), c.moonWeak || c.afflicted('Mo') ? (weakText(c, 'Mo') ?? afflText(c, 'Mo')) : null, any([touches(c, 'Sa', 4), touches(c, 'Ra', 4), touches(c, 'Mo', 4)])]),
  },
  {
    id: 'asthma', group: 'chest', system: 'lungs', tone: 'risk', weight: 2,
    name: bi('Asthma / breathing restriction (Mercury + Rahu + Saturn)', 'अस्थमा / सांस में रुकावट (बुध + राहु + शनि)'),
    logic: bi('Mercury is the breath, Rahu the irritant, Saturn the constriction; the 3rd and 4th are the airways and lungs.', 'बुध श्वास, राहु उत्तेजक, शनि सिकुड़न; 3रा और 4था श्वास नली और फेफड़े।'),
    planets: () => ['Me', 'Ra', 'Sa'],
    test: (c) => all([link(c, 'Me', 'Ra'), link(c, 'Me', 'Sa'), any([touches(c, 'Me', 3), touches(c, 'Me', 4), touches(c, 'Ra', 4), touches(c, 'Sa', 4), touches(c, 'Ra', 3)])]),
  },
  {
    id: 'lung-nakshatra', group: 'chest', system: 'lungs', tone: 'risk', weight: 1,
    name: bi('Breathing nakshatras on the key points', 'मुख्य बिंदुओं पर श्वास के नक्षत्र'),
    logic: bi('Rahu\'s nakshatras (Ardra strongest, Swati, Shatabhisha) give asthma; Ashlesha, Jyeshtha and Mula give TB-type infection; with an afflicted 3rd or 4th they show in the lungs.', 'राहु के नक्षत्र (आर्द्रा सबसे प्रबल, स्वाति, शतभिषा) अस्थमा देते हैं; आश्लेषा, ज्येष्ठा और मूल टीबी जैसा संक्रमण; पीड़ित 3रे या 4थे के साथ फेफड़ों में दिखते हैं।'),
    planets: (c) => ['Mo', 'Me', L(c, 4)],
    test: (c) => {
      const list = [...NAK_GROUPS.asthma, ...NAK_GROUPS.tb]
      const n = keep([nakIn(c, 'Mo', list), lagnaNakIn(c, list), nakIn(c, L(c, 4), list), nakIn(c, 'Me', list)])
      const h = any([houseText(c, 4), houseText(c, 3)])
      return n.length && h ? [...n, h] : null
    },
  },
  {
    id: 'heart', group: 'chest', system: 'heart', tone: 'risk', weight: 3,
    name: bi('Heart (afflicted Sun with 4th / 5th)', 'हृदय (पीड़ित सूर्य और 4था / 5वां)'),
    logic: bi('The Sun is the heart, the 4th and 5th its houses, Leo its sign. Saturn or Rahu on the Sun with those houses afflicted: heart weakness, blockage.', 'सूर्य हृदय, 4था और 5वां उसके भाव, सिंह उसकी राशि। सूर्य पर शनि या राहु और ये भाव पीड़ित: हृदय की कमज़ोरी, ब्लॉकेज।'),
    planets: () => ['Su', 'Sa', 'Ra'],
    test: (c) => all([any([link(c, 'Su', 'Sa'), conjText(c, 'Su', 'Ra')]), any([houseText(c, 4), houseText(c, 5)])]),
  },
  {
    id: 'anxiety-heart', group: 'chest', system: 'heart', tone: 'risk', weight: 2,
    name: bi('Anxiety with palpitations (4th, Moon, Mars)', 'घबराहट और धड़कन (4था, चंद्र, मंगल)'),
    logic: bi('Anxiety sits in the heart: the 4th house (chest, peace of mind), the Moon (mind) and Mars (racing, agitation). Mars on the Moon with the 4th afflicted gives palpitation, panic and a racing heart.', 'घबराहट हृदय में बैठती है: 4था भाव (छाती, मन की शांति), चंद्र (मन) और मंगल (तेज़ी, उत्तेजना)। चंद्र पर मंगल और 4था पीड़ित — धड़कन, घबराहट, तेज़ दिल।'),
    planets: (c) => ['Mo', 'Ma', L(c, 4)],
    test: (c) => {
      const mm = link(c, 'Mo', 'Ma')
      const h4 = any([houseText(c, 4), at(c, 'Ma', [4]), afflText(c, L(c, 4))])
      return mm && h4 ? keep([mm, h4, weakText(c, 'Mo')]) : null
    },
  },
  {
    id: 'circulation', group: 'chest', system: 'heart', tone: 'risk', weight: 2,
    name: bi('Blood pressure / circulation (Mars + Saturn)', 'रक्तचाप / रक्त संचार (मंगल + शनि)'),
    logic: bi('Mars pushes, Saturn restricts: pressure rises against resistance. With the Sun or Moon involved it shows as BP or circulation trouble.', 'मंगल धकेलता है, शनि रोकता है: प्रतिरोध के विरुद्ध दबाव बढ़ता है। सूर्य या चंद्र शामिल हों तो बीपी या रक्त संचार की परेशानी।'),
    planets: () => ['Ma', 'Sa'],
    test: (c) => {
      const l = conjText(c, 'Ma', 'Sa') ?? (c.aspects('Ma', c.rashi('Sa')) && c.aspects('Sa', c.rashi('Ma')) ? c.t(bi('Mars and Saturn aspect each other', 'मंगल और शनि की परस्पर दृष्टि')) : null)
      return l ? all([l, any([link(c, 'Ma', 'Su'), link(c, 'Sa', 'Su'), link(c, 'Ma', 'Mo'), link(c, 'Sa', 'Mo')])]) : null
    },
  },
  {
    id: 'breast', group: 'chest', system: 'breast', tone: 'risk', weight: 2, female: true,
    name: bi('Breast and glands', 'स्तन और ग्रंथियां'),
    logic: bi('The Moon and the 4th are the breasts. An afflicted Moon in the 4th, or the 4th lord with Mars or Rahu: lumps, glandular trouble.', 'चंद्र और 4था भाव स्तन हैं। 4थे में पीड़ित चंद्र, या 4थे का स्वामी मंगल या राहु के साथ: गांठ, ग्रंथि की परेशानी।'),
    planets: (c) => ['Mo', L(c, 4)],
    test: (c) => {
      const l4 = L(c, 4)
      const moon = at(c, 'Mo', [4]) && afflText(c, 'Mo') ? `${at(c, 'Mo', [4])} · ${afflText(c, 'Mo')}` : null
      return some([moon, l4 !== 'Ma' ? conjText(c, l4, 'Ma') : null, conjText(c, l4, 'Ra')])
    },
  },

  // ── Abdomen ──
  {
    id: 'indigestion', group: 'abdomen', system: 'digestion', tone: 'risk', weight: 1,
    name: bi('Indigestion (Moon in the 6th or Virgo)', 'अपच (6ठे या कन्या में चंद्र)'),
    logic: bi('The Moon in the house or sign of digestion: the stomach reacts to the mind — gas, irregular appetite.', 'पाचन के भाव या राशि में चंद्र: पेट मन के अनुसार प्रतिक्रिया करता है — गैस, अनियमित भूख।'),
    planets: () => ['Mo'],
    test: (c) => some([at(c, 'Mo', [6]), c.rashi('Mo') === 6 ? c.t(bi('Moon in Virgo', 'चंद्र कन्या में')) : null]),
  },
  {
    id: 'food-poison', group: 'abdomen', system: 'digestion', tone: 'risk', weight: 1,
    name: bi('Food poisoning / stale food (Saturn + Moon)', 'फूड पॉइज़निंग / बासी भोजन (शनि + चंद्र)'),
    logic: bi('Saturn spoils what the Moon nourishes: sensitivity to stale or contaminated food.', 'चंद्र जो पोषण देता है उसे शनि बिगाड़ता है: बासी या दूषित भोजन से संवेदनशीलता।'),
    planets: () => ['Sa', 'Mo'],
    test: (c) => { const l = conjText(c, 'Sa', 'Mo'); return l ? [l] : null },
  },
  {
    id: 'acidity', group: 'abdomen', system: 'digestion', tone: 'risk', weight: 1,
    name: bi('Acidity, heat (Mars in the lagna)', 'एसिडिटी, गर्मी (लग्न में मंगल)'),
    logic: bi('Mars in the lagna sets the body on fire — pitta, acidity, ulcers. Sun with Mars in the 5th or 6th does the same.', 'लग्न में मंगल शरीर में आग लगाता है — पित्त, एसिडिटी, अल्सर। 5वें या 6ठे में सूर्य-मंगल भी यही करते हैं।'),
    planets: () => ['Ma'],
    test: (c) => some([at(c, 'Ma', [1]), [5, 6].includes(c.house('Ma')) ? conjText(c, 'Ma', 'Su') : null]),
  },
  {
    id: 'weak-digestion', group: 'abdomen', system: 'digestion', tone: 'risk', weight: 1,
    name: bi('Slow digestion (Saturn in the lagna)', 'धीमा पाचन (लग्न में शनि)'),
    logic: bi('Saturn in the lagna cools the digestive fire: slow metabolism, gas, constipation.', 'लग्न में शनि जठराग्नि को ठंडा करता है: धीमा चयापचय, गैस, कब्ज़।'),
    planets: () => ['Sa'],
    test: (c) => { const a = at(c, 'Sa', [1]); return a ? [a] : null },
  },
  {
    id: 'piles', group: 'abdomen', system: 'excretory', tone: 'risk', weight: 1,
    name: bi('Piles / fissure (Saturn + Mars)', 'बवासीर / फिशर (शनि + मंगल)'),
    logic: bi('Saturn (constipation, veins) and Mars (bleeding, heat) together — worse when the 7th, 8th or Scorpio is involved.', 'शनि (कब्ज़, नसें) और मंगल (रक्तस्राव, गर्मी) साथ — 7वां, 8वां या वृश्चिक शामिल हो तो अधिक।'),
    planets: () => ['Sa', 'Ma'],
    test: (c) => { const l = conjText(c, 'Sa', 'Ma'); return l ? keep([l, at(c, 'Sa', [7, 8]), c.rashi('Sa') === 8 ? c.t(bi('in Scorpio', 'वृश्चिक में')) : null]) : null },
  },
  {
    id: 'growth-6th', group: 'abdomen', system: 'intestines', tone: 'risk', weight: 2,
    name: bi('Rahu / Ketu in the 6th — growths', '6ठे में राहु / केतु — गांठ / वृद्धि'),
    logic: bi('A node in the house of disease: unusual growths, cysts, hard-to-diagnose infections, worms; also strong fighting power once diagnosed.', 'रोग के भाव में राहु-केतु: असामान्य वृद्धि, सिस्ट, कठिन डायग्नोसिस वाले संक्रमण, कृमि; डायग्नोसिस के बाद लड़ने की ताकत भी।'),
    planets: () => ['Ra', 'Ke'],
    test: (c) => { const a = any([at(c, 'Ra', [6]), at(c, 'Ke', [6])]); return a ? [a] : null },
  },
  {
    id: 'liver', group: 'abdomen', system: 'liver', tone: 'risk', weight: 2,
    name: bi('Liver / jaundice (troubled Jupiter)', 'लीवर / पीलिया (पीड़ित गुरु)'),
    logic: bi('Jupiter is the liver. Combust, debilitated, or retrograde and afflicted, it cannot do its work: jaundice, fatty liver, hepatitis.', 'गुरु लीवर है। अस्त, नीच, या वक्री और पीड़ित हो तो काम नहीं कर पाता: पीलिया, फैटी लीवर, हेपेटाइटिस।'),
    planets: () => ['Ju'],
    test: (c) => {
      const j = c.g('Ju')
      if (!j) return null
      const a = afflText(c, 'Ju', 1.5)
      if (j.isCombust) return keep([c.t(bi('Jupiter combust', 'गुरु अस्त')), a])
      if (j.dignity === 'debilitated') return keep([c.t(bi('Jupiter debilitated', 'गुरु नीच')), a])
      if (j.isRetro && a) return [c.t(bi('Jupiter retrograde', 'गुरु वक्री')), a]
      return null
    },
  },
  {
    id: 'diabetes', group: 'abdomen', system: 'metabolic', tone: 'risk', weight: 2,
    name: bi('Diabetes (Venus in the 6th, Jupiter in the 12th)', 'मधुमेह (6ठे में शुक्र, 12वें में गुरु)'),
    logic: bi('Venus (sweetness, pancreas) in the house of disease and Jupiter (fat, sugar metabolism) in the house of loss. Also: Jupiter afflicted in a dusthana with an afflicted Venus.', 'शुक्र (मिठास, अग्न्याशय) रोग के भाव में और गुरु (चर्बी, शुगर चयापचय) हानि के भाव में। साथ ही: दुःस्थान में पीड़ित गुरु और पीड़ित शुक्र।'),
    planets: () => ['Ve', 'Ju'],
    test: (c) => {
      const classic = all([at(c, 'Ve', [6]), at(c, 'Ju', [12])])
      if (classic) return classic
      return all([at(c, 'Ju', DUSTHANA), afflText(c, 'Ju', 1.5), afflText(c, 'Ve', 1.5)])
    },
  },
  {
    id: 'gall-bladder', group: 'abdomen', system: 'liver', tone: 'risk', weight: 2,
    name: bi('Gall bladder / stones', 'पित्ताशय / पथरी'),
    logic: bi('The class read the gall bladder from Mercury, the lagna lord and the 6th lord together: Mercury afflicted and tied to the 6th lord, with the lagna lord involved.', 'कक्षा में पित्ताशय बुध, लग्नेश और 6ठे के स्वामी से साथ में देखा गया: बुध पीड़ित और 6ठे के स्वामी से जुड़ा, लग्नेश भी शामिल।'),
    planets: (c) => ['Me', L(c, 6), L(c, 1)],
    test: (c) => {
      const l6 = L(c, 6), l1 = L(c, 1)
      return all([afflText(c, 'Me', 1.5), l6 === 'Me' ? c.t(bi('Mercury rules the 6th', 'बुध 6ठे का स्वामी')) : link(c, 'Me', l6), l1 === 'Me' ? c.t(bi('Mercury rules the lagna', 'बुध लग्नेश')) : link(c, 'Me', l1) ?? link(c, l6, l1)])
    },
  },

  // ── Pelvis, kidneys, hormones ──
  {
    id: 'kidney', group: 'pelvis', system: 'kidneys', tone: 'risk', weight: 2,
    name: bi('Kidneys (afflicted Venus and 7th)', 'किडनी (पीड़ित शुक्र और 7वां)'),
    logic: bi('Venus rules the kidneys, Libra and the 7th their place. Both afflicted: stones, infection, filtration trouble.', 'शुक्र किडनी का स्वामी, तुला और 7वां उनका स्थान। दोनों पीड़ित: पथरी, संक्रमण, फ़िल्टर की परेशानी।'),
    planets: (c) => ['Ve', L(c, 7)],
    test: (c) => all([afflText(c, 'Ve'), houseText(c, 7)]),
  },
  {
    id: 'reproductive', group: 'pelvis', system: 'reproductive', tone: 'risk', weight: 2,
    name: bi('Reproductive system', 'प्रजनन तंत्र'),
    logic: bi('Venus and Mars with Rahu, or the 7th and 8th afflicted with Venus afflicted: infection, weakness or disorder of the reproductive organs.', 'शुक्र और मंगल राहु के साथ, या 7वां व 8वां पीड़ित और शुक्र पीड़ित: प्रजनन अंगों में संक्रमण, कमज़ोरी या विकार।'),
    planets: () => ['Ve', 'Ma'],
    test: (c) => {
      const tri = c.conj('Ve', 'Ma') && c.conj('Ve', 'Ra') ? keep([conjText(c, 'Ve', 'Ma'), conjText(c, 'Ve', 'Ra')]) : null
      return tri ?? all([houseText(c, 7), houseText(c, 8), afflText(c, 'Ve')])
    },
  },
  {
    id: 'pcod', group: 'pelvis', system: 'hormones', tone: 'risk', weight: 2, female: true,
    name: bi('PCOD / PCOS — hormonal cycle', 'पीसीओडी / पीसीओएस — हार्मोन चक्र'),
    logic: bi('The Moon (cycle) and Venus (ovaries) both afflicted with the 5th or the 7th / 8th afflicted: irregular cycles, cysts on the ovaries.', 'चंद्र (चक्र) और शुक्र (अंडाशय) दोनों पीड़ित और 5वां या 7वां / 8वां पीड़ित: अनियमित चक्र, अंडाशय पर सिस्ट।'),
    planets: () => ['Mo', 'Ve'],
    test: (c) => all([afflText(c, 'Mo', 1.5), afflText(c, 'Ve', 1.5), any([houseText(c, 5), houseText(c, 7), houseText(c, 8)])]),
  },
  {
    id: 'thyroid', group: 'pelvis', system: 'hormones', tone: 'risk', weight: 2,
    name: bi('Thyroid', 'थायरॉइड'),
    logic: bi('Mercury governs the thyroid gland in the throat (2nd / 3rd, Taurus). Mercury afflicted with the throat houses afflicted.', 'बुध गले की थायरॉइड ग्रंथि का स्वामी (2रा / 3रा, वृषभ)। बुध पीड़ित और गले के भाव पीड़ित।'),
    planets: () => ['Me'],
    test: (c) => all([afflText(c, 'Me'), any([houseText(c, 2), houseText(c, 3)])]),
  },
  {
    id: 'body-odour', group: 'pelvis', system: 'reproductive', tone: 'risk', weight: 1,
    name: bi('Body odour / sexual health (Venus + node)', 'शरीर की गंध / यौन स्वास्थ्य (शुक्र + राहु-केतु)'),
    logic: bi('A node on Venus spoils its fragrance and its fluids: strong body odour, sexual infections, secretions.', 'शुक्र पर राहु-केतु उसकी सुगंध और तरल बिगाड़ते हैं: तेज़ शरीर गंध, यौन संक्रमण, स्राव।'),
    planets: () => ['Ve'],
    test: (c) => { const l = any([conjText(c, 'Ve', 'Ra'), conjText(c, 'Ve', 'Ke')]); return l ? [l] : null },
  },

  // ── Frame ──
  {
    id: 'legs-literal', group: 'frame', system: 'limbs', tone: 'risk', weight: 2, literal: true,
    name: bi('Saturn in the 6th — legs', '6ठे में शनि — पैर'),
    logic: bi('The class said this works literally: Saturn in the 6th brings trouble to the legs — pain, weakness, injury, varicose veins.', 'कक्षा में कहा गया कि यह शाब्दिक काम करता है: 6ठे में शनि पैरों में परेशानी देता है — दर्द, कमज़ोरी, चोट, वैरिकोज़ नसें।'),
    planets: () => ['Sa'],
    test: (c) => { const a = at(c, 'Sa', [6]); return a ? [a] : null },
  },
  {
    id: 'spondylitis', group: 'frame', system: 'spine', tone: 'risk', weight: 2,
    name: bi('Cervical spondylitis / neck', 'सर्वाइकल स्पॉन्डिलाइटिस / गर्दन'),
    logic: bi('Saturn (bones, stiffness) on Mercury (the cervical chakra) or in the 3rd: stiff neck, cervical pain, nerve compression in the arms.', 'शनि (हड्डी, जकड़न) बुध (गले का चक्र) पर या 3रे में: गर्दन जकड़न, सर्वाइकल दर्द, बाजुओं में नस दबना।'),
    planets: () => ['Sa', 'Me'],
    test: (c) => some([conjText(c, 'Sa', 'Me'), afflText(c, 'Sa', 1) ? at(c, 'Sa', [3]) : null]),
  },
  {
    id: 'slip-disc', group: 'frame', system: 'spine', tone: 'risk', weight: 2,
    name: bi('Slip disc / back injury', 'स्लिप डिस्क / पीठ की चोट'),
    logic: bi('Saturn and Mars joined (pressure on bone) with the 10th house (back, knees) or Capricorn involved.', 'शनि और मंगल जुड़े (हड्डी पर दबाव) और 10वां भाव (पीठ, घुटने) या मकर शामिल।'),
    planets: () => ['Sa', 'Ma'],
    test: (c) => all([link(c, 'Sa', 'Ma'), any([touches(c, 'Sa', 10), touches(c, 'Ma', 10), c.rashi('Sa') === 10 || c.rashi('Ma') === 10 ? c.t(bi('in Capricorn', 'मकर में')) : null])]),
  },
  {
    id: 'arthritis', group: 'frame', system: 'spine', tone: 'risk', weight: 2,
    name: bi('Arthritis / joint pain (vata)', 'गठिया / जोड़ों का दर्द (वात)'),
    logic: bi('Saturn (joints, vata) afflicted and the Moon (fluids, synovia) afflicted: dry, painful joints, worse in cold weather.', 'शनि (जोड़, वात) पीड़ित और चंद्र (तरल, साइनोविया) पीड़ित: सूखे, दर्दभरे जोड़, ठंड में अधिक।'),
    planets: () => ['Sa', 'Mo'],
    test: (c) => all([afflText(c, 'Sa'), afflText(c, 'Mo', 1.5), any([at(c, 'Sa', [1, 10, 6, 8]), link(c, 'Sa', 'Mo')])]),
  },
  {
    id: 'bone-tb', group: 'frame', system: 'spine', tone: 'risk', weight: 3,
    name: bi('Bone infection (bone TB type)', 'हड्डी का संक्रमण (हड्डी टीबी प्रकार)'),
    logic: bi('Saturn (bone) with Rahu (infection), a weak Sun (bone strength) and the 10th or lagna afflicted.', 'शनि (हड्डी) राहु (संक्रमण) के साथ, कमज़ोर सूर्य (हड्डी का बल) और 10वां या लग्न पीड़ित।'),
    planets: () => ['Sa', 'Ra', 'Su'],
    test: (c) => all([conjText(c, 'Sa', 'Ra'), weakText(c, 'Su'), any([houseText(c, 10), houseText(c, 1)])]),
  },
  {
    id: 'cold-feet', group: 'frame', system: 'limbs', tone: 'risk', weight: 1,
    name: bi('Cold feet / poor circulation in the feet', 'ठंडे पैर / पैरों में कम रक्त संचार'),
    logic: bi('The 12th and Pisces are the feet. Saturn or a weak Moon there: cold, numb or swollen feet.', '12वां भाव और मीन पैर हैं। वहां शनि या कमज़ोर चंद्र: ठंडे, सुन्न या सूजे पैर।'),
    planets: () => ['Sa', 'Mo'],
    test: (c) => some([at(c, 'Sa', [12]), c.house('Mo') === 12 && c.moonWeak ? at(c, 'Mo', [12]) : null, c.rashi('Sa') === 12 && c.house('Sa') !== 12 ? c.t(bi('Saturn in Pisces', 'शनि मीन में')) : null]),
  },

  // ── Skin ──
  {
    id: 'white-patch', group: 'skin', system: 'skin', tone: 'risk', weight: 2,
    name: bi('White patches (Moon + Rahu in the lagna)', 'सफ़ेद दाग (लग्न में चंद्र + राहु)'),
    logic: bi('The Moon is white, Rahu distorts, the lagna is the skin: pigment loss, leucoderma.', 'चंद्र सफ़ेद, राहु विकृत करता है, लग्न त्वचा: रंगद्रव्य की कमी, सफ़ेद दाग।'),
    planets: () => ['Mo', 'Ra'],
    test: (c) => all([at(c, 'Mo', [1]), conjText(c, 'Mo', 'Ra')]),
  },
  {
    id: 'red-skin', group: 'skin', system: 'skin', tone: 'risk', weight: 2,
    name: bi('Red eruptions (Mars + Rahu in the lagna)', 'लाल चकत्ते (लग्न में मंगल + राहु)'),
    logic: bi('Mars is red and hot, Rahu distorts: rashes, boils, psoriasis-type red patches.', 'मंगल लाल और गर्म, राहु विकृत: चकत्ते, फोड़े, सोरायसिस जैसे लाल धब्बे।'),
    planets: () => ['Ma', 'Ra'],
    test: (c) => all([at(c, 'Ma', [1]), conjText(c, 'Ma', 'Ra')]),
  },
  {
    id: 'dark-skin', group: 'skin', system: 'skin', tone: 'risk', weight: 2,
    name: bi('Dark, dry skin disease (Saturn + Rahu in the lagna)', 'काला, रूखा त्वचा रोग (लग्न में शनि + राहु)'),
    logic: bi('Saturn is dark and dry, Rahu distorts: eczema, dark patches, thickened skin.', 'शनि काला और रूखा, राहु विकृत: एक्ज़िमा, काले धब्बे, मोटी त्वचा।'),
    planets: () => ['Sa', 'Ra'],
    test: (c) => all([at(c, 'Sa', [1]), conjText(c, 'Sa', 'Ra')]),
  },
  {
    id: 'kushtha', group: 'skin', system: 'skin', tone: 'risk', weight: 2,
    name: bi('Chronic skin disease (Mercury afflicted, kushtha)', 'पुराना त्वचा रोग (पीड़ित बुध, कुष्ठ)'),
    logic: bi('Mercury is the skin\'s planet. With Saturn or Rahu in the lagna or 6th: long-running skin disease.', 'बुध त्वचा का ग्रह। शनि या राहु के साथ लग्न या 6ठे में: लंबा चलने वाला त्वचा रोग।'),
    planets: () => ['Me'],
    test: (c) => all([at(c, 'Me', [1, 6]), any([conjText(c, 'Me', 'Sa'), conjText(c, 'Me', 'Ra')])]),
  },
  {
    id: 'fungal', group: 'skin', system: 'skin', tone: 'risk', weight: 1,
    name: bi('Fungal / damp infections', 'फंगल / नमी वाले संक्रमण'),
    logic: bi('Rahu with the Moon or Venus (moisture) in the 6th or 8th, or in a water sign.', 'राहु चंद्र या शुक्र (नमी) के साथ 6ठे या 8वें में, या जल राशि में।'),
    planets: () => ['Ra'],
    test: (c) => {
      const l = any([conjText(c, 'Ra', 'Mo'), conjText(c, 'Ra', 'Ve')])
      return l && ([6, 8].includes(c.house('Ra')) || c.inWater('Ra')) ? [l] : null
    },
  },
  {
    id: 'allergy', group: 'skin', system: 'blood', tone: 'risk', weight: 1,
    name: bi('Allergies (Mercury, Moon, Rahu)', 'एलर्जी (बुध, चंद्र, राहु)'),
    logic: bi('Rahu on Mercury (skin, nerves) or the Moon (fluids, immunity) with the 6th involved: the body over-reacts to the outside world.', 'राहु बुध (त्वचा, नसें) या चंद्र (तरल, इम्युनिटी) पर और 6ठा शामिल: शरीर बाहरी चीज़ों पर अधिक प्रतिक्रिया करता है।'),
    planets: () => ['Ra', 'Me', 'Mo'],
    test: (c) => all([any([conjText(c, 'Ra', 'Me'), conjText(c, 'Ra', 'Mo')]), any([touches(c, 'Ra', 6), touches(c, 'Me', 6), touches(c, 'Mo', 6)])]),
  },
  {
    id: 'dryness-autoimmune', group: 'skin', system: 'blood', tone: 'risk', weight: 2,
    name: bi('Dry eyes and mouth, autoimmune (Sjogren type)', 'सूखी आंखें और मुंह, ऑटोइम्यून (स्जोग्रेन प्रकार)'),
    logic: bi('The Moon\'s fluids dried by Saturn and confused by Rahu, with the eye and mouth houses (2nd / 12th) involved.', 'चंद्र के तरल शनि से सूखे और राहु से भ्रमित, आंख और मुंह के भाव (2रा / 12वां) शामिल।'),
    planets: () => ['Mo', 'Sa', 'Ra'],
    test: (c) => all([link(c, 'Mo', 'Sa'), link(c, 'Mo', 'Ra'), any([at(c, 'Mo', [2, 12]), touches(c, 'Sa', 2), touches(c, 'Sa', 12)])]),
  },

  // ── Serious ──
  {
    id: 'secret-illness', group: 'serious', system: null, tone: 'risk', weight: 2,
    name: bi('Hidden illness', 'छुपा रोग'),
    logic: bi('The 6th lord hidden in the 8th or 12th, or a node in the 8th with an afflicted 8th lord: an illness that stays undiagnosed or is kept secret.', '6ठे का स्वामी 8वें या 12वें में छुपा, या 8वें में राहु-केतु और पीड़ित 8वें का स्वामी: ऐसा रोग जो पकड़ में न आए या छुपाया जाए।'),
    planets: (c) => [L(c, 6), L(c, 8)],
    test: (c) => {
      const l6 = L(c, 6)
      if ([8, 12].includes(c.house(l6)) && c.afflicted(l6)) return keep([c.f(bi('6th lord {p} in the {h}', '6ठे का स्वामी {p} {h} भाव में'), { p: pn(c, l6), h: c.ord(c.house(l6)) }), afflText(c, l6)])
      const node = any([at(c, 'Ra', [8]), at(c, 'Ke', [8])])
      return node ? all([node, afflText(c, L(c, 8))]) : null
    },
  },
  {
    id: 'cancer', group: 'serious', system: null, tone: 'risk', weight: 3,
    name: bi('Tumour / cancer signature (Mars, Rahu, Saturn, Jupiter together)', 'ट्यूमर / कैंसर का संकेत (मंगल, राहु, शनि, गुरु एक साथ)'),
    logic: bi('All four act on one house: Mars cuts and inflames, Rahu multiplies cells, Saturn hardens and sets the stage, Jupiter swells and sets the speed. Ketu joining shows surgery. Never announce it — confirm with D6 / D8, dasha and transit, and send for a check-up.', 'चारों एक भाव पर: मंगल काटता और सुजाता है, राहु कोशिकाएं बढ़ाता है, शनि कठोर करता और स्टेज तय करता है, गुरु फुलाता और गति तय करता है। केतु जुड़े तो सर्जरी। कभी घोषणा न करें — D6 / D8, दशा और गोचर से पुष्टि करें और जांच के लिए भेजें।'),
    planets: () => ['Ma', 'Ra', 'Sa', 'Ju'],
    test: (c) => {
      for (const h of [1, 6, 8, 12, 4, 5, 2, 3, 7, 9, 10, 11]) {
        const s = c.signOfHouse(h)
        const on = (id: string) => c.rashi(id) === s || c.aspects(id, s)
        if (!['Ma', 'Ra', 'Sa', 'Ju'].every(on)) continue
        const key = [1, 6, 8, 12].includes(h) || c.house('Mo') === h || c.house(L(c, 1)) === h
        if (!key) continue
        const ev = [c.f(bi('Mars, Rahu, Saturn and Jupiter all act on the {h} house ({s})', 'मंगल, राहु, शनि और गुरु चारों {h} भाव ({s}) पर'), { h: c.ord(h), s: c.signName(s) })]
        ev.push(c.f(bi('Saturn — stage: {x}', 'शनि — स्टेज: {x}'), { x: c.t(c.strong('Sa') ? bi('strong — hides it, found at a later stage', 'बलवान — छुपाता है, बाद के स्टेज में पता चलता है') : bi('not strong — found earlier', 'बलवान नहीं — जल्दी पता चलता है')) }))
        ev.push(c.f(bi('Jupiter — speed: {x}', 'गुरु — गति: {x}'), { x: c.t(c.strong('Ju') ? bi('strong — faster growth; the same Jupiter starts the healing when its dasha runs as a benefic', 'बलवान — तेज़ वृद्धि; वही गुरु शुभ दशा में हीलिंग शुरू करता है') : bi('weak — slower growth', 'कमज़ोर — धीमी वृद्धि')) }))
        if (c.rashi('Ke') === s || c.aspects('Ke', s)) ev.push(c.t(bi('Ketu also there — surgery', 'केतु भी वहां — सर्जरी')))
        if (c.rashi('Me') === s && h === 1) ev.push(c.t(bi('Mercury in it too — brain / nerve tissue', 'बुध भी — मस्तिष्क / तंत्रिका ऊतक')))
        return ev
      }
      return null
    },
  },
  {
    id: 'blood-cancer', group: 'serious', system: 'blood', tone: 'risk', weight: 3,
    name: bi('Blood disorder signature (leukaemia type)', 'रक्त विकार का संकेत (ल्यूकेमिया प्रकार)'),
    logic: bi('Mars (blood) and the Moon (plasma) both afflicted, Rahu tied to Mars, and the blood nakshatras (Ardra, Shatabhisha, Ashlesha, Jyeshtha) on Mars, the Moon or the lagna.', 'मंगल (रक्त) और चंद्र (प्लाज़्मा) दोनों पीड़ित, राहु मंगल से जुड़ा, और रक्त के नक्षत्र (आर्द्रा, शतभिषा, आश्लेषा, ज्येष्ठा) मंगल, चंद्र या लग्न पर।'),
    planets: () => ['Ma', 'Mo', 'Ra'],
    test: (c) => all([afflText(c, 'Ma'), afflText(c, 'Mo'), link(c, 'Ma', 'Ra'), any([nakIn(c, 'Ma', NAK_GROUPS.bloodCancer), nakIn(c, 'Mo', NAK_GROUPS.bloodCancer), lagnaNakIn(c, NAK_GROUPS.bloodCancer)])]),
  },
  {
    id: 'cyst', group: 'serious', system: 'blood', tone: 'risk', weight: 2,
    name: bi('Cysts, lymph swelling', 'सिस्ट, लिम्फ सूजन'),
    logic: bi('A node with the Moon or Jupiter (fluid, swelling) in the 6th or 8th: cysts, lymph nodes, water retention in a pocket.', 'राहु-केतु चंद्र या गुरु (तरल, सूजन) के साथ 6ठे या 8वें में: सिस्ट, लिम्फ नोड, किसी जगह पानी रुकना।'),
    planets: () => ['Ra', 'Ke'],
    test: (c) => {
      for (const n of ['Ra', 'Ke']) {
        if (![6, 8].includes(c.house(n))) continue
        const l = any([conjText(c, n, 'Mo'), conjText(c, n, 'Ju')])
        if (l) return [l]
      }
      return null
    },
  },
  {
    id: 'surgery', group: 'serious', system: null, tone: 'risk', weight: 2,
    name: bi('Surgery / operation', 'सर्जरी / ऑपरेशन'),
    logic: bi('Mars (knife) with Ketu (cut) on the 8th or the lagna, or Mars in the 8th aspected by Saturn: an operation in life.', 'मंगल (चाकू) केतु (काट) के साथ 8वें या लग्न पर, या 8वें में मंगल पर शनि की दृष्टि: जीवन में ऑपरेशन।'),
    planets: () => ['Ma', 'Ke'],
    test: (c) => {
      const mk = conjText(c, 'Ma', 'Ke')
      if (mk && [1, 8].includes(c.house('Ma'))) return [mk]
      const m8 = at(c, 'Ma', [8])
      if (m8 && c.aspects('Sa', c.rashi('Ma'))) return [m8, c.t(bi('Saturn aspects Mars', 'शनि की मंगल पर दृष्टि'))]
      return null
    },
  },
  {
    id: 'hospital', group: 'serious', system: null, tone: 'risk', weight: 2,
    name: bi('Hospitalisation', 'अस्पताल में भर्ती'),
    logic: bi('The 12th (hospital) and 6th (disease) lords exchange their places, or a malefic joins the 12th lord in the 6th or 8th.', '12वें (अस्पताल) और 6ठे (रोग) के स्वामी एक-दूसरे के भाव में, या 6ठे या 8वें में 12वें के स्वामी के साथ पाप ग्रह।'),
    planets: (c) => [L(c, 12), L(c, 6)],
    test: (c) => {
      const l12 = L(c, 12), l6 = L(c, 6)
      if (l12 === l6) return null
      const a = c.house(l12) === 6 ? c.f(bi('12th lord {p} in the 6th', '12वें का स्वामी {p} 6ठे में'), { p: pn(c, l12) }) : null
      const b = c.house(l6) === 12 ? c.f(bi('6th lord {p} in the 12th', '6ठे का स्वामी {p} 12वें में'), { p: pn(c, l6) }) : null
      const m = [6, 8].includes(c.house(l12)) ? NINE_MAL.find((x) => x !== l12 && c.conj(x, l12)) : undefined
      if (a && b) return [a, b]
      if ((a || at(c, l12, [8])) && m) return keep([a ?? at(c, l12, [8]), conjText(c, l12, m)])
      return null
    },
  },
]


export function runRules(c: MedCtx): RuleHit[] {
  const out: RuleHit[] = []
  for (const r of RULES) {
    if (r.female && !c.female) continue
    let ev: string[] | null = null
    try { ev = r.test(c) } catch { ev = null }
    if (!ev || ev.length === 0) continue
    out.push({
      id: r.id, group: r.group, system: r.system, tone: r.tone, weight: r.weight,
      name: c.t(r.name), logic: c.t(r.logic), literal: !!r.literal,
      evidence: [...new Set(ev.filter(Boolean))],
      planets: [...new Set(r.planets(c))],
    })
  }
  return out
}

export const RULE_COUNT = RULES.length
export const RULE_IDS = RULES.map((r) => r.id)

/** Every combination with its logic, for the notes library (no chart test). */
export function ruleCatalog(c: MedCtx) {
  return RULES.filter((r) => !r.female || c.female).map((r) => ({ id: r.id, group: r.group, tone: r.tone, weight: r.weight, literal: !!r.literal, name: c.t(r.name), logic: c.t(r.logic) }))
}
