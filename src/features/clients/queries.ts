'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/clients/queries.ts
//  TanStack Query hooks for the client CRM (/api/clients, Platinum).
//  The list is one cached query; edits patch it in place, adds and
//  deletes refetch it (the server adds each client's running dasha).
// ─────────────────────────────────────────────────────────────

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import type { Client, ClientBirth, RemedyStatus } from '@/features/clients/types'

export const clientKeys = {
  all: ['clients'] as const,
  list: () => [...clientKeys.all, 'list'] as const,
}

export function useClientsQuery(enabled: boolean) {
  return useQuery({
    queryKey: clientKeys.list(),
    queryFn: async () => (await apiFetch<{ clients: Client[] }>('/api/clients')).clients,
    enabled,
    // Clients can be added from other pages (numerology "save to client"): refetch on each visit, showing the cache at once.
    staleTime: 0,
  })
}

export type ClientChange =
  | { kind: 'patch'; patch: Partial<Pick<Client, 'tags'>> | ClientBirth }
  | { kind: 'remedyStatus'; remedyId: string; status: RemedyStatus }
  | { kind: 'note'; content: string }
  | { kind: 'remedy'; title: string; status: RemedyStatus }

function sendChange(id: string, change: ClientChange) {
  const url = `/api/clients/${id}`
  switch (change.kind) {
    case 'patch':
      return apiFetch<{ client: Client }>(url, { method: 'PATCH', json: change.patch })
    case 'remedyStatus':
      return apiFetch<{ client: Client }>(url, {
        method: 'PATCH',
        json: { remedyAction: 'update', remedyId: change.remedyId, remedyStatus: change.status },
      })
    case 'note':
      return apiFetch<{ client: Client }>(url, { method: 'POST', json: { type: 'note', content: change.content, category: 'session' } })
    case 'remedy':
      return apiFetch<{ client: Client }>(url, { method: 'POST', json: { type: 'remedy', title: change.title, status: change.status } })
  }
}

/** The list with one record replaced; fields the answer lacks (the running dasha) are kept. */
export function replaceClient(list: Client[] | undefined, client: Client): Client[] | undefined {
  return list?.map(old => (old._id === client._id ? { ...old, ...client } : old))
}

/** Edit one client. The answer replaces the cached record but keeps its dasha fields, which only the list endpoint adds. */
export function useUpdateClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, change }: { id: string; change: ClientChange }) => sendChange(id, change),
    onSuccess: ({ client }, { change }) => {
      qc.setQueryData<Client[]>(clientKeys.list(), list => replaceClient(list, client))
      // New birth details mean a new running dasha.
      if (change.kind === 'patch' && 'birthDate' in change.patch) qc.invalidateQueries({ queryKey: clientKeys.list() })
    },
  })
}

export function useAddClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (birth: ClientBirth) =>
      apiFetch<{ client: Client }>('/api/clients', { method: 'POST', json: { ...birth, status: 'active' } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: clientKeys.list() }),
  })
}

export function useDeleteClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/clients/${id}`, { method: 'DELETE' }),
    onSuccess: (_res, id) => qc.setQueryData<Client[]>(clientKeys.list(), list => list?.filter(c => c._id !== id)),
  })
}
