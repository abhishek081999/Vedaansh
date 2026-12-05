'use client'
import { ApiError, apiFetch } from '@/lib/query/api'
// ─────────────────────────────────────────────────────────────
//  src/features/home/useChartActions.ts
//  Save / update, share and add-to-CRM for the chart workspace
//  toolbar. Failures surface as `notice` instead of vanishing.
// ─────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChartOutput } from '@/types/astrology'
import { track } from '@/lib/monitoring/analytics'

export type ChartActionNotice =
  | { kind: 'saveLimit'; limit?: number }
  | { kind: 'saveFailed' }
  | { kind: 'shareFailed' }
  | { kind: 'crmFailed'; message?: string }
  | { kind: 'crmExisting' }

/** Short-lived success confirmation (rendered as a toast). */
export type ChartActionToast = { kind: 'saved' | 'updated' | 'linkCopied' | 'crmDone'; id: number }

/** Identity of a chart for "is this a different chart?" checks. */
export function chartKeyOf(chart: ChartOutput | null): string {
  return chart ? `${chart.meta.name}|${chart.meta.birthDate}|${chart.meta.birthTime}` : ''
}

/** Maps a failed save request to the notice shown above the chart. */
export function saveErrorNotice(e: unknown): ChartActionNotice {
  const body = e instanceof ApiError ? e.body : null
  if (body?.limitReached) {
    const limit = typeof body.limit === 'number' ? body.limit : undefined
    track('chart_save_limit_reached', { limit: limit ?? null })
    return { kind: 'saveLimit', limit }
  }
  return { kind: 'saveFailed' }
}

/** Query string matches BirthForm URL hydration (`name`, `birthDate`, … `tz`). */
export function buildChartShareUrl(chart: ChartOutput, hindi = false): string {
  const m = chart.meta
  const q = new URLSearchParams({
    name: m.name,
    birthDate: m.birthDate,
    birthTime: m.birthTime,
    birthPlace: m.birthPlace,
    lat: String(m.latitude),
    lng: String(m.longitude),
    tz: m.timezone,
  })
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}${hindi ? '/hi' : '/'}?${q.toString()}`
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.left = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

export interface UseChartActionsArgs {
  chart: ChartOutput | null
  chartTags: string[]
  savedChartId: string | null
  isSavedChart: boolean
  hindi: boolean
  /** Called with the new id after a first save (e.g. to put it in the URL). */
  onSavedNew?: (chartId: string) => void
}

export function useChartActions({
  chart,
  chartTags,
  savedChartId,
  isSavedChart,
  hindi,
  onSavedNew,
}: UseChartActionsArgs) {
  const [saving, setSaving] = useState(false)
  const [saveDone, setSaveDone] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const [crmSaving, setCrmSaving] = useState(false)
  const [crmDone, setCrmDone] = useState(false)
  const [notice, setNotice] = useState<ChartActionNotice | null>(null)
  const [toast, setToast] = useState<ChartActionToast | null>(null)
  const timers = useRef<number[]>([])
  const toastSeq = useRef(0)
  /** A save error reported for a chart that is about to be shown (see reportSaveError). */
  const pendingNotice = useRef<{ key: string; notice: ChartActionNotice } | null>(null)

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  // A different chart starts with a clean slate.
  // A save error reported for the incoming chart survives this reset.
  const chartKey = chartKeyOf(chart)
  useEffect(() => {
    const pending = pendingNotice.current
    pendingNotice.current = null
    setNotice(pending?.key === chartKey ? pending.notice : null)
    setCrmDone(false)
  }, [chartKey])

  /**
   * Shows a save failure from outside the toolbar (the birth form's Save to
   * Library step). `forChart` is the chart being committed alongside it.
   */
  const reportSaveError = useCallback((e: unknown, forChart: ChartOutput) => {
    const next = saveErrorNotice(e)
    pendingNotice.current = { key: chartKeyOf(forChart), notice: next }
    setNotice(next)
  }, [])

  const dismissNotice = useCallback(() => setNotice(null), [])
  const dismissToast = useCallback(() => setToast(null), [])
  const showToast = (kind: ChartActionToast['kind']) => {
    const id = ++toastSeq.current
    setToast({ kind, id })
    later(() => setToast((cur) => (cur?.id === id ? null : cur)), 3500)
  }

  async function handleSave(type: 'regular' | 'personal' = 'regular'): Promise<string | null> {
    if (!chart || saving) return savedChartId
    setSaving(true)
    setNotice(null)
    const payload = {
      name:       chart.meta.name,
      birthDate:  chart.meta.birthDate,
      birthTime:  chart.meta.birthTime,
      birthPlace: chart.meta.birthPlace,
      latitude:   chart.meta.latitude,
      longitude:  chart.meta.longitude,
      timezone:   chart.meta.timezone,
      gender:     chart.meta.gender,
      settings:   chart.meta.settings,
      isPersonal: type === 'personal',
      tags:       chartTags,
    }
    try {
      const json = isSavedChart
        ? await apiFetch<{ chartId?: string }>(`/api/chart/${savedChartId}`, { method: 'PATCH', json: payload })
        : await apiFetch<{ chartId?: string }>('/api/chart/save', { method: 'POST', json: payload })
      const nextId = isSavedChart
        ? String(savedChartId)
        : (json.chartId ? String(json.chartId) : null)
      if (!isSavedChart && nextId) onSavedNew?.(nextId)
      setSaveDone(true)
      track('chart_saved', { mode: isSavedChart ? 'update' : 'new', personal: type === 'personal' })
      showToast(isSavedChart ? 'updated' : 'saved')
      later(() => setSaveDone(false), 4000)
      return nextId
    } catch (e) {
      console.error('Save failed', e)
      setNotice(saveErrorNotice(e))
      return null
    } finally {
      setSaving(false)
    }
  }

  /**
   * `native`: on phones, open the OS share sheet (WhatsApp etc.) when the
   * browser supports it; everywhere else, copy the link.
   */
  async function handleShare(native = false) {
    if (!chart) return
    const url = buildChartShareUrl(chart, hindi)
    if (native && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: chart.meta.name, url })
        return
      } catch (e) {
        // User closed the sheet — nothing to do. Other errors fall back to copy.
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    if (await copyText(url)) {
      setShareCopied(true)
      showToast('linkCopied')
      later(() => setShareCopied(false), 2500)
    } else {
      setNotice({ kind: 'shareFailed' })
    }
  }

  async function handleSaveToCRM() {
    if (!chart || crmSaving || crmDone) return
    setCrmSaving(true)
    setNotice(null)
    try {
      const json = await apiFetch<{ existing?: boolean }>('/api/clients', {
        method: 'POST',
        json: {
          name:       chart.meta.name,
          birthDate:  chart.meta.birthDate,
          birthTime:  chart.meta.birthTime,
          birthPlace: chart.meta.birthPlace,
          latitude:   chart.meta.latitude,
          longitude:  chart.meta.longitude,
          timezone:   chart.meta.timezone,
          gender:     chart.meta.gender,
          status:     'active',
        },
      })
      // Stays "done" for this chart — adding the same client again is a no-op.
      setCrmDone(true)
      if (json.existing) setNotice({ kind: 'crmExisting' })
      else showToast('crmDone')
    } catch (e) {
      console.error('CRM Save failed', e)
      setNotice({
        kind: 'crmFailed',
        message: e instanceof ApiError ? e.message : undefined,
      })
    } finally {
      setCrmSaving(false)
    }
  }

  return {
    saving,
    saveDone,
    shareCopied,
    crmSaving,
    crmDone,
    notice,
    dismissNotice,
    toast,
    dismissToast,
    handleSave,
    handleShare,
    handleSaveToCRM,
    reportSaveError,
  }
}
