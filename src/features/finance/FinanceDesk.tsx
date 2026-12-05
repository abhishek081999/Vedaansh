'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/finance/FinanceDesk.tsx
//  Finance & wealth desk: the sticky wealth chart beside ten panels.
//  The reading is built on the server (POST /api/readings/finance);
//  a Free reading has null for the Gold panels, which then show a
//  locked sample. Clicking a reading lights its houses on the chart.
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { FinanceReading } from '@/lib/readings/finance'
import { useReading } from '@/hooks/useReading'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { WealthChart, type LensId } from './WealthChart'
import {
  AvPanel,
  DebtPanel,
  IncomePanel,
  KpPanel,
  LagnasPanel,
  MarketPanel,
  SnapshotPanel,
  TimelinePanel,
  WindowsPanel,
  YearPanel,
  YogasPanel,
} from './FinancePanels'
import { BandBadge, useNames } from './financeUi'
import css from './FinanceDesk.module.css'

export function FinanceDesk({ chart, userPlan }: { chart: ChartOutput; userPlan: UserPlan }) {
  const t = useTranslations('finance.page')
  const n = useNames()
  const { data, error, loading } = useReading<FinanceReading>('finance', chart)
  const [lens, setLens] = useState<LensId>('dhana')
  const [focus, setFocus] = useState<number[] | null>(null)

  const onFocus = (houses: number[]) => {
    setFocus(houses)
    // Bring the chart into view on narrow screens, where it is not sticky.
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      document.getElementById('fin-chart')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const current = data?.current
  return (
    <div className={css.root}>
      <header className={css.head}>
        <div>
          <h1 className={css.title}>{t('title')}</h1>
          <p className={css.caption}>{t('subtitle')}</p>
        </div>
        {data ? (
          <p className={css.current}>
            {current ? (
              <>
                {t('current', { md: n.g(current.md), ad: n.g(current.ad), end: n.date(current.end) })}{' '}
                <BandBadge band={current.band} />
              </>
            ) : t('noCurrent')}
          </p>
        ) : null}
      </header>
      <p className={css.disclaimer} role="note">{t('disclaimer')}</p>

      <div className={css.layout}>
        <div id="fin-chart" className={css.sticky}>
          <WealthChart
            chart={chart}
            reading={data}
            userPlan={userPlan}
            lens={lens}
            onLens={setLens}
            focus={focus}
            onClearFocus={() => setFocus(null)}
          />
        </div>
        <div className={css.panels}>
          {!data && loading ? (
            <div className={css.loader}><VedaanshLoader size={44} message={t('loader')} /></div>
          ) : null}
          {!data && error ? <p className={css.error} role="alert">{t('error')} {error}</p> : null}
          {data ? (
            <>
              <SnapshotPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <YogasPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <IncomePanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <LagnasPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <AvPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <TimelinePanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <WindowsPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <YearPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <DebtPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <KpPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
              <MarketPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
