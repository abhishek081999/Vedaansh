'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/ChakraPracticeTracker.tsx
//  21- or 43-day chakra practice (Gold+): a daily bija-mantra sitting
//  for one chakra ("chakra.<id>" in remedyPractices). Same storage and
//  rules as the planetary remedy tracker: only today can be ticked and
//  a missed day restarts the run; the server enforces both.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { apiErrorMessage, apiFetch, ApiError } from '@/lib/query/api'
import { usePracticesQuery } from '@/lib/query/remedies'
import { lkChartKey } from '@/lib/engine/lalKitab/chartKey'
import {
  chakraPracticesFor,
  describePractice,
  getRemedyPractice,
  isChakraPractice,
  type ChakraPracticeId,
} from '@/lib/engine/remedyPractices'
import { cn } from '@/lib/ui/cn'
import { CHAKRA_HUE } from './chakraVisuals'
import css from './SevenChakrasPanel.module.css'

interface PracticeRow {
  _id: string
  practiceId: string
  days: boolean[]
  status: 'active' | 'completed' | 'abandoned'
  todayIndex: number
  missed: boolean
  over: boolean
  practiceDay: boolean
}

function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return undefined
  }
}

interface Props {
  chart: ChartOutput
  gold: boolean
  /** Chakras weakest first; the first is suggested. */
  order: readonly ChakraPracticeId[]
  nameOf: (id: ChakraPracticeId) => string
}

export function ChakraPracticeTracker({ chart, gold, order, nameOf }: Props) {
  const t = useTranslations('chart.sevenChakras')
  const tt = useTranslations('planetsB.remedies.tracker')
  const { lang } = useLang()
  const chartKey = lkChartKey(chart.meta)
  const [busy, setBusy] = useState(false)
  const [actionError, setError] = useState<string | null>(null)
  const [picked, setPicked] = useState<ChakraPracticeId | null>(null)
  const [length, setLength] = useState(21)

  const practices = usePracticesQuery<PracticeRow>(chartKey, gold)
  const rows = useMemo(() => (practices.data ?? []).filter(r => isChakraPractice(r.practiceId)), [practices.data])
  const error = actionError ?? (practices.isError ? apiErrorMessage(practices.error, tt('loadFail')) : null)

  const chakra = picked ?? order[0] ?? 'muladhara'
  const option = chakraPracticesFor([chakra], lang)[0]
  const running = new Set(rows.filter(r => r.status === 'active').map(r => r.practiceId))

  const send = async (url: string, method: string, body?: unknown) => {
    setBusy(true)
    setError(null)
    try {
      await apiFetch(url, { method, json: body || undefined })
    } catch (e) {
      setError(e instanceof ApiError && typeof e.body?.error === 'string' ? e.body.error : tt('updateFail'))
    }
    try {
      await practices.refetch()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={css.card}>
      <h4 className={css.cardTitle}>{t('trackerTitle')}</h4>
      <p className={css.muted}>{t('trackerHint')}</p>

      {!gold ? (
        <p className={css.lockLine}><Lock size={12} aria-hidden /> {t('trackerLocked')}</p>
      ) : (
        <div className={css.trackerBody}>
          {error && <p role="alert" className={css.trackerError}>{error}</p>}

          {rows.map(r => {
            const def = getRemedyPractice(r.practiceId)
            if (!def?.chakra) return null
            const view = describePractice(def, lang)
            const done = r.days.filter(Boolean).length
            return (
              <article key={r._id} className={css.run} style={{ ['--c' as string]: CHAKRA_HUE[def.chakra] }}>
                <header className={css.runHead}>
                  <strong>{view.title}</strong>
                  <span className={css.muted}>{tt('progress', { done, total: r.days.length, unit: tt('unitDay') })}</span>
                </header>
                <div className={css.runBar} aria-hidden>
                  <i style={{ width: `${(done / r.days.length) * 100}%` }} />
                </div>
                <p className={cn(css.runState, r.missed && css.neg, r.status === 'completed' && css.pos)} role={r.missed ? 'alert' : undefined}>
                  {r.status === 'completed'
                    ? tt('completed')
                    : r.missed
                      ? tt('missed')
                      : r.days[r.todayIndex] ? tt('todayDone') : tt('todayOpen')}
                </p>
                <div role="group" aria-label={tt('daysLabel')} className={css.days}>
                  {r.days.map((ok, i) => {
                    const isToday = i === r.todayIndex && !r.over
                    const lost = !ok && i < r.todayIndex
                    return (
                      <button
                        key={i}
                        type="button"
                        className={cn(css.day, ok && css.dayDone, lost && css.dayLost, isToday && css.dayToday)}
                        disabled={busy || !isToday || r.missed}
                        aria-pressed={ok}
                        aria-current={isToday ? 'date' : undefined}
                        aria-label={tt(lost ? 'missedN' : 'dayN', { n: i + 1 })}
                        onClick={() => void send(`/api/remedies/practices/${r._id}`, 'PATCH', { action: ok ? 'untick' : 'tick', dayIndex: i })}
                      >
                        {i + 1}
                      </button>
                    )
                  })}
                </div>
                <div className={css.runActions}>
                  <button type="button" className={css.linkBtn} disabled={busy} onClick={() => void send(`/api/remedies/practices/${r._id}`, 'PATCH', { action: 'restart' })}>{tt('restart')}</button>
                  <button type="button" className={css.linkBtn} disabled={busy} onClick={() => void send(`/api/remedies/practices/${r._id}`, 'PATCH', { action: 'abandon' })}>{tt('stop')}</button>
                </div>
              </article>
            )
          })}

          <div className={css.startRow} style={{ ['--c' as string]: CHAKRA_HUE[chakra] }}>
            <label className={css.dateLabel}>
              {t('trackerChakra')}
              <select className={css.dateInput} value={chakra} onChange={e => setPicked(e.target.value as ChakraPracticeId)}>
                {order.map((id, i) => (
                  <option key={id} value={id}>{nameOf(id)}{i === 0 ? ` · ${tt('suggested')}` : ''}</option>
                ))}
              </select>
            </label>
            <label className={css.dateLabel}>
              {tt('length')}
              <select className={css.dateInput} value={length} onChange={e => setLength(Number(e.target.value))}>
                {option.lengths.map(n => <option key={n} value={n}>{tt('nDays', { n })}</option>)}
              </select>
            </label>
            <button
              type="button"
              className={css.startBtn}
              disabled={busy || running.has(option.id)}
              onClick={() => void send('/api/remedies/practices', 'POST', { chartKey, practiceId: option.id, length, timeZone: browserTimeZone() })}
            >
              {running.has(option.id) ? tt('running') : tt('start')}
            </button>
          </div>
          <p className={css.text}><strong>{option.title}.</strong> {option.how}</p>
          <p className={css.muted}>{tt('rules')}</p>
        </div>
      )}
    </section>
  )
}
