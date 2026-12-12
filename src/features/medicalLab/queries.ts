'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/medicalLab/queries.ts
//  Medical Astrology lab query (/api/study/medical). Built on the server
//  for power users and admins only; the browser imports types, never the engine.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { birthFromChart } from '@/hooks/useReading'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { MedicalLabResponse } from '@/lib/engine/medicalLab'
import type { ChartOutput } from '@/types/astrology'

export function useMedicalLab(chart: ChartOutput | null, lang: string, asOf: string | null, enabled: boolean) {
  const birth = chart ? birthFromChart(chart) : null
  return useQuery({
    queryKey: ['medical-lab', birth, lang, asOf],
    queryFn: async () => {
      const res = await apiFetch<{ data: MedicalLabResponse }>('/api/study/medical', {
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
