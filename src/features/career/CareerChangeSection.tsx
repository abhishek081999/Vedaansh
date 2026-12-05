'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/career/CareerChangeSection.tsx
//  "Change & switch" tab of the career desk: job stability,
//  switch timing windows, job vs business, risks, promotion,
//  transfer, side income, reskilling, satisfaction, late career.
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type {
  CareerChangeAnalysis,
  ChangeCard,
  ChangeTone,
  ChangeWindowKind,
  CheckVerdict,
  WindowChecks,
} from '@/lib/engine/careerChange'
import { cn } from '@/lib/ui/cn'
import css from './CareerChangeSection.module.css'

const VERDICT_MARK: Record<CheckVerdict, string> = {
  agrees: '✓',
  disagrees: '✕',
  neutral: '·',
}

const VERDICT_CLASS: Record<CheckVerdict, string> = {
  agrees: css.vAgrees,
  disagrees: css.vDisagrees,
  neutral: css.vNeutral,
}

const TONE_CLASS: Record<ChangeTone, string> = {
  supportive: css.toneSupportive,
  caution: css.toneCaution,
  mixed: css.toneMixed,
}

const KIND_CLASS: Record<ChangeWindowKind, string> = {
  switch: css.kindSwitch,
  rise: css.kindRise,
  caution: css.kindCaution,
  steady: css.kindSteady,
}

const FILTERS: ('all' | ChangeWindowKind)[] = ['all', 'switch', 'rise', 'caution', 'steady']

function Checks({ checks, labels }: { checks: WindowChecks; labels: Record<'d10' | 'kp' | 'gochar', string> }) {
  const rows = (['d10', 'kp', 'gochar'] as const).flatMap(k => (checks[k] ? [{ k, c: checks[k]! }] : []))
  if (!rows.length) return null
  return (
    <div className={css.checks}>
      <div className={css.checksRow}>
        {rows.map(({ k, c }) => (
          <span
            key={k}
            title={c.line}
            className={cn(css.badge, VERDICT_CLASS[c.verdict])}
          >
            {labels[k]} {VERDICT_MARK[c.verdict]}
          </span>
        ))}
      </div>
      {rows.map(({ k, c }) => (
        <span key={k} className={css.checkLine}>{c.line}</span>
      ))}
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn('label-caps', css.label)}>
      {children}
    </div>
  )
}

function Card({ c }: { c: ChangeCard }) {
  return (
    <article className={cn(css.card, TONE_CLASS[c.tone])}>
      <Label>{c.title}</Label>
      <div className={css.answer}>{c.answer}</div>
      <p className={css.reading}>{c.reading}</p>
      {c.factors.length > 0 && (
        <ul className={css.factors}>
          {c.factors.map((f, i) => <li key={i}>{f}</li>)}
        </ul>
      )}
    </article>
  )
}

/** Gold "Change & switch" tab. `data` is built on the server with today's sky and the slow-planet spans. */
export function CareerChangeSection({ data }: { data: CareerChangeAnalysis | null }) {
  const t = useTranslations('careerProfession.change')
  const [filter, setFilter] = useState<'all' | ChangeWindowKind>('all')
  if (!data) return null
  const checkLabels = { d10: t('checkD10'), kp: t('checkKp'), gochar: t('checkGochar') }
  const shown = data.windows.filter(w => filter === 'all' || w.kind === filter)

  return (
    <div className={css.root}>
      <article className={css.hero}>
        <Label>{t('title')}</Label>
        <h3 className={css.headline}>{data.headline}</h3>
        <p className={css.summary}>{data.summary}</p>
        <div className={css.meterWrap}>
          <div className={css.meterLabels}>
            <span>{t('stable')}</span>
            <span>{t('stabilityScore', { score: data.stability.score })}</span>
            <span>{t('mobile')}</span>
          </div>
          <div className={css.meterTrack} role="img" aria-label={t('stabilityAria', { score: data.stability.score })}>
            <div className={css.meterFill} style={{ width: `${data.stability.score * 10}%` }} />
          </div>
        </div>
      </article>

      <div className={css.grid}>
        <Card c={data.now} />
        {data.sky ? <Card c={data.sky} /> : (
          <article className={css.skyLoading}>
            {t('skyLoading')}
          </article>
        )}
      </div>

      {data.bestSwitch && (
        <article className={css.bestSwitch}>
          <Label>{t('bestSwitch')}</Label>
          <div className={css.bestTitle}>
            {data.bestSwitch.label} · {data.bestSwitch.start} → {data.bestSwitch.end}
          </div>
          <p className={css.bestNote}>
            {t('bestSwitchChecks', { agree: data.bestSwitch.checks.agree, available: data.bestSwitch.checks.available })}
          </p>
        </article>
      )}

      <Label>{t('windows')}</Label>
      <div role="group" aria-label={t('filterAria')} className={css.filters}>
        {FILTERS.map(f => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(css.filterBtn, filter === f && css.on)}
          >
            {t(`filter.${f}`)}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className={css.noWindows}>{t('noWindows')}</p>
      ) : (
        <ol className={css.windowList}>
          {shown.map(w => (
            <li
              key={w.id}
              className={cn(css.window, KIND_CLASS[w.kind], w.live && css.live)}
            >
              <div className={css.windowHead}>
                <strong className={css.windowLabel}>{w.label}</strong>
                <span className={cn(css.kindLabel, KIND_CLASS[w.kind])}>{w.kindLabel}</span>
                <span className={css.windowDates}>
                  {w.start} → {w.end}
                </span>
                {w.live && <span className={css.nowBadge}>{t('now')}</span>}
              </div>
              <p className={css.windowReading}>{w.reading}</p>
              <Checks checks={w.checks} labels={checkLabels} />
            </li>
          ))}
        </ol>
      )}

      {data.groups.map(g => (
        <React.Fragment key={g.id}>
          <Label>{g.title}</Label>
          <div className={css.grid}>
            {g.cards.map(c => <Card key={c.id} c={c} />)}
          </div>
        </React.Fragment>
      ))}

      <Label>{t('days')}</Label>
      <div className={css.grid}>
        {data.dayLinks.map(d => (
          <Link
            key={d.id}
            href={`/muhurta?purpose=${d.purpose}&from=${d.from}&to=${d.to}`}
            className={css.dayLink}
          >
            <div className={css.dayLabel}>{d.label} →</div>
            <div className={css.dayNote}>{d.note}</div>
            <div className={css.dayRange}>{d.from} → {d.to}</div>
          </Link>
        ))}
      </div>

      <article className={css.rules}>
        <Label>{t('rules')}</Label>
        <ul className={css.rulesList}>
          {data.rules.map((r, i) => <li key={i}>{r}</li>)}
        </ul>
        <p className={css.closing}>{data.closing}</p>
      </article>
    </div>
  )
}
