'use client'
// Ashtakavarga insights building blocks (direction compass, stat tile) and constants.
import React from 'react'
import { useTranslations } from 'next-intl'
import { Compass, Home, Layers, Scale, Sparkles, TrendingUp, CheckCircle2, CircleDot } from 'lucide-react'
import { type AshtakavargaInsights, type BinduBand, type NamedTotal } from '@/lib/engine/ashtakavargaInsights'
import styles from '@/features/ashtakavarga/AshtakavargaWorkspace.module.css'

export type SubTab = 'overview' | 'structure' | 'houses' | 'bhava' | 'timing'

export const SUB_TABS: { id: SubTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <Sparkles size={14} /> },
  { id: 'structure', label: 'Khandas', icon: <Layers size={14} /> },
  { id: 'houses', label: 'Houses', icon: <Home size={14} /> },
  { id: 'bhava', label: 'Bhava-Bhaavam', icon: <Scale size={14} /> },
  { id: 'timing', label: 'Timing', icon: <TrendingUp size={14} /> },
]

export const FOCUS_PRESETS: { house: number; label: string }[] = [
  { house: 10, label: 'Career' },
  { house: 7, label: 'Partner' },
  { house: 6, label: 'Health' },
  { house: 2, label: 'Wealth' },
  { house: 4, label: 'Home' },
  { house: 5, label: 'Children' },
  { house: 9, label: 'Fortune' },
  { house: 11, label: 'Gains' },
  { house: 1, label: 'Self' },
  { house: 12, label: 'Foreign' },
]

export function bandColor(band: BinduBand): string {
  switch (band) {
    case 'critical':
    case 'authority':
    case 'loss':
    case 'weak':
      return 'var(--rose)'
    case 'neutral':
      return 'var(--amber, var(--text-gold))'
    case 'functional':
    case 'clean':
      return 'var(--blue, #60a5fa)'
    case 'strong':
    case 'abundant':
      return 'var(--teal)'
    default:
      return 'var(--text-muted)'
  }
}

export function bandTint(band: BinduBand): string {
  switch (band) {
    case 'critical':
    case 'authority':
    case 'loss':
    case 'weak':
      return 'color-mix(in srgb, var(--rose) 12%, transparent)'
    case 'neutral':
      return 'color-mix(in srgb, var(--text-gold) 10%, transparent)'
    case 'functional':
    case 'clean':
      return 'color-mix(in srgb, var(--blue, #60a5fa) 10%, transparent)'
    case 'strong':
    case 'abundant':
      return 'color-mix(in srgb, var(--teal) 12%, transparent)'
    default:
      return 'var(--surface-1)'
  }
}

export function Meter({
  value,
  max,
  color,
  height = 8,
}: {
  value: number
  max: number
  color: string
  height?: number
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div
      style={{
        height,
        background: 'var(--surface-2)',
        borderRadius: 999,
        overflow: 'hidden',
        border: '1px solid var(--border-soft)',
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: '100%',
          background: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 70%, white))`,
          borderRadius: 999,
          transition: 'width 280ms ease',
        }}
      />
    </div>
  )
}

export function SectionHead({
  title,
  subtitle,
  icon,
}: {
  title: string
  subtitle?: string
  icon?: React.ReactNode
}) {
  return (
    <div style={{ marginBottom: '0.85rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
        {icon ? <span style={{ color: 'var(--text-gold)', display: 'inline-flex' }}>{icon}</span> : null}
        <h3
          style={{
            margin: 0,
            fontSize: 'var(--text-ui)',
            fontWeight: 600,
            color: 'var(--text-primary)',
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </h3>
      </div>
      {subtitle ? (
        <p style={{ margin: '0.28rem 0 0', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.45 }}>
          {subtitle}
        </p>
      ) : null}
    </div>
  )
}

export function StatTile({
  label,
  value,
  detail,
  accent,
  active,
}: {
  label: string
  value: string | number
  detail?: string
  accent?: string
  active?: boolean
}) {
  return (
    <div
      style={{
        padding: '0.85rem 0.9rem',
        borderRadius: 'var(--r-md)',
        border: `1px solid ${active ? 'var(--gold)' : 'var(--border-soft)'}`,
        background: active
          ? 'linear-gradient(160deg, var(--gold-faint), var(--surface-1))'
          : 'var(--surface-1)',
        minHeight: 92,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.2rem',
      }}
    >
      <div
        style={{
          fontSize: 'var(--text-3xs)',
          fontWeight: 600,
          letterSpacing: 0,
          textTransform: 'none',
          color: 'var(--text-muted)',
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: accent ?? 'var(--text-primary)', lineHeight: 1.1 }}>
        {value}
      </div>
      {detail ? (
        <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.4, marginTop: 'auto' }}>
          {detail}
        </div>
      ) : null}
    </div>
  )
}

export function CompareRow({
  items,
  peakId,
  accent = 'var(--teal)',
}: {
  items: NamedTotal[]
  peakId: string
  accent?: string
}) {
  const max = Math.max(...items.map((i) => i.total), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      {items.map((item) => {
        const peak = item.id === peakId
        return (
          <div key={item.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: 5 }}>
              <span
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: peak ? 800 : 600,
                  color: peak ? 'var(--text-gold)' : 'var(--text-secondary)',
                }}
              >
                {item.name}
                {peak ? ' · peak' : ''}
              </span>
              <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: peak ? 'var(--text-gold)' : accent, fontVariantNumeric: 'tabular-nums' }}>
                {item.total}
              </span>
            </div>
            <Meter value={item.total} max={max} color={peak ? 'var(--gold)' : accent} />
          </div>
        )
      })}
    </div>
  )
}

export function DirectionCompass({
  directions,
  peakId,
}: {
  directions: NamedTotal[]
  peakId: string
}) {
  const byId = Object.fromEntries(directions.map((d) => [d.id, d]))
  const cells: Array<{ id: string; label: string; gridArea: string }> = [
    { id: 'north', label: 'N', gridArea: '1 / 2' },
    { id: 'west', label: 'W', gridArea: '2 / 1' },
    { id: 'east', label: 'E', gridArea: '2 / 3' },
    { id: 'south', label: 'S', gridArea: '3 / 2' },
  ]
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1.2fr 1fr',
        gridTemplateRows: 'auto auto auto',
        gap: '0.45rem',
        alignItems: 'center',
        justifyItems: 'center',
        maxWidth: 320,
        margin: '0 auto',
      }}
    >
      {cells.map((c) => {
        const d = byId[c.id]
        const peak = c.id === peakId
        return (
          <div
            key={c.id}
            style={{
              gridArea: c.gridArea,
              width: '100%',
              minWidth: 88,
              padding: '0.65rem 0.5rem',
              borderRadius: 'var(--r-md)',
              border: `1px solid ${peak ? 'var(--gold)' : 'var(--border-soft)'}`,
              background: peak ? 'var(--gold-faint)' : 'var(--surface-1)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: 0 }}>
              {c.label}
            </div>
            <div style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: peak ? 'var(--text-gold)' : 'var(--teal)' }}>
              {d?.total ?? '—'}
            </div>
            <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginTop: 2 }}>
              {d?.name.split(' ')[0] ?? ''}
            </div>
          </div>
        )
      })}
      <div
        style={{
          gridArea: '2 / 2',
          width: 56,
          height: 56,
          borderRadius: '50%',
          border: '1px solid var(--border)',
          background: 'var(--surface-2)',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--text-gold)',
        }}
      >
        <Compass size={22} />
      </div>
    </div>
  )
}

export function HouseHeatStrip({ ratings }: { ratings: AshtakavargaInsights['houseRatings'] }) {
  const max = Math.max(...ratings.map((r) => r.bindus), 1)
  return (
    <div className={styles.heatStrip}>
      {ratings.map((h) => {
        const intensity = Math.max(0.18, h.bindus / max)
        return (
          <div
            key={h.house}
            title={`H${h.house}: ${h.bindus} — ${h.label}`}
            style={{
              borderRadius: 'var(--r-sm)',
              border: '1px solid var(--border-soft)',
              background: `color-mix(in srgb, ${bandColor(h.band)} ${Math.round(intensity * 55)}%, var(--surface-1))`,
              padding: '0.45rem 0.15rem',
              textAlign: 'center',
              minHeight: 64,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)' }}>H{h.house}</div>
            <div style={{ fontSize: 'var(--text-ui)', fontWeight: 600, color: bandColor(h.band), fontVariantNumeric: 'tabular-nums' }}>
              {h.bindus}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export const BAV_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const

export function Badge({
  tone,
  icon,
  text,
}: {
  tone: 'good' | 'warn' | 'info'
  icon: React.ReactNode
  text: string
}) {
  const color =
    tone === 'good' ? 'var(--teal)' : tone === 'warn' ? 'var(--rose)' : 'var(--blue, #60a5fa)'
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: 'var(--text-2xs)',
        fontWeight: 600,
        color,
        border: `1px solid color-mix(in srgb, ${color} 45%, transparent)`,
        background: `color-mix(in srgb, ${color} 12%, transparent)`,
        borderRadius: 999,
        padding: '0.28rem 0.55rem',
      }}
    >
      {icon}
      {text}
    </span>
  )
}

export function Callout({ tone, children }: { tone: 'good' | 'warn'; children: React.ReactNode }) {
  const color = tone === 'good' ? 'var(--teal)' : 'var(--rose)'
  return (
    <div
      style={{
        fontSize: 'var(--text-xs)',
        color: 'var(--text-secondary)',
        lineHeight: 1.45,
        padding: '0.65rem 0.75rem',
        borderRadius: 'var(--r-md)',
        border: `1px solid color-mix(in srgb, ${color} 40%, transparent)`,
        background: `color-mix(in srgb, ${color} 8%, transparent)`,
        borderLeft: `3px solid ${color}`,
      }}
    >
      {children}
    </div>
  )
}

export function YogaCard({ active, title, detail }: { active: boolean; title: string; detail: string }) {
  const t = useTranslations('ashtakavarga')
  return (
    <div
      style={{
        padding: '0.85rem',
        borderRadius: 'var(--r-md)',
        border: `1px solid ${active ? 'var(--gold)' : 'var(--border-soft)'}`,
        background: active
          ? 'linear-gradient(165deg, var(--gold-faint), var(--surface-1))'
          : 'var(--surface-1)',
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          fontSize: 'var(--text-3xs)',
          fontWeight: 600,
          letterSpacing: 0,
          textTransform: 'none',
          color: active ? 'var(--text-gold)' : 'var(--text-muted)',
          marginBottom: 6,
        }}
      >
        {active ? <CheckCircle2 size={12} /> : <CircleDot size={12} />}
        {active ? t('insights.active') : t('insights.inactive')}
      </div>
      <div style={{ fontSize: 'var(--text-ui)', fontWeight: 600, color: 'var(--text-primary)' }}>{title}</div>
      <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>{detail}</div>
    </div>
  )
}

export function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        padding: '0.65rem 0.55rem',
        borderRadius: 'var(--r-sm)',
        border: '1px solid var(--border-soft)',
        background: 'var(--surface-2)',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', letterSpacing: 0, textTransform: 'none' }}>
        {label}
      </div>
      <div style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--text-primary)', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </div>
    </div>
  )
}
