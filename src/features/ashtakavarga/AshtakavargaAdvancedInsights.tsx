'use client'
// src/features/ashtakavarga/AshtakavargaAdvancedInsights.tsx — transcript-faithful Ashtakavarga insights
// (khandas, directions, life stages, bhava-bhavam, timing).
// State: useAshtakavargaInsights. Sub-tabs: Ashtakavarga*Tab.
import { Layers } from 'lucide-react'
import type { AshtakavargaResult, GrahaData } from '@/types/astrology'
import styles from '@/features/ashtakavarga/AshtakavargaWorkspace.module.css'
import { SUB_TABS, Meter, SectionHead, Callout } from './ashtakavargaInsightsShared'
import { useAshtakavargaInsights } from './useAshtakavargaInsights'
import { makeAshtakavargaInsightsView } from './ashtakavargaInsightsView'
import { AshtakavargaInsightsHeader } from './AshtakavargaInsightsHeader'
import { AshtakavargaOverviewTab } from './AshtakavargaOverviewTab'
import { AshtakavargaHousesTab } from './AshtakavargaHousesTab'
import { AshtakavargaBhavaTab } from './AshtakavargaBhavaTab'
import { AshtakavargaTimingTab } from './AshtakavargaTimingTab'

export function AshtakavargaAdvancedInsights(props: {
  ashtakavarga: AshtakavargaResult
  ascRashi: number
  grahas?: GrahaData[]
  janmaNakshatraIndex?: number
}) {
  const s = useAshtakavargaInsights(props)
  const { t, subTab, setSubTab, insights } = s


  if (!insights) {
    return (
      <div
        className="card"
        style={{
          padding: '1.25rem',
          color: 'var(--text-muted)',
          fontSize: 'var(--text-sm)',
          textAlign: 'center',
        }}
      >
        {t('insights.recalc')}
      </div>
    )
  }
  const r = makeAshtakavargaInsightsView(s, { insights })
  const { khandaList, khandaMax } = r

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', width: '100%' }}>
      {/* Hero */}
      <AshtakavargaInsightsHeader s={s} r={r} insights={insights} />

      {/* Sub-nav */}
      <div className={styles.subTabScroll}>
        <div className={styles.subTabRow}>
        {SUB_TABS.map((tab) => {
          const on = subTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`${styles.subTabBtn} ${on ? styles.subTabBtnActive : ''}`}
            >
              {tab.icon}
              {t(`insights.sub.${tab.id}`)}
            </button>
          )
        })}
        </div>
      </div>

      <AshtakavargaOverviewTab s={s} r={r} insights={insights} />

      {subTab === 'structure' ? (
        <div className="card" style={{ padding: '1rem' }}>
          <SectionHead
            title={t('insights.khandaTitle')}
            subtitle={t('insights.khandaSub')}
            icon={<Layers size={16} />}
          />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.65rem',
              marginBottom: '0.9rem',
            }}
          >
            {khandaList.map((k) => {
              const isDom = insights.khandas.dominant === k.id
              return (
                <div
                  key={k.id}
                  style={{
                    padding: '0.9rem',
                    borderRadius: 'var(--r-md)',
                    border: `1px solid ${isDom ? 'var(--gold)' : 'var(--border-soft)'}`,
                    background: isDom
                      ? 'linear-gradient(165deg, var(--gold-faint), var(--surface-1))'
                      : 'var(--surface-1)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: isDom ? 'var(--text-gold)' : 'var(--text-primary)' }}>
                      {k.name.replace(' Khanda', '')}
                    </div>
                    <div style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: isDom ? 'var(--text-gold)' : 'var(--teal)' }}>
                      {k.total}
                    </div>
                  </div>
                  <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', margin: '0.25rem 0 0.55rem' }}>
                    {t('insights.housesLine', { list: k.houses.join(' + ') })}
                  </div>
                  <Meter value={k.total} max={khandaMax} color={isDom ? 'var(--gold)' : 'var(--teal)'} height={9} />
                  <p style={{ margin: '0.65rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {k.interpretation}
                  </p>
                </div>
              )
            })}
          </div>
          {(insights.khandas.bandhuBusiness || insights.khandas.ghatakCaution) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {insights.khandas.bandhuBusiness ? (
                <Callout tone="good">{t('insights.bandhuCallout')}</Callout>
              ) : null}
              {insights.khandas.ghatakCaution ? (
                <Callout tone="warn">
                  {t('insights.ghatakCallout')}
                </Callout>
              ) : null}
            </div>
          )}
        </div>
      ) : null}

      <AshtakavargaHousesTab s={s} r={r} insights={insights} />

      <AshtakavargaBhavaTab s={s} r={r} insights={insights} />

      <AshtakavargaTimingTab s={s} r={r} insights={insights} />
    </div>
  )
}
