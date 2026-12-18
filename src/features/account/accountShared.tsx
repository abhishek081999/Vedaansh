'use client'
// Account page building blocks (preference select / toggle, quick action tile) and types.
import { Link } from '@/i18n/navigation'
import React from 'react'

export type TFn = (key: string) => string

export function ayanamshaOptions(t: TFn) {
  return (['lahiri_vp285', 'lahiri', 'true_chitra', 'true_revati', 'raman', 'yukteshwar'] as const).map(value => ({
    value,
    label: t(`prefs.ayanOptions.${value}`),
  }))
}

export function chartStyleOptions(t: TFn) {
  return (['north', 'south', 'circle', 'sarvatobhadra'] as const).map(value => ({
    value,
    label: t(`prefs.styleOptions.${value}`),
  }))
}

export function houseOptions(t: TFn) {
  return (['whole_sign', 'placidus', 'equal'] as const).map(value => ({
    value,
    label: t(`prefs.houseOptions.${value}`),
  }))
}

export function nodeOptions(t: TFn) {
  return (['mean', 'true'] as const).map(value => ({
    value,
    label: t(`prefs.nodeOptions.${value}`),
  }))
}

export function PrefSelect({ label, value, options, onChange }: {
  label: string
  value: string | number
  options: { value: string | number; label: string }[]
  onChange: (v: string) => void
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
      <label style={{
        fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-secondary)',
        fontFamily: 'var(--font-display)', minWidth: 160, flexShrink: 0,
      }}>{label}</label>
      <select
        className="input"
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{ flex: 1, minWidth: 180, maxWidth: 280 }}
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  )
}

export function PrefToggle({ label, desc, value, onChange }: {
  label: string; desc?: string; value: boolean; onChange: (v: boolean) => void
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>{label}</div>
        {desc && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', fontFamily: 'var(--font-display)', fontStyle: 'normal' }}>{desc}</div>}
      </div>
      <button
        onClick={() => onChange(!value)}
        style={{
          width: 44, height: 24, borderRadius: 99, position: 'relative', flexShrink: 0,
          background: value ? 'var(--accent)' : 'var(--surface-4)',
          border: 'none', cursor: 'pointer', transition: 'background 0.2s',
        }}
      >
        <div style={{
          position: 'absolute', top: 4, left: value ? 22 : 4,
          width: 16, height: 16, borderRadius: '50%', background: '#fff',
          transition: 'left 0.2s',
        }} />
      </button>
    </div>
  )
}

export function QuickActionTile({
  href,
  icon,
  label,
  sub,
  onClick,
  danger,
}: {
  href?: string
  icon: string
  label: string
  sub: string
  onClick?: () => void
  danger?: boolean
}) {
  const inner = (
    <>
      {icon && (
        <span style={{ fontSize: 'var(--text-base)', lineHeight: 1, flexShrink: 0 }} aria-hidden>
          {icon}
        </span>
      )}
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: 'var(--text-sm)',
            fontWeight: 600,
            color: danger ? 'var(--rose)' : 'var(--text-primary)',
            fontFamily: 'var(--font-display)',
          }}
        >
          {label}
        </div>
        <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.25 }}>{sub}</div>
      </div>
    </>
  )
  const baseStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.55rem',
    padding: '0.62rem 0.72rem',
    borderRadius: 'var(--r-md)',
    border: `1px solid ${danger ? 'rgba(224,123,142,0.28)' : 'var(--border-soft)'}`,
    background: danger ? 'rgba(224,123,142,0.05)' : 'color-mix(in oklab, var(--surface-2) 94%, var(--surface-1) 6%)',
    textDecoration: 'none',
    transition: 'border-color 0.15s, box-shadow 0.15s, transform 0.15s',
    cursor: 'pointer',
    textAlign: 'left',
    font: 'inherit',
    width: '100%',
    boxSizing: 'border-box',
  }
  if (href) {
    return (
      <Link href={href} style={baseStyle} className="account-quick-tile">
        {inner}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} style={baseStyle} className="account-quick-tile account-quick-tile--danger">
      {inner}
    </button>
  )
}

export type AccountTabId = 'profile' | 'branding' | 'birth' | 'preferences' | 'billing'
