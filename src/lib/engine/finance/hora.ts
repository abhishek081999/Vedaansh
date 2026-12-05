// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/hora.ts
//  D2 Hora for wealth. Parashara's hora has only two signs:
//  the Sun's (Leo) and the Moon's (Cancer).
//
//  BPHS (Hora): the Sun, Jupiter and Mars give their results in the
//  Sun's hora; the Moon, Venus and Saturn in the Moon's; Mercury in
//  either. The reading of the two horas as earned-by-effort (Sun)
//  and kept-and-grown (Moon) is modern teaching.
// ─────────────────────────────────────────────────────────────

import { D2, D2_Kasinath, D2_Parivritti } from '@/lib/engine/vargas'
import {
  SEVEN,
  housesRuledBy,
  lordOfHouse,
  type FGraha,
  type FinanceChart,
  type House,
} from '@/lib/engine/finance/input'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { bandOf, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'

export type HoraSide = 'sun' | 'moon'

const SUN_HORA_GRAHAS: FGraha[] = ['Su', 'Ju', 'Ma']
const MOON_HORA_GRAHAS: FGraha[] = ['Mo', 'Ve', 'Sa']

const REF_BPHS_HORA: SourceRef = src('bphs', 'Divisional charts — Hora')

export interface HoraPlanet {
  id: FGraha
  /** Parashara D2 sign: 5 (Sun's hora, Leo) or 4 (Moon's hora, Cancer). */
  sign: 4 | 5
  side: HoraSide
  /** Hora where BPHS says the planet gives its results. Mercury: both. */
  prefers: HoraSide | 'either'
  comfortable: boolean
  /** Other D2 schemes, for the chart's variant picker. */
  variants: { parivritti: number; kasinath: number }
}

export interface HoraAnalysis {
  lagnaSide: HoraSide
  planets: HoraPlanet[]
  sunHora: FGraha[]
  moonHora: FGraha[]
  /** 2nd and 11th lords, and Jupiter (dhana karaka). */
  keyPlanets: { id: FGraha; role: 'L2' | 'L11' | 'karaka'; comfortable: boolean }[]
  /** Which hora holds more of the seven planets. */
  lean: HoraSide | 'balanced'
  factors: Factor[]
  band: Band
  refs: SourceRef[]
}

const sideOf = (sign: number): HoraSide => (sign === 5 ? 'sun' : 'moon')

function prefersOf(id: FGraha): HoraSide | 'either' {
  if (SUN_HORA_GRAHAS.includes(id)) return 'sun'
  if (MOON_HORA_GRAHAS.includes(id)) return 'moon'
  return 'either'
}

export function analyzeHora(c: FinanceChart): HoraAnalysis {
  const planets: HoraPlanet[] = SEVEN.map(id => {
    const lon = c.grahas[id].lon
    const sign = D2(lon) as 4 | 5
    const side = sideOf(sign)
    const prefers = prefersOf(id)
    return {
      id,
      sign,
      side,
      prefers,
      comfortable: prefers === 'either' || prefers === side,
      variants: { parivritti: D2_Parivritti(lon), kasinath: D2_Kasinath(lon) },
    }
  })
  const byId = Object.fromEntries(planets.map(p => [p.id, p])) as Record<FGraha, HoraPlanet>
  const sunHora = planets.filter(p => p.side === 'sun').map(p => p.id)
  const moonHora = planets.filter(p => p.side === 'moon').map(p => p.id)
  const lean = sunHora.length > moonHora.length + 1 ? 'sun' : moonHora.length > sunHora.length + 1 ? 'moon' : 'balanced'

  const l2 = lordOfHouse(c, 2), l11 = lordOfHouse(c, 11)
  const keyPlanets: HoraAnalysis['keyPlanets'] = [
    { id: l2, role: 'L2', comfortable: byId[l2].comfortable },
    { id: l11, role: 'L11', comfortable: byId[l11].comfortable },
    { id: 'Ju', role: 'karaka', comfortable: byId.Ju.comfortable },
  ]

  // One factor per planet: for Leo the 2nd and 11th lord are both Mercury,
  // for Aquarius both are Jupiter, which is also the karaka.
  const factors: Factor[] = []
  const say = c.say
  for (const id of [...new Set(keyPlanets.map(k => k.id))]) {
    const roles = keyPlanets.filter(k => k.id === id).map(k => k.role)
    const p = byId[id]
    const lordOf: House[] = roles.filter(r => r !== 'karaka').map(r => (r === 'L2' ? 2 : 11))
    const vars = { lords: say.list(lordOf.map(say.o)), p: say.g(id) }
    const what = !lordOf.length
      ? say.t('hora.what.karaka', 'Jupiter, the karaka of wealth,')
      : roles.includes('karaka')
        ? say.t('hora.what.lordKaraka', 'The {lords} lord {p} (also the karaka of wealth)', vars)
        : say.t('hora.what.lord', 'The {lords} lord {p}', vars)
    const houses: House[] = lordOf.length ? lordOf : housesRuledBy(c, 'Ju')
    const lordRole = lordOf.length > 0
    const hora = p.side === 'sun' ? say.t('hora.side.sun', 'Sun’s') : say.t('hora.side.moon', 'Moon’s')
    const tag = roles.join('-').toLowerCase()
    factors.push(p.comfortable
      ? {
          id: `hora-${tag}-comfortable`,
          text: say.t('hora.comfortable', '{what} is in the {hora} hora, where it gives its results.', { what, hora }),
          weight: lordRole ? 1.5 : 1,
          planets: [id], houses, refs: [REF_BPHS_HORA],
        }
      : {
          id: `hora-${tag}-uncomfortable`,
          text: say.t('hora.uncomfortable', '{what} is in the {hora} hora, not the one where it gives its results.', { what, hora }),
          weight: lordRole ? -1 : -0.5,
          planets: [id], houses, refs: [REF_BPHS_HORA],
        })
  }
  const comfortableCount = planets.filter(p => p.comfortable).length
  if (comfortableCount >= 5) {
    factors.push({
      id: 'hora-most-comfortable',
      text: say.t('hora.most', '{n} of the seven planets are in the hora where they give their results.', { n: comfortableCount }),
      weight: 1, planets: planets.filter(p => p.comfortable).map(p => p.id), houses: [], refs: [REF_BPHS_HORA],
    })
  } else if (comfortableCount <= 2) {
    factors.push({
      id: 'hora-few-comfortable',
      text: say.t('hora.few', 'Only {n} of the seven planets are in the hora where they give their results.', { n: comfortableCount }),
      weight: -1, planets: planets.filter(p => !p.comfortable).map(p => p.id), houses: [], refs: [REF_BPHS_HORA],
    })
  }

  const score = sumWeights(factors)
  return {
    lagnaSide: sideOf(D2(c.input.ascLon)),
    planets,
    sunHora,
    moonHora,
    keyPlanets,
    lean,
    factors,
    band: bandOf(score, 3, 1, -1),
    refs: [REF_BPHS_HORA, src('vedaansh')],
  }
}
