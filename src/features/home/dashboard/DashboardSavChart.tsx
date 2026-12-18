'use client'
// Dashboard Ashtakavarga (SAV / BAV) chart and view picker. Extracted from HomeClient.tsx.

import { useLocale, useTranslations } from 'next-intl'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import type { GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { RASHI_SHORT } from '@/types/astrology'

const DASHBOARD_AV_PLANETS = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const
export type DashboardAvView = 'sav' | (typeof DASHBOARD_AV_PLANETS)[number]

const DASHBOARD_AV_SELECT_STYLE: React.CSSProperties = {
  padding: '0.15rem 0.35rem',
  fontSize: 'var(--text-3xs)',
  background: 'var(--surface-3)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-soft)',
  borderRadius: '3px',
  fontFamily: 'inherit',
  maxWidth: '100%',
}

/** Space (px) between cards in the dashboard detail grid. */
export const DASHBOARD_MASONRY_GAP = 12

export function DashboardAvViewSelect({
  value,
  onChange,
}: {
  value: DashboardAvView
  onChange: (v: DashboardAvView) => void
}) {
  const t = useTranslations('chart.strength')
  const hi = useLocale() === 'hi'
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as DashboardAvView)}
      aria-label={t('avView')}
      style={DASHBOARD_AV_SELECT_STYLE}
    >
      <option value="sav">{t('sav')}</option>
      {DASHBOARD_AV_PLANETS.map((p) => (
        <option key={p} value={p}>
          {t('bav', { planet: (hi ? GRAHA_HI[p as GrahaId] : GRAHA_NAMES[p]) ?? p })}
        </option>
      ))}
    </select>
  )
}

export function DashboardSavChart({
  sav,
  ascRashi,
  size = 220,
  mode = 'sav',
}: {
  sav: number[]
  ascRashi: number
  size?: number
  /** SAV uses 24–32+ bands; BAV uses 0–8 class bands */
  mode?: 'sav' | 'bav'
}) {
  const hiSav = useLocale() === 'hi'
  const CHART_COLOR = {
    teal: 'var(--teal, #4fd1c5)',
    blue: 'var(--blue, #60a5fa)',
    gold: 'var(--text-gold, #f6d365)',
    rose: 'var(--rose, #fb7185)',
    muted: 'var(--text-muted, #94a3b8)',
    border: 'var(--border-soft, #3b3f5c)',
  } as const

  const S = size
  const Q = S / 4
  const M = S / 2

  const polyPts = (h: number): [number, number][] => {
    switch (h) {
      case 1: return [[Q, Q], [M, M], [3 * Q, Q], [M, 0]]
      case 2: return [[0, 0], [Q, Q], [M, 0]]
      case 3: return [[0, 0], [0, M], [Q, Q]]
      case 4: return [[0, M], [Q, 3 * Q], [M, M], [Q, Q]]
      case 5: return [[0, M], [0, S], [Q, 3 * Q]]
      case 6: return [[Q, 3 * Q], [0, S], [M, S]]
      case 7: return [[Q, 3 * Q], [M, S], [3 * Q, 3 * Q], [M, M]]
      case 8: return [[3 * Q, 3 * Q], [M, S], [S, S]]
      case 9: return [[3 * Q, 3 * Q], [S, S], [S, M]]
      case 10: return [[3 * Q, Q], [M, M], [3 * Q, 3 * Q], [S, M]]
      case 11: return [[3 * Q, Q], [S, M], [S, 0]]
      case 12: return [[M, 0], [3 * Q, Q], [S, 0]]
      default: return []
    }
  }

  const centroid = (pts: [number, number][]) => ({
    x: pts.reduce((sum, p) => sum + p[0], 0) / pts.length,
    y: pts.reduce((sum, p) => sum + p[1], 0) / pts.length,
  })

  const colorForValue = (v: number) => {
    if (mode === 'bav') {
      if (v >= 6) return CHART_COLOR.teal
      if (v >= 4) return CHART_COLOR.blue
      if (v >= 3) return CHART_COLOR.gold
      return CHART_COLOR.rose
    }
    if (v >= 32) return CHART_COLOR.teal
    if (v >= 28) return CHART_COLOR.blue
    if (v >= 24) return CHART_COLOR.gold
    return CHART_COLOR.rose
  }

  // Inset stroke so the outer border is not clipped by overflow:hidden parents
  const pad = 1
  const view = S + pad * 2

  return (
    <svg
      viewBox={`${-pad} ${-pad} ${view} ${view}`}
      style={{ display: 'block', width: '100%', height: 'auto', maxWidth: S, margin: '0 auto' }}
      overflow="visible"
    >
      {Array.from({ length: 12 }, (_, i) => i + 1).map((houseNo) => {
        const pts = polyPts(houseNo)
        const pos = centroid(pts)
        const rashi = ((ascRashi - 1 + houseNo - 1) % 12) + 1
        const val = sav[rashi - 1] ?? 0
        return (
          <g key={houseNo}>
            <polygon
              points={pts.map((p) => p.join(',')).join(' ')}
              fill="var(--surface-1)"
              stroke={CHART_COLOR.border}
              strokeWidth="1"
            />
            <text
              x={pos.x}
              y={pos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={S * 0.095}
              fontWeight="600"
              fill={colorForValue(val)}
            >
              {val}
            </text>
            <text
              x={pos.x}
              y={pos.y + S * 0.06}
              textAnchor="middle"
              fontSize={S * 0.03}
              fill={rashi === ascRashi ? CHART_COLOR.gold : CHART_COLOR.muted}
              fontWeight="600"
            >
              {hiSav ? RASHI_HI[rashi as Rashi] : RASHI_SHORT[rashi as Rashi]}
            </text>
          </g>
        )
      })}
      <rect x={0} y={0} width={S} height={S} fill="none" stroke={CHART_COLOR.border} strokeWidth="1" />
      <text x={S * 0.5} y={S * 0.47} textAnchor="middle" fontSize={S * 0.08} fill={CHART_COLOR.muted} fontWeight="600">
        {ascRashi}
      </text>
    </svg>
  )
}
