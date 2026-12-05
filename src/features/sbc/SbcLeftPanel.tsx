'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { PLANET_COLOR, PLANET_SYMBOL, nakFromLon, SBC_NAK_POS } from '@/lib/engine/sarvatobhadra'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { NAKSHATRA_HI } from '@/i18n/jyotish'
import { todayIST } from './sbcShared'
import type { SbcPageState } from './useSbcPage'
import { cn } from '@/lib/ui/cn'
import css from './SbcLeftPanel.module.css'

/** Left column: transit date, birth / name nakshatra, natal positions, grid controls and legend. */
export function SbcLeftPanel({ s }: { s: SbcPageState }) {
  const { tu, hi, pname, nakName, chart, grid, transitDate, setTransitDate, showTransits, setShowTransits, setSelectedCell, queryName, setQueryName, gridSize, setGridSize, fontScale, setFontScale, fontWeight, setFontWeight, isMobile, showControls, setShowControls, birthNakIdx, nameNakIdx, analysis, showLeftPanel } = s
  return (
    <>
      {showLeftPanel && (
          <div className={cn(css.column, isMobile && css.mobile)}>

            {/* Transit date */}
            <div className={cn('card', css.card)}>
              <div className={cn('label-caps', css.caps)}>{tu('transitDate')}</div>
              <input
                type="date" className={cn('input', css.dateInput)}
                value={transitDate} max={todayIST()}
                onChange={e => setTransitDate(e.target.value)}
              />
              <div className={css.row}>
                <button onClick={() => setTransitDate(todayIST())} className={cn('btn btn-ghost', css.todayBtn)}>{tu('today')}</button>
                <label className={css.toggle}>
                  <input type="checkbox" checked={showTransits} onChange={e => setShowTransits(e.target.checked)} />
                  {tu('transits')}
                </label>
              </div>
            </div>

            {/* Birth nakshatra + Name input */}
            <div className={cn('card', css.card)}>
              <div className={cn('label-caps', css.caps)}>{tu('birthNameStar')}</div>

              {birthNakIdx !== undefined ? (
                <div className={css.birthStar}>
                  <span className={css.birthIcon}></span>
                  <div>
                    <div className={css.birthName}>{hi ? NAKSHATRA_HI[birthNakIdx] : NAKSHATRA_NAMES[birthNakIdx]}</div>
                    <div className={css.tiny}>{tu('janma')}</div>
                  </div>
                  {analysis?.birthNakAffected && <span className={css.birthFlag}></span>}
                </div>
              ) : (
                <div className={css.hint}>{tu('loadBirthStar')}</div>
              )}

              <div className={css.fieldLabel}>{tu('nameQuery')}</div>
              <input
                type="text"
                value={queryName}
                onChange={e => setQueryName(e.target.value)}
                placeholder={tu('namePlaceholder')}
                className={cn('input', css.nameInput)}
              />
              {queryName && nameNakIdx !== undefined && (
                <div className={css.nameStar}>
                  <span></span>
                  <span className={css.nameStarName}>{hi ? NAKSHATRA_HI[nameNakIdx] : NAKSHATRA_NAMES[nameNakIdx]}</span>
                  <span className={css.nameStarNote}>{tu('nameStar')}</span>
                  {analysis?.nameNakAffected && <span className={css.pushRight}></span>}
                </div>
              )}
              {queryName && nameNakIdx === undefined && (
                <div className={css.noSyllable}>{tu('noSyllable')}</div>
              )}
            </div>

            {/* Natal positions */}
            {chart ? (
              <div className={cn('card', css.card)}>
                <div className={cn('label-caps', css.capsTight)}>{tu('natal', { name: chart.meta.name })}</div>
                <div className={css.natalList}>
                  {chart.grahas.filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id)).map(g => {
                    const nak = nakFromLon(g.lonSidereal)
                    const isAff = analysis?.vedhas.some(v => v.isMalefic && v.affectedNakshatras.includes(nak))
                    return (
                      <div key={g.id} onClick={() => { const [r, c] = SBC_NAK_POS[nak]; setSelectedCell(grid[r][c]) }}
                        className={css.natalRow}
                      >
                        <div className={css.planetDot} style={{ background: PLANET_COLOR[g.id] ?? '#888' }}>
                          {PLANET_SYMBOL[g.id]}
                        </div>
                        <span className={css.planetName}>{hi ? pname(g.id) : g.name}</span>
                        <span className={css.planetNak}>{nakName(nak)}</span>
                        {isAff && <span className={css.afflicted}></span>}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className={cn('card', css.cardEmpty)}>
                <div className={css.loadNatal}>{tu('loadNatal')}</div>
              </div>
            )}

            {/* Grid controls — collapsible */}
            <div className={cn('card', css.cardTight)}>
              <button
                onClick={() => setShowControls(s => !s)}
                className={css.controlsToggle}
              >
                <span>{tu('gridAppearance')}</span>
                <span>{showControls ? '▲' : '▼'}</span>
              </button>

              {showControls && (
                <div className={css.controls}>
                  <div>
                    <div className={css.rangeLabel}>{tu('size', { n: gridSize })}</div>
                    <input type="range" min="360" max="980" value={gridSize} onChange={e => setGridSize(Number(e.target.value))} className={css.range} />
                  </div>
                  <div>
                    <div className={css.rangeLabel}>{tu('textScale', { n: fontScale.toFixed(1) })}</div>
                    <input type="range" min="0.5" max="2.0" step="0.1" value={fontScale} onChange={e => setFontScale(Number(e.target.value))} className={css.range} />
                  </div>
                  <div className={css.weights}>
                    {[400, 600, 800].map(w => (
                      <button key={w} onClick={() => setFontWeight(w)} className={cn(css.weightBtn, fontWeight === w && css.weightOn)}>{w}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Cell type legend */}
            {!isMobile && (
              <div className={cn('card', css.cardTight)}>
                <div className={cn('label-caps', css.capsTight)}>{tu('cellTypes')}</div>
                {[
                  { bg: 'rgba(55,42,130,0.80)',  label: tu('cellNak') },
                  { bg: 'rgba(110,78,20,0.80)',  label: tu('cellRashi') },
                  { bg: 'rgba(60,30,110,0.80)',  label: tu('cellVara') },
                  { bg: 'rgba(18,70,88,0.80)',   label: tu('cellVowel') },
                  { bg: 'rgba(28,28,45,0.80)',   label: tu('cellConsonant') },
                  { bg: 'rgba(120,88,15,0.80)',  label: tu('cellCenter') },
                ].map(({ bg, label }) => (
                  <div key={label} className={css.legendRow}>
                    <div className={css.swatch} style={{ background: bg }} />
                    <span className={css.legendLabel}>{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
    </>
  )
}
