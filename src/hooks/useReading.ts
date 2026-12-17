'use client'
// ─────────────────────────────────────────────────────────────
//  src/hooks/useReading.ts
//  Fetches a server-built reading (POST /api/readings/<topic>) for the
//  loaded chart. The server checks the plan and returns the free teaser
//  or the full reading, so paid reading code stays off the browser.
//  Cached with TanStack Query; refetches when the birth moment, language,
//  options or plan change.
// ─────────────────────────────────────────────────────────────

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useLang } from '@/i18n/useLang'
import { ApiError, apiFetch } from '@/lib/query/api'
import type { ChartOutput } from '@/types/astrology'

export type ReadingTopic = 'career' | 'relationship' | 'milan' | 'milan-report' | 'interpretation' | 'planet' | 'nakshatra' | 'ai-prompt' | 'chakras' | 'finance' | 'bharatiya'

export interface ReadingState<T> {
  data: T | null
  error: string | null
  loading: boolean
}

/** Birth details the readings API needs, taken from the chart the browser already has. */
export function birthFromChart(chart: ChartOutput) {
  const m = chart.meta
  const s = m.settings
  return {
    name: m.name || 'Chart',
    birthDate: m.birthDate,
    birthTime: m.birthTime,
    birthPlace: m.birthPlace || '—',
    latitude: m.latitude,
    longitude: m.longitude,
    timezone: m.timezone,
    gender: m.gender,
    // Only the settings that change the calculation; display options are not needed.
    settings: s && {
      ayanamsha: s.ayanamsha,
      houseSystem: s.houseSystem,
      nodeMode: s.nodeMode,
      karakaScheme: s.karakaScheme,
      gulikaMode: s.gulikaMode,
    },
  }
}

/** POST one reading request; throws ApiError with the server's message on failure. */
async function postReading<T>(topic: ReadingTopic, body: string): Promise<T> {
  const json = await apiFetch<{ data: T }>(`/api/readings/${topic}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })
  return json.data
}

/** One-off reading for an action (e.g. a print report), not cached. */
export function fetchReading<T>(
  topic: ReadingTopic,
  chart: ChartOutput,
  lang: string,
  options: Record<string, unknown> = {},
): Promise<T> {
  return postReading<T>(topic, JSON.stringify({ birth: birthFromChart(chart), lang, options }))
}

/**
 * Reading for the loaded chart, cached by TanStack Query: panels on one page
 * that need the same reading, and tab switches back to it, share one request.
 * The key holds the plan, so an upgrade refetches.
 */
export function useReading<T>(
  topic: ReadingTopic,
  chart: ChartOutput | null,
  options: Record<string, unknown> = {},
  enabled = true,
): ReadingState<T> {
  return useReadingFor<T>(topic, chart ? birthFromChart(chart) : null, options, enabled)
}

type ChartBirth = ReturnType<typeof birthFromChart>
/** Birth details for a reading; gender and settings fall back to the server defaults. */
export type ReadingBirth = Omit<ChartBirth, 'gender' | 'settings'> & Partial<Pick<ChartBirth, 'gender' | 'settings'>>

/** Reading for birth details the page holds without a loaded chart (e.g. a CRM client). Same cache as useReading. */
export function useReadingFor<T>(
  topic: ReadingTopic,
  birth: ReadingBirth | null,
  options: Record<string, unknown> = {},
  enabled = true,
): ReadingState<T> {
  const { lang } = useLang()
  const { data: session, status } = useSession()
  const plan = session?.user?.plan ?? 'free'
  // A string, so the key compares the request by value (callers may pass inline options).
  const body = birth ? JSON.stringify({ birth, lang, options }) : null
  const wanted = Boolean(body && enabled)

  const query = useQuery({
    queryKey: ['reading', topic, plan, body],
    queryFn: () => postReading<T>(topic, body!),
    // Wait for the session so the first request already carries the right plan.
    enabled: wanted && status !== 'loading',
    placeholderData: keepPreviousData,
  })

  return {
    data: query.isError ? null : (query.data ?? null),
    error: query.isError ? query.error.message : null,
    loading: wanted && (status === 'loading' || query.isFetching),
  }
}
