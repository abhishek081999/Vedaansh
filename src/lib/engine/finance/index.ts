// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/index.ts
//  Finance & wealth desk (docs/plans/FINANCE_DASHBOARD.md).
//  Phase 1: money houses, D2 Hora, D11, wealth and poverty yogas.
//  Phase 2: wealth lagnas, Jaimini, Ashtakavarga, KP, the snapshot.
//  Phase 3: dasha money timeline, money windows, the Varshaphal year.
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
import { buildMoneyTimeline, type MoneyDashas, type MoneyTimeline } from '@/lib/engine/finance/timeline'
import { scanMoneyWindows, type EclipseEvent, type MoneyWindows } from '@/lib/engine/finance/windows'
import { analyzeMoneyYear, type MoneyYear } from '@/lib/engine/finance/varsha'
import type { SkySample } from '@/lib/engine/finance/sky'
import type { EngineLang } from '@/lib/engine/lang'
import { whereIn } from '@/lib/engine/finance/say'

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
  /** Phase 3 — null when no dashas were given. */
  timeline: MoneyTimeline | null
  /** Null when no sky samples were given. */
  windows: MoneyWindows | null
  /** Null when no annual chart was given. */
  year: MoneyYear | null
}

export interface FinanceOptions {
  now?: Date
  /** Years of dasha periods to score (default 20). */
  years?: number
  dashas?: MoneyDashas
  /** Monthly slow-planet samples (sky.ts) for the money windows. */
  sky?: readonly SkySample[]
  eclipses?: readonly EclipseEvent[]
  /** This year's Varshaphal chart (with chart.varshaphal set). */
  annual?: ChartOutput | null
  /** Language of the text (default 'en'). Ids and numbers stay English. */
  lang?: EngineLang
}

/** Source chapter names in the reader's language; the shared ref objects are never changed. */
function localizeRefs<T>(x: T, lang: EngineLang): T {
  if (lang === 'en') return x
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk)
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>
      if (typeof o.source === 'string' && Object.keys(o).every(k => k === 'source' || k === 'where')) {
        return o.where ? { ...o, where: whereIn(lang, o.where as string) } : o
      }
      return Object.fromEntries(Object.entries(o).map(([k, val]) => [k, walk(val)]))
    }
    return v
  }
  return walk(x) as T
}

function coreOf(c: FinanceChart): FinanceCore {
  return {
    houses: analyzeMoneyHouses(c),
    hora: analyzeHora(c),
    d11: analyzeRudramsha(c),
    yogas: detectWealthYogas(c),
  }
}

export function analyzeFinanceCore(input: FinanceChartInput, lang: EngineLang = 'en'): FinanceCore {
  return localizeRefs(coreOf(buildFinanceChart(input, lang)), lang)
}

export function analyzeFinanceCoreForChart(chart: ChartOutput, lang: EngineLang = 'en'): FinanceCore {
  return analyzeFinanceCore(financeInputFromChart(chart), lang)
}

export function analyzeFinance(input: FinanceChartInput, opts: FinanceOptions = {}): FinanceAnalysis {
  const lang = opts.lang ?? 'en'
  const c = buildFinanceChart(input, lang)
  const core = coreOf(c)
  const lagnas = analyzeWealthLagnas(c)
  const jaimini = analyzeJaiminiMoney(c)
  const av = analyzeAvMoney(c)
  const kp = analyzeKpMoney(c)
  const now = opts.now ?? new Date()
  const timeline = opts.dashas?.vimshottari?.length
    ? buildMoneyTimeline(c, core.yogas, lagnas, opts.dashas, { now, years: opts.years })
    : null
  const windows = opts.sky?.length ? scanMoneyWindows(c, opts.sky, { timeline, eclipses: opts.eclipses }) : null
  const year = opts.annual ? analyzeMoneyYear(opts.annual, lang) : null
  return localizeRefs({
    ...core, lagnas, jaimini, av, kp,
    snapshot: buildSnapshot({ ...core, lagnas, jaimini, av, kp }, c.say),
    timeline, windows, year,
  }, lang)
}

/** The chart's own Vimshottari, Yogini and Chara dashas are used unless opts.dashas is given. */
export function analyzeFinanceForChart(chart: ChartOutput, opts: FinanceOptions = {}): FinanceAnalysis {
  const dashas = opts.dashas ?? { vimshottari: chart.dashas?.vimshottari, yogini: chart.dashas?.yogini, chara: chart.dashas?.chara }
  return analyzeFinance(financeInputFromChart(chart), { ...opts, dashas })
}

export type {
  MoneyHouse, HoraAnalysis, D11Analysis, WealthYoga, FinanceChartInput,
  WealthLagnas, JaiminiMoney, AvMoney, KpMoney, SnapshotScore,
  MoneyTimeline, MoneyWindows, MoneyYear, MoneyDashas, EclipseEvent, SkySample,
}
