'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/remedies/queries.ts
//  Remedy Workbench query (/api/remedies/workbench). The workbench is
//  built on the server for power users and admins only; the browser
//  imports its types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { RemedyFocus, RemedyWorkbench } from '@/lib/engine/remedyWorkbench'
import type { ChartOutput } from '@/types/astrology'

export type PrashnaChoice = 'now' | { date: string; time: string } | null

export function useRemedyWorkbench(chart: ChartOutput | null, lang: string, focus: RemedyFocus, prashna: PrashnaChoice, priorRemedies: boolean, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['remedy-workbench', birth, lang, focus, prashna, priorRemedies],
    queryFn: async () => {
      const res = await apiFetch<{ data: RemedyWorkbench }>('/api/remedies/workbench', {
        method: 'POST',
        json: { birth, lang, options: { focus, prashna, priorRemedies } },
      })
      return res.data
    },
    enabled: enabled && Boolean(birth),
    placeholderData: keepPreviousData,
    retry: retryServerErrors,
  })
}
