'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/queries.ts
//  TanStack access to GET /api/muhurta/m1 (Gold): one moment and
//  place checked against the Chapter 2 rules on the server.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiFetch, retryServerErrors } from '@/lib/query/api'
import type { M1Analysis } from '@/lib/engine/muhurtaM1/analyze'
import type { M1Purpose, WorkNature } from '@/lib/engine/muhurtaM1/tables'

export interface MuhurtaM1Params {
  date: string
  time: string
  lat: number
  lng: number
  tz: string
  natalNak: number | null
  nature: WorkNature | null
  purposes: M1Purpose[]
}

export type MuhurtaM1Result = M1Analysis & { at: number; dayDate: string }

export function useMuhurtaM1(params: MuhurtaM1Params) {
  return useQuery({
    queryKey: ['muhurta', 'm1', params] as const,
    queryFn: () => {
      const q = new URLSearchParams({
        date: params.date,
        time: params.time,
        lat: String(params.lat),
        lng: String(params.lng),
        tz: params.tz,
        purposes: params.purposes.join(','),
      })
      if (params.natalNak != null) q.set('natalNak', String(params.natalNak))
      if (params.nature) q.set('nature', params.nature)
      return apiFetch<MuhurtaM1Result>(`/api/muhurta/m1?${q}`)
    },
    placeholderData: keepPreviousData,
    retry: retryServerErrors,
  })
}
