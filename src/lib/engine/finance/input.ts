// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/input.ts
//  The chart as the finance desk reads it: whole-sign houses from
//  the Lagna, sidereal longitudes, lordships. Built from ChartOutput
//  by financeInputFromChart(), or by hand in tests.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, Dignity, Gender, GrahaId, Rashi } from '@/types/astrology'
import { DEBILITATION_SIGN, EXALTATION_SIGN, OWN_SIGNS, getDignity, naturalRelationship } from '@/lib/engine/dignity'
import { hasParasharaAspect } from '@/lib/engine/aspects'
import { calculateAshtakavarga } from '@/lib/engine/ashtakavarga'
import type { EngineLang } from '@/lib/engine/lang'
import { sayer, type Say } from '@/lib/engine/finance/say'

export type FGraha = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export type House = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12

export const FGRAHAS: FGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
/** The seven that own signs and cast Parashari aspects. */
export const SEVEN: FGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

export const KENDRAS: House[] = [1, 4, 7, 10]
export const TRIKONAS: House[] = [1, 5, 9]
export const DUSTHANAS: House[] = [6, 8, 12]
export const UPACHAYAS: House[] = [3, 6, 10, 11]

/** Index = rashi (1–12). */
const RASHI_LORD: FGraha[] = ['Su', 'Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']

export interface FinanceGrahaInput {
  id: FGraha
  /** Sidereal longitude 0–360. */
  lon: number
  isRetro?: boolean
  isCombust?: boolean
}

export interface FinanceChartInput {
  /** Sidereal ascendant longitude. */
  ascLon: number
  grahas: FinanceGrahaInput[]
  gender?: Gender
  /** Sarvashtakavarga bindus, index 0 = Aries. */
  sav?: readonly number[]
  /** Shadbala in rupas against the BPHS minimum. */
  shadbala?: Partial<Record<FGraha, { rupa: number; required: number }>>
  /** Bhava bala in rupas, by house. */
  bhavaBala?: Partial<Record<number, number>>
  /** Sidereal longitudes of the special lagnas. */
  special?: { horaLagna: number; induLagna: number; sriLagna: number; bhriguBindu: number }
  /** Bhava arudhas used for money. BPHS exception-corrected when the chart has them. */
  arudhas?: { AL: Rashi; A2: Rashi; A11: Rashi; A12: Rashi; set: 'bphs' | 'raw' }
  /** Bhinnashtakavarga bindus per planet, index 0 = Aries. */
  bav?: Partial<Record<FGraha, readonly number[]>>
  /**
   * Prastara: for each planet's BAV, which contributor (Su…Sa, As) gave a
   * bindu to each sign (0/1, index 0 = Aries). Kakshya transits read it.
   */
  prastara?: Partial<Record<FGraha, Record<string, readonly number[]>>>
  /** KP cusp sub-lords and the houses each planet signifies. */
  kp?: {
    cusps: { house: number; signLord: FGraha; starLord: FGraha; subLord: FGraha }[]
    planetSignificators: Partial<Record<FGraha, readonly number[]>>
  }
}

export interface FGrahaPos {
  id: FGraha
  lon: number
  rashi: Rashi
  degree: number
  house: House
  dignity: Dignity
  isRetro: boolean
  isCombust: boolean
}

export interface FinanceChart {
  input: FinanceChartInput
  ascRashi: Rashi
  grahas: Record<FGraha, FGrahaPos>
  /** Text in the reader's language. */
  say: Say
}

export const norm360 = (x: number) => ((x % 360) + 360) % 360
export const rashiOf = (lon: number): Rashi => (Math.floor(norm360(lon) / 30) + 1) as Rashi
export const signAdd = (r: number, n: number): Rashi => ((((r - 1 + n) % 12) + 12) % 12 + 1) as Rashi
/** 1 = same sign, 7 = opposite. */
export const countFrom = (from: number, to: number): House => ((((to - from) % 12) + 12) % 12 + 1) as House
export const lordOfRashi = (r: number): FGraha => RASHI_LORD[r]

export function buildFinanceChart(input: FinanceChartInput, lang: EngineLang = 'en'): FinanceChart {
  const ascRashi = rashiOf(input.ascLon)
  const d1: Partial<Record<GrahaId, Rashi>> = {}
  for (const g of input.grahas) d1[g.id] = rashiOf(g.lon)
  const grahas = {} as Record<FGraha, FGrahaPos>
  for (const g of input.grahas) {
    const rashi = rashiOf(g.lon)
    const degree = norm360(g.lon) % 30
    grahas[g.id] = {
      id: g.id,
      lon: norm360(g.lon),
      rashi,
      degree,
      house: countFrom(ascRashi, rashi),
      dignity: getDignity(g.id, rashi, degree, d1),
      isRetro: !!g.isRetro,
      isCombust: !!g.isCombust,
    }
  }
  for (const id of FGRAHAS) {
    if (!grahas[id]) throw new Error(`finance: chart is missing ${id}`)
  }
  return { input, ascRashi, grahas, say: sayer(lang) }
}

export function financeInputFromChart(chart: ChartOutput): FinanceChartInput {
  const grahas = chart.grahas
    .filter((g): g is typeof g & { id: FGraha } => (FGRAHAS as string[]).includes(g.id))
    .map(g => ({ id: g.id, lon: g.lonSidereal, isRetro: g.isRetro, isCombust: g.isCombust }))
  const shadbala: FinanceChartInput['shadbala'] = {}
  for (const id of SEVEN) {
    const p = chart.shadbala?.planets?.[id]
    if (p && Number.isFinite(p.total) && Number.isFinite(p.required)) shadbala[id] = { rupa: p.total, required: p.required }
  }
  const bhavaBala: Record<number, number> = {}
  for (const [h, row] of Object.entries(chart.bhavaBala?.houses ?? {})) bhavaBala[Number(h)] = row.totalRupa

  const L = chart.lagnas
  const special = [L.horaLagna, L.induLagna, L.sriLagna, L.bhriguBindu].every(Number.isFinite)
    ? { horaLagna: L.horaLagna, induLagna: L.induLagna, sriLagna: L.sriLagna, bhriguBindu: L.bhriguBindu }
    : undefined

  const ar = chart.arudhasBphs ?? chart.arudhas
  const arudhas = ar ? { AL: ar.AL, A2: ar.A2, A11: ar.A11, A12: ar.A12, set: chart.arudhasBphs ? 'bphs' as const : 'raw' as const } : undefined

  const bav: FinanceChartInput['bav'] = {}
  for (const id of SEVEN) {
    const row = chart.ashtakavarga?.bav?.[id]
    if (row?.bindus?.length === 12) bav[id] = row.bindus
  }

  // Saved charts drop the prastara to keep the payload small; rebuild it.
  let pr = chart.ashtakavarga?.prastara
  if (!pr || !Object.keys(pr).length) pr = calculateAshtakavarga(chart.grahas, chart.lagnas).prastara
  const prastara: FinanceChartInput['prastara'] = {}
  for (const id of SEVEN) if (pr?.[id]) prastara[id] = pr[id].byContributor

  const isF = (id: string): id is FGraha => (FGRAHAS as string[]).includes(id)
  const kp = chart.kp?.cusps?.length
    ? {
        cusps: chart.kp.cusps
          .filter(cu => isF(cu.signLord) && isF(cu.starLord) && isF(cu.subLord))
          .map(cu => ({ house: cu.house, signLord: cu.signLord as FGraha, starLord: cu.starLord as FGraha, subLord: cu.subLord as FGraha })),
        planetSignificators: Object.fromEntries(
          Object.entries(chart.kp.significators?.planetSignificators ?? {}).filter(([id]) => isF(id)),
        ) as Partial<Record<FGraha, readonly number[]>>,
      }
    : undefined

  return {
    ascLon: chart.lagnas.ascDegree,
    grahas,
    gender: chart.meta?.gender,
    sav: chart.ashtakavarga?.sav,
    shadbala,
    bhavaBala,
    special,
    arudhas,
    bav,
    prastara,
    kp,
  }
}

// ── Lookups ───────────────────────────────────────────────────

export const rashiOfHouse = (c: FinanceChart, h: number): Rashi => signAdd(c.ascRashi, h - 1)
export const lordOfHouse = (c: FinanceChart, h: number): FGraha => lordOfRashi(rashiOfHouse(c, h))

/** Houses (1–12) a planet rules in this chart. Nodes rule none. */
export function housesRuledBy(c: FinanceChart, id: FGraha): House[] {
  const out: House[] = []
  for (let h = 1; h <= 12; h++) if (lordOfHouse(c, h) === id) out.push(h as House)
  return out
}

export const occupantsOf = (c: FinanceChart, h: number): FGraha[] =>
  FGRAHAS.filter(id => c.grahas[id].house === h)

/** Planets casting a Parashari aspect on the house (by sign). Nodes cast none. */
export function aspectersOf(c: FinanceChart, h: number): FGraha[] {
  const target = rashiOfHouse(c, h)
  return SEVEN.filter(id => hasParasharaAspect(c.grahas[id].rashi, id, target))
}

export const conjoined = (c: FinanceChart, a: FGraha, b: FGraha) => c.grahas[a].rashi === c.grahas[b].rashi

export function mutualAspect(c: FinanceChart, a: FGraha, b: FGraha): boolean {
  const A = c.grahas[a], B = c.grahas[b]
  return hasParasharaAspect(A.rashi, a, B.rashi) && hasParasharaAspect(B.rashi, b, A.rashi)
}

/** Each planet sits in a sign the other rules. */
export function exchange(c: FinanceChart, a: FGraha, b: FGraha): boolean {
  if (a === b) return false
  return lordOfRashi(c.grahas[a].rashi) === b && lordOfRashi(c.grahas[b].rashi) === a
}

/** Moon is bright (waxing) when it is 0–180° ahead of the Sun. */
export function moonWaxing(c: FinanceChart): boolean {
  const el = norm360(c.grahas.Mo.lon - c.grahas.Su.lon)
  return el > 0 && el < 180
}

const MALEFIC_CORE: FGraha[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke']

/**
 * Natural benefics: Jupiter, Venus; Mercury unless joined by a malefic;
 * the Moon when waxing (BPHS, nature of the planets).
 */
export function isNaturalBenefic(c: FinanceChart, id: FGraha): boolean {
  if (id === 'Ju' || id === 'Ve') return true
  if (id === 'Mo') return moonWaxing(c)
  if (id === 'Me') return !MALEFIC_CORE.some(m => conjoined(c, 'Me', m))
  return false
}

export const STRONG_DIGNITY: Dignity[] = ['exalted', 'moolatrikona', 'own']

/** Sign-only dignity in a divisional chart: no degrees, so no moolatrikona. */
export function vargaDignity(id: FGraha, rashi: Rashi): 'exalted' | 'own' | 'debilitated' | 'friend' | 'neutral' | 'enemy' {
  if (EXALTATION_SIGN[id] === rashi) return 'exalted'
  if (DEBILITATION_SIGN[id] === rashi) return 'debilitated'
  if (OWN_SIGNS[id]?.includes(rashi)) return 'own'
  const lord = lordOfRashi(rashi)
  if (lord === id) return 'own'
  return naturalRelationship(id, lord)
}

/** Afflictions that weaken a lord for wealth results. Ids only. */
export type LordAffliction = 'debilitated' | 'combust' | 'dusthana'

export function lordAfflictions(c: FinanceChart, id: FGraha): LordAffliction[] {
  const g = c.grahas[id]
  const out: LordAffliction[] = []
  if (g.dignity === 'debilitated') out.push('debilitated')
  if (g.isCombust) out.push('combust')
  // A lord in its own sign in a dusthana is protected there.
  if (DUSTHANAS.includes(g.house) && !STRONG_DIGNITY.includes(g.dignity)) out.push('dusthana')
  return out
}
