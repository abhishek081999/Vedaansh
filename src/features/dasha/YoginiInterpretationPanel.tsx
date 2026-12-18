'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dasha/YoginiInterpretationPanel.tsx
//  Active Yogini / Antar-Yogini narrative — collapsed by default
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import type { GrahaId } from '@/types/astrology'
import type { DashaNode } from '@/types/astrology'
import {
  getYoginiInterpretation,
  isBeneficNature,
  isMaleficNature,
  type YoginiInterpretation,
  type YoginiNature,
} from '@/lib/engine/dasha/yoginiInterpretations'

interface Props {
  nodes: DashaNode[]
}

const GRAHA_NAME: Record<string, string> = {
  Mo: 'Moon', Su: 'Sun', Ju: 'Jupiter', Ma: 'Mars',
  Me: 'Mercury', Sa: 'Saturn', Ve: 'Venus', Ra: 'Rahu',
}

function natureColor(nature: YoginiNature): string {
  if (nature === 'Highly Benefic' || nature === 'Benefic') return 'var(--teal)'
  if (nature === 'Mixed') return 'var(--gold)'
  return 'var(--rose)'
}

function natureBg(nature: YoginiNature): string {
  if (isBeneficNature(nature)) return 'rgba(78,205,196,0.08)'
  if (nature === 'Mixed') return 'var(--gold-faint)'
  return 'rgba(224,123,142,0.08)'
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
      <div className="label-caps" style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{title}</div>
      {children}
    </div>
  )
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
      <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{label}: </span>
      {value}
    </div>
  )
}

function YoginiCard({
  data,
  levelLabel,
  defaultExpanded = false,
}: {
  data: YoginiInterpretation
  levelLabel: string
  defaultExpanded?: boolean
}) {
  const t = useTranslations('dashaPanel')
  const { hi } = useLang()
  const [expanded, setExpanded] = useState(defaultExpanded)
  const planet = hi ? GRAHA_HI[data.lord as GrahaId] ?? data.lord : GRAHA_NAME[data.lord] ?? data.lord
  const borderColor = isMaleficNature(data.nature)
    ? 'var(--rose)'
    : isBeneficNature(data.nature)
      ? 'var(--teal)'
      : 'var(--gold-faint)'

  return (
    <div
      className="card"
      style={{
        padding: 0,
        overflow: 'hidden',
        border: `1px solid ${borderColor}`,
        background: `linear-gradient(135deg, var(--surface-1) 0%, ${natureBg(data.nature)} 100%)`,
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded(v => !v)}
        aria-expanded={expanded}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.85rem 1rem',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          fontFamily: 'inherit',
          color: 'inherit',
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="label-caps" style={{ color: natureColor(data.nature), marginBottom: '0.3rem' }}>
            {levelLabel}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, fontSize: 'var(--text-base)', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {data.name}
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', fontWeight: 500, marginLeft: '0.35rem' }}>
                ({planet})
              </span>
            </h3>
            <span
              style={{
                fontSize: 'var(--text-3xs)',
                fontWeight: 600,
                letterSpacing: 0,
                textTransform: 'none',
                color: natureColor(data.nature),
                background: natureBg(data.nature),
                border: `1px solid ${natureColor(data.nature)}`,
                borderRadius: 4,
                padding: '0.15rem 0.4rem',
              }}
            >
              {t(`vim.nature.${data.nature.replace(' ', '')}`)}
            </span>
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 4, fontWeight: 600 }}>
            {t(data.years === 1 ? 'yogini.year' : 'yogini.years', { n: data.years })} · {data.keyTheme}
          </div>
          {!expanded && (
            <p style={{ margin: '0.45rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {data.primaryPositive}
            </p>
          )}
        </div>
        <span
          style={{
            flexShrink: 0,
            fontSize: 'var(--text-3xs)',
            fontWeight: 600,
            color: 'var(--text-muted)',
            paddingTop: 2,
            whiteSpace: 'nowrap',
          }}
        >
          {expanded ? t('yogini.less') : t('yogini.more')}
        </span>
      </button>

      {expanded && (
        <div
          style={{
            padding: '0 1rem 1rem',
            borderTop: '1px solid var(--border-soft)',
            paddingTop: '0.85rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '0.85rem',
          }}
        >
          <Section title={t('yogini.positive')}>
            <Line label={t('yogini.primary')} value={data.primaryPositive} />
            <Line label={t('yogini.secondary')} value={data.secondaryBenefits} />
          </Section>
          <Section title={t('yogini.mind')}>
            <Line label={t('yogini.state')} value={data.psychologicalState} />
            <Line label={t('yogini.activation')} value={data.mentalActivation} />
          </Section>
          <Section title={t('yogini.risks')}>
            {data.negativeEffects
              ? <Line label={t('yogini.negatives')} value={data.negativeEffects} />
              : <div style={{ fontSize: 'var(--text-sm)', color: 'var(--teal)' }}>{t('yogini.favorable')}</div>}
            {data.healthConcerns && <Line label={t('yogini.health')} value={data.healthConcerns} />}
            {data.otherRisks && <Line label={t('yogini.other')} value={data.otherRisks} />}
          </Section>
          <Section title={t('yogini.triggers')}>
            <Line label={t('yogini.triggersLabel')} value={data.primaryTriggers} />
            <Line label={t('yogini.lifeEvents')} value={data.lifeEvents} />
          </Section>
        </div>
      )}
    </div>
  )
}

export function YoginiInterpretationPanel({ nodes }: Props) {
  const t = useTranslations('dashaPanel.yogini')
  const { lang } = useLang()
  const activePath = useMemo(() => {
    const path: DashaNode[] = []
    let current = nodes.find(n => n.isCurrent)
    while (current) {
      path.push(current)
      current = current.children.find(c => c.isCurrent)
    }
    return path
  }, [nodes])

  if (activePath.length < 1) return null

  const maha = getYoginiInterpretation(activePath[0].lord, lang)
  const antar = activePath[1] ? getYoginiInterpretation(activePath[1].lord, lang) : null
  if (!maha) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      <div className="label-caps" style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', padding: '0 0.15rem' }}>
        {t('title')}
      </div>
      <YoginiCard data={maha} levelLabel={t('maha')} />
      {antar && (
        <YoginiCard data={antar} levelLabel={t('antar')} />
      )}
    </div>
  )
}
