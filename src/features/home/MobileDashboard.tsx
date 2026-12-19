'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import { getCurrentMahaDashaLord } from '@/features/home/MajorKundaliStrip'
import type { ChartOutput } from '@/types/astrology'
import { VimshottariDashaBlock, YoginiDashaBlock } from '@/features/home/dashboard/DashaBlocks'
import { PanelShell } from '@/components/ui/patterns'
import { ComingUpCard } from '@/features/dashboard/ComingUpCard'
import { InterpretationHighlightsCard } from '@/features/dashboard/InterpretationHighlightsCard'
import { JaiminiSnapshotCard } from '@/features/dashboard/JaiminiSnapshotCard'
import { VarshaphalSnapshotCard } from '@/features/dashboard/VarshaphalSnapshotCard'
import { QuickActionsCard } from '@/features/dashboard/QuickActionsCard'
import { WorkspaceNotesCard } from './WorkspaceNotesCard'
import { DashaTree, YoginiInterpretationPanel, DashaInterpretationTeaserFromChart, PersonalDayCard, GrahaTable, AshtakavargaGrid, YogaList, ShadbalaTable, BhavaBalaTable, VimsopakaBalaPanel, ActiveHousesCard, DoshaSnapshotCard, RemediesCard, DivisionalSnapshotCard, LifeHighlightsCard, BspAheadCard, TodayPanchangCard, TransitSnapshotCard, TodayBriefCard, AstroDetailsPanel, NatalPanchangPanel } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'

/** Phone dashboard: category tabs and their cards under the chart. */
export function MobileDashboard({ s, r, chart }: { s: HomeWorkspace; r: DashboardRenderers; chart: ChartOutput }) {
  const { activeTab, setActiveTab, userPlan, transitGrahas, dashaSystem, setDashaSystem, vimshottariTara, setVimshottariTara, vimshottariTribhagi, setVimshottariTribhagi, vimshottariNodes, router, tw, tTab, todayPanchang, expandGraha, setExpandGraha, desktopDashboardCardOrder, isMobile, mobileDashTab, mobileStrengthTab, mobileDashContentRef, status, savedChartId, saving, handleSave } = s
  const { renderDesktopDashboardCard } = r
  return (
    <>
      {activeTab === 'dashboard' && isMobile && (
                    <div
                      ref={mobileDashContentRef}
                      className="fade-up"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                        // Room for the bottom bar comes from the workspace shell (HomeClient),
                        // so the cards below this column follow without an empty band.
                        scrollMarginTop: '0.5rem',
                        scrollMarginBottom: mobileDashTab === 'strengths' ? '9rem' : '5.5rem',
                      }}
                    >

                      {/* ── Tab content ── */}
                      {mobileDashTab === 'overview' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {desktopDashboardCardOrder.map((cardId) => (
                            <div key={cardId}>
                              {renderDesktopDashboardCard(cardId, chart)}
                            </div>
                          ))}
                        </div>
                      )}

                      {mobileDashTab === 'astro' && (
                        <PanelShell title={tw('astroDetails')} padding="sm">
                          <AstroDetailsPanel chart={chart} />
                        </PanelShell>
                      )}

                      {mobileDashTab === 'planetary' && (
                        <div className="panel">
                          <div className="panel-header">
                            <span>{tw('planetaryDetails')}</span>
                            <button className="btn btn-ghost btn-sm" style={{ fontSize: 'var(--text-xs)', padding: '0.2rem 0.45rem', fontFamily: 'var(--font-body)' }} onClick={() => setExpandGraha(!expandGraha)}>
                              {expandGraha ? tTab('less') : tTab('more')}
                            </button>
                          </div>
                          <div style={{ padding: '0.4rem 0' }}>
                            <GrahaTable
                              grahas={chart.grahas} vargas={chart.vargas} vargaLagnas={chart.vargaLagnas}
                              lagnas={chart.lagnas} upagrahas={chart.upagrahas}
                              arudhas={chart.arudhas} limited={!expandGraha}
                            />
                          </div>
                        </div>
                      )}

                      {mobileDashTab === 'dashas' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {dashaSystem === 'vimshottari' && vimshottariNodes?.length > 0 && (
                            <DashaInterpretationTeaserFromChart
                              chart={chart}
                              nodes={vimshottariNodes}
                              onOpenFull={() => setActiveTab('dasha-interpretation')}
                            />
                          )}
                          {dashaSystem === 'yogini' && (chart.dashas.yogini?.length ?? 0) > 0 && (
                            <div className="panel">
                              <div className="panel-header">
                                <span>{tw('yoginiInterpretation')}</span>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{ fontSize: 'var(--text-3xs)', padding: '0.15rem 0.45rem' }}
                                  onClick={() => setActiveTab('dasha-interpretation')}
                                >
                                  Full →
                                </button>
                              </div>
                              <div style={{ padding: '0.4rem 0.55rem' }}>
                                <YoginiInterpretationPanel nodes={chart.dashas.yogini!} />
                              </div>
                            </div>
                          )}
                          <div className="panel">
                            <div className="panel-header">
                              <span>{tw('dashaTimeline')}</span>
                              <select value={dashaSystem} onChange={(e) => setDashaSystem(e.target.value as any)}
                                style={{ padding: '0.15rem 0.35rem', fontSize: 'var(--text-3xs)', background: 'var(--surface-3)', color: 'var(--text-primary)', border: '1px solid var(--border-soft)', borderRadius: '3px', fontFamily: 'inherit' }}>
                                <option value="vimshottari">{tw('dasha.vimshottari')}</option>
                                <option value="yogini">{tw('dasha.yogini')}</option>
                                <option value="chara">{tw('dasha.chara')}</option>
                                <option value="chara_fe">{tw('dasha.chara_fe')}</option>
                                <option value="mandook">{tw('dasha.mandook')}</option>
                                <option value="sthir">{tw('dasha.sthir')}</option>
                                <option value="ashtottari">{tw('dasha.ashtottari')}</option>
                                <option value="kalachakra">{tw('dasha.kalachakra')}</option>
                              </select>
                            </div>
                            <div style={{ padding: '0.4rem 0.55rem' }}>
                              {(() => {
                                if (dashaSystem === 'vimshottari') {
                                  return (
                                    <VimshottariDashaBlock
                                      nodes={vimshottariNodes}
                                      birthDate={birthUtcFromMeta(chart.meta)}
                                      timezone={chart.meta.timezone}
                                      tara={vimshottariTara}
                                      tribhagi={vimshottariTribhagi}
                                      userPlan={userPlan}
                                      onTara={setVimshottariTara}
                                      onTribhagi={setVimshottariTribhagi}
                                    />
                                  )
                                }
                                if (dashaSystem === 'yogini') {
                                  const yoginiNodes = chart.dashas.yogini ?? []
                                  if (!yoginiNodes.length) return <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>{tw('dataUnavailable')}</p>
                                  return (
                                    <YoginiDashaBlock
                                      nodes={yoginiNodes}
                                      birthDate={birthUtcFromMeta(chart.meta)}
                                      timezone={chart.meta.timezone}
                                    />
                                  )
                                }
                                const nodes = chart.dashas[dashaSystem] ?? []
                                if (!nodes?.length) return <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>{tw('dataUnavailable')}</p>
                                if (dashaSystem === 'kalachakra') {
                                  return <DashaTree nodes={nodes} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} maxDepth={3} />
                                }
                                return <DashaTree nodes={nodes} birthDate={new Date(chart.meta.birthDate)} />
                              })()}
                            </div>
                          </div>
                        </div>
                      )}

                      {mobileDashTab === 'today' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <TodayBriefCard chart={chart} />
                          <ComingUpCard
                            chart={chart}
                            dashaNodes={vimshottariNodes}
                            onOpenDasha={() => setActiveTab('dasha')}
                            onOpenPath={(path) => router.push(path)}
                          />
                          <QuickActionsCard onOpenPath={(path) => router.push(path)} />
                          <div className="panel">
                            <div className="panel-header"><span>{tw('cosmicWeather')}</span></div>
                            <div style={{ padding: '0.4rem 0.55rem' }}>
                              <PersonalDayCard
                                birthMoonNakIdx={chart.panchang.nakshatra.index}
                                birthMoonName={chart.panchang.nakshatra.name}
                                latitude={chart.meta.latitude} longitude={chart.meta.longitude}
                                timezone={chart.meta.timezone} todayPanchang={todayPanchang}
                                birthDate={chart.meta.birthDate}
                                userPlan={userPlan}
                              />
                            </div>
                          </div>
                          <div className="panel">
                            <div className="panel-header"><span>{tw('activeHouses')}</span></div>
                            <div style={{ padding: '0.4rem 0.55rem' }}>
                              <ActiveHousesCard chart={chart} transitMoonLon={todayPanchang?.moonLongitudeSidereal} />
                            </div>
                          </div>
                          <DashaInterpretationTeaserFromChart
                            chart={chart}
                            nodes={vimshottariNodes}
                            onOpenFull={() => setActiveTab('dasha-interpretation')}
                          />
                          <TodayPanchangCard panchang={todayPanchang} timezone={chart.meta.timezone} />
                          <TransitSnapshotCard chart={chart} onOpen={() => router.push('/transit/roadmap')} />
                        </div>
                      )}

                      {mobileDashTab === 'panchang' && (
                        <div className="panel">
                          <div className="panel-header"><span>{tw('natalPanchang')}</span></div>
                          <div style={{ padding: '0.4rem 0.55rem' }}><NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} /></div>
                        </div>
                      )}

                      {mobileDashTab === 'strengths' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <div className="panel">
                            <div style={{ padding: '0.4rem 0.55rem' }}>
                              {mobileStrengthTab === 'shadbala' && (
                                chart.shadbala ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    <ShadbalaTable
                                      shadbala={chart.shadbala}
                                      dashaNodes={vimshottariNodes}
                                      grahas={chart.grahas}
                                      ascRashi={chart.lagnas.ascRashi}
                                    />
                                  </div>
                                ) : <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>{tw('unavailable')}</p>
                              )}
                              {mobileStrengthTab === 'bhava' && (
                                chart.bhavaBala ? <BhavaBalaTable bhavaBala={chart.bhavaBala} chart={chart} />
                                  : <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>{tw('unavailable')}</p>
                              )}
                              {mobileStrengthTab === 'vimsopaka' && (
                                chart.vimsopaka ? <VimsopakaBalaPanel vimsopaka={chart.vimsopaka} userPlan={userPlan} />
                                  : <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>{tw('unavailable')}</p>
                              )}
                              {mobileStrengthTab === 'ashtakavarga' && (
                                chart.ashtakavarga
                                  ? <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}><AshtakavargaGrid userPlan={userPlan} ashtakavarga={chart.ashtakavarga} ascRashi={chart.lagnas.ascRashi ?? 1} transitGrahas={transitGrahas ?? chart.grahas} ayanamsha={chart.meta.settings.ayanamsha} grahas={chart.grahas} janmaNakshatraIndex={chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex} dashaLord={getCurrentMahaDashaLord(chart) ?? undefined} /></div>
                                  : <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>{tw('unavailable')}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {mobileDashTab === 'yogas' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <div className="panel">
                            <div className="panel-header"><span>{tw('grahaYogas')}</span></div>
                            <div style={{ padding: '0.4rem 0.55rem' }}>
                              {chart.yogas ? <YogaList yogas={chart.yogas} chart={chart} /> : <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)', margin: 0 }}>{tw('unavailable')}</p>}
                            </div>
                          </div>
                          <DoshaSnapshotCard chart={chart} onOpenDosha={() => router.push('/dosha')} />
                        </div>
                      )}

                      {mobileDashTab === 'insights' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <InterpretationHighlightsCard chart={chart} userPlan={userPlan} onOpenHub={() => setActiveTab('interpretation')} />
                          <DivisionalSnapshotCard chart={chart} />
                          <JaiminiSnapshotCard chart={chart} onOpen={() => router.push('/jaimini')} />
                          <VarshaphalSnapshotCard chart={chart} onOpen={() => setActiveTab('varshaphal')} />
                          <LifeHighlightsCard
                            chart={chart}
                            userPlan={userPlan}
                            onOpenRelationship={() => router.push('/relationship')}
                            onOpenCareer={() => router.push('/career')}
                          />
                          <BspAheadCard chart={chart} onOpen={() => router.push('/nadi')} />
                          <RemediesCard chart={chart} />
                          <WorkspaceNotesCard
                            signedIn={status === 'authenticated'}
                            savedChartId={savedChartId}
                            saving={saving}
                            onSave={() => { void handleSave('regular') }}
                          />
                        </div>
                      )}

                    </div>
                  )}
    </>
  )
}
