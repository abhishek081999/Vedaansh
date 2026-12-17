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
import { cn } from '@/lib/ui/cn'
import css from './AnalysisSidebar.module.css'

/** Right column next to the chart: the active tab's analysis (dasha, panchang, yogas, strength…). */
export function AnalysisSidebar({ s, r, chart }: { s: HomeWorkspace; r: DashboardRenderers; chart: ChartOutput }) {
  const { activeTab, userPlan, dashaSystem, setDashaSystem, dashaView, setDashaView, vimshottariTara, setVimshottariTara, vimshottariTribhagi, setVimshottariTribhagi, vimshottariNodes, tw, hiLang, tStr, tVim, dashboardAvView, setDashboardAvView, isMobile, analysisPanelRef, showStrengthSubNav, dashboardAshtakSummary, showSecondaryAnalysisColumn, makeDesktopCardContainerProps, rightDashboardCards } = s
  const { renderDesktopDashboardCard } = r
  return (
    <>
      {!(isMobile && activeTab === 'dashboard') && showSecondaryAnalysisColumn && (
               <div
                 ref={analysisPanelRef}
                 className={cn('sticky-desktop', css.column, showStrengthSubNav && css.subNav)}>
                  {activeTab === 'dashboard' && !isMobile && (
                    <div className={css.cards}>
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
                         className={cn('panel-header', css.header)}
                       >
                         <span>{tw('dashaTimeline')}</span>
                        <div role="tablist" aria-label={tw('dashaView')} className={css.views}>
                          {(['graphics', 'table'] as const).map(v => (
                            <button
                              key={v}
                              type="button"
                              role="tab"
                              aria-selected={dashaView === v}
                              onClick={() => setDashaView(v)}
                              className={cn(css.view, dashaView === v && css.viewOn)}
                            >
                              {v === 'graphics' ? tw('graphics') : tw('table')}
                            </button>
                          ))}
                        </div>
                        <select
                          value={dashaSystem}
                          onChange={(e) => setDashaSystem(e.target.value as any)}
                          aria-label={tw('dashaSystem')}
                          className={css.select}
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
                       <div className={cn(css.body, css.dashaBody)}>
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
                             <div className={css.note}>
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
                         {dashaView === 'table' && dashaSystem === 'ashtottari' && (chart.dashas.ashtottari?.length ? <DashaTree nodes={chart.dashas.ashtottari} birthDate={new Date(chart.meta.birthDate)} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.ashtottari') })}</div>)}
                         {dashaView === 'table' && dashaSystem === 'kalachakra' && (chart.dashas.kalachakra?.length ? <DashaTree nodes={chart.dashas.kalachakra} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} maxDepth={3} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.kalachakra') })}</div>)}
                         {dashaView === 'table' && dashaSystem === 'yogini' && (chart.dashas.yogini?.length ? <YoginiDashaBlock nodes={chart.dashas.yogini} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.yogini') })}</div>)}
                         {dashaView === 'table' && dashaSystem === 'chara' && (chart.dashas.chara?.length ? <DashaTree nodes={chart.dashas.chara} birthDate={new Date(chart.meta.birthDate)} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.chara') })}</div>)}
                        {dashaView === 'table' && dashaSystem === 'chara_fe' && (chart.dashas.chara_fe?.length ? <DashaTree nodes={chart.dashas.chara_fe} birthDate={new Date(chart.meta.birthDate)} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.chara_fe') })}</div>)}
                        {dashaView === 'table' && dashaSystem === 'mandook' && (chart.dashas.mandook?.length ? <DashaTree nodes={chart.dashas.mandook} birthDate={new Date(chart.meta.birthDate)} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.mandook') })}</div>)}
                        {dashaView === 'table' && dashaSystem === 'sthir' && (chart.dashas.sthir?.length ? <DashaTree nodes={chart.dashas.sthir} birthDate={new Date(chart.meta.birthDate)} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.sthir') })}</div>)}
                       </div>
                     </div>
                  )}

                  {activeTab === 'panchang' && (
                     <div className="panel fade-up">
                        <div className="panel-header"><span>{tw('natalPanchang')}</span></div>
                        <div className={css.body}><NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} /></div>
                     </div>
                  )}

                  {activeTab === 'astro-details' && (
                    <div className={cn('panel fade-up', css.panel, css.noShrink)}>
                      <div className="panel-header"><span>{tw('astroDetails')}</span></div>
                      <div className={css.body}><AstroDetailsPanel chart={chart} /></div>
                    </div>
                  )}

                  {activeTab === 'yogas' && (
                     <div className="panel fade-up">
                        <div className="panel-header"><span>{tw('grahaYogas')}</span></div>
                        <div className={css.body}>
                          {chart.yogas ? <YogaList yogas={chart.yogas} chart={chart} /> : <p className={css.empty}>{tw('recalcYogas')}</p>}
                        </div>
                     </div>
                  )}

                  {activeTab === 'arudhas' && (
                     <div className="panel fade-up">
                        <div className="panel-header"><span>{tw('bhavaArudhas')}</span></div>
                        <div className={css.body}><ArudhaPanel arudhas={chart.arudhas} arudhasBphs={chart.arudhasBphs} /></div>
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
                      <div className={css.body}>
                        {!chart.ashtakavarga ? (
                          <p className={css.empty}>{tw('recalcAshtakavarga')}</p>
                        ) : dashboardAshtakSummary ? (
                          <div className={css.av}>
                            <div className={css.avChart}>
                              <DashboardSavChart
                                sav={dashboardAshtakSummary.values}
                                ascRashi={chart.lagnas.ascRashi ?? 1}
                                size={280}
                                mode={dashboardAshtakSummary.mode}
                              />
                            </div>
                            <div className={css.stats}>
                              <div className={css.stat}>
                                <div className={css.statLabel}>{dashboardAshtakSummary.totalLabel}</div>
                                <div className={cn(css.statValue, css.gold, css.mono)}>
                                  {dashboardAshtakSummary.total}
                                  <span className={cn(css.statSub, css.statSubSmall)}>{tStr('perSign', { n: dashboardAshtakSummary.avg })}</span>
                                </div>
                              </div>
                              <div className={css.stat}>
                                <div className={css.statLabel}>{tw('strongSign')}</div>
                                <div className={cn(css.statValue, css.teal)}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.highest.sign] : RASHI_SHORT[dashboardAshtakSummary.highest.sign]}
                                  <span className={css.statSub}>({dashboardAshtakSummary.highest.val})</span>
                                </div>
                              </div>
                              <div className={cn(css.stat, css.statWide)}>
                                <div className={css.statLabel}>{tw('weakSign')}</div>
                                <div className={cn(css.statValue, css.rose)}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.lowest.sign] : RASHI_SHORT[dashboardAshtakSummary.lowest.sign]}
                                  <span className={css.statSub}>({dashboardAshtakSummary.lowest.val})</span>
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
                      <div className={css.body}>
                        {chart.shadbala
                          ? <ShadbalaTable
                              shadbala={chart.shadbala}
                              hideDetails={true}
                              variant="widget"
                              dashaNodes={vimshottariNodes}
                              grahas={chart.grahas}
                              ascRashi={chart.lagnas.ascRashi}
                            />
                          : <p className={css.empty}>{tw('shadbalaNA')}</p>}
                      </div>
                    </div>
                  )}

                   {activeTab === 'bhava-bala' && (
                    <div className="panel fade-up">
                      <div className="panel-header"><span>{tw('bhavaBala')}</span></div>
                      <div className={css.body}>
                        {chart.bhavaBala ? (
                          <div className={css.split}>
                            <div>
                              <div className={cn(css.big, css.teal)}>{chart.bhavaBala.houses[chart.bhavaBala.strongestHouse].totalRupa.toFixed(1)} R</div>
                              <div className={css.small}>{tStr('strongestHouse', { n: chart.bhavaBala.strongestHouse })}</div>
                            </div>
                            <div className={css.right}>
                              <div className={cn(css.big, css.rose)}>{chart.bhavaBala.houses[chart.bhavaBala.weakestHouse].totalRupa.toFixed(1)} R</div>
                              <div className={css.small}>{tStr('weakestHouse', { n: chart.bhavaBala.weakestHouse })}</div>
                            </div>
                          </div>
                        ) : <p className={css.empty}>{tw('bhavaBalaNA')}</p>}
                      </div>
                    </div>
                  )}

                  {activeTab === 'vimsopaka' && (
                    <div className="panel fade-up">
                      <div className="panel-header"><span>{tVim('tab')}</span></div>
                      <div className={css.body}>
                        {chart.vimsopaka ? (
                          <div className={css.split}>
                            <div>
                              <div className={cn(css.big, css.gold)}>{chart.vimsopaka.planets[chart.vimsopaka.strongest]?.shodasvarga.toFixed(1)}</div>
                              <div className={css.small}>{tVim('strongest')}: {chart.vimsopaka.strongest}</div>
                            </div>
                            <div className={css.right}>
                              <div className={cn(css.big, css.rose)}>{chart.vimsopaka.planets[chart.vimsopaka.weakest]?.shodasvarga.toFixed(1)}</div>
                              <div className={css.small}>{tVim('weakest')}: {chart.vimsopaka.weakest}</div>
                            </div>
                          </div>
                        ) : <p className={css.empty}>{tw('vimsopakaNA')}</p>}
                      </div>
                    </div>
                  )}
                </div>
               )}
    </>
  )
}
