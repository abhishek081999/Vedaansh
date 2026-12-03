'use client'
// Region of the SBC dashboard. Reads what it needs from useSbcPage().
import { interactiveTransition } from '@/lib/ui/transitions'
import { PLANET_COLOR, PLANET_REMEDIES } from '@/lib/engine/sarvatobhadra'
import { GRAHA_HI, NAKSHATRA_HI } from '@/i18n/jyotish'
import { fmtDate, PulseMeter, ScoreBar, MuhurtaCard } from './sbcShared'
import type { SbcPageState } from './useSbcPage'

/** Right column tabs: financial pulse, life areas, muhurta, vedha activations, body alerts, remedies. */
export function SbcRightPanel({ s }: { s: SbcPageState }) {
  const { tu, lang, hi, pname, remedyOf, howTags, transitDate, rightTab, setRightTab, lifeTab, setLifeTab, isMobile, analysis, tithi, pulse, pulseColor, tithiColor, activeLifeArea, birthRemedies, RIGHT_TABS, showRightSection, activeRightTab } = s
  return (
    <>
      {showRightSection && (
          <div style={{ width: isMobile ? '100%' : 275, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>

            {/* Tab selector */}
            {!isMobile && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 3, background: 'var(--surface-2)', padding: 3, borderRadius: 12 }}>
              {RIGHT_TABS.map(([id, icon, label]) => (
                <button
                  key={id}
                  onClick={() => setRightTab(id)}
                  style={{
                    padding: '6px 4px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: '0.62rem', fontWeight: 600,
                    background: rightTab === id ? 'var(--surface-0)' : 'transparent',
                    color: rightTab === id ? 'var(--text-primary)' : 'var(--text-muted)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                    boxShadow: rightTab === id ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                    transition: interactiveTransition('0.2s'),
                  }}
                >
                  <span style={{ fontSize: '0.9rem' }}>{icon}</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
            )}

            {/* Tab: Financial Pulse */}
            {activeRightTab === 'pulse' && (
              <div className="card" style={{ padding: '1.1rem', border: pulse ? `1px solid ${pulseColor}38` : '1px solid var(--border)' }}>
                <div className="label-caps" style={{ marginBottom: '0.875rem' }}>{tu('pulse')}</div>
                {pulse ? <PulseMeter pulse={pulse} /> : <div style={{ opacity: 0.5, fontSize: '0.8rem' }}>{tu('pending')}</div>}
              </div>
            )}

            {/* Tab: Life Areas */}
            {activeRightTab === 'life' && (
              <div className="card" style={{ padding: '1.1rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.75rem' }}>{tu('lifeAreas')}</div>

                {/* Life area tabs */}
                <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                  {(analysis?.lifeAreas ?? []).map(la => {
                    const color = la.score > 20 ? '#4db66a' : la.score < -20 ? '#e84040' : '#c9a84c'
                    return (
                      <button
                        key={la.area}
                        onClick={() => setLifeTab(la.area)}
                        style={{ padding: '4px 8px', borderRadius: 8, fontSize: '0.62rem', fontWeight: 600, border: `1px solid ${lifeTab === la.area ? color : 'var(--border)'}`, background: lifeTab === la.area ? `${color}15` : 'transparent', color: lifeTab === la.area ? color : 'var(--text-muted)', cursor: 'pointer', display: 'flex', gap: 4, alignItems: 'center' }}
                      >
                        <span>{la.icon}</span><span>{hi ? la.label : la.area.charAt(0).toUpperCase() + la.area.slice(1)}</span>
                      </button>
                    )
                  })}
                </div>

                {activeLifeArea && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{activeLifeArea.label}</div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: activeLifeArea.score > 20 ? '#4db66a' : activeLifeArea.score < -20 ? '#e84040' : '#c9a84c', fontFamily: 'var(--font-mono)' }}>
                        {activeLifeArea.score > 0 ? '+' : ''}{activeLifeArea.score}
                      </div>
                    </div>
                    <ScoreBar score={activeLifeArea.score} />
                    <div style={{ marginTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      {activeLifeArea.positive.map((p, i) => (
                        <div key={i} style={{ fontSize: '0.67rem', color: 'var(--teal)', display: 'flex', gap: '0.3rem', lineHeight: 1.35 }}><span style={{ flexShrink: 0 }}>✓</span><span>{p}</span></div>
                      ))}
                      {activeLifeArea.negative.map((n, i) => (
                        <div key={i} style={{ fontSize: '0.67rem', color: 'var(--rose)', display: 'flex', gap: '0.3rem', lineHeight: 1.35 }}><span style={{ flexShrink: 0 }}>✗</span><span>{n}</span></div>
                      ))}
                      {!activeLifeArea.positive.length && !activeLifeArea.negative.length && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'normal' }}>{tu('noInfluence', { area: activeLifeArea.label })}</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Muhurta */}
            {activeRightTab === 'muhurta' && (
              <div className="card" style={{ padding: '1.1rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.875rem' }}>{tu('muhurtaGuide', { date: fmtDate(transitDate, hi).split(',')[0] ?? '' })}</div>
                {tithi && (
                  <div style={{ marginBottom: '0.75rem', padding: '0.5rem 0.75rem', borderRadius: 10, background: `${tithiColor}10`, border: `1px solid ${tithiColor}30`, fontSize: '0.72rem' }}>
                    <span style={{ fontWeight: 600, color: tithiColor }}>{tithi.name} ({tithi.type})</span>
                    <span style={{ color: 'var(--text-muted)' }}> — </span>
                    <span style={{ color: tithiColor, fontWeight: 600 }}>
                      {tu(`tithiQuality.${['best', 'good', 'bad', 'special'].includes(tithi.quality) ? tithi.quality : 'mixed'}`)}
                    </span>
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {(analysis?.muhurta ?? []).map((ev, i) => <MuhurtaCard key={i} event={ev} />)}
                </div>
              </div>
            )}

            {/* Tab: Vedha Activations */}
            {activeRightTab === 'activations' && (
              <div className="card" style={{ padding: '1.1rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.75rem' }}>{tu('activations')}</div>
                {analysis?.activations?.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {analysis.activations.slice(0, 10).map((a, i) => (
                      <div key={i} style={{ fontSize: '0.68rem', borderLeft: `2px solid ${a.type === 'shubha' ? 'var(--teal)' : 'var(--rose)'}`, paddingLeft: '0.55rem' }}>
                        <div style={{ fontWeight: 600, color: a.type === 'shubha' ? 'var(--teal)' : 'var(--rose)', marginBottom: 1 }}>
                          {lang === 'hi' ? `${GRAHA_HI[a.transitPlanet] ?? a.transitPlanet} → ${GRAHA_HI[a.natalPlanet] ?? a.natalPlanet} (${NAKSHATRA_HI[a.nakshatra] ?? a.nakshatraName})` : <>{a.transitPlanet} → {a.natalPlanet} ({a.nakshatraName.split(' ')[0]})</>}
                        </div>
                        <div style={{ color: 'var(--text-muted)', lineHeight: 1.35 }}>{a.meaning.slice(0, 120)}</div>
                      </div>
                    ))}
                  </div>
                ) : <div style={{ fontSize: '0.8rem', opacity: 0.5 }}>{tu('noActivations')}</div>}
              </div>
            )}

            {/* Tab: Body Alerts */}
            {activeRightTab === 'body' && (
              <div className="card" style={{ padding: '1.1rem' }}>
                <div className="label-caps" style={{ color: 'var(--rose)', marginBottom: '0.75rem' }}>{tu('bodyAfflictions')}</div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '0.65rem', lineHeight: 1.4 }}>
                  {tu('bodyIntro')}
                </div>
                {(analysis?.bodyPartsAlerted?.length ?? 0) > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {analysis!.bodyPartsAlerted.map((b, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.7rem', padding: '0.3rem 0.5rem', background: 'var(--surface-2)', borderRadius: 7, border: '1px solid rgba(232,64,64,0.12)' }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: PLANET_COLOR[b.by], flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{b.part}</span>
                        <span style={{ color: '#e84040', fontSize: '0.62rem', fontWeight: 600 }}>{pname(b.by)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', opacity: 0.5, textAlign: 'center', padding: '1rem' }}>{tu('noBody')}</div>
                )}
              </div>
            )}

            {/* Tab: Remedies */}
            {activeRightTab === 'remedies' && (
              <div className="card" style={{ padding: '1.1rem' }}>
                <div className="label-caps" style={{ marginBottom: '0.75rem' }}>{tu('remedies')}</div>

                {birthRemedies.length > 0 && (
                  <div style={{ padding: '0.5rem 0.75rem', background: 'rgba(232,64,64,0.06)', border: '1px solid rgba(232,64,64,0.2)', borderRadius: 10, marginBottom: '0.75rem', fontSize: '0.68rem', color: 'var(--rose)' }}>
                    {tu('birthAfflicted')}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {(birthRemedies.length > 0
                    ? birthRemedies
                    : analysis?.vedhas.filter(v => v.isMalefic).slice(0, 4).map(v => PLANET_REMEDIES.find(r => r.planet === v.planet)).filter(Boolean)
                  )?.map((raw: any, i: number) => raw && remedyOf(raw)).map((rem: any, i: number) => rem && (
                    <div key={i} style={{ padding: '0.75rem', background: 'var(--surface-2)', borderRadius: 12, border: `1px solid ${rem.color}20` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: rem.color }} />
                        <span style={{ fontWeight: 600, fontSize: '0.82rem', color: rem.color }}>{rem.name}</span>
                        <span style={{ marginLeft: 'auto', fontSize: '0.6rem', color: 'var(--text-muted)' }}>{rem.day} · {rem.deity}</span>
                      </div>
                      <div style={{ fontSize: '0.67rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: '0.4rem' }}>{rem.remedy}</div>
                      <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', fontStyle: 'normal', lineHeight: 1.4 }}>{rem.mantra}</div>
                      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
                        <span style={{ fontSize: '0.6rem', padding: '2px 7px', borderRadius: 20, background: `${rem.color}12`, border: `1px solid ${rem.color}30`, color: rem.color, fontWeight: 600 }}>{rem.stone}</span>
                      </div>
                    </div>
                  ))}

                  {!birthRemedies.length && !analysis?.vedhas.some(v => v.isMalefic) && (
                    <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {tu('noMalefic')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Reading guide — desktop right panel */}
            {!isMobile && (
            <div className="card" style={{ padding: '0.875rem', background: 'rgba(139,124,246,0.04)', border: '1px solid rgba(139,124,246,0.12)' }}>
              <div className="label-caps" style={{ marginBottom: '0.4rem', color: 'var(--accent)', fontSize: '0.58rem' }}>{tu('howToRead')}</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                {tu.rich('howDesktop', howTags)}
              </div>
            </div>
            )}
          </div>
          )}
    </>
  )
}
