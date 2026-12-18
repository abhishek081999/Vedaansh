'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { PLANET_COLOR, NAK_TRADING } from './sbcStockData'
import type { SbcStockState } from './useSbcStock'

/** Nakshatras tab: trading guide for all 27 nakshatras. */
export function SbcStockNakshatrasTab({ s }: { s: SbcStockState }) {
  const { u, NAK_TRADING, lines, gname, activeTab, moonNakIdx, moonNak } = s
  return (
    <>
      {activeTab === 'nakshatras' && (
          <div>
            <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{u('nakTitle')}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '1rem' }}>{u('nakSub')}</div>

            {/* Current moon highlight */}
            {moonNak && (
              <div style={{ padding: '0.875rem 1rem', background: `${moonNak.color}10`, border: `2px solid ${moonNak.color}40`, borderRadius: 12, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: moonNak.color }}>{u('lordOf', { nak: moonNak.nak, lord: gname(moonNak.lord) })}</div>
                  <div style={{ fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)' }}>{moonNak.effect}</div>
                </div>
                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: moonNak.color }}>{moonNak.action}</div>
                  <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{moonNak.stocks}</div>
                </div>
              </div>
            )}

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-xs)' }}>
                <thead>
                  <tr style={{ background: 'rgba(201,168,76,0.08)' }}>
                    {lines('th').map(h => (
                      <th key={h} style={{ padding: '0.5rem 0.6rem', textAlign: 'left', color: 'var(--text-muted)', fontWeight: 600, fontSize: 'var(--text-3xs)', textTransform: 'none', letterSpacing: 0, whiteSpace: 'nowrap', borderBottom: '1px solid var(--border)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {NAK_TRADING.map((n, i) => {
                    const isActive = i === moonNakIdx
                    return (
                      <tr key={n.nak} style={{ borderBottom: '1px solid var(--surface-3)', background: isActive ? `${n.color}0d` : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                        <td style={{ padding: '0.4rem 0.6rem' }}>
                          <div style={{ width: 22, height: 22, borderRadius: '50%', background: `${n.color}20`, border: `1.5px solid ${n.color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-3xs)', fontWeight: 600, color: n.color }}>{i+1}</div>
                        </td>
                        <td style={{ padding: '0.4rem 0.6rem', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: isActive ? 800 : 600, color: n.color, fontSize: 'var(--text-xs)' }}>{n.nak}</div>
                          {isActive && <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-gold)', fontWeight: 600 }}>{u('moonNow')}</div>}
                        </td>
                        <td style={{ padding: '0.4rem 0.6rem' }}>
                          <div style={{ width: 24, height: 24, borderRadius: '50%', background: `${PLANET_COLOR[n.lord]}25`, border: `1.5px solid ${PLANET_COLOR[n.lord]}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-3xs)', fontWeight: 600, color: PLANET_COLOR[n.lord] }}>{n.lord}</div>
                        </td>
                        <td style={{ padding: '0.4rem 0.6rem', color: 'var(--text-secondary)', fontSize: 'var(--text-2xs)', maxWidth: 150 }}>{n.effect}</td>
                        <td style={{ padding: '0.4rem 0.6rem' }}>
                          <span style={{
                            fontSize: 'var(--text-3xs)', fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                            background: n.actionEn.includes('BUY') ? 'rgba(77,182,106,0.12)' : n.actionEn.includes('EXIT') || n.actionEn.includes('REDUCE') ? 'rgba(232,64,64,0.12)' : 'rgba(201,168,76,0.1)',
                            color: n.actionEn.includes('BUY') ? '#4db66a' : n.actionEn.includes('EXIT') || n.actionEn.includes('REDUCE') ? '#e84040' : '#c9a84c',
                          }}>{n.action}</span>
                        </td>
                        <td style={{ padding: '0.4rem 0.6rem', color: 'var(--text-muted)', fontSize: 'var(--text-3xs)', maxWidth: 140 }}>{n.stocks}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
    </>
  )
}
