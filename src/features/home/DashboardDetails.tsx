'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { GRAHA_HI } from '@/i18n/jyotish'
import { YOGA_CATEGORY_HI, yogaNameHi } from '@/lib/engine/locale/yogas.hi'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { DASHBOARD_MASONRY_GAP } from '@/features/home/dashboard/DashboardSavChart'
import { masonryGridStyle } from '@/hooks/useMasonryGrid'
import { YogaList, BhavaBalaTable, VimsopakaBalaPanel, DoshaSnapshotCard, RemediesCard, DivisionalSnapshotCard, LifeHighlightsCard, TodayPanchangCard, TransitSnapshotCard, NatalPanchangPanel } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'

/** Desktop dashboard cards below the chart (draggable masonry). */
export function DashboardDetails({ s, r, chart }: { s: HomeWorkspace; r: DashboardRenderers; chart: ChartOutput }) {
  const { activeTab, userPlan, router, tw, hiLang, lt, tStr, tYoga, gName, todayPanchang, dashExpandBhava, setDashExpandBhava, dashExpandVim, setDashExpandVim, dashExpandPanchang, setDashExpandPanchang, dashExpandYogas, setDashExpandYogas, dashboardMasonryRef, dashboardBhavaBalaSummary, dashboardVimsopakaSummary, oneScreenActive } = s
  const { renderDashAshtakCard, renderDashShadbalaCard } = r
  return (
    <>
      {activeTab === 'dashboard' && (
                  <div
                    ref={dashboardMasonryRef}
                    className="dashboard-masonry-grid"
                    style={{
                      ...masonryGridStyle(DASHBOARD_MASONRY_GAP),
                      flex: '1 1 100%',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
                      marginTop: '0.75rem',
                      order: 3,
                    }}
                  >

                    {/* Ashtakavarga + Shadbala live in the one-screen grid when it is on */}
                    {!oneScreenActive && renderDashAshtakCard(chart)}

                    {!oneScreenActive && renderDashShadbalaCard(chart)}

                    {/* ── Vimsopaka ── */}
                    <div className="panel fade-up" style={{ gridColumn: dashExpandVim ? '1 / -1' : undefined }}>
                      <div className="panel-header">
                        <span>{tw('vimsopaka16')}</span>
                        {chart.vimsopaka && <button type="button" onClick={() => setDashExpandVim(e => !e)} style={{ fontSize: '0.6rem', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>{dashExpandVim ? '▴' : tStr('full')}</button>}
                      </div>
                      <div style={{ padding: '0.35rem 0.55rem' }}>
                        {!chart.vimsopaka ? <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', margin: 0 }}>{tw('unavailable')}</p>
                        : dashExpandVim ? <VimsopakaBalaPanel vimsopaka={chart.vimsopaka} userPlan={userPlan} />
                        : dashboardVimsopakaSummary ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.68rem', fontWeight: 600, alignItems: 'center' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                <span style={{ color: 'var(--text-muted)' }}>↑</span> 
                                <span style={{ color: 'var(--teal)' }}>{dashboardVimsopakaSummary.strongest}</span> 
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.62rem' }}>{dashboardVimsopakaSummary.strongScore}/20</span>
                              </span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                <span style={{ color: 'var(--text-muted)' }}>↓</span> 
                                <span style={{ color: 'var(--rose)' }}>{dashboardVimsopakaSummary.weakest}</span> 
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.62rem' }}>{dashboardVimsopakaSummary.weakScore}/20</span>
                              </span>
                              {dashboardVimsopakaSummary.avg && (
                                <span style={{ color: 'var(--text-muted)', fontWeight: 500, marginLeft: 'auto' }}>
                                  {tStr('avg', { n: dashboardVimsopakaSummary.avg })}
                                </span>
                              )}
                            </div>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.1rem' }}>
                              {dashboardVimsopakaSummary.top3.map((row, idx) => {
                                const score = typeof row.score === 'number' ? row.score : 0
                                const pct = Math.max(8, Math.min(100, (score / 20) * 100))
                                const barColor = idx === 0 ? 'var(--teal)' : 'var(--gold)'
                                
                                return (
                                  <div key={row.id} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                    <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontWeight: 600, width: '4.2rem', flexShrink: 0 }}>
                                      #{idx + 1} {gName(row.id)}
                                    </span>
                                    <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--surface-3)', overflow: 'hidden' }}>
                                      <div style={{ 
                                        height: '100%', 
                                        width: `${pct}%`, 
                                        background: barColor, 
                                        borderRadius: 2,
                                        boxShadow: 'none'
                                      }} />
                                    </div>
                                    <span style={{ 
                                      fontSize: '0.65rem', 
                                      color: 'var(--text-secondary)', 
                                      fontFamily: 'var(--font-mono)', 
                                      fontWeight: 600,
                                      width: '2.2rem', 
                                      textAlign: 'right', 
                                      flexShrink: 0 
                                    }}>
                                      {score.toFixed(1)}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* ── Bhava Bala ── */}
                    <div className="panel fade-up" style={{ gridColumn: dashExpandBhava ? '1 / -1' : undefined }}>
                      <div className="panel-header">
                        <span>{tw('bhavaBala')}</span>
                        {chart.bhavaBala && <button type="button" onClick={() => setDashExpandBhava(e => !e)} style={{ fontSize: '0.6rem', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>{dashExpandBhava ? '▴' : tStr('full')}</button>}
                      </div>
                      <div style={{ padding: '0.35rem 0.55rem' }}>
                        {!chart.bhavaBala ? <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', margin: 0 }}>{tw('unavailable')}</p>
                        : dashExpandBhava ? <BhavaBalaTable bhavaBala={chart.bhavaBala} chart={chart} />
                        : dashboardBhavaBalaSummary ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.68rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                              <span>⬆ <span style={{ color: 'var(--teal)' }}>{tStr('house', { n: dashboardBhavaBalaSummary.strongestHouse })}</span> {dashboardBhavaBalaSummary.strongTotal}R</span>
                              <span>⬇ <span style={{ color: 'var(--rose)' }}>{tStr('house', { n: dashboardBhavaBalaSummary.weakestHouse })}</span> {dashboardBhavaBalaSummary.weakTotal}R</span>
                              <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{tStr('avg', { n: `${dashboardBhavaBalaSummary.avgRupa}R` })}</span>
                            </div>
                            {/* House strength mini-bars for all 12 */}
                            {chart.bhavaBala.houses && (
                              <div style={{ 
                                display: 'flex', 
                                gap: '3px', 
                                alignItems: 'flex-end', 
                                height: 32, 
                                background: 'rgba(0,0,0,0.02)', 
                                padding: '2px 4px', 
                                borderRadius: '4px',
                                border: '1px solid var(--border-soft)'
                              }}>
                                {Array.from({ length: 12 }, (_, i) => {
                                  const h = chart.bhavaBala!.houses[i + 1]
                                  const val = h?.totalRupa ?? 0
                                  const allVals = Object.values(chart.bhavaBala!.houses).map(x => x.totalRupa)
                                  const maxVal = Math.max(...allVals)
                                  const pct = maxVal > 0 ? (val / maxVal) * 100 : 0
                                  const isS = i + 1 === dashboardBhavaBalaSummary!.strongestHouse
                                  const isW = i + 1 === dashboardBhavaBalaSummary!.weakestHouse
                                  
                                  return (
                                    <div key={i} title={`H${i+1}: ${val.toFixed(1)}R`} style={{ 
                                      flex: 1, 
                                      height: `${Math.max(10, pct)}%`, 
                                      background: isS ? 'var(--teal)' : isW ? 'var(--rose)' : 'var(--border-bright)', 
                                      borderRadius: '1px', 
                                      alignSelf: 'flex-end',
                                      transition: 'height 0.3s ease',
                                      opacity: isS || isW ? 1 : 0.6
                                    }} />
                                  )
                                })}
                              </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.58rem', color: 'var(--text-muted)', fontWeight: 600, padding: '0 2px' }}>
                              <span>{tStr('house', { n: 1 })}</span><span>{tStr('house', { n: 6 })}</span><span>{tStr('house', { n: 12 })}</span>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* ── Natal Panchang ── */}
                    <div className="panel fade-up" style={{ gridColumn: dashExpandPanchang ? '1 / -1' : undefined }}>
                      <div className="panel-header">
                        <span>{tw('natalPanchang')}</span>
                        <button type="button" onClick={() => setDashExpandPanchang(e => !e)} style={{ fontSize: '0.6rem', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>{dashExpandPanchang ? '▴' : tStr('full')}</button>
                      </div>
                      <div style={{ padding: '0.35rem 0.55rem' }}>
                        {dashExpandPanchang ? (
                          <NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} />
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                            {[
                              { label: tw('vara'), value: tw('varaVal', { name: lt(chart.panchang.vara.name), lord: (hiLang ? GRAHA_HI : GRAHA_NAMES)[chart.panchang.vara.lord as GrahaId] ?? chart.panchang.vara.lord }) },
                              { label: tw('tithi'), value: tw('tithiVal', { name: lt(chart.panchang.tithi.name), n: chart.panchang.tithi.number, paksha: lt(chart.panchang.tithi.paksha === 'shukla' ? 'Shukla' : 'Krishna') }) },
                              { label: tw('nakshatra'), value: tw('nakVal', { name: lt(chart.panchang.nakshatra.name), pada: chart.panchang.nakshatra.pada }) },
                              { label: tw('yoga'), value: lt(chart.panchang.yoga.name) },
                              { label: tw('karana'), value: lt(chart.panchang.karana.name) },
                              { label: tw('sunrise'), value: new Date(chart.panchang.sunrise).toLocaleTimeString(hiLang ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' }) },
                            ].map(({ label, value }) => (
                              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '0.18rem 0', borderBottom: '1px solid var(--border-soft)', gap: '0.5rem' }}>
                                <span style={{ fontSize: '0.6rem', fontWeight: 600, textTransform: 'none', letterSpacing: 0, color: 'var(--text-muted)', flexShrink: 0 }}>{label}</span>
                                <span style={{ fontSize: '0.68rem', color: 'var(--text-primary)', textAlign: 'right' }}>{value}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ── Graha Yogas ── */}
                    <div className="panel fade-up" style={{ gridColumn: dashExpandYogas ? '1 / -1' : undefined }}>
                      <div className="panel-header">
                        <span>{tw('grahaYogas')}</span>
                        {chart.yogas && <button type="button" onClick={() => setDashExpandYogas(e => !e)} style={{ fontSize: '0.6rem', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>{dashExpandYogas ? '▴' : tStr('full')}</button>}
                      </div>
                      <div style={{ padding: '0.35rem 0.55rem' }}>
                        {!chart.yogas ? <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', margin: 0 }}>{tw('unavailable')}</p>
                        : dashExpandYogas ? <YogaList yogas={chart.yogas} />
                        : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                            {/* Summary line */}
                            <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: '0.15rem' }}>
                              {tYoga('summary', { n: chart.yogas.length, strong: chart.yogas.filter((y: any) => y.strength === 'strong' || y.strength === 'Strong').length })}
                            </div>
                            {/* Compact yoga list */}
                            {chart.yogas.slice(0, 6).map((yoga: any, idx: number) => {
                              const isStrong = yoga.strength === 'strong' || yoga.strength === 'Strong'
                              return (
                                <div key={idx} style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem', padding: '0.15rem 0', borderBottom: '1px solid var(--border-soft)' }}>
                                  <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-primary)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {hiLang ? yogaNameHi(yoga.name) : yoga.name}
                                  </span>
                                  {isStrong && <span style={{ fontSize: '0.55rem', fontWeight: 600, padding: '0 4px', borderRadius: 2, background: 'rgba(78,205,196,0.1)', color: 'var(--teal)', border: '1px solid rgba(78,205,196,0.3)', flexShrink: 0 }}>{tYoga('strong')}</span>}
                                  {yoga.category && <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)', flexShrink: 0 }}>{hiLang ? YOGA_CATEGORY_HI[yoga.category] ?? yoga.category : yoga.category}</span>}
                                </div>
                              )
                            })}
                            {chart.yogas.length > 6 && (
                              <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{tYoga('more', { n: chart.yogas.length - 6 })}</div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ── Doshas, live Panchang and transits, divisional charts, remedies, life highlights ── */}
                    <DoshaSnapshotCard chart={chart} onOpenDosha={() => router.push('/dosha')} />
                    <TodayPanchangCard panchang={todayPanchang} timezone={chart.meta.timezone} />
                    <TransitSnapshotCard chart={chart} onOpen={() => router.push('/transit/roadmap')} />
                    <DivisionalSnapshotCard chart={chart} />
                    <LifeHighlightsCard
                      chart={chart}
                      userPlan={userPlan}
                      onOpenRelationship={() => router.push('/relationship')}
                      onOpenCareer={() => router.push('/career')}
                    />
                    <RemediesCard chart={chart} />

                 </div>
               )}
    </>
  )
}
