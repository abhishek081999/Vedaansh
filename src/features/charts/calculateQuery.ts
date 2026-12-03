'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/charts/calculateQuery.ts
//  Shared TanStack access to POST /api/chart/calculate.
//  Same birth moment + place + settings → one in-flight request
//  and a cached ChartOutput (dedupe across transit panels, Milan,
//  BirthForm, Prashna, etc.).
// ─────────────────────────────────────────────────────────────

import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import type { ChartOutput, ChartSettings } from '@/types/astrology'
import { chartKeys } from '@/features/charts/queries'

/** Body accepted by /api/chart/calculate (subset used by the UI). */
export type CalculateChartInput = {
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  gender?: 'male' | 'female' | 'other'
  settings?: ChartSettings | Partial<ChartSettings>
  prashnaNumber?: number
}

export function calculateChartKey(input: CalculateChartInput) {
  return [
    ...chartKeys.all,
    'calculate',
    {
      name: input.name,
      birthDate: input.birthDate,
      birthTime: input.birthTime,
      birthPlace: input.birthPlace,
      latitude: input.latitude,
      longitude: input.longitude,
      timezone: input.timezone,
      gender: input.gender ?? 'male',
      settings: input.settings ?? null,
      prashnaNumber: input.prashnaNumber ?? null,
    },
  ] as const
}

/** One-shot POST; prefer fetchCalculatedChart / hooks so results are cached. */
export async function postCalculateChart(input: CalculateChartInput): Promise<ChartOutput> {
  const json = await apiFetch<{ data: ChartOutput }>('/api/chart/calculate', {
    method: 'POST',
    json: input,
  })
  return json.data
}

/**
 * Deduped calculate: concurrent callers with the same input share one request;
 * later callers hit the TanStack cache until staleTime.
 */
export function useFetchCalculatedChart() {
  const qc = useQueryClient()
  // Stable across renders, so callers can list it in effect and callback deps.
  return useCallback(
    (input: CalculateChartInput) =>
      qc.fetchQuery({
        queryKey: calculateChartKey(input),
        queryFn: () => postCalculateChart(input),
      }),
    [qc],
  )
}

/** Reactive calculate for transit scrubbers / overlays (key = input). */
export function useCalculateChart(input: CalculateChartInput | null, enabled = true) {
  return useQuery({
    queryKey: input ? calculateChartKey(input) : ([...chartKeys.all, 'calculate', 'idle'] as const),
    queryFn: () => postCalculateChart(input!),
    enabled: Boolean(input) && enabled,
  })
}

/** Imperative calculate that also seeds the shared cache (BirthForm, Prashna). */
export function useCalculateChartMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: postCalculateChart,
    onSuccess: (data, input) => {
      qc.setQueryData(calculateChartKey(input), data)
    },
  })
}
