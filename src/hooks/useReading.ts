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

export type ReadingTopic = 'career' | 'relationship' | 'milan' | 'milan-report' | 'interpretation' | 'planet' | 'nakshatra' | 'ai-prompt'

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

/** POST one reading request; throws with the server's message on failure. */
async function postReading<T>(topic: ReadingTopic, body: string): Promise<T> {
  const res = await fetch(`/api/readings/${topic}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })
  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) throw new Error(json?.error || `Request failed (${res.status})`)
  return json.data as T
}

/**
 * Recent requests, so panels on one page that need the same reading (and tab
 * switches back to it) share one request. Keyed by plan too, so an upgrade refetches.
 */
const recent = new Map<string, Promise<unknown>>()
const RECENT_MAX = 24

function sharedReading<T>(topic: ReadingTopic, plan: string, body: string): Promise<T> {
  const key = `${topic}|${plan}|${body}`
  let p = recent.get(key) as Promise<T> | undefined
  if (!p) {
    p = postReading<T>(topic, body)
    p.catch(() => recent.delete(key))
    recent.set(key, p)
    if (recent.size > RECENT_MAX) recent.delete(recent.keys().next().value!)
  }
  return p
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
    let live = true
    setState(prev => ({ data: prev.data, error: null, loading: true }))
    sharedReading<T>(topic, plan, body)
      .then(data => { if (live) setState({ data, error: null, loading: false }) })
      .catch((err: unknown) => {
        if (live) setState({ data: null, error: err instanceof Error ? err.message : 'Request failed', loading: false })
      })
    return () => { live = false }
  }, [topic, body, enabled, status, plan])

  return state
}
