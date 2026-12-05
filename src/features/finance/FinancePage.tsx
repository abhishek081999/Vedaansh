'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/finance/FinancePage.tsx
//  Finance & Wealth — standalone route for the loaded chart.
//  Plan gating: the server sends Free a teaser; panels gate on it.
// ─────────────────────────────────────────────────────────────

import React from 'react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useSession } from 'next-auth/react'
import { useChart } from '@/components/providers/ChartProvider'
import { ChartRequiredPrompt } from '@/components/ui/ChartRequiredPrompt'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import css from './FinanceDesk.module.css'

function FinanceLoader() {
  const t = useTranslations('finance.page')
  return (
    <div className={css.loader}>
      <VedaanshLoader size={44} message={t('loader')} />
    </div>
  )
}

const FinanceDesk = dynamic(
  () => import('@/features/finance/FinanceDesk').then(m => m.FinanceDesk),
  { ssr: false, loading: () => <FinanceLoader /> },
)

export default function FinancePage() {
  const { chart } = useChart()
  const { data: session } = useSession()
  const t = useTranslations('finance.page')
  const userPlan = session?.user?.plan ?? 'free'

  if (!chart) {
    return <ChartRequiredPrompt title={t('chartRequiredTitle')} description={t('chartRequiredDescription')} />
  }
  return (
    <div className="fade-up">
      <FinanceDesk chart={chart} userPlan={userPlan} />
    </div>
  )
}
