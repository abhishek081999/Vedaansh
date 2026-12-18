'use client'
// Tab of the SBC stock panel. Reads what it needs from useSbcStock().
import { PLANET_SECTORS } from './sbcStockData'
import type { SbcStockState } from './useSbcStock'

/** Sectors tab: planet sectors, bullish or bearish today. */
export function SbcStockSectorsTab({ s }: { s: SbcStockState }) {
  const { pulse, u, PLANET_SECTORS, activeTab } = s
  return (
    <>
      {activeTab === 'sectors' && (
          <div>
            <div style={{ fontWeight: 600, fontSize: 'var(--text-base)', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{u('sectorsTitle')}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{u('sectorsSub')}</div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              {PLANET_SECTORS.map(ps => {
                const isPos = pulse?.bullish?.some(b => b.toLowerCase().includes(ps.name.toLowerCase()) || b.toLowerCase().includes(ps.nameEn.toLowerCase()))
                const isNeg = pulse?.bearish?.some(b => b.toLowerCase().includes(ps.name.toLowerCase()) || b.toLowerCase().includes(ps.nameEn.toLowerCase()))
                return (
                  <div key={ps.id} style={{
                    background: 'var(--surface-2)', borderRadius: 14,
                    border: `1.5px solid ${isPos ? '#4db66a' : isNeg ? '#e84040' : ps.color}30`,
                    overflow: 'hidden',
                  }}>
                    <div style={{ background: `${ps.color}12`, padding: '0.7rem 0.875rem', borderBottom: `2px solid ${ps.color}35`, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span style={{ fontSize: 'var(--text-xl)' }}>{ps.symbol}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-ui)', color: ps.color }}>{ps.name}</div>
                        <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)' }}>{ps.sectors}</div>
                      </div>
                      {isPos && <span style={{ fontSize: 'var(--text-3xs)', padding: '2px 7px', borderRadius: 10, background: 'rgba(77,182,106,0.15)', color: '#4db66a', fontWeight: 600 }}>{u('positive')}</span>}
                      {isNeg && <span style={{ fontSize: 'var(--text-3xs)', padding: '2px 7px', borderRadius: 10, background: 'rgba(232,64,64,0.15)', color: '#e84040', fontWeight: 600 }}>{u('afflicted')}</span>}
                    </div>
                    <div style={{ padding: '0.65rem 0.875rem' }}>
                      <div style={{ fontSize: 'var(--text-3xs)', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>{u('keyStocks')}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {ps.stocks.split(', ').map(s => (
                          <span key={s} style={{ fontSize: 'var(--text-3xs)', padding: '1px 7px', borderRadius: 10, background: `${ps.color}10`, color: ps.color, border: `1px solid ${ps.color}28`, fontWeight: 600 }}>{s}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Connection explained */}
            <div style={{ marginTop: '1.25rem', padding: '1rem', background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 12 }}>
              <div style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: 'var(--text-gold)', marginBottom: '0.5rem' }}>{u('howTable')}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                <div><strong style={{ color: 'var(--teal)' }}>{u('posVedha')}</strong><br/>{u('posVedhaText')}</div>
                <div><strong style={{ color: 'var(--rose)' }}>{u('malVedha')}</strong><br/>{u('malVedhaText')}</div>
                <div><strong style={{ color: 'var(--text-gold)' }}>{u('weekly')}</strong><br/>{u('weeklyText')}</div>
              </div>
            </div>
          </div>
        )}
    </>
  )
}
