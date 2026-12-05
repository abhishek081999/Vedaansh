// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/ashtakavarga.ts
//  Ashtakavarga for money.
//
//  BPHS (Ashtakavarga): when the 11th has more bindus than the 10th,
//  the 12th fewer than the 11th, and the Lagna more than the 12th,
//  the person earns more than they spend and lives in comfort.
//  Jupiter's own Bhinnashtakavarga in the 2nd and 11th signs is a
//  modern check on the dhana karaka (out of 8).
//
//  Kakshya transits through the money signs are timing: Phase 3.
// ─────────────────────────────────────────────────────────────

import { rashiOfHouse, type FinanceChart, type House } from '@/lib/engine/finance/input'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { bandOf, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'

const REF_AV: SourceRef = src('bphs', 'Ashtakavarga')

export interface AvMoney {
  /** SAV by house from the Lagna, index 0 = 1st house. */
  savByHouse: number[]
  /** The three comparisons of the BPHS prosperity rule. */
  rule: { elevenOverTen: boolean; twelveUnderEleven: boolean; lagnaOverTwelve: boolean; met: 'full' | 'partial' | 'none' }
  /** Jupiter's own bindus in the 2nd and 11th signs, out of 8. */
  jupiter?: { second: number; eleventh: number }
  factors: Factor[]
  band: Band
  refs: SourceRef[]
}

export function analyzeAvMoney(c: FinanceChart): AvMoney | null {
  const sav = c.input.sav
  if (!sav || sav.length !== 12) return null
  const savByHouse = Array.from({ length: 12 }, (_, i) => sav[rashiOfHouse(c, i + 1) - 1])
  const h = (n: number) => savByHouse[n - 1]
  const elevenOverTen = h(11) > h(10)
  const twelveUnderEleven = h(12) < h(11)
  const lagnaOverTwelve = h(1) > h(12)
  const count = [elevenOverTen, twelveUnderEleven, lagnaOverTwelve].filter(Boolean).length
  const met = count === 3 ? 'full' : count === 2 ? 'partial' : 'none'
  const f: Factor[] = []
  const say = c.say
  const nums = say.t('av.nums', '(1st {a}, 10th {b}, 11th {c}, 12th {d})', { a: h(1), b: h(10), c: h(11), d: h(12) })
  const houses: House[] = [1, 10, 11, 12]
  if (met === 'full') {
    f.push({ id: 'av-prosperity-rule', text: say.t('av.full', 'The Ashtakavarga prosperity rule is met: the 11th outscores the 10th, the 12th is below the 11th, and the Lagna is above the 12th {nums}.', { nums }), weight: 2, planets: [], houses, refs: [REF_AV] })
  } else if (met === 'partial') {
    f.push({ id: 'av-prosperity-partial', text: say.t('av.partial', 'Two of the three Ashtakavarga prosperity checks hold {nums}.', { nums }), weight: 0.5, planets: [], houses, refs: [REF_AV] })
  } else {
    f.push({ id: 'av-prosperity-failed', text: say.t('av.none', 'The Ashtakavarga prosperity rule does not hold {nums}.', { nums }), weight: -1, planets: [], houses, refs: [REF_AV] })
  }
  const gap = h(11) - h(12)
  if (gap >= 5) f.push({ id: 'av-income-over-expense', text: say.t('av.incomeOver', 'The 11th has {n} more bindus than the 12th: income outruns expense.', { n: gap }), weight: 1, planets: [], houses: [11, 12], refs: [REF_AV, src('vedaansh')] })
  else if (gap <= -5) f.push({ id: 'av-expense-over-income', text: say.t('av.expenseOver', 'The 12th has {n} more bindus than the 11th: expense outruns income.', { n: -gap }), weight: -1, planets: [], houses: [11, 12], refs: [REF_AV, src('vedaansh')] })

  let jupiter: AvMoney['jupiter']
  const ju = c.input.bav?.Ju
  if (ju?.length === 12) {
    jupiter = { second: ju[rashiOfHouse(c, 2) - 1], eleventh: ju[rashiOfHouse(c, 11) - 1] }
    for (const [house, b] of [[2, jupiter.second], [11, jupiter.eleventh]] as const) {
      if (b >= 5) f.push({ id: `ju-bav-${house}-high`, text: say.t('av.juHigh', 'Jupiter gives {b} of 8 bindus to the {o} sign: Jupiter’s transits there bring money.', { b, o: say.o(house) }), weight: 0.5, planets: ['Ju'], houses: [house], refs: [REF_AV, src('vedaansh')] })
      else if (b <= 2) f.push({ id: `ju-bav-${house}-low`, text: say.t('av.juLow', 'Jupiter gives only {b} of 8 bindus to the {o} sign.', { b, o: say.o(house) }), weight: -0.5, planets: ['Ju'], houses: [house], refs: [REF_AV, src('vedaansh')] })
    }
  }
  return {
    savByHouse,
    rule: { elevenOverTen, twelveUnderEleven, lagnaOverTwelve, met },
    jupiter,
    factors: f,
    band: bandOf(sumWeights(f), 2.5, 1, -0.5),
    refs: [REF_AV],
  }
}
