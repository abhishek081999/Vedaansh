'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/bharatiya/BharatiyaPage.tsx
//  Bharatiya Jyotish — the full phalit chapter for the loaded chart.
//  The reading is built on the server (/api/readings/bharatiya).
// ─────────────────────────────────────────────────────────────

import React from 'react'
import dynamic from 'next/dynamic'
import { ScrollText } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useChart } from '@/components/providers/ChartProvider'
import { EmptyState } from '@/components/ui/primitives/EmptyState'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'

const BharatiyaPanel = dynamic(() => import('@/features/bharatiya/BharatiyaPanel'), { ssr: false, loading: () => <PanelLoader /> })

export default function BharatiyaPage() {
  const t = useTranslations('bharatiya.page')
  const { chart, openBirthForm } = useChart()

  if (!chart) {
    return (
      <EmptyState
        className="main-empty-state"
        icon={<ScrollText size={40} strokeWidth={1.5} style={{ color: 'var(--text-gold)', opacity: 0.75 }} />}
        title={t('title')}
        description={t('description')}
        action={{ label: t('openForm'), onClick: openBirthForm }}
      />
    )
  }

  return (
    <div className="main-responsive-padding fade-up" style={{ minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
      <BharatiyaPanel chart={chart} />
    </div>
  )
}
