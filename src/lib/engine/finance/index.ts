// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/index.ts
//  Finance & wealth desk — natal core (Phase 1 of
//  docs/plans/FINANCE_DASHBOARD.md): money houses, D2 Hora, D11,
//  and the wealth and poverty yogas. Pure; server-only reading.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput } from '@/types/astrology'
import { analyzeMoneyHouses, type MoneyHouse } from '@/lib/engine/finance/bhava'
import { analyzeHora, type HoraAnalysis } from '@/lib/engine/finance/hora'
import { buildFinanceChart, financeInputFromChart, type FinanceChartInput } from '@/lib/engine/finance/input'
import { analyzeRudramsha, type D11Analysis } from '@/lib/engine/finance/rudramsha'
import { detectWealthYogas, type WealthYoga } from '@/lib/engine/finance/yogas'

export interface FinanceCore {
  houses: MoneyHouse[]
  hora: HoraAnalysis
  d11: D11Analysis
  yogas: WealthYoga[]
}

export function analyzeFinanceCore(input: FinanceChartInput): FinanceCore {
  const c = buildFinanceChart(input)
  return {
    houses: analyzeMoneyHouses(c),
    hora: analyzeHora(c),
    d11: analyzeRudramsha(c),
    yogas: detectWealthYogas(c),
  }
}

export function analyzeFinanceCoreForChart(chart: ChartOutput): FinanceCore {
  return analyzeFinanceCore(financeInputFromChart(chart))
}

export type { MoneyHouse, HoraAnalysis, D11Analysis, WealthYoga, FinanceChartInput }
