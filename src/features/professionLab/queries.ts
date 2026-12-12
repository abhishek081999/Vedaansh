'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/professionLab/queries.ts
//  Profession lab query (/api/study/profession). Built on the server
//  for power users and admins only; the browser imports types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { ProfessionLabResponse } from '@/lib/engine/professionLab'
import type { ChartOutput } from '@/types/astrology'

export function useProfessionLab(chart: ChartOutput | null, lang: string, asOf: string | null, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['profession-lab', birth, lang, asOf],
    queryFn: async () => {
      const res = await apiFetch<{ data: ProfessionLabResponse }>('/api/study/profession', {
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
