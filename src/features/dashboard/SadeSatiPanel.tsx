// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/SadeSatiPanel.tsx
//  Sade Sati / Kantaka / Ashtama tracker UI
// ─────────────────────────────────────────────────────────────

'use client'

import React, { useEffect, useState } from 'react'
import { apiErrorMessage } from '@/lib/query/api'
import { useTransitJsonQuery } from '@/lib/query/transit'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import css from './SadeSatiPanel.module.css'
import type { ChartOutput } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { TimelineBand, VizCard, type BandSegment } from '@/components/ui/viz'
import type { SadeSatiReport, SaturnMoonPhase, SaturnMoonPhaseKind } from '@/lib/engine/sadeSati'

interface SadeSatiPanelProps {
  chart: ChartOutput
}

function toneColor(kind: SaturnMoonPhaseKind): string {
  if (kind === 'sade_sati_peak' || kind === 'ashtama') return 'var(--rose)'
  if (kind === 'clear') return 'var(--teal)'
  if (kind === 'kantaka_minor') return 'var(--gold)'
  return 'var(--amber)'
}

function PhaseCard({ phase, compact }: { phase: SaturnMoonPhase; compact?: boolean }) {
  const t = useTranslations('transit.sadeSati')
  const color = toneColor(phase.kind)
  const placement = phase.isCurrent
    ? t('placementProgress', {
        rashi: phase.saturnRashiName,
        house: phase.fromMoonHouse,
        pct: phase.progressPct,
      })
    : t('placement', { rashi: phase.saturnRashiName, house: phase.fromMoonHouse })

  return (
    <div
      className={cn(css.phase, compact && css.compact, phase.isCurrent && css.current)}
      style={{ borderLeftColor: color, '--tone': color } as React.CSSProperties}
    >
      <div className={css.phaseHead}>
        <strong className={css.phaseLabel}>{phase.label}</strong>
        <span className={css.phaseDates}>
          {phase.startIso} → {phase.endIso}
        </span>
      </div>
      <div className={css.placement}>{placement}</div>
      {!compact && <p className={css.phaseSummary}>{phase.summary}</p>}
      {phase.isCurrent && (
        <div className={css.track}>
          <div className={css.fill} style={{ width: `${phase.progressPct}%`, background: color }} />
        </div>
      )}
    </div>
  )
}

export function SadeSatiPanel({ chart }: SadeSatiPanelProps) {
  const t = useTranslations('transit.sadeSati')
  const { lang } = useLang()
  const [isMobile, setIsMobile] = useState(false)

  const moon = chart.grahas.find(g => g.id === 'Mo')
  const moonRashi = moon?.rashi ?? null
  const ascRashi = chart.lagnas.ascRashi

  const statusBadge = (r: SadeSatiReport): { label: string; color: string } => {
    if (r.now.inSadeSati) return { label: r.now.label, color: toneColor(r.now.kind) }
    if (r.now.inKantaka) return { label: t('badgeKantaka'), color: toneColor('kantaka') }
    if (r.now.inAshtama) return { label: t('badgeAshtama'), color: toneColor('ashtama') }
    if (r.now.inKantakaMinor) return { label: t('badgeKantakaMinor'), color: toneColor('kantaka_minor') }
    return { label: t('badgeClear'), color: 'var(--teal)' }
  }

  const phaseShort = (p: SaturnMoonPhase): string => {
    if (p.kind === 'ashtama') return t('shortAshtama')
    if (p.kind === 'kantaka') return t('shortKantaka')
    if (p.kind === 'kantaka_minor') return t('shortKantakaMinor')
    if (p.kind === 'sade_sati_peak') return t('shortPeak')
    if (p.kind === 'sade_sati_rising') return t('shortRising')
    if (p.kind === 'sade_sati_setting') return t('shortSetting')
    return p.label.replace(/Sade Sati — |साढ़े साती — /, '').split(/[\s—]/)[0]
  }

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const reportQuery = useTransitJsonQuery<{ data: SadeSatiReport }>(
    '/api/transit/sade-sati',
    moonRashi
      ? { moonRashi: String(moonRashi), ascRashi: String(ascRashi), lookbackYears: '12', lookAheadYears: '20', lang }
      : null,
  )
  const report = reportQuery.data?.data ?? null
  const loading = Boolean(moonRashi) && reportQuery.isPending
  const error = !moonRashi ? t('needMoon') : reportQuery.isError ? apiErrorMessage(reportQuery.error, t('loadFailed')) : null

  if (loading) {
    return (
      <div className={css.loading}>
        <div className={cn('spin-loader', css.spinner)} />
        <div className={css.loadingText}>{t('loading')}</div>
      </div>
    )
  }

  if (error || !report) {
    return (
      <div className={cn('card', css.error)}>
        {error || t('noData')}
      </div>
    )
  }

  const badge = statusBadge(report)
  const pastCycles = report.cycles.filter(c => !c.isCurrent && new Date(c.endIso) < new Date(report.asOfIso))
  const futureCycles = report.cycles.filter(c => !c.isCurrent && new Date(c.startIso) > new Date(report.asOfIso))

  return (
    <div className={cn(css.root, isMobile && css.mobile)}>
      <div className={cn('card', css.header)}>
        <div className={css.headRow}>
          <div>
            <div className={css.eyebrow}>
              {t('fromMoon', { rashi: report.moonRashiName })}
            </div>
            <h2 className={css.title}>
              {t('title')}
            </h2>
          </div>
          <div className={css.badge} style={{ color: badge.color }}>
            {badge.label}
          </div>
        </div>

        <p className={css.summary}>
          {report.now.summary}
        </p>

        <div className={css.stats}>
          {[
            { k: t('statSaturn'), v: report.now.saturnRashiName },
            { k: t('statHouse'), v: `${report.now.fromMoonHouse}` },
            { k: t('statAsOf'), v: report.asOfIso },
          ].map(row => (
            <div key={row.k} className={css.stat}>
              <div className={css.statKey}>{row.k}</div>
              <div className={css.statValue}>{row.v}</div>
            </div>
          ))}
        </div>
      </div>

      <VizCard
        title={t('timelineTitle')}
        caption={t('timelineCaption')}
        legend={[
          { label: t('legendPeak'), color: toneColor('ashtama') },
          { label: t('legendRising'), color: toneColor('kantaka') },
        ]}
      >
        <TimelineBand
          segments={[
            ...report.cycles.flatMap((c) => c.phases).map((p): BandSegment => ({
              key: `c-${p.kind}-${p.startIso}`,
              start: p.startIso,
              end: p.endIso,
              lane: 0,
              color: toneColor(p.kind),
              label: phaseShort(p),
              emphasis: p.isCurrent,
              title: `${p.label} · ${p.startIso} → ${p.endIso}`,
            })),
            ...report.specials.map((p): BandSegment => ({
              key: `s-${p.kind}-${p.startIso}`,
              start: p.startIso,
              end: p.endIso,
              lane: 1,
              color: toneColor(p.kind),
              label: phaseShort(p),
              emphasis: p.isCurrent,
              title: `${p.label} · ${p.startIso} → ${p.endIso}`,
            })),
          ]}
          laneLabels={[t('laneSade'), t('laneDhaiya')]}
          from={report.windowStartIso}
          to={report.windowEndIso}
          now={report.asOfIso}
          ticks={8}
          ariaLabel={t('ariaTimeline')}
        />
      </VizCard>

      {report.softeners.length > 0 && (
        <div className={cn('card', css.softeners)}>
          {report.softeners.map(s => (
            <div key={s.id}>
              <div className={css.softenerTitle}>{s.title}</div>
              <p className={css.softenerText}>{s.detail}</p>
            </div>
          ))}
        </div>
      )}

      {report.currentPhase && report.currentPhase.kind !== 'clear' && (
        <section className={css.section}>
          <h3 className={css.heading}>
            {t('currentPhase')}
          </h3>
          <PhaseCard phase={report.currentPhase} />
        </section>
      )}

      {report.currentCycle && (
        <section className={css.section}>
          <div className={css.sectionHead}>
            <h3 className={css.heading}>
              {t('activeCycle', { pct: report.currentCycle.progressPct })}
            </h3>
            <span className={css.cycleDates}>
              {report.currentCycle.startIso} → {report.currentCycle.endIso}
            </span>
          </div>
          <div className={css.list}>
            {report.currentCycle.phases.map(p => (
              <PhaseCard key={`${p.kind}-${p.startIso}`} phase={p} compact />
            ))}
          </div>
        </section>
      )}

      {report.specials.some(p => p.isCurrent || new Date(p.startIso) > new Date(report.asOfIso)) && (
        <section className={css.section}>
          <h3 className={css.heading}>
            {t('specials')}
          </h3>
          <div className={css.list}>
            {report.specials
              .filter(p => p.isCurrent || new Date(p.startIso) >= new Date(report.asOfIso))
              .slice(0, 6)
              .map(p => (
                <PhaseCard key={`${p.kind}-${p.startIso}`} phase={p} compact />
              ))}
          </div>
        </section>
      )}

      {report.upcoming.length > 0 && (
        <section className={css.section}>
          <h3 className={css.heading}>
            {t('upcoming')}
          </h3>
          <div className={css.list}>
            {report.upcoming.map(p => (
              <PhaseCard key={`up-${p.kind}-${p.startIso}`} phase={p} compact />
            ))}
          </div>
        </section>
      )}

      {(futureCycles.length > 0 || pastCycles.length > 0) && (
        <section className={css.section}>
          <h3 className={css.heading}>
            {t('cyclesInWindow')}
          </h3>
          <div className={css.cycles}>
            {[...futureCycles.slice(0, 2), ...pastCycles.slice(-2).reverse()].map(c => (
              <div key={c.startIso} className={css.cycle}>
                <div className={css.cycleLabel}>{c.label}</div>
                <div className={css.cycleDatesSm}>
                  {c.startIso} → {c.endIso}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
