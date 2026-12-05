// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/rudramsha.ts
//  D11 (Rudramsha / Ekadashamsha) as a check on gains.
//
//  D11 is not one of BPHS's sixteen vargas. The sign reckoning is
//  Sanjay Rath's (the JHora default), which the cyclic count also
//  gives. Reading it for the 11th house is modern practice, so
//  every factor here is tagged modern and weighs less than D1.
// ─────────────────────────────────────────────────────────────

import { D11 } from '@/lib/engine/vargas'
import {
  DUSTHANAS,
  FGRAHAS,
  KENDRAS,
  TRIKONAS,
  countFrom,
  isNaturalBenefic,
  lordOfHouse,
  vargaDignity,
  type FGraha,
  type FinanceChart,
  type House,
} from '@/lib/engine/finance/input'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { GRAHA_EN, bandOf, ord, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'
import type { Rashi } from '@/types/astrology'

const REF_D11: SourceRef = src('rath', 'Rudramsha (D11)')

export interface D11Planet {
  id: FGraha
  sign: Rashi
  /** House from the D11 lagna. */
  house: House
  dignity: ReturnType<typeof vargaDignity>
}

export interface D11Analysis {
  lagna: Rashi
  planets: D11Planet[]
  /** Planets in the D11 11th house. */
  eleventh: FGraha[]
  factors: Factor[]
  band: Band
  refs: SourceRef[]
}

function weighLord(
  p: D11Planet,
  label: string,
  idPrefix: string,
  d1Houses: House[],
  scale: number,
): Factor[] {
  const out: Factor[] = []
  const base = { planets: [p.id], houses: d1Houses, refs: [REF_D11] }
  if (p.dignity === 'exalted' || p.dignity === 'own') {
    out.push({ ...base, id: `${idPrefix}-d11-strong`, text: `${label} is ${p.dignity === 'exalted' ? 'exalted' : 'in its own sign'} in D11.`, weight: 1.5 * scale })
  } else if (p.dignity === 'debilitated') {
    out.push({ ...base, id: `${idPrefix}-d11-debilitated`, text: `${label} is debilitated in D11.`, weight: -1.5 * scale })
  }
  if (KENDRAS.includes(p.house) || TRIKONAS.includes(p.house) || p.house === 11) {
    out.push({ ...base, id: `${idPrefix}-d11-good-house`, text: `${label} is in the ${ord(p.house)} house from the D11 lagna.`, weight: 1 * scale })
  } else if (DUSTHANAS.includes(p.house)) {
    out.push({ ...base, id: `${idPrefix}-d11-dusthana`, text: `${label} is in the ${ord(p.house)} house from the D11 lagna, a dusthana.`, weight: -1 * scale })
  }
  return out
}

export function analyzeRudramsha(c: FinanceChart): D11Analysis {
  const lagna = D11(c.input.ascLon) as Rashi
  const planets: D11Planet[] = FGRAHAS.map(id => {
    const lon = c.grahas[id].lon
    const sign = D11(lon) as Rashi
    return {
      id,
      sign,
      house: countFrom(lagna, sign),
      dignity: vargaDignity(id, sign),
    }
  })
  const byId = Object.fromEntries(planets.map(p => [p.id, p])) as Record<FGraha, D11Planet>
  const eleventh = planets.filter(p => p.house === 11).map(p => p.id)

  const l11 = lordOfHouse(c, 11), l2 = lordOfHouse(c, 2)
  const factors: Factor[] = [
    ...weighLord(byId[l11], `The 11th lord ${GRAHA_EN[l11]}`, 'l11', [11], 1),
  ]
  if (l2 !== l11) factors.push(...weighLord(byId[l2], `The 2nd lord ${GRAHA_EN[l2]}`, 'l2', [2], 0.6))
  if (l11 !== 'Ju' && l2 !== 'Ju') factors.push(...weighLord(byId.Ju, 'Jupiter, the karaka of wealth,', 'ju', [], 0.6))

  const benefics11 = eleventh.filter(id => isNaturalBenefic(c, id))
  if (benefics11.length) {
    factors.push({
      id: 'd11-benefics-in-11th',
      text: `${benefics11.map(id => GRAHA_EN[id]).join(', ')} in the D11 11th house.`,
      weight: 0.5 * benefics11.length,
      planets: benefics11, houses: [11], refs: [REF_D11],
    })
  }

  return {
    lagna,
    planets,
    eleventh,
    factors,
    band: bandOf(sumWeights(factors), 2.5, 1, -1),
    refs: [REF_D11, src('vedaansh')],
  }
}
