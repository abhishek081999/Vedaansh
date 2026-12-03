'use client'
// Shared TanStack access to GET /api/panchang.

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import type { PanchangData } from '@/types/astrology'

export type PanchangQueryInput = {
  date: string
  lat: number
  lng: number
  tz: string
  ayanamsha?: string
}

export const panchangKeys = {
  all: ['panchang'] as const,
  day: (i: PanchangQueryInput) =>
    [...panchangKeys.all, i.date, i.lat, i.lng, i.tz, i.ayanamsha ?? ''] as const,
}

export function panchangUrl(i: PanchangQueryInput): string {
  const q = new URLSearchParams({
    date: i.date,
    lat: String(i.lat),
    lng: String(i.lng),
    tz: i.tz,
  })
  if (i.ayanamsha) q.set('ayanamsha', i.ayanamsha)
  return `/api/panchang?${q}`
}

export async function fetchPanchang(i: PanchangQueryInput): Promise<PanchangData> {
  const json = await apiFetch<{ data: PanchangData }>(panchangUrl(i))
  return json.data
}

export function usePanchangQuery(input: PanchangQueryInput | null, enabled = true) {
  return useQuery({
    queryKey: input ? panchangKeys.day(input) : [...panchangKeys.all, 'idle'],
    queryFn: () => fetchPanchang(input!),
    enabled: Boolean(input) && enabled,
  })
}
