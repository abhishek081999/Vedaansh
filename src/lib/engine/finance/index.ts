// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/index.ts
//  Finance & wealth desk (docs/plans/FINANCE_DASHBOARD.md).
//  Phase 1: money houses, D2 Hora, D11, wealth and poverty yogas.
//  Phase 2: wealth lagnas, Jaimini, Ashtakavarga, KP, the snapshot.
//  Pure; server-only reading.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput } from '@/types/astrology'
import { analyzeMoneyHouses, type MoneyHouse } from '@/lib/engine/finance/bhava'
import { analyzeHora, type HoraAnalysis } from '@/lib/engine/finance/hora'
import { buildFinanceChart, financeInputFromChart, type FinanceChart, type FinanceChartInput } from '@/lib/engine/finance/input'
import { analyzeRudramsha, type D11Analysis } from '@/lib/engine/finance/rudramsha'
import { detectWealthYogas, type WealthYoga } from '@/lib/engine/finance/yogas'
import { analyzeWealthLagnas, type WealthLagnas } from '@/lib/engine/finance/lagnas'
import { analyzeJaiminiMoney, type JaiminiMoney } from '@/lib/engine/finance/jaimini'
import { analyzeAvMoney, type AvMoney } from '@/lib/engine/finance/ashtakavarga'
import { analyzeKpMoney, type KpMoney } from '@/lib/engine/finance/kp'
import { buildSnapshot, type SnapshotScore } from '@/lib/engine/finance/snapshot'

export interface FinanceCore {
  houses: MoneyHouse[]
  hora: HoraAnalysis
  d11: D11Analysis
  yogas: WealthYoga[]
}

export interface FinanceAnalysis extends FinanceCore {
  /** Null when the chart lacks the data (older saved charts). */
  lagnas: WealthLagnas | null
  jaimini: JaiminiMoney | null
  av: AvMoney | null
  kp: KpMoney | null
  snapshot: SnapshotScore[]
}

function coreOf(c: FinanceChart): FinanceCore {
  return {
    houses: analyzeMoneyHouses(c),
    hora: analyzeHora(c),
    d11: analyzeRudramsha(c),
    yogas: detectWealthYogas(c),
  }
}

export function analyzeFinanceCore(input: FinanceChartInput): FinanceCore {
  return coreOf(buildFinanceChart(input))
}

export function analyzeFinanceCoreForChart(chart: ChartOutput): FinanceCore {
  return analyzeFinanceCore(financeInputFromChart(chart))
}

export function analyzeFinance(input: FinanceChartInput): FinanceAnalysis {
  const c = buildFinanceChart(input)
  const core = coreOf(c)
  const lagnas = analyzeWealthLagnas(c)
  const jaimini = analyzeJaiminiMoney(c)
  const av = analyzeAvMoney(c)
  const kp = analyzeKpMoney(c)
  return { ...core, lagnas, jaimini, av, kp, snapshot: buildSnapshot({ ...core, lagnas, jaimini, av, kp }) }
}

export function analyzeFinanceForChart(chart: ChartOutput): FinanceAnalysis {
  return analyzeFinance(financeInputFromChart(chart))
}

export type {
  MoneyHouse, HoraAnalysis, D11Analysis, WealthYoga, FinanceChartInput,
  WealthLagnas, JaiminiMoney, AvMoney, KpMoney, SnapshotScore,
}
