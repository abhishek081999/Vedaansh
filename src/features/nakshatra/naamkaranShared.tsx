'use client'
// Naamkaran panel: translation hook, sub-tab ids, and the small Pill / Card / SoundChip blocks.

import React from 'react'
import { naamSoundDe, naamDisplayName, naamkaranGenderLabel, type NaamkaranResult } from '@/lib/engine/naamkaran'
import { suggestSahasranamaNames } from '@/lib/engine/naamkaranNames'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'

export type T = ReturnType<typeof useTranslations>

/** Naamkaran helpers in the page language. */
export function useNk() {
  const t = useTranslations('chartTools.naam')
  const { lang, hi } = useLang()
  return {
    t,
    lang,
    hi,
    /** Sound for display: Devanagari on Hindi pages. */
    sd: (sound: string, nak?: number, pada?: number, session = false) => (hi ? naamSoundDe(sound, nak, pada, session) : sound),
    gender: (g: string) => naamkaranGenderLabel(g as Parameters<typeof naamkaranGenderLabel>[0], lang),
    parity: (p: string) => (hi ? t(`parity.${p}`) : p),
    priority3: (p: string) => (hi ? t(`priority.${p}`) : p.slice(0, 3)),
    /** Curated name in the page script. */
    nm: (name: string) => naamDisplayName(name, lang),
  }
}

export function stemTag(t: T, key: 'rashi' | 'janma' | 'vyavahara' | 'shadbala'): string {
  return t(`stem.${key}`)
}

export type SubTab = 'overview' | 'rashi' | 'twoname' | 'session' | 'checks' | 'ishta' | 'names'

export const SUB_TABS: { id: SubTab; free?: boolean }[] = [
  { id: 'overview', free: true },
  { id: 'rashi' },
  { id: 'twoname' },
  { id: 'session' },
  { id: 'checks' },
  { id: 'ishta' },
  { id: 'names' },
]

export function Pill({
  children,
  gold,
  color,
}: {
  children: React.ReactNode
  gold?: boolean
  color?: string
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        fontSize: 'var(--text-3xs)',
        fontWeight: 600,
        padding: '0.12rem 0.4rem',
        borderRadius: 'var(--r-sm)',
        border: gold ? '1px solid var(--gold-faint)' : '1px solid var(--border)',
        background: gold ? 'var(--gold-faint)' : 'var(--surface-2)',
        color: color ?? (gold ? 'var(--gold)' : 'var(--text-secondary)'),
      }}
    >
      {children}
    </span>
  )
}

export function Card({
  title,
  children,
  accent,
}: {
  title: string
  children: React.ReactNode
  accent?: string
}) {
  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-md)',
        background: 'var(--surface-2)',
        padding: '0.7rem 0.8rem',
      }}
    >
      <div
        style={{
          fontSize: 'var(--text-xs)',
          fontWeight: 600,
          color: accent ?? 'var(--text-primary)',
          marginBottom: '0.35rem',
        }}
      >
        {title}
      </div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
        {children}
      </div>
    </div>
  )
}

export function SoundChip({
  sound,
  active,
  marked,
  onClick,
  meta,
}: {
  sound: string
  active?: boolean
  marked?: boolean
  onClick?: () => void
  meta?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 2,
        padding: '0.35rem 0.55rem',
        borderRadius: 'var(--r-sm)',
        border: active || marked ? '1px solid var(--gold)' : '1px solid var(--border)',
        background: active ? 'var(--gold-faint)' : 'var(--surface-1, var(--surface-2))',
        color: active || marked ? 'var(--gold)' : 'var(--text-primary)',
        cursor: onClick ? 'pointer' : 'default',
        fontWeight: 600,
        fontSize: 'var(--text-ui)',
        fontFamily: 'var(--font-mono)',
        minWidth: '3.2rem',
      }}
    >
      {sound}
      {meta && (
        <span style={{ fontSize: 'var(--text-3xs)', fontWeight: 600, color: 'var(--text-muted)', fontFamily: 'inherit' }}>
          {meta}
        </span>
      )}
    </button>
  )
}

export function stemsFor(
  role: { sound: string; syllableCount: number; suggestions: NaamkaranResult['suggestions'] },
  ishtaKey: NaamkaranResult['ishta'],
  activeSound: string,
  tag: string,
) {
  if (!ishtaKey) return role.suggestions
  if (activeSound === role.sound) return role.suggestions
  const syllables = (role.syllableCount === 5 ? 3 : role.syllableCount) as 2 | 3 | 4
  return suggestSahasranamaNames({
    key: ishtaKey.sahasranamaKey,
    startSound: activeSound,
    syllables,
  }).map((s) => ({
    name: s.name,
    syllables: s.syllables,
    startSound: activeSound,
    source: ishtaKey.sahasranama,
    note: tag,
  }))
}
