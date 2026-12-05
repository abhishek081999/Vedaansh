'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import { cn } from '@/lib/ui/cn'
import { nakFromLon, PLANET_COLOR } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { NAK_DIRECTION } from './sbcAdvancedData'
import type { PredictMode } from './sbcAdvancedData'
import { getPlanetDirections, analyzeDirection } from './sbcAdvancedAnalysis'
import { SectionTitle } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'
import css from './SbcAdvPredictTab.module.css'

/** Predict tab: lost objects, disease, travel and court modes. */
export function SbcAdvPredictTab({ s }: { s: SbcAdvancedState }) {
  const { transitRaw, isMobile, u, hi, DIRECTIONS, PREDICT_MODES, PLANET_NAME, nakShort, activeTab, predictMode, setPredictMode } = s
  return (
    <>
      {activeTab === 'predict' && (
          <div className={cn(css.root, isMobile && css.mobile)}>
            <SectionTitle icon="" title={u('predictTitle')} sub={u('predictSub')} />

            {/* Mode selector */}
            <div className={css.modeRow}>
              {(Object.entries(PREDICT_MODES) as [PredictMode, typeof PREDICT_MODES[PredictMode]][]).map(([key, m]) => (
                <button
                  key={key}
                  onClick={() => setPredictMode(key)}
                  className={cn(css.modeBtn, predictMode === key && css.on)}
                  style={predictMode === key ? {
                    border: `1.5px solid ${m.color}`,
                    background: `${m.color}15`,
                    color: m.color,
                  } : undefined}
                >
                  {m.icon && <span>{m.icon}</span>}<span>{m.label}</span>
                </button>
              ))}
            </div>

            {(() => {
              const mode = PREDICT_MODES[predictMode]
              const dp   = getPlanetDirections(transitRaw)

              // Compute verdict
              let pScore = 0
              mode.positiveDir.forEach(d => {
                const planets = dp[d]?.planets ?? []
                planets.forEach(p => {
                  if (['Ju','Ve','Me','Mo'].includes(p)) pScore += 2
                  else if (['Sa','Ma','Ra','Ke'].includes(p)) pScore -= 1
                })
              })
              mode.negativeDir.forEach(d => {
                const planets = dp[d]?.planets ?? []
                planets.forEach(p => {
                  if (['Sa','Ma','Ra','Ke'].includes(p)) pScore -= 2
                })
              })

              // Sig planet positions
              const sigPlanetInfo = mode.sigPlanets.map(p => {
                const g = transitRaw.find(g => g.id === p)
                if (!g) return null
                const nak = nakFromLon(g.lonSidereal)
                const dir = NAK_DIRECTION[nak] ?? '?'
                const isPositive = mode.positiveDir.includes(dir)
                const isNegative = mode.negativeDir.includes(dir)
                return { id: p, nak, dir, isPositive, isNegative, nakName: nakShort(nak) || '?' }
              }).filter(Boolean) as Array<{ id:string; nak:number; dir:string; isPositive:boolean; isNegative:boolean; nakName:string }>

              const verdict = pScore >= 4 ? { text:u('pv.high'), color:'#4db66a' }
                : pScore >= 2 ? { text:u('pv.fav'), color:'#a3c65a' }
                : pScore === 0 ? { text:u('pv.unc'), color:'#c9a84c' }
                : pScore >= -2 ? { text:u('pv.chal'), color:'#FF8C00' }
                : { text:u('pv.unfav'), color:'#e84040' }

              return (
                <div className={css.layout}>

                  {/* Verdict card */}
                  <div
                    className={css.verdictCard}
                    style={{ background:`${verdict.color}0a`, border:`2px solid ${verdict.color}35` }}
                  >
                    <div className={css.verdictHead}>
                      {mode.icon && <span className={css.modeIcon}>{mode.icon}</span>}
                      <div>
                        <div className={css.modeLabel}>{mode.label}</div>
                        <div className={css.modeSub}>{u('modeAnalysis')}</div>
                      </div>
                    </div>

                    <div className={css.verdictCenter}>
                      <div className={css.verdictText} style={{ color:verdict.color }}>{verdict.text}</div>
                    </div>

                    {/* Sig planets */}
                    <div className={css.sigBlock}>
                      <div className={css.sigHead}>{u('sigPlanets')}</div>
                      {sigPlanetInfo.map(sp => (
                        <div
                          key={sp.id}
                          className={cn(css.sigRow, sp.isPositive ? css.pos : sp.isNegative ? css.neg : undefined)}
                        >
                          <div
                            className={css.planetDot}
                            style={{ background:PLANET_COLOR[sp.id as GrahaId]??'#888' }}
                          >{sp.id}</div>
                          <span className={css.planetName}>{PLANET_NAME[sp.id]}</span>
                          <span className={css.planetNak}>{u('inNak', { nak: sp.nakName, dir: sp.dir })}</span>
                          <span className={cn(css.dirLbl, sp.isPositive ? css.pos : sp.isNegative ? css.neg : undefined)}>
                            {sp.isPositive ? u('favDir') : sp.isNegative ? u('unfavDir') : u('neutralDir')}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Directions summary */}
                    <div className={css.goodDirs}>
                      <span className={css.goodDirsLabel}>{u('goodDirs')}</span>
                      {mode.positiveDir.map(d => {
                        const dp2 = dp[d]?.planets ?? []
                        const { color } = analyzeDirection(d, dp2, hi)
                        return (
                          <span
                            key={d}
                            className={css.dirChip}
                            style={{ background:`${color}15`, color, border:`1px solid ${color}30` }}
                          >{d}{dp2.length>0?` (${dp2.join(',')})`:''}</span>
                        )
                      })}
                    </div>
                  </div>

                  {/* Method guide */}
                  <div>
                    <div className={css.methodTitle}>{u('method', { mode: mode.label })}</div>
                    <div className={css.methodList}>
                      {mode.method.map((step, i) => (
                        <div key={i} className={css.methodStep}>
                          <span className={css.stepNum} style={{ color:mode.color }}>{i+1}.</span>
                          <span className={css.stepText}>{step}</span>
                        </div>
                      ))}
                    </div>

                    {/* Direction guide for this mode */}
                    <div
                      className={css.dirGuide}
                      style={{ background:`${mode.color}08`, border:`1px solid ${mode.color}25` }}
                    >
                      <div className={css.dirGuideTitle} style={{ color:mode.color }}>{u('dirReading')}</div>
                      <div className={css.dirGuideGrid}>
                        <div>
                          <div className={css.posHead}>{u('posDirs')}</div>
                          {mode.positiveDir.map(d => <div key={d} className={css.dirLine}>{d} — {DIRECTIONS[d]?.name}: {DIRECTIONS[d]?.general[0]}</div>)}
                        </div>
                        <div>
                          <div className={css.negHead}>{u('negDirs')}</div>
                          {mode.negativeDir.map(d => <div key={d} className={css.dirLine}>{d} — {DIRECTIONS[d]?.name}: {DIRECTIONS[d]?.general[0]}</div>)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        )}
    </>
  )
}
