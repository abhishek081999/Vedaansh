// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/kp.ts
//  Krishnamurti Paddhati: the cusp sub-lord decides whether a
//  house's matter is promised.
//
//  Money (KP Readers): 2, 6 and 11 are the houses of gain; 5, 8 and
//  12 of loss. The 2nd and 11th cusp sub-lords signifying 2/6/11
//  promise income; signifying 5/8/12 they show drains.
//  Speculation: the 5th cusp sub-lord signifying 2, 5 and 11 favours
//  it; 8 and 12 show loss.
//
//  Significations use the chart's four-level KP significators
//  (planet in the star of an occupant, occupant, planet in the star
//  of the lord, lord), cast in the chart's KP house system.
// ─────────────────────────────────────────────────────────────

import type { FGraha, FinanceChart, House } from '@/lib/engine/finance/input'
import { src, type SourceRef } from '@/lib/engine/finance/sources'
import { bandOf, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'

const REF_KP: SourceRef = src('kp', 'Finance and speculation')

export type KpVerdict = 'promised' | 'mixed' | 'denied' | 'neutral'

export interface KpCusp {
  house: House
  signLord: FGraha
  starLord: FGraha
  subLord: FGraha
  /** Houses the sub-lord signifies. */
  signifies: number[]
  favourable: number[]
  adverse: number[]
  verdict: KpVerdict
}

export interface KpMoney {
  /** Cusps 2, 5, 6, 8, 11, 12, for the table. */
  cusps: KpCusp[]
  income: KpVerdict
  speculation: KpVerdict
  factors: Factor[]
  band: Band
  refs: SourceRef[]
}

const MONEY_GOOD = [2, 6, 11]
const MONEY_BAD = [5, 8, 12]
const SPEC_GOOD = [2, 5, 11]
const SPEC_BAD = [8, 12]

function verdictOf(fav: number[], adv: number[]): KpVerdict {
  if (fav.length && !adv.length) return 'promised'
  if (fav.length && adv.length) return 'mixed'
  if (adv.length) return 'denied'
  return 'neutral'
}

export function analyzeKpMoney(c: FinanceChart): KpMoney | null {
  const kp = c.input.kp
  if (!kp) return null
  const cusp = (h: number) => kp.cusps.find(x => x.house === h)
  const rows: KpCusp[] = []
  for (const h of [2, 5, 6, 8, 11, 12] as House[]) {
    const cu = cusp(h)
    if (!cu) continue
    const signifies = [...new Set(kp.planetSignificators[cu.subLord] ?? [])].sort((a, b) => a - b)
    const [good, bad] = h === 5 ? [SPEC_GOOD, SPEC_BAD] : [MONEY_GOOD, MONEY_BAD]
    const favourable = signifies.filter(x => good.includes(x))
    const adverse = signifies.filter(x => bad.includes(x))
    rows.push({ house: h, signLord: cu.signLord, starLord: cu.starLord, subLord: cu.subLord, signifies, favourable, adverse, verdict: verdictOf(favourable, adverse) })
  }
  const by = (h: number) => rows.find(r => r.house === h)
  const f: Factor[] = []
  const WEIGHT: Record<KpVerdict, number> = { promised: 2, mixed: 0.5, denied: -2, neutral: 0 }
  const VERDICT: Record<KpVerdict, string> = {
    promised: 'promises it',
    mixed: 'gives and takes',
    denied: 'shows drains, not gains',
    neutral: 'is silent on it',
  }
  const say = c.say
  const text = (r: KpCusp, topic: string) => say.t('kp.cusp', 'The {o} cusp sub-lord {p} signifies {houses}: for {topic} it {verdict}.', {
    o: say.o(r.house), p: say.g(r.subLord),
    houses: r.signifies.join(', ') || say.t('kp.noHouse', 'no house'),
    topic: say.t(`kp.topic.${topic}`, topic),
    verdict: say.t(`kp.verdict.${r.verdict}`, VERDICT[r.verdict]),
  })
  for (const [h, scale, topic] of [[11, 1, 'gains'], [2, 0.75, 'savings']] as const) {
    const r = by(h)
    if (!r) continue
    f.push({
      id: `kp-${h}-${r.verdict}`,
      text: text(r, topic),
      weight: WEIGHT[r.verdict] * scale,
      planets: [r.subLord], houses: [h], refs: [REF_KP],
    })
  }
  const income = by(11)?.verdict ?? 'neutral'
  const speculation = by(5)?.verdict ?? 'neutral'
  const s5 = by(5)
  if (s5) {
    f.push({
      id: `kp-5-${s5.verdict}`,
      text: text(s5, 'speculation'),
      // Speculation is its own score; it does not move the income band.
      weight: 0,
      planets: [s5.subLord], houses: [5], refs: [REF_KP],
    })
  }
  return {
    cusps: rows,
    income,
    speculation,
    factors: f,
    band: bandOf(sumWeights(f), 3, 1, -1),
    refs: [REF_KP],
  }
}
