// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/timeline.ts
//  When money comes: every planet gets a dhana score from what it
//  rules, where it sits and which money yogas and lagnas it carries;
//  each Vimshottari antardasha is scored from its two lords, and
//  checked against Yogini and Chara dasha running at the same time.
//
//  BPHS (dasha effects): a period gives the results of the houses its
//  lord rules and occupies, by its strength. An antardasha lord in
//  the 6th, 8th or 12th from the mahadasha lord spoils the period;
//  in a kendra or trikona from it, it helps.
//  Chara dasha (Jaimini): a sign's period gives what the sign holds;
//  read here from its house, its place from the Arudha Lagna and its
//  occupants. Three systems agreeing is modern practice (K. N. Rao).
// ─────────────────────────────────────────────────────────────

import type { DashaNode, Rashi } from '@/types/astrology'
import {
  DUSTHANAS,
  FGRAHAS,
  KENDRAS,
  STRONG_DIGNITY,
  TRIKONAS,
  countFrom,
  conjoined,
  housesRuledBy,
  lordOfHouse,
  lordOfRashi,
  type FGraha,
  type FinanceChart,
  type House,
} from '@/lib/engine/finance/input'
import type { WealthYoga } from '@/lib/engine/finance/yogas'
import type { WealthLagnas } from '@/lib/engine/finance/lagnas'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { bandOf, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'

const REF_DASHA: SourceRef = src('bphs', 'Effects of the dashas')
const REF_CHARA: SourceRef = src('jaiminiSutras', 'Chara dasha')
const REF_AGREE: SourceRef = src('vedaansh')

const OWN_WEIGHT: Partial<Record<number, number>> = { 2: 2, 11: 2, 9: 1.5, 1: 1, 5: 1, 10: 1, 6: -1, 8: -1, 12: -1 }

export interface PlanetMoney {
  id: FGraha
  score: number
  band: Band
  factors: Factor[]
}

/** How much money a planet's periods carry. */
export function dhanaPlanetScores(c: FinanceChart, yogas: readonly WealthYoga[], lagnas: WealthLagnas | null): Record<FGraha, PlanetMoney> {
  const l2 = lordOfHouse(c, 2), l11 = lordOfHouse(c, 11)
  const il = lagnas?.lagnas.find(l => l.id === 'IL')
  const hlsl = lagnas?.lagnas.filter(l => l.id !== 'IL') ?? []
  const out = {} as Record<FGraha, PlanetMoney>
  const say = c.say

  for (const id of FGRAHAS) {
    const g = c.grahas[id]
    const f: Factor[] = []
    const add = (fid: string, text: string, weight: number, houses: House[], refs: SourceRef[] = [REF_DASHA]) =>
      f.push({ id: fid, text, weight, planets: [id], houses, refs })
    const name = say.g(id)

    // Lordship. Nodes act for their dispositor, at half strength.
    const isNode = id === 'Ra' || id === 'Ke'
    const ruler = isNode ? lordOfRashi(g.rashi) : id
    const ruled = housesRuledBy(c, ruler)
    for (const h of ruled) {
      const w = OWN_WEIGHT[h]
      if (!w) continue
      const scaled = isNode ? w / 2 : w
      add(`rules-${h}`, isNode
        ? say.t('tl.nodeRules', '{p} acts for its dispositor {q}, lord of the {o}.', { p: name, q: say.g(ruler), o: say.o(h) })
        : say.t('tl.rules', '{p} rules the {o}.', { p: name, o: say.o(h) }), scaled, [h])
    }

    // Placement
    const pv = { p: name, o: say.o(g.house) }
    if (g.house === 2 || g.house === 11) add('placed-money-house', say.t('tl.sits', '{p} sits in the {o}.', pv), 1.5, [g.house])
    else if (KENDRAS.includes(g.house) || TRIKONAS.includes(g.house)) add('placed-kendra-trikona', say.t('tl.sits', '{p} sits in the {o}.', pv), 0.5, [g.house])
    else if (DUSTHANAS.includes(g.house) && !STRONG_DIGNITY.includes(g.dignity)) add('placed-dusthana', say.t('tl.sitsDusthana', '{p} sits in the {o}, a dusthana.', pv), -1, [g.house])

    // Strength
    if (STRONG_DIGNITY.includes(g.dignity)) add('dignity-strong', say.t('yoga.affliction', '{p} is {what}.', { p: name, what: g.dignity === 'exalted' ? say.t('dig.exalted', 'exalted') : say.t('dig.own', 'in its own sign') }), 1, [])
    else if (g.dignity === 'debilitated') add('dignity-debilitated', say.t('yoga.affliction', '{p} is {what}.', { p: name, what: say.t('affl.debilitated', 'debilitated') }), -1, [])
    if (g.isCombust) add('combust', say.t('yoga.affliction', '{p} is {what}.', { p: name, what: say.t('affl.combust', 'combust') }), -0.5, [])

    // With the 2nd or 11th lord
    for (const [lord, h] of [[l2, 2], [l11, 11]] as const) {
      if (lord !== id && conjoined(c, id, lord)) add(`with-l${h}`, say.t('tl.withLord', '{p} is with the {o} lord {q}.', { p: name, o: say.o(h), q: say.g(lord) }), 0.5, [h])
    }

    // Yogas it takes part in
    for (const y of yogas) {
      if (!y.planets.includes(id) || y.status === 'cancelled') continue
      const w = y.nature === 'wealth' ? (y.status === 'weak' ? 0.5 : 1) : (y.status === 'weak' ? -0.5 : -1)
      f.push({ id: `yoga-${y.id}`, text: y.status === 'weak' ? say.t('tl.yogaWeak', '{p} takes part in {yoga} (weak).', { p: name, yoga: y.name }) : say.t('tl.yoga', '{p} takes part in {yoga}.', { p: name, yoga: y.name }), weight: w, planets: [id], houses: y.houses, refs: y.refs })
    }

    // Wealth lagnas
    if (il?.moneyPeriodLords.includes(id)) {
      f.push({ id: 'indu-lagna', text: il.occupants.includes(id) ? say.t('tl.ilOccupies', '{p} occupies the Indu Lagna: its period brings money.', { p: name }) : say.t('tl.ilRules', '{p} rules the Indu Lagna: its period brings money.', { p: name }), weight: il.occupants.includes(id) ? 1.5 : 1, planets: [id], houses: [il.house], refs: il.refs })
    }
    for (const l of hlsl) {
      if (l.occupants.includes(id)) f.push({ id: `${l.id.toLowerCase()}-occupant`, text: say.t('tl.onLagna', '{p} is on the {lagna}.', { p: name, lagna: l.name }), weight: 0.5, planets: [id], houses: [l.house], refs: l.refs })
    }

    const score = sumWeights(f)
    out[id] = { id, score, band: bandOf(score, 4, 1.5, -0.5), factors: f }
  }
  return out
}

// ── Periods ───────────────────────────────────────────────────

const SIGN_CODES = ['Ar', 'Ta', 'Ge', 'Cn', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi']
const isF = (x: string): x is FGraha => (FGRAHAS as string[]).includes(x)
const ms = (d: Date | string) => new Date(d).getTime()

export interface MoneyDashas {
  vimshottari?: DashaNode[]
  yogini?: DashaNode[]
  chara?: DashaNode[]
}

export interface MoneyPeriod {
  md: FGraha
  ad: FGraha
  start: string
  end: string
  score: number
  band: Band
  /** Strongest reasons, both ways. */
  factors: Factor[]
  yogini: { md: FGraha; ad: FGraha; band: Band } | null
  chara: { sign: Rashi; band: Band } | null
  /** Systems (of three) that see money in this time, and that see strain. */
  agree: number
  against: number
  isCurrent: boolean
}

export interface MoneyTimeline {
  planets: Record<FGraha, PlanetMoney>
  /** Chara dasha sign scores, by sign. */
  signs: Partial<Record<Rashi, { score: number; band: Band; factors: Factor[] }>>
  periods: MoneyPeriod[]
  current: MoneyPeriod | null
  /** The next period, after the current one, where at least two systems see money. */
  nextPeak: MoneyPeriod | null
  refs: SourceRef[]
}

function charaSignScore(c: FinanceChart, sign: Rashi, planets: Record<FGraha, PlanetMoney>, lagnas: WealthLagnas | null) {
  const f: Factor[] = []
  const h = countFrom(c.ascRashi, sign)
  const say = c.say
  const hv = { o: say.o(h) }
  const add = (id: string, text: string, weight: number, refs: SourceRef[] = [REF_CHARA]) => f.push({ id, text, weight, planets: [], houses: [h], refs })
  if (h === 2 || h === 11) add('chara-money-house', say.t('tl.charaHouse', 'The sign is the {o} house.', hv), 2)
  else if ([1, 5, 9, 10].includes(h)) add('chara-good-house', say.t('tl.charaHouse', 'The sign is the {o} house.', hv), 1)
  else if (DUSTHANAS.includes(h)) add('chara-dusthana', say.t('tl.charaDusthana', 'The sign is the {o} house, a dusthana.', hv), -1)
  const ar = c.input.arudhas
  if (ar) {
    const fromAL = countFrom(ar.AL, sign)
    if (fromAL === 11) add('chara-11-from-al', say.t('tl.chara11AL', 'It is the 11th from the Arudha Lagna: gains.'), 1)
    if (fromAL === 12) add('chara-12-from-al', say.t('tl.chara12AL', 'It is the 12th from the Arudha Lagna: expense.'), -1)
  }
  const occ = FGRAHAS.filter(id => c.grahas[id].rashi === sign)
  for (const id of occ) {
    const w = Math.max(-1.5, Math.min(1.5, planets[id].score / 3))
    if (w) f.push({ id: 'chara-occupant', text: say.t('tl.charaOcc', '{p} sits in the sign.', { p: say.g(id) }), weight: Math.round(w * 100) / 100, planets: [id], houses: [h], refs: [REF_CHARA] })
  }
  if (lagnas?.lagnas.find(l => l.id === 'IL')?.rashi === sign) add('chara-indu-lagna', say.t('tl.charaIL', 'The Indu Lagna is in this sign.'), 1.5, [src('phaladeepika', 'Indu Lagna')])
  const score = sumWeights(f)
  return { score, band: bandOf(score, 3, 1, -0.5), factors: f }
}

/** The node at a level running at a moment. */
function nodeAt(nodes: DashaNode[] | undefined, t: number, level: 1 | 2): DashaNode | null {
  const md = nodes?.find(n => ms(n.start) <= t && t < ms(n.end))
  if (!md) return null
  if (level === 1) return md
  return md.children?.find(n => ms(n.start) <= t && t < ms(n.end)) ?? null
}

const good = (b: Band) => b === 'strong' || b === 'supportive'

export function buildMoneyTimeline(
  c: FinanceChart,
  yogas: readonly WealthYoga[],
  lagnas: WealthLagnas | null,
  dashas: MoneyDashas,
  opts: { now: Date; years?: number },
): MoneyTimeline {
  const planets = dhanaPlanetScores(c, yogas, lagnas)
  const signs: MoneyTimeline['signs'] = {}
  for (let r = 1; r <= 12; r++) signs[r as Rashi] = charaSignScore(c, r as Rashi, planets, lagnas)

  const now = opts.now.getTime()
  const horizon = now + (opts.years ?? 20) * 365.25 * 86_400_000
  const periods: MoneyPeriod[] = []
  const say = c.say

  for (const mdNode of dashas.vimshottari ?? []) {
    if (!isF(mdNode.lord) || ms(mdNode.end) <= now || ms(mdNode.start) >= horizon) continue
    for (const adNode of mdNode.children ?? []) {
      const s = ms(adNode.start), e = ms(adNode.end)
      if (!isF(adNode.lord) || e <= now || s >= horizon) continue
      const md = mdNode.lord, ad = adNode.lord
      const f: Factor[] = []
      // Both lords: the antardasha lord leads, the mahadasha lord sets the ground.
      f.push(...planets[ad].factors)
      f.push(...planets[md].factors.map(x => ({ ...x, id: `md-${x.id}`, text: say.t('tl.md', 'Mahadasha: {text}', { text: x.text }), weight: Math.round(x.weight * 50) / 100 })))
      if (md !== ad) {
        const rel = countFrom(c.grahas[md].rashi, c.grahas[ad].rashi)
        if ([6, 8, 12].includes(rel)) {
          f.push({ id: 'ad-dusthana-from-md', text: say.t('tl.apart', '{ad} is {o} from {md}: the two lords pull apart.', { ad: say.g(ad), md: say.g(md), o: say.o(rel) }), weight: -1, planets: [md, ad], houses: [], refs: [REF_DASHA] })
        } else if ([1, 4, 5, 7, 9, 10].includes(rel)) {
          f.push({ id: 'ad-kendra-trikona-from-md', text: say.t('tl.together', '{ad} is {o} from {md}: the two lords work together.', { ad: say.g(ad), md: say.g(md), o: say.o(rel) }), weight: 0.5, planets: [md, ad], houses: [], refs: [REF_DASHA] })
        }
      }
      const score = sumWeights(f)
      const band = bandOf(score, 5, 2, -1)
      const mid = (Math.max(s, now) + Math.min(e, horizon)) / 2

      const yMd = nodeAt(dashas.yogini, mid, 1), yAd = nodeAt(dashas.yogini, mid, 2)
      const yogini = yMd && yAd && isF(yMd.lord) && isF(yAd.lord)
        ? (() => {
            const ys = planets[yAd.lord as FGraha].score + planets[yMd.lord as FGraha].score / 2
            return { md: yMd.lord as FGraha, ad: yAd.lord as FGraha, band: bandOf(ys, 5, 2, -1) }
          })()
        : null
      const cMd = nodeAt(dashas.chara, mid, 1)
      const cIdx = cMd ? SIGN_CODES.indexOf(cMd.lord) : -1
      const chara = cIdx >= 0 ? { sign: (cIdx + 1) as Rashi, band: signs[(cIdx + 1) as Rashi]!.band } : null

      const bands = [band, yogini?.band, chara?.band].filter((b): b is Band => !!b)
      const sorted = [...f].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
      periods.push({
        md, ad,
        start: new Date(s).toISOString(),
        end: new Date(e).toISOString(),
        score, band,
        factors: [...sorted.filter(x => x.weight > 0).slice(0, 4), ...sorted.filter(x => x.weight < 0).slice(0, 3)],
        yogini, chara,
        agree: bands.filter(good).length,
        against: bands.filter(b => b === 'weak').length,
        isCurrent: s <= now && now < e,
      })
    }
  }

  const current = periods.find(p => p.isCurrent) ?? null
  const nextPeak = periods.find(p => !p.isCurrent && ms(p.start) > now && p.agree >= 2 && good(p.band)) ?? null
  return { planets, signs, periods, current, nextPeak, refs: [REF_DASHA, REF_CHARA, REF_AGREE] }
}
