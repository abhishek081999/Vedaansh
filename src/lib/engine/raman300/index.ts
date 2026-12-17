// ─────────────────────────────────────────────────────────────
//  src/lib/engine/raman300/index.ts
//  B. V. Raman, "Three Hundred Important Combinations": checks all 300
//  against a chart. Pure: positions in, a list of findings out.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput } from '@/types/astrology'
import type { EngineLang } from '@/lib/engine/lang'
import { NINE, SEVEN, buildCtx, type RGraha, type RamanChart } from './context'
import { CATALOG, GROUP_LABEL, type RamanEntry, type RamanGroup, type RamanNature } from './catalog'
import { RULES } from './rules'
import { MEANING_A } from './meaningA'
import { MEANING_B } from './meaningB'
import { MEANING_C } from './meaningC'

/** A fuller meaning for each combination: [EN, HI]. */
export const MEANING: Record<number, readonly [string, string]> = { ...MEANING_A, ...MEANING_B, ...MEANING_C }

export type { RamanChart, RamanPos, RGraha } from './context'
export { CATALOG, GROUP_LABEL } from './catalog'
export type { RamanEntry, RamanGroup, RamanNature } from './catalog'
export { RULES } from './rules'

export type RamanStatus = 'present' | 'absent' | 'unknown'

export interface RamanFinding {
  no: number
  id: string
  name: string
  group: RamanGroup
  groupLabel: string
  nature: RamanNature
  status: RamanStatus
  /** Planets that form the combination (when present). */
  planets: RGraha[]
  rule: string
  effect: string
  /** What the combination does, in a few sentences. */
  meaning: string
}

export interface RamanReading {
  findings: RamanFinding[]
  present: number
  unknown: number
}

/** Runs one combination. Any error in a rule counts as absent, never a crash. */
function check(entry: RamanEntry, ctx: ReturnType<typeof buildCtx>): { status: RamanStatus; planets: RGraha[] } {
  const rule = RULES[entry.no]
  if (!rule) return { status: 'unknown', planets: [] }
  try {
    const r = rule(ctx)
    if (r === null) return { status: 'unknown', planets: [] }
    if (r === false) return { status: 'absent', planets: [] }
    return { status: 'present', planets: r }
  } catch {
    return { status: 'absent', planets: [] }
  }
}

export function readRaman300(chart: RamanChart, lang: EngineLang = 'en'): RamanReading {
  const missing = NINE.filter(id => !chart.grahas.some(g => g.id === id))
  if (missing.some(id => SEVEN.includes(id))) throw new Error(`raman300: chart lacks ${missing.join(', ')}`)
  const ctx = buildCtx(chart)
  const hi = lang === 'hi'
  const findings = CATALOG.map((e): RamanFinding => {
    const { status, planets } = check(e, ctx)
    return {
      no: e.no,
      id: e.id,
      name: hi ? e.nameHi : e.name,
      group: e.group,
      groupLabel: GROUP_LABEL[e.group][hi ? 'hi' : 'en'],
      nature: e.nature,
      status,
      planets,
      rule: hi ? e.ruleHi : e.rule,
      effect: hi ? e.effectHi : e.effect,
      meaning: MEANING[e.no]?.[hi ? 1 : 0] ?? '',
    }
  })
  return {
    findings,
    present: findings.filter(f => f.status === 'present').length,
    unknown: findings.filter(f => f.status === 'unknown').length,
  }
}

/** Builds the engine input from a calculated chart. */
export function ramanChartFromOutput(chart: Pick<ChartOutput, 'grahas' | 'lagnas' | 'meta' | 'upagrahas' | 'shadbala'>): RamanChart {
  const shadbala: RamanChart['shadbala'] = {}
  for (const id of SEVEN) {
    const p = chart.shadbala?.planets?.[id]
    if (p && Number.isFinite(p.ratio)) shadbala[id] = { ratio: p.ratio, kalaBala: p.kalaBala }
  }
  const mandi = chart.upagrahas?.Maandi ?? chart.upagrahas?.Gulika
  return {
    ascLon: chart.lagnas.ascDegree,
    grahas: chart.grahas
      .filter((g): g is typeof g & { id: RGraha } => (NINE as readonly string[]).includes(g.id))
      .map(g => ({ id: g.id, lon: g.lonSidereal, isRetro: g.isRetro, isCombust: g.isCombust })),
    gender: chart.meta?.gender,
    mandiLon: mandi?.lonSidereal,
    shadbala: Object.keys(shadbala).length ? shadbala : undefined,
  }
}
