'use client'
// Shared TanStack access to transit APIs (/api/transits/planets, /api/transit/*).

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import type { GrahaData } from '@/types/astrology'

export type TransitPlanetsInput = {
  date: string
  at?: string
  ayanamsha?: string
  node?: string
  lat?: number
  lng?: number
  tz?: string
}

export const transitKeys = {
  all: ['transit'] as const,
  planets: (i: TransitPlanetsInput) =>
    [...transitKeys.all, 'planets', i.date, i.at ?? '', i.ayanamsha ?? '', i.node ?? '', i.lat ?? '', i.lng ?? '', i.tz ?? ''] as const,
  path: (path: string, qs: string) => [...transitKeys.all, path, qs] as const,
}

export function transitPlanetsUrl(i: TransitPlanetsInput): string {
  const q = new URLSearchParams({ date: i.date })
  if (i.at) q.set('at', i.at)
  if (i.ayanamsha) q.set('ayanamsha', i.ayanamsha)
  if (i.node) q.set('node', i.node)
  if (i.lat != null) q.set('lat', String(i.lat))
  if (i.lng != null) q.set('lng', String(i.lng))
  if (i.tz) q.set('tz', i.tz)
  return `/api/transits/planets?${q}`
}

export async function fetchTransitPlanets(i: TransitPlanetsInput): Promise<GrahaData[]> {
  const json = await apiFetch<{ grahas?: GrahaData[]; data?: GrahaData[] }>(transitPlanetsUrl(i))
  return json.grahas ?? json.data ?? []
}

export function useTransitPlanetsQuery(input: TransitPlanetsInput | null, enabled = true) {
  return useQuery({
    queryKey: input ? transitKeys.planets(input) : [...transitKeys.all, 'planets', 'idle'],
    queryFn: () => fetchTransitPlanets(input!),
    enabled: Boolean(input) && enabled,
  })
}

/** Generic GET for /api/transit/* JSON endpoints (aspects, forecast, sade-sati, …). */
export async function fetchTransitJson<T>(path: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams(params).toString()
  const url = path.includes('?') ? path : `${path}?${qs}`
  return apiFetch<T>(url)
}

export function useTransitJsonQuery<T>(
  path: string,
  params: Record<string, string> | null,
  enabled = true,
) {
  const qs = params ? new URLSearchParams(params).toString() : ''
  return useQuery({
    queryKey: params ? transitKeys.path(path, qs) : [...transitKeys.all, path, 'idle'],
    queryFn: () => fetchTransitJson<T>(path, params!),
    enabled: Boolean(params) && enabled,
  })
}
