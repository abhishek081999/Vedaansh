'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import type { ChartOutput } from '@/types/astrology'
import { VimshottariDashaBlock, YoginiDashaBlock, KalachakraReading } from '@/features/home/dashboard/DashaBlocks'
import { DashaTree, YoginiInterpretationPanel, VimshottariInterpretationPanel } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'

/** The Dasha interpretation tab beside the chart. */
export function DashaInterpretationTab({ s, chart }: { s: HomeWorkspace; r: DashboardRenderers; chart: ChartOutput }) {
  const { activeTab, userPlan, dashaSystem, setDashaSystem, vimshottariTara, setVimshottariTara, vimshottariTribhagi, setVimshottariTribhagi, vimshottariNodes, tw, savedChartId, analysisPanelRef } = s
  return (
    <>
      {activeTab === 'dasha-interpretation' && (
                    <div className="panel fade-up" ref={analysisPanelRef}>
                      <div
                        className="panel-header"
                        style={{ flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}
                      >
                        <span>{tw('dashaInterpretation')}</span>
                        <select
                          value={dashaSystem === 'yogini' || dashaSystem === 'kalachakra' ? dashaSystem : 'vimshottari'}
                          onChange={(e) => setDashaSystem(e.target.value as 'vimshottari' | 'yogini' | 'kalachakra')}
                          aria-label={tw('interpDashaSystem')}
                          style={{
                            height: 26,
                            marginLeft: 0,
                            padding: '0 0.45rem',
                            fontSize: 'var(--text-3xs)',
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
                          <option value="kalachakra">{tw('dasha.kalachakra')}</option>
                        </select>
                      </div>
                      <div style={{ padding: '0.5rem 0.65rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {dashaSystem === 'kalachakra' ? (
                          chart.dashas.kalachakra?.length ? (
                            <>
                              <KalachakraReading chart={chart} nodes={chart.dashas.kalachakra} />
                              <DashaTree nodes={chart.dashas.kalachakra} birthDate={birthUtcFromMeta(chart.meta)} timezone={chart.meta.timezone} maxDepth={3} />
                            </>
                          ) : (
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>
                              Kalachakra computation required.
                            </div>
                          )
                        ) : dashaSystem === 'yogini' ? (
                          chart.dashas.yogini?.length ? (
                            <>
                              <YoginiDashaBlock
                                nodes={chart.dashas.yogini}
                                birthDate={birthUtcFromMeta(chart.meta)}
                                timezone={chart.meta.timezone}
                              />
                              <YoginiInterpretationPanel nodes={chart.dashas.yogini} />
                            </>
                          ) : (
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>
                              Yogini computation required.
                            </div>
                          )
                        ) : (
                          <>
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
                            <VimshottariInterpretationPanel
                              nodes={vimshottariNodes}
                              grahas={chart.grahas}
                              ascRashi={chart.lagnas.ascRashi}
                              shadbala={chart.shadbala}
                              ashtakavarga={chart.ashtakavarga}
                              navamshaGrahas={chart.vargas?.D9}
                              userPlan={userPlan}
                              chartId={savedChartId}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  )}
    </>
  )
}
