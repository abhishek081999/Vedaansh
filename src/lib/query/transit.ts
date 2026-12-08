'use client'
// Shared TanStack access to transit APIs (/api/transits/planets, /api/transit/*).

import { useCallback, useState } from 'react'
import { keepPreviousData, useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import type { GrahaData } from '@/types/astrology'

export type TransitPlanetsInput = {
  date: string
  at?: string
  ayanamsha?: string
  node?: string
  lat?: number
  lng?: number
  tz?: string
}

export const transitKeys = {
  all: ['transit'] as const,
  planets: (i: TransitPlanetsInput) =>
    [...transitKeys.all, 'planets', i.date, i.at ?? '', i.ayanamsha ?? '', i.node ?? '', i.lat ?? '', i.lng ?? '', i.tz ?? ''] as const,
  path: (path: string, qs: string) => [...transitKeys.all, path, qs] as const,
}

export function transitPlanetsUrl(i: TransitPlanetsInput): string {
  const q = new URLSearchParams({ date: i.date })
  if (i.at) q.set('at', i.at)
  if (i.ayanamsha) q.set('ayanamsha', i.ayanamsha)
  if (i.node) q.set('node', i.node)
  if (i.lat != null) q.set('lat', String(i.lat))
  if (i.lng != null) q.set('lng', String(i.lng))
  if (i.tz) q.set('tz', i.tz)
  return `/api/transits/planets?${q}`
}

export async function fetchTransitPlanets(i: TransitPlanetsInput): Promise<GrahaData[]> {
  const json = await apiFetch<{ grahas?: GrahaData[]; data?: GrahaData[] }>(transitPlanetsUrl(i))
  return json.grahas ?? json.data ?? []
}

/** `keepPrevious` shows the last date's positions while a new date loads (date pickers). */
export function useTransitPlanetsQuery(input: TransitPlanetsInput | null, enabled = true, opts: { keepPrevious?: boolean } = {}) {
  return useQuery({
    queryKey: input ? transitKeys.planets(input) : [...transitKeys.all, 'planets', 'idle'],
    queryFn: () => fetchTransitPlanets(input!),
    enabled: Boolean(input) && enabled,
    placeholderData: opts.keepPrevious ? keepPreviousData : undefined,
  })
}

/**
 * Positions at the moment the component mounted. The instant is pinned so the
 * query key stays stable across renders; `at` is returned for display.
 */
export function useTransitPlanetsNow(settings: { ayanamsha: string; node?: string }, enabled = true) {
  const [at] = useState(() => new Date().toISOString())
  const query = useTransitPlanetsQuery(
    enabled ? { date: at.slice(0, 10), at, ayanamsha: settings.ayanamsha, node: settings.node } : null,
  )
  return { ...query, at }
}

/**
 * Transit positions for several dates (one cached query per date, so panels
 * sampling overlapping dates share requests). `samples` is null until every
 * date has settled; a failed date counts as no positions.
 */
export function useTransitPlanetsForDates(dates: readonly string[] | null, ayanamsha: string) {
  // A stable combine keeps `samples` the same object until a result changes (pass memoised dates).
  const combine = useCallback(
    (results: UseQueryResult<GrahaData[]>[]) => {
      const pending = results.some(r => r.isPending)
      return {
        samples: dates && !pending ? dates.map((date, i) => ({ date, grahas: results[i]?.data ?? [] })) : null,
        loading: Boolean(dates) && pending,
      }
    },
    [dates],
  )
  return useQueries({
    queries: (dates ?? []).map(date => ({
      queryKey: transitKeys.planets({ date, ayanamsha }),
      queryFn: () => fetchTransitPlanets({ date, ayanamsha }),
    })),
    combine,
  })
}

/** YYYY-MM-DD for today plus each offset in days (UTC calendar date, as the API expects). */
export function datesFromToday(offsets: readonly number[], today = new Date()): string[] {
  return offsets.map(offset => {
    const d = new Date(today)
    d.setDate(today.getDate() + offset)
    return d.toISOString().slice(0, 10)
  })
}

/** Generic GET for /api/transit/* JSON endpoints (aspects, forecast, sade-sati, …). */
export async function fetchTransitJson<T>(path: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams(params).toString()
  const url = path.includes('?') ? path : `${path}?${qs}`
  return apiFetch<T>(url)
}

export function useTransitJsonQuery<T>(
  path: string,
  params: Record<string, string> | null,
  enabled = true,
) {
  const qs = params ? new URLSearchParams(params).toString() : ''
  return useQuery({
    queryKey: params ? transitKeys.path(path, qs) : [...transitKeys.all, path, 'idle'],
    queryFn: () => fetchTransitJson<T>(path, params!),
    enabled: Boolean(params) && enabled,
  })
}

export interface SlowSpanRow {
  id: string
  rashi: import('@/types/astrology').Rashi
  start: string
  end: string
}

const LIFETIME_CHUNK_YEARS = 20
const LIFETIME_CHUNKS = 4

/**
 * Jupiter / Saturn / node sign spans over a lifetime (4 × 20 years from 1 January of
 * the birth year). Only the year is sent, never the birth date. Public, cached data.
 */
export function useLifetimeSlowSpans(birthYear: number | null, enabled = true) {
  const combine = useCallback(
    (results: UseQueryResult<{ data: SlowSpanRow[] }>[]) => ({
      spans: results.length && results.every(r => r.isSuccess) ? results.flatMap(r => r.data?.data ?? []) : null,
      loading: results.some(r => r.isPending),
      failed: results.some(r => r.isError),
    }),
    [],
  )
  return useQueries({
    queries: birthYear && enabled
      ? Array.from({ length: LIFETIME_CHUNKS }, (_, i) => {
          const params = { start: `${birthYear + i * LIFETIME_CHUNK_YEARS}-01-01`, years: String(LIFETIME_CHUNK_YEARS) }
          const qs = new URLSearchParams(params).toString()
          return {
            queryKey: transitKeys.path('/api/transit/slow-spans', qs),
            queryFn: () => fetchTransitJson<{ data: SlowSpanRow[] }>('/api/transit/slow-spans', params),
            staleTime: Infinity,
          }
        })
      : [],
    combine,
  })
}
