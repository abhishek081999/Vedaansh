'use client'
// ─────────────────────────────────────────────────────────────
//  src/lib/query/remedies.ts
//  Remedy trackers: 21/40/43-day practices (/api/remedies/practices,
//  shared by the planet and Vastu trackers) and Lal Kitab upay
//  (/api/lal-kitab/remedies). Trackers refetch after each change.
// ─────────────────────────────────────────────────────────────

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'

export const remedyKeys = {
  practices: (chartKey: string) => ['remedies', 'practices', chartKey] as const,
  lalKitab: (chartKey: string) => ['remedies', 'lal-kitab', chartKey] as const,
}

export function usePracticesQuery<T>(chartKey: string, enabled = true) {
  return useQuery({
    queryKey: remedyKeys.practices(chartKey),
    queryFn: async () =>
      (await apiFetch<{ practices?: T[] }>(`/api/remedies/practices?chartKey=${encodeURIComponent(chartKey)}`)).practices ?? [],
    enabled,
    staleTime: 0,
  })
}

export function useLalKitabRemediesQuery<T>(chartKey: string, enabled = true) {
  return useQuery({
    queryKey: remedyKeys.lalKitab(chartKey),
    queryFn: async () =>
      (await apiFetch<{ remedies?: T[] }>(`/api/lal-kitab/remedies?chartKey=${encodeURIComponent(chartKey)}`)).remedies ?? [],
    enabled,
    staleTime: 0,
  })
}
