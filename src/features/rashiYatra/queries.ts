'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/rashiYatra/queries.ts
//  Rashi Yatra lab query (/api/study/rashi-yatra). Built on the server
//  for power users and admins only; the browser imports types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { RashiYatraLabResponse } from '@/lib/engine/rashiYatra'
import type { ChartOutput } from '@/types/astrology'

export function useRashiYatraLab(chart: ChartOutput | null, lang: string, asOf: string | null, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['rashi-yatra-lab', birth, lang, asOf],
    queryFn: async () => {
      const res = await apiFetch<{ data: RashiYatraLabResponse }>('/api/study/rashi-yatra', {
        method: 'POST',
        json: { birth, lang, options: { asOf } },
      })
      return res.data
    },
    enabled: enabled && Boolean(birth),
    placeholderData: keepPreviousData,
    retry: retryServerErrors,
  })
}
