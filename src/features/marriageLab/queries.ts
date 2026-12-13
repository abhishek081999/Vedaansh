'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/marriageLab/queries.ts
//  Marriage lab query (/api/study/marriage). Built on the server for
//  power users and admins only; the browser imports types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { MarriageLabResponse } from '@/lib/engine/marriageLab'
import type { ChartOutput } from '@/types/astrology'

/** A partner's birth details, as the saved-chart picker returns them. */
export interface PartnerBirth {
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  gender?: 'male' | 'female' | 'other'
}

export function useMarriageLab(chart: ChartOutput | null, lang: string, asOf: string | null, marriedOn: string | null, partner: PartnerBirth | null, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['marriage-lab', birth, lang, asOf, marriedOn, partner],
    queryFn: async () => {
      const res = await apiFetch<{ data: MarriageLabResponse }>('/api/study/marriage', {
        method: 'POST',
        json: { birth, lang, options: { asOf, marriedOn, partner } },
      })
      return res.data
    },
    enabled: enabled && Boolean(birth),
    placeholderData: keepPreviousData,
    retry: retryServerErrors,
  })
}
