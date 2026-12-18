'use client'
// ─────────────────────────────────────────────────────────────
//  src/components/ui/patterns/ChartContextBar.tsx
//  Sticky birth context strip — name, datetime, place, ascendant
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { Star } from 'lucide-react'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { RASHI_HI } from '@/i18n/jyotish'
import { formatTagLabel } from '@/lib/chart/tags'
import { cn } from '@/lib/ui/cn'

export interface ChartContextBarProps {
  chart: ChartOutput
  tags?: string[]
  isMobile?: boolean
  /** CSS length for right padding when mobile action icons overlay the strip */
  mobileReserveRight?: string
  actions?: React.ReactNode
  className?: string
  /** Show star to mark / highlight the user's default (login) chart */
  showDefaultStar?: boolean
  isDefaultChart?: boolean
  defaultStarBusy?: boolean
  onSetDefault?: () => void
}

function formatBirthDateTime(birthDate: string, birthTime: string): string {
  const [y, mm, dd] = birthDate.split('-')
  const [h, min] = birthTime.split(':').map(Number)
  const ampm = h >= 12 ? 'pm' : 'am'
  return `${dd} ${mm} ${y} · ${h % 12 || 12}:${String(min).padStart(2, '0')} ${ampm}`
}

export function ChartContextBar({
  chart,
  tags = [],
  isMobile = false,
  mobileReserveRight,
  actions,
  className,
  showDefaultStar = false,
  isDefaultChart = false,
  defaultStarBusy = false,
  onSetDefault,
}: ChartContextBarProps) {
  const t = useTranslations('chart.actions')
  const { hi } = useLang()
  const ascRashi = chart.lagnas.ascRashi as Rashi

  return (
    <div
      className={cn('chart-context-bar chart-name-strip', className)}
      style={isMobile && mobileReserveRight ? { paddingRight: mobileReserveRight } : undefined}
    >
      <span className="name-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
        {chart.meta.name}
        {showDefaultStar && onSetDefault && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (!isDefaultChart && !defaultStarBusy) onSetDefault()
            }}
            disabled={defaultStarBusy || isDefaultChart}
            title={isDefaultChart ? 'Default chart (loads on login)' : 'Set as default (load on login)'}
            aria-label={isDefaultChart ? t('defaultChart') : t('setDefault')}
            aria-pressed={isDefaultChart}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isDefaultChart ? 'rgba(201,168,76,0.12)' : 'transparent',
              border: isDefaultChart ? '1px solid rgba(201,168,76,0.35)' : '1px solid transparent',
              borderRadius: 'var(--r-sm)',
              cursor: isDefaultChart || defaultStarBusy ? 'default' : 'pointer',
              padding: '0.15rem',
              color: isDefaultChart ? 'var(--gold)' : 'var(--text-muted)',
              opacity: defaultStarBusy ? 0.5 : isDefaultChart ? 1 : 0.55,
              transition: 'color 0.15s, opacity 0.15s, background 0.15s, border-color 0.15s',
              lineHeight: 1,
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              if (!isDefaultChart) e.currentTarget.style.opacity = '1'
            }}
            onMouseLeave={(e) => {
              if (!isDefaultChart) e.currentTarget.style.opacity = '0.55'
            }}
          >
            <Star
              size={isMobile ? 15 : 16}
              strokeWidth={2}
              fill={isDefaultChart ? 'currentColor' : 'none'}
              aria-hidden
            />
          </button>
        )}
      </span>
      <span className="name-sep hide-mobile">·</span>
      <span className="name-detail hide-mobile">
        {formatBirthDateTime(chart.meta.birthDate, chart.meta.birthTime)}
      </span>
      <span className="name-sep hide-mobile">·</span>
      <span
        className="name-detail hide-mobile"
        style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
      >
        {chart.meta.birthPlace}
      </span>
      <span className="name-sep hide-mobile">·</span>
      <span className="name-asc hide-mobile">
        {hi ? RASHI_HI[ascRashi] : RASHI_NAMES[ascRashi]} {chart.lagnas.ascDegreeInRashi.toFixed(1)}°
      </span>
      {tags.length > 0 && (
        <span
          className="chart-context-tags"
          style={{
            flexBasis: '100%',
            display: 'flex',
            gap: '0.35rem',
            flexWrap: 'wrap',
            alignItems: 'center',
            marginTop: isMobile ? '0.1rem' : '-0.1rem',
          }}
        >
          {tags.map(t => (
            <span
              key={t}
              className="badge"
              style={{
                fontSize: 'var(--text-2xs)',
                padding: '0.1rem 0.45rem',
                background: 'rgba(201,168,76,0.06)',
                color: 'var(--gold)',
                border: '1px solid rgba(201,168,76,0.12)',
              }}
            >
              {formatTagLabel(t)}
            </span>
          ))}
        </span>
      )}
      {actions}
    </div>
  )
}
