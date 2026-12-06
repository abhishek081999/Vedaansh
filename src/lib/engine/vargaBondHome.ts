// src/lib/engine/vargaBondHome.ts
// The home half of vargaBond, after the D4 and lagna-pairing lectures:
//   D4 — the heart chart: whom a person can live with. D3 is the girlfriend or
//        boyfriend, D4 the wife or husband. Malefics on the D4 lagna / 4th make a
//        quarrelsome home; who rules the house, who clutters it, who cleans it.
//   D1 — which lords sit in the 4th, and which significators sit in water signs
//        (water signs cannot start things: no Aries navamsha falls in them).
//   Periods — maha and antar lords 6/8, 12 or 1–7 apart in D4 move the home.
//   Pair — lagna to lagna (trines escalate, 6/8 block, kendras divide the work,
//        1/2 hold the keys), the D4 overlay house to house, and running dashas.
// Pure engine — no React/DB.

import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import type { LifeTone, MarriedLifeNote } from '@/lib/engine/marriedLifeAnalysis'
import { fill, gName, rName, type EngineLang } from '@/lib/engine/divisionalLang'
import { VARGA_BOND_HOME_HI } from '@/lib/engine/locale/vargaBondHome.hi'

type Houses = Partial<Record<GrahaId, number>>
type HomeText = typeof VARGA_BOND_HOME_EN

export interface HomePairData {
  d1Houses: Houses
  d4: { asc: Rashi; houses: Houses } | null
  maha?: GrahaId
  lagnaLord: GrahaId
  eighthLord: GrahaId
}

const NINE: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const HARSH = new Set<GrahaId>(['Ma', 'Sa', 'Ra', 'Ke'])
const BENEFIC = new Set<GrahaId>(['Mo', 'Me', 'Ju', 'Ve'])
const LORDS: Record<number, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}
const SPECIAL_ASPECTS: Partial<Record<GrahaId, number[]>> = {
  Ma: [4, 8], Ju: [5, 9], Sa: [3, 10], Ra: [5, 9], Ke: [5, 9],
}
/** Dig bala: the house where each graha is strongest. */
const DIG: Partial<Record<GrahaId, number>> = { Su: 10, Ma: 10, Ju: 1, Me: 1, Mo: 4, Ve: 4, Sa: 7 }

export const VARGA_BOND_HOME_EN = {
  d4Lagna: {
    title: 'D4 lagna {sign} — the heart at home',
    signs: {
      5: 'Leo on the D4 lagna marks its own boundary and sets up its own kingdom. To keep the peace, give this person their own space and, if possible, their own home.',
      6: 'Virgo on the D4 lagna understands the world through order. Things left in the wrong place, or anything taught without a set procedure, irritates the heart.',
      8: 'Scorpio on the D4 lagna keeps the heart closed. Things at home stay hidden, and the house is often quiet of children.',
    } as Record<number, string>,
  },
  maleficHeart: { title: '{planets} on the D4 lagna and 4th — a quarrelsome home', detail: 'With malefics prominent in the heart chart there is a lot of conflict at home. As money grows, people disappear from the house; wealth is seen in things more than in relationships.' },
  beneficHeart: { title: '{planets} on the D4 lagna and 4th — a heart that keeps people', detail: 'Benefics in the heart chart look for relationships, a kind atmosphere and help at home.' },
  planet: {
    SuLagna: { title: 'Sun in the D4 lagna — you live under its rule', detail: 'In this person’s home you live by their rules. In a conflict the first thing you hear is your place: this is my house, my father put this here, I brought this. The Sun sees others as employees. If you love privacy and peace, think twice.', tone: 'caution' as LifeTone },
    SuFourth: { title: 'Sun in the D4 4th — authority at home', detail: 'Authority enters the house: rules, regulations and who owns what. Others are treated like subordinates.', tone: 'mixed' as LifeTone },
    SuHot: { title: 'Sun with {with} in the D4 4th — a hand that can rise', detail: 'The Sun’s authority joined by {with} in the 4th can turn cheap and physical in a quarrel. Malefics are one-sided: this person will not feel their own mistake.', tone: 'caution' as LifeTone },
    SaLagna: { title: 'Saturn in the D4 lagna — the one who takes it', detail: 'Saturn on the D4 lagna is the one who does all the work, is treated like a servant, and takes the blows at home. If Saturn also sits on the D3 lagna, this person is the one most at risk of being hurt at home. Watch out for them.', tone: 'caution' as LifeTone },
    SaAries: { title: 'Saturn in Aries on the D4 lagna — panic at home', detail: 'There is always a rush: hurry, the train will go, did you take the printout, tell me the OTP. Whatever is asked for quickly cannot be found, and on the day you must leave early you leave late. This person feels they do all the cleaning and keeps the house under strict discipline.', tone: 'mixed' as LifeTone },
    SaFourth: { title: 'Saturn in the D4 4th — the home becomes an office', detail: 'Files, papers, bags and the laptop fill the room until it is an office table. Clean it and you will throw out something that was needed: do not touch my things. Saturn makes a mess that others cannot tolerate.', tone: 'caution' as LifeTone },
    MaHome: { title: 'Mars in the D4 {where} — shout and get it done', detail: 'Mars understands authority and force. Work gets done here, the straight way or by shouting. This person cleans the house all day, army style: operation from six in the morning.', tone: 'mixed' as LifeTone },
    KeLagna: { title: 'Ketu in the D4 lagna — things go missing', detail: 'Things at home never stay where they were put: keys, papers, the Aadhaar card dropped in some purse. Settling in one place for long is hard for this heart.', tone: 'mixed' as LifeTone },
  } as Record<string, { title: string; detail: string; tone: LifeTone }>,
  heat: {
    marsNode: 'Mars sits with {node} in D4',
    cancer: 'Cancer, the heart of the D4, holds {planets}',
    mercury: 'Mercury is struck by malefics in D4',
    third: 'malefics ({planets}) in the D4 3rd hit before they count',
    title: { high: 'D4 heat — violence at home can rise', low: 'D4 heat — a hot home' },
    detail: '{signals}. These are the D4 patterns seen in homes where partners hurt each other. Every chart has some; the D4 shows how far the home can go. Check the partner’s D4 and the dashas before saying anything, and keep the person’s safety first.',
  },
  jupVenus: { title: 'Jupiter with Venus in D4 — an addiction', detail: 'Jupiter and Venus together in the heart chart give an addiction. Read the sign: it can be drink, or it can be bhajan and early-morning sadhana.' },
  jupVenusSag: { title: 'Jupiter with Venus in Sagittarius in D4 — addicted to devotion', detail: 'The addiction this pair gives turns to bhajan, chanting and four o’clock sadhana. No one wins an argument against this person at home.' },
  moonMars: { title: 'Moon with Mars in D4 — irritation at home', detail: 'The Moon on Mars irritates: small things at home become a fight.' },
  jupMars: { title: 'Jupiter with Mars in D4 — Jupiter lives in fear', detail: 'Mars beats Jupiter here. The wise one in the house learns to stay quiet and afraid.' },
  princess: { title: 'Moon and Venus prominent in D4 — princess treatment', detail: '{why}. This person does not do the housework; they want princess treatment at home.' },
  princessWhy: { conj: 'The Moon and Venus sit together', moonVenus: 'The Moon is in a sign of Venus', venusMoon: 'Venus is in the Moon’s sign' },
  sunSaturn: { title: 'Sun and Saturn linked in D4 — a builder of homes', detail: 'Sun with Saturn in D4 gives plenty of houses and property, and a gift for design: architecture, interiors, civil work. One Sun on another’s Saturn means the Saturn side gets hit once in life, but here inside one chart it builds.' },
  marsSaturn: { title: 'Mars with Saturn in D4 — construction and property', detail: 'Mars and Saturn together give construction, property dealing, vastu and buying and selling houses. The parents often hold good property.' },
  amavasya: { title: 'Sun with Moon in D4 — the heart cannot speak', detail: 'This person cannot express what they feel at home. The anger bursts once, then they go quietly to one side and cry.' },
  moonKetu4: { title: 'Moon with Ketu in the D4 4th — the house feels heavy', detail: 'At home this person starts to feel depressed. They need fresh air and to go out; a day spent lying at home makes it worse.' },
  jupiterStrong: { title: 'Jupiter strong in D4 — a large, bright home', detail: 'The home smells of sandalwood: big rooms, a lot of light, no clutter, a focus on the core design.' },
  sunKetu2: { title: 'Sun with Ketu in the D4 2nd — a separate kitchen', detail: 'This person will not use other people’s things at home and does not like reporting what they ate or cooked. The kitchen, and often the household, separates from the in-laws.' },
  rahuScorpio: { title: 'Rahu in Scorpio in D4 — grudges multiply', detail: 'This person bears and bears, then one day blasts. One sharp remark at home — why did you put it there, could you not make two fewer rotis — keeps running in the mind and multiplies. The grudge has to be let out.' },
  jupiterLeo5: { title: 'Jupiter in Leo in the D4 5th — a throne in the living room', detail: 'Books, a guru’s picture and God’s photo fill the living room. Jupiter in Leo makes a throne: a good seat there, worked from daily, lifts this person in spirituality and money.' },
  digStrong: { title: 'Dig bala in D4 — a feel for vastu', detail: '{planets} have directional strength in D4. The stronger the dig bala in the heart chart, the better this person senses where things belong in a house; vastu comes naturally.' },
  venusDigLost: { title: 'Venus in the D4 10th — the wrong partner', detail: 'Venus has lost its directional strength in the heart chart. The choice of whom to live with goes wrong easily; take a second opinion before committing.' },
  mars8: { title: 'Mars in the D4 8th — a home by inheritance', detail: 'A house comes, often through inheritance. Whether this person is happy in it is another question.' },
  thirdPerson: {
    title: 'Venus with Rahu in D4 — a door for a third person',
    detail: 'Venus with Rahu in the heart chart is the common mark of a third person entering through the home.{who}{exposed}',
    who: ' {planets} with them show who it would be: {types}.',
    types: {
      Sa: 'a maid, a worker or an older person',
      Ma: 'an office colleague, a friend or a gym or yoga trainer',
      Me: 'a sibling, a neighbour or a relative',
      Su: 'a boss, a landlord or someone in authority',
      Ju: 'a teacher or a guru',
      Mo: 'someone who brings comfort into the house',
    } as Partial<Record<GrahaId, string>>,
    exposed: ' The Sun or Jupiter looks at them: what is hidden here gets exposed.',
  },
  lord6in4: { title: '6th lord in the 4th — disputes come home', detail: 'The 6th lord delivers its goods to the 4th: litigation, illness and debt keep arriving at the house.' },
  lord8in4: { title: '8th lord in the 4th — in-laws in the house', detail: 'The 8th lord in the 4th brings the in-laws to sit in the home day and night.' },
  mercury4: { title: 'Mercury in the 4th — relatives keep arriving', detail: 'Mercury in the 4th brings third parties home: an aunt staying over, siblings and relatives in and out.' },
  water: {
    title: '{items} in a water sign — does not make the first move',
    detail: 'No Aries navamsha falls in a water sign, so a significator there can talk but cannot start. {items}: this person waits for the other side to begin. A Mars period removes the block.',
    venus: 'Venus', seventhLord: 'the 7th lord ({planet})', mars: 'Mars',
  },
  saturnOnVenusD9: { title: 'Saturn’s 3rd aspect on Venus in D9 — marriage waits', detail: 'In the navamsha Saturn looks at Venus by its 3rd aspect. This is a common mark in charts where marriage is delayed or does not happen easily.' },
  move: {
    title: '{maha}–{antar} in D4 — the home moves',
    eighth: 'The antardasha lord is 8th from the mahadasha lord in D4: this is the period when a home is left.',
    sixth: 'The maha and antar lords sit 6/8 in D4: the native place, or the country, is left in this period.',
    twelfth: 'The antardasha lord is 12th from the mahadasha lord in D4: a move abroad or far away.',
    seventh: 'The maha and antar lords face each other in D4: the place of living changes.',
    ketu: ' Ketu is part of this period: when the home is left, it is a complete cut, with no going back.',
  },
  // Pair
  lagnaSame: { title: 'Same lagna — {a} and {b} mirror each other', detail: 'They wanted someone like themselves and got exactly that: the same energy on both sides, the same strengths and the same blind spots.' },
  lagnaTrine: { title: 'Lagnas in trine — fights escalate', detail: 'Trines multiply whatever happens. When {a} and {b} fight it goes to the extreme: you abused me, I abuse you back; you can go to court, so can I. Strong malefics should not fall on each other between these two charts.{overlay}' },
  trineOverlay: ' Here {a}’s {p} falls on {b}’s {q} in the same house: {what}.',
  trineWhat: { MaRa: 'this pair could seriously hurt each other', SuSa: 'one side keeps draining the other' } as Record<string, string>,
  lagna68: { title: 'Lagnas 6/8 apart — both sides block', detail: '{a} and {b} create blocks for each other. He stopped talking, so she stopped; she stopped going to his family, so he stopped going to hers. A parcel arrives and nobody picks it up. Fights end in blocking and deleting.' },
  lagnaKendra: { title: 'Lagnas in kendra — separate departments', detail: '{a} and {b} divide the work: you cook, I clean; you run the house, I run the office. In a fight both go silent and do their own work. Without a spark, one of them looks for it elsewhere; after a breakup, each misses what the other used to handle.' },
  lagna12: { title: 'Lagnas 1/2 apart — {a} holds the keys', detail: '{b} knows everything, but {a} holds the resources: go, how far will you go, the keys are with me. Say sorry first, then you get the car keys.' },
  d4Overlay: {
    MoMa: { title: '{a}’s Moon on {b}’s Mars in the D4 {house}', detail: 'Moon on Mars irritates at home: {a} is easily upset by how {b} runs the house.', tone: 'caution' as LifeTone },
    SuSa: { title: '{a}’s Sun on {b}’s Saturn in the D4 {house}', detail: 'Sun on Saturn in the heart chart: once in life the Saturn side ({b}) takes a beating. This is not fate; keep anger away from hands.', tone: 'caution' as LifeTone },
    MaRa: { title: '{a}’s Mars on {b}’s Rahu in the D4 {house}', detail: 'Mars on Rahu in D4 raises violence at home. Read both charts carefully before this marriage is fixed.', tone: 'caution' as LifeTone },
    JuMa: { title: '{a}’s Jupiter on {b}’s Mars in the D4 {house}', detail: 'Jupiter on Mars: {a} lives a little afraid of {b} at home.', tone: 'mixed' as LifeTone },
  } as Record<string, { title: string; detail: string; tone: LifeTone }>,
  d4Lagnas: { title: 'D4 lagnas — {a} in {signA}, {b} in {signB}', detail: 'Lay one D4 over the other: the conflict areas of the home show where they overlap. Whoever comes into the other’s house has to be able to adopt its ways.' },
  dashaDrain: { title: '{a} in the lagna lord’s period, {b} in the 8th lord’s', detail: '{a} runs their own lagna lord while {b} runs their 8th lord. One rises as the other goes down: {b} can feel drained and lose themselves in this marriage for now.' },
  dashaSaMe: { title: '{a} in Saturn, {b} in Mercury', detail: 'The Saturn side feels like the slowest child in the class next to the fastest. Saturn wants to wait an hour and check; Mercury flies and gets cheated a few times before it listens.' },
  dashaRaKe: { title: '{ra} in Rahu, {ke} in Ketu — an odd chemistry', detail: 'Rahu invites trouble every day; Ketu’s stress stays high and its judgement is half. It is like seating a blind person in a racing car. It steadies after Ketu–Mars. In Ketu, {ke} should hold Jupiter and give food daily; in Rahu, Ketu protects {ra}.' },
}

function houseOf(rashi: number, asc: number): number {
  return ((rashi - asc + 12) % 12) + 1
}

function signOf(asc: number, house: number): Rashi {
  return ((((asc - 1 + house - 1) % 12) + 1) as Rashi)
}

function note(id: string, title: string, detail: string, tone: LifeTone): MarriedLifeNote {
  return { id, title, detail, tone }
}

function aspects(by: GrahaId, from: number, to: number): boolean {
  const off = ((to - from + 12) % 12) + 1
  return off === 7 || (SPECIAL_ASPECTS[by]?.includes(off) ?? false)
}

function list(ids: GrahaId[], lang: EngineLang): string {
  const names = ids.map(id => gName(id, lang))
  if (names.length < 2) return names.join('')
  const and = lang === 'hi' ? ' और ' : ' and '
  return `${names.slice(0, -1).join(', ')}${and}${names[names.length - 1]}`
}

function housesOf(grahas: GrahaData[], asc: number): Houses {
  const out: Houses = {}
  for (const g of grahas) if (NINE.includes(g.id)) out[g.id] = houseOf(g.rashi, asc)
  return out
}

function homeText(lang: EngineLang): HomeText {
  return lang === 'hi' ? VARGA_BOND_HOME_HI : VARGA_BOND_HOME_EN
}

/** D4 home notes, the D1 4th, water-sign significators and Saturn on Venus in D9. */
export function readHome(chart: ChartOutput, lang: EngineLang): MarriedLifeNote[] {
  const tx = homeText(lang)
  const out: MarriedLifeNote[] = []
  const d4asc = chart.vargaLagnas?.D4
  const d4g = chart.vargas?.D4
  if (d4asc && d4g?.length) {
    const h = housesOf(d4g, d4asc)
    const at = (house: number) => NINE.filter(id => h[id] === house)
    const sign = (id: GrahaId) => d4g.find(g => g.id === id)?.rashi
    const together = (p: GrahaId, q: GrahaId) => h[p] != null && h[p] === h[q]

    const lagnaSign = tx.d4Lagna.signs[d4asc]
    if (lagnaSign) out.push(note('vb-d4-lagna', fill(tx.d4Lagna.title, { sign: rName(d4asc, lang) }), lagnaSign, 'mixed'))

    const heart = [...at(1), ...at(4)]
    const mal = heart.filter(id => MALEFIC.has(id))
    const ben = heart.filter(id => BENEFIC.has(id))
    if (mal.length >= 2) out.push(note('vb-d4-malefic', fill(tx.maleficHeart.title, { planets: list(mal, lang) }), tx.maleficHeart.detail, 'caution'))
    else if (ben.length >= 2 && !mal.length) out.push(note('vb-d4-benefic', fill(tx.beneficHeart.title, { planets: list(ben, lang) }), tx.beneficHeart.detail, 'supportive'))

    const P = tx.planet
    const push = (id: string, key: string, vals: Record<string, string> = {}) =>
      out.push(note(id, fill(P[key].title, vals), fill(P[key].detail, vals), P[key].tone))
    if (h.Su === 1) push('vb-d4-su-lagna', 'SuLagna')
    if (h.Su === 4) {
      const hot = at(4).filter(id => id === 'Ma' || id === 'Ke')
      if (hot.length) push('vb-d4-su-hot', 'SuHot', { with: list(hot, lang) })
      else push('vb-d4-su-4', 'SuFourth')
    }
    if (h.Sa === 1) push(sign('Sa') === 1 ? 'vb-d4-sa-aries' : 'vb-d4-sa-lagna', sign('Sa') === 1 ? 'SaAries' : 'SaLagna')
    if (h.Sa === 4) push('vb-d4-sa-4', 'SaFourth')
    if (h.Ma === 1 || h.Ma === 4) push('vb-d4-ma', 'MaHome', { where: lang === 'hi' ? (h.Ma === 1 ? 'लग्न' : 'चतुर्थ') : (h.Ma === 1 ? 'lagna' : '4th') })
    if (h.Ke === 1) push('vb-d4-ke-lagna', 'KeLagna')

    // Heat at home.
    const signals: string[] = []
    const node = (['Ra', 'Ke'] as GrahaId[]).filter(id => together('Ma', id))
    if (node.length) signals.push(fill(tx.heat.marsNode, { node: list(node, lang) }))
    const cancerHouse = houseOf(4, d4asc)
    const inCancer = at(cancerHouse).filter(id => MALEFIC.has(id))
    if (inCancer.length) signals.push(fill(tx.heat.cancer, { planets: list(inCancer, lang) }))
    if (h.Me != null && [...HARSH].some(id => id !== 'Me' && h[id] != null && (h[id] === h.Me || aspects(id, h[id]!, h.Me!)))) signals.push(tx.heat.mercury)
    const third = at(3).filter(id => MALEFIC.has(id))
    if (third.length >= 2) signals.push(fill(tx.heat.third, { planets: list(third, lang) }))
    const heat = signals.length + (node.length ? 1 : 0)
    if (heat >= 2) {
      out.push(note('vb-d4-heat', heat >= 3 ? tx.heat.title.high : tx.heat.title.low,
        fill(tx.heat.detail, { signals: signals.join('; ') }), heat >= 3 ? 'caution' : 'mixed'))
    }

    if (together('Ju', 'Ve')) {
      const sag = sign('Ju') === 9
      out.push(note(sag ? 'vb-d4-ju-ve-sag' : 'vb-d4-ju-ve', sag ? tx.jupVenusSag.title : tx.jupVenus.title, sag ? tx.jupVenusSag.detail : tx.jupVenus.detail, sag ? 'supportive' : 'caution'))
    }
    if (together('Mo', 'Ma')) out.push(note('vb-d4-mo-ma', tx.moonMars.title, tx.moonMars.detail, 'mixed'))
    if (together('Ju', 'Ma')) out.push(note('vb-d4-ju-ma', tx.jupMars.title, tx.jupMars.detail, 'mixed'))

    const moS = sign('Mo')
    const veS = sign('Ve')
    const why = together('Mo', 'Ve') ? tx.princessWhy.conj
      : moS === 2 || moS === 7 ? tx.princessWhy.moonVenus
        : veS === 4 ? tx.princessWhy.venusMoon : ''
    if (why) out.push(note('vb-d4-princess', tx.princess.title, fill(tx.princess.detail, { why }), 'mixed'))

    const sunSat = together('Su', 'Sa') || (h.Su != null && h.Sa != null && houseOf(h.Sa, h.Su) === 7)
    if (sunSat) out.push(note('vb-d4-su-sa', tx.sunSaturn.title, tx.sunSaturn.detail, 'supportive'))
    if (together('Ma', 'Sa')) out.push(note('vb-d4-ma-sa', tx.marsSaturn.title, tx.marsSaturn.detail, 'supportive'))
    if (together('Su', 'Mo')) out.push(note('vb-d4-amavasya', tx.amavasya.title, tx.amavasya.detail, 'mixed'))
    if (h.Mo === 4 && h.Ke === 4) out.push(note('vb-d4-mo-ke-4', tx.moonKetu4.title, tx.moonKetu4.detail, 'caution'))
    if (sign('Ju') === 4 || h.Ju === 1 || h.Ju === 4) out.push(note('vb-d4-ju-strong', tx.jupiterStrong.title, tx.jupiterStrong.detail, 'supportive'))
    if (h.Su === 2 && h.Ke === 2) out.push(note('vb-d4-su-ke-2', tx.sunKetu2.title, tx.sunKetu2.detail, 'mixed'))
    if (sign('Ra') === 8) out.push(note('vb-d4-ra-scorpio', tx.rahuScorpio.title, tx.rahuScorpio.detail, 'caution'))
    if (h.Ju === 5 && sign('Ju') === 5) out.push(note('vb-d4-ju-leo-5', tx.jupiterLeo5.title, tx.jupiterLeo5.detail, 'supportive'))

    const dig = (Object.keys(DIG) as GrahaId[]).filter(id => h[id] === DIG[id])
    if (dig.length >= 2) out.push(note('vb-d4-dig', tx.digStrong.title, fill(tx.digStrong.detail, { planets: list(dig, lang) }), 'supportive'))
    if (h.Ve === 10) out.push(note('vb-d4-ve-10', tx.venusDigLost.title, tx.venusDigLost.detail, 'caution'))
    if (h.Ma === 8) out.push(note('vb-d4-ma-8', tx.mars8.title, tx.mars8.detail, 'mixed'))

    if (together('Ve', 'Ra')) {
      const T = tx.thirdPerson
      const others = NINE.filter(id => id !== 'Ve' && id !== 'Ra' && h[id] === h.Ve && T.types[id])
      const who = others.length ? fill(T.who, { planets: list(others, lang), types: others.map(id => T.types[id]).join('; ') }) : ''
      const exposed = (['Su', 'Ju'] as GrahaId[]).some(id => h[id] != null && h[id] !== h.Ve && aspects(id, h[id]!, h.Ve!)) ? T.exposed : ''
      out.push(note('vb-d4-third', T.title, fill(T.detail, { who, exposed }), 'caution'))
    }
  }

  // D1: lords and significators.
  const asc = chart.lagnas.ascRashi
  const h1 = housesOf(chart.grahas ?? [], asc)
  const lord6 = LORDS[signOf(asc, 6)]
  const lord8 = LORDS[signOf(asc, 8)]
  if (h1[lord6] === 4) out.push(note('vb-d1-6l-4', tx.lord6in4.title, tx.lord6in4.detail, 'caution'))
  if (h1[lord8] === 4) out.push(note('vb-d1-8l-4', tx.lord8in4.title, tx.lord8in4.detail, 'caution'))
  if (h1.Me === 4 && lord6 !== 'Me') out.push(note('vb-d1-me-4', tx.mercury4.title, tx.mercury4.detail, 'mixed'))

  const water = (id: GrahaId) => {
    const r = chart.grahas?.find(g => g.id === id)?.rashi
    return r === 4 || r === 8 || r === 12
  }
  const lord7 = LORDS[signOf(asc, 7)]
  const items: string[] = []
  if (water('Ve')) items.push(tx.water.venus)
  if (lord7 !== 'Ve' && water(lord7)) items.push(fill(tx.water.seventhLord, { planet: gName(lord7, lang) }))
  if (water('Ma') && lord7 !== 'Ma') items.push(tx.water.mars)
  if (items.length) {
    const joined = items.join(lang === 'hi' ? ', ' : ', ')
    out.push(note('vb-d1-water', fill(tx.water.title, { items: joined }), fill(tx.water.detail, { items: joined }), 'mixed'))
  }

  const d9asc = chart.vargaLagnas?.D9
  const d9g = chart.vargas?.D9
  if (d9asc && d9g?.length) {
    const h9 = housesOf(d9g, d9asc)
    if (h9.Sa != null && h9.Ve != null && houseOf(h9.Ve, h9.Sa) === 3) {
      out.push(note('vb-d9-sa-ve', tx.saturnOnVenusD9.title, tx.saturnOnVenusD9.detail, 'caution'))
    }
  }
  return out
}

/** Maha and antar lords apart in D4: the home moves. */
export function readHomeMove(chart: ChartOutput, path: DashaNode[], lang: EngineLang): MarriedLifeNote | null {
  const tx = homeText(lang)
  const maha = path[0]?.lord as GrahaId | undefined
  const antar = path[1]?.lord as GrahaId | undefined
  const d4asc = chart.vargaLagnas?.D4
  const d4g = chart.vargas?.D4
  if (!maha || !antar || maha === antar || !d4asc || !d4g?.length) return null
  const h = housesOf(d4g, d4asc)
  if (h[maha] == null || h[antar] == null) return null
  const off = houseOf(h[antar]!, h[maha]!)
  const kind = off === 8 ? tx.move.eighth : off === 6 ? tx.move.sixth : off === 12 ? tx.move.twelfth : off === 7 ? tx.move.seventh : ''
  if (!kind) return null
  const ketu = maha === 'Ke' || antar === 'Ke' ? tx.move.ketu : ''
  return note('vb-period-home-move', fill(tx.move.title, { maha: gName(maha, lang), antar: gName(antar, lang) }), `${kind}${ketu}`, off === 7 ? 'mixed' : 'caution')
}

export function homePairData(chart: ChartOutput, path: DashaNode[]): HomePairData {
  const asc = chart.lagnas.ascRashi
  const d4asc = chart.vargaLagnas?.D4
  const d4g = chart.vargas?.D4
  return {
    d1Houses: housesOf(chart.grahas ?? [], asc),
    d4: d4asc && d4g?.length ? { asc: d4asc, houses: housesOf(d4g, d4asc) } : null,
    maha: path[0]?.lord as GrahaId | undefined,
    lagnaLord: LORDS[asc],
    eighthLord: LORDS[signOf(asc, 8)],
  }
}

/** Lagna pairing, the D4 overlay and the running dashas between two charts. */
export function compareHome(
  a: { d1: Rashi; home: HomePairData },
  b: { d1: Rashi; home: HomePairData },
  nameA: string,
  nameB: string,
  lang: EngineLang,
): MarriedLifeNote[] {
  const tx = homeText(lang)
  const out: MarriedLifeNote[] = []
  const off = houseOf(b.d1, a.d1)
  const ab = { a: nameA, b: nameB }

  if (off === 1) out.push(note('vb-pair-lagna-same', fill(tx.lagnaSame.title, ab), tx.lagnaSame.detail, 'mixed'))
  if (off === 5 || off === 9) {
    let overlay = ''
    for (const [p, q] of [['Ma', 'Ra'], ['Su', 'Sa']] as [GrahaId, GrahaId][]) {
      for (const [x, xn, y, yn] of [[a, nameA, b, nameB], [b, nameB, a, nameA]] as const) {
        const hx = x.home.d1Houses[p]
        if (!overlay && hx != null && hx === y.home.d1Houses[q]) {
          overlay = fill(tx.trineOverlay, { a: xn, b: yn, p: gName(p, lang), q: gName(q, lang), what: tx.trineWhat[`${p}${q}`] })
        }
      }
    }
    out.push(note('vb-pair-lagna-trine', tx.lagnaTrine.title, fill(tx.lagnaTrine.detail, { ...ab, overlay }), overlay ? 'caution' : 'mixed'))
  }
  if (off === 6 || off === 8) out.push(note('vb-pair-lagna-68', tx.lagna68.title, fill(tx.lagna68.detail, ab), 'caution'))
  if (off === 4 || off === 7 || off === 10) out.push(note('vb-pair-lagna-kendra', tx.lagnaKendra.title, fill(tx.lagnaKendra.detail, ab), 'mixed'))
  if (off === 2 || off === 12) {
    // The earlier sign holds the keys (B is 2nd from A → A holds them).
    const vals = off === 2 ? ab : { a: nameB, b: nameA }
    out.push(note('vb-pair-lagna-12-keys', fill(tx.lagna12.title, vals), fill(tx.lagna12.detail, vals), 'mixed'))
  }

  const da = a.home.d4
  const db = b.home.d4
  if (da && db) {
    out.push(note('vb-pair-d4-lagnas', fill(tx.d4Lagnas.title, { ...ab, signA: rName(da.asc, lang), signB: rName(db.asc, lang) }), tx.d4Lagnas.detail, 'mixed'))
    for (const [p, q] of [['Mo', 'Ma'], ['Su', 'Sa'], ['Ma', 'Ra'], ['Ju', 'Ma']] as [GrahaId, GrahaId][]) {
      for (const [x, xn, y, yn] of [[da, nameA, db, nameB], [db, nameB, da, nameA]] as const) {
        const hx = x.houses[p]
        if (hx == null || hx !== y.houses[q]) continue
        const t = tx.d4Overlay[`${p}${q}`]
        const vals = { a: xn, b: yn, house: houseLabel(hx, lang) }
        out.push(note(`vb-pair-d4-${p}${q}-${xn === nameA ? 'ab' : 'ba'}`, fill(t.title, vals), fill(t.detail, vals), t.tone))
      }
    }
  }

  const ma = a.home.maha
  const mb = b.home.maha
  if (ma && mb) {
    if (ma === a.home.lagnaLord && mb === b.home.eighthLord) out.push(note('vb-pair-dasha-drain-ab', fill(tx.dashaDrain.title, ab), fill(tx.dashaDrain.detail, ab), 'caution'))
    if (mb === b.home.lagnaLord && ma === a.home.eighthLord) out.push(note('vb-pair-dasha-drain-ba', fill(tx.dashaDrain.title, { a: nameB, b: nameA }), fill(tx.dashaDrain.detail, { a: nameB, b: nameA }), 'caution'))
    if ((ma === 'Sa' && mb === 'Me') || (ma === 'Me' && mb === 'Sa')) {
      const vals = ma === 'Sa' ? ab : { a: nameB, b: nameA }
      out.push(note('vb-pair-dasha-sa-me', fill(tx.dashaSaMe.title, vals), tx.dashaSaMe.detail, 'mixed'))
    }
    if ((ma === 'Ra' && mb === 'Ke') || (ma === 'Ke' && mb === 'Ra')) {
      const vals = ma === 'Ra' ? { ra: nameA, ke: nameB } : { ra: nameB, ke: nameA }
      out.push(note('vb-pair-dasha-ra-ke', fill(tx.dashaRaKe.title, vals), fill(tx.dashaRaKe.detail, vals), 'caution'))
    }
  }
  return out
}

const ORD_EN = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th']
const ORD_HI = ['प्रथम', 'द्वितीय', 'तृतीय', 'चतुर्थ', 'पंचम', 'षष्ठ', 'सप्तम', 'अष्टम', 'नवम', 'दशम', 'एकादश', 'द्वादश']
function houseLabel(h: number, lang: EngineLang): string {
  return (lang === 'hi' ? ORD_HI : ORD_EN)[h - 1]
}
