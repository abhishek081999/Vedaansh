// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/types.ts
//  Shared shapes for the finance desk. Every finding carries the
//  planets and houses it is about (for chart highlights) and the
//  texts it comes from.
// ─────────────────────────────────────────────────────────────

import type { FGraha, House } from '@/lib/engine/finance/input'
import type { SourceRef } from '@/lib/engine/finance/sources'

/** Never a percentage: the classics do not support that precision. */
export type Band = 'strong' | 'supportive' | 'mixed' | 'weak'

export interface Factor {
  /** Stable id, e.g. `lord-in-kendra`. Compare on this, never on text. */
  id: string
  text: string
  /** Positive helps wealth, negative hurts. Vedaansh weighting. */
  weight: number
  planets: FGraha[]
  houses: House[]
  refs: SourceRef[]
}

export function bandOf(score: number, strong: number, supportive: number, mixed: number): Band {
  if (score >= strong) return 'strong'
  if (score >= supportive) return 'supportive'
  if (score > mixed) return 'mixed'
  return 'weak'
}

export const sumWeights = (fs: readonly Factor[]) => Math.round(fs.reduce((s, f) => s + f.weight, 0) * 100) / 100

export const GRAHA_EN: Record<FGraha, string> = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn', Ra: 'Rahu', Ke: 'Ketu',
}

export const ord = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`
