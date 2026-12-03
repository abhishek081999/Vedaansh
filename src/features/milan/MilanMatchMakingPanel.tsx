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
import { LIFE_TONE, NoteCards, SectionLabel } from '@/features/relationship/marriedLifeUi'
import { PlanGate } from '@/components/ui/patterns/PlanGate'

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

  if (loading && !reading) return <div className="card" style={{ padding: '1.2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t('stepsTitle')}…</div>
  if (error && !reading) return <div role="alert" className="card" style={{ padding: '1.2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{error}</div>
  if (!data) {
    return (
      <div className="card" style={{ padding: '1.2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        {t('emptyAsc')}
      </div>
    )
  }

  const active = fullData ? fullData.vargas.find(v => v.code === varga) ?? fullData.vargas[0] : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="card" style={{ padding: '1.25rem', borderLeft: `4px solid ${LIFE_TONE[data.lagna.tone]}` }}>
        <h3 className="label-caps" style={{ margin: '0 0 0.4rem', fontSize: '0.72rem' }}>{t('stepsTitle')}</h3>
        <div style={{ fontWeight: 600, fontSize: '1.15rem', marginBottom: 6 }}>{data.headline}</div>
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{data.summary}</p>
        <p style={{ margin: '0.7rem 0 0', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
          {data.lagna.nameA} lagna × {data.lagna.nameB} lagna · {data.lagna.level}. {data.lagna.reason}
        </p>
        {data.elementNote && (
          <p style={{ margin: '0.45rem 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{data.elementNote}</p>
        )}
      </div>

      {!fullData && (
        <PlanGate userPlan="free" required="gold" featureName={t('featureName')}>
          <div style={{ minHeight: 96, padding: '1rem', background: 'var(--surface-2)', borderRadius: 'var(--r-md)' }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{t('lockedTitle')}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              {t('lockedBody')}
            </div>
          </div>
        </PlanGate>
      )}

      {fullData && <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {fullData.steps.map(step => (
          <article key={step.id} className="card" style={{ padding: '0.9rem 1rem', borderLeft: `4px solid ${LIFE_TONE[step.tone]}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'baseline' }}>
              <strong style={{ fontSize: '0.86rem' }}>{step.order}. {step.title}</strong>
              <span style={{ fontSize: '0.72rem', color: LIFE_TONE[step.tone], fontWeight: 600 }}>{step.mark}</span>
            </div>
            <p style={{ margin: '0.4rem 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{step.detail}</p>
          </article>
        ))}
      </div>

      <div className="card" style={{ padding: '1.1rem' }}>
        <SectionLabel>{t('fourPillars')}</SectionLabel>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.6rem' }}>
          {fullData.pillars.map(p => (
            <div key={p.id} style={{ padding: '0.75rem', borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', borderTop: `3px solid ${LIFE_TONE[p.tone]}` }}>
              <div style={{ fontWeight: 750, fontSize: '0.8rem' }}>{p.title}</div>
              <div style={{ fontSize: '0.72rem', color: LIFE_TONE[p.tone], margin: '0.15rem 0 0.3rem' }}>{p.mark}</div>
              <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>{p.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: '1.1rem' }}>
        <SectionLabel>{t('vargaOverlay')}</SectionLabel>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.75rem' }}>
          {fullData.vargas.map(v => (
            <button
              key={v.code}
              type="button"
              onClick={() => setVarga(v.code)}
              style={{
                padding: '0.35rem 0.65rem',
                borderRadius: 999,
                border: `1px solid ${varga === v.code ? 'var(--text-gold)' : 'var(--border)'}`,
                background: varga === v.code ? 'var(--surface-3)' : 'transparent',
                color: varga === v.code ? 'var(--text-gold)' : 'var(--text-muted)',
                fontSize: '0.72rem',
                cursor: 'pointer',
              }}
            >
              {v.code}{v.score == null ? '' : ` ${v.score}`}
            </button>
          ))}
        </div>
        {active && (
          <>
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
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
