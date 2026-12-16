'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { PLANET_COLOR, PLANET_SYMBOL, nakFromLon, SBC_NAK_POS } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { SarvatobhadraChakra, fmtDate } from './sbcShared'
import type { SbcPageState } from './useSbcPage'
import { cn } from '@/lib/ui/cn'
import css from './SbcCenterColumn.module.css'

/** Centre column: the Sarvatobhadra grid, the selected cell and the transit table. */
export function SbcCenterColumn({ s }: { s: SbcPageState }) {
  const { tu, hi, pname, nakName, howTags, showFull, grid, transitDate, transitRaw, loading, showTransits, selectedCell, setSelectedCell, gridSize, fontScale, fontWeight, isMobile, birthNakIdx, nameNakIdx, natalOnGrid, transitOnGrid, analysis, cellVedhas, showGridDetails } = s
  return (
    <>
      <div className={cn(css.column, isMobile && css.mobile)}>

            {loading && (
              <div className={css.loading}>
                <span className={css.spinner}>⟳</span> {tu('loadingTransits')}
              </div>
            )}

            {/* Grid */}
            <div className={css.gridWrap}>
              <SarvatobhadraChakra
                grid={grid}
                natalPlanets={natalOnGrid}
                // Free sees today's transits on the grid too (teaser); clicks, name star and diagonal vedha are Gold.
                transitPlanets={showTransits ? transitOnGrid : []}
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
              <div className={cn('card fade-up', css.cellCard)}>
                <div className={css.cellHeader}>
                  <div>
                    <h3 className={css.cellTitle}>
                      {selectedCell.label} {selectedCell.sublabel ? `(${selectedCell.sublabel})` : ''}
                    </h3>
                    <div className={css.cellMeta}>
                      {hi && tu.has(`cell.${selectedCell.type}`) ? tu(`cell.${selectedCell.type}`) : selectedCell.type} {selectedCell.bodyPart ? `· ${tu('body', { part: selectedCell.bodyPart })}` : ''}
                    </div>
                  </div>
                  <button onClick={() => setSelectedCell(null)} className={css.closeBtn}>✕</button>
                </div>

                {/* Planets present */}
                {(() => {
                  const k = `${selectedCell.row},${selectedCell.col}`
                  const n = natalOnGrid.filter(p => `${p.row},${p.col}` === k)
                  const tr = transitOnGrid.filter(p => `${p.row},${p.col}` === k)
                  return (n.length || tr.length) ? (
                    <div className={css.planetRow}>
                      {n.map(p => (
                        <span key={`n-${p.planet}`} className={cn(css.chip, css.chipNatal)}>
                          <span style={{ color: PLANET_COLOR[p.planet as GrahaId] }}>{PLANET_SYMBOL[p.planet as GrahaId]}</span>
                          <span className={css.chipNatalLabel}>{tu('natalPlanet', { name: pname(p.planet) })}</span>
                        </span>
                      ))}
                      {tr.map(p => (
                        <span key={`t-${p.planet}`} className={cn(css.chip, css.chipTransit)}>
                          <span style={{ color: PLANET_COLOR[p.planet as GrahaId] }}>{PLANET_SYMBOL[p.planet as GrahaId]}</span>
                          <span className={css.chipTransitLabel}>{tu('transitPlanet', { name: pname(p.planet) })}</span>
                        </span>
                      ))}
                    </div>
                  ) : null
                })()}

                {/* Vedha influx */}
                {cellVedhas.length > 0 && (
                  <div>
                    <div className={cn('label-caps', css.influxCaps)}>{tu('influx')}</div>
                    <div className={css.vedhaGrid}>
                      {cellVedhas.map((v, i) => (
                        <div key={i} className={css.vedhaItem} style={{ border: `1px solid ${v.isMalefic ? 'rgba(232,64,64,0.18)' : 'rgba(77,182,106,0.18)'}` }}>
                          <div className={css.vedhaDot} style={{ background: PLANET_COLOR[v.planet as GrahaId] ?? '#888' }} />
                          <span className={cn(css.vedhaName, v.isMalefic ? css.malefic : css.benefic)}>{pname(v.planet)}</span>
                          <span className={css.vedhaKind}>{v.isMalefic ? tu('malefic') : tu('benefic')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Transit position table */}
            {showGridDetails && transitRaw.length > 0 && (
              <div className={cn('card', css.transitCard)}>
                <div className={cn('label-caps', css.transitCaps)}>{tu('transitTable', { date: fmtDate(transitDate, hi) })}</div>
                <div className={css.transitGrid}>
                  {(transitRaw as any[]).map((g: any) => {
                    const nak   = nakFromLon(g.lonSidereal)
                    const isAff = analysis?.vedhas.find(v => v.planet === g.id)?.isMalefic
                    return (
                      <div
                        key={g.id}
                        onClick={() => { const [r, c] = SBC_NAK_POS[nak]; setSelectedCell(grid[r][c]) }}
                        className={cn(css.transitRow, isAff && css.afflicted)}
                      >
                        <div className={css.transitDot} style={{ background: PLANET_COLOR[g.id as GrahaId] }} />
                        <span className={css.transitId}>{hi ? pname(g.id) : g.id}</span>
                        <span className={css.transitNak}>{nakName(nak)}</span>
                        {g.isRetro && <span className={css.transitRetro}>℞</span>}
                        {isAff && <span className={css.transitAff}></span>}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {isMobile && showGridDetails && (
              <div className={cn('card', css.howCard)}>
                <div className={cn('label-caps', css.howCaps)}>{tu('howToRead')}</div>
                <div className={css.howBody}>
                  {tu.rich('howMobile', howTags)}
                </div>
              </div>
            )}
          </div>
    </>
  )
}
