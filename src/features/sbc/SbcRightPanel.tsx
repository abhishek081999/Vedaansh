'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { PLANET_COLOR, PLANET_REMEDIES } from '@/lib/engine/sarvatobhadra'
import { GRAHA_HI, NAKSHATRA_HI } from '@/i18n/jyotish'
import { fmtDate, PulseMeter, ScoreBar, MuhurtaCard } from './sbcShared'
import type { SbcPageState } from './useSbcPage'
import { cn } from '@/lib/ui/cn'
import css from './SbcRightPanel.module.css'

const band = (score: number) => (score > 20 ? 'good' : score < -20 ? 'bad' : 'mid')

/** Right column tabs: financial pulse, life areas, muhurta, vedha activations, body alerts, remedies. */
export function SbcRightPanel({ s }: { s: SbcPageState }) {
  const { tu, lang, hi, pname, remedyOf, howTags, transitDate, rightTab, setRightTab, lifeTab, setLifeTab, isMobile, analysis, tithi, pulse, pulseColor, tithiColor, activeLifeArea, birthRemedies, RIGHT_TABS, showRightSection, activeRightTab } = s
  return (
    <>
      {showRightSection && (
          <div className={cn(css.root, isMobile && css.rootMobile)}>

            {/* Tab selector */}
            {!isMobile && (
            <div className={css.tabs}>
              {RIGHT_TABS.map(([id, icon, label]) => (
                <button
                  key={id}
                  onClick={() => setRightTab(id)}
                  className={cn(css.tab, rightTab === id && css.tabOn)}
                >
                  <span className={css.tabIcon}>{icon}</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
            )}

            {/* Tab: Financial Pulse */}
            {activeRightTab === 'pulse' && (
              <div className={cn('card', css.card, css.pulseCard)} style={pulse ? { borderColor: `${pulseColor}38` } : undefined}>
                <div className={cn('label-caps', css.label, css.labelLoose)}>{tu('pulse')}</div>
                {pulse ? <PulseMeter pulse={pulse} /> : <div className={css.pending}>{tu('pending')}</div>}
              </div>
            )}

            {/* Tab: Life Areas */}
            {activeRightTab === 'life' && (
              <div className={cn('card', css.card)}>
                <div className={cn('label-caps', css.label)}>{tu('lifeAreas')}</div>

                {/* Life area tabs */}
                <div className={css.areas}>
                  {(analysis?.lifeAreas ?? []).map(la => {
                    return (
                      <button
                        key={la.area}
                        onClick={() => setLifeTab(la.area)}
                        className={cn(css.area, lifeTab === la.area && css[`${band(la.score)}On`])}
                      >
                        <span>{la.icon}</span><span>{hi ? la.label : la.area.charAt(0).toUpperCase() + la.area.slice(1)}</span>
                      </button>
                    )
                  })}
                </div>

                {activeLifeArea && (
                  <div>
                    <div className={css.areaHead}>
                      <div className={css.areaName}>{activeLifeArea.label}</div>
                      <div className={cn(css.areaScore, css[band(activeLifeArea.score)])}>
                        {activeLifeArea.score > 0 ? '+' : ''}{activeLifeArea.score}
                      </div>
                    </div>
                    <ScoreBar score={activeLifeArea.score} />
                    <div className={css.points}>
                      {activeLifeArea.positive.map((p, i) => (
                        <div key={i} className={cn(css.point, css.plus)}><span className={css.mark}>✓</span><span>{p}</span></div>
                      ))}
                      {activeLifeArea.negative.map((n, i) => (
                        <div key={i} className={cn(css.point, css.minus)}><span className={css.mark}>✗</span><span>{n}</span></div>
                      ))}
                      {!activeLifeArea.positive.length && !activeLifeArea.negative.length && (
                        <div className={css.none}>{tu('noInfluence', { area: activeLifeArea.label })}</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Muhurta */}
            {activeRightTab === 'muhurta' && (
              <div className={cn('card', css.card)}>
                <div className={cn('label-caps', css.label, css.labelLoose)}>{tu('muhurtaGuide', { date: fmtDate(transitDate, hi).split(',')[0] ?? '' })}</div>
                {tithi && (
                  <div className={css.tithi} style={{ background: `${tithiColor}10`, border: `1px solid ${tithiColor}30` }}>
                    <span className={css.bold} style={{ color: tithiColor }}>{tithi.name} ({tithi.type})</span>
                    <span className={css.muted}> — </span>
                    <span className={css.bold} style={{ color: tithiColor }}>
                      {tu(`tithiQuality.${['best', 'good', 'bad', 'special'].includes(tithi.quality) ? tithi.quality : 'mixed'}`)}
                    </span>
                  </div>
                )}
                <div className={css.stack}>
                  {(analysis?.muhurta ?? []).map((ev, i) => <MuhurtaCard key={i} event={ev} />)}
                </div>
              </div>
            )}

            {/* Tab: Vedha Activations */}
            {activeRightTab === 'activations' && (
              <div className={cn('card', css.card)}>
                <div className={cn('label-caps', css.label)}>{tu('activations')}</div>
                {analysis?.activations?.length ? (
                  <div className={css.acts}>
                    {analysis.activations.slice(0, 10).map((a, i) => (
                      <div key={i} className={cn(css.act, a.type === 'shubha' && css.shubha)}>
                        <div className={css.actHead}>
                          {lang === 'hi' ? `${GRAHA_HI[a.transitPlanet] ?? a.transitPlanet} → ${GRAHA_HI[a.natalPlanet] ?? a.natalPlanet} (${NAKSHATRA_HI[a.nakshatra] ?? a.nakshatraName})` : <>{a.transitPlanet} → {a.natalPlanet} ({a.nakshatraName.split(' ')[0]})</>}
                        </div>
                        <div className={css.actText}>{a.meaning.slice(0, 120)}</div>
                      </div>
                    ))}
                  </div>
                ) : <div className={css.empty}>{tu('noActivations')}</div>}
              </div>
            )}

            {/* Tab: Body Alerts */}
            {activeRightTab === 'body' && (
              <div className={cn('card', css.card)}>
                <div className={cn('label-caps', css.label, css.bodyLabel)}>{tu('bodyAfflictions')}</div>
                <div className={css.intro}>
                  {tu('bodyIntro')}
                </div>
                {(analysis?.bodyPartsAlerted?.length ?? 0) > 0 ? (
                  <div className={css.alerts}>
                    {analysis!.bodyPartsAlerted.map((b, i) => (
                      <div key={i} className={css.alert}>
                        <div className={css.dot} style={{ background: PLANET_COLOR[b.by] }} />
                        <span className={css.part}>{b.part}</span>
                        <span className={css.by}>{pname(b.by)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={css.emptyCenter}>{tu('noBody')}</div>
                )}
              </div>
            )}

            {/* Tab: Remedies */}
            {activeRightTab === 'remedies' && (
              <div className={cn('card', css.card)}>
                <div className={cn('label-caps', css.label)}>{tu('remedies')}</div>

                {birthRemedies.length > 0 && (
                  <div className={css.birthNote}>
                    {tu('birthAfflicted')}
                  </div>
                )}

                <div className={css.remedies}>
                  {(birthRemedies.length > 0
                    ? birthRemedies
                    : analysis?.vedhas.filter(v => v.isMalefic).slice(0, 4).map(v => PLANET_REMEDIES.find(r => r.planet === v.planet)).filter(Boolean)
                  )?.map((raw: any, i: number) => raw && remedyOf(raw)).map((rem: any, i: number) => rem && (
                    <div key={i} className={css.remedy} style={{ border: `1px solid ${rem.color}20` }}>
                      <div className={css.remHead}>
                        <div className={css.remDot} style={{ background: rem.color }} />
                        <span className={css.remName} style={{ color: rem.color }}>{rem.name}</span>
                        <span className={css.remDay}>{rem.day} · {rem.deity}</span>
                      </div>
                      <div className={css.remText}>{rem.remedy}</div>
                      <div className={css.remMantra}>{rem.mantra}</div>
                      <div className={css.remTags}>
                        <span className={css.stone} style={{ background: `${rem.color}12`, border: `1px solid ${rem.color}30`, color: rem.color }}>{rem.stone}</span>
                      </div>
                    </div>
                  ))}

                  {!birthRemedies.length && !analysis?.vedhas.some(v => v.isMalefic) && (
                    <div className={css.noMalefic}>
                      {tu('noMalefic')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Reading guide — desktop right panel */}
            {!isMobile && (
            <div className={cn('card', css.card, css.guide)}>
              <div className={cn('label-caps', css.label, css.guideLabel)}>{tu('howToRead')}</div>
              <div className={css.guideText}>
                {tu.rich('howDesktop', howTags)}
              </div>
            </div>
            )}
          </div>
          )}
    </>
  )
}
