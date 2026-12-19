'use client'
// Compact chart summary shown in the birth-form drawer. Extracted from HomeClient.tsx.

import { useTranslations } from 'next-intl'
import { RASHI_HI } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { AYANAMSHA_NAMES, RASHI_NAMES } from '@/types/astrology'

export function ChartSummary({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('chart.actions')
  const tAy = useTranslations('chart.birthForm.ay')
  const ayName = (id: string) => (tAy.has(id) ? tAy(id) : AYANAMSHA_NAMES[id as keyof typeof AYANAMSHA_NAMES] ?? id)
  const { hi } = useLang()
  const asc = chart.lagnas.ascRashi as Rashi
  const rows = [
    { label: t('ascendant'), value: `${hi ? RASHI_HI[asc] : RASHI_NAMES[asc]} ${chart.lagnas.ascDegreeInRashi.toFixed(1)}°` },
    { label: t('ayanamsha'), value: `${ayName(chart.meta.settings.ayanamsha)} ${chart.meta.ayanamshaValue.toFixed(3)}°` },
    { label: t('julianDay'), value: chart.meta.julianDay.toFixed(4), mono: true },
  ]
  return (
    <div style={{
      marginTop: '0.85rem',
      padding: '0.85rem 1rem',
      background: 'var(--gold-faint)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--r-md)',
    }}>
      <div className="label-caps" style={{ marginBottom: '0.5rem' }}>{t('summary')}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
        {rows.map(({ label, value, mono }) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', fontSize: 'var(--text-sm)' }}>
            <span style={{ color: 'var(--text-muted)' }}>{label}</span>
            <span style={{
              color: 'var(--text-secondary)',
              fontFamily: mono ? 'var(--font-mono)' : 'inherit',
              fontSize: mono ? 'var(--text-xs)' : 'var(--text-sm)',
            }}>{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
