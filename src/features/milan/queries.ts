'use client'
// TanStack Query hooks for saved Kundali Milan matches.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import { track } from '@/lib/monitoring/analytics'

export type MilanListRow = {
  _id: string
  name?: string
  roleA?: string
  roleB?: string
  gunaTotal?: number
  createdAt?: string
  updatedAt?: string
  personA?: { name?: string }
  personB?: { name?: string }
}

export const milanKeys = {
  all: ['milan'] as const,
  lists: () => [...milanKeys.all, 'list'] as const,
  list: (page: number, q: string) => [...milanKeys.lists(), page, q] as const,
  one: (id: string) => [...milanKeys.all, 'one', id] as const,
}

export function useMilanListQuery(page: number, q: string, enabled = true) {
  return useQuery({
    queryKey: milanKeys.list(page, q),
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page) })
      if (q.trim()) params.set('q', q.trim())
      return apiFetch<{ matches?: MilanListRow[]; milan?: MilanListRow[]; pagination?: unknown }>(
        `/api/milan/list?${params}`,
      )
    },
    enabled,
    staleTime: 0,
  })
}

export function useDeleteMilan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/milan/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: milanKeys.lists() }),
  })
}

export function useSaveMilan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<{ milan?: { _id: string } }>('/api/milan/save', { method: 'POST', json: body }),
    onSuccess: () => {
      track('milan_saved')
      return qc.invalidateQueries({ queryKey: milanKeys.lists() })
    },
  })
}

export async function fetchMilanById(id: string) {
  return apiFetch<{ milan: Record<string, unknown> }>(`/api/milan/${id}`)
}
