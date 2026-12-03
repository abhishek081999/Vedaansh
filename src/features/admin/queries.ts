'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/admin/queries.ts
//  TanStack Query access for the admin pages. Admin data changes
//  under the operator's hands, so it is always refetched on visit;
//  the previous page stays on screen while the next one loads.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { apiFetch, ApiError } from '@/lib/query/api'

export const adminKeys = {
  all: ['admin'] as const,
}

/** GET an admin endpoint; `key` names the page and its filters. */
export function useAdminQuery<T>(key: readonly unknown[], url: string, enabled = true) {
  return useQuery({
    queryKey: [...adminKeys.all, ...key],
    queryFn: () => apiFetch<T>(url),
    placeholderData: keepPreviousData,
    staleTime: 0,
    enabled,
  })
}

/** The message the admin pages show for a failed load. */
export function adminErrorMessage(error: unknown, fallback: string): string | null {
  if (!error) return null
  if (error instanceof ApiError) return error.message || fallback
  return error instanceof Error ? error.message : 'Network error'
}
