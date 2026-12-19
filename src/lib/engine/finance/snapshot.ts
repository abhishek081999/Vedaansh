// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/snapshot.ts
//  The six wealth scores on top of the dashboard. Each score is the
//  sum of cited factors from the other modules, scaled by how much
//  that module bears on the question. The scaling is ours (Vedaansh
//  weighting); every factor underneath keeps its own source.
//
//  Bands, never percentages, and every score lists what pulls it
//  down as well as what lifts it.
// ─────────────────────────────────────────────────────────────

import type { MoneyHouse } from '@/lib/engine/finance/bhava'
import type { HoraAnalysis } from '@/lib/engine/finance/hora'
import type { D11Analysis } from '@/lib/engine/finance/rudramsha'
import type { WealthLagnas } from '@/lib/engine/finance/lagnas'
import type { JaiminiMoney } from '@/lib/engine/finance/jaimini'
import type { AvMoney } from '@/lib/engine/finance/ashtakavarga'
import type { KpMoney } from '@/lib/engine/finance/kp'
import type { WealthYoga, WealthYogaId } from '@/lib/engine/finance/yogas'
import { src } from '@/lib/engine/finance/sources'
import { SAY_EN, type Say } from '@/lib/engine/finance/say'
import { bandOf, sumWeights, type Band, type Factor } from '@/lib/engine/finance/types'

export type ScoreId = 'earning' | 'saving' | 'gains' | 'speculation' | 'protection' | 'inheritance'

export const SCORE_IDS: ScoreId[] = ['earning', 'saving', 'gains', 'speculation', 'protection', 'inheritance']

/** Where a factor came from, for the "why" chips. */
export type FactorFrom =
  | `house-${number}` | 'hora' | 'd11' | 'yoga' | 'indu-lagna' | 'hora-lagna' | 'shree-lagna'
  | 'jaimini' | 'ashtakavarga' | 'kp'

export interface SnapshotFactor extends Factor {
  from: FactorFrom
}

export interface SnapshotScore {
  id: ScoreId
  label: string
  band: Band
  score: number
  headline: string
  /** Strongest lifts and drags, three each. */
  up: SnapshotFactor[]
  down: SnapshotFactor[]
  factors: SnapshotFactor[]
}

export interface SnapshotInput {
  houses: MoneyHouse[]
  hora: HoraAnalysis
  d11: D11Analysis
  yogas: WealthYoga[]
  lagnas: WealthLagnas | null
  jaimini: JaiminiMoney | null
  av: AvMoney | null
  kp: KpMoney | null
}

const LABEL: Record<ScoreId, string> = {
  earning: 'Earning power',
  saving: 'Saving',
  gains: 'Gains',
  speculation: 'Speculation',
  protection: 'Debt and loss',
  inheritance: 'Inheritance and sudden money',
}

const HEADLINE: Record<ScoreId, Record<Band, string>> = {
  earning: {
    strong: 'Earning power is strong: work pays well.',
    supportive: 'Earning power is good and grows with effort.',
    mixed: 'Earnings come, but unevenly.',
    weak: 'Earning takes more effort than it returns.',
  },
  saving: {
    strong: 'Money is held and grows.',
    supportive: 'Saving comes fairly easily.',
    mixed: 'Saving needs discipline.',
    weak: 'Money slips away; saving is the work.',
  },
  gains: {
    strong: 'Gains are strong and come from many sides.',
    supportive: 'Gains are steady.',
    mixed: 'Gains come and go.',
    weak: 'Gains are slow; build them on effort, not chance.',
  },
  speculation: {
    strong: 'The chart supports calculated risk.',
    supportive: 'Some measured risk is supported.',
    mixed: 'Speculation gives and takes; keep it small.',
    weak: 'The chart warns against speculation.',
  },
  protection: {
    strong: 'Well protected from debt and loss.',
    supportive: 'Losses are limited.',
    mixed: 'Watch debt and unplanned expense.',
    weak: 'Prone to debt and loss; guard money carefully.',
  },
  inheritance: {
    strong: 'Family money, inheritance or sudden gains are indicated.',
    supportive: 'Some help from family or unearned money.',
    mixed: 'Little to expect from inheritance; mixed sudden events.',
    weak: 'Do not count on inheritance; sudden events tend to cost.',
  },
}

/** Yoga contributions, by score: [present, weak]. Cancelled yogas count 0. */
const YOGA_WEIGHT: Partial<Record<ScoreId, Partial<Record<WealthYogaId, [number, number]>>>> = {
  earning: { dhana: [2, 1], lakshmi: [2, 1], sunapha: [1, 0.5], durudhura: [1, 0.5], chandraMangala: [1, 0.5], mahabhagya: [2, 1] },
  saving: { vasumati: [2, 1], anapha: [1, 0.5], durudhura: [0.5, 0.25], lakshmi: [1, 0.5] },
  gains: { dhana: [1.5, 0.5], adhi: [1.5, 0.5], vasumati: [1, 0.5] },
  protection: { kemadruma: [-2, -1], shakata: [-1.5, -0.75], daridra: [-2, -1], adhi: [1, 0.5], vasumati: [1, 0.5] },
}

/**
 * Band thresholds per score: [strong, supportive, mixed]. Set on 600 random
 * charts (1945–2012, eight cities) so each score lands near 15% strong,
 * 35% supportive, 35% mixed and 15% weak. Scores that collect many small
 * positives (gains, earning) need a higher bar. Protection mostly collects
 * drains: no drain found at all (score 0) is supportive, strong needs a
 * protective yoga (Adhi, Vasumati) on top, and two serious drains (e.g.
 * Daridra with a fallen 11th lord, −4) are weak.
 */
const THRESHOLDS: Record<ScoreId, [number, number, number]> = {
  earning: [8, 5.5, 3],
  saving: [6, 3.5, 0.5],
  gains: [9.5, 6.5, 3.5],
  speculation: [3.5, 1.5, -1],
  protection: [0.5, -1.5, -4],
  inheritance: [3.5, 2, 0],
}

const scale = (fs: readonly Factor[], m: number, from: FactorFrom): SnapshotFactor[] =>
  fs.filter(f => f.weight !== 0).map(f => ({ ...f, weight: Math.round(f.weight * m * 100) / 100, from }))

const pick = (fs: readonly Factor[], ids: (id: string) => boolean) => fs.filter(f => ids(f.id))

export function buildSnapshot(x: SnapshotInput, say: Say = SAY_EN): SnapshotScore[] {
  const house = (n: number) => x.houses.find(h => h.house === n)!
  const hf = (n: number, m: number) => scale(house(n).factors, m, `house-${n}`)
  const lagna = (id: 'IL' | 'HL' | 'SL') => x.lagnas?.lagnas.find(l => l.id === id)
  const lf = (id: 'IL' | 'HL' | 'SL', m: number) => {
    const l = lagna(id)
    return l ? scale(l.factors, m, id === 'IL' ? 'indu-lagna' : id === 'HL' ? 'hora-lagna' : 'shree-lagna') : []
  }
  const jf = (prefix: string[], m: number) => x.jaimini ? scale(pick(x.jaimini.factors, id => prefix.some(p => id.startsWith(p))), m, 'jaimini') : []
  const af = (prefix: string[], m: number) => x.av ? scale(pick(x.av.factors, id => prefix.some(p => id.startsWith(p))), m, 'ashtakavarga') : []
  const kf = (prefix: string[], m: number) => x.kp ? scale(pick(x.kp.factors, id => prefix.some(p => id.startsWith(p))), m, 'kp') : []

  function yogaFactors(score: ScoreId): SnapshotFactor[] {
    const table = YOGA_WEIGHT[score] ?? {}
    const out: SnapshotFactor[] = []
    for (const y of x.yogas) {
      const w = table[y.id]
      if (!w || y.status === 'cancelled') continue
      out.push({
        id: `yoga-${y.id}`,
        text: y.status === 'weak'
          ? say.t('snap.yogaWeak', '{name} (weak): {meaning}', { name: y.name, meaning: y.meaning })
          : say.t('snap.yoga', '{name}: {meaning}', { name: y.name, meaning: y.meaning }),
        weight: y.status === 'weak' ? w[1] : w[0],
        planets: y.planets, houses: y.houses, refs: y.refs, from: 'yoga',
      })
    }
    return out
  }

  // KP speculation is weight 0 in kp.ts (it must not move income); score it here.
  const kpSpeculation: SnapshotFactor[] = []
  const s5 = x.kp?.cusps.find(r => r.house === 5)
  if (s5 && s5.verdict !== 'neutral') {
    const w = { promised: 2, mixed: 0, denied: -2, neutral: 0 }[s5.verdict]
    if (w) kpSpeculation.push({
      id: `kp-5-${s5.verdict}`,
      text: s5.verdict === 'promised'
        ? say.t('snap.kp5Good', 'KP: the 5th cusp sub-lord signifies {houses}, favouring speculation.', { houses: s5.signifies.join(', ') })
        : say.t('snap.kp5Bad', 'KP: the 5th cusp sub-lord signifies {houses}, warning against speculation.', { houses: s5.signifies.join(', ') }),
      weight: w, planets: [s5.subLord], houses: [5], refs: [src('kp', 'Finance and speculation')], from: 'kp',
    })
  }

  const sets: Record<ScoreId, SnapshotFactor[]> = {
    earning: [
      ...hf(10, 0.5), ...hf(11, 0.3), ...scale(x.hora.factors, 0.5, 'hora'), ...lf('HL', 0.5),
      ...yogaFactors('earning'),
    ],
    saving: [
      ...hf(2, 0.6), ...hf(4, 0.3), ...lf('IL', 0.5), ...lf('SL', 0.3),
      ...af(['av-'], 0.5), ...jf(['al2-'], 1), ...kf(['kp-2-'], 1),
      ...yogaFactors('saving'),
    ],
    gains: [
      ...hf(11, 0.6), ...scale(x.d11.factors, 0.6, 'd11'), ...kf(['kp-11-'], 1),
      ...jf(['al11-', 'a11-', 'argala-11th'], 1), ...af(['av-income', 'ju-bav-11'], 1),
      ...yogaFactors('gains'),
    ],
    speculation: [
      ...hf(5, 0.6), ...hf(8, 0.2), ...kpSpeculation,
    ],
    protection: [
      ...pick(house(2).factors, id => id === 'lord-in-dusthana').map(f => ({ ...f, from: 'house-2' as const })),
      ...pick(house(11).factors, id => id === 'lord-in-dusthana').map(f => ({ ...f, from: 'house-11' as const })),
      ...jf(['al12-', 'a12-'], 1), ...af(['av-expense'], 1),
      ...kf(['kp-2-denied', 'kp-11-denied'], 0.5),
      ...yogaFactors('protection'),
    ],
    inheritance: [
      ...hf(8, 0.6), ...hf(2, 0.2), ...hf(4, 0.2),
    ],
  }

  return SCORE_IDS.map(id => {
    const factors = sets[id]
    const score = sumWeights(factors)
    const [strong, supportive, mixed] = THRESHOLDS[id]
    const band = bandOf(score, strong, supportive, mixed)
    const sorted = [...factors].sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
    return {
      id,
      label: say.t(`snap.label.${id}`, LABEL[id]),
      band,
      score,
      headline: say.t(`snap.head.${id}.${band}`, HEADLINE[id][band]),
      up: sorted.filter(f => f.weight > 0).slice(0, 3),
      down: sorted.filter(f => f.weight < 0).slice(0, 3),
      factors,
    }
  })
}
