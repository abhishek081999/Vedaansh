'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Calendar.tsx
//  Month grid for M1: each Vedic day split where the tithi or
//  nakshatra changes, coloured by grade. With a work selected,
//  ranks the best segments of the month for one-tap election.
// ─────────────────────────────────────────────────────────────

import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { M1Check, M1Status } from '@/lib/engine/muhurtaM1/analyze'
import type { M1DaySegment } from '@/lib/engine/muhurtaM1/days'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { cn } from '@/lib/ui/cn'
import { useMuhurtaM1Days, type MuhurtaM1DaysParams } from './queries'
import { useM1Text } from './useM1Text'
import css from './M1.module.css'

const STATUS_CLASS: Record<M1Status, string> = { good: css.good, info: css.info, caution: css.caution, avoid: css.avoid }
const GRADE_RANK: Record<M1Status, number> = { good: 0, info: 1, caution: 2, avoid: 3 }
const BEST_LIMIT = 5

interface Props {
  params: Omit<MuhurtaM1DaysParams, 'month'>
  /** Month to open first (YYYY-MM). */
  initialMonth: string
  /** Selected moment, to mark its day. */
  selectedDate: string
  selectedTime?: string
  /** True when a samskara / marriage / activity is selected. */
  hasWork?: boolean
  /** Display name of the selected work, for the best-window strip. */
  workLabel?: string | null
  onPick: (date: string, time: string) => void
}

function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + by, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function rankScore(s: M1DaySegment): number {
  // Prefer good grade, then fewer avoids/cautions, then more goods.
  return GRADE_RANK[s.grade] * 1000 + s.counts.avoid * 40 + s.counts.caution * 10 - s.counts.good
}

export function M1Calendar({
  params, initialMonth, selectedDate, selectedTime, hasWork, workLabel, onPick,
}: Props) {
  const x = useM1Text()
  const [month, setMonth] = useState(initialMonth)
  const query = useMuhurtaM1Days({ ...params, month })
  const weekShort = x.t.raw('calendar.weekShort') as string[]

  const label = (c: M1Check | null) => {
    if (!c) return ''
    if (c.id === 'anandadi') return x.yoga28(String(c.params?.yoga ?? ''))
    if (c.id === 'amritaSiddhi' && c.params?.guruPushya) return x.t('calendar.short.guruPushya')
    if (c.id === 'dosha') return x.t(`names.dashaDosha.${String(c.params?.dosha ?? '')}`)
    return x.t.has(`calendar.short.${c.id}`) ? x.t(`calendar.short.${c.id}`) : x.t(`groups.${c.group}`)
  }
  const title = new Intl.DateTimeFormat(x.tag, { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${month}-01T00:00:00Z`))

  const days = query.data?.month === month ? query.data.days : query.data?.days
  const lead = days?.length ? new Date(`${days[0].date}T00:00:00Z`).getUTCDay() : 0

  const best = useMemo(() => {
    if (!days || !hasWork) return [] as M1DaySegment[]
    return days
      .flatMap(d => d.segments)
      .filter(s => s.grade === 'good' || s.grade === 'info')
      .sort((a, b) => rankScore(a) - rankScore(b) || a.start - b.start)
      .slice(0, BEST_LIMIT)
  }, [days, hasWork])

  const dayName = (date: string) => new Intl.DateTimeFormat(x.tag, { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
  const segText = (date: string, s: M1DaySegment) => x.t('calendar.part', {
    date: dayName(date),
    time: x.time(s.start, params.tz),
    grade: x.t(`status.${s.grade}`),
    good: label(s.good),
    bad: label(s.bad),
  })
  const isSelected = (s: M1DaySegment) => s.date === selectedDate && (!selectedTime || s.time === selectedTime)

  return (
    <section className={cn(css.calendar, hasWork && css.calendarHero)} aria-labelledby="m1-calendar-title">
      <header className={css.calHead}>
        <div className={css.calHeadText}>
          <h2 id="m1-calendar-title" className={css.cardTitle}>{x.t('calendar.title')}</h2>
          {hasWork && workLabel && (
            <p className={css.calWork}>{x.t('calendar.forWork', { work: workLabel })}</p>
          )}
        </div>
        <div className={css.calNav}>
          <button type="button" className={cn('btn btn-sm btn-ghost', css.calNavBtn)} aria-label={x.t('calendar.prev')}
            onClick={() => setMonth(m => shiftMonth(m, -1))}>
            <ChevronLeft aria-hidden size={16} />
          </button>
          <span className={css.calMonth} aria-live="polite">{title}</span>
          <button type="button" className={cn('btn btn-sm btn-ghost', css.calNavBtn)} aria-label={x.t('calendar.next')}
            onClick={() => setMonth(m => shiftMonth(m, 1))}>
            <ChevronRight aria-hidden size={16} />
          </button>
        </div>
      </header>
      <p className={css.hint}>{hasWork ? x.t('calendar.hintWork') : x.t('calendar.hint')}</p>
      <div className={css.calLegend} aria-hidden>
        {(['good', 'info', 'caution', 'avoid'] as const).map(s => (
          <span key={s} className={cn(css.calLegendKey, STATUS_CLASS[s])}>
            <i className={css.calLegendDot} />
            {x.t(`status.${s}`)}
          </span>
        ))}
      </div>

      {hasWork && days && (
        <div className={css.bestStrip} aria-label={x.t('calendar.bestAria')}>
          <div className={css.bestHead}>{x.t('calendar.bestTitle')}</div>
          {best.length === 0 ? (
            <p className={css.hint}>{x.t('calendar.bestEmpty')}</p>
          ) : (
            <ul className={css.bestList}>
              {best.map((s, i) => (
                <li key={`${s.start}-${i}`}>
                  <button
                    type="button"
                    className={cn(css.bestItem, STATUS_CLASS[s.grade], isSelected(s) && css.bestItemOn)}
                    onClick={() => onPick(s.date, s.time)}
                  >
                    <span className={css.bestRank}>{x.t('calendar.bestRank', { n: i + 1 })}</span>
                    <span className={css.bestWhen}>
                      {dayName(s.date)} · {x.time(s.start, params.tz)}
                    </span>
                    <span className={css.bestMeta}>
                      {x.tithi(s.tithi)} · {x.nakshatra(s.nakshatra)}
                      {s.good ? ` · ${label(s.good)}` : ''}
                    </span>
                    <span className={cn(css.bestGrade, STATUS_CLASS[s.grade])}>{x.t(`status.${s.grade}`)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!days && query.isPending && (
        <>
          <span className={css.hint}>{x.t('calendar.loading')}</span>
          <PanelLoader minHeight={240} />
        </>
      )}
      {days && (
        <div className={css.calScroll}>
        <div className={cn(css.calGrid, query.isFetching && css.calStale)} role="grid" aria-busy={query.isFetching}>
          {weekShort.map(w => <div key={w} className={css.calWeek} role="columnheader">{w}</div>)}
          {Array.from({ length: lead }, (_, i) => <div key={`lead-${i}`} aria-hidden />)}
          {days.map(d => (
            <div key={d.date} role="gridcell"
              className={cn(css.calDay, STATUS_CLASS[d.grade], d.date === selectedDate && css.calDaySelected)}>
              <div className={css.calDate}>{Number(d.date.slice(8))}</div>
              {d.segments.map(s => (
                <button key={s.start} type="button"
                  className={cn(css.calSeg, STATUS_CLASS[s.grade], isSelected(s) && css.calSegOn)}
                  title={segText(d.date, s)} aria-label={segText(d.date, s)} onClick={() => onPick(s.date, s.time)}>
                  <span className={css.calSegTime}>{x.t('calendar.from', { time: x.time(s.start, params.tz) })}</span>
                  <span className={css.calSegSub}>{x.tithi(s.tithi)} · {x.nakshatra(s.nakshatra)}</span>
                  {s.good && <span className={css.calGood}>{label(s.good)}</span>}
                  {s.bad && <span className={css.calBad}>{label(s.bad)}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
        </div>
      )}
    </section>
  )
}
