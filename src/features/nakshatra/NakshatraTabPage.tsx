'use client'
import React from 'react'
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { useParams } from 'next/navigation'
import { useChart } from '@/components/providers/ChartProvider'
import type { NakshatraSubTab } from '@/features/nakshatra/NakshatraPanel'

const NakshatraPanel = dynamic(() => import('@/features/nakshatra/NakshatraPanel').then(m => m.NakshatraPanel), { ssr: false, loading: () => <PanelLoader /> })
const NakshatraEmpty = dynamic(() => import('@/features/nakshatra/NakshatraPanel').then(m => m.NakshatraEmpty), { ssr: false })

const TABS = new Set<NakshatraSubTab>([
  'overview', 'planet', 'starlords', 'degrees', 'gandmool',
  'special', 'journey', 'navtara', 'taramandal', 'compat',
  'bestdays', 'birthday', 'slowtransits', 'kota', 'muhurta', 'panchaka', 'latta', 'ghatak',
  'profession', 'medical', 'remedies', 'namakshar',
])

/** Old slugs that moved: /nakshatra/advanced → Special Stars. */
const ALIASES: Record<string, NakshatraSubTab> = { advanced: 'special' }

export default function NakshatraTabPage() {
  const { tab } = useParams()
  const { chart, openBirthForm } = useChart()
  const raw = Array.isArray(tab) ? tab[0] : tab
  const subTab: NakshatraSubTab = raw && TABS.has(raw as NakshatraSubTab)
    ? raw as NakshatraSubTab
    : (raw && ALIASES[raw]) || 'overview'

  if (!chart) {
    return (
      <div className="main-responsive-padding fade-up" style={{ minWidth: 0, padding: 'clamp(1rem, 3vw, 2rem)' }}>
        <NakshatraEmpty
          onOpenBirthForm={openBirthForm}
          detailKey="emptyTabDetail"
        />
      </div>
    )
  }

  return (
    <div className="main-responsive-padding fade-up" style={{ minWidth: 0, padding: 'clamp(1rem, 3vw, 2rem)' }}>
      <NakshatraPanel chart={chart} initialTab={subTab} />
    </div>
  )
}
