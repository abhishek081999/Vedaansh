'use client'
// ─────────────────────────────────────────────────────────────
//  src/lib/query/pagedList.ts
//  Paged, searchable "saved items" lists (/api/milan/list,
//  /api/numerology/saved). Search is debounced; the previous page
//  stays on screen while the next one loads.
// ─────────────────────────────────────────────────────────────

import { useEffect } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@/i18n/navigation'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { apiFetch, ApiError } from '@/lib/query/api'

export interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

export const pagedListKeys = {
  all: (path: string) => ['paged-list', path] as const,
  page: (path: string, page: number, q: string) => ['paged-list', path, page, q] as const,
}

/**
 * Loads one page of a saved list. `field` names the array in the response.
 * A 401 sends the visitor to sign in and come back to `loginReturn`.
 */
export function usePagedListQuery<T extends { _id: unknown }>(
  path: string,
  field: string,
  page: number,
  search: string,
  loginReturn: string,
) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const debounced = useDebouncedValue(search.trim(), 300)
  const q = search.trim() ? debounced : ''
  const query = useQuery({
    queryKey: pagedListKeys.page(path, page, q),
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '24' })
      if (q) params.set('q', q)
      const json = await apiFetch<Record<string, unknown> & { pagination: Pagination }>(`${path}?${params}`)
      const items = ((json[field] as T[] | undefined) ?? []).map(item => ({ ...item, _id: String(item._id) }))
      return { items, pagination: json.pagination }
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  const unauthorized = query.error instanceof ApiError && query.error.status === 401
  useEffect(() => {
    if (unauthorized) router.push(`/login?callbackUrl=${loginReturn}`)
  }, [unauthorized, router, loginReturn])

  return {
    items: query.data?.items ?? [],
    pagination: query.data?.pagination ?? null,
    loading: query.isPending || (query.isFetching && query.isPlaceholderData),
    error: unauthorized ? null : query.error,
    /** Call after a delete so every page of the list reloads. */
    invalidate: () => queryClient.invalidateQueries({ queryKey: pagedListKeys.all(path) }),
  }
}
