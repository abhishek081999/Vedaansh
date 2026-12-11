'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/charts/queries.ts
//  TanStack Query hooks for the saved chart library (/my/charts).
//  Lists refetch on every visit (charts are saved from other pages)
//  but show the cached page at once. Edits patch every cached page.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { apiFetch } from '@/lib/query/api'
import { track } from '@/lib/monitoring/analytics'
import type { ChartListFilters, ChartListPage, ChartUpdate, SavedChart } from '@/features/charts/types'

export const chartKeys = {
  all: ['charts'] as const,
  lists: () => [...chartKeys.all, 'list'] as const,
  list: (filters: ChartListFilters) => [...chartKeys.lists(), filters] as const,
  defaultChart: () => [...chartKeys.all, 'default'] as const,
  tags: (id: string) => [...chartKeys.all, 'tags', id] as const,
}

export const LIST_LIMIT = 24

export function isFiltered(f: ChartListFilters): boolean {
  return f.q.length >= 2 || f.gender !== 'all' || Boolean(f.startDate || f.endDate || f.tag)
}

/** URL for a library page: the plain list, or search when a filter is on. */
export function chartListUrl(f: ChartListFilters): string {
  const params = new URLSearchParams({ page: String(f.page), limit: String(LIST_LIMIT) })
  const q = f.q.trim()
  if (q) params.set('q', q)
  if (f.gender !== 'all') params.set('gender', f.gender)
  if (f.startDate) params.set('startDate', f.startDate)
  if (f.endDate) params.set('endDate', f.endDate)
  if (f.tag) params.set('tag', f.tag)
  return `${isFiltered(f) ? '/api/chart/search' : '/api/chart/list'}?${params}`
}

export function useSavedChartsQuery(filters: ChartListFilters, enabled: boolean) {
  return useQuery({
    queryKey: chartKeys.list(filters),
    queryFn: async (): Promise<ChartListPage> => {
      const json = await apiFetch<{ charts?: (SavedChart & { _id: unknown })[]; pagination?: ChartListPage['pagination'] }>(chartListUrl(filters))
      return {
        charts: (json.charts ?? []).map(c => ({ ...c, _id: String(c._id), tags: Array.isArray(c.tags) ? c.tags : [] })),
        pagination: json.pagination ?? null,
      }
    },
    enabled,
    staleTime: 0,
    placeholderData: keepPreviousData,
  })
}

/**
 * The most recent saved charts as the API returns them (pickers: household,
 * couples map). Under the list key, so saves and deletes refresh it too.
 */
export function useRecentChartsQuery<T = SavedChart>(enabled: boolean, limit = 50) {
  return useQuery({
    queryKey: [...chartKeys.lists(), 'recent', limit] as const,
    queryFn: async () => (await apiFetch<{ charts?: T[] }>(`/api/chart/list?limit=${limit}`)).charts ?? [],
    enabled,
    staleTime: 0,
  })
}

export function useDefaultChartQuery(enabled: boolean) {
  return useQuery({
    queryKey: chartKeys.defaultChart(),
    queryFn: async () => (await apiFetch<{ defaultChartId: string | null }>('/api/user/default-chart')).defaultChartId ?? null,
    enabled,
    staleTime: 0,
  })
}

/** Hashtags of one saved chart (opening it from My Charts). */
export function useChartTagsQuery(chartId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: chartKeys.tags(chartId ?? ''),
    queryFn: async () => {
      const json = await apiFetch<{ chart?: { tags?: string[] } }>(`/api/chart/${chartId}`)
      return Array.isArray(json.chart?.tags) ? json.chart.tags : null
    },
    enabled: Boolean(chartId) && enabled,
    staleTime: 0,
  })
}

/** Apply a change to every cached library page. */
function patchLists(qc: QueryClient, change: (page: ChartListPage) => ChartListPage) {
  qc.setQueriesData<ChartListPage>({ queryKey: chartKeys.lists() }, page => (page ? change(page) : page))
}

export function patchChart(page: ChartListPage, id: string, update: ChartUpdate): ChartListPage {
  return { ...page, charts: page.charts.map(c => (c._id === id ? { ...c, ...update } : c)) }
}

export function removeChart(page: ChartListPage, id: string): ChartListPage {
  if (!page.charts.some(c => c._id === id)) return page
  return {
    charts: page.charts.filter(c => c._id !== id),
    pagination: page.pagination && { ...page.pagination, total: page.pagination.total - 1 },
  }
}

/** Make a chart public (answer has its share slug) or private again. */
export function useTogglePublic() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (chartId: string) =>
      apiFetch<{ isPublic: boolean; slug: string | null }>('/api/chart/toggle-public', { method: 'POST', json: { chartId } }),
    onSuccess: ({ isPublic, slug }, chartId) => {
      track('chart_share_toggled', { isPublic })
      patchLists(qc, page => patchChart(page, chartId, { isPublic, slug }))
    },
  })
}

export function useUpdateChartTags() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, tags }: { id: string; tags: string[] }) =>
      apiFetch<{ chart?: { tags?: string[] } }>(`/api/chart/${id}`, { method: 'PATCH', json: { tags } }),
    onSuccess: (json, { id, tags }) => patchLists(qc, page => patchChart(page, id, { tags: json.chart?.tags ?? tags })),
  })
}

export function useSetDefaultChart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (chartId: string) => apiFetch('/api/user/default-chart', { method: 'POST', json: { chartId } }),
    onSuccess: (_json, chartId) => qc.setQueryData(chartKeys.defaultChart(), chartId),
  })
}

/** Body of POST /api/chart/save (see SaveChartSchema in src/lib/services/charts.ts). */
export interface SaveChartPayload {
  name: string
  birthDate: string
  birthTime: string
  birthPlace: string
  latitude: number
  longitude: number
  timezone: string
  gender?: 'male' | 'female' | 'other'
  settings: Record<string, unknown>
  isPersonal?: boolean
  tags?: string[]
}

/** Save a chart to the signed-in user's library; the server enforces the plan's cap. */
export function useSaveChart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: SaveChartPayload) => apiFetch<{ chartId?: string }>('/api/chart/save', { method: 'POST', json: payload }),
    onSuccess: () => qc.invalidateQueries({ queryKey: chartKeys.lists() }),
  })
}

/** Remove at once from every cached page, then refetch so the page fills up again. */
export function useDeleteChart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/chart/delete?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
    onSuccess: (_json, id) => {
      patchLists(qc, page => removeChart(page, id))
      qc.invalidateQueries({ queryKey: chartKeys.lists() })
    },
  })
}
