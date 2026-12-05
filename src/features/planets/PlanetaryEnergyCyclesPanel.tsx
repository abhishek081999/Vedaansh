'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/PlanetaryEnergyCyclesPanel.tsx
//  Age-based planetary energy forms (independent of dasha)
//  Free: 2-planet preview · Gold+: full nine cycles
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useMemo, useState } from 'react'
import { Lock } from 'lucide-react'
import type { ChartOutput, GrahaId, UserPlan } from '@/types/astrology'
import { PanelShell } from '@/components/ui/patterns/PanelShell'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { Button } from '@/components/ui/primitives/Button'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import {
  computePlanetaryEnergyCycles,
  type EnergyCycleStatus,
  type PlanetaryEnergyCycle,
} from '@/lib/engine/planetaryEnergyCycles'
import { ICON } from '@/features/planets/PlanetDetailCard'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/ui/cn'
import css from './PlanetaryEnergyCyclesPanel.module.css'
import { useLang } from '@/i18n/useLang'
import { TimelineBand, VizCard, type BandSegment } from '@/components/ui/viz'

/** Free users see these two as a teaser (prefer active status when sorting). */
const FREE_PREVIEW_COUNT = 2

interface PlanetaryEnergyCyclesPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
  /** When true, skip PanelShell title (parent section already titled). */
  embedded?: boolean
}

/** Status tone class (badge colours, expanded card border). */
const statusClass = (status: EnergyCycleStatus) => css[`s-${status}`]

const WINDOW_KIND_COLOR: Record<string, string> = {
  lock: 'var(--rose)',
  release: 'var(--teal)',
  activation: 'var(--gold)',
  cycle: 'var(--text-secondary)',
}

function StatusBadge({ status, label }: { status: EnergyCycleStatus; label: string }) {
  return <span className={cn(css.badge, statusClass(status))}>{label}</span>
}

function CycleCard({
  cycle,
  expanded,
  onToggle,
  previewOnly = false,
}: {
  cycle: PlanetaryEnergyCycle
  expanded: boolean
  onToggle: () => void
  /** Free teaser: title + status + short summary only */
  previewOnly?: boolean
}) {
  const t = useTranslations('planetsB.energy')
  return (
    <div className={cn(css.card, statusClass(cycle.status), expanded && css.open)}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={css.toggle}
      >
        <div className={css.icon}>
          {ICON[cycle.grahaId] || cycle.grahaId}
        </div>
        <div className={css.head}>
          <div className={css.headRow}>
            <div>
              <div className={css.name}>
                {cycle.grahaName}
              </div>
              <div className={css.title}>
                {cycle.title}
              </div>
            </div>
            <StatusBadge status={cycle.status} label={cycle.statusLabel} />
          </div>
          <div className={css.theme}>
            {cycle.theme} · {cycle.cyclePeriod}
          </div>
        </div>
        <span className={css.chevron}>▾</span>
      </button>

      {expanded && (
        <div className={css.body}>
          <p className={css.summary}>
            {previewOnly
              ? `${cycle.summary.slice(0, 140)}${cycle.summary.length > 140 ? '…' : ''}`
              : cycle.summary}
          </p>

          {previewOnly ? (
            <div className={css.locked}>
              <Lock size={12} aria-hidden />
              {t('lockedExtras')}
            </div>
          ) : (
            <>
              {cycle.phases.length > 0 && (
                <div>
                  <div className={css.label}>
                    {t('phases')}
                  </div>
                  <div className={css.phases}>
                    {cycle.phases.map(p => (
                      <div key={p.label} className={css.phase}>
                        <div className={css.phaseLabel}>{p.label}</div>
                        <div className={css.phaseText}>
                          {p.description}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {cycle.windows.length > 0 && (
                <div>
                  <div className={css.label}>
                    {t('windows')}
                  </div>
                  <div className={css.windows}>
                    {cycle.windows.map(w => (
                      <span
                        key={`${w.label}-${w.ages}`}
                        className={cn(css.window, w.active && css.windowOn, w.active && css[`k-${w.kind}`])}
                      >
                        {w.label}: {w.ages}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {cycle.manifestations.length > 0 && (
                <div>
                  <div className={cn(css.label, css.labelTight)}>
                    {t('howItShows')}
                  </div>
                  <ul className={css.list}>
                    {cycle.manifestations.map(m => <li key={m}>{m}</li>)}
                  </ul>
                </div>
              )}

              {cycle.natalNotes.length > 0 && (
                <div className={css.notes}>
                  <div className={css.notesLabel}>
                    {t('thisChart')}
                  </div>
                  {cycle.natalNotes.map(n => (
                    <div key={n} className={css.note}>
                      {n}
                    </div>
                  ))}
                </div>
              )}

              <div className={css.insight}>
                {cycle.insight}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function PlanetaryEnergyCyclesPanel({
  chart,
  userPlan = 'free',
  embedded = false,
}: PlanetaryEnergyCyclesPanelProps) {
  const t = useTranslations('planetsB.energy')
  const { lang } = useLang()
  const showFull = planMeetsUiGate(userPlan, 'gold')

  const result = useMemo(
    () => computePlanetaryEnergyCycles(chart.grahas, chart.meta.birthDate, undefined, lang),
    [chart.grahas, chart.meta.birthDate, lang],
  )

  const activeFirst = useMemo(() => {
    const rank: Record<EnergyCycleStatus, number> = {
      active: 0,
      approaching: 1,
      continuous: 2,
      natal: 3,
      dormant: 4,
      not_applicable: 5,
    }
    return [...result.cycles].sort((a, b) => rank[a.status] - rank[b.status])
  }, [result.cycles])

  const previewCycles = useMemo(
    () => activeFirst.slice(0, FREE_PREVIEW_COUNT),
    [activeFirst],
  )
  const lockedCycles = useMemo(
    () => (showFull ? [] : activeFirst.slice(FREE_PREVIEW_COUNT)),
    [activeFirst, showFull],
  )

  const [openId, setOpenId] = useState<GrahaId | null>(() => {
    const first = activeFirst.find(c => c.status === 'active' || c.status === 'approaching')
    return first?.grahaId ?? 'Sa'
  })

  // Numeric windows only ("29" or "28–30"); descriptive ones stay in the cards.
  const ageMap = useMemo(() => {
    const lanes: string[] = []
    const segments: BandSegment[] = []
    for (const c of result.cycles) {
      const timed = c.windows
        .map(w => ({ w, m: w.ages.match(/^\s*(\d+(?:\.\d+)?)\s*(?:[–-]\s*(\d+(?:\.\d+)?))?\s*$/) }))
        .filter(x => x.m)
      if (!timed.length) continue
      const lane = lanes.length
      lanes.push(c.grahaName)
      timed.forEach(({ w, m }, i) => {
        const a = Number(m![1])
        const b = m![2] ? Number(m![2]) : a + 1
        segments.push({
          key: `${c.grahaId}-${i}`,
          start: a,
          end: Math.max(b, a + 0.6),
          lane,
          color: WINDOW_KIND_COLOR[w.kind],
          emphasis: w.active,
          title: t('segTitle', { graha: c.grahaName, label: w.label, ages: w.ages }),
        })
      })
    }
    return { lanes, segments }
  }, [result.cycles, t])

  const activeCount = result.cycles.filter(c => c.status === 'active').length

  const body = (
    <>
      {!showFull && (
        <div className={css.upsell}>
          <div className={css.upsellText}>
            <Lock size={14} aria-hidden className={css.upsellIcon} />
            {t('freePreview', { count: FREE_PREVIEW_COUNT })}
          </div>
          <Link href="/pricing" className={css.plansLink}>
            <Button variant="primary" size="sm">{t('viewPlans')}</Button>
          </Link>
        </div>
      )}

      <div className={css.intro}>
        <span>{result.insight}</span>
        <span className={css.meta}>
          {t('age', { age: result.age })}
          {activeCount > 0 ? ` · ${t('activeCount', { count: activeCount })}` : ''}
          {!showFull ? ` · ${t('preview')}` : ''}
        </span>
      </div>

      {showFull && ageMap.segments.length > 0 && (
        <div className={css.viz}>
          <VizCard
            title={t('vizTitle')}
            caption={t('vizCaption')}
            legend={[
              { label: t('legendLock'), color: WINDOW_KIND_COLOR.lock },
              { label: t('legendRelease'), color: WINDOW_KIND_COLOR.release },
              { label: t('legendActivation'), color: WINDOW_KIND_COLOR.activation },
            ]}
          >
            <TimelineBand
              segments={ageMap.segments}
              laneLabels={ageMap.lanes}
              from={0}
              to={90}
              now={result.age}
              ticks={9}
              laneHeight={18}
              tickFormat={(v) => `${Math.round(v)}`}
              ariaLabel={t('vizAria')}
            />
          </VizCard>
        </div>
      )}

      <div className={css.grid}>
        {(showFull ? activeFirst : previewCycles).map(cycle => (
          <CycleCard
            key={cycle.grahaId}
            cycle={cycle}
            previewOnly={!showFull}
            expanded={openId === cycle.grahaId}
            onToggle={() => setOpenId(prev => (prev === cycle.grahaId ? null : cycle.grahaId))}
          />
        ))}
      </div>

      {!showFull && lockedCycles.length > 0 && (
        <div className={css.lockedWrap}>
          <PlanGate
            userPlan={userPlan}
            required="gold"
            featureName={t('gateFeature')}
          >
            <div className={cn(css.grid, css.lockedGrid)}>
              {lockedCycles.map(cycle => (
                <div
                  key={cycle.grahaId}
                  className={css.lockedCard}
                >
                  <div className={css.lockedName}>{cycle.grahaName}</div>
                  <div className={css.title}>{cycle.title}</div>
                  <div className={css.lockedTheme}>
                    {cycle.theme}
                  </div>
                </div>
              ))}
            </div>
          </PlanGate>
        </div>
      )}
    </>
  )

  if (embedded) return <div>{body}</div>

  return (
    <PanelShell
      title={t('panelTitle')}
      headerActions={
        <span className={css.headerMeta}>
          {t('age', { age: result.age })}
          {activeCount > 0 ? ` · ${t('activeCount', { count: activeCount })}` : ''}
          {!showFull ? ` · ${t('freePreviewShort')}` : ''}
        </span>
      }
      padding="sm"
    >
      {body}
    </PanelShell>
  )
}
