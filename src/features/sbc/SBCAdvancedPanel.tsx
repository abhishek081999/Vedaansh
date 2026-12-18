'use client'
/**
 * SBCAdvancedPanel.tsx
 * ─────────────────────────────────────────────────────────────
 * Advanced Sarvatobhadra Chakra Analysis Engine
 *
 * Tabs:
 *  1. Prashna   — Horary question engine with directional verdict
 *  2. 5-Fold    — Pancha Shuddhi muhurta checker
 *  3. Directions — 8-direction planetary analysis
 *  4. Predict   — Lost objects / Disease / Travel / Court modes
 *  5. Vedha Map — Classical vedha pairs & current activations
 *
 * State: useSbcAdvanced. Tabs: SbcAdv{Directions,Prashna,FiveFold,Predict,VedhaMap}Tab.
 */
import { interactiveTransition } from '@/lib/ui/transitions'
import type { Props } from './sbcAdvancedData'
import { useSbcAdvanced } from './useSbcAdvanced'
import { SbcAdvDirectionsTab } from './SbcAdvDirectionsTab'
import { SbcAdvPrashnaTab } from './SbcAdvPrashnaTab'
import { SbcAdvFiveFoldTab } from './SbcAdvFiveFoldTab'
import { SbcAdvPredictTab } from './SbcAdvPredictTab'
import { SbcAdvVedhaMapTab } from './SbcAdvVedhaMapTab'

export function SBCAdvancedPanel(props: Props) {
  const s = useSbcAdvanced(props)
  const { transitRaw, natalGrahas, analysis, isMobile, t, u, activeTab, setActiveTab, ADV_TABS } = s


  return (
    <section style={{ marginTop:'1.5rem' }}>

      {/* Header */}
      <div style={{
        background:'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(201,168,76,0.07) 100%)',
        border:'1px solid rgba(139,92,246,0.25)',
        borderRadius:'20px 20px 0 0',
        padding: isMobile ? '0.9rem' : '1.25rem 1.5rem',
        display:'flex', flexWrap:'wrap', alignItems:'center', justifyContent:'space-between', gap:'0.75rem',
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:'0.875rem' }}>
          <div style={{ width:44, height:44, borderRadius:'50%', background:'rgba(139,92,246,0.15)', border:'2px solid rgba(139,92,246,0.4)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'var(--text-2xl)' }}></div>
          <div>
            <h2 style={{ margin:0, fontFamily:'var(--font-display)', fontSize:'clamp(1rem,2.5vw,1.2rem)', fontWeight: 600, color:'var(--text-primary)' }}>
              {t('title')}
            </h2>
            <p style={{ margin:'2px 0 0', fontSize:'var(--text-xs)', color:'var(--text-muted)' }}>
              {t('lede')}
            </p>
          </div>
        </div>
        <div style={{ padding:'0.35rem 0.75rem', borderRadius:20, background:'rgba(139,92,246,0.12)', border:'1px solid rgba(139,92,246,0.28)', fontSize:'var(--text-2xs)', color:'#a78bfa', fontWeight: 600, width:isMobile ? '100%' : 'auto', textAlign:isMobile ? 'center' : 'left' }}>
          {t('counts', { natal: natalGrahas.length || 0, transit: transitRaw.length || 0 })}
        </div>
        {analysis?.birthNakAffected && (
          <div style={{ padding:'0.4rem 0.875rem', borderRadius:20, background:'rgba(232,64,64,0.12)', border:'1px solid rgba(232,64,64,0.3)', fontSize:'var(--text-xs)', color:'#e84040', fontWeight: 600 }}>
            {u('birthAfflicted')}
          </div>
        )}
      </div>

      {/* Tab bar */}
      <div style={{ display:'flex', overflowX:'auto', gap:2, background:'var(--surface-2)', padding:'4px 6px', borderLeft:'1px solid var(--border-soft)', borderRight:'1px solid var(--border-soft)', scrollbarWidth:'none' }}>
        {ADV_TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flexShrink:0, padding:'0.45rem 0.9rem', borderRadius:10, border:'none', cursor:'pointer',
              background: activeTab === tab.id ? 'var(--surface-0)' : 'transparent',
              color: activeTab === tab.id ? '#a78bfa' : 'var(--text-muted)',
              fontWeight: activeTab === tab.id ? 700 : 500,
              fontSize:'var(--text-xs)', whiteSpace:'nowrap',
              boxShadow: activeTab === tab.id ? '0 2px 10px rgba(0,0,0,0.2)' : 'none',
              transition:interactiveTransition('0.2s'),
              display:'flex', alignItems:'center', gap:'0.35rem',
            }}
          >
            {tab.icon && <span>{tab.icon}</span>}<span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ background:'var(--surface-1)', border:'1px solid var(--border-soft)', borderTop:'none', borderRadius:'0 0 16px 16px', padding:isMobile ? '0.9rem' : '1.5rem' }}>

        {/* ════ 8-DIRECTIONS ════ */}
        <SbcAdvDirectionsTab s={s} />

        {/* ════ PRASHNA ════ */}
        <SbcAdvPrashnaTab s={s} />

        {/* ════ 5-FOLD MUHURTA ════ */}
        <SbcAdvFiveFoldTab s={s} />

        {/* ════ PREDICTION MODE ════ */}
        <SbcAdvPredictTab s={s} />

        {/* ════ VEDHA PAIRS ════ */}
        <SbcAdvVedhaMapTab s={s} />

      </div>
    </section>
  )
}
