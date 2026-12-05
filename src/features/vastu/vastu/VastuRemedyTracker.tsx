'use client'
// ─────────────────────────────────────────────────────────────
//  Vastu remedy tracker (Gold+). A daily zone practice for 21 or
//  40 days, stored by the shared /api/remedies/practices backend.
//  Only today can be ticked; a missed day forces a restart (the
//  server enforces this in the tracker's time zone).
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { lkChartKey } from '@/lib/engine/lalKitab/chartKey'
import { apiFetch } from '@/lib/query/api'
import { usePracticesQuery } from '@/lib/query/remedies'
import {
  describePractice, getRemedyPractice, isVastuPractice, vastuPracticesFor, type VastuPracticeZone,
} from '@/lib/engine/remedyPractices'
import { cn } from '@/lib/ui/cn'
import css from './VastuRemedyTracker.module.css'

interface PracticeRow {
  _id: string
  practiceId: string
  days: boolean[]
  status: 'active' | 'completed' | 'abandoned'
  todayIndex: number
  missed: boolean
  over: boolean
  canTick: boolean
}


function browserTimeZone(): string | undefined {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch { return undefined }
}

interface Props {
  chart: ChartOutput
  /** Zones weakest first; the first two are marked as suggested. */
  zoneOrder: VastuPracticeZone[]
  zoneScore: (zone: string) => number | undefined
  dirName: (code: string) => string
}

export function VastuRemedyTracker({ chart, zoneOrder, zoneScore, dirName }: Props) {
  const t = useTranslations('vastu.tracker')
  const lang = useLocale() === 'hi' ? 'hi' : 'en'
  const chartKey = lkChartKey(chart.meta)
  const [busy, setBusy] = useState(false)
  const [actionError, setError] = useState<string | null>(null)
  const [zone, setZone] = useState<VastuPracticeZone>(zoneOrder[0] ?? 'NE')
  const [length, setLength] = useState(21)

  const practices = usePracticesQuery<PracticeRow>(chartKey)
  const rows = useMemo(() => (practices.data ?? []).filter(r => isVastuPractice(r.practiceId)), [practices.data])
  const error = actionError ?? (practices.isError ? t('loadFail') : null)
  const load = practices.refetch

  const send = async (url: string, method: string, body?: unknown) => {
    setBusy(true)
    setError(null)
    try {
      try {
        await apiFetch(url, { method, json: body || undefined })
      } catch {
        setError(t('updateFail'))
      }
      await load()
    } catch {
      setError(t('updateFail'))
    } finally {
      setBusy(false)
    }
  }

  const option = useMemo(() => vastuPracticesFor([zone], lang)[0], [zone, lang])
  const running = new Set(rows.filter(r => r.status === 'active').map(r => r.practiceId))

  return (
    <section className={cn('card', css.card)} aria-labelledby="vastu-tracker-title">
      <h3 id="vastu-tracker-title" className={css.title}>{t('title')}</h3>
      <p className={cn(css.small, css.subtitle)}>{t('subtitle')}</p>

      {error && <p role="alert" className={cn(css.small, css.error)}>{error}</p>}

      <div className={css.list}>
        {rows.length === 0 && <p className={css.small}>{t('none')}</p>}
        {rows.map(r => {
          const def = getRemedyPractice(r.practiceId)
          if (!def) return null
          const view = describePractice(def, lang)
          const done = r.days.filter(Boolean).length
          const status = r.status === 'completed' ? t('completed') : r.missed ? t('missed') : r.days[r.todayIndex] ? t('todayDone') : t('todayOpen')
          const statusClass = r.status === 'completed' ? css.statusDone : r.missed ? css.statusMissed : undefined
          return (
            <article key={r._id} className={css.box}>
              <div className={css.rowHead}>
                <strong className={css.name}>{view.title}</strong>
                <span className={css.small}>{t('progress', { done, total: r.days.length })}</span>
              </div>
              <div className={css.mantra}>{view.mantra}</div>
              <p className={css.small}>{view.how}</p>
              <p role={r.missed ? 'alert' : undefined} className={cn(css.small, css.status, statusClass)}>{status}</p>
              <div role="group" aria-label={t('daysLabel')} className={css.days}>
                {r.days.map((ok, i) => {
                  const isToday = i === r.todayIndex && !r.over
                  const lost = !ok && i < r.todayIndex
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={busy || !isToday || r.missed || r.status !== 'active'}
                      aria-pressed={ok}
                      aria-current={isToday ? 'date' : undefined}
                      aria-label={t(lost ? 'missedN' : 'dayN', { n: i + 1 })}
                      onClick={() => void send(`/api/remedies/practices/${r._id}`, 'PATCH', { action: ok ? 'untick' : 'tick', dayIndex: i })}
                      className={cn(css.day, isToday && css.dayToday, lost && css.dayLost, ok && css.dayOk, isToday && !busy && css.dayActive)}
                    >
                      {i + 1}
                    </button>
                  )
                })}
              </div>
              <div className={css.actions}>
                <button type="button" className={css.btn} disabled={busy} onClick={() => void send(`/api/remedies/practices/${r._id}`, 'PATCH', { action: 'restart' })}>{t('restart')}</button>
                <button type="button" className={css.btn} disabled={busy} onClick={() => void send(`/api/remedies/practices/${r._id}`, 'PATCH', { action: 'abandon' })}>{t('stop')}</button>
              </div>
            </article>
          )
        })}

        {/* Start a new practice */}
        <div className={css.box}>
          <strong className={css.startTitle}>{t('startTitle')}</strong>
          <div role="radiogroup" aria-label={t('zone')} className={css.zones}>
            {zoneOrder.map((z, i) => {
              const on = z === zone
              const score = zoneScore(z)
              return (
                <button key={z} type="button" role="radio" aria-checked={on} onClick={() => setZone(z)}
                  className={cn(css.btn, css.zone, on && css.zoneOn)}>
                  {dirName(z)}{score !== undefined ? ` · ${score}%` : ''}{i < 2 ? ` · ${t('suggested')}` : ''}
                </button>
              )
            })}
          </div>
          <div className={css.optionTitle}>{option.title}</div>
          <div className={css.optionMantra}>{option.mantra}</div>
          <p className={css.small}>{option.how}</p>
          <div className={css.startRow}>
            <select value={length} onChange={e => setLength(Number(e.target.value))} aria-label={t('length')}
              className={css.select}>
              {option.lengths.map(n => <option key={n} value={n}>{t('nDays', { n })}</option>)}
            </select>
            <button type="button" disabled={busy || running.has(option.id)}
              onClick={() => void send('/api/remedies/practices', 'POST', { chartKey, practiceId: option.id, length, timeZone: browserTimeZone() })}
              className={cn(css.btn, css.start)}>
              {running.has(option.id) ? t('running') : t('start')}
            </button>
          </div>
        </div>
      </div>
      <p className={cn(css.small, css.rules)}>{t('rules')}</p>
    </section>
  )
}
