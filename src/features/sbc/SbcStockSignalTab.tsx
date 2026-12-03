'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { SignalDots } from './sbcStockSignal'
import type { SbcStockState } from './useSbcStock'

/** Signal tab: today's market signal and its reasons. */
export function SbcStockSignalTab({ s }: { s: SbcStockState }) {
  const { tithi, u, lines, activeTab, signal, todayPlan, moonNak } = s
  return (
    <>
      {activeTab === 'signal' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '1.5rem' }}>

            {/* Main signal card */}
            <div style={{ background: `${signal.color}0a`, border: `2px solid ${signal.color}35`, borderRadius: 16, padding: '1.5rem' }}>
              <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
                  {signal.level.includes('BUY') ? '' : signal.level === 'NEUTRAL' ? '' : ''}
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 600, color: signal.color, letterSpacing: '-0.02em', marginBottom: '0.25rem' }}>
                  {signal.level}
                </div>
                <SignalDots level={signal.level} color={signal.color} />
                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Score: <strong style={{ color: signal.color }}>{signal.score > 0 ? '+' : ''}{signal.score}</strong> / 10
                </div>
              </div>

              {/* Score bar */}
              <div style={{ position: 'relative', height: 10, background: 'var(--surface-3)', borderRadius: 10, overflow: 'hidden', marginBottom: '0.4rem' }}>
                <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.3)' }} />
                <div style={{
                  position: 'absolute', top: 0, bottom: 0,
                  left:  signal.score >= 0 ? '50%' : `${50 + (signal.score / 10) * 50}%`,
                  width: `${Math.abs(signal.score) / 10 * 50}%`,
                  background: `linear-gradient(90deg, ${signal.color}, ${signal.color}88)`,
                  borderRadius: signal.score >= 0 ? '0 10px 10px 0' : '10px 0 0 10px',
                  transition: 'left 0.6s ease, width 0.6s ease',
                }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.58rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                <span>{u('bearScale')}</span><span>{u('neutralScale')}</span><span>{u('bullScale')}</span>
              </div>

              {/* Action guide */}
              <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '0.875rem' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-gold)', marginBottom: '0.5rem', textTransform: 'none', letterSpacing: 0 }}>
                  {u('recommended')}
                </div>
                {signal.level === 'STRONG BUY' && (
                  <div style={{ fontSize: '0.8rem', color: '#4db66a', lineHeight: 1.6 }}>
                    {lines('sb').map((l, i) => <span key={i}>{l.replace('{focus}', todayPlan.tendency).replace('{stocks}', todayPlan.stocks)}<br/></span>)}
                  </div>
                )}
                {signal.level === 'BUY' && (
                  <div style={{ fontSize: '0.8rem', color: '#a3c65a', lineHeight: 1.6 }}>
                    {lines('b').map((l, i) => <span key={i}>{l.replace('{focus}', todayPlan.tendency).replace('{stocks}', todayPlan.stocks)}<br/></span>)}
                  </div>
                )}
                {signal.level === 'NEUTRAL' && (
                  <div style={{ fontSize: '0.8rem', color: '#c9a84c', lineHeight: 1.6 }}>
                    {lines('n').map((l, i) => <span key={i}>{l}<br/></span>)}
                  </div>
                )}
                {signal.level === 'SELL' && (
                  <div style={{ fontSize: '0.8rem', color: '#FF8C00', lineHeight: 1.6 }}>
                    {lines('s').map((l, i) => <span key={i}>{l}<br/></span>)}
                  </div>
                )}
                {signal.level === 'STRONG SELL' && (
                  <div style={{ fontSize: '0.8rem', color: '#e84040', lineHeight: 1.6 }}>
                    {lines('ss').map((l, i) => <span key={i}>{l}<br/></span>)}
                  </div>
                )}
              </div>
            </div>

            {/* Signal breakdown */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{u('breakdown')}</div>
              {signal.reasons.map((r, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'flex-start', gap: '0.6rem',
                  padding: '0.65rem 0.875rem', borderRadius: 10,
                  background: r.bull ? 'rgba(77,182,106,0.07)' : 'rgba(232,64,64,0.07)',
                  border: `1px solid ${r.bull ? 'rgba(77,182,106,0.2)' : 'rgba(232,64,64,0.2)'}`,
                }}>
                  <span style={{ fontSize: '0.9rem', flexShrink: 0 }}>{r.bull ? '↑' : '↓'}</span>
                  <span style={{ fontSize: '0.73rem', color: r.bull ? 'var(--teal)' : 'var(--rose)', lineHeight: 1.45 }}>{r.text}</span>
                </div>
              ))}

              {/* Today snapshot */}
              <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: '0.875rem', marginTop: '0.25rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.6rem', textTransform: 'none', letterSpacing: 0 }}>{u('snapshot')}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <div style={{ padding: '3px 10px', borderRadius: 20, background: `${todayPlan.color}15`, border: `1px solid ${todayPlan.color}35`, fontSize: '0.68rem', fontWeight: 600, color: todayPlan.color }}>
                    {todayPlan.icon} {u('planetDay', { day: todayPlan.day, planet: todayPlan.planet })}
                  </div>
                  {tithi && (
                    <div style={{ padding: '3px 10px', borderRadius: 20, background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.3)', fontSize: '0.68rem', color: 'var(--text-gold)' }}>
                      {tithi.paksha === 'shukla' ? '☽' : ''} {tithi.name}
                    </div>
                  )}
                  {moonNak && (
                    <div style={{ padding: '3px 10px', borderRadius: 20, background: `${moonNak.color}12`, border: `1px solid ${moonNak.color}30`, fontSize: '0.68rem', color: moonNak.color }}>
                      {moonNak.nak}
                    </div>
                  )}
                </div>
                {moonNak && (
                  <div style={{ marginTop: '0.6rem', fontSize: '0.7rem', color: moonNak.color, fontWeight: 600 }}>
                    → {moonNak.action} · <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>{moonNak.stocks}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
    </>
  )
}
