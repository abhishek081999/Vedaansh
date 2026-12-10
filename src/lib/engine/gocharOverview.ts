// ─────────────────────────────────────────────────────────────
//  src/lib/engine/gocharOverview.ts
//  One-screen gochar summary for the Transit workspace Overview:
//  every planet counted from the natal Moon and Lagna, Vedha, BAV / SAV,
//  kakshya, Tara from the birth star, the Saturn / Jupiter / node themes,
//  slow-planet contacts with natal points, and the running dasha.
//  Pure: no React, DB or network. Returns ids and numbers only; the UI
//  supplies the words.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi, UpagrahaData } from '@/types/astrology'
import {
  evaluateGochar,
  houseFrom,
  isGocharPlanet,
  type GocharPlanet,
  type GocharStatus,
} from '@/lib/engine/gocharRules'
import { resolveKakshyaPosition, type KakshyaLord } from '@/lib/engine/ashtakavargaKakshya'
import { getVargaPosition } from '@/lib/engine/vargas'

export const OVERVIEW_GRAHAS: readonly GocharPlanet[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

/** Overall reading of one transit, after gochar, Vedha and bindus. */
export type OverviewVerdict = 'good' | 'mixed' | 'hard'

/** Special stars counted from the birth nakshatra (inclusive count). */
export type SpecialStar = 'janma' | 'karma' | 'sanghatika' | 'samudayika' | 'vainashika' | 'manasa'

const SPECIAL_STAR_COUNT: Record<number, SpecialStar> = {
  1: 'janma', 10: 'karma', 16: 'sanghatika', 18: 'samudayika', 22: 'vainashika', 25: 'manasa',
}

/** Tara index 0–8: Janma, Sampat, Vipat, Kshema, Pratyak, Sadhana, Naidhana, Mitra, Param Mitra. */
const GOOD_TARAS = new Set([1, 3, 5, 7, 8])

const MALEFICS = new Set<GocharPlanet>(['Su', 'Ma', 'Sa', 'Ra', 'Ke'])

export interface OverviewPlanetRow {
  id: GocharPlanet
  rashi: Rashi
  degreeInSign: number
  nakshatraIndex: number
  retro: boolean
  combust: boolean
  houseFromMoon: number
  houseFromLagna: number
  status: GocharStatus
  vedhaBy?: GocharPlanet
  vipareetaBy?: GocharPlanet
  /** Bindus in the planet's own BAV for the sign it transits (Su–Sa only). */
  bav?: number
  /** Sarvashtakavarga points of the sign being transited. */
  sav: number | null
  kakshyaLord?: KakshyaLord
  kakshyaBindu?: boolean
  /** Tara 0–8 counted from the birth star. */
  tara: number
  taraGood: boolean
  /** Count 1–27 from the birth star to the planet's star. */
  starCount: number
  specialStar?: SpecialStar
  verdict: OverviewVerdict
}

/** Same houses as `classifySaturnFromMoon` in sadeSati.ts (which needs the ephemeris, so is not imported here). */
export type SaturnPhase = 'sadeSatiRising' | 'sadeSatiPeak' | 'sadeSatiSetting' | 'ashtama' | 'kantaka' | 'kantakaMinor' | null
export type JupiterTone = 'helpful' | 'weak' | 'neutral'

export interface NatalContact {
  transit: GocharPlanet
  /** A natal graha id, 'Lagna' or 'BhriguBindu'. */
  point: GrahaId | 'Lagna' | 'BhriguBindu'
  /** Separation in degrees (0 = exact). */
  orb: number
}

export interface OverviewDasha {
  md: string
  mdEnd: string
  ad?: string
  adEnd?: string
  pd?: string
  pdEnd?: string
  /** House of the MD lord's natal sign counted from the Lagna. */
  mdHouse?: number
}

export interface GocharOverview {
  moonRashi: Rashi
  ascRashi: Rashi
  birthNakshatra: number
  rows: OverviewPlanetRow[]
  counts: Record<OverviewVerdict, number>
  saturn: { houseFromMoon: number; houseFromLagna: number; phase: SaturnPhase }
  jupiter: { houseFromMoon: number; houseFromLagna: number; tone: JupiterTone }
  nodes: { rahuFromMoon: number; ketuFromMoon: number }
  contacts: NatalContact[]
  dasha: OverviewDasha | null
  /** Malefics moving through the 22nd (Vainashika) star or other special stars. */
  starWarnings: Array<{ planet: GocharPlanet; star: SpecialStar }>
}

const CONTACT_ORB = 3
const SLOW_FOR_CONTACTS: readonly GocharPlanet[] = ['Ju', 'Sa', 'Ra', 'Ke', 'Ma']

function norm(d: number): number {
  return ((d % 360) + 360) % 360
}

function separation(a: number, b: number): number {
  const d = Math.abs(norm(a) - norm(b))
  return d > 180 ? 360 - d : d
}

function lonOf(g: GrahaData): number {
  return norm(g.totalDegree ?? g.lonSidereal ?? (g.rashi - 1) * 30 + (g.degree ?? 0))
}

export function saturnPhase(houseFromMoon: number): SaturnPhase {
  if (houseFromMoon === 12) return 'sadeSatiRising'
  if (houseFromMoon === 1) return 'sadeSatiPeak'
  if (houseFromMoon === 2) return 'sadeSatiSetting'
  if (houseFromMoon === 8) return 'ashtama'
  if (houseFromMoon === 4) return 'kantaka'
  if (houseFromMoon === 7 || houseFromMoon === 10) return 'kantakaMinor'
  return null
}

export function jupiterTone(houseFromMoon: number): JupiterTone {
  if ([2, 5, 7, 9, 11].includes(houseFromMoon)) return 'helpful'
  if (houseFromMoon === 8 || houseFromMoon === 12) return 'weak'
  return 'neutral'
}

/**
 * Gochar status first, then bindus: a favourable house with 4+ bindus is good;
 * a favourable house that is obstructed or short of bindus is mixed; an
 * unfavourable house is softened to mixed by 4+ bindus or Vipareeta Vedha.
 */
export function overviewVerdict(status: GocharStatus, bav: number | undefined, vipareeta: boolean): OverviewVerdict {
  const strong = bav === undefined ? null : bav >= 4
  if (status === 'favourable') return strong === false ? 'mixed' : 'good'
  if (status === 'vedha') return 'mixed'
  if (vipareeta || strong === true) return 'mixed'
  return 'hard'
}

function currentNode(nodes: DashaNode[] | undefined, at: number): DashaNode | undefined {
  return nodes?.find(n => new Date(n.start).getTime() <= at && at < new Date(n.end).getTime())
}

export function buildGocharOverview(
  natal: Pick<ChartOutput, 'grahas' | 'lagnas' | 'ashtakavarga' | 'dashas'>,
  transit: readonly GrahaData[],
  now: Date = new Date(),
): GocharOverview | null {
  const natalMoon = natal.grahas.find(g => g.id === 'Mo')
  if (!natalMoon) return null
  const moonRashi = natalMoon.rashi
  const ascRashi = natal.lagnas.ascRashi
  const birthNak = natalMoon.nakshatraIndex

  const tByPlanet = new Map<GocharPlanet, GrahaData>()
  for (const g of transit) if (isGocharPlanet(g.id)) tByPlanet.set(g.id, g)

  const housesFromMoon: Partial<Record<GocharPlanet, number>> = {}
  for (const [id, g] of tByPlanet) housesFromMoon[id] = houseFrom(g.rashi, moonRashi)

  const av = natal.ashtakavarga
  const rows: OverviewPlanetRow[] = []
  for (const id of OVERVIEW_GRAHAS) {
    const g = tByPlanet.get(id)
    const ev = g ? evaluateGochar(id, housesFromMoon) : null
    if (!g || !ev) continue
    const degreeInSign = lonOf(g) % 30
    const bavRow = av?.bav[id]
    const bav = bavRow ? bavRow.bindus[g.rashi - 1] : undefined
    const kak = av && bavRow ? resolveKakshyaPosition(av, id, g.rashi, degreeInSign) : null
    const diff = (((g.nakshatraIndex - birthNak) % 27) + 27) % 27
    const tara = diff % 9
    rows.push({
      id,
      rashi: g.rashi,
      degreeInSign,
      nakshatraIndex: g.nakshatraIndex,
      retro: g.isRetro,
      combust: g.isCombust,
      houseFromMoon: ev.houseFromMoon,
      houseFromLagna: houseFrom(g.rashi, ascRashi),
      status: ev.status,
      vedhaBy: ev.vedhaBy,
      vipareetaBy: ev.vipareetaBy,
      bav,
      sav: av?.sav[g.rashi - 1] ?? null,
      kakshyaLord: kak?.kakshyaLord,
      kakshyaBindu: kak?.hasBindu,
      tara,
      taraGood: GOOD_TARAS.has(tara),
      starCount: diff + 1,
      specialStar: SPECIAL_STAR_COUNT[diff + 1],
      verdict: overviewVerdict(ev.status, bav, Boolean(ev.vipareetaBy)),
    })
  }

  const counts: Record<OverviewVerdict, number> = { good: 0, mixed: 0, hard: 0 }
  for (const r of rows) counts[r.verdict]++

  const row = (id: GocharPlanet) => rows.find(r => r.id === id)
  const sa = row('Sa')
  const ju = row('Ju')

  // Slow planets within a few degrees of natal planets, the Lagna degree or Bhrigu Bindu.
  const points: Array<{ point: NatalContact['point']; lon: number }> = [
    ...natal.grahas.filter(g => isGocharPlanet(g.id)).map(g => ({ point: g.id, lon: lonOf(g) })),
    { point: 'Lagna', lon: natal.lagnas.ascDegree },
  ]
  if (Number.isFinite(natal.lagnas.bhriguBindu)) points.push({ point: 'BhriguBindu', lon: natal.lagnas.bhriguBindu })
  const contacts: NatalContact[] = []
  for (const id of SLOW_FOR_CONTACTS) {
    const g = tByPlanet.get(id)
    if (!g) continue
    for (const p of points) {
      // Rahu and Ketu always sit opposite each other; skip the trivial node-on-node hit.
      if ((id === 'Ra' || id === 'Ke') && (p.point === 'Ra' || p.point === 'Ke')) continue
      const orb = separation(lonOf(g), p.lon)
      if (orb <= CONTACT_ORB) contacts.push({ transit: id, point: p.point, orb: Math.round(orb * 100) / 100 })
    }
  }
  contacts.sort((a, b) => a.orb - b.orb)

  const at = now.getTime()
  const md = currentNode(natal.dashas?.vimshottari, at)
  const ad = currentNode(md?.children, at)
  const pd = currentNode(ad?.children, at)
  const mdNatal = md ? natal.grahas.find(g => g.id === md.lord) : undefined
  const dasha: OverviewDasha | null = md
    ? {
        md: md.lord,
        mdEnd: new Date(md.end).toISOString(),
        ad: ad?.lord,
        adEnd: ad ? new Date(ad.end).toISOString() : undefined,
        pd: pd?.lord,
        pdEnd: pd ? new Date(pd.end).toISOString() : undefined,
        mdHouse: mdNatal ? houseFrom(mdNatal.rashi, ascRashi) : undefined,
      }
    : null

  const starWarnings = rows
    .filter(r => r.specialStar && MALEFICS.has(r.id))
    .map(r => ({ planet: r.id, star: r.specialStar! }))

  return {
    moonRashi,
    ascRashi,
    birthNakshatra: birthNak,
    rows,
    counts,
    saturn: {
      houseFromMoon: sa?.houseFromMoon ?? 0,
      houseFromLagna: sa?.houseFromLagna ?? 0,
      phase: sa ? saturnPhase(sa.houseFromMoon) : null,
    },
    jupiter: {
      houseFromMoon: ju?.houseFromMoon ?? 0,
      houseFromLagna: ju?.houseFromLagna ?? 0,
      tone: ju ? jupiterTone(ju.houseFromMoon) : 'neutral',
    },
    nodes: {
      rahuFromMoon: row('Ra')?.houseFromMoon ?? 0,
      ketuFromMoon: row('Ke')?.houseFromMoon ?? 0,
    },
    contacts,
    dasha,
    starWarnings,
  }
}

// ─────────────────────────────────────────────────────────────
//  Natal vs transit, counted from the Lagna or the Moon, in D1 or D9
// ─────────────────────────────────────────────────────────────

export type OverviewRef = 'lagna' | 'moon'
export type OverviewVarga = 'D1' | 'D9'

export interface PlacedPoint {
  rashi: Rashi
  degreeInSign: number
  /** House of the sign counted from the reference sign. */
  house: number
  retro?: boolean
}

export interface ComparisonRow {
  id: GocharPlanet
  natal: PlacedPoint | null
  transit: PlacedPoint
  /** Gochar table applied with houses counted from the chosen reference. */
  status: GocharStatus
  vedhaBy?: GocharPlanet
  vipareetaBy?: GocharPlanet
  /** The transiting planet is back in its own natal sign (a return in this chart). */
  overNatalSign: boolean
  /** Natal grahas whose sign the transiting planet occupies. */
  overNatal: GocharPlanet[]
}

export interface ComparisonTable {
  ref: OverviewRef
  varga: OverviewVarga
  /** Sign used as house 1. */
  refRashi: Rashi
  rows: ComparisonRow[]
}

/** Sign used as house 1: the Lagna (or D9 Lagna) or the Moon's sign in that chart. */
export function referenceRashi(natalGrahas: readonly GrahaData[], ascRashi: Rashi, ref: OverviewRef): Rashi {
  if (ref === 'lagna') return ascRashi
  return natalGrahas.find(g => g.id === 'Mo')?.rashi ?? ascRashi
}

function placed(g: GrahaData, refRashi: Rashi): PlacedPoint {
  return { rashi: g.rashi, degreeInSign: lonOf(g) % 30, house: houseFrom(g.rashi, refRashi), retro: g.isRetro }
}

/** Re-place D1 grahas in a divisional sign (used for transits, which come as D1 positions). */
export function toVarga(grahas: readonly GrahaData[], varga: OverviewVarga): GrahaData[] {
  if (varga === 'D1') return [...grahas]
  return grahas.map(g => {
    const pos = getVargaPosition(lonOf(g), varga)
    return { ...g, rashi: pos.rashi as Rashi, degree: pos.degree, totalDegree: pos.totalDegree, lonSidereal: pos.totalDegree }
  })
}

/**
 * Natal and transit position of every graha in houses from the reference
 * sign, with the gochar table (favourable houses and Vedha) applied from
 * that reference. `natalGrahas` / `transitGrahas` are already in the varga.
 */
export function buildComparison(
  natalGrahas: readonly GrahaData[],
  ascRashi: Rashi,
  transitGrahas: readonly GrahaData[],
  ref: OverviewRef,
  varga: OverviewVarga = 'D1',
): ComparisonTable {
  const refRashi = referenceRashi(natalGrahas, ascRashi, ref)
  const natalBy = new Map<string, GrahaData>(natalGrahas.map(g => [g.id, g]))
  const transitBy = new Map<GocharPlanet, GrahaData>()
  for (const g of transitGrahas) if (isGocharPlanet(g.id)) transitBy.set(g.id, g)

  const houses: Partial<Record<GocharPlanet, number>> = {}
  for (const [id, g] of transitBy) houses[id] = houseFrom(g.rashi, refRashi)

  const rows: ComparisonRow[] = []
  for (const id of OVERVIEW_GRAHAS) {
    const tg = transitBy.get(id)
    const ev = tg ? evaluateGochar(id, houses) : null
    if (!tg || !ev) continue
    const ng = natalBy.get(id)
    rows.push({
      id,
      natal: ng ? placed(ng, refRashi) : null,
      transit: placed(tg, refRashi),
      status: ev.status,
      vedhaBy: ev.vedhaBy,
      vipareetaBy: ev.vipareetaBy,
      overNatalSign: ng ? ng.rashi === tg.rashi : false,
      overNatal: OVERVIEW_GRAHAS.filter(n => n !== id && natalBy.get(n)?.rashi === tg.rashi),
    })
  }
  return { ref, varga, refRashi, rows }
}

export interface UpagrahaRow {
  id: string
  name: string
  natal: PlacedPoint | null
  transit: PlacedPoint | null
}

function placeUpagraha(u: UpagrahaData | undefined, refRashi: Rashi, varga: OverviewVarga): PlacedPoint | null {
  if (!u || !Number.isFinite(u.lonSidereal)) return null
  const lon = norm(u.lonSidereal)
  const pos = varga === 'D1' ? { rashi: u.rashi, degree: lon % 30 } : getVargaPosition(lon, varga)
  const rashi = pos.rashi as Rashi
  return { rashi, degreeInSign: pos.degree, house: houseFrom(rashi, refRashi) }
}

/** Natal and transit upagrahas (Gulika, Mandi, Dhuma, …) in houses from the reference sign. */
export function buildUpagrahaRows(
  natal: Record<string, UpagrahaData> | undefined,
  transit: Record<string, UpagrahaData> | undefined,
  refRashi: Rashi,
  varga: OverviewVarga = 'D1',
): UpagrahaRow[] {
  const ids = Array.from(new Set([...Object.keys(natal ?? {}), ...Object.keys(transit ?? {})]))
  return ids.map(id => {
    const n = natal?.[id]
    const t = transit?.[id]
    return {
      id,
      name: n?.name ?? t?.name ?? id,
      natal: placeUpagraha(n, refRashi, varga),
      transit: placeUpagraha(t, refRashi, varga),
    }
  })
}
