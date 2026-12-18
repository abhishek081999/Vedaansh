'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/numerology/shared.tsx
//  Shared display atoms for the Vedic Numerology sections
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import type { EngineLang } from '@/lib/engine/lang'
import type { Harmony } from '@/lib/engine/numerology/calc'
import type { CompoundQuality } from '@/lib/engine/numerology/data'

export function useNumerologyLang(): EngineLang {
  return useLang().lang
}

export const HARMONY_COLOR: Record<Harmony, string> = {
  excellent: 'var(--teal)',
  good: 'var(--teal)',
  neutral: 'var(--text-muted)',
  mixed: 'var(--gold)',
  challenging: 'var(--rose)',
}

export const QUALITY_COLOR: Record<CompoundQuality, string> = {
  fortunate: 'var(--teal)',
  mixed: 'var(--gold)',
  warning: 'var(--rose)',
}

export function HarmonyPill({ harmony, label }: { harmony: Harmony; label?: string }) {
  const t = useTranslations('numerology.harmony')
  const color = HARMONY_COLOR[harmony]
  return (
    <span style={{
      fontSize: 'var(--text-3xs)', fontWeight: 600, padding: '2px 8px', borderRadius: 99,
      border: `1px solid ${color}`, color, letterSpacing: 0, textTransform: 'none',
      whiteSpace: 'nowrap',
    }}>
      {label ?? t(harmony)}
    </span>
  )
}

export function NumberOrb({ value, size = 56, muted = false }: { value: number; size?: number; muted?: boolean }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: muted ? 'var(--surface-3)' : 'var(--gold-faint)',
      border: `1.5px solid ${muted ? 'var(--border-soft)' : 'var(--border-bright)'}`,
      fontFamily: 'var(--font-display)', fontSize: size * 0.48, fontWeight: 600,
      color: muted ? 'var(--text-muted)' : 'var(--text-gold)',
    }}>
      {value}
    </div>
  )
}

export function SectionCard({ title, subtitle, children, accent }: {
  title: string
  subtitle?: string
  children: React.ReactNode
  accent?: string
}) {
  return (
    <section style={{
      background: 'var(--surface-1)', border: '1px solid var(--border-soft)',
      borderLeft: accent ? `3px solid ${accent}` : '1px solid var(--border-soft)',
      borderRadius: 'var(--r-lg)', padding: 'clamp(0.85rem, 2vw, 1.25rem)',
      display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: 0,
    }}>
      <header>
        <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 500, color: 'var(--text-gold)' }}>
          {title}
        </h3>
        {subtitle && (
          <p style={{ margin: '0.2rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)', lineHeight: 1.5 }}>{subtitle}</p>
        )}
      </header>
      {children}
    </section>
  )
}

export function KeyValue({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', minWidth: 0 }}>
      <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>
        {label}
      </span>
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-primary)', lineHeight: 1.4 }}>{value}</span>
    </div>
  )
}

export function TagList({ items, color }: { items: (string | number)[]; color?: string }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
      {items.map(item => (
        <span key={item} style={{
          fontSize: 'var(--text-xs)', padding: '2px 9px', borderRadius: 'var(--r-sm)',
          background: 'var(--surface-2)', border: '1px solid var(--border-soft)',
          color: color ?? 'var(--text-secondary)',
        }}>
          {item}
        </span>
      ))}
    </div>
  )
}

export const gridColumns = (min: number): React.CSSProperties => ({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}px), 1fr))`,
  gap: '0.75rem',
})
