'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Today.tsx
//  "Muhurta for the day": the Vedic day's run of tithi, nakshatra,
//  yoga and karana, its special yogas, and every work sorted into
//  good / with care / avoid. Tapping a work opens it in the checker
//  at the day's best piece for it.
// ─────────────────────────────────────────────────────────────

import { addDays } from 'date-fns'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import type { M1Check, M1Status } from '@/lib/engine/muhurtaM1/analyze'
import type { M1TodayRun, M1TodayWork, M1WorkTopic } from '@/lib/engine/muhurtaM1/days'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { cn } from '@/lib/ui/cn'
import { useMuhurtaM1Today, type MuhurtaM1TodayParams } from './queries'
import { useM1Text } from './useM1Text'
import css from './M1.module.css'

const STATUS_CLASS: Record<M1Status, string> = { good: css.good, info: css.info, caution: css.caution, avoid: css.avoid }
const TOPIC_ORDER: readonly M1WorkTopic[] = ['samskaras', 'marriage', 'cremation', 'education', 'occupation', 'house', 'journey', 'royal', 'misc']

interface Props {
  params: Omit<MuhurtaM1TodayParams, 'date'>
  /** Day to show (YYYY-MM-DD); null until the browser knows today's date. */
  date: string | null
  today: string | null
  place: string
  onDate: (date: string) => void
  onPickWork: (work: M1TodayWork) => void
  /** Gold+: step to other days. Free sees today only (the API refuses other days). */
  canBrowse: boolean
}

function shiftDay(date: string, by: number, tz: string): string {
  return formatInTimeZone(addDays(fromZonedTime(`${date}T12:00:00`, tz), by), tz, 'yyyy-MM-dd')
}

export function M1Today({ params, date, today, place, onDate, onPickWork, canBrowse }: Props) {
  const x = useM1Text()
  const query = useMuhurtaM1Today({ ...params, date: date ?? '' }, date != null)
  const data = query.data
  const tz = params.tz

  const at = (ms: number) => (data && (ms >= data.nextSunrise || ms < data.sunrise) ? x.clock(ms, tz) : x.time(ms, tz))
  const runText = (runs: M1TodayRun[], name: (v: M1TodayRun['value']) => string) => runs
    .map((r, i) => (i === runs.length - 1 && r.end >= (data?.nextSunrise ?? 0)
      ? x.t('today.whole', { name: name(r.value) })
      : x.t('today.till', { name: name(r.value), time: at(r.end) })))
    .join(' → ')
  const checkLabel = (c: M1Check | null) => {
    if (!c) return ''
    if (c.id === 'anandadi') return x.yoga28(String(c.params?.yoga ?? ''))
    if (c.id === 'amritaSiddhi' && c.params?.guruPushya) return x.t('calendar.short.guruPushya')
    if (c.id === 'dosha') return x.t(`names.dashaDosha.${String(c.params?.dosha ?? '')}`)
    return x.t.has(`calendar.short.${c.id}`) ? x.t(`calendar.short.${c.id}`) : x.check(c, { yoga: 1, tz })[0]
  }
  const workName = (w: M1TodayWork) => x.t(w.kind === 'samskara'
    ? `names.samskara.${w.id}`
    : w.kind === 'marriage' ? `names.marriageEvent.${w.id}` : `names.activity.${w.id}`)

  const bucket = (grades: M1Status[]) => (data?.works ?? [])
    .filter(w => grades.includes(w.grade))
    .sort((a, b) => TOPIC_ORDER.indexOf(a.topic) - TOPIC_ORDER.indexOf(b.topic))
  const byTopic = (list: M1TodayWork[]) => TOPIC_ORDER
    .map(topic => ({ topic, list: list.filter(w => w.topic === topic) }))
    .filter(g => g.list.length > 0)

  const good = bucket(['good', 'info'])
  const care = bucket(['caution'])
  const avoid = bucket(['avoid'])

  // The avoid list reads by reason: one rule often bars many works on the same day.
  const byReason = (list: M1TodayWork[]) => {
    const groups = new Map<string, { label: string; detail: string; list: M1TodayWork[] }>()
    for (const w of list) {
      const label = checkLabel(w.bad) || x.t('today.otherReason')
      const g = groups.get(label) ?? { label, detail: w.bad ? x.check(w.bad, { yoga: 1, tz })[0] : '', list: [] }
      g.list.push(w)
      groups.set(label, g)
    }
    return [...groups.values()].sort((a, b) => b.list.length - a.list.length)
  }
  const avoidList = (list: M1TodayWork[]) => (
    <div className={css.todayGroups}>
      {byReason(list).map(g => (
        <div key={g.label} className={css.todayGroup}>
          <div className={css.eventGroupLabel}>{x.t('today.reasonHead', { reason: g.label, count: g.list.length })}</div>
          {g.detail && g.detail !== g.label && <p className={css.hint}>{g.detail}</p>}
          <div className={css.chips}>
            {g.list.map(w => (
              <button key={`${w.kind}-${w.id}`} type="button" className={cn(css.todayWork, STATUS_CLASS[w.grade])}
                onClick={() => onPickWork(w)}>
                <span>{workName(w)}</span>
                <span className={css.todayWorkMeta}>{x.t(`controls.topics.${w.topic}`)}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )

  const workList = (list: M1TodayWork[]) => (
    <div className={css.todayGroups}>
      {byTopic(list).map(g => (
        <div key={g.topic} className={css.todayGroup}>
          <div className={css.eventGroupLabel}>{x.t(`controls.topics.${g.topic}`)}</div>
          <div className={css.chips}>
            {g.list.map(w => (
              <button key={`${w.kind}-${w.id}`} type="button" className={cn(css.todayWork, STATUS_CLASS[w.grade])}
                onClick={() => onPickWork(w)}
                title={x.t('today.workTitle', { name: workName(w), time: at(w.start), end: at(w.end) })}>
                <span>{workName(w)}</span>
                <span className={css.todayWorkMeta}>{x.t('today.from', { time: at(w.start) })}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <section className={cn(css.block, css.today)} aria-labelledby="m1-today">
      <header className={css.calHead}>
        <div className={css.calHeadText}>
          <h2 id="m1-today" className={css.blockTitle}>{x.t('today.title')}</h2>
          {data && (
            <p className={css.hint}>
              {x.t('today.when', {
                date: new Intl.DateTimeFormat(x.tag, { timeZone: 'UTC', dateStyle: 'full' }).format(new Date(`${data.date}T00:00:00Z`)),
                place,
              })}
            </p>
          )}
        </div>
        {date && !canBrowse && (
          <Link href="/pricing" className={cn('btn btn-sm btn-ghost', css.calNavBtn)} data-upgrade-source="muhurta_today">
            <Lock aria-hidden size={13} />
            {x.t('today.otherDaysGold')}
          </Link>
        )}
        {date && canBrowse && (
          <div className={css.calNav}>
            <button type="button" className={cn('btn btn-sm btn-ghost', css.calNavBtn)} aria-label={x.t('today.prev')}
              onClick={() => onDate(shiftDay(date, -1, tz))}>
              <ChevronLeft aria-hidden size={16} />
            </button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={date === today} onClick={() => today && onDate(today)}>
              {x.t('today.today')}
            </button>
            <button type="button" className={cn('btn btn-sm btn-ghost', css.calNavBtn)} aria-label={x.t('today.next')}
              onClick={() => onDate(shiftDay(date, 1, tz))}>
              <ChevronRight aria-hidden size={16} />
            </button>
          </div>
        )}
      </header>

      {!data && query.isError && <p className={css.hint} role="alert">{x.t('errors.failed')}</p>}
      {!data && !query.isError && <PanelLoader minHeight={160} />}
      {data && (
        <div className={cn(css.todayBody, query.isFetching && css.calStale)} aria-busy={query.isFetching}>
          <dl className={css.todayLimbs}>
            <dt>{x.t('today.sun')}</dt>
            <dd>{x.t('today.sunTimes', { rise: x.time(data.sunrise, tz), set: x.time(data.sunset, tz) })}</dd>
            <dt>{x.t('today.month')}</dt>
            <dd>
              {x.t('facts.month', {
                lunar: x.lists.month[data.month.lunar],
                adhika: data.month.adhika ? x.t('facts.adhikaTag') : '',
                solar: x.t(`names.solarMonth.${data.month.solar}`),
              })}
            </dd>
            <dt>{x.lists.weekday[data.vaar]}</dt>
            <dd>{x.t('today.vaarNote')}</dd>
            <dt>{x.t('groups.tithi')}</dt>
            <dd>{runText(data.tithis, v => x.tithi(Number(v)))}</dd>
            <dt>{x.t('groups.nakshatra')}</dt>
            <dd>{runText(data.nakshatras, v => x.nakshatra(Number(v)))}</dd>
            <dt>{x.t('groups.yoga')}</dt>
            <dd>{runText(data.yogas, v => x.lists.yoga[Number(v) - 1])}</dd>
            <dt>{x.t('today.karana')}</dt>
            <dd>{runText(data.karanas, v => x.t(`names.karana.${String(v)}`))}</dd>
          </dl>

          <div className={css.todaySection}>
            <h3 className={css.stripTitle}>{x.t('today.yogasTitle')}</h3>
            {data.dayYogas.length === 0 ? <p className={css.hint}>{x.t('today.noYogas')}</p> : (
              <ul className={css.todayYogas}>
                {data.dayYogas.map((d, i) => (
                  <li key={`${d.check.id}-${i}`} className={cn(css.chip, STATUS_CLASS[d.check.status])}>
                    {checkLabel(d.check)}
                    {(d.start !== data.sunrise || d.end !== data.nextSunrise) && (
                      <span className={css.todayWorkMeta}>{x.t('today.span', { start: at(d.start), end: at(d.end) })}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <p className={css.hint}>{x.t('today.workHint')}</p>
          <div className={css.todaySection}>
            <h3 className={cn(css.stripTitle, css.good)}>{x.t('today.doTitle', { count: good.length })}</h3>
            {good.length ? workList(good) : <p className={css.hint}>{x.t('today.none')}</p>}
          </div>
          <div className={css.todaySection}>
            <h3 className={cn(css.stripTitle, css.caution)}>{x.t('today.careTitle', { count: care.length })}</h3>
            {care.length ? workList(care) : <p className={css.hint}>{x.t('today.none')}</p>}
          </div>
          <details className={css.todaySection}>
            <summary className={cn(css.stripTitle, css.avoid)}>{x.t('today.avoidTitle', { count: avoid.length })}</summary>
            {avoid.length ? avoidList(avoid) : <p className={css.hint}>{x.t('today.none')}</p>}
          </details>
        </div>
      )}
    </section>
  )
}
