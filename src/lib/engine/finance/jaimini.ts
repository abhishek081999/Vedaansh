// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/jaimini.ts
//  Money as Jaimini reads it, from the Arudha Lagna (AL): the image
//  of the person in the world.
//
//  Jaimini Upadesa Sutras (Arudha): planets in the 11th from the AL
//  bring gains, benefics by fair means and malefics by any means;
//  the 12th from the AL is expense, benefics there spend well and
//  malefics bring loss; benefics in the 2nd from the AL sustain.
//  A11 and A12 placed from the AL (gains and expense that show),
//  and argala on the AL, follow Sanjay Rath's teaching.
// ─────────────────────────────────────────────────────────────

import { evaluateArgala, type ArgalaScheme } from '@/lib/engine/jaimini/argala'
import {
  DUSTHANAS,
  FGRAHAS,
  KENDRAS,
  TRIKONAS,
  countFrom,
  isNaturalBenefic,
  signAdd,
  type FGraha,
  type FinanceChart,
  type House,
} from '@/lib/engine/finance/input'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { bandOf, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'
import type { Rashi } from '@/types/astrology'

const REF_JS: SourceRef = src('jaiminiSutras', 'Arudha')
const REF_RATH: SourceRef = src('rath', 'Arudha padas')

export interface JaiminiMoney {
  /** Which arudha set: BPHS exceptions applied, or the plain count. */
  set: 'bphs' | 'raw'
  AL: Rashi
  /** House of the AL from the natal Lagna. */
  alHouse: House
  second: { rashi: Rashi; occupants: FGraha[] }
  eleventh: { rashi: Rashi; occupants: FGraha[] }
  twelfth: { rashi: Rashi; occupants: FGraha[] }
  A2: Rashi
  A11: { rashi: Rashi; fromAL: House }
  A12: { rashi: Rashi; fromAL: House }
  argala: { second: ArgalaScheme; eleventh: ArgalaScheme }
  factors: Factor[]
  band: Band
  refs: SourceRef[]
}

export function analyzeJaiminiMoney(c: FinanceChart): JaiminiMoney | null {
  const ar = c.input.arudhas
  if (!ar) return null
  const AL = ar.AL
  const at = (n: number) => signAdd(AL, n - 1)
  const occ = (r: Rashi) => FGRAHAS.filter(id => c.grahas[id].rashi === r)
  const housesOf = (r: Rashi): House[] => [countFrom(c.ascRashi, r)]

  const second = { rashi: at(2), occupants: occ(at(2)) }
  const eleventh = { rashi: at(11), occupants: occ(at(11)) }
  const twelfth = { rashi: at(12), occupants: occ(at(12)) }
  const a11From = countFrom(AL, ar.A11)
  const a12From = countFrom(AL, ar.A12)
  const f: Factor[] = []
  const say = c.say
  const names = (ids: FGraha[]) => say.list(ids.map(say.g))

  // 11th from AL: every planet there is a source of gain.
  const ben11 = eleventh.occupants.filter(id => isNaturalBenefic(c, id))
  const mal11 = eleventh.occupants.filter(id => !isNaturalBenefic(c, id))
  if (ben11.length) f.push({ id: 'al11-benefics', text: say.t('jai.al11Benefic', '{a} in the 11th from the Arudha Lagna: gains by fair means.', { a: names(ben11) }), weight: 1.5, planets: ben11, houses: housesOf(eleventh.rashi), refs: [REF_JS] })
  if (mal11.length) f.push({ id: 'al11-malefics', text: say.t('jai.al11Malefic', '{a} in the 11th from the Arudha Lagna: gains, by any means.', { a: names(mal11) }), weight: 1, planets: mal11, houses: housesOf(eleventh.rashi), refs: [REF_JS] })
  if (!eleventh.occupants.length) {
    f.push({ id: 'al11-empty', text: say.t('jai.al11Empty', 'The 11th from the Arudha Lagna is empty; gains come through its lord.'), weight: 0, planets: [], houses: housesOf(eleventh.rashi), refs: [REF_JS] })
  }

  // 12th from AL: expense.
  const ben12 = twelfth.occupants.filter(id => isNaturalBenefic(c, id))
  const mal12 = twelfth.occupants.filter(id => !isNaturalBenefic(c, id))
  if (ben12.length) f.push({ id: 'al12-benefics', text: say.t('jai.al12Benefic', '{a} in the 12th from the Arudha Lagna: money is spent on good things.', { a: names(ben12) }), weight: 0.5, planets: ben12, houses: housesOf(twelfth.rashi), refs: [REF_JS] })
  if (mal12.length) f.push({ id: 'al12-malefics', text: say.t('jai.al12Malefic', '{a} in the 12th from the Arudha Lagna: losses and unplanned expense.', { a: names(mal12) }), weight: -1.5, planets: mal12, houses: housesOf(twelfth.rashi), refs: [REF_JS] })

  // 2nd from AL: sustenance.
  const ben2 = second.occupants.filter(id => isNaturalBenefic(c, id))
  const mal2 = second.occupants.filter(id => !isNaturalBenefic(c, id))
  if (ben2.length) f.push({ id: 'al2-benefics', text: say.t('jai.al2Benefic', '{a} in the 2nd from the Arudha Lagna: wealth that sustains.', { a: names(ben2) }), weight: 1, planets: ben2, houses: housesOf(second.rashi), refs: [REF_JS] })
  if (mal2.length) f.push({ id: 'al2-malefics', text: say.t('jai.al2Malefic', '{a} in the 2nd from the Arudha Lagna: holding on to money takes effort.', { a: names(mal2) }), weight: -0.5, planets: mal2, houses: housesOf(second.rashi), refs: [REF_JS] })

  // A11 and A12 from the AL.
  if (KENDRAS.includes(a11From) || TRIKONAS.includes(a11From) || a11From === 11) {
    f.push({ id: 'a11-well-placed', text: say.t('jai.a11Good', 'A11, the image of gains, is {o} from the Arudha Lagna: gains show.', { o: say.o(a11From) }), weight: 1, planets: [], houses: housesOf(ar.A11), refs: [REF_RATH] })
  } else if (DUSTHANAS.includes(a11From)) {
    f.push({ id: 'a11-dusthana', text: say.t('jai.a11Dusthana', 'A11 is {o} from the Arudha Lagna: gains are hidden or slow to show.', { o: say.o(a11From) }), weight: -0.5, planets: [], houses: housesOf(ar.A11), refs: [REF_RATH] })
  }
  if (KENDRAS.includes(a12From)) {
    f.push({ id: 'a12-kendra', text: say.t('jai.a12Kendra', 'A12, the image of expense, is {o} from the Arudha Lagna: spending is visible and heavy.', { o: say.o(a12From) }), weight: -1, planets: [], houses: housesOf(ar.A12), refs: [REF_RATH] })
  } else if (DUSTHANAS.includes(a12From)) {
    f.push({ id: 'a12-dusthana', text: say.t('jai.a12Dusthana', 'A12 is {o} from the Arudha Lagna: expense stays out of sight.', { o: say.o(a12From) }), weight: 0.5, planets: [], houses: housesOf(ar.A12), refs: [REF_RATH] })
  }

  // Argala on the AL from the 2nd and the 11th.
  const schemes = evaluateArgala(AL, FGRAHAS.map(id => ({ id, rashi: c.grahas[id].rashi, degree: c.grahas[id].degree })))
  const s2 = schemes.find(s => s.id === '2nd')!
  const s11 = schemes.find(s => s.id === '11th')!
  for (const [s, label, n] of [[s2, '2nd', 2], [s11, '11th', 11]] as const) {
    const ids = s.occupants.map(o => o.id as FGraha)
    const v = { o: say.o(n), a: names(ids) }
    if (s.isArgalaActive) {
      f.push({ id: `argala-${label}`, text: say.t('jai.argala', 'Argala on the Arudha Lagna from the {o} ({a}) is unobstructed.', v), weight: 0.5, planets: ids, houses: housesOf(s.aSign), refs: [REF_RATH] })
    } else if (ids.length) {
      f.push({ id: `argala-${label}-blocked`, text: say.t('jai.argalaBlocked', 'Argala on the Arudha Lagna from the {o} ({a}) is obstructed.', v), weight: 0, planets: ids, houses: housesOf(s.aSign), refs: [REF_RATH] })
    }
  }

  return {
    set: ar.set,
    AL,
    alHouse: countFrom(c.ascRashi, AL),
    second, eleventh, twelfth,
    A2: ar.A2,
    A11: { rashi: ar.A11, fromAL: a11From },
    A12: { rashi: ar.A12, fromAL: a12From },
    argala: { second: s2, eleventh: s11 },
    factors: f,
    band: bandOf(sumWeights(f), 3, 1, -1),
    refs: [REF_JS, REF_RATH],
  }
}
