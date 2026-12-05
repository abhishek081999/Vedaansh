'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/SevenChakrasPage.tsx
//  Seven Chakras — standalone route (/chakras) for the loaded chart.
//  Same panel as the Chakras tab in the Planets workspace; the reading
//  route enforces the plan (Free preview, Gold+ full).
// ─────────────────────────────────────────────────────────────

import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { useChart } from '@/components/providers/ChartProvider'
import { ChartRequiredPrompt } from '@/components/ui/ChartRequiredPrompt'
import { SevenChakrasPanel } from './SevenChakrasPanel'
import css from './SevenChakrasPanel.module.css'

export default function SevenChakrasPage() {
  const t = useTranslations('chart.sevenChakras')
  const { chart } = useChart()
  const { data: session } = useSession()
  const userPlan = session?.user?.plan ?? 'free'

  if (!chart) {
    return <ChartRequiredPrompt title={t('pageTitle')} description={t('chartRequired')} />
  }

  return (
    <div className="fade-up" style={{ width: '100%' }}>
      <header className={css.pageHead}>
        <p className={css.pageEyebrow}>{t('pageEyebrow', { name: chart.meta.name })}</p>
        <h1 className={css.pageTitle}>{t('pageTitle')}</h1>
        <p className={css.pageLede}>{t('pageLede')}</p>
      </header>
      <SevenChakrasPanel chart={chart} userPlan={userPlan} />
    </div>
  )
}
