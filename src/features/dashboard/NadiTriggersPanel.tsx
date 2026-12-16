// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/NadiTriggersPanel.tsx
//  Bhrigu Nadi gochar triggers — Sa→Su, Ra/Ke→Sa, Sa→Ma, node return.
//  Past windows stay visible so a chart can be checked against
//  events that already happened (post-mortem study).
// ─────────────────────────────────────────────────────────────

'use client'

import React, { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TransitTeaser, isTransitPreview } from './TransitTeaser'
import type { TransitPreview } from '@/lib/services/transitPreview'
import { useTranslations } from 'next-intl'
import { apiErrorMessage, apiFetch } from '@/lib/query/api'
import { useLang } from '@/i18n/useLang'
import { cn } from '@/lib/ui/cn'
import { TimelineBand, VizCard, type BandSegment } from '@/components/ui/viz'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import type {
  NadiGocharReport,
  NadiRuleId,
  NadiRuleInfo,
  NadiTone,
  NadiTriggerWindow,
  NadiWindowStatus,
} from '@/lib/engine/nadiGocharTriggers'
import css from './NadiTriggersPanel.module.css'

const IDS: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const BACK_OPTIONS = [6, 12, 30] as const
type Back = (typeof BACK_OPTIONS)[number]
type Filter = 'all' | NadiWindowStatus

function toneColor(tone: NadiTone): string {
  return tone === 'caution' ? 'var(--rose)' : 'var(--amber)'
}

function buildBody(chart: ChartOutput, asOf: string, backYears: Back, lang: string) {
  const d9 = chart.vargas?.['D9'] ?? []
  const d6 = chart.vargas?.['D6'] ?? []
  const natal: Partial<Record<GrahaId, { rashi: Rashi; d9?: Rashi; d6?: Rashi }>> = {}
  for (const id of IDS) {
    const g = chart.grahas.find(x => x.id === id)
    if (!g) continue
    natal[id] = {
      rashi: g.rashi,
      d9: d9.find(x => x.id === id)?.rashi,
      d6: d6.find(x => x.id === id)?.rashi,
    }
  }
  return { ascRashi: chart.lagnas.ascRashi, natal, asOf, backYears, aheadYears: 6, lang }
}

function Dots({ n }: { n: number }) {
  return (
    <span className={css.dots} aria-hidden>
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} className={cn(css.dot, i <= n && css.dotOn)} />
      ))}
    </span>
  )
}

function WindowRow({ w, open }: { w: NadiTriggerWindow; open: boolean }) {
  const t = useTranslations('transit.nadi')
  const p = w.prediction
  return (
    <li className={cn(css.window, w.status === 'current' && css.windowNow, w.status === 'past' && css.windowPast)}>
      <details className={css.reading} open={open}>
        <summary className={css.windowSummary}>
          <span className={css.windowDates}>
            {w.startIso} → {w.endIso}
            <span className={css.status}>{t(`status.${w.status}`)}</span>
          </span>
          <span className={css.windowBody}>
            <span className={css.headline}>{p.headline}</span>
            <span className={css.windowTitle}>
              {w.title}
              {w.retroReturn && <span className={css.retro}>{t('retroBadge')}</span>}
            </span>
          </span>
          <span className={css.windowIntensity} title={t('intensity', { n: w.intensity })}>
            <Dots n={w.intensity} />
          </span>
        </summary>
        <div className={css.prediction}>
          <span className={cn(css.likely, css[`likely_${p.likelihood}`])}>{p.likelihoodLabel}</span>
          {p.lines.map(line => <p key={line} className={css.line}>{line}</p>)}
          <p className={css.advice}><span className={css.adviceLabel}>{t('advice')}</span> {p.advice}</p>
        </div>
      </details>
    </li>
  )
}

function RuleCard({ rule, windows, openIds }: { rule: NadiRuleInfo; windows: NadiTriggerWindow[]; openIds: Set<string> }) {
  const t = useTranslations('transit.nadi')
  return (
    <section className={cn('card', css.rule)} style={{ borderTopColor: toneColor(rule.tone) }}>
      <header className={css.ruleHead}>
        <h3 className={css.ruleTitle}>{rule.title}</h3>
        <div className={css.badges}>
          <span className={cn(css.badge, rule.promise === 'strong' && css.badgeStrong, rule.promise === 'weak' && css.badgeWeak)}>
            {rule.promiseLabel}
            {rule.promiseVargas.length > 0 && ` · ${rule.promiseVargas.join(', ')}`}
          </span>
          {rule.targetAfflicted && <span className={cn(css.badge, css.badgeWarn)}>{t('afflicted')}</span>}
        </div>
      </header>
      <p className={css.method}>{rule.method}</p>
      <div className={css.themesLabel}>{t('themes')}</div>
      <ul className={css.themes}>
        {rule.themes.map(th => <li key={th}>{th}</li>)}
      </ul>
      <div className={css.themesLabel}>{t('windowsHeading')}</div>
      {windows.length === 0 ? (
        <p className={css.muted}>{t('noWindows')}</p>
      ) : (
        <ol className={css.windows}>
          {windows.map(w => <WindowRow key={w.id} w={w} open={openIds.has(w.id)} />)}
        </ol>
      )}
    </section>
  )
}

export function NadiTriggersPanel({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('transit.nadi')
  const { lang } = useLang()
  const [asOf] = useState(() => new Date().toISOString().slice(0, 10))
  const [backYears, setBackYears] = useState<Back>(12)
  const [filter, setFilter] = useState<Filter>('all')

  const body = useMemo(() => buildBody(chart, asOf, backYears, lang), [chart, asOf, backYears, lang])
  const query = useQuery({
    queryKey: ['transit', 'nadi-triggers', body] as const,
    queryFn: async () =>
      (await apiFetch<{ data: NadiGocharReport | TransitPreview }>('/api/transit/nadi-triggers', { method: 'POST', json: body })).data,
  })
  // Free gets a preview (summary and the current window) from the server.
  const preview = isTransitPreview(query.data) ? query.data : null
  const report = preview ? null : (query.data as NadiGocharReport | undefined) ?? null

  const band = useMemo(() => {
    if (!report) return null
    const order = report.rules.map(r => r.id)
    const segments: BandSegment[] = report.windows.map(w => {
      const rule = report.rules.find(r => r.id === w.ruleId)!
      return {
        key: w.id,
        start: w.startIso,
        end: w.endIso,
        lane: order.indexOf(w.ruleId),
        color: toneColor(rule.tone),
        emphasis: w.retroReturn || w.intensity >= 4,
        title: `${w.title} (${w.startIso} → ${w.endIso})`,
      }
    })
    return { segments, lanes: report.rules.map(r => t(`lane.${r.id}`)) }
  }, [report, t])

  if (preview) return <TransitTeaser kind="nadi" preview={preview} />
  if (query.isPending) {
    return (
      <div className={css.loading}>
        <div className={cn('spin-loader', css.spinner)} />
        <div className={css.loadingText}>{t('loading')}</div>
      </div>
    )
  }
  if (query.isError || !report) {
    return (
      <div className={cn('card', css.errorCard)}>
        {query.isError ? apiErrorMessage(query.error, t('loadFailed')) : t('noData')}
      </div>
    )
  }

  // Open the readings that matter now: every current window and each rule's next one.
  const openIds = new Set<string>()
  for (const rule of report.rules) {
    const mine = report.windows.filter(w => w.ruleId === rule.id)
    mine.filter(w => w.status === 'current').forEach(w => openIds.add(w.id))
    const next = mine.find(w => w.status === 'upcoming')
    if (next) openIds.add(next.id)
  }

  const byRule = (id: NadiRuleId) =>
    report.windows.filter(w => w.ruleId === id && (filter === 'all' || w.status === filter))

  return (
    <div className={css.root}>
      <div className={cn('card', css.headerCard)}>
        <div className={css.headRow}>
          <div>
            <div className={css.eyebrow}>{t('eyebrow')}</div>
            <h2 className={css.title}>{t('title')}</h2>
          </div>
          <div className={css.controls}>
            <div className={css.chips} role="group" aria-label={t('lookbackAria')}>
              {BACK_OPTIONS.map(y => (
                <button key={y} type="button" aria-pressed={backYears === y}
                  className={cn(css.chip, backYears === y && css.chipOn)} onClick={() => setBackYears(y)}>
                  {t('lookback', { years: y })}
                </button>
              ))}
            </div>
            <div className={css.chips} role="group" aria-label={t('filterAria')}>
              {(['all', 'past', 'current', 'upcoming'] as const).map(f => (
                <button key={f} type="button" aria-pressed={filter === f}
                  className={cn(css.chip, filter === f && css.chipOn)} onClick={() => setFilter(f)}>
                  {f === 'all' ? t('filterAll') : t(`status.${f}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className={css.summary}>{report.summary}</p>
        <p className={css.note}>{t('howTo')}</p>
        <p className={css.note}>{t('readingHint')}</p>
      </div>

      {band && band.segments.length > 0 && (
        <VizCard
          title={t('timelineTitle')}
          caption={t('timelineCaption', { from: report.windowStartIso, to: report.windowEndIso })}
          legend={[
            { label: t('legendMixed'), color: toneColor('mixed') },
            { label: t('legendCaution'), color: toneColor('caution') },
          ]}
        >
          <TimelineBand
            segments={band.segments}
            laneLabels={band.lanes}
            from={report.windowStartIso}
            to={report.windowEndIso}
            now={report.asOfIso}
            laneHeight={20}
            ariaLabel={t('ariaTimeline')}
          />
        </VizCard>
      )}

      <div className={css.rules}>
        {report.rules.map(rule => <RuleCard key={rule.id} rule={rule} windows={byRule(rule.id)} openIds={openIds} />)}
      </div>
    </div>
  )
}
