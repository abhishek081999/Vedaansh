'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/spiritualLab/queries.ts
//  Spiritual lab query (/api/study/spiritual). Built on the server
//  for power users and admins only; the browser imports types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { SpiritualLabResponse } from '@/lib/engine/spiritualLab'
import type { ChartOutput } from '@/types/astrology'

export function useSpiritualLab(chart: ChartOutput | null, lang: string, asOf: string | null, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['spiritual-lab', birth, lang, asOf],
    queryFn: async () => {
      const res = await apiFetch<{ data: SpiritualLabResponse }>('/api/study/spiritual', {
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
