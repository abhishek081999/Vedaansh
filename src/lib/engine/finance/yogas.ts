// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/yogas.ts
//  Wealth and poverty yogas, each with the condition that formed it,
//  what weakens it, and what cancels it (bhanga).
//
//  Status:
//    present   — formed, nothing weakens it
//    weak      — formed, but a planet in it is afflicted, or only partly formed
//    cancelled — formed, and a classical bhanga applies (poverty yogas)
//
//  Houses are whole-sign from the Lagna, as in engine/yogas.ts.
//  Nodes do not count for the Moon yogas (Brihat Jataka).
// ─────────────────────────────────────────────────────────────

import {
  DUSTHANAS,
  KENDRAS,
  STRONG_DIGNITY,
  TRIKONAS,
  UPACHAYAS,
  aspectersOf,
  conjoined,
  countFrom,
  exchange,
  housesRuledBy,
  lordAfflictions,
  lordOfHouse,
  mutualAspect,
  norm360,
  occupantsOf,
  type FGraha,
  type FinanceChart,
  type House,
  type LordAffliction,
} from '@/lib/engine/finance/input'
import { editionOf, src, type FinanceEdition, type SourceRef } from '@/lib/engine/finance/sources'

export type WealthYogaId =
  | 'dhana'
  | 'lakshmi'
  | 'vasumati'
  | 'adhi'
  | 'sunapha'
  | 'anapha'
  | 'durudhura'
  | 'chandraMangala'
  | 'mahabhagya'
  | 'kemadruma'
  | 'shakata'
  | 'daridra'

export type YogaStatus = 'present' | 'weak' | 'cancelled'

export interface YogaNote {
  id: string
  text: string
  refs: SourceRef[]
}

export interface DhanaLink {
  a: { house: House; lord: FGraha }
  b: { house: House; lord: FGraha }
  relation: 'same-planet' | 'conjunction' | 'exchange' | 'mutual-aspect'
  afflictions: { lord: FGraha; affliction: LordAffliction }[]
}

export interface WealthYoga {
  id: WealthYogaId
  name: string
  sanskrit: string
  nature: 'wealth' | 'poverty'
  status: YogaStatus
  planets: FGraha[]
  houses: House[]
  /** What the texts say it gives. */
  meaning: string
  /** How it formed in this chart. */
  formedBy: string[]
  weakenedBy: YogaNote[]
  cancelledBy: YogaNote[]
  refs: SourceRef[]
  edition: FinanceEdition
  /** Dhana yoga only: every lord link found. */
  links?: DhanaLink[]
}

const P5: FGraha[] = ['Ma', 'Me', 'Ju', 'Ve', 'Sa']
const BENEFICS3: FGraha[] = ['Ju', 'Ve', 'Me']

const REF = {
  dhana: src('bphs', 'Dhana yogas'),
  bjChandra: src('brihatJataka', 'Chandra yogas'),
  pdYogas: src('phaladeepika', 'Yogas'),
  saravali: src('saravali', 'Chandra yogas'),
  raman: src('raman300'),
} as const

const AFFLICTION_TEXT: Record<LordAffliction, string> = {
  debilitated: 'debilitated',
  combust: 'combust',
  dusthana: 'in a dusthana',
}

function make(
  y: Omit<WealthYoga, 'edition' | 'status' | 'weakenedBy' | 'cancelledBy'> & Partial<Pick<WealthYoga, 'weakenedBy' | 'cancelledBy'>>,
): WealthYoga {
  const weakenedBy = y.weakenedBy ?? []
  const cancelledBy = y.cancelledBy ?? []
  return {
    ...y,
    weakenedBy,
    cancelledBy,
    status: cancelledBy.length ? 'cancelled' : weakenedBy.length ? 'weak' : 'present',
    edition: editionOf(y.refs),
  }
}

function afflictionNotes(c: FinanceChart, ids: readonly FGraha[]): YogaNote[] {
  const out: YogaNote[] = []
  for (const id of new Set(ids)) {
    for (const a of lordAfflictions(c, id)) {
      out.push({ id: `${id}-${a}`, text: c.say.t('yoga.affliction', '{p} is {what}.', { p: c.say.g(id), what: c.say.t(`affl.${a}`, AFFLICTION_TEXT[a]) }), refs: [src('bphs', 'Effects of the house lords')] })
    }
  }
  return out
}

const fromMoon = (c: FinanceChart, id: FGraha) => countFrom(c.grahas.Mo.rashi, c.grahas[id].rashi)

// ── Dhana yoga (BPHS) ─────────────────────────────────────────

/**
 * A lord of a wealth house (2, 11) joined with a lord of the Lagna or a
 * trikona (1, 5, 9), or the 2nd and 11th lords joined: by conjunction,
 * exchange, mutual aspect, or one planet ruling both.
 */
export function detectDhanaYoga(c: FinanceChart): WealthYoga | null {
  const pairs: [House, House][] = [[2, 11]]
  for (const w of [2, 11] as House[]) for (const f of [1, 5, 9] as House[]) pairs.push([w, f])
  const links: DhanaLink[] = []
  for (const [h1, h2] of pairs) {
    const l1 = lordOfHouse(c, h1), l2 = lordOfHouse(c, h2)
    let relation: DhanaLink['relation'] | null = null
    if (l1 === l2) relation = 'same-planet'
    else if (exchange(c, l1, l2)) relation = 'exchange'
    else if (conjoined(c, l1, l2)) relation = 'conjunction'
    else if (mutualAspect(c, l1, l2)) relation = 'mutual-aspect'
    if (!relation) continue
    const afflictions = [...new Set([l1, l2])].flatMap(lord => lordAfflictions(c, lord).map(affliction => ({ lord, affliction })))
    links.push({ a: { house: h1, lord: l1 }, b: { house: h2, lord: l2 }, relation, afflictions })
  }
  if (!links.length) return null
  const clean = links.filter(l => !l.afflictions.length)
  const REL: Record<DhanaLink['relation'], string> = {
    'same-planet': 'are the same planet',
    conjunction: 'are conjoined',
    exchange: 'exchange signs',
    'mutual-aspect': 'aspect each other',
  }
  const say = c.say
  const formedBy = links.map(l =>
    l.relation === 'same-planet'
      ? say.t('yoga.dhana.same', '{p} rules both the {a} and the {b}.', { p: say.g(l.a.lord), a: say.o(l.a.house), b: say.o(l.b.house) })
      : say.t('yoga.dhana.link', 'The {a} lord {pa} and the {b} lord {pb} {rel}.', {
          a: say.o(l.a.house), pa: say.g(l.a.lord), b: say.o(l.b.house), pb: say.g(l.b.lord),
          rel: say.t(`yoga.rel.${l.relation}`, REL[l.relation]),
        }))
  const planets = [...new Set(links.flatMap(l => [l.a.lord, l.b.lord]))]
  const houses = [...new Set(links.flatMap(l => [l.a.house, l.b.house]))].sort((x, y) => x - y)
  return make({
    id: 'dhana',
    name: say.t('yoga.dhana.name', 'Dhana Yoga'),
    sanskrit: 'धन योग',
    nature: 'wealth',
    planets,
    houses,
    meaning: say.t('yoga.dhana.meaning', 'Wealth comes when lords of wealth and lords of fortune join. More links, and stronger lords, give more.'),
    formedBy,
    // Weak only when every link has an afflicted lord.
    weakenedBy: clean.length ? [] : afflictionNotes(c, planets),
    refs: [REF.dhana],
    links,
  })
}

// ── Lakshmi yoga ──────────────────────────────────────────────

/** 9th lord in its own or exaltation sign in a kendra or trikona, with a strong Lagna lord. */
export function detectLakshmiYoga(c: FinanceChart): WealthYoga | null {
  const l9 = lordOfHouse(c, 9), l1 = lordOfHouse(c, 1)
  const g9 = c.grahas[l9]
  const placed = KENDRAS.includes(g9.house) || TRIKONAS.includes(g9.house)
  if (!placed || !STRONG_DIGNITY.includes(g9.dignity)) return null
  const l1Afflicted = lordAfflictions(c, l1)
  const sb = c.input.shadbala?.[l1]
  const l1Weak = l1Afflicted.length > 0 || (sb ? sb.rupa < sb.required : false)
  if (l1Weak) return null
  const say = c.say
  return make({
    id: 'lakshmi',
    name: say.t('yoga.lakshmi.name', 'Lakshmi Yoga'),
    sanskrit: 'लक्ष्मी योग',
    nature: 'wealth',
    planets: [...new Set([l9, l1])],
    houses: [1, 9],
    meaning: say.t('yoga.lakshmi.meaning', 'Wealth, a good name and a comfortable life, under the grace of Lakshmi.'),
    formedBy: [
      say.t('yoga.lakshmi.l9', 'The 9th lord {p} is {dig} in the {o} house.', {
        p: say.g(l9), dig: g9.dignity === 'exalted' ? say.t('dig.exalted', 'exalted') : say.t('dig.own', 'in its own sign'), o: say.o(g9.house),
      }),
      sb
        ? say.t('yoga.lakshmi.l1Rupa', 'The Lagna lord {p} is not afflicted and has {rupa} rupas of Shadbala.', { p: say.g(l1), rupa: sb.rupa.toFixed(2) })
        : say.t('yoga.lakshmi.l1', 'The Lagna lord {p} is not afflicted.', { p: say.g(l1) }),
    ],
    weakenedBy: g9.isCombust ? afflictionNotes(c, [l9]) : [],
    refs: [REF.raman],
  })
}

// ── Vasumati yoga ─────────────────────────────────────────────

/** Jupiter, Venus and Mercury all in upachayas (3, 6, 10, 11) from the Lagna or the Moon. */
export function detectVasumatiYoga(c: FinanceChart): WealthYoga | null {
  const fromLagna = BENEFICS3.every(id => UPACHAYAS.includes(c.grahas[id].house))
  const fromMoonOk = BENEFICS3.every(id => UPACHAYAS.includes(fromMoon(c, id)))
  if (!fromLagna && !fromMoonOk) return null
  const say = c.say
  const from = fromLagna && fromMoonOk ? say.t('from.both', 'Lagna and the Moon') : fromLagna ? say.t('from.lagna', 'Lagna') : say.t('from.moon', 'Moon')
  return make({
    id: 'vasumati',
    name: say.t('yoga.vasumati.name', 'Vasumati Yoga'),
    sanskrit: 'वसुमती योग',
    nature: 'wealth',
    planets: BENEFICS3,
    houses: fromLagna ? [...new Set(BENEFICS3.map(id => c.grahas[id].house))] : [],
    meaning: say.t('yoga.vasumati.meaning', 'Wealth that keeps growing: the benefics sit in houses that improve with time.'),
    formedBy: [say.t('yoga.vasumati.formed', 'Jupiter, Venus and Mercury are all in upachayas from the {from}.', { from })],
    weakenedBy: afflictionNotes(c, BENEFICS3).filter(n => !n.id.endsWith('dusthana')),
    refs: [REF.pdYogas],
  })
}

// ── Adhi yoga ─────────────────────────────────────────────────

/** Benefics in the 6th, 7th and 8th from the Moon. All three: full; two: partial. */
export function detectAdhiYoga(c: FinanceChart): WealthYoga | null {
  const inPlace = BENEFICS3.filter(id => [6, 7, 8].includes(fromMoon(c, id)))
  if (inPlace.length < 2) return null
  const say = c.say
  const weak: YogaNote[] = inPlace.length < 3
    ? [{ id: 'partial', text: say.t('yoga.adhi.partial', 'Only {planets} are in the 6th–8th from the Moon; the full yoga needs all three benefics.', { planets: say.list(inPlace.map(say.g)) }), refs: [REF.bjChandra] }]
    : []
  for (const id of inPlace) {
    const g = c.grahas[id]
    if (g.dignity === 'debilitated' || g.isCombust) weak.push({ id: `${id}-afflicted`, text: say.t('yoga.affliction', '{p} is {what}.', { p: say.g(id), what: g.dignity === 'debilitated' ? say.t('affl.debilitated', 'debilitated') : say.t('affl.combust', 'combust') }), refs: [REF.pdYogas] })
  }
  return make({
    id: 'adhi',
    name: say.t('yoga.adhi.name', 'Adhi Yoga'),
    sanskrit: 'अधि योग',
    nature: 'wealth',
    planets: inPlace,
    houses: [],
    meaning: say.t('yoga.adhi.meaning', 'Position, comfort and wealth; the person leads others.'),
    formedBy: inPlace.map(id => say.t('yoga.fromMoon', '{p} is {o} from the Moon.', { p: say.g(id), o: say.o(fromMoon(c, id)) })),
    weakenedBy: weak,
    refs: [REF.bjChandra, REF.pdYogas],
  })
}

// ── Sunapha / Anapha / Durudhura / Kemadruma (Brihat Jataka) ──

export function detectMoonYogas(c: FinanceChart): WealthYoga[] {
  const second = P5.filter(id => fromMoon(c, id) === 2)
  const twelfth = P5.filter(id => fromMoon(c, id) === 12)
  const refs = [REF.bjChandra, REF.pdYogas]
  const say = c.say
  const names = (ids: FGraha[]) => say.list(ids.map(say.g))
  if (second.length && twelfth.length) {
    return [make({
      id: 'durudhura', name: say.t('yoga.durudhura.name', 'Durudhura Yoga'), sanskrit: 'दुरुधरा योग', nature: 'wealth',
      planets: [...second, ...twelfth], houses: [],
      meaning: say.t('yoga.durudhura.meaning', 'Wealth, vehicles and comforts, and a generous hand.'),
      formedBy: [say.t('yoga.durudhura.formed', '{a} 2nd from the Moon; {b} 12th from the Moon.', { a: names(second), b: names(twelfth) })],
      refs,
    })]
  }
  if (second.length) {
    return [make({
      id: 'sunapha', name: say.t('yoga.sunapha.name', 'Sunapha Yoga'), sanskrit: 'सुनफा योग', nature: 'wealth',
      planets: second, houses: [],
      meaning: say.t('yoga.sunapha.meaning', 'Self-earned wealth and standing, built by one’s own effort.'),
      formedBy: [say.t('yoga.sunapha.formed', '{a} 2nd from the Moon.', { a: names(second) })],
      refs,
    })]
  }
  if (twelfth.length) {
    return [make({
      id: 'anapha', name: say.t('yoga.anapha.name', 'Anapha Yoga'), sanskrit: 'अनफा योग', nature: 'wealth',
      planets: twelfth, houses: [],
      meaning: say.t('yoga.anapha.meaning', 'Comfort, good health and a well-kept life.'),
      formedBy: [say.t('yoga.anapha.formed', '{a} 12th from the Moon.', { a: names(twelfth) })],
      refs,
    })]
  }
  // Kemadruma and its cancellations.
  const cancelledBy: YogaNote[] = []
  const kendraLagna = P5.filter(id => KENDRAS.includes(c.grahas[id].house))
  if (kendraLagna.length) {
    cancelledBy.push({ id: 'planet-kendra-lagna', text: say.t('yoga.kema.kendraLagna', '{a} in a kendra from the Lagna.', { a: names(kendraLagna) }), refs: [REF.pdYogas] })
  }
  const kendraMoon = P5.filter(id => KENDRAS.includes(fromMoon(c, id)))
  if (kendraMoon.length) {
    cancelledBy.push({ id: 'planet-kendra-moon', text: say.t('yoga.kema.kendraMoon', '{a} in a kendra from the Moon.', { a: names(kendraMoon) }), refs: [REF.pdYogas] })
  }
  if (aspectersOf(c, c.grahas.Mo.house).includes('Ju')) {
    cancelledBy.push({ id: 'jupiter-aspects-moon', text: say.t('yoga.kema.juAspect', 'Jupiter aspects the Moon.'), refs: [REF.raman] })
  }
  return [make({
    id: 'kemadruma', name: say.t('yoga.kemadruma.name', 'Kemadruma Yoga'), sanskrit: 'केमद्रुम योग', nature: 'poverty',
    planets: ['Mo'], houses: [c.grahas.Mo.house],
    meaning: say.t('yoga.kemadruma.meaning', 'Struggle with money and support; the mind feels alone.'),
    formedBy: [say.t('yoga.kemadruma.formed', 'No planet other than the Sun and the nodes is 2nd or 12th from the Moon.')],
    cancelledBy,
    refs,
  })]
}

// ── Chandra-Mangala yoga ──────────────────────────────────────

export function detectChandraMangala(c: FinanceChart): WealthYoga | null {
  if (!conjoined(c, 'Mo', 'Ma')) return null
  const say = c.say
  return make({
    id: 'chandraMangala', name: say.t('yoga.chandraMangala.name', 'Chandra-Mangala Yoga'), sanskrit: 'चन्द्र-मंगल योग', nature: 'wealth',
    planets: ['Mo', 'Ma'], houses: [c.grahas.Mo.house],
    meaning: say.t('yoga.chandraMangala.meaning', 'Earning through trade and enterprise; the texts warn the means may not always be gentle.'),
    formedBy: [say.t('yoga.chandraMangala.formed', 'The Moon and Mars are together in the {o} house.', { o: say.o(c.grahas.Mo.house) })],
    weakenedBy: afflictionNotes(c, ['Mo', 'Ma']).filter(n => !n.id.endsWith('dusthana')),
    refs: [REF.raman],
  })
}

// ── Mahabhagya yoga ───────────────────────────────────────────

/** Sun above the horizon. */
const isDayBirth = (c: FinanceChart) => norm360(c.grahas.Su.lon - c.input.ascLon) >= 180

export function detectMahabhagya(c: FinanceChart): WealthYoga | null {
  const g = c.input.gender
  if (g !== 'male' && g !== 'female') return null
  const day = isDayBirth(c)
  const odd = (r: number) => r % 2 === 1
  const signs = [c.ascRashi, c.grahas.Su.rashi, c.grahas.Mo.rashi]
  const ok = g === 'male' ? day && signs.every(odd) : !day && signs.every(r => !odd(r))
  if (!ok) return null
  const say = c.say
  return make({
    id: 'mahabhagya', name: say.t('yoga.mahabhagya.name', 'Mahabhagya Yoga'), sanskrit: 'महाभाग्य योग', nature: 'wealth',
    planets: ['Su', 'Mo'], houses: [1],
    meaning: say.t('yoga.mahabhagya.meaning', 'Great fortune: wealth, standing and a long, generous life.'),
    formedBy: [g === 'male'
      ? say.t('yoga.mahabhagya.male', 'A day birth with the Lagna, Sun and Moon all in odd signs.')
      : say.t('yoga.mahabhagya.female', 'A night birth with the Lagna, Sun and Moon all in even signs.')],
    refs: [REF.raman],
  })
}

// ── Shakata yoga ──────────────────────────────────────────────

export function detectShakata(c: FinanceChart): WealthYoga | null {
  const n = countFrom(c.grahas.Ju.rashi, c.grahas.Mo.rashi)
  if (![6, 8, 12].includes(n)) return null
  const say = c.say
  const cancelledBy: YogaNote[] = KENDRAS.includes(c.grahas.Mo.house)
    ? [{ id: 'moon-kendra-lagna', text: say.t('yoga.shakata.kendra', 'The Moon is in the {o} house, a kendra from the Lagna.', { o: say.o(c.grahas.Mo.house) }), refs: [REF.raman] }]
    : []
  return make({
    id: 'shakata', name: say.t('yoga.shakata.name', 'Shakata Yoga'), sanskrit: 'शकट योग', nature: 'poverty',
    planets: ['Mo', 'Ju'], houses: [c.grahas.Mo.house],
    meaning: say.t('yoga.shakata.meaning', 'Fortune that rises and falls like a cart wheel: money comes and goes.'),
    formedBy: [say.t('yoga.shakata.formed', 'The Moon is {o} from Jupiter.', { o: say.o(n) })],
    cancelledBy,
    refs: [REF.pdYogas, REF.raman],
  })
}

// ── Daridra yoga ──────────────────────────────────────────────

/** The 11th lord in the 6th, 8th or 12th. */
export function detectDaridra(c: FinanceChart): WealthYoga | null {
  const l11 = lordOfHouse(c, 11)
  const g = c.grahas[l11]
  if (!DUSTHANAS.includes(g.house)) return null
  const say = c.say
  const cancelledBy: YogaNote[] = []
  const weakenedBy: YogaNote[] = []
  if (STRONG_DIGNITY.includes(g.dignity)) {
    cancelledBy.push({ id: 'lord-strong-sign', text: say.t('yoga.daridra.strong', '{p} is {dig} there.', { p: say.g(l11), dig: g.dignity === 'exalted' ? say.t('dig.exalted', 'exalted') : say.t('dig.own', 'in its own sign') }), refs: [REF.raman] })
  }
  const rulesDusthana = housesRuledBy(c, l11).some(h => DUSTHANAS.includes(h))
  if (rulesDusthana) {
    weakenedBy.push({ id: 'viparita', text: say.t('yoga.daridra.viparita', '{p} also rules a dusthana, so its fall there is partly a reversal (viparita).', { p: say.g(l11) }), refs: [REF.raman] })
  }
  const eleventh = occupantsOf(c, 11)
  if (eleventh.includes('Ju') || aspectersOf(c, 11).includes('Ju')) {
    weakenedBy.push({ id: 'jupiter-on-11th', text: say.t('yoga.daridra.jupiter', 'Jupiter occupies or aspects the 11th house.'), refs: [REF.raman] })
  }
  return make({
    id: 'daridra', name: say.t('yoga.daridra.name', 'Daridra Yoga'), sanskrit: 'दरिद्र योग', nature: 'poverty',
    planets: [l11], houses: [11, g.house],
    meaning: say.t('yoga.daridra.meaning', 'Gains are hard to hold; income leaks into debt, loss or expense.'),
    formedBy: [say.t('yoga.daridra.formed', 'The 11th lord {p} is in the {o} house.', { p: say.g(l11), o: say.o(g.house) })],
    weakenedBy,
    cancelledBy,
    refs: [REF.raman],
  })
}

// ── All ───────────────────────────────────────────────────────

export function detectWealthYogas(c: FinanceChart): WealthYoga[] {
  return [
    detectDhanaYoga(c),
    detectLakshmiYoga(c),
    detectVasumatiYoga(c),
    detectAdhiYoga(c),
    ...detectMoonYogas(c),
    detectChandraMangala(c),
    detectMahabhagya(c),
    detectShakata(c),
    detectDaridra(c),
  ].filter((y): y is WealthYoga => y !== null)
}
