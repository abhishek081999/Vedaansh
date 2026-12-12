'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/yoginiLab/queries.ts
//  Yogini Dasha lab query (/api/study/yogini). Built on the server for
//  power users and admins only; the browser imports types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { EventKind, YoginiLabResponse } from '@/lib/engine/yoginiLab'
import type { ChartOutput } from '@/types/astrology'

export type YoginiEvent = { date: string; kind: EventKind } | null

export function useYoginiLab(chart: ChartOutput | null, lang: string, event: YoginiEvent, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['yogini-lab', birth, lang, event],
    queryFn: async () => {
      const res = await apiFetch<{ data: YoginiLabResponse }>('/api/study/yogini', {
        method: 'POST',
        json: { birth, lang, options: { event } },
      })
      return res.data
    },
    enabled: enabled && Boolean(birth),
    placeholderData: keepPreviousData,
    retry: retryServerErrors,
  })
}
