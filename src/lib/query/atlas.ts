'use client'
// Shared atlas place search (GET /api/atlas/search).

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'

export type AtlasPlace = {
  name: string
  country?: string
  admin1?: string
  latitude: number
  longitude: number
  timezone: string
}

export const atlasKeys = {
  all: ['atlas'] as const,
  search: (q: string) => [...atlasKeys.all, 'search', q] as const,
  reverse: (lat: number, lng: number) => [...atlasKeys.all, 'reverse', lat, lng] as const,
}

export async function searchAtlas(q: string): Promise<AtlasPlace[]> {
  if (q.trim().length < 2) return []
  const json = await apiFetch<{ results?: AtlasPlace[] }>(
    `/api/atlas/search?q=${encodeURIComponent(q.trim())}`,
  )
  return json.results ?? []
}

export async function reverseAtlas(lat: number, lng: number): Promise<AtlasPlace[]> {
  const json = await apiFetch<{ results?: AtlasPlace[] }>(
    `/api/atlas/search?lat=${lat}&lng=${lng}`,
  )
  return json.results ?? []
}

export function useAtlasSearch(q: string, enabled = true) {
  const trimmed = q.trim()
  return useQuery({
    queryKey: atlasKeys.search(trimmed),
    queryFn: () => searchAtlas(trimmed),
    enabled: enabled && trimmed.length >= 2,
    staleTime: 60_000,
  })
}
