'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { PLANET_COLOR, PLANET_SYMBOL, nakFromLon, SBC_NAK_POS } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { SarvatobhadraChakra, fmtDate } from './sbcShared'
import type { SbcPageState } from './useSbcPage'

/** Centre column: the Sarvatobhadra grid, the selected cell and the transit table. */
export function SbcCenterColumn({ s }: { s: SbcPageState }) {
  const { tu, hi, pname, nakName, howTags, showFull, grid, transitDate, transitRaw, loading, showTransits, selectedCell, setSelectedCell, gridSize, fontScale, fontWeight, isMobile, birthNakIdx, nameNakIdx, natalOnGrid, transitOnGrid, analysis, cellVedhas, showGridDetails } = s
  return (
    <>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>

            {loading && (
              <div style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span> {tu('loadingTransits')}
                <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
              </div>
            )}

            {/* Grid */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
              <SarvatobhadraChakra
                grid={grid}
                natalPlanets={natalOnGrid}
                transitPlanets={showFull && showTransits ? transitOnGrid : []}
                onCellClick={showFull ? setSelectedCell : undefined}
                size={gridSize}
                fontScale={fontScale}
                fontWeight={fontWeight}
                birthNakshatraIndex={birthNakIdx}
                nameNakshatraIndex={showFull ? nameNakIdx : undefined}
                showDiagonalVedha={showFull}
              />
            </div>

            {/* Selected cell detail */}
            {showGridDetails && selectedCell && (
              <div className="card fade-up" style={{ width: '100%', padding: '1.25rem', border: '1px solid var(--gold)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>
                      {selectedCell.label} {selectedCell.sublabel ? `(${selectedCell.sublabel})` : ''}
                    </h3>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'none', marginTop: 3, letterSpacing: 0 }}>
                      {hi && tu.has(`cell.${selectedCell.type}`) ? tu(`cell.${selectedCell.type}`) : selectedCell.type} {selectedCell.bodyPart ? `· ${tu('body', { part: selectedCell.bodyPart })}` : ''}
                    </div>
                  </div>
                  <button onClick={() => setSelectedCell(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', color: 'var(--text-muted)' }}>✕</button>
                </div>

                {/* Planets present */}
                {(() => {
                  const k = `${selectedCell.row},${selectedCell.col}`
                  const n = natalOnGrid.filter(p => `${p.row},${p.col}` === k)
                  const tr = transitOnGrid.filter(p => `${p.row},${p.col}` === k)
                  return (n.length || tr.length) ? (
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      {n.map(p => (
                        <span key={`n-${p.planet}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', padding: '0.2rem 0.6rem', background: 'rgba(255,215,0,0.1)', border: '1px solid var(--gold)', borderRadius: 20 }}>
                          <span style={{ color: PLANET_COLOR[p.planet as GrahaId] }}>{PLANET_SYMBOL[p.planet as GrahaId]}</span>
                          <span style={{ color: 'var(--text-gold)', fontWeight: 600 }}>{tu('natalPlanet', { name: pname(p.planet) })}</span>
                        </span>
                      ))}
                      {tr.map(p => (
                        <span key={`t-${p.planet}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', padding: '0.2rem 0.6rem', background: 'rgba(139,124,246,0.1)', border: '1px dashed var(--accent)', borderRadius: 20 }}>
                          <span style={{ color: PLANET_COLOR[p.planet as GrahaId] }}>{PLANET_SYMBOL[p.planet as GrahaId]}</span>
                          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{tu('transitPlanet', { name: pname(p.planet) })}</span>
                        </span>
                      ))}
                    </div>
                  ) : null
                })()}

                {/* Vedha influx */}
                {cellVedhas.length > 0 && (
                  <div>
                    <div className="label-caps" style={{ fontSize: '0.58rem', marginBottom: '0.4rem' }}>{tu('influx')}</div>
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.4rem' }}>
                      {cellVedhas.map((v, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.6rem', background: 'var(--surface-3)', borderRadius: 8, border: `1px solid ${v.isMalefic ? 'rgba(232,64,64,0.18)' : 'rgba(77,182,106,0.18)'}` }}>
                          <div style={{ width: 8, height: 8, borderRadius: '50%', background: PLANET_COLOR[v.planet as GrahaId] ?? '#888' }} />
                          <span style={{ fontWeight: 600, color: v.isMalefic ? 'var(--rose)' : 'var(--teal)', fontSize: '0.73rem' }}>{pname(v.planet)}</span>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.6rem' }}>{v.isMalefic ? tu('malefic') : tu('benefic')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Transit position table */}
            {showGridDetails && transitRaw.length > 0 && (
              <div className="card" style={{ width: '100%', padding: '1.1rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.6rem' }}>{tu('transitTable', { date: fmtDate(transitDate, hi) })}</div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)', gap: '0.5rem' }}>
                  {(transitRaw as any[]).map((g: any) => {
                    const nak   = nakFromLon(g.lonSidereal)
                    const isAff = analysis?.vedhas.find(v => v.planet === g.id)?.isMalefic
                    return (
                      <div
                        key={g.id}
                        onClick={() => { const [r, c] = SBC_NAK_POS[nak]; setSelectedCell(grid[r][c]) }}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.72rem', padding: '0.5rem 0.6rem', background: 'var(--surface-2)', border: `1px solid ${isAff ? 'rgba(232,64,64,0.25)' : 'var(--border-soft)'}`, borderRadius: 8, cursor: 'pointer' }}
                      >
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: PLANET_COLOR[g.id as GrahaId], flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-gold)', fontWeight: 600 }}>{hi ? pname(g.id) : g.id}</span>
                        <span style={{ color: 'var(--text-muted)', flex: 1 }}>{nakName(nak)}</span>
                        {g.isRetro && <span style={{ fontSize: '0.58rem', color: 'var(--accent)', fontWeight: 600 }}>℞</span>}
                        {isAff && <span style={{ fontSize: '0.6rem', color: '#e84040' }}></span>}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {isMobile && showGridDetails && (
              <div className="card" style={{ width: '100%', padding: '0.875rem', background: 'rgba(139,124,246,0.04)', border: '1px solid rgba(139,124,246,0.12)' }}>
                <div className="label-caps" style={{ marginBottom: '0.4rem', color: 'var(--accent)', fontSize: '0.58rem' }}>{tu('howToRead')}</div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  {tu.rich('howMobile', howTags)}
                </div>
              </div>
            )}
          </div>
    </>
  )
}
