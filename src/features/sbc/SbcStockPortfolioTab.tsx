'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { PORTFOLIO_PLANS, JUPITER_SIGNS } from './sbcStockData'
import { AllocationBar } from './sbcStockSignal'
import type { SbcStockState } from './useSbcStock'

/** Portfolio tab: allocation plans. */
export function SbcStockPortfolioTab({ s }: { s: SbcStockState }) {
  const { u, PORTFOLIO_PLANS, JUPITER_SIGNS, activeTab, dominantPortfolio } = s
  return (
    <>
      {activeTab === 'portfolio' && (
          <div>
            <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{u('portTitle')}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{u('portSub')}</div>

            {/* Recommended (based on pulse) */}
            <div style={{ padding: '0.875rem 1rem', background: `${dominantPortfolio.color}0a`, border: `2px solid ${dominantPortfolio.color}35`, borderRadius: 14, marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.875rem' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: `${dominantPortfolio.color}20`, border: `2px solid ${dominantPortfolio.color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-lg)', fontWeight: 600, color: dominantPortfolio.color }}>
                  {dominantPortfolio.symbol}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: dominantPortfolio.color }}>{u('recNow', { planet: dominantPortfolio.planet })}</div>
                  <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{u('basedOn', { c: dominantPortfolio.condition })}</div>
                </div>
                <span style={{
                  marginLeft: 'auto', fontSize: 'var(--text-3xs)', fontWeight: 600, padding: '2px 10px', borderRadius: 10,
                  background: dominantPortfolio.type === 'bull' ? 'rgba(77,182,106,0.15)' : dominantPortfolio.type === 'bear' ? 'rgba(232,64,64,0.15)' : 'rgba(201,168,76,0.12)',
                  color: dominantPortfolio.type === 'bull' ? '#4db66a' : dominantPortfolio.type === 'bear' ? '#e84040' : '#c9a84c',
                }}>{dominantPortfolio.type === 'bull' ? u('bull') : dominantPortfolio.type === 'bear' ? u('bear') : u('volatile')}</span>
              </div>
              <AllocationBar items={dominantPortfolio.allocation} />
            </div>

            {/* All 4 portfolio plans */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.875rem' }}>
              {PORTFOLIO_PLANS.map(plan => (
                <div key={plan.planet} style={{ background: 'var(--surface-2)', borderRadius: 12, border: `1px solid ${plan.color}25`, padding: '0.875rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                    <span style={{ fontSize: 'var(--text-ui)' }}>{plan.symbol}</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: plan.color }}>{u('period', { planet: plan.planet })}</div>
                      <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{plan.condition}</div>
                    </div>
                  </div>
                  <AllocationBar items={plan.allocation} />
                </div>
              ))}
            </div>

            {/* Jupiter sign guide */}
            <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'rgba(218,165,32,0.06)', border: '1px solid rgba(218,165,32,0.2)', borderRadius: 12 }}>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: 'var(--text-gold)', marginBottom: '0.65rem' }}>{u('jupSign')}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.4rem' }}>
                {JUPITER_SIGNS.map(([sign, sector]) => (
                  <div key={sign} style={{ padding: '0.35rem 0.55rem', background: 'rgba(218,165,32,0.08)', borderRadius: 8, fontSize: 'var(--text-3xs)' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-gold)' }}>{sign}</div>
                    <div style={{ color: 'var(--text-muted)' }}>{sector}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Disclaimer */}
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(232,64,64,0.05)', border: '1px solid rgba(232,64,64,0.15)', borderRadius: 10, fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--text-secondary)' }}>{u('importantLabel')}</strong> {u('important')}
            </div>
          </div>
        )}
    </>
  )
}
