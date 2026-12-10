// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/transit.ts
//  Muhurta M1 — Chapter 4: transit of planets from the natal Moon.
//  Each planet has good houses, each with a vedha (obstruction)
//  house; a planet in the vedha house cancels the good result.
//  Strength (dignity, navamsha, Ashtakavarga, malefic affliction)
//  softens a bad position or spoils a good one.
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { getDignity } from '@/lib/engine/dignity'
import type { M1Check, M1Status } from './analyze'
import type { M1Purpose } from './tables'

export const TRANSIT_PLANETS = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const
export type TransitPlanet = (typeof TRANSIT_PLANETS)[number]

/** Good house (from the natal Moon's sign) → its vedha house. */
const MALEFIC_RULE: Readonly<Record<number, number>> = { 3: 12, 6: 9, 11: 5 }
export const TRANSIT_RULES: Readonly<Record<TransitPlanet, Readonly<Record<number, number>>>> = {
  Su: { 3: 9, 6: 12, 10: 4, 11: 5 },
  Mo: { 3: 9, 6: 12, 10: 4, 11: 8, 1: 5, 7: 2 },
  Ma: MALEFIC_RULE,
  Me: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  Ju: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Ve: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 3, 12: 6 },
  Sa: MALEFIC_RULE,
  Ra: MALEFIC_RULE,
  Ke: MALEFIC_RULE,
}

/** The Moon in Shukla paksha is also good in 2, 5 and 9, with vedha from 6, 4 and 8. */
export const MOON_SHUKLA_EXTRA: Readonly<Record<number, number>> = { 2: 6, 5: 4, 9: 8 }

/** Pairs that never obstruct each other. */
const NO_VEDHA: readonly (readonly [TransitPlanet, TransitPlanet])[] = [['Su', 'Sa'], ['Mo', 'Me']]
export function vedhaExempt(a: TransitPlanet, b: TransitPlanet): boolean {
  return NO_VEDHA.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

/** The Moon is worst in 4, 8 and 12 from the natal Moon (Chapter 5, Upanayana). */
export const MOON_WORST_HOUSES: readonly number[] = [4, 8, 12]

/** Purposes for which a planet's transit is specially examined. */
export const TRANSIT_KEY_PLANETS: Readonly<Partial<Record<M1Purpose, readonly TransitPlanet[]>>> = {
  service: ['Su'],
  marriage: ['Su', 'Ju'],
  education: ['Me', 'Ju'],
  journey: ['Ve'],
  deeksha: ['Sa'],
}

const NATURAL_MALEFICS: readonly TransitPlanet[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']

export interface TransitPosition {
  id: TransitPlanet
  /** Sidereal longitude. */
  lon: number
}

export interface TransitInput {
  planets: TransitPosition[]
  natalMoonSign: number
  shukla: boolean
  /** The chart's Ashtakavarga: planet → bindus by sign (index 0 = Aries). */
  bav?: Partial<Record<TransitPlanet, readonly number[]>>
}

export type TransitStrength = 'strong' | 'weak' | 'neutral'

export interface TransitRow {
  id: TransitPlanet
  sign: number
  house: number
  /** Good house by the rules (before vedha). */
  goodHouse: boolean
  /** Planets standing in the vedha house. */
  vedhaBy: TransitPlanet[]
  dignity: string
  navamshaDignity: string
  bindus: number | null
  afflicted: boolean
  hemmed: boolean
  strength: TransitStrength
  /** Good: good house, no vedha, not weak. */
  favourable: boolean
}

const norm = (lon: number) => ((lon % 360) + 360) % 360
const signOf = (lon: number) => Math.floor(norm(lon) / 30) + 1
export const houseFrom = (from: number, sign: number) => ((sign - from + 12) % 12) + 1
const navamshaSign = (lon: number) => (Math.floor(norm(lon) / (30 / 9)) % 12) + 1

const GOOD_DIGNITY = ['exalted', 'moolatrikona', 'own', 'great_friend', 'friend']
const BAD_DIGNITY = ['debilitated', 'enemy', 'great_enemy']

export function transitRows(input: TransitInput): TransitRow[] {
  const signOfPlanet = new Map(input.planets.map(p => [p.id, signOf(p.lon)]))
  return input.planets.map(p => {
    const sign = signOf(p.lon)
    const house = houseFrom(input.natalMoonSign, sign)
    const rules = p.id === 'Mo' && input.shukla ? { ...TRANSIT_RULES.Mo, ...MOON_SHUKLA_EXTRA } : TRANSIT_RULES[p.id]
    const vedhaHouse = rules[house]
    const goodHouse = vedhaHouse != null
    const vedhaBy = goodHouse
      ? input.planets.filter(o => o.id !== p.id && !vedhaExempt(p.id, o.id)
        && houseFrom(input.natalMoonSign, signOfPlanet.get(o.id)!) === vedhaHouse).map(o => o.id)
      : []

    // Strength: Rahu and Ketu have no sign dignity or Ashtakavarga here.
    const node = p.id === 'Ra' || p.id === 'Ke'
    const dignity = node ? 'neutral' : getDignity(p.id as GrahaId, sign as Rashi, norm(p.lon) % 30)
    const nSign = navamshaSign(p.lon)
    const navamshaDignity = node ? 'neutral' : getDignity(p.id as GrahaId, nSign as Rashi, 15)
    const bindus = node ? null : input.bav?.[p.id]?.[sign - 1] ?? null
    const malefics = input.planets.filter(o => o.id !== p.id && NATURAL_MALEFICS.includes(o.id))
    const afflicted = malefics.some(o => signOfPlanet.get(o.id) === sign)
    const near = (d: number) => malefics.some(o => signOfPlanet.get(o.id) === ((sign - 1 + d + 12) % 12) + 1)
    const hemmed = near(-1) && near(1)

    let score = 0
    if (GOOD_DIGNITY.includes(dignity)) score += 1
    if (BAD_DIGNITY.includes(dignity)) score -= 1
    if (GOOD_DIGNITY.includes(navamshaDignity)) score += 1
    if (BAD_DIGNITY.includes(navamshaDignity)) score -= 1
    if (bindus != null) score += bindus >= 4 ? 1 : bindus <= 2 ? -1 : 0
    if (afflicted || hemmed) score -= 1
    const strength: TransitStrength = score >= 2 ? 'strong' : score <= -2 ? 'weak' : 'neutral'

    return {
      id: p.id, sign, house, goodHouse, vedhaBy, dignity, navamshaDignity, bindus, afflicted, hemmed, strength,
      favourable: goodHouse && vedhaBy.length === 0 && strength !== 'weak',
    }
  })
}

/**
 * One check per planet. The Moon (Chandra shuddhi) matters for every election; the planets
 * the purposes call for must be favourable; the rest are listed for reference.
 */
export function transitChecks(rows: TransitRow[], purposes: readonly M1Purpose[], tithi: number): M1Check[] {
  const key = new Set<TransitPlanet>(['Mo'])
  for (const p of purposes) for (const id of TRANSIT_KEY_PLANETS[p] ?? []) key.add(id)
  const out: M1Check[] = rows.map(r => {
    let status: M1Status = 'info'
    if (r.favourable) status = 'good'
    else if (key.has(r.id)) {
      if (r.id === 'Mo' && MOON_WORST_HOUSES.includes(r.house)) status = r.strength === 'strong' ? 'caution' : 'avoid'
      else status = r.strength === 'strong' ? 'info' : r.id === 'Mo' ? 'caution' : 'avoid'
    }
    return {
      id: 'transit', group: 'transit', status,
      params: {
        planet: r.id, house: r.house, good: r.goodHouse ? 1 : 0, vedha: r.vedhaBy.join(','), strength: r.strength,
        dignity: r.dignity, bindus: r.bindus ?? '', key: key.has(r.id) ? 1 : 0,
        afflicted: r.afflicted ? 1 : 0, hemmed: r.hemmed ? 1 : 0,
      },
    }
  })
  // Near the full moon Chandra shuddhi weighs more; near the new moon, Tara shuddhi.
  const emphasis = tithi >= 11 && tithi <= 20 ? 'chandra' : tithi >= 26 || tithi <= 5 ? 'tara' : null
  if (emphasis) out.push({ id: 'shuddhiEmphasis', group: 'transit', status: 'info', params: { emphasis } })
  return out
}
