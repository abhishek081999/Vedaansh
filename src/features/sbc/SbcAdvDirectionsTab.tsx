'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import { PLANET_COLOR } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import { analyzeDirection } from './sbcAdvancedAnalysis'
import { SectionTitle, DirectionCompass } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'
import css from './SbcAdvDirectionsTab.module.css'

const TONE: Record<string, string> = {
  '#4db66a': css.tExc,
  '#a3c65a': css.tFav,
  '#c9a84c': css.tNeu,
  '#FF8C00': css.tCau,
  '#e84040': css.tUnf,
}

/** Directions tab: compass and the eight directions with their planets. */
export function SbcAdvDirectionsTab({ s }: { s: SbcAdvancedState }) {
  const { isMobile, u, hi, DIRECTIONS, PLANET_NAME, activeTab, expandedDir, setExpandedDir, dirMap, natalDirMap } = s
  return (
    <>
      {activeTab === 'directions' && (
          <div className={cn(css.root, isMobile && css.mobile)}>
            <SectionTitle icon="" title={u('dirTitle')} sub={u('dirSub')} />

            <div className={css.grid}>

              {/* Compass SVG */}
              <div className={css.compassCol}>
                <DirectionCompass dirMap={dirMap} natalDirMap={natalDirMap} isMobile={isMobile} />
                <div className={css.legendBox}>
                  <strong className={css.legendStrong}>{u('legendLabel')}</strong> {u('legend')}
                </div>
                {/* Planet legend */}
                <div className={css.planetLegend}>
                  {Object.entries(PLANET_NAME).slice(0,9).map(([id, name]) => (
                    <div key={id} className={css.planetLegendItem}>
                      <div className={css.planetDot} style={{ background: PLANET_COLOR[id as GrahaId] ?? '#888' }} />
                      <span className={css.planetName}>{name}</span>
                    </div>
                  ))}
                </div>
                <div className={css.dirStats}>
                  {Object.keys(DIRECTIONS).map((d) => (
                    <div key={d} className={css.dirStat}>
                      <div className={css.dirStatKey}>{d}</div>
                      <div className={css.dirStatVal}>
                        {u('tn', { t: (dirMap[d]?.planets ?? []).length, n: (natalDirMap[d]?.planets ?? []).length })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Direction cards */}
              <div className={css.cardsCol}>
                {Object.entries(DIRECTIONS).map(([key, info]) => {
                  const dp      = dirMap[key]?.planets ?? []
                  const { verdict, color } = analyzeDirection(key, dp, hi)
                  const isExpanded = expandedDir === key
                  const tone = TONE[color]

                  return (
                    <div key={key} className={cn(css.card, tone, isExpanded && css.expanded)}>
                      <button
                        onClick={() => setExpandedDir(isExpanded ? null : key)}
                        className={css.cardBtn}
                      >
                        {/* Direction icon + score */}
                        <span aria-hidden className={cn(css.scoreDot)} />
                        <div className={css.titleBlock}>
                          <div className={css.titleRow}>
                            <span className={css.dirKey}>{key}</span>
                            <span>— {info.name}</span>
                            {!isMobile && <span className={css.deity}>{info.deity}</span>}
                          </div>
                          <div className={css.meta}>{info.element} · {info.sanskrit}</div>
                        </div>
                        {/* Planets present */}
                        <div className={css.planetsRow}>
                          {dp.map(p => (
                            <div key={p} className={css.planetBadge} style={{ background: PLANET_COLOR[p as GrahaId]??'#888' }} title={PLANET_NAME[p]}>
                              {p}
                            </div>
                          ))}
                          {dp.length === 0 && <span className={css.empty}>{u('empty')}</span>}
                        </div>
                        {!isMobile && <span className={css.verdict}>{verdict}</span>}
                        <span className={css.chevron}>▾</span>
                      </button>

                      {isExpanded && (
                        <div className={css.expandPanel}>
                          <div className={css.effectsGrid}>
                            <div>
                              <div className={cn(css.effectHead, css.effectHeadBen)}>{u('ifBenefic')}</div>
                              {info.benefic.map(b => <div key={b} className={css.effectItem}>↑ {b}</div>)}
                            </div>
                            <div>
                              <div className={cn(css.effectHead, css.effectHeadMal)}>{u('ifMalefic')}</div>
                              {info.malefic.map(b => <div key={b} className={css.effectItem}>↓ {b}</div>)}
                            </div>
                          </div>
                          <div className={css.bestFor}>
                            <div className={css.bestForLabel}>{u('bestFor')}</div>
                            <div className={css.bestForText}>{info.bestFor.join(' · ')}</div>
                          </div>
                          {/* Currently placed planets */}
                          {dp.length > 0 && (
                            <div className={css.placed}>
                              <div className={css.placedLabel}>{u('placed')}</div>
                              {dp.map(p => {
                                const isMal = ['Sa','Ma','Ra','Ke'].includes(p)
                                return (
                                  <div key={p} className={css.placedRow}>
                                    <div className={css.placedDot} style={{ background: PLANET_COLOR[p as GrahaId]??'#888' }} />
                                    <span className={css.placedName} style={{ color: PLANET_COLOR[p as GrahaId]??'var(--text-secondary)' }}>{PLANET_NAME[p]}</span>
                                    <span className={cn(css.tip, isMal ? css.tipMal : css.tipBen)}>
                                      {isMal ? info.malefic[0] : info.benefic[0]}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
    </>
  )
}
