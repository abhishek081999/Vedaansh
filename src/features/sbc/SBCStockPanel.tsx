'use client'
/**
 * SBCStockPanel.tsx
 * Sarvatobhadra Chakra × Stock Market & Trading
 * Comprehensive Vedic trading intelligence panel
 * State: useSbcStock. Tabs: SbcStock{Signal,Sectors,Daily,Nakshatras,Hora,Strategies,Portfolio}Tab.
 */
import { interactiveTransition } from '@/lib/ui/transitions'
import { SIGNAL_LEVEL_HI } from '@/features/sbc/sbc/stockHi'
import { STOCK_TABS } from './sbcStockData'
import type { Props } from './sbcStockData'
import { SignalDots } from './sbcStockSignal'
import { useSbcStock } from './useSbcStock'
import { SbcStockSignalTab } from './SbcStockSignalTab'
import { SbcStockSectorsTab } from './SbcStockSectorsTab'
import { SbcStockDailyTab } from './SbcStockDailyTab'
import { SbcStockNakshatrasTab } from './SbcStockNakshatrasTab'
import { SbcStockHoraTab } from './SbcStockHoraTab'
import { SbcStockStrategiesTab } from './SbcStockStrategiesTab'
import { SbcStockPortfolioTab } from './SbcStockPortfolioTab'

export function SBCStockPanel(props: Props) {
  const s = useSbcStock(props)
  const { t, hi, activeTab, setActiveTab, signal } = s


  return (
    <section style={{ marginTop: '1.5rem' }}>
      {/* ── Section Header ── */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(34,197,94,0.08) 0%, rgba(218,165,32,0.06) 50%, rgba(239,68,68,0.06) 100%)',
        border: '1px solid rgba(34,197,94,0.2)',
        borderRadius: '20px 20px 0 0',
        padding: '1.25rem 1.5rem',
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: `${signal.color}18`, border: `2px solid ${signal.color}50`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-2xl)', flexShrink: 0,
          }}></div>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1rem,2.5vw,1.25rem)', fontWeight: 600, color: 'var(--text-primary)' }}>
              {t('title')}
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {t('lede')}
            </p>
          </div>
        </div>
        {/* Live signal badge */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          padding: '0.5rem 1rem', borderRadius: '20px',
          background: `${signal.color}15`, border: `2px solid ${signal.color}45`,
        }}>
          <SignalDots level={signal.level} color={signal.color} />
          <div>
            <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}>{t('signal')}</div>
            <div style={{ fontSize: 'var(--text-ui)', fontWeight: 600, color: signal.color }}>{hi ? SIGNAL_LEVEL_HI[signal.level] ?? signal.level : signal.level}</div>
          </div>
        </div>
      </div>

      {/* ── Tab Bar ── */}
      <div style={{
        display: 'flex', overflowX: 'auto', gap: 2,
        background: 'var(--surface-2)', padding: '4px 6px',
        borderLeft: '1px solid var(--border-soft)', borderRight: '1px solid var(--border-soft)',
        scrollbarWidth: 'none',
      }}>
        {STOCK_TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flexShrink: 0, padding: '0.45rem 0.9rem', borderRadius: '10px', border: 'none', cursor: 'pointer',
              background: activeTab === tab.id ? 'var(--surface-0)' : 'transparent',
              color: activeTab === tab.id ? 'var(--text-gold)' : 'var(--text-muted)',
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize: 'var(--text-xs)', whiteSpace: 'nowrap',
              boxShadow: activeTab === tab.id ? '0 2px 10px rgba(0,0,0,0.2)' : 'none',
              transition: interactiveTransition('0.2s'),
              display: 'flex', alignItems: 'center', gap: '0.35rem',
            }}
          >
            {tab.icon && <span>{tab.icon}</span>}
            <span>{t(`tabs.${tab.id}`)}</span>
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      <div style={{
        background: 'var(--surface-1)', border: '1px solid var(--border-soft)',
        borderTop: 'none', borderRadius: '0 0 16px 16px', padding: '1.5rem',
      }}>

        {/* ════ LIVE SIGNAL ════ */}
        <SbcStockSignalTab s={s} />

        {/* ════ SECTORS ════ */}
        <SbcStockSectorsTab s={s} />

        {/* ════ DAILY PLAN ════ */}
        <SbcStockDailyTab s={s} />

        {/* ════ NAKSHATRA GUIDE ════ */}
        <SbcStockNakshatrasTab s={s} />

        {/* ════ HORA SYSTEM ════ */}
        <SbcStockHoraTab s={s} />

        {/* ════ STRATEGIES ════ */}
        <SbcStockStrategiesTab s={s} />

        {/* ════ PORTFOLIO ════ */}
        <SbcStockPortfolioTab s={s} />

      </div>
    </section>
  )
}
