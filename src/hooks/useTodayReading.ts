'use client'
// ─────────────────────────────────────────────────────────────
//  src/hooks/useTodayReading.ts
//  Loads live planet positions + the day's panchang for a location,
//  then runs the pure Today's Reading engine against the natal chart.
//  TanStack Query caches + dedupes the network calls; refreshes every
//  10 minutes while the tab is visible (Moon ~0.5°/hour).
// ─────────────────────────────────────────────────────────────

import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput } from '@/types/astrology'
import {
  buildTodayReading,
  type TodayPanchangInput,
  type TodayReading,
  type TodayTransitGraha,
} from '@/lib/engine/todayReading'
import { buildTodayPredictions, type TodayPredictions } from '@/lib/engine/todayPredictions'
import { buildTodayAdvanced, type TodayAdvanced } from '@/lib/engine/todayAdvanced'
import { buildTodayDasha, type TodayDasha } from '@/lib/engine/todayDasha'
import { apiFetch, ApiError } from '@/lib/query/api'

export interface TodayLocation {
  lat: number
  lng: number
  tz: string
  name: string
}

export interface TodayReadingState {
  reading: TodayReading | null
  /** House-by-house predictions (null when the chart lacks the data). */
  predictions: TodayPredictions | null
  /** Kakshya, Sudarshana and the personalised hora timeline. */
  advanced: TodayAdvanced | null
  /** Running dasha zoomed to today (all levels, finer periods, changes, lord transits). */
  dasha: TodayDasha | null
  /** Live sidereal positions used for the reading (for chart overlays). */
  transit: TodayTransitGraha[]
  loading: boolean
  error: string | null
  asOf: Date | null
  refresh: () => void
}

const REFRESH_MS = 10 * 60 * 1000

/** Calendar date (YYYY-MM-DD) of `d` in an IANA timezone. */
export function localDateIn(d: Date, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d)
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

function previousDay(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

type TodayNetwork = {
  grahas: TodayTransitGraha[]
  panchang: TodayPanchangInput
  now: Date
}

async function loadTodayNetwork(args: {
  lat: number
  lng: number
  tz: string
  ayanamsha: string
  nodeMode: string
}): Promise<TodayNetwork> {
  const { lat, lng, tz, ayanamsha, nodeMode } = args
  const now = new Date()
  const date = localDateIn(now, tz)

  const planetsUrl = `/api/transits/planets?${new URLSearchParams({
    date, at: now.toISOString(), ayanamsha, node: nodeMode,
  })}`
  const panchangUrl = (d: string) => `/api/panchang?${new URLSearchParams({
    date: d, lat: String(lat), lng: String(lng), tz, ayanamsha,
  })}`

  const [planets, pan] = await Promise.all([
    apiFetch<{ grahas: TodayTransitGraha[] }>(planetsUrl),
    apiFetch<{ data: TodayPanchangInput }>(panchangUrl(date)),
  ])

  // The Vedic day (vara, hora, choghadiya) turns over at sunrise, not midnight.
  let panchang = pan.data
  if (now.getTime() < Date.parse(panchang.sunrise)) {
    panchang = (await apiFetch<{ data: TodayPanchangInput }>(panchangUrl(previousDay(date)))).data
  }

  return { grahas: planets.grahas, panchang, now }
}

export function useTodayReading(chart: ChartOutput | null, location: TodayLocation): TodayReadingState {
  const { lang } = useLang()
  const { lat, lng, tz } = location
  const ayanamsha = chart?.meta.settings.ayanamsha ?? DEFAULT_AYANAMSHA
  const nodeMode = chart?.meta.settings.nodeMode ?? 'true'
  const natalKey = chart
    ? `${chart.meta.birthDate}|${chart.meta.birthTime}|${chart.meta.latitude}|${chart.meta.longitude}|${chart.meta.timezone}`
    : null

  const q = useQuery({
    queryKey: ['todayReading', natalKey, lat, lng, tz, ayanamsha, nodeMode] as const,
    queryFn: () => loadTodayNetwork({ lat, lng, tz, ayanamsha, nodeMode }),
    enabled: Boolean(chart && natalKey),
    staleTime: REFRESH_MS,
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: false,
  })

  const built = useMemo(() => {
    if (!chart || !q.data) {
      return {
        reading: null as TodayReading | null,
        predictions: null as TodayPredictions | null,
        advanced: null as TodayAdvanced | null,
        dasha: null as TodayDasha | null,
        transit: [] as TodayTransitGraha[],
        asOf: null as Date | null,
        buildError: null as string | null,
      }
    }
    const { grahas, panchang, now } = q.data
    const reading = buildTodayReading({ natal: chart, transit: grahas, panchang, now, lang })
    if (!reading) {
      return {
        reading: null,
        predictions: null,
        advanced: null,
        dasha: null,
        transit: grahas,
        asOf: now,
        buildError: lang === 'hi' ? 'इस कुंडली से आज का फल नहीं बन सका।' : 'Could not build today\'s reading from this chart.',
      }
    }
    const dayStart = Date.parse(panchang.sunrise)
    return {
      reading,
      predictions: buildTodayPredictions({ natal: chart, transit: grahas, reading, now, lang }),
      advanced: buildTodayAdvanced({ natal: chart, transit: grahas, panchang, reading, now, lang }),
      dasha: buildTodayDasha({
        natal: chart,
        reading,
        now,
        windowStart: Number.isFinite(dayStart) ? new Date(dayStart) : now,
        windowEnd: Number.isFinite(dayStart) ? new Date(dayStart + 24 * 3_600_000) : undefined,
        lang,
      }),
      transit: grahas,
      asOf: now,
      buildError: null,
    }
  }, [chart, q.data, lang])

  const networkError = q.error
    ? (q.error instanceof ApiError
      ? q.error.message
      : q.error instanceof Error
        ? q.error.message
        : (lang === 'hi' ? 'आज का फल लोड नहीं हो सका।' : 'Could not load today\'s reading.'))
    : null

  return {
    reading: built.reading,
    predictions: built.predictions,
    advanced: built.advanced,
    dasha: built.dasha,
    transit: built.transit,
    loading: q.isFetching && !q.data,
    error: built.buildError ?? networkError,
    asOf: built.asOf,
    refresh: () => { void q.refetch() },
  }
}
