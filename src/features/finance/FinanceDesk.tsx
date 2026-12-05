'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/finance/FinanceDesk.tsx
//  Finance & wealth desk: the sticky wealth chart beside the reading,
//  split into tabs (overview, income, timing, strength, debt, market
//  sky, remedies). The reading is built on the server (POST
//  /api/readings/finance); a Free reading has null for the Gold
//  panels, which then show a locked sample. Clicking a reading lights
//  its houses on the chart; each tab sets the matching chart lens.
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { CalendarRange, Coins, Grid3x3, LayoutDashboard, Lock, ShieldAlert, Sparkles, TrendingUp, type LucideIcon } from 'lucide-react'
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
  RemediesPanel,
  SnapshotPanel,
  TimelinePanel,
  WindowsPanel,
  YearPanel,
  YogasPanel,
} from './FinancePanels'
import { BandBadge, useNames } from './financeUi'
import css from './FinanceDesk.module.css'

export type FinanceTab = 'overview' | 'income' | 'timing' | 'strength' | 'debt' | 'market' | 'remedies'

const TABS: { id: FinanceTab; icon: LucideIcon; lens?: LensId; gold: boolean }[] = [
  { id: 'overview', icon: LayoutDashboard, lens: 'dhana', gold: false },
  { id: 'income', icon: Coins, lens: 'earning', gold: true },
  { id: 'timing', icon: CalendarRange, gold: true },
  { id: 'strength', icon: Grid3x3, gold: true },
  { id: 'debt', icon: ShieldAlert, lens: 'debt', gold: true },
  { id: 'market', icon: TrendingUp, gold: false },
  { id: 'remedies', icon: Sparkles, gold: true },
]

export function FinanceDesk({ chart, userPlan, initialTab = 'overview' }: { chart: ChartOutput; userPlan: UserPlan; initialTab?: FinanceTab }) {
  const t = useTranslations('finance.page')
  const tTab = useTranslations('finance.tabs')
  const [tab, setTab] = useState<FinanceTab>(initialTab)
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

  const openTab = (next: FinanceTab) => {
    setTab(next)
    setFocus(null)
    const lensFor = TABS.find(x => x.id === next)?.lens
    if (lensFor) setLens(lensFor)
  }

  const current = data?.current
  return (
    <div className={css.root}>
      <header className={css.head}>
        <CoinMark />
        <div className={css.headText}>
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

      <div className={css.tabBar} role="tablist" aria-label={tTab('label')}>
        {TABS.map(({ id, icon: Icon, gold }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`fin-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="fin-tabpanel"
            className={tab === id ? `${css.tabBtn} ${css.tabBtnOn}` : css.tabBtn}
            onClick={e => {
              openTab(id)
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
            }}
          >
            <Icon size={15} aria-hidden />
            {tTab(id)}
            {gold && userPlan === 'free' ? <Lock size={12} aria-label={tTab('goldOnly')} /> : null}
          </button>
        ))}
      </div>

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
        <div id="fin-tabpanel" className={css.panels} role="tabpanel" aria-labelledby={`fin-tab-${tab}`}>
          {!data && loading ? (
            <div className={css.loader}><VedaanshLoader size={44} message={t('loader')} /></div>
          ) : null}
          {!data && error ? <p className={css.error} role="alert">{t('error')} {error}</p> : null}
          {data ? (
            <>
              {tab === 'overview' ? (
                <>
                  <SnapshotPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                  <YogasPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                </>
              ) : null}
              {tab === 'income' ? (
                <>
                  <IncomePanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                  <LagnasPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                </>
              ) : null}
              {tab === 'timing' ? (
                <>
                  <TimelinePanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                  <WindowsPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                  <YearPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                </>
              ) : null}
              {tab === 'strength' ? (
                <>
                  <AvPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                  <KpPanel reading={data} userPlan={userPlan} onFocus={onFocus} />
                </>
              ) : null}
              {tab === 'debt' ? <DebtPanel reading={data} userPlan={userPlan} onFocus={onFocus} /> : null}
              {tab === 'market' ? <MarketPanel reading={data} userPlan={userPlan} onFocus={onFocus} /> : null}
              {tab === 'remedies' ? <RemediesPanel reading={data} userPlan={userPlan} onFocus={onFocus} /> : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

/** Milled coin with a lotus die, drawn in gold leaf behind the page head. Decorative. */
function CoinMark() {
  const ticks = Array.from({ length: 60 }, (_, i) => i * 6)
  return (
    <svg className={css.coinMark} viewBox="0 0 200 200" aria-hidden focusable="false">
      <g fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="92" strokeWidth="3" />
        {ticks.map(a => (
          <line key={a} x1="100" y1="11" x2="100" y2="19" strokeWidth="2" transform={`rotate(${a} 100 100)`} />
        ))}
        <circle cx="100" cy="100" r="76" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="70" strokeWidth="0.8" strokeDasharray="2 4" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map(a => (
          <path key={a} d="M100 100 C 88 82, 90 58, 100 44 C 110 58, 112 82, 100 100 Z" strokeWidth="1.6" transform={`rotate(${a} 100 100)`} />
        ))}
        <circle cx="100" cy="100" r="9" strokeWidth="1.6" />
      </g>
    </svg>
  )
}
