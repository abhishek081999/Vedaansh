// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/TransitAspectsPanel.tsx
//  Gochara aspects + double/triple transit UI
// ─────────────────────────────────────────────────────────────

'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { apiErrorMessage } from '@/lib/query/api'
import { useTransitJsonQuery } from '@/lib/query/transit'
import { TransitTeaser, isTransitPreview } from './TransitTeaser'
import type { TransitPreview } from '@/lib/services/transitPreview'
import { useTranslations } from 'next-intl'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { cn } from '@/lib/ui/cn'
import { Heatmap, TimelineBand, VizCard, type BandSegment } from '@/components/ui/viz'
import type {
  MultiTransitTone,
  MultiTransitWindow,
  TransitAspectEvent,
  TransitAspectHit,
  TransitAspectReport,
} from '@/lib/engine/transitAspects'
import type { DegreeContact } from '@/lib/engine/transitDegreePasses'
import css from './TransitAspectsPanel.module.css'

interface TransitAspectsPanelProps {
  chart: ChartOutput
}

function toneColor(tone: MultiTransitTone): string {
  if (tone === 'supportive') return 'var(--teal)'
  if (tone === 'caution') return 'var(--rose)'
  return 'var(--amber)'
}

const TONE_CLASS: Record<MultiTransitTone, string> = {
  supportive: css.tSup,
  caution: css.tCau,
  mixed: css.tMix,
}

function encodeNatal(chart: ChartOutput): string {
  const ids: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
  return ids
    .map(id => {
      const g = chart.grahas.find(x => x.id === id)
      return g ? `${id}-${g.rashi}` : null
    })
    .filter(Boolean)
    .join(',')
}

const MAJOR: GrahaId[] = ['Ju', 'Sa', 'Ra', 'Ke']

/** Exact natal longitudes (Lagna + nine grahas) for degree-level passes. */
function encodeNatalDeg(chart: ChartOutput): string {
  const ids: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
  const parts = [`Lg-${chart.lagnas.ascDegree.toFixed(3)}`]
  for (const id of ids) {
    const g = chart.grahas.find(x => x.id === id)
    const lon = g?.lonSidereal ?? g?.totalDegree
    if (lon != null && Number.isFinite(lon)) parts.push(`${id}-${(((lon % 360) + 360) % 360).toFixed(3)}`)
  }
  return parts.join(',')
}

const DEGREE_TONE: Record<DegreeContact['transitLord'], MultiTransitTone> = {
  Ju: 'supportive', Sa: 'caution', Ra: 'mixed', Ke: 'mixed',
}

/** "4 Feb 2027" — engine dates are calendar days, so format them in UTC. */
function fmtDay(iso: string, lang: string): string {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`))
}

function fmtRange(a: string, b: string, lang: string): string {
  return `${fmtDay(a, lang)} – ${fmtDay(b, lang)}`
}

/** Grid of which slow planet aspects which natal point now + double/triple windows on a timeline. */
function TransitAspectVisuals({ report }: { report: TransitAspectReport }) {
  const t = useTranslations('transit.aspects')
  const { lang } = useLang()
  const grid = useMemo(() => {
    const targets: string[] = []
    const labels: string[] = []
    for (const h of report.nowHits) {
      if (!targets.includes(h.targetId)) {
        targets.push(h.targetId)
        labels.push(h.targetLabel)
      }
    }
    const values = MAJOR.map(lord => targets.map(tId => (report.nowHits.some(h => h.transitLord === lord && h.targetId === tId) ? 1 : null)))
    const title = (r: number, c: number) => {
      const hit = report.nowHits.find(h => h.transitLord === MAJOR[r] && h.targetId === targets[c])
      if (!hit) return t('noContact', { from: MAJOR[r], to: labels[c] })
      const rel = hit.relation === 'conjunction' ? t('conjunction') : t('aspect')
      return `${hit.transitLordName} → ${hit.targetLabel}: ${rel} (${hit.transitSignName} → ${hit.natalSignName})`
    }
    return { labels, values, title }
  }, [report.nowHits, t])

  const windows = useMemo(() => {
    const lanes: string[] = []
    const segments: BandSegment[] = report.multiWindows.map(w => {
      let lane = lanes.indexOf(w.targetLabel)
      if (lane < 0) {
        lane = lanes.length
        lanes.push(w.targetLabel)
      }
      return {
        key: w.id,
        start: w.startIso,
        end: w.endIso,
        lane,
        color: toneColor(w.tone),
        label: `×${w.grade}`,
        emphasis: w.isCurrent,
        title: `${w.gradeLabel} · ${w.targetLabel}: ${w.transitLordNames.join(' + ')} · ${fmtRange(w.startIso, w.endIso, lang)}`,
      }
    })
    return { lanes, segments }
  }, [report.multiWindows, lang])

  if (!grid.labels.length && !windows.segments.length) return null
  return (
    <div className={css.vizGrid}>
      {grid.labels.length > 0 && (
        <VizCard title={t('vizContactsTitle')} caption={t('vizContactsCaption')}>
          <Heatmap
            rows={MAJOR}
            cols={grid.labels}
            values={grid.values}
            min={0}
            max={1}
            format={v => (v ? '●' : '')}
            cellTitle={grid.title}
            ariaLabel={t('ariaContacts')}
          />
        </VizCard>
      )}
      {windows.segments.length > 0 && (
        <VizCard
          title={t('vizWindowsTitle')}
          caption={t('vizWindowsCaption')}
          legend={[
            { label: t('legendSupportive'), color: toneColor('supportive') },
            { label: t('legendMixed'), color: toneColor('mixed') },
            { label: t('legendCaution'), color: toneColor('caution') },
          ]}
        >
          <TimelineBand
            segments={windows.segments}
            laneLabels={windows.lanes}
            from={report.windowStartIso}
            to={report.windowEndIso}
            now={report.asOfIso}
            laneHeight={18}
            ariaLabel={t('ariaWindows')}
          />
        </VizCard>
      )}
    </div>
  )
}

function MultiCard({ w }: { w: MultiTransitWindow }) {
  const t = useTranslations('transit.aspects')
  const { lang } = useLang()
  return (
    <div className={cn(css.multiCard, TONE_CLASS[w.tone], w.isCurrent && css.current)}>
      <div className={css.multiHead}>
        <strong className={css.multiTitle}>
          {w.gradeLabel} · {w.targetLabel}
        </strong>
        <span className={css.multiDates}>
          {fmtRange(w.startIso, w.endIso, lang)}
        </span>
      </div>
      <div className={css.multiLords}>
        {w.transitLordNames.join(' + ')}
        {w.isCurrent ? ` · ${t('activeNow')}` : ''}
      </div>
      <p className={css.multiSummary}>
        {w.summary}
      </p>
    </div>
  )
}

function HitChip({ h }: { h: TransitAspectHit }) {
  const t = useTranslations('transit.aspects')
  return (
    <div className={css.hitChip}>
      <div className={css.hitTitle}>
        {h.transitLordName} → {h.targetLabel}
      </div>
      <div className={css.hitMeta}>
        {h.relation === 'conjunction' ? t('conjunction') : t('aspect')} · {h.transitSignName} · H{h.houseFromLagna}
      </div>
    </div>
  )
}

function DegreeCard({ c }: { c: DegreeContact }) {
  const t = useTranslations('transit.aspects')
  const { lang } = useLang()
  return (
    <div className={cn(css.multiCard, TONE_CLASS[DEGREE_TONE[c.transitLord]], c.isActive && css.current)}>
      <div className={css.multiHead}>
        <strong className={css.multiTitle}>
          {c.transitLordName} → {c.targetLabel} · {c.relation === 'conjunction' ? t('conjunction') : t('aspect')}
        </strong>
        <span className={css.multiDates}>{fmtRange(c.orbStartIso, c.orbEndIso, lang)}</span>
      </div>
      <ol className={css.passList}>
        {c.passes.map(p => (
          <li key={p.dateIso} className={css.passChip}>
            <b>{fmtDay(p.dateIso, lang)}</b> · {t(`stage.${p.stage}`)}{p.motion === 'retrograde' && c.transitLord !== 'Ra' && c.transitLord !== 'Ke' ? ` · ${t('retro')}` : ''}
          </li>
        ))}
        {c.isActive && <li className={css.passChip}>{t('activeNow')}</li>}
      </ol>
      <p className={css.multiSummary}>{c.summary}</p>
    </div>
  )
}

function EventRow({ ev }: { ev: TransitAspectEvent }) {
  const { lang } = useLang()
  return (
    <div className={css.eventRow}>
      <div className={css.eventDate}>
        {fmtDay(ev.dateIso, lang)}
      </div>
      <div>
        <div className={css.eventLabel}>{ev.label}</div>
        <div className={css.eventDetail}>{ev.detail}</div>
      </div>
    </div>
  )
}

export function TransitAspectsPanel({ chart }: TransitAspectsPanelProps) {
  const t = useTranslations('transit.aspects')
  const { lang } = useLang()
  const [isMobile, setIsMobile] = useState(false)
  const [filter, setFilter] = useState<'all' | 'multi' | 'events'>('all')

  const natal = useMemo(() => encodeNatal(chart), [chart])
  const natalDeg = useMemo(() => encodeNatalDeg(chart), [chart])
  const settings = chart.meta?.settings
  const ascRashi = chart.lagnas.ascRashi

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Sign-change dates come back in the viewer's zone.
  const [tz] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
  const reportQuery = useTransitJsonQuery<{ data: TransitAspectReport | TransitPreview }>(
    '/api/transit/aspects',
    {
      ascRashi: String(ascRashi), natal, natalDeg, months: '18', lang, tz,
      ...(settings?.ayanamsha ? { ayanamsha: settings.ayanamsha } : {}),
      ...(settings?.nodeMode ? { node: settings.nodeMode } : {}),
    },
  )
  // Free gets a preview (summary and two contacts) from the server.
  const preview = isTransitPreview(reportQuery.data?.data) ? reportQuery.data.data : null
  const report = preview ? null : (reportQuery.data?.data as TransitAspectReport | undefined) ?? null
  const loading = reportQuery.isPending
  const error = reportQuery.isError ? apiErrorMessage(reportQuery.error, t('loadFailed')) : null

  if (loading) {
    return (
      <div className={css.loading}>
        <div className={cn('spin-loader', css.spinner)} />
        <div className={css.loadingText}>
          {t('loading')}
        </div>
      </div>
    )
  }

  if (preview) return <TransitTeaser kind="aspects" preview={preview} />
  if (error || !report) {
    return (
      <div className={cn('card', css.errorCard)}>
        {error || t('noData')}
      </div>
    )
  }

  const upcomingMulti = report.multiWindows.filter(w => !w.isCurrent).slice(0, 8)
  const showMulti = filter === 'all' || filter === 'multi'
  const showEvents = filter === 'all' || filter === 'events'

  return (
    <div className={cn(css.root, isMobile && css.mobile)}>
      <div className={cn('card', css.headerCard)}>
        <div className={css.headRow}>
          <div>
            <div className={css.eyebrow}>
              {t('eyebrow')}
            </div>
            <h2 className={css.title}>
              {t('title')}
            </h2>
          </div>
          <div className={css.filters}>
            {([
              ['all', t('filterAll')],
              ['multi', t('filterMulti')],
              ['events', t('filterEvents')],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={cn(css.filterBtn, filter === id && css.on)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className={css.summary}>
          {report.summary}
        </p>
        <div className={css.windowMeta}>
          {t('windowAsOf', {
            start: fmtDay(report.windowStartIso, lang),
            end: fmtDay(report.windowEndIso, lang),
            asOf: fmtDay(report.asOfIso, lang),
          })}
        </div>
      </div>

      <TransitAspectVisuals report={report} />

      {showMulti && (
        <>
          <section className={css.section}>
            <h3 className={css.sectionTitle}>
              {t('sectionActiveMulti')}
            </h3>
            {report.nowMulti.length === 0 ? (
              <div className={cn('card', css.emptyCard)}>
                {t('emptyActiveMulti')}
              </div>
            ) : (
              report.nowMulti.map(w => <MultiCard key={w.id} w={w} />)
            )}
          </section>

          {report.nowHits.length > 0 && (
            <section className={css.section}>
              <h3 className={css.sectionTitle}>
                {t('sectionCurrentHits')}
              </h3>
              <div className={css.hitsGrid}>
                {report.nowHits.map(h => (
                  <HitChip key={`${h.transitLord}-${h.targetId}-${h.relation}`} h={h} />
                ))}
              </div>
            </section>
          )}

          {upcomingMulti.length > 0 && (
            <section className={css.section}>
              <h3 className={css.sectionTitle}>
                {t('sectionUpcomingMulti')}
              </h3>
              {upcomingMulti.map(w => <MultiCard key={w.id} w={w} />)}
            </section>
          )}
        </>
      )}

      {showEvents && report.degreeContacts && (
        <section className={css.section}>
          <h3 className={css.sectionTitle}>{t('sectionDegree')}</h3>
          <p className={css.multiSummary}>{t('degreeCaption')}</p>
          {report.degreeContacts.length === 0 ? (
            <div className={cn('card', css.emptyCard)}>{t('emptyDegree')}</div>
          ) : (
            report.degreeContacts.map(c => <DegreeCard key={c.id} c={c} />)
          )}
        </section>
      )}

      {showEvents && (
        <section className={css.sectionTight}>
          <h3 className={css.sectionTitle}>
            {t('sectionEventStarts')}
          </h3>
          <div className={cn('card', css.eventsCard)}>
            {report.upcomingEvents.length === 0 ? (
              <div className={css.emptyEvents}>
                {t('emptyEvents')}
              </div>
            ) : (
              report.upcomingEvents.map(ev => (
                <EventRow key={`${ev.dateIso}-${ev.transitLord}-${ev.targetId}-${ev.relation}`} ev={ev} />
              ))
            )}
          </div>
        </section>
      )}

      <div className={css.howTo}>
        <strong className={css.howToStrong}>{t('howToTitle')}</strong>{' '}
        {t('howToBody')}
      </div>
    </div>
  )
}
