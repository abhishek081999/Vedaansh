// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/util.ts
//  Small chart helpers shared by the Remedy Workbench modules.
//  Pure. Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, GrahaData } from '@/types/astrology'
import type { EngineLang } from '@/lib/engine/lang'
import type { Bi, RemedyGraha } from '@/lib/engine/remedyWorkbench/knowledge'

export type GateStatus = 'pass' | 'warn' | 'fail' | 'info'

export const wrap = (n: number) => ((((n - 1) % 12) + 12) % 12) + 1
export const houseOf = (rashi: number, asc: number) => wrap(rashi - asc + 1)
export const DUSTHANA = new Set([6, 8, 12])
export const OWNISH = new Set(['own', 'moolatrikona', 'exalted'])
export const NODES = new Set(['Ra', 'Ke'])
export const BENEFICS = new Set(['Ju', 'Ve', 'Me', 'Mo'])
export const MALEFICS = new Set(['Sa', 'Ma', 'Ra', 'Ke', 'Su'])

/**
 * Parashari graha drishti, counted inclusively from the planet's sign.
 * Rahu and Ketu take only the 7th, as taught in class (the 5/9 aspects some books give them are not used).
 */
export const ASPECTS: Partial<Record<string, number[]>> = { Ma: [4, 7, 8], Ju: [5, 7, 9], Sa: [3, 7, 10] }
export const aspectsSign = (id: string, from: number, to: number) => from !== to && (ASPECTS[id] ?? [7]).includes(wrap(to - from + 1))

export function toDate(v: unknown): Date | null {
  if (v instanceof Date) return v
  if (typeof v === 'string' || typeof v === 'number') {
    const d = new Date(v)
    return Number.isNaN(d.getTime()) ? null : d
  }
  return null
}

export const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : '')

export function currentNode(nodes: DashaNode[] | undefined, now: Date): DashaNode | null {
  if (!nodes) return null
  for (const n of nodes) {
    const s = toDate(n.start), e = toDate(n.end)
    if (s && e && s <= now && now < e) return n
  }
  return null
}

export const ORD = (n: number, hi: boolean) => (hi ? `${n}वां` : `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`)

export const PLANET_NAME: Record<string, string> = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn', Ra: 'Rahu', Ke: 'Ketu',
}

/** What the workbench modules need to read one chart. Built once in diagnose.ts. */
export interface ChartCtx {
  chart: ChartOutput
  lang: EngineLang
  hi: boolean
  now: Date
  t: (x: Bi) => string
  asc: number
  grahas: Map<RemedyGraha, GrahaData>
  gName: (id: string) => string
  signName: (r: number) => string
  nakName: (i: number) => string
  house: (id: RemedyGraha) => number
  lordOf: (h: number) => RemedyGraha
  signOfHouse: (h: number) => number
  occupants: (h: number) => RemedyGraha[]
  ratio: (id: RemedyGraha) => number | undefined
  md: DashaNode | null
  ad: DashaNode | null
  vim: DashaNode[]
}
