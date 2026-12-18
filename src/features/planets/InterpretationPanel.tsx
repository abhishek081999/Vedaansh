'use client'

import React, { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartInterpretation, InterpretationInsight } from '@/types/astrology'
import { useChart } from '@/components/providers/ChartProvider'
import { useLang } from '@/i18n/useLang'
import { localizeChartInterpretation } from '@/lib/engine/advancedInterpretationLang'

interface InterpretationPanelProps {
  interpretation: ChartInterpretation
}

function toneStyles(tone: InterpretationInsight['tone']) {
  if (tone === 'supportive') {
    return { bg: 'rgba(78,205,196,0.12)', border: 'rgba(78,205,196,0.35)', text: 'var(--teal)' }
  }
  if (tone === 'caution') {
    return { bg: 'rgba(224,123,142,0.14)', border: 'rgba(224,123,142,0.35)', text: 'var(--rose)' }
  }
  return { bg: 'rgba(167,139,250,0.12)', border: 'rgba(167,139,250,0.35)', text: '#a78bfa' }
}

export function InterpretationPanel({ interpretation: source }: InterpretationPanelProps) {
  const t = useTranslations('planetsB.insights')
  const { lang } = useLang()
  const { chart } = useChart()
  const interpretation = useMemo(
    () =>
      chart
        ? localizeChartInterpretation(
            source,
            { grahas: chart.grahas, shadbala: chart.shadbala, ascRashi: chart.lagnas?.ascRashi },
            lang,
          )
        : source,
    [source, chart, lang],
  )
  return (
    <div className="card" style={{ padding: '1rem', background: 'var(--surface-2)', border: '1px solid var(--border-soft)' }}>
      <div style={{ fontSize: 'var(--text-3xs)', textTransform: 'none', letterSpacing: 0, color: 'var(--text-gold)', marginBottom: '0.5rem' }}>
        {t('layer')}
      </div>
      <div style={{ fontSize: 'var(--text-ui)', color: 'var(--text-secondary)', marginBottom: '0.9rem' }}>
        {interpretation.headline}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.75rem' }}>
        {interpretation.topInsights.map((insight) => {
          const color = toneStyles(insight.tone)
          return (
            <div
              key={insight.id}
              style={{
                border: `1px solid ${color.border}`,
                background: color.bg,
                borderRadius: 'var(--r-sm)',
                padding: '0.7rem 0.75rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--text-primary)' }}>{insight.title}</div>
                <div style={{ fontSize: 'var(--text-3xs)', color: color.text, textTransform: 'none', letterSpacing: 0 }}>
                  {t(`category.${insight.category}`)}
                </div>
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {insight.message}
              </div>
              {insight.actions?.length ? (
                <div style={{ marginTop: '0.45rem', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t('actions')}</span> {insight.actions.join(' · ')}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
