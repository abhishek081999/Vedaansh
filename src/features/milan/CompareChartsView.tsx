'use client'
// Region of the compare page. Reads what it needs from useComparePage().
import { VargaSwitcher, DashaTree, AshtakavargaGrid, NatalPanchangPanel, signOf, signDiff, rn, GRAHA_ORDER, GRAHA_SYM, ChartTool } from './compareShared'
import type { ComparePageState } from './useComparePage'

/** Charts view tools: compatibility, charts, overlay, planets, ashtakavarga, dasha, panchang. */
export function CompareChartsView({ s, chartA, chartB }: { s: ComparePageState; chartA: NonNullable<ComparePageState['chartA']>; chartB: NonNullable<ComparePageState['chartB']>; ashtakootScore: NonNullable<ComparePageState['ashtakootScore']>; verdict: NonNullable<ComparePageState['verdict']> }) {
  const { t, hi, userPlan, view, chartTool, setChartTool, items } = s
  return (
    <>
      {view === 'charts' && (
              <div className="no-print" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {([
                  ['charts', t('chartTools.sideBySide')],
                  ['overlay', t('chartTools.overlay')],
                  ['planets', t('chartTools.positions')],
                  ['dasha', t('chartTools.dasha')],
                  ['panchang', t('chartTools.panchang')],
                  ['ashtakavarga', t('chartTools.ashtakavarga')],
                  ['compat', t('chartTools.auraAffinity')],
                ] as [ChartTool, string][]).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setChartTool(id)}
                    style={{
                      padding: '0.4rem 0.75rem',
                      borderRadius: 'var(--r-sm)',
                      border: `1px solid ${chartTool === id ? 'var(--text-gold)' : 'var(--border)'}`,
                      background: chartTool === id ? 'var(--surface-3)' : 'var(--surface-1)',
                      color: chartTool === id ? 'var(--text-gold)' : 'var(--text-muted)',
                      fontWeight: chartTool === id ? 700 : 500,
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {view === 'charts' && chartTool === 'compat' && (
              <div className="card fade-up" style={{ padding: '2rem' }}>
                <h3 className="label-caps" style={{ marginBottom: '1.5rem' }}>{t('charts.auraTitle')}</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1rem' }}>
                  {items.map((item, i) => (
                    <div key={i} style={{ 
                      padding: '1.25rem', 
                      background: item.level === 'good' ? 'rgba(78,205,196,0.05)' : item.level === 'bad' ? 'rgba(224,123,142,0.05)' : 'var(--surface-2)',
                      border: `1px solid ${item.level === 'good' ? 'rgba(78,205,196,0.2)' : item.level === 'bad' ? 'rgba(224,123,142,0.2)' : 'var(--border)'}`,
                      borderRadius: 'var(--r-md)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem'
                    }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%', background: 'var(--surface-3)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.65rem', fontWeight: 600, letterSpacing: 0,
                        color: item.level === 'good' ? 'var(--teal)' : item.level === 'bad' ? 'var(--rose)' : 'var(--text-gold)',
                      }}>
                        {item.level === 'good' ? t('charts.levelGood') : item.level === 'bad' ? t('charts.levelCare') : t('charts.levelMix')}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.label}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.reason}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Charts View */}
            {view === 'charts' && chartTool === 'charts' && (
              <div className="fade-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: '2rem' }}>
                <div>
                   <h3 style={{ textAlign: 'center', marginBottom: '1rem', color: 'var(--text-gold)', fontWeight: 600 }}>{chartA.meta.name}</h3>
                   <VargaSwitcher vargas={chartA.vargas} vargaLagnas={chartA.vargaLagnas ?? {}} ascRashi={chartA.lagnas.ascRashi} lagnas={chartA.lagnas} arudhas={chartA.arudhas} userPlan={userPlan} direction="column" />
                </div>
                <div>
                   <h3 style={{ textAlign: 'center', marginBottom: '1rem', color: 'var(--accent)', fontWeight: 600 }}>{chartB.meta.name}</h3>
                   <VargaSwitcher vargas={chartB.vargas} vargaLagnas={chartB.vargaLagnas ?? {}} ascRashi={chartB.lagnas.ascRashi} lagnas={chartB.lagnas} arudhas={chartB.arudhas} userPlan={userPlan} direction="column" />
                </div>
              </div>
            )}

            {/* Overlay */}
            {view === 'charts' && chartTool === 'overlay' && (
               <div className="fade-up card" style={{ padding: '2rem' }}>
                  <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                     <h3 style={{ margin: 0 }}>{t('charts.overlayTitle')}</h3>
                     <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{t('charts.overlayHint')}</p>
                  </div>
                  <VargaSwitcher 
                    vargas={chartA.vargas} 
                    vargaLagnas={chartA.vargaLagnas ?? {}} 
                    ascRashi={chartA.lagnas.ascRashi} 
                    lagnas={chartA.lagnas} 
                    arudhas={chartA.arudhas} 
                    userPlan={userPlan} 
                    comparisonGrahas={chartB.grahas} 
                  />
               </div>
            )}

            {/* Planets Table */}
            {view === 'charts' && chartTool === 'planets' && (
              <div className="card fade-up" style={{ padding: '1.5rem', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                   <thead>
                      <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                         <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{t('charts.planetCol')}</th>
                         <th style={{ padding: '1rem', color: 'var(--text-gold)' }}>{chartA.meta.name.toUpperCase()}</th>
                         <th style={{ padding: '1rem', color: 'var(--accent)' }}>{chartB.meta.name.toUpperCase()}</th>
                         <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>{t('charts.relationCol')}</th>
                      </tr>
                   </thead>
                   <tbody>
                      {GRAHA_ORDER.map(id => {
                        const gA = chartA.grahas.find(g => g.id === id)
                        const gB = chartB.grahas.find(g => g.id === id)
                        if (!gA || !gB) return null;
                        const sA = signOf(gA.totalDegree)
                        const sB = signOf(gB.totalDegree)
                        const diff = signDiff(sA, sB)
                        return (
                          <tr key={id} style={{ borderBottom: '1px solid var(--border-soft)' }}>
                             <td style={{ padding: '1rem', fontWeight: 600 }}>{GRAHA_SYM[id]} {id}</td>
                             <td style={{ padding: '1rem' }}>{rn(sA, hi)} {gA.totalDegree.toFixed(1)}°</td>
                             <td style={{ padding: '1rem' }}>{rn(sB, hi)} {gB.totalDegree.toFixed(1)}°</td>
                             <td style={{ padding: '1rem' }}>
                                <span style={{ fontSize: '0.75rem', background: 'var(--surface-3)', padding: '2px 8px', borderRadius: 12 }}>{diff}/{(14-diff)%12 || 12} {t('charts.axis')}</span>
                             </td>
                          </tr>
                        )
                      })}
                   </tbody>
                </table>
              </div>
            )}

            {/* Other detailed views */}
            {view === 'charts' && chartTool === 'ashtakavarga' && chartA.ashtakavarga && chartB.ashtakavarga && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: '1.25rem' }}>
                {[chartA, chartB].map((chart, i) => (
                  <div key={i} className="card" style={{ padding: '0.85rem' }}>
                    <div style={{ textAlign: 'center', fontWeight: 600, color: i === 0 ? 'var(--text-gold)' : 'var(--accent)', marginBottom: '0.75rem' }}>
                      {chart.meta.name} — {t('charts.sav')} {chart.ashtakavarga!.savTotal}
                    </div>
                    <AshtakavargaGrid
                      userPlan={userPlan}
                      ashtakavarga={chart.ashtakavarga!}
                      ascRashi={chart.lagnas.ascRashi ?? 1}
                      grahas={chart.grahas}
                      transitGrahas={chart.grahas}
                      ayanamsha={chart.meta.settings.ayanamsha}
                      janmaNakshatraIndex={chart.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex}
                    />
                  </div>
                ))}
              </div>
            )}

            {view === 'charts' && chartTool === 'dasha' && (
               <div className="print-break" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: '2rem' }}>
                  {[chartA, chartB].map((chart, i) => (
                    <div key={`dasha-${i}`} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                       <div style={{ textAlign: 'center', fontWeight: 600, color: i === 0 ? 'var(--text-gold)' : 'var(--accent)' }}>{chart.meta.name} — {t('chartTools.dasha')}</div>
                       <div className="card" style={{ padding: '1.5rem' }}><DashaTree nodes={chart.dashas.vimshottari} birthDate={new Date(chart.meta.birthDate)} maxDepth={userPlan === 'free' ? 4 : 6} /></div>
                    </div>
                  ))}
               </div>
            )}

            {view === 'charts' && chartTool === 'panchang' && (
               <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: '2rem' }}>
                  {[chartA, chartB].map((chart, i) => (
                    <div key={`panchang-${i}`} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                       <div style={{ textAlign: 'center', fontWeight: 600, color: i === 0 ? 'var(--text-gold)' : 'var(--accent)' }}>{chart.meta.name} — {t('chartTools.panchang')}</div>
                       <div className="card" style={{ padding: '1.5rem' }}><NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} title={t('charts.natalPanchang')} /></div>
                    </div>
                  ))}
               </div>
            )}
    </>
  )
}
