'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { PLANET_COLOR, PLANET_SYMBOL, nakFromLon, SBC_NAK_POS } from '@/lib/engine/sarvatobhadra'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { todayIST } from './sbcShared'
import type { SbcPageState } from './useSbcPage'

/** Left column: transit date, birth / name nakshatra, natal positions, grid controls and legend. */
export function SbcLeftPanel({ s }: { s: SbcPageState }) {
  const { tu, hi, pname, nakName, chart, grid, transitDate, setTransitDate, showTransits, setShowTransits, setSelectedCell, queryName, setQueryName, gridSize, setGridSize, fontScale, setFontScale, fontWeight, setFontWeight, isMobile, showControls, setShowControls, birthNakIdx, nameNakIdx, analysis, showLeftPanel } = s
  return (
    <>
      {showLeftPanel && (
          <div style={{ width: isMobile ? '100%' : 255, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>

            {/* Transit date */}
            <div className="card" style={{ padding: '1rem' }}>
              <div className="label-caps" style={{ marginBottom: '0.65rem' }}>{tu('transitDate')}</div>
              <input
                type="date" className="input"
                value={transitDate} max={todayIST()}
                onChange={e => setTransitDate(e.target.value)}
                style={{ marginBottom: '0.4rem' }}
              />
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button onClick={() => setTransitDate(todayIST())} className="btn btn-ghost" style={{ flex: 1, fontSize: '0.72rem' }}>{tu('today')}</button>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={showTransits} onChange={e => setShowTransits(e.target.checked)} />
                  {tu('transits')}
                </label>
              </div>
            </div>

            {/* Birth nakshatra + Name input */}
            <div className="card" style={{ padding: '1rem' }}>
              <div className="label-caps" style={{ marginBottom: '0.65rem' }}>{tu('birthNameStar')}</div>

              {birthNakIdx !== undefined ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.65rem', borderRadius: 10, background: 'rgba(255,215,0,0.08)', border: '1px solid rgba(255,215,0,0.25)', marginBottom: '0.65rem' }}>
                  <span style={{ fontSize: '1rem' }}></span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--gold)' }}>{hi ? NAKSHATRA_HI[birthNakIdx] : NAKSHATRA_NAMES[birthNakIdx]}</div>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{tu('janma')}</div>
                  </div>
                  {analysis?.birthNakAffected && <span style={{ marginLeft: 'auto', fontSize: '0.8rem' }}></span>}
                </div>
              ) : (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.65rem', fontStyle: 'normal' }}>{tu('loadBirthStar')}</div>
              )}

              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>{tu('nameQuery')}</div>
              <input
                type="text"
                value={queryName}
                onChange={e => setQueryName(e.target.value)}
                placeholder={tu('namePlaceholder')}
                className="input"
                style={{ fontSize: '0.82rem', marginBottom: '0.4rem' }}
              />
              {queryName && nameNakIdx !== undefined && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.65rem', borderRadius: 8, background: 'rgba(135,206,250,0.08)', border: '1px solid rgba(135,206,250,0.25)', fontSize: '0.75rem' }}>
                  <span></span>
                  <span style={{ fontWeight: 600, color: 'rgba(135,206,250,0.9)' }}>{hi ? NAKSHATRA_HI[nameNakIdx] : NAKSHATRA_NAMES[nameNakIdx]}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.62rem' }}>{tu('nameStar')}</span>
                  {analysis?.nameNakAffected && <span style={{ marginLeft: 'auto' }}></span>}
                </div>
              )}
              {queryName && nameNakIdx === undefined && (
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>{tu('noSyllable')}</div>
              )}
            </div>

            {/* Natal positions */}
            {chart ? (
              <div className="card" style={{ padding: '1rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.6rem' }}>{tu('natal', { name: chart.meta.name })}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {chart.grahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id)).map(g => {
                    const nak = nakFromLon(g.lonSidereal)
                    const isAff = analysis?.vedhas.some(v => v.isMalefic && v.affectedNakshatras.includes(nak))
                    return (
                      <div key={g.id} onClick={() => { const [r, c] = SBC_NAK_POS[nak]; setSelectedCell(grid[r][c]) }}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.72rem', cursor: 'pointer', padding: '0.2rem 0.3rem', borderRadius: 6, transition: 'background 0.15s' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface-2)' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                      >
                        <div style={{ width: 13, height: 13, borderRadius: '50%', background: PLANET_COLOR[g.id] ?? '#888', border: '1.5px solid rgba(255,255,255,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.5rem', color: '#fff', fontWeight: 600 }}>
                          {PLANET_SYMBOL[g.id]}
                        </div>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{hi ? pname(g.id) : g.name}</span>
                        <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.64rem' }}>{nakName(nak)}</span>
                        {isAff && <span style={{ color: '#e84040', fontSize: '0.65rem' }}></span>}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="card" style={{ padding: '1rem', textAlign: 'center', border: '1px dashed var(--border)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{tu('loadNatal')}</div>
              </div>
            )}

            {/* Grid controls — collapsible */}
            <div className="card" style={{ padding: '0.875rem' }}>
              <button
                onClick={() => setShowControls(s => !s)}
                style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.65rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'none', letterSpacing: 0 }}
              >
                <span>{tu('gridAppearance')}</span>
                <span>{showControls ? '▲' : '▼'}</span>
              </button>

              {showControls && (
                <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div>
                    <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{tu('size', { n: gridSize })}</div>
                    <input type="range" min="360" max="980" value={gridSize} onChange={e => setGridSize(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--gold)' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{tu('textScale', { n: fontScale.toFixed(1) })}</div>
                    <input type="range" min="0.5" max="2.0" step="0.1" value={fontScale} onChange={e => setFontScale(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--gold)' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '0.3rem' }}>
                    {[400, 600, 800].map(w => (
                      <button key={w} onClick={() => setFontWeight(w)} style={{ flex: 1, padding: '0.2rem', fontSize: '0.6rem', borderRadius: 4, border: '1px solid var(--border-soft)', background: fontWeight === w ? 'var(--gold-faint)' : 'transparent', color: fontWeight === w ? 'var(--gold)' : 'var(--text-secondary)' }}>{w}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Cell type legend */}
            {!isMobile && (
              <div className="card" style={{ padding: '0.875rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.6rem' }}>{tu('cellTypes')}</div>
                {[
                  { bg: 'rgba(55,42,130,0.80)',  label: tu('cellNak') },
                  { bg: 'rgba(110,78,20,0.80)',  label: tu('cellRashi') },
                  { bg: 'rgba(60,30,110,0.80)',  label: tu('cellVara') },
                  { bg: 'rgba(18,70,88,0.80)',   label: tu('cellVowel') },
                  { bg: 'rgba(28,28,45,0.80)',   label: tu('cellConsonant') },
                  { bg: 'rgba(120,88,15,0.80)',  label: tu('cellCenter') },
                ].map(({ bg, label }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.28rem' }}>
                    <div style={{ width: 11, height: 11, borderRadius: 2, background: bg, border: '1px solid rgba(255,255,255,0.1)' }} />
                    <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
    </>
  )
}
