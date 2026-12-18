'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { HORA_GUIDE } from './sbcStockData'
import type { SbcStockState } from './useSbcStock'

/** Hora tab: trading guide per planetary hora. */
export function SbcStockHoraTab({ s }: { s: SbcStockState }) {
  const { u, HORA_GUIDE, lines, activeTab, todayPlan } = s
  return (
    <>
      {activeTab === 'hora' && (
          <div>
            <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{u('horaTitle')}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{u('horaSub')}</div>

            {/* Market hours mapping */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: '1rem' }}>
                <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: 'var(--text-gold)', marginBottom: '0.75rem', textTransform: 'none', letterSpacing: 0 }}>{u('marketHours')}</div>
                {['9:15 – 10:15 AM', '10:15 – 11:15 AM', '11:15 – 12:15 PM', '12:15 – 1:15 PM', '1:15 – 2:15 PM', '2:15 – 3:15 PM', '3:15 – 3:30 PM']
                  .map((time, i) => ({ time, hora: lines('horas')[i] ?? '' })).map(h => (
                  <div key={h.time} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0', borderBottom: '1px solid var(--surface-3)', fontSize: 'var(--text-2xs)' }}>
                    <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{h.time}</span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{h.hora}</span>
                  </div>
                ))}
                <div style={{ marginTop: '0.75rem', fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', lineHeight: 1.5, fontStyle: 'normal' }}>
                  {u('horaNote', { planet: todayPlan.planet })}
                </div>
              </div>

              <div>
                <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: 'var(--text-gold)', marginBottom: '0.75rem', textTransform: 'none', letterSpacing: 0 }}>{u('horaGuide')}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {HORA_GUIDE.map(h => (
                    <div key={h.planet} style={{
                      display: 'flex', alignItems: 'center', gap: '0.65rem',
                      padding: '0.5rem 0.7rem', borderRadius: 10,
                      background: `${h.color}0a`, border: `1px solid ${h.color}25`,
                    }}>
                      <span style={{ fontSize: 'var(--text-base)', flexShrink: 0 }}>{h.symbol}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: h.color }}>{u('horaOf', { planet: h.planet })}</div>
                        <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{h.effect}</div>
                      </div>
                      <span style={{
                        fontSize: 'var(--text-3xs)', fontWeight: 600, padding: '2px 7px', borderRadius: 8, flexShrink: 0,
                        background: h.actionEn.includes('BUY') ? 'rgba(77,182,106,0.15)' : h.actionEn.includes('EXIT') || h.actionEn.includes('AVOID') ? 'rgba(232,64,64,0.15)' : 'rgba(201,168,76,0.12)',
                        color: h.actionEn.includes('BUY') ? '#4db66a' : h.actionEn.includes('EXIT') || h.actionEn.includes('AVOID') ? '#e84040' : '#c9a84c',
                        maxWidth: 110, textAlign: 'center', lineHeight: 1.3,
                      }}>{h.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Combination tip */}
            <div style={{ padding: '0.875rem', background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.18)', borderRadius: 12, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <strong style={{ color: '#a78bfa' }}>{u('proTip')}</strong> {u('proTipText')}
            </div>
          </div>
        )}
    </>
  )
}
