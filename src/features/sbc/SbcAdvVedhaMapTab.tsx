'use client'
// Tab of the SBC advanced panel. Reads what it needs from useSbcAdvanced().
import type { VedhaResult } from '@/lib/engine/sarvatobhadra'
import { nakFromLon, PLANET_COLOR, PLANET_SYMBOL } from '@/lib/engine/sarvatobhadra'
import type { GrahaId } from '@/types/astrology'
import { cn } from '@/lib/ui/cn'
import { NAK_DIRECTION, VEDHA_PAIRS } from './sbcAdvancedData'
import { SectionTitle } from './SbcAdvancedBits'
import type { SbcAdvancedState } from './useSbcAdvanced'
import css from './SbcAdvVedhaMapTab.module.css'

const DIR_TONE: Record<string, string> = {
  N: css.dN,
  NE: css.dNE,
  E: css.dE,
  SE: css.dSE,
  S: css.dS,
  SW: css.dSW,
  W: css.dW,
  NW: css.dNW,
}

/** Vedha map tab: current vedhas and the 27 × 27 classical vedha table. */
export function SbcAdvVedhaMapTab({ s }: { s: SbcAdvancedState }) {
  const { transitRaw, analysis, isMobile, u, PLANET_NAME, NAKSHATRA_NAMES, nakShort, activeTab, currentMoonNak } = s
  return (
    <>
      {activeTab === 'vedhamap' && (
          <div className={cn(css.root, isMobile && css.mobile)}>
            <SectionTitle icon="" title={u('vedhaTitle')} sub={u('vedhaSub')} />

            {/* Moon's current vedha */}
            {currentMoonNak >= 0 && (
              <div className={css.moonBanner}>
                <span className={css.moonIcon}></span>
                <div>
                  <div className={css.moonTitle}>{u('moonIn', { nak: NAKSHATRA_NAMES[currentMoonNak] ?? '', n: currentMoonNak + 1 })}</div>
                  <div className={css.moonSub}>
                    {u('createsVedha', { list: (VEDHA_PAIRS[currentMoonNak] ?? []).map(n => NAKSHATRA_NAMES[n]).join(', ') })}
                  </div>
                </div>
                <div className={css.moonChips}>
                  {(VEDHA_PAIRS[currentMoonNak] ?? []).map(n => (
                    <span key={n} className={css.moonChip}>
                      {nakShort(n)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Active vedha from transits */}
            {(analysis?.vedhas ?? []).length > 0 && (
              <div className={css.activeBlock}>
                <div className={css.sectionHead}>{u('activeVedhas')}</div>
                <div className={css.vedhaGrid}>
                  {(analysis?.vedhas ?? []).slice(0, 10).map((v: VedhaResult, i: number) => (
                    <div key={i} className={cn(css.vedhaCard, v.isMalefic ? css.malefic : css.benefic)}>
                      <div
                        className={css.planetDot}
                        style={{ background: PLANET_COLOR[v.planet as GrahaId] ?? '#888' }}
                      >{PLANET_SYMBOL[v.planet as GrahaId]}</div>
                      <div className={css.vedhaBody}>
                        <div className={css.vedhaName}>
                          {PLANET_NAME[v.planet]} {v.isMalefic ? u('malefic') : u('benefic')}
                        </div>
                        <div className={css.vedhaMeta}>
                          {u('vedhaIn', { nak: nakShort(v.sourceNak), n: v.affectedNakshatras.length })}
                        </div>
                      </div>
                      <span className={css.vedhaMark}>
                        {v.isMalefic ? '' : '✓'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* All 27 vedha pairs table */}
            <div className={css.sectionHead}>{u('allPairs')}</div>
            <div className={css.tableWrap}>
              <table className={css.table}>
                <thead>
                  <tr className={css.theadRow}>
                    {[u('th.num'), u('th.nak'), u('th.dir'), u('th.partners'), u('th.status')].map(h => (
                      <th key={h} className={css.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length:27 }, (_, i) => {
                    const nakName   = NAKSHATRA_NAMES[i]
                    const vedhaIdxs = VEDHA_PAIRS[i] ?? []
                    const dir       = NAK_DIRECTION[i]
                    const isMoonHere = currentMoonNak === i
                    // Is any transit planet in this nakshatra?
                    const planetHere = transitRaw.find(g => !['Ur','Ne','Pl'].includes(g.id) && nakFromLon(g.lonSidereal) === i)
                    const isActive   = !!planetHere
                    const rowTone = isMoonHere ? css.moonRow : isActive ? css.activeRow : (i % 2 === 0 ? css.even : css.odd)
                    const nakTone = isMoonHere ? css.moonNak : isActive ? css.activeNak : undefined

                    return (
                      <tr key={i} className={cn(css.tr, rowTone)}>
                        <td className={css.td}>
                          <div className={css.numBadge}>{i+1}</div>
                        </td>
                        <td className={css.tdNowrap}>
                          <div className={cn(css.nakName, nakTone)}>
                            {nakName}
                            {isMoonHere && <span className={cn(css.tag, css.moonTag)}>{u('moonTag')}</span>}
                            {isActive && !isMoonHere && <span className={cn(css.tag, css.planetTag)}>{planetHere?.id}</span>}
                          </div>
                        </td>
                        <td className={css.td}>
                          <span className={cn(css.dirBadge, DIR_TONE[dir] ?? css.dNone)}>{dir}</span>
                        </td>
                        <td className={css.td}>
                          <div className={css.partners}>
                            {vedhaIdxs.map(vi => {
                              const vPlanetHere = transitRaw.find(g => !['Ur','Ne','Pl'].includes(g.id) && nakFromLon(g.lonSidereal) === vi)
                              return (
                                <span key={vi} className={cn(css.partner, vPlanetHere && css.hit)}>
                                  {nakShort(vi)}{vPlanetHere ? ` (${vPlanetHere.id})` : ''}
                                </span>
                              )
                            })}
                            {vedhaIdxs.length === 0 && <span className={css.noPair}>{u('noPair')}</span>}
                          </div>
                        </td>
                        <td className={css.td}>
                          {isActive ? (
                            <span className={css.statusActive}>{u('active', { p: planetHere?.id ?? '' })}</span>
                          ) : (
                            <span className={css.statusClear}>{u('clearStatus')}</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Classical explanation */}
            <div className={css.about}>
              <strong className={css.aboutStrong}>{u('aboutLabel')}</strong> {u('about')}
              <br/><br/>
              <strong className={css.aboutStrong}>{u('howLabel')}</strong> {u('how')}
            </div>
          </div>
        )}
    </>
  )
}
