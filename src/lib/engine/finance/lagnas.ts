// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/lagnas.ts
//  The wealth lagnas: Indu (Dhana) Lagna, Hora Lagna, Shree Lagna,
//  and the Bhrigu Bindu (a timing point, read in Phase 3).
//
//  Indu Lagna — Phaladeepika and Uttara Kalamrita: planets in it,
//    benefic or malefic, and their periods bring wealth.
//  Hora Lagna — defined in BPHS (special lagnas); read for wealth by
//    Sanjay Rath and P. V. R. Narasimha Rao (modern).
//  Shree Lagna — P. V. R. Narasimha Rao: the lagna of prosperity.
//
//  Longitudes come from chart.lagnas (specialLagnas.ts / astroDetailsDerived.ts).
// ─────────────────────────────────────────────────────────────

import {
  DUSTHANAS,
  FGRAHAS,
  KENDRAS,
  SEVEN,
  STRONG_DIGNITY,
  TRIKONAS,
  countFrom,
  isNaturalBenefic,
  lordOfRashi,
  rashiOf,
  type FGraha,
  type FinanceChart,
  type House,
} from '@/lib/engine/finance/input'
import { hasParasharaAspect } from '@/lib/engine/aspects'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { GRAHA_EN, bandOf, ord, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'
import type { Dignity, Rashi } from '@/types/astrology'

export type WealthLagnaId = 'IL' | 'HL' | 'SL'

const NAMES: Record<WealthLagnaId, string> = { IL: 'Indu Lagna', HL: 'Hora Lagna', SL: 'Shree Lagna' }

const REFS: Record<WealthLagnaId, SourceRef[]> = {
  IL: [src('phaladeepika', 'Indu Lagna'), src('uttaraKalamrita', 'Indu Lagna')],
  HL: [src('bphs', 'Special lagnas'), src('rath', 'Hora Lagna'), src('pvr', 'Hora Lagna')],
  SL: [src('pvr', 'Shree Lagna')],
}

export interface WealthLagna {
  id: WealthLagnaId
  name: string
  lon: number
  rashi: Rashi
  /** House from the natal Lagna. */
  house: House
  lord: FGraha
  lordHouse: House
  lordDignity: Dignity
  occupants: FGraha[]
  aspectedBy: FGraha[]
  /** Planets whose periods the point says bring money: occupants, then the lord. */
  moneyPeriodLords: FGraha[]
  factors: Factor[]
  band: Band
  refs: SourceRef[]
}

export interface WealthLagnas {
  lagnas: WealthLagna[]
  bhriguBindu: { lon: number; rashi: Rashi; house: House } | null
}

function base(c: FinanceChart, id: WealthLagnaId, lon: number) {
  const rashi = rashiOf(lon)
  const lord = lordOfRashi(rashi)
  const L = c.grahas[lord]
  return {
    id, name: NAMES[id], lon, rashi,
    house: countFrom(c.ascRashi, rashi),
    lord, lordHouse: L.house, lordDignity: L.dignity,
    occupants: FGRAHAS.filter(g => c.grahas[g].rashi === rashi),
    aspectedBy: SEVEN.filter(g => c.grahas[g].rashi !== rashi && hasParasharaAspect(c.grahas[g].rashi, g, rashi)),
  }
}

/** The lord of the point placed well or badly from the natal Lagna, and its dignity. */
function lordFactors(c: FinanceChart, b: ReturnType<typeof base>, refs: SourceRef[], scale: number): Factor[] {
  const out: Factor[] = []
  const name = `The lord of the ${b.name}, ${GRAHA_EN[b.lord]},`
  const L = c.grahas[b.lord]
  const at = { planets: [b.lord], houses: [L.house], refs }
  if (KENDRAS.includes(L.house) || TRIKONAS.includes(L.house) || L.house === 11) {
    out.push({ ...at, id: `${b.id.toLowerCase()}-lord-well-placed`, text: `${name} is in the ${ord(L.house)} house.`, weight: 1 * scale })
  } else if (DUSTHANAS.includes(L.house) && !STRONG_DIGNITY.includes(L.dignity)) {
    out.push({ ...at, id: `${b.id.toLowerCase()}-lord-dusthana`, text: `${name} is in the ${ord(L.house)} house, a dusthana.`, weight: -1 * scale })
  }
  if (STRONG_DIGNITY.includes(L.dignity)) {
    out.push({ ...at, id: `${b.id.toLowerCase()}-lord-strong`, text: `${name} is ${L.dignity === 'exalted' ? 'exalted' : 'in its own sign'}.`, weight: 1 * scale })
  } else if (L.dignity === 'debilitated') {
    out.push({ ...at, id: `${b.id.toLowerCase()}-lord-debilitated`, text: `${name} is debilitated.`, weight: -1 * scale })
  }
  return out
}

function finish(b: ReturnType<typeof base>, factors: Factor[], refs: SourceRef[], moneyPeriodLords: FGraha[]): WealthLagna {
  return { ...b, moneyPeriodLords: [...new Set(moneyPeriodLords)], factors, band: bandOf(sumWeights(factors), 3, 1, -1), refs }
}

/** Indu Lagna: occupants decide; benefics give it freely, malefics with effort, an exalted malefic well. */
export function analyzeInduLagna(c: FinanceChart, lon: number): WealthLagna {
  const b = base(c, 'IL', lon)
  const refs = REFS.IL
  const f: Factor[] = []
  for (const id of b.occupants) {
    const g = c.grahas[id]
    const at = { planets: [id], houses: [b.house], refs }
    if (isNaturalBenefic(c, id)) {
      f.push({ ...at, id: 'il-benefic-occupant', text: `${GRAHA_EN[id]}, a benefic, is in the Indu Lagna: wealth through its periods.`, weight: 2 })
    } else if (g.dignity === 'exalted') {
      f.push({ ...at, id: 'il-exalted-malefic', text: `${GRAHA_EN[id]} is exalted in the Indu Lagna: wealth through its periods.`, weight: 1.5 })
    } else {
      f.push({ ...at, id: 'il-malefic-occupant', text: `${GRAHA_EN[id]}, a malefic, is in the Indu Lagna: wealth through its periods, with effort.`, weight: 0.5 })
    }
  }
  if (b.aspectedBy.includes('Ju') && !b.occupants.includes('Ju')) {
    f.push({ planets: ['Ju'], houses: [b.house], refs: [src('vedaansh')], id: 'il-jupiter-aspect', text: 'Jupiter aspects the Indu Lagna.', weight: 0.5 })
  }
  f.push(...lordFactors(c, b, [src('vedaansh')], 0.5))
  return finish(b, f, refs, [...b.occupants.filter(id => id !== 'Ra' && id !== 'Ke'), b.lord])
}

/** Hora Lagna: benefics on it and a well-placed lord support wealth. */
export function analyzeHoraLagna(c: FinanceChart, lon: number): WealthLagna {
  const b = base(c, 'HL', lon)
  const refs = REFS.HL
  const f: Factor[] = []
  for (const id of b.occupants) {
    const benefic = isNaturalBenefic(c, id)
    f.push({
      planets: [id], houses: [b.house], refs,
      id: benefic ? 'hl-benefic-occupant' : 'hl-malefic-occupant',
      text: `${GRAHA_EN[id]}${benefic ? ', a benefic,' : ', a malefic,'} is on the Hora Lagna.`,
      weight: benefic ? 1 : -0.5,
    })
  }
  if (b.aspectedBy.includes('Ju') && !b.occupants.includes('Ju')) {
    f.push({ planets: ['Ju'], houses: [b.house], refs, id: 'hl-jupiter-aspect', text: 'Jupiter aspects the Hora Lagna.', weight: 0.5 })
  }
  // The natal Lagna lord joined with the Hora Lagna lord ties the self to wealth.
  const l1 = lordOfRashi(c.ascRashi)
  if (l1 !== b.lord && c.grahas[l1].rashi === c.grahas[b.lord].rashi) {
    f.push({ planets: [l1, b.lord], houses: [1, b.house], refs: [src('pvr', 'Hora Lagna')], id: 'hl-lord-with-lagna-lord', text: `The Hora Lagna lord ${GRAHA_EN[b.lord]} is with the Lagna lord ${GRAHA_EN[l1]}.`, weight: 1 })
  }
  f.push(...lordFactors(c, b, refs, 1))
  return finish(b, f, refs, [...b.occupants.filter(id => id !== 'Ra' && id !== 'Ke'), b.lord])
}

/** Shree Lagna: read like a lagna for prosperity. */
export function analyzeShreeLagna(c: FinanceChart, lon: number): WealthLagna {
  const b = base(c, 'SL', lon)
  const refs = REFS.SL
  const f: Factor[] = []
  for (const id of b.occupants) {
    const benefic = isNaturalBenefic(c, id)
    f.push({
      planets: [id], houses: [b.house], refs,
      id: benefic ? 'sl-benefic-occupant' : 'sl-malefic-occupant',
      text: `${GRAHA_EN[id]}${benefic ? ', a benefic,' : ', a malefic,'} is in the Shree Lagna.`,
      weight: benefic ? 1 : -0.5,
    })
  }
  f.push(...lordFactors(c, b, refs, 1))
  return finish(b, f, refs, [...b.occupants.filter(id => id !== 'Ra' && id !== 'Ke'), b.lord])
}

export function analyzeWealthLagnas(c: FinanceChart): WealthLagnas | null {
  const s = c.input.special
  if (!s) return null
  const bbRashi = rashiOf(s.bhriguBindu)
  return {
    lagnas: [analyzeInduLagna(c, s.induLagna), analyzeHoraLagna(c, s.horaLagna), analyzeShreeLagna(c, s.sriLagna)],
    bhriguBindu: { lon: s.bhriguBindu, rashi: bbRashi, house: countFrom(c.ascRashi, bbRashi) },
  }
}
