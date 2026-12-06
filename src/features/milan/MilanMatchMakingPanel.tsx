'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/milan/MilanMatchMakingPanel.tsx
//  Match reading sequence and house-first chart overlay
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import type { MilanRole } from '@/lib/engine/milanSuite'
import type { MilanReading } from '@/lib/readings/milan'
import { birthFromChart, useReading } from '@/hooks/useReading'
import { NoteCards, SectionLabel } from '@/features/relationship/marriedLifeUi'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { cn } from '@/lib/ui/cn'
import css from './MilanMatchMakingPanel.module.css'

interface Props {
  chartA: ChartOutput
  chartB: ChartOutput
  roleA?: MilanRole
  roleB?: MilanRole
}

export function MilanMatchMakingPanel({ chartA, chartB, roleA = 'boy', roleB = 'girl' }: Props) {
  const t = useTranslations('relationshipMarriage.compareMil.match')
  // Built on the server (same request as the married-life panel): Free gets the headline, Gold+ the full steps.
  const { data: reading, error, loading } = useReading<MilanReading>(
    'milan', chartA, { partner: birthFromChart(chartB), roleA, roleB },
  )
  const data = reading?.match ?? null
  const fullData = reading?.full ? reading.match : null
  const [varga, setVarga] = useState('D9')

  if (loading && !reading) return <div className={cn('card', css.message)}>{t('stepsTitle')}…</div>
  if (error && !reading) return <div role="alert" className={cn('card', css.message)}>{error}</div>
  if (!data) {
    return (
      <div className={cn('card', css.message)}>
        {t('emptyAsc')}
      </div>
    )
  }

  const active = fullData ? fullData.vargas.find(v => v.code === varga) ?? fullData.vargas[0] : null

  return (
    <div className={css.root}>
      <div className={cn('card', css.lead, css[data.lagna.tone])}>
        <h3 className={cn('label-caps', css.title)}>{t('stepsTitle')}</h3>
        <div className={css.headline}>{data.headline}</div>
        <p className={css.summary}>{data.summary}</p>
        <p className={css.lagna}>
          {data.lagna.nameA} lagna × {data.lagna.nameB} lagna · {data.lagna.level}. {data.lagna.reason}
        </p>
        {data.elementNote && (
          <p className={css.element}>{data.elementNote}</p>
        )}
      </div>

      {!fullData && (
        <PlanGate userPlan="free" required="gold" featureName={t('featureName')}>
          <div className={css.locked}>
            <div className={css.lockedTitle}>{t('lockedTitle')}</div>
            <div className={css.lockedBody}>
              {t('lockedBody')}
            </div>
          </div>
        </PlanGate>
      )}

      {fullData && <>
      <div className={css.steps}>
        {fullData.steps.map(step => (
          <article key={step.id} className={cn('card', css.step, css[step.tone])}>
            <div className={css.stepHead}>
              <strong className={css.stepTitle}>{step.order}. {step.title}</strong>
              <span className={css.stepMark}>{step.mark}</span>
            </div>
            <p className={css.stepDetail}>{step.detail}</p>
          </article>
        ))}
      </div>

      <div className={cn('card', css.box)}>
        <SectionLabel>{t('fourPillars')}</SectionLabel>
        <div className={css.pillars}>
          {fullData.pillars.map(p => (
            <div key={p.id} className={cn(css.pillar, css[p.tone])}>
              <div className={css.pillarTitle}>{p.title}</div>
              <div className={css.pillarMark}>{p.mark}</div>
              <p className={css.pillarDetail}>{p.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={cn('card', css.box)}>
        <SectionLabel>{t('vargaOverlay')}</SectionLabel>
        <div className={css.vargas}>
          {fullData.vargas.map(v => (
            <button
              key={v.code}
              type="button"
              onClick={() => setVarga(v.code)}
              className={cn(css.varga, varga === v.code && css.on)}
            >
              {v.code}{v.score == null ? '' : ` ${v.score}`}
            </button>
          ))}
        </div>
        {active && (
          <>
            <p className={css.vargaSummary}>
              <strong>{active.name}.</strong> {active.summary}
            </p>
            <NoteCards notes={active.hits.map(h => ({ id: h.id, title: h.title, detail: h.detail, tone: h.tone }))} />
          </>
        )}
      </div>
      </>}
    </div>
  )
}
