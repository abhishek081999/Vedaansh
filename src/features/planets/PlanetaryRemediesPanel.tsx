'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/PlanetaryRemediesPanel.tsx
//  Planetary energies & general remedies (ग्रहों की ऊर्जा और उपाय)
//  Free: 2 most afflicted planets (indications + behavioural) · Gold+: all nine
// ─────────────────────────────────────────────────────────────

import { Link } from '@/i18n/navigation'
import React, { useMemo, useState } from 'react'
import { Lock } from 'lucide-react'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { Button } from '@/components/ui/primitives/Button'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import {
  computePlanetaryRemedies,
  getRemedyCorePrinciple,
  type PlanetRemedyAssessment,
  type RemedyGrahaId,
  type RemedyNeed,
} from '@/lib/engine/planetaryRemedies'
import { ICON } from '@/features/planets/PlanetDetailCard'
import { RemedyPracticeTracker } from '@/features/planets/RemedyPracticeTracker'
import { cn } from '@/lib/ui/cn'
import css from './PlanetaryRemediesPanel.module.css'

const FREE_PREVIEW_COUNT = 2

const NEED_LABEL: Record<RemedyNeed, string> = {
  high: 'high',
  moderate: 'moderate',
  low: 'low',
}

const needClass = (need: RemedyNeed) => css[`s-${need}`]

/** "Sun · Surya"; in Hindi the two names coincide, so show one. */
function titleOf(teaching: { name: string; sanskrit: string }): string {
  return teaching.name === teaching.sanskrit ? teaching.name : `${teaching.name} · ${teaching.sanskrit}`
}

function RemedyList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div>
      <div className={css.label}>{title}</div>
      <ul className={css.list}>
        {items.map((i) => <li key={i}>{i}</li>)}
      </ul>
    </div>
  )
}

function RemedyCard({
  p,
  expanded,
  onToggle,
  previewOnly = false,
}: {
  p: PlanetRemedyAssessment
  expanded: boolean
  onToggle: () => void
  previewOnly?: boolean
}) {
  const tr = useTranslations('planetsB.remedies')
  const t = p.teaching
  const deities = [...t.deities, tr('nakDeity', { deity: p.nakshatraDeity })]
  return (
    <div className={cn(css.card, needClass(p.need), expanded && css.open)}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={css.toggle}
      >
        <div className={css.icon}>
          {ICON[p.grahaId] || p.grahaId}
        </div>
        <div className={css.head}>
          <div className={css.headRow}>
            <div>
              <div className={css.name}>
                {titleOf(t)}
              </div>
              <div className={css.nak}>
                {p.nakshatraName} · {p.nakshatraDeity}
              </div>
            </div>
            <span className={cn(css.badge, needClass(p.need))}>
              {tr(`need.${NEED_LABEL[p.need]}`)}
            </span>
          </div>
          <div className={css.reasons}>
            {p.reasons.length > 0 ? p.reasons.join(' · ') : tr('noAffliction')}
          </div>
        </div>
        <span className={css.chevron}>▾</span>
      </button>

      {expanded && (
        <div className={css.body}>
          <div className={css.deities}>
            <div className={css.deitiesLabel}>{tr('deities')}</div>
            <div className={css.deitiesText}>
              {deities.join(' · ')}
            </div>
          </div>

          <RemedyList title={tr('indications')} items={t.indications} />
          <RemedyList title={tr('behavioral')} items={t.behavioral} />

          {previewOnly ? (
            <div className={css.locked}>
              <Lock size={12} aria-hidden />
              {tr('lockedExtras')}
            </div>
          ) : (
            <>
              <RemedyList title={tr('spiritual')} items={t.spiritual} />
              <RemedyList title={tr('donation')} items={t.donation} />
              <RemedyList title={tr('seva')} items={t.seva} />
              {t.notes.map((n) => (
                <div key={n} className={css.note}>
                  {n}
                </div>
              ))}
              {t.duration && (
                <div className={css.duration}>
                  {tr('duration', { duration: t.duration })}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

interface PlanetaryRemediesPanelProps {
  chart: ChartOutput
  userPlan?: UserPlan
}

export function PlanetaryRemediesPanel({ chart, userPlan = 'free' }: PlanetaryRemediesPanelProps) {
  const t = useTranslations('planetsB.remedies')
  const { lang } = useLang()
  const showFull = planMeetsUiGate(userPlan, 'gold')
  const core = getRemedyCorePrinciple(lang)

  const result = useMemo(
    () => computePlanetaryRemedies(chart.grahas, chart.shadbala, lang),
    [chart.grahas, chart.shadbala, lang],
  )

  const visible = showFull ? result.planets : result.planets.slice(0, FREE_PREVIEW_COUNT)
  const locked = showFull ? [] : result.planets.slice(FREE_PREVIEW_COUNT)

  const [openId, setOpenId] = useState<RemedyGrahaId | null>(() => result.planets[0]?.grahaId ?? null)

  return (
    <div>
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
        <div className={css.introTitle}>
          {core.title}
        </div>
        <div>{t('lookAt', { steps: core.steps.join(' → ') })}</div>
        <div className={css.introRule}>{core.keyRule}</div>
        <div className={css.introInsight}>{result.insight}</div>
      </div>

      <div className={css.grid}>
        {visible.map((p) => (
          <RemedyCard
            key={p.grahaId}
            p={p}
            previewOnly={!showFull}
            expanded={openId === p.grahaId}
            onToggle={() => setOpenId((prev) => (prev === p.grahaId ? null : p.grahaId))}
          />
        ))}
      </div>

      {locked.length > 0 && (
        <div className={css.lockedWrap}>
          <PlanGate userPlan={userPlan} required="gold" featureName={t('gateFeature')}>
            <div className={cn(css.grid, css.lockedGrid)}>
              {locked.map((p) => (
                <div
                  key={p.grahaId}
                  className={css.lockedCard}
                >
                  <div className={css.lockedName}>
                    {titleOf(p.teaching)}
                  </div>
                  <div className={css.lockedNeed}>
                    {t(`need.${NEED_LABEL[p.need]}`)}
                  </div>
                </div>
              ))}
            </div>
          </PlanGate>
        </div>
      )}

      <RemedyPracticeTracker chart={chart} userPlan={userPlan} order={result.planets.map((p) => p.grahaId)} />
    </div>
  )
}
