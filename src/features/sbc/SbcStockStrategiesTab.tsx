'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { STRATEGIES } from './sbcStockData'
import type { SbcStockState } from './useSbcStock'

/** Strategies tab: strategy cards. */
export function SbcStockStrategiesTab({ s }: { s: SbcStockState }) {
  const { u, STRATEGIES, activeTab } = s
  return (
    <>
      {activeTab === 'strategies' && (
          <div>
            <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{u('stratTitle')}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{u('stratSub')}</div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              {STRATEGIES.map(s => (
                <div key={s.id} style={{
                  background: 'var(--surface-2)', borderRadius: 14,
                  border: `1.5px solid ${s.color}30`, overflow: 'hidden',
                }}>
                  <div style={{ background: `${s.color}10`, padding: '0.875rem 1rem', borderBottom: `2px solid ${s.color}35` }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      {s.icon && <span style={{ fontSize: 'var(--text-2xl)' }}>{s.icon}</span>}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: s.color }}>{s.name}</div>
                        <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{s.tagline}</div>
                      </div>
                      <span style={{
                        fontSize: 'var(--text-3xs)', fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                        background: s.riskEn === 'Low' ? 'rgba(77,182,106,0.15)' : s.riskEn === 'Medium' ? 'rgba(201,168,76,0.15)' : 'rgba(232,64,64,0.15)',
                        color: s.riskEn === 'Low' ? '#4db66a' : s.riskEn === 'Medium' ? '#c9a84c' : '#e84040',
                        border: `1px solid ${s.riskEn === 'Low' ? '#4db66a' : s.riskEn === 'Medium' ? '#c9a84c' : '#e84040'}30`,
                      }}>{u('risk', { r: s.risk })}</span>
                    </div>
                  </div>
                  <div style={{ padding: '0.875rem 1rem' }}>
                    <div style={{ marginBottom: '0.65rem' }}>
                      {s.steps.map((step, i) => (
                        <div key={i} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.3rem', fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                          <span style={{ color: s.color, fontWeight: 600, flexShrink: 0, minWidth: '1rem' }}>{i+1}.</span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ padding: '0.5rem 0.7rem', background: `${s.color}08`, borderRadius: 8, fontSize: 'var(--text-3xs)', color: s.color, lineHeight: 1.45 }}>
                      <strong>{u('example')}</strong> {s.example}
                    </div>
                  </div>
                </div>
              ))}

              {/* Combine with technical box */}
              <div style={{ background: 'var(--surface-2)', borderRadius: 14, border: '1.5px solid rgba(139,92,246,0.3)', overflow: 'hidden' }}>
                <div style={{ background: 'rgba(139,92,246,0.08)', padding: '0.875rem 1rem', borderBottom: '2px solid rgba(139,92,246,0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span style={{ fontSize: 'var(--text-2xl)' }}></span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: '#a78bfa' }}>{u('combine')}</div>
                      <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{u('combineSub')}</div>
                    </div>
                  </div>
                </div>
                <div style={{ padding: '0.875rem 1rem' }}>
                  {(u.raw('scen') as [string, string][]).map(([scenario, detail], i) => ({ scenario, detail, color: ['#4db66a', '#c9a84c', '#FF8C00', '#e84040'][i]! })).map(sc => (
                    <div key={sc.scenario} style={{ padding: '0.4rem 0.6rem', borderRadius: 8, marginBottom: '0.4rem', background: `${sc.color}08`, border: `1px solid ${sc.color}20` }}>
                      <div style={{ fontWeight: 600, fontSize: 'var(--text-2xs)', color: sc.color, marginBottom: '0.15rem' }}>{sc.scenario}</div>
                      <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-secondary)', lineHeight: 1.35 }}>{sc.detail}</div>
                    </div>
                  ))}
                  <div style={{ marginTop: '0.5rem', fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    {u('techTools')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
    </>
  )
}
