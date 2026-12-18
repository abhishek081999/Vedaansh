'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/DashboardCardShell.tsx
//  Shared panel chrome and row primitives for dashboard insight cards
// ─────────────────────────────────────────────────────────────

import React from 'react'

export type CardTone = 'good' | 'watch' | 'alert' | 'neutral'

export const TONE_COLOR: Record<CardTone, string> = {
  good: 'var(--teal)',
  watch: 'var(--amber)',
  alert: 'var(--rose)',
  neutral: 'var(--text-muted)',
}

interface DashCardProps {
  title: string
  /** Small right-aligned text in the header (e.g. a date). */
  meta?: React.ReactNode
  /** Optional header action, e.g. "Open →". */
  actionLabel?: string
  onAction?: () => void
  children: React.ReactNode
}

export function DashCard({ title, meta, actionLabel, onAction, children }: DashCardProps) {
  return (
    <div className="panel fade-up">
      <div className="panel-header">
        <span>{title}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          {meta ? (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>{meta}</span>
          ) : null}
          {actionLabel && onAction ? (
            <button
              type="button"
              onClick={onAction}
              style={{ fontSize: 'var(--text-xs)', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              {actionLabel}
            </button>
          ) : null}
        </span>
      </div>
      <div style={{ padding: '0.6rem 0.9rem' }}>{children}</div>
    </div>
  )
}

export function DashRow({
  label,
  value,
  tone = 'neutral',
  dot = false,
}: {
  label: string
  value: React.ReactNode
  tone?: CardTone
  dot?: boolean
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: '0.5rem',
        padding: '0.2rem 0',
        borderBottom: '1px solid var(--border-soft)',
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.3rem',
          fontSize: 'var(--text-xs)',
          fontWeight: 600,
          textTransform: 'none',
          letterSpacing: 0,
          color: 'var(--text-muted)',
          flexShrink: 0,
        }}
      >
        {dot ? <span style={{ width: 6, height: 6, borderRadius: '50%', background: TONE_COLOR[tone], display: 'inline-block' }} /> : null}
        {label}
      </span>
      <span style={{ fontSize: 'var(--text-xs)', color: tone === 'neutral' ? 'var(--text-primary)' : TONE_COLOR[tone], textAlign: 'right', minWidth: 0 }}>
        {value}
      </span>
    </div>
  )
}

/**
 * Row for a labelled verdict with a longer explanation: label and status
 * share the first line, the detail wraps underneath at full card width.
 */
export function DashStatusRow({
  label,
  status,
  detail,
  tone = 'neutral',
}: {
  label: string
  status: React.ReactNode
  detail?: React.ReactNode
  tone?: CardTone
}) {
  const color = TONE_COLOR[tone]
  return (
    <div style={{ padding: '0.32rem 0', borderBottom: '1px solid var(--border-soft)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            fontSize: 'var(--text-xs)',
            fontWeight: 600,
            textTransform: 'none',
            letterSpacing: 0,
            color: 'var(--text-secondary)',
            minWidth: 0,
          }}
        >
          <span aria-hidden style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
          {label}
        </span>
        <span
          style={{
            flexShrink: 0,
            fontSize: 'var(--text-2xs)',
            fontWeight: 600,
            letterSpacing: 0,
            color,
            padding: '0.05rem 0.4rem',
            borderRadius: 999,
            border: `1px solid color-mix(in srgb, ${color} 35%, transparent)`,
            background: `color-mix(in srgb, ${color} 10%, transparent)`,
          }}
        >
          {status}
        </span>
      </div>
      {detail ? (
        <p style={{ margin: '0.2rem 0 0 0.75rem', fontSize: 'var(--text-xs)', lineHeight: 1.45, color: 'var(--text-muted)' }}>{detail}</p>
      ) : null}
    </div>
  )
}

export function DashNote({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: '0.35rem 0 0.1rem', fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', lineHeight: 1.45 }}>{children}</p>
}

export function DashEmpty({ children }: { children: React.ReactNode }) {
  return <p style={{ margin: 0, padding: '0.3rem 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{children}</p>
}
