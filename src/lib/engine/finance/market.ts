// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/market.ts
//  Market sky: what the classical rules say about the supply and price
//  of commodities in the coming month. Pure; takes the sky from
//  marketSky.ts. The same for every reader on a given day.
//
//  Rules, Brihat Samhita (Varahamihira), N. Chidambaram Iyer's verses:
//  - 41.9–41.13, by sign. Count each planet's house from the sign that
//    owns an article. Jupiter in the 2nd, 4th, 5th, 7th, 9th, 10th or
//    11th, Mercury in the 2nd, 5th, 8th, 10th or 11th, Venus in the 6th
//    or 7th: the articles decline; elsewhere they flourish. Malefics in
//    the 3rd, 6th, 10th or 11th: they flourish; elsewhere they turn dear
//    and scarce. Strong planets count more (41.11–41.12). A benefic's
//    aspect on the sign shields it, a malefic's harms it (41.13).
//  - 42.14, at each new and full moon: benefics with or aspecting the
//    Moon raise prices; malefics with or aspecting the Sun lower them.
//  - 42.1: an eclipse on the new or full moon day raises prices.
//  - 42.2–42.12: what to store in the Sun's sign, and when to sell; the
//    verses make it conditional on the 42.1 omens, so a rule is marked
//    active only when an eclipse falls on that lunation.
//  Stations and combustions are flagged volatile after the Teji-Mandi
//  trade tradition (modern); weights and thresholds are ours.
//
//  Planets: the text names Jupiter, Mercury and Venus as the benefics;
//  the malefics here are the Sun, Mars and Saturn. The Moon moves too
//  fast for a month view and the nodes are not counted.
// ─────────────────────────────────────────────────────────────

import { DEBILITATION_SIGN, EXALTATION_SIGN, OWN_SIGNS } from '@/lib/engine/dignity'
import type { EngineLang } from '@/lib/engine/lang'
import { COMMODITY_GROUPS, SIGN_DRAVYA, STORAGE_RULES, groupSigns, type Commodity, type CommodityGroup } from '@/lib/engine/finance/dravya'
import type { MSky, MarketGraha, MarketSkyEvent, MarketSkyInput, SkyEventKind } from '@/lib/engine/finance/marketSky'
import { sayer, type Say } from '@/lib/engine/finance/say'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import type { Rashi } from '@/types/astrology'

export type Supply = 'plenty' | 'scarce' | 'mixed'
export type LunationLean = 'rise' | 'fall' | 'mixed' | 'quiet'

export interface MarketFactor {
  id: string
  text: string
  /** Positive: articles flourish / prices rise at a lunation. Vedaansh weighting. */
  weight: number
  planets: MarketGraha[]
  refs: SourceRef[]
}

export interface MarketItem {
  id: string
  name: string
  group: CommodityGroup
}

export interface SignSupply {
  sign: number
  score: number
  supply: Supply
  verse: string
  items: MarketItem[]
  factors: MarketFactor[]
}

export interface GroupTone {
  group: CommodityGroup
  name: string
  /** Weighted mean of its signs' scores. */
  score: number
  supply: Supply
}

export interface MarketDayRow {
  date: string
  /** Moon's nakshatra, 0-based. */
  moonNak: number
  /** Tithi 1–30 (1–15 bright half). */
  tithi: number
  groups: Record<CommodityGroup, number>
  /** A station, combustion change or eclipse falls this day. */
  volatile: boolean
}

export interface StorageReading {
  sun: number
  verse: string
  items: MarketItem[]
  sellAfterMonths: number | null
  /** The 42.1 omen (an eclipse on this lunation) is present. */
  active: boolean
  text: string
}

export interface LunationReading {
  kind: 'new' | 'full'
  at: string
  sunSign: number
  moonSign: number
  moonNak: number
  eclipse: boolean
  lean: LunationLean
  text: string
  factors: MarketFactor[]
  storage: StorageReading
}

export type MarketEventKind = SkyEventKind | 'eclipse-solar' | 'eclipse-lunar' | 'new-moon' | 'full-moon'

export interface MarketEventRow {
  kind: MarketEventKind
  planet: MarketGraha | null
  at: string
  sign: number
  text: string
  volatile: boolean
  refs: SourceRef[]
}

export interface MarketSky {
  full: boolean
  /** First day of the calendar (today, UTC). */
  date: string
  headline: string
  today: { groups: GroupTone[]; signs: SignSupply[] }
  days: MarketDayRow[]
  lunations: LunationReading[]
  events: MarketEventRow[]
}

const BENEFICS: readonly MarketGraha[] = ['Ju', 'Me', 'Ve']
const MALEFICS: readonly MarketGraha[] = ['Su', 'Ma', 'Sa']

/** Houses (counted from the sign) where each planet makes the sign's articles decline. */
const DECLINE_HOUSES: Partial<Record<MarketGraha, readonly number[]>> = {
  Ju: [2, 4, 5, 7, 9, 10, 11],
  Me: [2, 5, 8, 10, 11],
  Ve: [6, 7],
}
const MALEFIC_GOOD = [3, 6, 10, 11]

/** Graha drishti, counted from the planet's sign (the 7th for all). */
const ASPECTS: Record<MarketGraha, readonly number[]> = {
  Su: [7], Mo: [7], Me: [7], Ve: [7], Ma: [4, 7, 8], Ju: [5, 7, 9], Sa: [3, 7, 10], Ra: [], Ke: [],
}

const SIGN_THRESHOLD = 1.5
const GROUP_THRESHOLD = 1

const BS = (verse: string) => src('brihatSamhita', verse)
const TEJI = src('tejiMandi', 'Stations and combustion')

const signOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30) + 1
const houseFrom = (from: number, to: number) => ((to - from + 12) % 12) + 1
const round = (n: number) => Math.round(n * 100) / 100

function aspects(id: MarketGraha, fromSign: number, toSign: number): boolean {
  return ASPECTS[id].includes(houseFrom(fromSign, toSign))
}

/** 41.11–41.12 "powerful": own or exaltation sign counts half again, debilitation half. */
function power(id: MarketGraha, sign: number): number {
  if (EXALTATION_SIGN[id] === sign || OWN_SIGNS[id]?.includes(sign as Rashi)) return 1.5
  if (DEBILITATION_SIGN[id] === sign) return 0.5
  return 1
}

function powerNote(say: Say, p: number): string {
  if (p > 1) return ' ' + say.t('mkt.f.strong', 'It is strong (own or exaltation sign), so it counts more.')
  if (p < 1) return ' ' + say.t('mkt.f.weak', 'It is debilitated, so it counts less.')
  return ''
}

function itemsOf(say: Say, items: readonly Commodity[]): MarketItem[] {
  return items.map(i => ({ id: i.id, name: say.t(`dravya.${i.id}`, i.en), group: i.group }))
}

export function signSupply(sign: number, sky: MSky, say: Say): SignSupply {
  const factors: MarketFactor[] = []
  const vars = (id: MarketGraha, h: number) => ({ planet: say.g(id), sign: say.r(sign), h: say.o(h) })

  for (const id of BENEFICS) {
    const at = signOf(sky[id].lon)
    const h = houseFrom(sign, at)
    const p = power(id, at)
    const decline = DECLINE_HOUSES[id]!.includes(h)
    factors.push({
      id: `${id}-${decline ? 'decline' : 'flourish'}`,
      text: decline
        ? say.t('mkt.f.benefic-decline', '{planet} is in the {h} house from {sign}: its articles decline.', vars(id, h)) + powerNote(say, p)
        : say.t('mkt.f.benefic-flourish', '{planet} is in the {h} house from {sign}: its articles flourish.', vars(id, h)) + powerNote(say, p),
      weight: round((decline ? -1 : 1) * p),
      planets: [id],
      refs: [BS('41.9'), BS('41.12')],
    })
  }
  for (const id of MALEFICS) {
    const at = signOf(sky[id].lon)
    const h = houseFrom(sign, at)
    const p = power(id, at)
    const good = MALEFIC_GOOD.includes(h)
    factors.push({
      id: `${id}-${good ? 'flourish' : 'dear'}`,
      text: good
        ? say.t('mkt.f.malefic-flourish', '{planet} is in the {h} house from {sign}, an upachaya: its articles flourish.', vars(id, h)) + powerNote(say, p)
        : say.t('mkt.f.malefic-dear', '{planet} is in the {h} house from {sign}: its articles turn dear and scarce.', vars(id, h)) + powerNote(say, p),
      weight: round((good ? 1 : -1) * p),
      planets: [id],
      refs: [BS(good ? '41.9' : '41.11')],
    })
  }
  // 41.13: aspects on the sign itself.
  for (const id of [...BENEFICS, ...MALEFICS]) {
    const at = signOf(sky[id].lon)
    if (at === sign || !aspects(id, at, sign)) continue
    const benefic = BENEFICS.includes(id)
    factors.push({
      id: `${id}-${benefic ? 'shields' : 'harms'}`,
      text: benefic
        ? say.t('mkt.f.benefic-aspect', '{planet} aspects {sign}: the sign is shielded from harm.', { planet: say.g(id), sign: say.r(sign) })
        : say.t('mkt.f.malefic-aspect', '{planet} aspects {sign}: its articles suffer.', { planet: say.g(id), sign: say.r(sign) }),
      weight: benefic ? 0.5 : -0.5,
      planets: [id],
      refs: [BS('41.13')],
    })
  }

  const score = round(factors.reduce((s, f) => s + f.weight, 0))
  const d = SIGN_DRAVYA[sign]
  return {
    sign,
    score,
    supply: score >= SIGN_THRESHOLD ? 'plenty' : score <= -SIGN_THRESHOLD ? 'scarce' : 'mixed',
    verse: d.verse,
    items: itemsOf(say, d.items),
    factors,
  }
}

function groupScores(scores: Record<number, number>): Record<CommodityGroup, number> {
  const out = {} as Record<CommodityGroup, number>
  for (const g of COMMODITY_GROUPS) {
    const signs = groupSigns(g)
    const total = signs.reduce((s, x) => s + x.count, 0)
    out[g] = round(signs.reduce((s, x) => s + scores[x.sign] * x.count, 0) / total)
  }
  return out
}

const groupSupply = (score: number): Supply => (score >= GROUP_THRESHOLD ? 'plenty' : score <= -GROUP_THRESHOLD ? 'scarce' : 'mixed')

function tithiOf(sky: MSky): number {
  const e = (((sky.Mo.lon - sky.Su.lon) % 360) + 360) % 360
  return Math.floor(e / 12) + 1
}
const nakOf = (lon: number) => Math.floor(((((lon % 360) + 360) % 360) * 27) / 360)

function readLunation(l: MarketSkyInput['lunations'][number], eclipses: MarketSkyInput['eclipses'], say: Say): LunationReading {
  const sunSign = signOf(l.pos.Su.lon)
  const moonSign = signOf(l.pos.Mo.lon)
  const kindName = l.kind === 'new' ? say.t('mkt.kind.new', 'new moon') : say.t('mkt.kind.full', 'full moon')
  const factors: MarketFactor[] = []

  for (const id of BENEFICS) {
    const at = signOf(l.pos[id].lon)
    const withMoon = at === moonSign
    if (!withMoon && !aspects(id, at, moonSign)) continue
    factors.push({
      id: `${id}-${withMoon ? 'with' : 'aspects'}-moon`,
      text: withMoon
        ? say.t('mkt.l.benefic-with', '{planet} is with the Moon at this {kind}: prices rise.', { planet: say.g(id), kind: kindName })
        : say.t('mkt.l.benefic-aspect', '{planet} aspects the Moon at this {kind}: prices rise.', { planet: say.g(id), kind: kindName }),
      weight: 1,
      planets: [id],
      refs: [BS('42.14')],
    })
  }
  for (const id of ['Ma', 'Sa'] as const) {
    const at = signOf(l.pos[id].lon)
    const withSun = at === sunSign
    if (!withSun && !aspects(id, at, sunSign)) continue
    factors.push({
      id: `${id}-${withSun ? 'with' : 'aspects'}-sun`,
      text: withSun
        ? say.t('mkt.l.malefic-with', '{planet} is with the Sun: prices fall.', { planet: say.g(id) })
        : say.t('mkt.l.malefic-aspect', '{planet} aspects the Sun: prices fall.', { planet: say.g(id) }),
      weight: -1,
      planets: [id],
      refs: [BS('42.14')],
    })
  }
  const t = Date.parse(l.at)
  const eclipse = eclipses.some(e => e.kind === (l.kind === 'new' ? 'solar' : 'lunar') && Math.abs(Date.parse(e.max) - t) < 36 * 3600_000)
  if (eclipse) {
    factors.push({
      id: `eclipse-${l.kind}`,
      text: l.kind === 'new'
        ? say.t('mkt.l.eclipse-solar', 'A solar eclipse falls on this new moon: prices rise.')
        : say.t('mkt.l.eclipse-lunar', 'A lunar eclipse falls on this full moon: prices rise.'),
      weight: 1,
      planets: [],
      refs: [BS('42.1')],
    })
  }

  const up = factors.filter(f => f.weight > 0).length
  const down = factors.filter(f => f.weight < 0).length
  const lean: LunationLean = up === 0 && down === 0 ? 'quiet' : up > down ? 'rise' : down > up ? 'fall' : 'mixed'
  const leanText = {
    rise: say.t('mkt.lean.rise', 'The {kind} in {sign} leans to rising prices.', { kind: kindName, sign: say.r(moonSign) }),
    fall: say.t('mkt.lean.fall', 'The {kind} in {sign} leans to falling prices.', { kind: kindName, sign: say.r(moonSign) }),
    mixed: say.t('mkt.lean.mixed', 'The {kind} in {sign} pulls both ways.', { kind: kindName, sign: say.r(moonSign) }),
    quiet: say.t('mkt.lean.quiet', 'The {kind} in {sign} is quiet: no rule of 42.14 applies.', { kind: kindName, sign: say.r(moonSign) }),
  }[lean]

  const rule = STORAGE_RULES[sunSign]
  const items = itemsOf(say, rule.items)
  const list = say.list(items.map(i => i.name))
  const storage: StorageReading = {
    sun: sunSign,
    verse: rule.verse,
    items,
    sellAfterMonths: rule.sellAfterMonths,
    active: eclipse,
    text: rule.sellAfterMonths === null
      ? say.t('mkt.store.buy', 'Sun in {sign}: buy {items}.', { sign: say.r(sunSign), items: list })
      : say.t('mkt.store.hold', 'Sun in {sign}: store {items} and sell after {months} months.', { sign: say.r(sunSign), items: list, months: rule.sellAfterMonths }),
  }

  return { kind: l.kind, at: l.at, sunSign, moonSign, moonNak: nakOf(l.pos.Mo.lon), eclipse, lean, text: leanText, factors, storage }
}

/** Teji-Mandi: stations of any star planet, and Mercury, Venus or Jupiter going in or out of combustion. */
const isVolatile = (e: MarketSkyEvent) => e.kind.startsWith('station') || (e.kind.startsWith('combust') && ['Me', 'Ve', 'Ju'].includes(e.planet))

function eventRow(e: MarketSkyEvent, say: Say, moonNak: number): MarketEventRow {
  const v = { planet: say.g(e.planet), sign: say.r(e.sign), nak: say.k(moonNak) }
  const texts: Record<SkyEventKind, string> = {
    ingress: e.planet === 'Su'
      ? say.t('mkt.e.sankranti', 'Sun enters {sign} (Sankranti); the Moon is in {nak}.', v)
      : say.t('mkt.e.ingress', '{planet} enters {sign}.', v),
    'station-retro': say.t('mkt.e.station-retro', '{planet} stations and turns retrograde in {sign}.', v),
    'station-direct': say.t('mkt.e.station-direct', '{planet} stations and turns direct in {sign}.', v),
    'combust-start': say.t('mkt.e.combust-start', '{planet} becomes combust in {sign}.', v),
    'combust-end': say.t('mkt.e.combust-end', '{planet} comes out of combustion in {sign}.', v),
  }
  const volatile = isVolatile(e)
  return { kind: e.kind, planet: e.planet, at: e.at, sign: e.sign, text: texts[e.kind], volatile, refs: volatile ? [TEJI] : [] }
}

export interface MarketOptions {
  lang?: EngineLang
  /** Free gets today's headline and group bands only. */
  full?: boolean
}

export function analyzeMarketSky(input: MarketSkyInput, opts: MarketOptions = {}): MarketSky | null {
  if (input.days.length === 0) return null
  const say = sayer(opts.lang ?? 'en')
  const full = opts.full ?? true

  const days: MarketDayRow[] = []
  let todaySigns: SignSupply[] = []
  const dayEvents = new Set<string>()
  for (const e of input.events) if (isVolatile(e)) dayEvents.add(e.at.slice(0, 10))
  for (const e of input.eclipses) dayEvents.add(e.max.slice(0, 10))

  input.days.forEach((d, i) => {
    const signs = Array.from({ length: 12 }, (_, k) => signSupply(k + 1, d.pos, say))
    if (i === 0) todaySigns = signs
    const scores: Record<number, number> = {}
    for (const s of signs) scores[s.sign] = s.score
    days.push({ date: d.date, moonNak: nakOf(d.pos.Mo.lon), tithi: tithiOf(d.pos), groups: groupScores(scores), volatile: dayEvents.has(d.date) })
  })

  const groupName = (g: CommodityGroup) => say.t(`mkt.group.${g}`, GROUP_EN[g])
  const todayGroups: GroupTone[] = COMMODITY_GROUPS.map(g => ({ group: g, name: groupName(g), score: days[0].groups[g], supply: groupSupply(days[0].groups[g]) }))

  const lunations = input.lunations.map(l => readLunation(l, input.eclipses, say))

  const moonNakAt = (iso: string) => {
    const day = input.days.find(d => d.date === iso.slice(0, 10)) ?? input.days[0]
    return nakOf(day.pos.Mo.lon)
  }
  const events: MarketEventRow[] = [
    ...input.events.map(e => eventRow(e, say, moonNakAt(e.at))),
    ...input.lunations.map((l): MarketEventRow => ({
      kind: l.kind === 'new' ? 'new-moon' : 'full-moon',
      planet: null,
      at: l.at,
      sign: signOf(l.pos.Mo.lon),
      text: l.kind === 'new'
        ? say.t('mkt.e.new', 'New moon in {sign}, Moon in {nak}.', { sign: say.r(signOf(l.pos.Mo.lon)), nak: say.k(nakOf(l.pos.Mo.lon)) })
        : say.t('mkt.e.full', 'Full moon in {sign}, Moon in {nak}.', { sign: say.r(signOf(l.pos.Mo.lon)), nak: say.k(nakOf(l.pos.Mo.lon)) }),
      volatile: false,
      refs: [BS('42.14')],
    })),
    ...input.eclipses
      .filter(e => e.max.slice(0, 10) >= input.days[0].date && e.max.slice(0, 10) <= input.days[input.days.length - 1].date)
      .map((e): MarketEventRow => ({
        kind: e.kind === 'solar' ? 'eclipse-solar' : 'eclipse-lunar',
        planet: null,
        at: e.max,
        sign: e.sign,
        text: e.kind === 'solar'
          ? say.t('mkt.e.eclipse-solar', 'Solar eclipse in {sign}.', { sign: say.r(e.sign) })
          : say.t('mkt.e.eclipse-lunar', 'Lunar eclipse in {sign}.', { sign: say.r(e.sign) }),
        volatile: true,
        refs: [BS('42.1')],
      })),
  ].sort((a, b) => a.at.localeCompare(b.at))

  const headline = buildHeadline(say, todayGroups, lunations[0])

  if (!full) {
    return { full: false, date: days[0].date, headline, today: { groups: todayGroups, signs: [] }, days: [], lunations: [], events: [] }
  }
  return { full: true, date: days[0].date, headline, today: { groups: todayGroups, signs: todaySigns }, days, lunations, events }
}

const GROUP_EN: Record<CommodityGroup, string> = {
  grains: 'Grains',
  pulses: 'Pulses & oilseeds',
  cloth: 'Cloth & fibre',
  gold: 'Gold',
  metals: 'Metals',
  gems: 'Gems & pearls',
  liquids: 'Sugar, oils & salt',
  produce: 'Fruits, roots & forest goods',
  livestock: 'Livestock & hides',
  other: 'Other wares',
}

function buildHeadline(say: Say, groups: GroupTone[], next: LunationReading | undefined): string {
  // The two strongest each way; the calendar shows the rest.
  const plenty = groups.filter(g => g.supply === 'plenty').sort((a, b) => b.score - a.score).slice(0, 2).map(g => g.name)
  const scarce = groups.filter(g => g.supply === 'scarce').sort((a, b) => a.score - b.score).slice(0, 2).map(g => g.name)
  const first = plenty.length && scarce.length
    ? say.t('mkt.head.both', 'By the sign rule, {plenty} look plentiful today and {scarce} scarce.', { plenty: say.list(plenty), scarce: say.list(scarce) })
    : plenty.length
      ? say.t('mkt.head.plenty', 'By the sign rule, {plenty} look plentiful today.', { plenty: say.list(plenty) })
      : scarce.length
        ? say.t('mkt.head.scarce', 'By the sign rule, {scarce} look scarce today.', { scarce: say.list(scarce) })
        : say.t('mkt.head.none', 'By the sign rule, no commodity group stands out today.')
  return next ? `${first} ${next.text}` : first
}
