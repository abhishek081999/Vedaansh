'use client'
// ─────────────────────────────────────────────────────────────
//  src/hooks/useReading.ts
//  Fetches a server-built reading (POST /api/readings/<topic>) for the
//  loaded chart. The server checks the plan and returns the free teaser
//  or the full reading, so paid reading code stays off the browser.
//  Refetches when the birth moment, language, options or plan change.
// ─────────────────────────────────────────────────────────────

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput } from '@/types/astrology'

export type ReadingTopic = 'career' | 'relationship' | 'ai-prompt'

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

export function useReading<T>(
  topic: ReadingTopic,
  chart: ChartOutput | null,
  options: Record<string, unknown> = {},
  enabled = true,
): ReadingState<T> {
  const { lang } = useLang()
  const { data: session, status } = useSession()
  const plan = session?.user?.plan ?? 'free'
  // A string, so the effect below compares the request by value (callers may pass inline options).
  const body = chart ? JSON.stringify({ birth: birthFromChart(chart), lang, options }) : null
  const [state, setState] = useState<ReadingState<T>>({ data: null, error: null, loading: Boolean(body && enabled) })

  useEffect(() => {
    // Wait for the session so the first request already carries the right plan.
    if (!body || !enabled || status === 'loading') return
    const ctrl = new AbortController()
    setState(prev => ({ data: prev.data, error: null, loading: true }))
    fetch(`/api/readings/${topic}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: ctrl.signal,
    })
      .then(async res => {
        const json = await res.json().catch(() => null)
        if (!res.ok || !json?.success) throw new Error(json?.error || `Request failed (${res.status})`)
        setState({ data: json.data as T, error: null, loading: false })
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        setState({ data: null, error: err instanceof Error ? err.message : 'Request failed', loading: false })
      })
    return () => ctrl.abort()
  }, [topic, body, enabled, status, plan])

  return state
}
