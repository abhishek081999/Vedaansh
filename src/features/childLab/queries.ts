'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/childLab/queries.ts
//  Child lab query (/api/study/child). Built on the server for power
//  users and admins only; the browser imports types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { ChildLabResponse } from '@/lib/engine/childLab'
import type { ChartOutput } from '@/types/astrology'

/** A spouse's birth details, as the saved-chart picker returns them. */
export interface SpouseBirth {
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  gender?: 'male' | 'female' | 'other'
}

export function useChildLab(chart: ChartOutput | null, lang: string, asOf: string | null, partner: SpouseBirth | null, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['child-lab', birth, lang, asOf, partner],
    queryFn: async () => {
      const res = await apiFetch<{ data: ChildLabResponse }>('/api/study/child', {
        method: 'POST',
        json: { birth, lang, options: { asOf, partner } },
      })
      return res.data
    },
    enabled: enabled && Boolean(birth),
    placeholderData: keepPreviousData,
    retry: retryServerErrors,
  })
}
