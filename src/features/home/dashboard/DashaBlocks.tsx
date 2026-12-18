'use client'
// Dashboard dasha blocks: Vimshottari, Yogini, Kalachakra. Extracted from HomeClient.tsx.

import { useRouter } from '@/i18n/navigation'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Settings2 } from 'lucide-react'
import type { ChartOutput, DashaNode } from '@/types/astrology'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const DashaTree = dynamic(() => import('@/features/dasha/DashaTree').then(m => m.DashaTree), { ssr: false, loading: panelLoading })
const KalachakraAnalysisPanel = dynamic(() => import('@/features/dasha/KalachakraAnalysisPanel').then(m => m.KalachakraAnalysisPanel), { ssr: false, loading: panelLoading })

const VIMSHOTTARI_TARA_IDS = ['Mo', 'As', 'Su', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const

export function VimshottariDashaBlock({
  nodes,
  birthDate,
  timezone,
  tara,
  tribhagi,
  userPlan,
  onTara,
  onTribhagi,
}: {
  nodes: import('@/types/astrology').DashaNode[]
  birthDate: Date
  timezone?: string
  tara: string
  tribhagi: boolean
  userPlan: 'free' | 'gold' | 'platinum'
  onTara: (id: string) => void
  onTribhagi: (on: boolean) => void
}) {
  const router = useRouter()
  const tw = useTranslations('chart.workspace')
  const [showSettings, setShowSettings] = useState(false)
  const chipStyle = (active: boolean, locked = false): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 22,
    minWidth: 24,
    padding: '0 0.3rem',
    fontSize: 'var(--text-2xs)',
    fontFamily: 'var(--font-chart-planets)',
    lineHeight: 1,
    background: active ? 'var(--gold-faint)' : 'transparent',
    border: `1px solid ${active ? 'var(--gold)' : 'var(--border-soft)'}`,
    borderRadius: 4,
    cursor: 'pointer',
    color: locked ? 'var(--text-muted)' : (active ? 'var(--text-gold)' : 'var(--text-secondary)'),
    fontWeight: active ? 700 : 500,
    opacity: locked ? 0.5 : 1,
  })
  const segStyle = (active: boolean, first: boolean): React.CSSProperties => ({
    height: 22,
    padding: '0 0.55rem',
    fontSize: 'var(--text-2xs)',
    fontFamily: 'var(--font-body)',
    lineHeight: 1,
    border: 0,
    borderLeft: first ? 0 : '1px solid var(--border-soft)',
    background: active ? 'var(--gold-faint)' : 'transparent',
    color: active ? 'var(--text-gold)' : 'var(--text-secondary)',
    fontWeight: active ? 700 : 500,
    cursor: 'pointer',
  })
  const label: React.CSSProperties = { fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', fontWeight: 600, marginRight: '0.1rem' }

  const settingsChanged = tara !== 'Mo' || tribhagi

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', position: 'relative' }}>
      {/* Tara / Mode live behind a small settings toggle; the summary shows what is active. */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.4rem', marginBottom: '-0.25rem' }}>
        {settingsChanged && !showSettings && (
          <span style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            {tw('tara')} <b style={{ color: 'var(--text-gold)', fontFamily: 'var(--font-chart-planets)' }}>{tara}</b>
            {' · '}{tribhagi ? tw('tribhagi') : tw('standard')}
          </span>
        )}
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          aria-expanded={showSettings}
          aria-label={tw('dashaSettings')}
          title={tw('dashaSettings')}
          style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 22, height: 22, padding: 0, borderRadius: 4,
            border: `1px solid ${showSettings ? 'var(--gold)' : 'var(--border-soft)'}`,
            background: showSettings ? 'var(--gold-faint)' : 'transparent',
            color: showSettings || settingsChanged ? 'var(--text-gold)' : 'var(--text-muted)',
            cursor: 'pointer',
          }}
        >
          <Settings2 size={12} aria-hidden />
        </button>
      </div>
      {showSettings && (
      <div className="fade-in" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem 0.6rem', flexWrap: 'wrap', padding: '0.4rem 0.5rem', background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-sm)' }}>
        <div role="radiogroup" aria-label={tw('tara')} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', flexWrap: 'wrap' }}>
          <span style={label}>{tw('tara')}</span>
          {VIMSHOTTARI_TARA_IDS.map((id) => {
            const locked = userPlan === 'free' && id !== 'Mo'
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={tara === id}
                onClick={() => (locked ? router.push('/pricing') : onTara(id))}
                title={locked ? tw('requiresGold') : undefined}
                style={chipStyle(tara === id, locked)}
              >
                {id}
              </button>
            )
          })}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
          <span style={label}>{tw('mode')}</span>
          <div role="radiogroup" aria-label={tw('mode')} style={{ display: 'inline-flex', border: '1px solid var(--border-soft)', borderRadius: 4, overflow: 'hidden' }}>
            <button type="button" role="radio" aria-checked={!tribhagi} onClick={() => onTribhagi(false)} style={segStyle(!tribhagi, true)}>{tw('standard')}</button>
            <button type="button" role="radio" aria-checked={tribhagi} onClick={() => onTribhagi(true)} style={segStyle(tribhagi, false)} title={tw('tribhagiTitle')}>{tw('tribhagi')}</button>
          </div>
        </div>
      </div>
      )}
      <DashaTree
        nodes={nodes}
        birthDate={birthDate}
        timezone={timezone}
        showNakshatra={tribhagi}
        tribhagi={tribhagi}
        maxDepth={userPlan === 'free' ? 4 : 6}
      />
    </div>
  )
}

export function YoginiDashaBlock({
  nodes,
  birthDate,
  timezone,
}: {
  nodes: import('@/types/astrology').DashaNode[]
  birthDate: Date
  timezone?: string
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <DashaTree nodes={nodes} birthDate={birthDate} timezone={timezone} maxDepth={3} />
    </div>
  )
}

export function KalachakraReading({
  chart,
  nodes,
  compact = false,
}: {
  chart: ChartOutput
  nodes: DashaNode[]
  compact?: boolean
}) {
  const lon = chart.grahas.find((g) => g.id === 'Mo')?.lonSidereal
  if (lon == null || !Number.isFinite(lon) || !nodes.length) return null
  return (
    <KalachakraAnalysisPanel
      moonLonSidereal={lon}
      nodes={nodes}
      grahas={chart.grahas}
      ascRashi={chart.lagnas.ascRashi}
      timezone={chart.meta.timezone}
      compact={compact}
    />
  )
}

/** Scroll a panel into view inside the app main scroller (not window). */
