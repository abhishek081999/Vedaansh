// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/varsha.ts
//  This year in money, from the Varshaphal (solar return) chart.
//
//  Tajika Neelakanthi (Sahams): a saham bears fruit when its lord is
//  strong, well placed, and sees the saham by a Tajika aspect (signs
//  1, 3, 4, 5, 7, 9, 10 or 11 apart); a saham in the 6th, 8th or 12th
//  of the year is spoilt. Money sahams: Artha (wealth), Labha (gain),
//  Vanik and Vyapara (trade).
//  Muntha (Tajika Neelakanthi): good in 1, 2, 3, 9, 10, 11 of the
//  year, bad in 4, 6, 7, 8, 12; for money the 2nd and 11th are best.
//
//  The route builds the annual chart (chartCompute.buildVarshaphal);
//  this reads it.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, GrahaData, Rashi } from '@/types/astrology'
import { computeSahams, type SahamId } from '@/lib/engine/tajikaSahams'
import {
  DUSTHANAS,
  KENDRAS,
  STRONG_DIGNITY,
  TRIKONAS,
  buildFinanceChart,
  countFrom,
  financeInputFromChart,
  type FGraha,
  type House,
} from '@/lib/engine/finance/input'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { GRAHA_EN, bandOf, ord, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'

const REF_SAHAM: SourceRef = src('tajikaNeelakanthi', 'Sahams')
const REF_MUNTHA: SourceRef = src('tajikaNeelakanthi', 'Muntha')

export const MONEY_SAHAMS: SahamId[] = ['artha', 'labha', 'vanik', 'vyapara']
const TAJIKA_SEES = [1, 3, 4, 5, 7, 9, 10, 11]

export interface MoneySaham {
  id: SahamId
  name: string
  lon: number
  rashi: Rashi
  /** House in the annual chart. */
  house: House
  lord: FGraha
  lordHouse: House
  lordSees: boolean
  factors: Factor[]
  band: Band
}

export interface MoneyYear {
  returnYear: number
  /** Annual chart Lagna sign. */
  ascRashi: Rashi
  muntha: { rashi: Rashi; house: House } | null
  sahams: MoneySaham[]
  factors: Factor[]
  band: Band
  refs: SourceRef[]
}

export function analyzeMoneyYear(annual: ChartOutput): MoneyYear | null {
  if (!annual.varshaphal) return null
  const c = buildFinanceChart(financeInputFromChart(annual))
  const byId: Record<string, GrahaData> = {}
  for (const g of annual.grahas) byId[g.id] = g
  const all = computeSahams({ ascDegree: annual.lagnas.ascDegree, grahas: byId })

  const sahams: MoneySaham[] = all.filter(s => MONEY_SAHAMS.includes(s.id)).map(s => {
    const house = countFrom(c.ascRashi, s.rashi)
    const lord = s.lord as FGraha
    const L = c.grahas[lord]
    const lordSees = TAJIKA_SEES.includes(countFrom(L.rashi, s.rashi))
    const f: Factor[] = []
    const add = (id: string, text: string, weight: number, houses: House[]) =>
      f.push({ id, text, weight, planets: [lord], houses, refs: [REF_SAHAM] })
    const name = `${s.name} saham`
    if (DUSTHANAS.includes(house)) add('saham-dusthana', `The ${name} falls in the ${ord(house)} of the year.`, -1, [house])
    if (KENDRAS.includes(L.house) || TRIKONAS.includes(L.house) || L.house === 11) add('saham-lord-well-placed', `Its lord ${GRAHA_EN[lord]} is in the ${ord(L.house)} of the year.`, 1, [L.house])
    else if (DUSTHANAS.includes(L.house)) add('saham-lord-dusthana', `Its lord ${GRAHA_EN[lord]} is in the ${ord(L.house)} of the year.`, -1, [L.house])
    add(lordSees ? 'saham-lord-sees' : 'saham-lord-blind', lordSees
      ? `${GRAHA_EN[lord]} sees the ${name}.`
      : `${GRAHA_EN[lord]} does not see the ${name}.`, lordSees ? 1 : -0.5, [house])
    if (STRONG_DIGNITY.includes(L.dignity)) add('saham-lord-strong', `${GRAHA_EN[lord]} is ${L.dignity === 'exalted' ? 'exalted' : 'in its own sign'}.`, 0.5, [])
    else if (L.dignity === 'debilitated') add('saham-lord-debilitated', `${GRAHA_EN[lord]} is debilitated.`, -0.5, [])
    if (L.isCombust) add('saham-lord-combust', `${GRAHA_EN[lord]} is combust.`, -0.5, [])
    return {
      id: s.id, name: s.name, lon: s.longitude, rashi: s.rashi, house, lord, lordHouse: L.house, lordSees,
      factors: f, band: bandOf(sumWeights(f), 2, 0.5, -0.5),
    }
  })

  const f: Factor[] = []
  // Artha and Labha carry the year; the trade sahams count half.
  for (const s of sahams) {
    const m = s.id === 'artha' || s.id === 'labha' ? 1 : 0.5
    for (const x of s.factors) f.push({ ...x, id: `${s.id}-${x.id}`, text: `${s.name}: ${x.text}`, weight: x.weight * m })
  }

  let muntha: MoneyYear['muntha'] = null
  const mr = annual.varshaphal.munthaRashi as Rashi
  if (mr >= 1 && mr <= 12) {
    const h = countFrom(c.ascRashi, mr)
    muntha = { rashi: mr, house: h }
    if (h === 2 || h === 11) f.push({ id: 'muntha-money-house', text: `Muntha is in the ${ord(h)} of the year: a year of income.`, weight: 1.5, planets: [], houses: [h], refs: [REF_MUNTHA] })
    else if ([1, 3, 9, 10].includes(h)) f.push({ id: 'muntha-good', text: `Muntha is in the ${ord(h)} of the year, a good place.`, weight: 0.5, planets: [], houses: [h], refs: [REF_MUNTHA] })
    else if ([4, 6, 7, 8, 12].includes(h)) f.push({ id: 'muntha-hard', text: `Muntha is in the ${ord(h)} of the year, a hard place.`, weight: -1, planets: [], houses: [h], refs: [REF_MUNTHA] })
  }

  return {
    returnYear: annual.varshaphal.returnYear,
    ascRashi: c.ascRashi,
    muntha,
    sahams,
    factors: f,
    band: bandOf(sumWeights(f), 3, 1, -1),
    refs: [REF_SAHAM, REF_MUNTHA],
  }
}
