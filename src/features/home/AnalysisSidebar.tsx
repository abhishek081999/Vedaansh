'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { RASHI_HI } from '@/i18n/jyotish'
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import type { ChartOutput } from '@/types/astrology'
import { RASHI_SHORT } from '@/types/astrology'
import { ArudhaPanel } from '@/features/home/ArudhaPanel'
import { DashboardAvViewSelect, DashboardSavChart } from '@/features/home/dashboard/DashboardSavChart'
import { VimshottariDashaBlock, YoginiDashaBlock } from '@/features/home/dashboard/DashaBlocks'
import { DashaTree, DashaVisualizer, YogaList, ShadbalaTable, AstroDetailsPanel, NatalPanchangPanel } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'

/** Right column next to the chart: the active tab's analysis (dasha, panchang, yogas, strength…). */
export function AnalysisSidebar({ s, r, chart }: { s: HomeWorkspace; r: DashboardRenderers; chart: ChartOutput }) {
  const { activeTab, userPlan, dashaSystem, setDashaSystem, dashaView, setDashaView, vimshottariTara, setVimshottariTara, vimshottariTribhagi, setVimshottariTribhagi, vimshottariNodes, tw, hiLang, tStr, tVim, dashboardAvView, setDashboardAvView, isMobile, analysisPanelRef, showStrengthSubNav, dashboardAshtakSummary, showSecondaryAnalysisColumn, makeDesktopCardContainerProps, rightDashboardCards } = s
  const { renderDesktopDashboardCard } = r
  return (
    <>
      {!(isMobile && activeTab === 'dashboard') && showSecondaryAnalysisColumn && (
               <div
                 ref={analysisPanelRef}
                 className="sticky-desktop"
                 style={{ 
                 flex: `1 1 420px`, 
                 minWidth: `min(100%, 360px)`,
                 display: 'flex', flexDirection: 'column', 
                 gap: '0.75rem', 
                 order: 2,
                 scrollMarginTop: '0.5rem',
                 scrollMarginBottom: showStrengthSubNav ? '6rem' : undefined,
               }}>
                  {activeTab === 'dashboard' && !isMobile && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {rightDashboardCards.map((cardId) => (
                        <div key={cardId} {...makeDesktopCardContainerProps(cardId)}>
                          {renderDesktopDashboardCard(cardId, chart)}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'dasha' && (
                     <div className="panel fade-up">
                       <div
                         className="panel-header"
                         style={{ flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}
                       >
                         <span>{tw('dashaTimeline')}</span>
                        <div role="tablist" aria-label={tw('dashaView')} style={{ display: 'inline-flex', marginLeft: 'auto', padding: 2, gap: 2, background: 'var(--surface-3)', border: '1px solid var(--border-soft)', borderRadius: 999 }}>
                          {(['graphics', 'table'] as const).map(v => (
                            <button
                              key={v}
                              type="button"
                              role="tab"
                              aria-selected={dashaView === v}
                              onClick={() => setDashaView(v)}
                              style={{
                                height: 22,
                                padding: '0 0.6rem',
                                border: 'none',
                                borderRadius: 999,
                                fontSize: '0.64rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                background: dashaView === v ? 'var(--gold)' : 'transparent',
                                color: dashaView === v ? 'var(--text-on-gold)' : 'var(--text-secondary)',
                              }}
                            >
                              {v === 'graphics' ? tw('graphics') : tw('table')}
                            </button>
                          ))}
                        </div>
                        <select
                          value={dashaSystem}
                          onChange={(e) => setDashaSystem(e.target.value as any)}
                          aria-label={tw('dashaSystem')}
                          style={{
                            height: 26,
                            marginLeft: 'auto',
                            padding: '0 0.45rem',
                            fontSize: '0.64rem',
                            background: 'var(--surface-3)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-soft)',
                            borderRadius: 999,
                            fontFamily: 'var(--font-body)',
                            lineHeight: 1,
                            cursor: 'pointer',
                          }}
                        >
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
                       <div style={{ padding: '0.5rem 0.65rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                         {dashaView === 'graphics' && (() => {
                           const vizNodes = dashaSystem === 'vimshottari' ? vimshottariNodes : chart.dashas[dashaSystem]
                           return vizNodes?.length ? (
                             <DashaVisualizer
                               nodes={vizNodes}
                               birthDate={birthUtcFromMeta(chart.meta)}
                               timezone={chart.meta.timezone}
                               lazyExpand={dashaSystem === 'vimshottari'}
                               tribhagi={dashaSystem === 'vimshottari' && vimshottariTribhagi}
                             />
                           ) : (
                             <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>
                               {tw('computationRequired', { system: tw(`dasha.${dashaSystem}`) })}
                             </div>
                           )
                         })()}
                         {dashaView === 'table' && dashaSystem === 'vimshottari' && (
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
                         )}
                         {dashaView === 'table' && dashaSystem === 'ashtottari' && (chart.dashas.ashtottari?.length ? <DashaTree nodes={chart.dashas.ashtottari} birthDate={new Date(chart.meta.birthDate)} /> : <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'0.75rem', textAlign:'center' }}>{tw('computationRequired', { system: tw('dasha.ashtottari') })}</div>)}
                         {dashaView === 'table' && dashaSystem === 'kalachakra' && (chart.dashas.kalachakra?.length ? <DashaTree nodes={chart.dashas.kalachakra} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} maxDepth={3} /> : <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'0.75rem', textAlign:'center' }}>{tw('computationRequired', { system: tw('dasha.kalachakra') })}</div>)}
                         {dashaView === 'table' && dashaSystem === 'yogini' && (chart.dashas.yogini?.length ? <YoginiDashaBlock nodes={chart.dashas.yogini} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} /> : <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'0.75rem', textAlign:'center' }}>{tw('computationRequired', { system: tw('dasha.yogini') })}</div>)}
                         {dashaView === 'table' && dashaSystem === 'chara' && (chart.dashas.chara?.length ? <DashaTree nodes={chart.dashas.chara} birthDate={new Date(chart.meta.birthDate)} /> : <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'0.75rem', textAlign:'center' }}>{tw('computationRequired', { system: tw('dasha.chara') })}</div>)}
                        {dashaView === 'table' && dashaSystem === 'chara_fe' && (chart.dashas.chara_fe?.length ? <DashaTree nodes={chart.dashas.chara_fe} birthDate={new Date(chart.meta.birthDate)} /> : <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'0.75rem', textAlign:'center' }}>{tw('computationRequired', { system: tw('dasha.chara_fe') })}</div>)}
                        {dashaView === 'table' && dashaSystem === 'mandook' && (chart.dashas.mandook?.length ? <DashaTree nodes={chart.dashas.mandook} birthDate={new Date(chart.meta.birthDate)} /> : <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'0.75rem', textAlign:'center' }}>{tw('computationRequired', { system: tw('dasha.mandook') })}</div>)}
                        {dashaView === 'table' && dashaSystem === 'sthir' && (chart.dashas.sthir?.length ? <DashaTree nodes={chart.dashas.sthir} birthDate={new Date(chart.meta.birthDate)} /> : <div style={{ fontSize:'0.75rem', color:'var(--text-muted)', padding:'0.75rem', textAlign:'center' }}>{tw('computationRequired', { system: tw('dasha.sthir') })}</div>)}
                       </div>
                     </div>
                  )}

                  {activeTab === 'panchang' && (
                     <div className="panel fade-up">
                        <div className="panel-header"><span>{tw('natalPanchang')}</span></div>
                        <div style={{ padding: '0.5rem 0.65rem' }}><NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} /></div>
                     </div>
                  )}

                  {activeTab === 'astro-details' && (
                    <div className="panel fade-up" style={{ flexShrink: 0 }}>
                      <div className="panel-header"><span>{tw('astroDetails')}</span></div>
                      <div style={{ padding: '0.5rem 0.65rem' }}><AstroDetailsPanel chart={chart} /></div>
                    </div>
                  )}

                  {activeTab === 'yogas' && (
                     <div className="panel fade-up">
                        <div className="panel-header"><span>{tw('grahaYogas')}</span></div>
                        <div style={{ padding: '0.5rem 0.65rem' }}>
                          {chart.yogas ? <YogaList yogas={chart.yogas} /> : <p style={{ color: 'var(--text-muted)', fontStyle: 'normal', fontSize: '0.78rem', margin: 0 }}>{tw('recalcYogas')}</p>}
                        </div>
                     </div>
                  )}

                  {activeTab === 'arudhas' && (
                     <div className="panel fade-up">
                        <div className="panel-header"><span>{tw('bhavaArudhas')}</span></div>
                        <div style={{ padding: '0.5rem 0.65rem' }}><ArudhaPanel arudhas={chart.arudhas} arudhasBphs={chart.arudhasBphs} /></div>
                     </div>
                  )}

                  {activeTab === 'ashtakavarga' && (
                    <div className="panel fade-up">
                      <div className="panel-header">
                        <span>{dashboardAshtakSummary?.title ?? 'Ashtakavarga'}</span>
                        {chart.ashtakavarga ? (
                          <DashboardAvViewSelect value={dashboardAvView} onChange={setDashboardAvView} />
                        ) : null}
                      </div>
                      <div style={{ padding: '0.5rem 0.65rem' }}>
                        {!chart.ashtakavarga ? (
                          <p style={{ color: 'var(--text-muted)', fontStyle: 'normal', margin: 0, fontSize: '0.78rem' }}>{tw('recalcAshtakavarga')}</p>
                        ) : dashboardAshtakSummary ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center', minWidth: 0, width: '100%' }}>
                            <div style={{ width: '100%', maxWidth: 280, minWidth: 0 }}>
                              <DashboardSavChart
                                sav={dashboardAshtakSummary.values}
                                ascRashi={chart.lagnas.ascRashi ?? 1}
                                size={280}
                                mode={dashboardAshtakSummary.mode}
                              />
                            </div>
                            <div style={{ width: '100%', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.35rem' }}>
                              <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-sm)', padding: '0.35rem 0.45rem' }}>
                                <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{dashboardAshtakSummary.totalLabel}</div>
                                <div style={{ fontSize: '0.9rem', color: 'var(--text-gold)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                                  {dashboardAshtakSummary.total}
                                  <span style={{ marginLeft: 4, fontSize: '0.58rem', fontWeight: 600, color: 'var(--text-muted)' }}>{tStr('perSign', { n: dashboardAshtakSummary.avg })}</span>
                                </div>
                              </div>
                              <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-sm)', padding: '0.35rem 0.45rem' }}>
                                <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{tw('strongSign')}</div>
                                <div style={{ fontSize: '0.9rem', color: 'var(--teal)', fontWeight: 600 }}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.highest.sign] : RASHI_SHORT[dashboardAshtakSummary.highest.sign]}
                                  <span style={{ marginLeft: 4, fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600 }}>({dashboardAshtakSummary.highest.val})</span>
                                </div>
                              </div>
                              <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-sm)', padding: '0.35rem 0.45rem', gridColumn: '1 / -1' }}>
                                <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{tw('weakSign')}</div>
                                <div style={{ fontSize: '0.9rem', color: 'var(--rose)', fontWeight: 600 }}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.lowest.sign] : RASHI_SHORT[dashboardAshtakSummary.lowest.sign]}
                                  <span style={{ marginLeft: 4, fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600 }}>({dashboardAshtakSummary.lowest.val})</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )}

                  {activeTab === 'shadbala' && (
                    <div className="panel fade-up">
                      <div className="panel-header"><span>{tw('shadbala')}</span></div>
                      <div style={{ padding: '0.5rem 0.65rem' }}>
                        {chart.shadbala
                          ? <ShadbalaTable
                              shadbala={chart.shadbala}
                              hideDetails={true}
                              preferClassicCharts={true}
                              variant="widget"
                              dashaNodes={vimshottariNodes}
                              grahas={chart.grahas}
                              ascRashi={chart.lagnas.ascRashi}
                            />
                          : <p style={{ color: 'var(--text-muted)', fontStyle: 'normal', margin: 0, fontSize: '0.78rem' }}>{tw('shadbalaNA')}</p>}
                      </div>
                    </div>
                  )}

                   {activeTab === 'bhava-bala' && (
                    <div className="panel fade-up">
                      <div className="panel-header"><span>{tw('bhavaBala')}</span></div>
                      <div style={{ padding: '0.5rem 0.65rem' }}>
                        {chart.bhavaBala ? (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--teal)' }}>{chart.bhavaBala.houses[chart.bhavaBala.strongestHouse].totalRupa.toFixed(1)} R</div>
                              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{tStr('strongestHouse', { n: chart.bhavaBala.strongestHouse })}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--rose)' }}>{chart.bhavaBala.houses[chart.bhavaBala.weakestHouse].totalRupa.toFixed(1)} R</div>
                              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{tStr('weakestHouse', { n: chart.bhavaBala.weakestHouse })}</div>
                            </div>
                          </div>
                        ) : <p style={{ color: 'var(--text-muted)', fontStyle: 'normal', margin: 0, fontSize: '0.78rem' }}>{tw('bhavaBalaNA')}</p>}
                      </div>
                    </div>
                  )}

                  {activeTab === 'vimsopaka' && (
                    <div className="panel fade-up">
                      <div className="panel-header"><span>{tVim('tab')}</span></div>
                      <div style={{ padding: '0.5rem 0.65rem' }}>
                        {chart.vimsopaka ? (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div>
                              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-gold)' }}>{chart.vimsopaka.planets[chart.vimsopaka.strongest]?.shodasvarga.toFixed(1)}</div>
                              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{tVim('strongest')}: {chart.vimsopaka.strongest}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--rose)' }}>{chart.vimsopaka.planets[chart.vimsopaka.weakest]?.shodasvarga.toFixed(1)}</div>
                              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>{tVim('weakest')}: {chart.vimsopaka.weakest}</div>
                            </div>
                          </div>
                        ) : <p style={{ color: 'var(--text-muted)', fontStyle: 'normal', margin: 0, fontSize: '0.78rem' }}>{tw('vimsopakaNA')}</p>}
                      </div>
                    </div>
                  )}
                </div>
               )}
    </>
  )
}
