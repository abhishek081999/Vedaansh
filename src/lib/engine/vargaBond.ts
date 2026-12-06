// src/lib/engine/vargaBond.ts
// Relationship through the divisional charts, after the marriage-and-relationship
// lecture series:
//   D3 — the mind in conversation: what it checks in a partner, how it fights,
//        and how much heat an argument can carry.
//   D7 — whom the person is drawn to (body type, the 5th, the weakest graha).
//   D9 — the bond actually lived: SOP partners, novelty, possessiveness, the
//        8th that drains fortune, the Sagittarius navamsha that fidelity guards.
//   Periods — Vimshottari pairs that open the door to a third person,
//        an approach, or a one-sided love.
// The pair compare overlays the two D3 charts house to house (never sign to
// sign) and checks how the lagnas and varga lagnas meet.
// Signals, not verdicts: every chart carries some heat. Read both charts.
// Pure engine — no React/DB.

import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import type { LifeTone, MarriedLifeNote } from '@/lib/engine/marriedLifeAnalysis'
import { fill, gName, rName, type EngineLang } from '@/lib/engine/divisionalLang'
import { getDashaPathAt } from '@/lib/engine/dasha/current'
import { dateFormat } from '@/lib/engine/dateFormat'
import { VARGA_BOND_HI } from '@/lib/engine/locale/vargaBond.hi'
import { compareHome, homePairData, readHome, readHomeMove, type HomePairData } from '@/lib/engine/vargaBondHome'

export interface VargaBondReading {
  headline: string
  summary: string
  principles: string
  /** D3: what the mind checks in a partner and how it talks. */
  talk: MarriedLifeNote[]
  /** D3: how it fights, its triggers and the heat signals. */
  fight: MarriedLifeNote[]
  /** D4 and the D1 4th: the heart at home. */
  home: MarriedLifeNote[]
  /** D7: whom the person is drawn to. */
  attraction: MarriedLifeNote[]
  /** D9 and the D1 4th / 7th: the bond lived. */
  bond: MarriedLifeNote[]
  /** Running and next Vimshottari periods. */
  periods: MarriedLifeNote[]
  /** Kept for the pair overlay: D3 lagna and the D3 house of each graha. */
  d3: { asc: Rashi; houses: Partial<Record<GrahaId, number>> } | null
  /** Kept for the pair compare: D1, D4, D7, D9 lagnas and the D7 lagna's nodes. */
  lagnas: { d1: Rashi; d4?: Rashi; d7?: Rashi; d9?: Rashi; d7Node?: 'Ra' | 'Ke' }
  /** Kept for the pair compare: D1 / D4 houses and the running mahadasha. */
  homePair: HomePairData
  /** 0–3 heat signals in the D3 (see heat notes). */
  heat: number
}

type Grahas = GrahaData[]
type Text = typeof VARGA_BOND_EN

const SEVEN: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const NINE: GrahaId[] = [...SEVEN, 'Ra', 'Ke']
const MALEFIC = new Set<GrahaId>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])
const HARSH = new Set<GrahaId>(['Ma', 'Sa', 'Ra', 'Ke'])

const LORDS: Record<number, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

/** Graha aspects counted in houses from the graha (the 7th for all). */
const SPECIAL_ASPECTS: Partial<Record<GrahaId, number[]>> = {
  Ma: [4, 8], Ju: [5, 9], Sa: [3, 10], Ra: [5, 9], Ke: [5, 9],
}

// ── English text. Hindi has the same shape in locale/vargaBond.hi.ts. ──

export const VARGA_BOND_EN = {
  headline: {
    heated: 'The divisional charts show a mind that argues hard and a bond that has to be handled with care.',
    steady: 'The divisional charts show how this person talks, whom they are drawn to and what the bond asks of them.',
  },
  summary: 'D3 is the mind in conversation: what it checks in a partner and how it fights. D4 is the heart at home: whom they can live with. D7 is whom the person is drawn to. D9 is the bond actually lived. {count} notes fire from this chart.',
  principles: 'D3 is matched house to house with the partner’s D3, never sign to sign: the energy of each space is compared. A planet of one person falling on a planet of the other in the same house shows how their words meet. D7 shows whom a person loves and the body they are drawn to; it is the boyfriend-girlfriend chart. Living together is read from D4 and D9. Every chart can fight and every chart carries some heat; D3 measures the scale. Never call violence from one chart: read both, then the dashas.',
  ord: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'],
  d3Lagna: {
    title: 'D3 lagna {sign} — what the mind checks in a partner',
    signs: {
      1: { need: 'quick action', detail: 'The mind wants a partner who acts without being asked twice. Hesitation and long explanations read as weakness.' },
      2: { need: 'money, family and taste', detail: 'The mind checks money, clothes, where the partner takes them to eat, property, the family’s values and lineage, what the parents do and how big the house is.' },
      3: { need: 'youth and talk', detail: 'The mind checks how young and lively the partner looks and keeps the talk on itself. Charm misleads this lagna easily: Rahu wraps it.' },
      4: { need: 'special treatment', detail: 'The mind needs special treatment. If everyone gets one toffee, this person needs two. Being treated like everyone else hurts.' },
      5: { need: 'visible effort', detail: 'The mind wants the partner to work for them: to come and pick them up, drop them, open the door. A partner who does not make the effort loses respect.' },
      6: { need: 'stability', detail: 'The mind checks the basics first: a steady or government job, regular income, a house, how the rent is paid, insurance and independence. Planning wins this lagna.' },
      7: { need: 'romantic words', detail: 'The mind wants beautiful, romantic communication. A partner who talks only in facts leaves this lagna hungry.' },
      8: { need: 'quiet', detail: 'The voice is forceful. The mind has little patience for a partner who keeps talking; when the temper rises, it rises hard.' },
      9: { need: 'a patient ear', detail: 'The mind wants a partner who listens patiently, like a parent did in childhood. Trust in the partner is earned slowly.' },
      10: { need: 'a track record', detail: 'The mind checks the record: bills, statements, what has actually been done. It weighs a partner like an account.' },
      11: { need: 'plans and privacy', detail: 'The mind plans dates, birthdays and surprises. It also guards its own phone and messages; privacy is part of how it loves.' },
      12: { need: 'gifts and gestures', detail: 'The first thing this mind notices is whether the partner brought something for them. Small gifts carry the love.' },
    } as Record<number, { need: string; detail: string }>,
  },
  d3LagnaPlanet: {
    Sa: { title: 'Saturn in the D3 lagna', detail: 'The mind checks bills and statements before it trusts. A man with this placement often chooses a partner whose earnings or standing are well below his own.', tone: 'mixed' as LifeTone },
    Ma: { title: 'Mars in the D3 lagna', detail: 'The question under every conversation: will this person stand up for me? A partner who stays quiet when it matters is not forgiven.', tone: 'mixed' as LifeTone },
    Ke: { title: 'Ketu in the D3 lagna', detail: 'Only a Jupiter-type partner satisfies this mind: wise, generous, a teacher. Other partners can be loved and still feel empty to it.', tone: 'mixed' as LifeTone },
    Ra: { title: 'Rahu in the D3 lagna', detail: 'The mind lives in big plans and new ideas. The daily load can quietly fall on the partner while the plan stays a plan.', tone: 'caution' as LifeTone },
  } as Partial<Record<GrahaId, { title: string; detail: string; tone: LifeTone }>>,
  introvert: { title: 'Planets crowd the D3 8th — an introvert in love', detail: '{planets} sit in the 8th of D3. Hurt is kept inside: this person may block, stop talking, even change house or city, and say nothing. They feel that speaking will not change anything.' },
  curdle: { title: 'Moon with Mercury in D3 — milk and lemon', detail: 'In conversation the Moon is milk and Mercury is lemon. Together they curdle: the person means to say something sweet and it comes out sharp, and every reply adds fuel to the argument.' },
  moonElement: {
    water: { title: 'D3 Moon in a water sign — the fight is never forgotten', detail: 'The Moon is in {sign} in D3. They will say they have forgotten the fight. They have not.' },
    fire: { title: 'D3 Moon in a fire sign — the fight comes with a threat', detail: 'The Moon is in {sign} in D3. A fight turns into a warning: I will not help you, I will not protect you, wait till you need me.' },
    air: { title: 'D3 Moon in an air sign — the fight goes public', detail: 'The Moon is in {sign} in D3. After a fight come the status updates and the venting to friends. As long as the venting continues, the marriage keeps running.' },
    earth: { title: 'D3 Moon in an earth sign — the fight asks for things back', detail: 'The Moon is in {sign} in D3. In a fight they start asking for their things back: return the money, return what I gave you.' },
  },
  moonWith: {
    Ra: { title: 'Moon with Rahu in D3 — the fight loses control', detail: 'When this person fights, it turns erratic and over the top; reason leaves the room. Do not answer at the peak.', tone: 'caution' as LifeTone },
    Ke: { title: 'Moon with Ketu in D3 — the bag gets packed', detail: 'In a fight the reflex is to leave: pack the bag, go to the parents, want a separate home.', tone: 'caution' as LifeTone },
    KeCancer: { title: 'Moon with Ketu in Cancer in D3 — the home splits', detail: 'Cancer is the home and the land. Moon with Ketu here is the combination that separates households: the fight turns into a demand for a separate house, or for a share of the property.', tone: 'caution' as LifeTone },
  },
  trigger: {
    title: '{planet} with the Sun in D3 — a trigger point',
    detail: 'Criticism, insult or blame about {area} lands on the ego here. Touch it and this person starts behaving very differently.',
    areas: {
      Mo: 'the mother or their feelings',
      Ma: 'their courage or their siblings',
      Me: 'their intelligence or the way they speak',
      Ju: 'their wisdom, their teachers or their children',
      Ve: 'their partner, above all public humiliation of the partner in front of them',
      Sa: 'their work, status or earnings',
      Ra: 'their ambitions or their unusual choices',
      Ke: 'their faith or their detachment',
    } as Partial<Record<GrahaId, string>>,
  },
  papakartari: { title: 'D3 Moon hemmed by malefics', detail: 'The Moon sits between {left} and {right} in D3, struck from both sides. Slowly, fewer and fewer people understand what this person is saying.' },
  heat: {
    marsCrushed: 'Mars, the physical body, is touched by both Saturn and Ketu in D3',
    lagnaHit: 'Mars and Saturn both reach the D3 lagna',
    lagnaKetu: 'with Ketu also on the lagna',
    victims: 'Mercury and Jupiter are both under malefics in D3',
    title: { high: 'D3 heat — arguments can turn physical', low: 'D3 heat — a hot temper in arguments' },
    detail: '{signals}. D3 is the hand, and these are the patterns seen when arguments become physical. Every chart can fight; this measures the scale, not a fate. Match it against the partner’s D3 before saying anything, and keep the person’s safety first.',
  },
  marsSaturnRemedy: { title: 'Mars with Saturn in D3 — work together', detail: 'Mars and Saturn meet in the D3 {house}. This pair is good for doing projects together; shared physical work is also the remedy. An oil massage for the partner calms the relationship and the mind.' },
  d7Lagna: {
    title: 'D7 lagna {sign}, its lord {lord} in {lordSign} — the body that attracts',
    detail: 'The body this person is drawn to: {body}. {extra}',
    body: {
      Su: 'a strong, upright frame with a commanding presence',
      Mo: 'a soft, rounded, fair look with caring eyes',
      Ma: 'an athletic, muscular, energetic build',
      Me: 'a good face structure, a youthful, lean, slim body',
      Ju: 'a healthy, strong, well-filled or chubby body',
      Ve: 'a graceful, attractive, well-groomed look',
      Sa: 'a tall, lean frame, sometimes darker or weathered',
      Ra: 'an unusual, striking or foreign look',
      Ke: 'a thin, ascetic, understated look',
    } as Record<GrahaId, string>,
    inLagna: '{planets} in the D7 lagna also colour the type.',
    changes: 'Body type and taste shift with the dasha, so read this with the running period.',
  },
  d7Fifth: { title: 'Planets in the D7 5th — what draws love in', detail: '{planets} in the 5th of D7 attract. Partners who carry that energy are the ones who arrive, and this person draws them without trying.' },
  weakest: {
    title: '{planet} is the weakest graha — the partner you seek',
    detail: 'By Shadbala, {planet} is the weakest graha in this chart ({rupa} rupas against a minimum of {min}). People attract the partner who is strong where they are weak: this person looks for someone who carries {quality}. In {planet}’s periods love can run one way: they love, and it is not returned.',
    quality: {
      Su: 'confidence, authority and a clear sense of self',
      Mo: 'emotional warmth and care',
      Ma: 'courage, drive and the ability to stand up',
      Me: 'speech, wit and the ability to handle the details',
      Ju: 'wisdom, guidance and faith',
      Ve: 'beauty, ease and the art of enjoying life',
      Sa: 'consistency, patience and staying power',
    } as Record<string, string>,
  },
  d9Sop: { title: '{planets} on the D9 1–7 axis — a life by procedure', detail: 'With {planets} on the 1–7 axis of the navamsha, this person wants life to run like a curriculum: set procedure, income that rises step by step, a house and children planned on a fixed salary. An artist or a partner whose job changes every few months makes them anxious; they deal in data points.' },
  d9Rahu: { title: 'Rahu in the D9 lagna — looking for something new', detail: 'The heart keeps looking for someone new: another community, another type, another match. What it finds it uses, then the doll changes. A new model is wanted every few months.' },
  d9RahuSeventh: { title: 'Rahu in the D9 lagna with {planets} in the 7th', detail: 'Rahu wants the new and {planets} in the 7th says: I have explored you, I have seen everything, the energy no longer matches. A very restless combination for staying with one partner.' },
  d9Sun: { title: 'Sun in the D9 lagna — possessive', detail: 'They may accept that the partner had relationships before. From now on, though, the partner is theirs: under their roof, their property. Jealousy is the price of this protection.' },
  d9Eighth: { title: '{planets} in the D9 8th — periods that drain fortune', detail: 'The 8th of the navamsha drains the battery of fortune. In the dasha or antardasha of {planets} a person tends to act in ways that empty their luck, and life can go close to zero. {running}' },
  d9EighthRunning: '{planet} is running now: protect the marriage and the money carefully in this period.',
  sagGuard: { title: 'Sagittarius in the D9 {house} — fidelity guards fortune', detail: 'Cheating damages two things first: Jupiter and the Sagittarius navamsha. Here Sagittarius is the {house} of D9{who}. When the job does not come and nothing moves, look first at what was done against this sign.' },
  sagWho: ', holding {planets}',
  jupiterSeventh: { title: 'Jupiter in the 7th — a marriage in name', detail: 'Jupiter in the 7th gives little from the marriage itself. The partner can be so self-absorbed that the life in this person is not noticed. The marriage stands, but more for the name than the nourishment.' },
  fourthMalefics: { title: '{planets} in the 4th — a heavy home', detail: 'Strong malefics in the 4th make the home a battleground: the person feels no one can touch them, the partner’s family is unwelcome, and what they love most is what gets broken. Only Mercury’s patience survives this house. Peace at home has to be protected deliberately.' },
  seventhValue: {
    title: '{sign} 7th — what keeps the partner’s respect',
    detail: 'The partner respects this person as long as they hold what the 7th sign stands for: {value}. Without it, the partner judges them from there.',
    values: {
      1: 'courage and initiative', 2: 'money and comfort', 3: 'wit and conversation', 4: 'care and a home',
      5: 'position and being number one', 6: 'usefulness and competence', 7: 'charm and balance', 8: 'loyalty and kept secrets',
      9: 'principle and growth', 10: 'status and earning', 11: 'networks and ideas', 12: 'devotion and compassion',
    } as Record<number, string>,
  },
  mercuryKetuSeventh: { title: 'Mercury with Ketu in the 7th — overthinking delays marriage', detail: 'The person digs and analyses every match until the match is gone. Marriage often happens only when the family pushes it through.' },
  thirdParty: { title: '{maha}–{antar} — a third person can enter', detail: 'The running {maha}–{antar} period joins the 7th with the {other} ({otherLabel}) in D1. Those who feel unheard look for love outside; this is the period when a third person most easily enters.' },
  thirdLabel: { 3: 'the house of new contact', 11: 'the house of friends and wishes' } as Record<number, string>,
  approach: { title: '{maha} and {antar} face each other — someone approaches', detail: 'The maha and antar lords sit on a 1–7 axis in D1. In such a period someone comes forward: an approach, a proposal, an attraction. Whether it is taken is a choice.' },
  oneSided: { title: '{planet} period — love that runs one way', detail: '{planet}, the weakest graha by Shadbala, is running as {level}. In this period this person can love without being loved back, and later say their mind was not their own.' },
  maha: 'mahadasha', antar: 'antardasha',
  shift: { title: 'Next mahadasha {planet} from {date} — taste changes', detail: 'When the dasha changes, choices change, and this is why bonds strain years later. In {planet}’s period: {taste}' },
  taste: {
    Su: 'respect and standing matter more than charm.',
    Mo: 'home, care and emotional safety come first.',
    Ma: 'energy, courage and action become attractive; patience gets short.',
    Me: 'conversation, wit and variety attract; boredom is the enemy.',
    Ju: 'the smoke, the bar and the party that once felt fun begin to feel like poison; wisdom and decency attract.',
    Ve: 'beauty, colour and perfume become visible again; the wish to explore new flavours comes up.',
    Sa: 'duty and reliability attract; romance goes quiet.',
    Ra: 'the unusual, the foreign and the forbidden attract; smoke and parties feel exciting.',
    Ke: 'the eyes close: beauty matters less, and detachment grows.',
  } as Record<GrahaId, string>,
  // Pair
  pairOverlay: {
    MoMa: { title: '{a}’s Moon on {b}’s Mars in the D3 {house}', detail: 'Moon on Mars irritates. Watch the fights: the Moon side cries while it fights, the Mars side hits back harder.', tone: 'caution' as LifeTone },
    SuSa: { title: '{a}’s Sun on {b}’s Saturn in the D3 {house}', detail: 'Sun on Saturn: anger runs hot and the Saturn side ({b}) takes the brunt. Keep arguments from ever becoming physical.', tone: 'caution' as LifeTone },
    MaSa: { title: '{a}’s Mars on {b}’s Saturn in the D3 {house}', detail: 'Mars on Saturn is good for working together and doing projects side by side. Shared work is the remedy for this pair; an oil massage calms both.', tone: 'supportive' as LifeTone },
    MaMe: { title: '{a}’s Mars on {b}’s Mercury in the D3 {house}', detail: 'Mars has no patience for Mercury. The more {b} explains, the less {a} listens.', tone: 'caution' as LifeTone },
    MaRa: { title: '{a}’s Mars on {b}’s Rahu in the D3 {house}', detail: 'Mars under Rahu: the fights in this pair are driven by in-laws, property and money more than by the two people.', tone: 'caution' as LifeTone },
    VeMe: { title: '{a}’s Venus on {b}’s Mercury in the D3 {house}', detail: 'Venus likes Mercury. The talk between them is pleasant; often this is why the match was made.', tone: 'supportive' as LifeTone },
    JuKe: { title: '{a}’s Jupiter on {b}’s Ketu in the D3 {house}', detail: 'Ketu’s mind is satisfied only by Jupiter. {b} feels understood by {a} at a level words do not reach.', tone: 'supportive' as LifeTone },
  } as Record<string, { title: string; detail: string; tone: LifeTone }>,
  pairNeeds: { title: 'D3 lagnas — {a} wants {needA}, {b} wants {needB}', detail: 'Look at each D3 on top of the other. Wherever the conflict areas fall, touch those topics less.' },
  pairNeedsSame: { title: 'Both D3 lagnas in {sign}', detail: 'Both minds check the partner for {need}. They understand each other’s test, and can be equally selfish about it.' },
  vargaMatch: {
    D4: { title: '{a}’s D4 lagna is {b}’s lagna — heart to heart', detail: 'The D4 lagna of {a} falls on the birth lagna of {b}. Their hearts match: this is someone {a} can live with.', tone: 'supportive' as LifeTone },
    D9: { title: '{a}’s D9 lagna is {b}’s lagna — a fortune link', detail: 'The navamsha lagna of {a} falls on the birth lagna of {b}. Their fortunes are tied: {b} moves {a}’s luck.', tone: 'supportive' as LifeTone },
    D7: { title: '{a}’s D7 lagna is {b}’s lagna — attraction', detail: 'The D7 lagna of {a} falls on the birth lagna of {b}. {a} is drawn to {b} more than the other way round.', tone: 'mixed' as LifeTone },
  } as Record<'D4' | 'D9' | 'D7', { title: string; detail: string; tone: LifeTone }>,
  nodeExchange: { title: 'Rahu and Ketu on the D7 lagnas — an exchange', detail: '{ra} has Rahu and {ke} has Ketu on the D7 lagna. Ketu holds Jupiter and Rahu holds Venus: after contact, {ke} gives {ra} wisdom to use, and {ra} gives {ke} pleasure. They exchange.' },
}

// ── Helpers ──

function houseOf(rashi: number, asc: number): number {
  return ((rashi - asc + 12) % 12) + 1
}

function signOf(asc: number, house: number): Rashi {
  return ((((asc - 1 + house - 1) % 12) + 1) as Rashi)
}

function note(id: string, title: string, detail: string, tone: LifeTone): MarriedLifeNote {
  return { id, title, detail, tone }
}

function varga(chart: ChartOutput, code: string): { asc: Rashi; grahas: Grahas } | null {
  const asc = chart.vargaLagnas?.[code]
  const grahas = chart.vargas?.[code]
  if (!asc || !grahas?.length) return null
  return { asc, grahas }
}

function housesIn(v: { asc: Rashi; grahas: Grahas }): Partial<Record<GrahaId, number>> {
  const out: Partial<Record<GrahaId, number>> = {}
  for (const g of v.grahas) if (NINE.includes(g.id)) out[g.id] = houseOf(g.rashi, v.asc)
  return out
}

function aspects(by: GrahaId, from: number, to: number): boolean {
  const off = ((to - from + 12) % 12) + 1
  return off === 7 || (SPECIAL_ASPECTS[by]?.includes(off) ?? false)
}

/** Grahas from `set` that sit with or aspect house `target`. */
function touching(h: Partial<Record<GrahaId, number>>, target: number, set: Iterable<GrahaId>, skip?: GrahaId): GrahaId[] {
  const out: GrahaId[] = []
  for (const id of set) {
    if (id === skip) continue
    const at = h[id]
    if (at == null) continue
    if (at === target || aspects(id, at, target)) out.push(id)
  }
  return out
}

function list(ids: GrahaId[], lang: EngineLang): string {
  const names = ids.map(id => gName(id, lang))
  if (names.length < 2) return names.join('')
  const and = lang === 'hi' ? ' और ' : ' and '
  return `${names.slice(0, -1).join(', ')}${and}${names[names.length - 1]}`
}

function element(sign: number): 'fire' | 'earth' | 'air' | 'water' {
  return (['fire', 'earth', 'air', 'water'] as const)[(sign - 1) % 4]
}

function lordedHouses(planet: GrahaId, asc: number): number[] {
  const out: number[] = []
  for (let h = 1; h <= 12; h++) if (LORDS[signOf(asc, h)] === planet) out.push(h)
  return out
}

function d1Houses(chart: ChartOutput): Partial<Record<GrahaId, number>> {
  const asc = chart.lagnas.ascRashi
  const out: Partial<Record<GrahaId, number>> = {}
  for (const g of chart.grahas ?? []) if (NINE.includes(g.id)) out[g.id] = houseOf(g.rashi, asc)
  return out
}

// ── D3 ──

function readD3(v: { asc: Rashi; grahas: Grahas }, tx: Text, lang: EngineLang): { talk: MarriedLifeNote[]; fight: MarriedLifeNote[]; heat: number } {
  const talk: MarriedLifeNote[] = []
  const fight: MarriedLifeNote[] = []
  const h = housesIn(v)
  const at = (house: number) => NINE.filter(id => h[id] === house)

  const sign = tx.d3Lagna.signs[v.asc]
  talk.push(note('vb-d3-lagna', fill(tx.d3Lagna.title, { sign: rName(v.asc, lang) }), sign.detail, 'mixed'))

  for (const id of at(1)) {
    const p = tx.d3LagnaPlanet[id]
    if (p) talk.push(note(`vb-d3-lagna-${id.toLowerCase()}`, p.title, p.detail, p.tone))
  }

  const eighth = at(8)
  if (eighth.length >= 3) {
    talk.push(note('vb-d3-introvert', tx.introvert.title, fill(tx.introvert.detail, { planets: list(eighth, lang) }), 'mixed'))
  }

  const moon = v.grahas.find(g => g.id === 'Mo')
  if (moon && h.Mo != null) {
    if (h.Me === h.Mo) talk.push(note('vb-d3-curdle', tx.curdle.title, tx.curdle.detail, 'caution'))

    const el = tx.moonElement[element(moon.rashi)]
    fight.push(note(`vb-d3-moon-${element(moon.rashi)}`, el.title, fill(el.detail, { sign: rName(moon.rashi, lang) }), 'mixed'))

    if (h.Ra === h.Mo) fight.push(note('vb-d3-moon-ra', tx.moonWith.Ra.title, tx.moonWith.Ra.detail, tx.moonWith.Ra.tone))
    if (h.Ke === h.Mo) {
      const k = moon.rashi === 4 ? tx.moonWith.KeCancer : tx.moonWith.Ke
      fight.push(note(moon.rashi === 4 ? 'vb-d3-moon-ke-cancer' : 'vb-d3-moon-ke', k.title, k.detail, k.tone))
    }

    // Papakartari: malefics in both the 12th and the 2nd from the Moon.
    const prev = ((h.Mo + 10) % 12) + 1
    const next = (h.Mo % 12) + 1
    const left = NINE.filter(id => MALEFIC.has(id) && h[id] === prev)
    const right = NINE.filter(id => MALEFIC.has(id) && h[id] === next)
    if (left.length && right.length) {
      fight.push(note('vb-d3-papakartari', tx.papakartari.title,
        fill(tx.papakartari.detail, { left: list(left, lang), right: list(right, lang) }), 'caution'))
    }
  }

  if (h.Su != null) {
    for (const id of NINE) {
      if (id === 'Su' || h[id] !== h.Su) continue
      const area = tx.trigger.areas[id]
      if (!area) continue
      fight.push(note(`vb-d3-trigger-${id.toLowerCase()}`, fill(tx.trigger.title, { planet: gName(id, lang) }),
        fill(tx.trigger.detail, { area }), 'mixed'))
    }
  }

  // Heat: Mars crushed by Saturn + Ketu; Mars and Saturn on the lagna; Mercury and Jupiter both struck.
  const signals: string[] = []
  let heat = 0
  if (h.Ma != null) {
    const onMars = touching(h, h.Ma, ['Sa', 'Ke'], 'Ma')
    if (onMars.includes('Sa') && onMars.includes('Ke')) { heat++; signals.push(tx.heat.marsCrushed) }
  }
  const onLagna = touching(h, 1, ['Ma', 'Sa', 'Ke'])
  if (onLagna.includes('Ma') && onLagna.includes('Sa')) {
    heat++
    signals.push(onLagna.includes('Ke') ? `${tx.heat.lagnaHit} ${tx.heat.lagnaKetu}` : tx.heat.lagnaHit)
  }
  const struck = (id: GrahaId) => h[id] != null && touching(h, h[id]!, HARSH, id).length > 0
  if (struck('Me') && struck('Ju')) { heat++; signals.push(tx.heat.victims) }
  if (heat) {
    fight.push(note('vb-d3-heat', heat >= 2 ? tx.heat.title.high : tx.heat.title.low,
      fill(tx.heat.detail, { signals: signals.join('; ') }), heat >= 2 ? 'caution' : 'mixed'))
  }

  if (h.Ma != null && h.Ma === h.Sa) {
    fight.push(note('vb-d3-ma-sa', tx.marsSaturnRemedy.title, fill(tx.marsSaturnRemedy.detail, { house: tx.ord[h.Ma - 1] }), 'supportive'))
  }

  return { talk, fight, heat }
}

// ── D7 ──

function readD7(chart: ChartOutput, v: { asc: Rashi; grahas: Grahas }, tx: Text, lang: EngineLang): MarriedLifeNote[] {
  const out: MarriedLifeNote[] = []
  const h = housesIn(v)
  const lord = LORDS[v.asc]
  const lordG = v.grahas.find(g => g.id === lord)
  const inLagna = NINE.filter(id => h[id] === 1)
  const extra = [
    inLagna.length ? fill(tx.d7Lagna.inLagna, { planets: list(inLagna, lang) }) : '',
    tx.d7Lagna.changes,
  ].filter(Boolean).join(' ')
  if (lordG) {
    out.push(note('vb-d7-lagna',
      fill(tx.d7Lagna.title, { sign: rName(v.asc, lang), lord: gName(lord, lang), lordSign: rName(lordG.rashi, lang) }),
      fill(tx.d7Lagna.detail, { body: tx.d7Lagna.body[lord], extra }), 'mixed'))
  }

  const fifth = NINE.filter(id => h[id] === 5)
  if (fifth.length) {
    out.push(note('vb-d7-fifth', tx.d7Fifth.title,
      fill(tx.d7Fifth.detail, { planets: list(fifth, lang) }), 'supportive'))
  }

  const weak = weakestGraha(chart)
  if (weak) {
    const sb = chart.shadbala.planets[weak]
    out.push(note('vb-weakest', fill(tx.weakest.title, { planet: gName(weak, lang) }),
      fill(tx.weakest.detail, {
        planet: gName(weak, lang),
        rupa: (sb.total ?? 0).toFixed(2),
        min: (sb.required ?? 0).toFixed(2),
        quality: tx.weakest.quality[weak] ?? '',
      }), 'mixed'))
  }
  return out
}

function weakestGraha(chart: ChartOutput): GrahaId | null {
  const id = chart.shadbala?.weakest as GrahaId | undefined
  if (!id || !SEVEN.includes(id) || !chart.shadbala.planets?.[id]) return null
  return id
}

// ── D9 and D1 ──

function readBond(chart: ChartOutput, d9: { asc: Rashi; grahas: Grahas } | null, path: DashaNode[], tx: Text, lang: EngineLang): MarriedLifeNote[] {
  const out: MarriedLifeNote[] = []
  if (d9) {
    const h = housesIn(d9)
    const at = (house: number) => NINE.filter(id => h[id] === house)

    const sop = (['Me', 'Sa'] as GrahaId[]).filter(id => h[id] === 1 || h[id] === 7)
    if (sop.length) out.push(note('vb-d9-sop', fill(tx.d9Sop.title, { planets: list(sop, lang) }), fill(tx.d9Sop.detail, { planets: list(sop, lang) }), 'mixed'))

    if (h.Ra === 1) {
      const seventh = at(7).filter(id => id === 'Mo' || id === 'Ke')
      out.push(seventh.length
        ? note('vb-d9-rahu-seventh', fill(tx.d9RahuSeventh.title, { planets: list(seventh, lang) }), fill(tx.d9RahuSeventh.detail, { planets: list(seventh, lang) }), 'caution')
        : note('vb-d9-rahu', tx.d9Rahu.title, tx.d9Rahu.detail, 'caution'))
    }

    if (h.Su === 1) out.push(note('vb-d9-sun', tx.d9Sun.title, tx.d9Sun.detail, 'mixed'))

    const eighth = at(8)
    if (eighth.length) {
      const runningIds = path.slice(0, 2).map(n => n.lord as GrahaId)
      const running = eighth.find(id => runningIds.includes(id))
      out.push(note('vb-d9-eighth', fill(tx.d9Eighth.title, { planets: list(eighth, lang) }),
        fill(tx.d9Eighth.detail, {
          planets: list(eighth, lang),
          running: running ? fill(tx.d9EighthRunning, { planet: gName(running, lang) }) : '',
        }).trim(), running ? 'caution' : 'mixed'))
    }

    const sagHouse = houseOf(9, d9.asc)
    if (sagHouse === 1 || sagHouse === 7 || h.Ju === 7) {
      const inSag = at(sagHouse)
      out.push(note('vb-d9-sag', fill(tx.sagGuard.title, { house: tx.ord[sagHouse - 1] }),
        fill(tx.sagGuard.detail, {
          house: tx.ord[sagHouse - 1],
          who: inSag.length ? fill(tx.sagWho, { planets: list(inSag, lang) }) : '',
        }), 'mixed'))
    }
  }

  const h1 = d1Houses(chart)
  const asc = chart.lagnas.ascRashi
  if (h1.Ju === 7) out.push(note('vb-d1-ju-7', tx.jupiterSeventh.title, tx.jupiterSeventh.detail, 'caution'))
  if (h1.Me === 7 && h1.Ke === 7) out.push(note('vb-d1-me-ke-7', tx.mercuryKetuSeventh.title, tx.mercuryKetuSeventh.detail, 'mixed'))

  const fourth = NINE.filter(id => MALEFIC.has(id) && id !== 'Su' && h1[id] === 4)
  const saturn = chart.grahas?.find(g => g.id === 'Sa')
  const strongSaturn4 = h1.Sa === 4 && !!saturn && ['exalted', 'own', 'moolatrikona'].includes(saturn.dignity)
  if (fourth.length >= 2 || strongSaturn4) {
    out.push(note('vb-d1-fourth', fill(tx.fourthMalefics.title, { planets: list(fourth, lang) }), tx.fourthMalefics.detail, 'caution'))
  }

  const seventhSign = signOf(asc, 7)
  out.push(note('vb-d1-seventh-value', fill(tx.seventhValue.title, { sign: rName(seventhSign, lang) }),
    fill(tx.seventhValue.detail, { value: tx.seventhValue.values[seventhSign] }), 'mixed'))
  return out
}

// ── Periods ──

function readPeriods(chart: ChartOutput, path: DashaNode[], now: number, tx: Text, lang: EngineLang): MarriedLifeNote[] {
  const out: MarriedLifeNote[] = []
  const asc = chart.lagnas.ascRashi
  const maha = path[0]?.lord as GrahaId | undefined
  const antar = path[1]?.lord as GrahaId | undefined
  if (maha && antar && maha !== antar) {
    const mh = lordedHouses(maha, asc)
    const ah = lordedHouses(antar, asc)
    for (const other of [11, 3]) {
      const joins = (mh.includes(7) && ah.includes(other)) || (ah.includes(7) && mh.includes(other))
      if (joins) {
        out.push(note('vb-period-third', fill(tx.thirdParty.title, { maha: gName(maha, lang), antar: gName(antar, lang) }),
          fill(tx.thirdParty.detail, {
            maha: gName(maha, lang), antar: gName(antar, lang),
            other: tx.ord[other - 1], otherLabel: tx.thirdLabel[other],
          }), 'caution'))
        break
      }
    }
    const h1 = d1Houses(chart)
    if (h1[maha] != null && h1[antar] != null && houseOf(h1[antar]!, h1[maha]!) === 7) {
      out.push(note('vb-period-approach', fill(tx.approach.title, { maha: gName(maha, lang), antar: gName(antar, lang) }), tx.approach.detail, 'mixed'))
    }
  }

  const weak = weakestGraha(chart)
  if (weak && (maha === weak || antar === weak)) {
    out.push(note('vb-period-one-sided', fill(tx.oneSided.title, { planet: gName(weak, lang) }),
      fill(tx.oneSided.detail, { planet: gName(weak, lang), level: maha === weak ? tx.maha : tx.antar }), 'caution'))
  }

  const next = (chart.dashas?.vimshottari ?? []).find(n => new Date(n.start).getTime() > now)
  if (next) {
    const id = next.lord as GrahaId
    const date = dateFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', year: 'numeric' }).format(new Date(next.start))
    if (tx.taste[id]) {
      out.push(note('vb-period-shift', fill(tx.shift.title, { planet: gName(id, lang), date }),
        fill(tx.shift.detail, { planet: gName(id, lang), taste: tx.taste[id] }), 'mixed'))
    }
  }
  return out
}

// ── Public API ──

export function analyzeVargaBond(chart: ChartOutput, lang: EngineLang = 'en', now: number = Date.now()): VargaBondReading | null {
  const asc = chart.lagnas?.ascRashi
  if (!asc) return null
  const tx: Text = lang === 'hi' ? VARGA_BOND_HI : VARGA_BOND_EN
  const path = chart.dashas?.vimshottari ? getDashaPathAt(chart.dashas.vimshottari, now) : []

  const d3 = varga(chart, 'D3')
  const d7 = varga(chart, 'D7')
  const d9 = varga(chart, 'D9')
  const mind = d3 ? readD3(d3, tx, lang) : { talk: [], fight: [], heat: 0 }
  const attraction = d7 ? readD7(chart, d7, tx, lang) : []
  const bond = readBond(chart, d9, path, tx, lang)
  const home = readHome(chart, lang)
  const periods = readPeriods(chart, path, now, tx, lang)
  const move = readHomeMove(chart, path, lang)
  if (move) periods.splice(Math.min(periods.length, 2), 0, move)
  const count = mind.talk.length + mind.fight.length + home.length + attraction.length + bond.length + periods.length

  const d7Node = d7 ? (['Ra', 'Ke'] as const).find(id => d7.grahas.some(g => g.id === id && g.rashi === d7.asc)) : undefined

  return {
    headline: mind.heat >= 2 ? tx.headline.heated : tx.headline.steady,
    summary: fill(tx.summary, { count }),
    principles: tx.principles,
    talk: mind.talk,
    fight: mind.fight,
    home,
    attraction,
    bond,
    periods,
    d3: d3 ? { asc: d3.asc, houses: housesIn(d3) } : null,
    lagnas: {
      d1: asc,
      d4: chart.vargaLagnas?.D4,
      d7: chart.vargaLagnas?.D7,
      d9: chart.vargaLagnas?.D9,
      d7Node,
    },
    homePair: homePairData(chart, path),
    heat: mind.heat,
  }
}

/** Notes between two charts: the D3 overlay, the D3 lagna needs, lagna pairing, the D4 overlay, dashas and varga-lagna links. */
export function compareVargaBond(
  a: VargaBondReading,
  b: VargaBondReading,
  nameA: string,
  nameB: string,
  lang: EngineLang = 'en',
): MarriedLifeNote[] {
  const tx: Text = lang === 'hi' ? VARGA_BOND_HI : VARGA_BOND_EN
  const out: MarriedLifeNote[] = []

  if (a.d3 && b.d3) {
    const keys: [GrahaId, GrahaId][] = [['Mo', 'Ma'], ['Su', 'Sa'], ['Ma', 'Sa'], ['Ma', 'Me'], ['Ma', 'Ra'], ['Ve', 'Me'], ['Ju', 'Ke']]
    const sides: [VargaBondReading['d3'], string, VargaBondReading['d3'], string][] = [
      [a.d3, nameA, b.d3, nameB],
      [b.d3, nameB, a.d3, nameA],
    ]
    const seen = new Set<string>()
    for (const [p, q] of keys) {
      for (const [x, xn, y, yn] of sides) {
        const hx = x!.houses[p]
        if (hx == null || hx !== y!.houses[q]) continue
        const id = `vb-pair-${p}${q}-${xn === nameA ? 'ab' : 'ba'}`
        if (seen.has(id)) continue
        seen.add(id)
        const t = tx.pairOverlay[`${p}${q}`]
        const vals = { a: xn, b: yn, house: tx.ord[hx - 1] }
        out.push(note(id, fill(t.title, vals), fill(t.detail, vals), t.tone))
      }
    }

    const needA = tx.d3Lagna.signs[a.d3.asc]
    const needB = tx.d3Lagna.signs[b.d3.asc]
    out.push(a.d3.asc === b.d3.asc
      ? note('vb-pair-needs', fill(tx.pairNeedsSame.title, { sign: rName(a.d3.asc, lang) }), fill(tx.pairNeedsSame.detail, { need: needA.need }), 'mixed')
      : note('vb-pair-needs', fill(tx.pairNeeds.title, { a: nameA, b: nameB, needA: needA.need, needB: needB.need }), tx.pairNeeds.detail, 'mixed'))
  }

  out.push(...compareHome({ d1: a.lagnas.d1, home: a.homePair }, { d1: b.lagnas.d1, home: b.homePair }, nameA, nameB, lang))

  for (const code of ['D4', 'D9', 'D7'] as const) {
    const key = code.toLowerCase() as 'd4' | 'd9' | 'd7'
    const t = tx.vargaMatch[code]
    for (const [x, xn, y, yn] of [[a, nameA, b, nameB], [b, nameB, a, nameA]] as const) {
      if (x.lagnas[key] && x.lagnas[key] === y.lagnas.d1) {
        const vals = { a: xn, b: yn }
        out.push(note(`vb-pair-${key}-${xn === nameA ? 'ab' : 'ba'}`, fill(t.title, vals), fill(t.detail, vals), t.tone))
      }
    }
  }

  if (a.lagnas.d7Node && b.lagnas.d7Node && a.lagnas.d7Node !== b.lagnas.d7Node) {
    const [ra, ke] = a.lagnas.d7Node === 'Ra' ? [nameA, nameB] : [nameB, nameA]
    out.push(note('vb-pair-d7-nodes', tx.nodeExchange.title, fill(tx.nodeExchange.detail, { ra, ke }), 'supportive'))
  }
  return out
}
