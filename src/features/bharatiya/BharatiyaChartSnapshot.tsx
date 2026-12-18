'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/bharatiya/BharatiyaChartSnapshot.tsx
//  The dashboard's own widgets shown above the Bharatiya rules: the chart
//  wheel, and one card that switches between planets, Vimshottari dasha
//  and Shadbala, so the reader sees the chart the rules are checked against.
// ─────────────────────────────────────────────────────────────

import React, { useState } from 'react'
import { useTranslations } from 'next-intl'
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import { VargaSwitcher, GrahaTable, DashaTree, ShadbalaTable, ShadbalaTotalChart } from '@/features/home/homeShared'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import type { BjChartFocus } from './PersonalReading'
import css from './Bharatiya.module.css'

type StrengthView = 'chart' | 'table'
type DetailView = 'planets' | 'dasha' | 'strength'

export function BharatiyaChartSnapshot({ chart, userPlan, focus = null, onClearFocus, chartRef }: {
  chart: ChartOutput; userPlan: UserPlan
  focus?: BjChartFocus | null; onClearFocus?: () => void; chartRef?: React.Ref<HTMLDivElement>
}) {
  const t = useTranslations('bharatiya.snapshot')
  const [view, setView] = useState<DetailView>('planets')
  const [strength, setStrength] = useState<StrengthView>('chart')

  return (
    <section className={css.snapshot} aria-label={t('label')}>
      <div className={`panel ${css.snapCard} ${css.snapChart}`} ref={chartRef}>
        <div className="panel-header"><span>{t('chart')}</span></div>
        <div className={css.snapBody}>
          {focus && (
            <div className={css.focusBar} role="status">
              <span>
                <strong>{t('focusShown')}</strong> {focus.label}
                <span className={css.focusWhere}>
                  {' · '}{t('focusHouses', { houses: focus.houses.join(', ') })}
                  {focus.planets.length > 0 && <>{' · '}{focus.planets.join(', ')}</>}
                </span>
              </span>
              <button type="button" className={css.linkButton} onClick={onClearFocus}>{t('focusClear')}</button>
            </div>
          )}
          <VargaSwitcher
            focusHouses={focus?.houses}
            vargas={chart.vargas}
            vargaLagnas={chart.vargaLagnas ?? {}}
            ascRashi={chart.lagnas.ascRashi}
            lagnas={chart.lagnas}
            arudhas={chart.arudhas}
            userPlan={userPlan}
            moonNakIndex={chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0}
          />
        </div>
      </div>

      <div className={`panel ${css.snapCard} ${css.snapPlanets}`}>
        <div className="panel-header">
          <span>{t(view === 'planets' ? 'planets' : view === 'dasha' ? 'dasha' : 'strength')}</span>
          <div className={css.segment} role="tablist" aria-label={t('views')}>
            {(['planets', 'dasha', 'strength'] as const).map((v) => (
              <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}>
                {t(`tab.${v}`)}
              </button>
            ))}
          </div>
        </div>
        <div className={`${css.snapBody} ${css.snapScroll}`} role="tabpanel">
          {view === 'planets' && (
            <GrahaTable
              grahas={chart.grahas}
              vargas={chart.vargas}
              vargaLagnas={chart.vargaLagnas}
              lagnas={chart.lagnas}
              upagrahas={chart.upagrahas}
              arudhas={chart.arudhas}
            />
          )}
          {view === 'dasha' && (
            <DashaTree
              nodes={chart.dashas.vimshottari}
              birthDate={birthUtcFromMeta(chart.meta)}
              timezone={chart.meta.timezone}
              maxDepth={3}
            />
          )}
          {view === 'strength' && (
            !chart.shadbala ? (
              <p className={css.empty}>{t('unavailable')}</p>
            ) : (
              <>
                <div className={css.subSwitch}>
                  <div className={css.segment} role="group">
                    <button type="button" aria-pressed={strength === 'chart'} onClick={() => setStrength('chart')}>{t('graph')}</button>
                    <button type="button" aria-pressed={strength === 'table'} onClick={() => setStrength('table')}>{t('table')}</button>
                  </div>
                </div>
                {strength === 'chart' ? (
                  <ShadbalaTotalChart shadbala={chart.shadbala} />
                ) : (
                  <ShadbalaTable
                    shadbala={chart.shadbala}
                    dashaNodes={chart.dashas.vimshottari}
                    grahas={chart.grahas}
                    ascRashi={chart.lagnas.ascRashi}
                    variant="widget"
                  />
                )}
              </>
            )
          )}
        </div>
      </div>
    </section>
  )
}
