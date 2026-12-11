'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/muhurta/m1/M1Checklist.tsx
//  Verdict banner + one card per component (tithi, nakshatra,
//  tara, weekday and hora, yoga, karana and Bhadra, month, lagna,
//  Chapter 3 panchang yogas and general considerations),
//  each listing its checks with a status chip and time window.
// ─────────────────────────────────────────────────────────────

import { CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react'
import { formatInTimeZone } from 'date-fns-tz'
import type { M1Check, M1Group, M1Status } from '@/lib/engine/muhurtaM1/analyze'
import { SAMSKARA_SPECS } from '@/lib/engine/muhurtaM1/samskaraTables'
import type { MuhurtaM1Result } from './queries'
import { M1VerdictVisual } from './M1Visuals'
import { useM1Text } from './useM1Text'
import { cn } from '@/lib/ui/cn'
import css from './M1.module.css'

const GROUPS: M1Group[] = ['activity', 'marriage', 'samskara', 'advanced', 'tithi', 'nakshatra', 'tara', 'vaar', 'yoga', 'karana', 'month', 'lagna', 'yogas', 'general', 'transit']

const STATUS_ICON = { good: CheckCircle2, info: Info, caution: AlertTriangle, avoid: XCircle } as const
const STATUS_CLASS: Record<M1Status, string> = { good: css.good, info: css.info, caution: css.caution, avoid: css.avoid }

interface Props {
  data: MuhurtaM1Result
  tz: string
  place: string
}

export function M1Verdict({ data, tz, place, onPick }: Props & { onPick?: (date: string, time: string) => void }) {
  const x = useM1Text()
  const count = (s: M1Status) => data.checks.filter(c => c.status === s).length
  const Icon = STATUS_ICON[data.verdict]
  const blocker = data.blocker ? data.checks[data.blocker.index] : null
  const reason = blocker ? x.check(blocker, { yoga: data.facts.yoga.number, tz })[0] : null
  const next = data.next
  const nextTime = next ? x.time(next.at, tz) : ''
  return (
    <section className={cn(css.verdict, STATUS_CLASS[data.verdict])} aria-live="polite">
      <M1VerdictVisual data={data} verdict={data.verdict} />
      <div className={css.verdictCopy}>
        <div className={css.verdictTitleRow}>
          <Icon className={css.verdictIcon} aria-hidden />
          <h2 className={css.verdictTitle}>{x.t(`verdict.${data.verdict}`)}</h2>
        </div>
        <div className={css.verdictMeta}>
          {x.t('verdict.at', {
            date: new Intl.DateTimeFormat(x.tag, { timeZone: tz, dateStyle: 'medium' }).format(new Date(data.at)),
            time: x.time(data.at, tz),
            place,
          })}
        </div>
        {reason && (
          <div className={css.verdictReason}>
            <span className={css.label}>{x.t('verdict.mainReason')}</span>
            <span>{reason}</span>
            {data.blocker?.until != null && <span className={css.hint}>{x.t('verdict.lifts', { time: x.time(data.blocker.until, tz) })}</span>}
          </div>
        )}
        {data.verdict === 'avoid' && (next ? (
          <div className={css.verdictNext}>
            <span>{x.t('verdict.next', { time: nextTime, grade: x.t(`status.${next.verdict}`) })}</span>
            {onPick && (
              <button type="button" className="btn btn-sm"
                onClick={() => onPick(formatInTimeZone(next.at, tz, 'yyyy-MM-dd'), formatInTimeZone(next.at, tz, 'HH:mm'))}>
                {x.t('verdict.nextBtn', { time: nextTime })}
              </button>
            )}
          </div>
        ) : (
          <div className={css.hint}>{x.t('verdict.noNext')}</div>
        ))}
        <div className={css.verdictCounts}>
          {x.t('verdict.counts', { avoid: count('avoid'), caution: count('caution'), good: count('good') })}
        </div>
        <div className={css.hint}>{x.t('verdict.lagnaNote')}</div>
      </div>
    </section>
  )
}

export function M1Checklist(props: Omit<Props, 'place'> & { natalMoonSign?: number | null }) {
  const { data, tz } = props
  const x = useM1Text()
  const f = data.facts
  const span = (s: { start: number; end: number }) => x.t('facts.span', { start: x.clock(s.start, tz), end: x.clock(s.end, tz) })

  const factLine: Record<M1Group, string> = {
    tithi: x.t('facts.tithi', {
      paksha: x.t(`paksha.${f.tithi.paksha}`),
      name: x.tithi(f.tithi.number),
      group: x.t(`names.tithiGroup.${f.tithi.group}`),
      lord: x.t(`names.tithiLord.${f.tithi.lord}`),
      nature: x.t(`names.tithiNature.${f.tithi.nature}`),
    }),
    nakshatra: x.t('facts.nakshatra', {
      name: f.nakshatra.abhijit ? `${x.nakshatra(f.nakshatra.index)} · ${x.t('names.abhijit')}` : x.nakshatra(f.nakshatra.index),
      nature: x.nature(f.nakshatra.nature),
      stars: f.nakshatra.stars,
      shape: x.t(`names.shape.${f.nakshatra.shape}`),
      deity: x.t(`names.deity.${f.nakshatra.deity}`),
    }),
    tara: f.tara ? x.t('facts.tara', { tara: x.t(`names.tara.${f.tara.tara}`), triad: f.tara.triad }) : x.t('facts.noTara'),
    vaar: x.t('facts.vaar', {
      weekday: x.lists.weekday[f.vaar.number],
      lord: x.graha(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'][f.vaar.number]),
      hora: x.graha(f.hora.lord),
    }),
    yoga: x.t('facts.yoga', { name: x.lists.yoga[f.yoga.number - 1] }),
    karana: x.t('facts.karana', { name: x.t(`names.karana.${f.karana.name}`) }),
    month: x.t('facts.month', {
      lunar: x.lists.month[f.month.lunar],
      adhika: f.month.adhika ? x.t('facts.adhikaTag') : '',
      solar: x.t(`names.solarMonth.${f.month.solar}`),
    }),
    lagna: x.t('facts.lagna', {
      sign: x.lists.sign[f.lagna.sign - 1],
      mobility: x.t(`names.mobility.${f.lagna.mobility}`),
      element: x.t(`names.element.${f.lagna.element}`),
    }),
    yogas: x.t('facts.yogas', { yoga: x.yoga28(f.yoga28), sun: x.nakshatra(f.sun.abhijit ? 27 : f.sun.nakshatra) }),
    general: x.t('facts.general'),
    transit: f.transit && props.natalMoonSign
      ? x.t('facts.transit', { sign: x.lists.sign[props.natalMoonSign - 1] })
      : x.t('facts.noTransit'),
    samskara: f.samskara
      ? x.t('facts.samskara', {
        name: x.t(`names.samskara.${f.samskara}`),
        whom: x.t(`names.shuddhiOf.${SAMSKARA_SPECS[f.samskara].shuddhiOf}`),
      })
      : '',
    marriage: f.marriage ? x.t('facts.marriage', { name: x.t(`names.marriageEvent.${f.marriage}`) }) : '',
    activity: f.activity ? x.t('facts.activity', { name: x.t(`names.activity.${f.activity}`) }) : '',
    advanced: x.t('facts.advanced'),
  }
  const spanLine: Partial<Record<M1Group, string>> = {
    tithi: span(f.tithi),
    nakshatra: span(f.nakshatra),
    vaar: span(f.hora),
    yoga: span(f.yoga),
    karana: span(f.karana),
  }

  return (
    <div className={css.cards}>
      {GROUPS.filter(g => (g !== 'samskara' || f.samskara) && (g !== 'marriage' || f.marriage) && (g !== 'activity' || f.activity)).map(g => {
        const checks = data.checks.filter(c => c.group === g)
        const worst = (['avoid', 'caution', 'good'] as const).find(s => checks.some(c => c.status === s)) ?? 'info'
        return (
          <section key={g} className={cn(css.card, STATUS_CLASS[worst])}>
            <header className={css.cardHead}>
              <h3 className={css.cardTitle}>{x.t(`groups.${g}`)}</h3>
              {checks.length > 0 && <span className={cn(css.chip, STATUS_CLASS[worst])}>{x.t(`status.${worst}`)}</span>}
            </header>
            <div className={css.fact}>{factLine[g]}</div>
            {spanLine[g] && <div className={css.span}>{spanLine[g]}</div>}
            {checks.length > 0 && (
              <ul className={css.checks}>
                {checks.map((c, i) => <CheckRow key={`${c.id}-${i}`} check={c} yoga={f.yoga.number} tz={tz} />)}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}

function CheckRow({ check, yoga, tz }: { check: M1Check; yoga: number; tz: string }) {
  const x = useM1Text()
  const Icon = STATUS_ICON[check.status]
  const [first, ...rest] = x.check(check, { yoga, tz })
  return (
    <li className={cn(css.check, STATUS_CLASS[check.status])}>
      <Icon className={css.checkIcon} aria-label={x.t(`status.${check.status}`)} />
      <div className={css.grow}>
        <div>{first}</div>
        {rest.map(line => <div key={line} className={css.checkMore}>{line}</div>)}
        {check.window && (
          <div className={css.window}>{x.t('facts.window', { start: x.clock(check.window.start, tz), end: x.clock(check.window.end, tz) })}</div>
        )}
      </div>
    </li>
  )
}
