// ─────────────────────────────────────────────────────────────
//  src/lib/readings/finance.ts
//  Finance & wealth reading, as sent by POST /api/readings/finance.
//
//  Gold+: the whole analysis — snapshot with its factors, yogas with how
//  they formed and broke, money houses, D2 Hora, D11, wealth lagnas,
//  Jaimini, Ashtakavarga, KP, the dasha money timeline, 24 months of
//  money windows and this year's Varshaphal.
//  Free: the chart data (D11 positions, house lords, Hora split), the six
//  snapshot bands and headlines without the "why", yoga names and status,
//  and the running period as a one-liner. Every other panel is null.
//  Market sky: Gold+ gets the 30-day calendar, lunations and events;
//  Free gets today's headline and the commodity-group bands.
// ─────────────────────────────────────────────────────────────

import {
  analyzeFinanceForChart,
  type D11Analysis,
  type FinanceAnalysis,
  type FinanceOptions,
  type HoraAnalysis,
  type MoneyHouse,
  type SnapshotScore,
  type WealthYoga,
} from '@/lib/engine/finance'
import { analyzeMarketSky, type MarketSky } from '@/lib/engine/finance/market'
import { buildFinanceRemedies, type FinanceRemedies } from '@/lib/engine/finance/remedies'
import type { MarketSkyInput } from '@/lib/engine/finance/marketSky'
import type { Band } from '@/lib/engine/finance/types'
import type { EngineLang } from '@/lib/engine/lang'
import type { ChartOutput, GrahaId, UserPlan } from '@/types/astrology'

export interface FinanceCurrentPeriod {
  md: GrahaId
  ad: GrahaId
  start: string
  end: string
  band: Band
}

export type FinanceReading = Omit<FinanceAnalysis, 'lagnas' | 'jaimini' | 'av' | 'kp' | 'timeline' | 'windows' | 'year'> & {
  full: boolean
  lagnas: FinanceAnalysis['lagnas']
  jaimini: FinanceAnalysis['jaimini']
  av: FinanceAnalysis['av']
  kp: FinanceAnalysis['kp']
  timeline: FinanceAnalysis['timeline']
  windows: FinanceAnalysis['windows']
  year: FinanceAnalysis['year']
  /** Running Vimshottari period, for the one-line Free hook and the page header. */
  current: FinanceCurrentPeriod | null
  /** Market sky for the next 30 days (the same for every reader). Free: today's headline and group bands. */
  market: MarketSky | null
  /** Gold+: planets to strengthen for money and muhurta ranges for the peak windows. */
  remedies: FinanceRemedies | null
}

function currentOf(a: FinanceAnalysis): FinanceCurrentPeriod | null {
  const p = a.timeline?.current
  return p ? { md: p.md, ad: p.ad, start: p.start, end: p.end, band: p.band } : null
}

/** Free snapshot: band, score and headline; no lifts, drags or factors. */
function teaserSnapshot(s: SnapshotScore): SnapshotScore {
  return { ...s, up: [], down: [], factors: [] }
}

/** Free yoga: name, status, planets and houses (for the chart); no text. */
function teaserYoga(y: WealthYoga): WealthYoga {
  return { ...y, meaning: '', formedBy: [], weakenedBy: [], cancelledBy: [], links: undefined }
}

function teaserHouse(h: MoneyHouse): MoneyHouse {
  return { ...h, factors: [] }
}

function teaserHora(h: HoraAnalysis): HoraAnalysis {
  return { ...h, factors: [] }
}

function teaserD11(d: D11Analysis): D11Analysis {
  return { ...d, factors: [] }
}

export function buildFinanceReading(
  chart: ChartOutput,
  ctx: { plan: UserPlan; now: Date; lang?: EngineLang; market?: MarketSkyInput } & Pick<FinanceOptions, 'sky' | 'eclipses' | 'annual'>,
): FinanceReading {
  const { plan, now } = ctx
  const lang = ctx.lang ?? 'en'
  const market = ctx.market ? analyzeMarketSky(ctx.market, { lang, full: plan !== 'free' }) : null
  if (plan !== 'free') {
    const a = analyzeFinanceForChart(chart, { now, lang, sky: ctx.sky, eclipses: ctx.eclipses, annual: ctx.annual })
    const remedies = buildFinanceRemedies({ houses: a.houses, grahas: chart.grahas, current: a.timeline?.current ?? null, windows: a.windows, now }, lang)
    return { ...a, full: true, current: currentOf(a), market, remedies }
  }

  // Free: no sky, eclipses or annual chart; the timeline is built only for the current period.
  const a = analyzeFinanceForChart(chart, { now, lang, years: 1 })
  return {
    full: false,
    houses: a.houses.map(teaserHouse),
    hora: teaserHora(a.hora),
    d11: teaserD11(a.d11),
    yogas: a.yogas.map(teaserYoga),
    snapshot: a.snapshot.map(teaserSnapshot),
    lagnas: null,
    jaimini: null,
    av: null,
    kp: null,
    timeline: null,
    windows: null,
    year: null,
    current: currentOf(a),
    market,
    remedies: null,
  }
}
