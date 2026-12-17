'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { GRAHA_HI } from '@/i18n/jyotish'
import { YOGA_CATEGORY_HI, yogaNameHi } from '@/lib/engine/locale/yogas.hi'
import type { ChartOutput, GrahaId } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { DASHBOARD_MASONRY_GAP } from '@/features/home/dashboard/DashboardSavChart'
import { masonryGridStyle } from '@/hooks/useMasonryGrid'
import { YogaList, BhavaBalaTable, VimsopakaBalaPanel, DoshaSnapshotCard, RemediesCard, DivisionalSnapshotCard, LifeHighlightsCard, BspAheadCard, TodayPanchangCard, TransitSnapshotCard, NatalPanchangPanel } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'
import { cn } from '@/lib/ui/cn'
import css from './DashboardDetails.module.css'

/** Desktop dashboard cards below the chart (draggable masonry). */
export function DashboardDetails({ s, r, chart }: { s: HomeWorkspace; r: DashboardRenderers; chart: ChartOutput }) {
  const { activeTab, userPlan, router, tw, hiLang, lt, tStr, tYoga, gName, todayPanchang, dashExpandBhava, setDashExpandBhava, dashExpandVim, setDashExpandVim, dashExpandPanchang, setDashExpandPanchang, dashExpandYogas, setDashExpandYogas, dashboardMasonryRef, dashboardBhavaBalaSummary, dashboardVimsopakaSummary, oneScreenActive } = s
  const { renderDashAshtakCard, renderDashShadbalaCard } = r
  return (
    <>
      {activeTab === 'dashboard' && (
                  <div
                    ref={dashboardMasonryRef}
                    className={cn('dashboard-masonry-grid', css.grid)}
                    style={masonryGridStyle(DASHBOARD_MASONRY_GAP)}
                  >

                    {/* Ashtakavarga + Shadbala live in the one-screen grid when it is on */}
                    {!oneScreenActive && renderDashAshtakCard(chart)}

                    {!oneScreenActive && renderDashShadbalaCard(chart)}

                    {/* ── Vimsopaka ── */}
                    <div className={cn('panel fade-up', dashExpandVim && css.wide)}>
                      <div className="panel-header">
                        <span>{tw('vimsopaka16')}</span>
                        {chart.vimsopaka && <button type="button" onClick={() => setDashExpandVim(e => !e)} className={css.toggle}>{dashExpandVim ? '▴' : tStr('full')}</button>}
                      </div>
                      <div className={css.body}>
                        {!chart.vimsopaka ? <p className={css.unavailable}>{tw('unavailable')}</p>
                        : dashExpandVim ? <VimsopakaBalaPanel vimsopaka={chart.vimsopaka} userPlan={userPlan} />
                        : dashboardVimsopakaSummary ? (
                          <div className={css.stack}>
                            <div className={css.summary}>
                              <span className={css.stat}>
                                <span className={css.muted}>↑</span> 
                                <span className={css.teal}>{dashboardVimsopakaSummary.strongest}</span> 
                                <span className={css.outOf}>{dashboardVimsopakaSummary.strongScore}/20</span>
                              </span>
                              <span className={css.stat}>
                                <span className={css.muted}>↓</span> 
                                <span className={css.rose}>{dashboardVimsopakaSummary.weakest}</span> 
                                <span className={css.outOf}>{dashboardVimsopakaSummary.weakScore}/20</span>
                              </span>
                              {dashboardVimsopakaSummary.avg && (
                                <span className={cn(css.avg, css.avgEnd)}>
                                  {tStr('avg', { n: dashboardVimsopakaSummary.avg })}
                                </span>
                              )}
                            </div>
                            
                            <div className={css.bars}>
                              {dashboardVimsopakaSummary.top3.map((row, idx) => {
                                const score = typeof row.score === 'number' ? row.score : 0
                                const pct = Math.max(8, Math.min(100, (score / 20) * 100))
                                
                                return (
                                  <div key={row.id} className={css.barRow}>
                                    <span className={css.barName}>
                                      #{idx + 1} {gName(row.id)}
                                    </span>
                                    <div className={css.track}>
                                      <div className={cn(css.fill, idx === 0 && css.fillTop)} style={{ width: `${pct}%` }} />
                                    </div>
                                    <span className={css.score}>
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
                    <div className={cn('panel fade-up', dashExpandBhava && css.wide)}>
                      <div className="panel-header">
                        <span>{tw('bhavaBala')}</span>
                        {chart.bhavaBala && <button type="button" onClick={() => setDashExpandBhava(e => !e)} className={css.toggle}>{dashExpandBhava ? '▴' : tStr('full')}</button>}
                      </div>
                      <div className={css.body}>
                        {!chart.bhavaBala ? <p className={css.unavailable}>{tw('unavailable')}</p>
                        : dashExpandBhava ? <BhavaBalaTable bhavaBala={chart.bhavaBala} chart={chart} />
                        : dashboardBhavaBalaSummary ? (
                          <div className={css.stack}>
                            <div className={cn(css.summary, css.summaryBhava)}>
                              <span>⬆ <span className={css.teal}>{tStr('house', { n: dashboardBhavaBalaSummary.strongestHouse })}</span> {dashboardBhavaBalaSummary.strongTotal}R</span>
                              <span>⬇ <span className={css.rose}>{tStr('house', { n: dashboardBhavaBalaSummary.weakestHouse })}</span> {dashboardBhavaBalaSummary.weakTotal}R</span>
                              <span className={css.avg}>{tStr('avg', { n: `${dashboardBhavaBalaSummary.avgRupa}R` })}</span>
                            </div>
                            {/* House strength mini-bars for all 12 */}
                            {chart.bhavaBala.houses && (
                              <div className={css.houses}>
                                {Array.from({ length: 12 }, (_, i) => {
                                  const h = chart.bhavaBala!.houses[i + 1]
                                  const val = h?.totalRupa ?? 0
                                  const allVals = Object.values(chart.bhavaBala!.houses).map(x => x.totalRupa)
                                  const maxVal = Math.max(...allVals)
                                  const pct = maxVal > 0 ? (val / maxVal) * 100 : 0
                                  const isS = i + 1 === dashboardBhavaBalaSummary!.strongestHouse
                                  const isW = i + 1 === dashboardBhavaBalaSummary!.weakestHouse
                                  
                                  return (
                                    <div
                                      key={i}
                                      title={`H${i+1}: ${val.toFixed(1)}R`}
                                      className={cn(css.house, isS ? css.houseStrong : isW && css.houseWeak)}
                                      style={{ height: `${Math.max(10, pct)}%` }}
                                    />
                                  )
                                })}
                              </div>
                            )}
                            <div className={css.axis}>
                              <span>{tStr('house', { n: 1 })}</span><span>{tStr('house', { n: 6 })}</span><span>{tStr('house', { n: 12 })}</span>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* ── Natal Panchang ── */}
                    <div className={cn('panel fade-up', dashExpandPanchang && css.wide)}>
                      <div className="panel-header">
                        <span>{tw('natalPanchang')}</span>
                        <button type="button" onClick={() => setDashExpandPanchang(e => !e)} className={css.toggle}>{dashExpandPanchang ? '▴' : tStr('full')}</button>
                      </div>
                      <div className={css.body}>
                        {dashExpandPanchang ? (
                          <NatalPanchangPanel p={chart.panchang} moonRashi={chart.grahas.find(g => g.id === 'Mo')?.rashi} chart={chart} />
                        ) : (
                          <div className={css.rows}>
                            {[
                              { label: tw('vara'), value: tw('varaVal', { name: lt(chart.panchang.vara.name), lord: (hiLang ? GRAHA_HI : GRAHA_NAMES)[chart.panchang.vara.lord as GrahaId] ?? chart.panchang.vara.lord }) },
                              { label: tw('tithi'), value: tw('tithiVal', { name: lt(chart.panchang.tithi.name), n: chart.panchang.tithi.number, paksha: lt(chart.panchang.tithi.paksha === 'shukla' ? 'Shukla' : 'Krishna') }) },
                              { label: tw('nakshatra'), value: tw('nakVal', { name: lt(chart.panchang.nakshatra.name), pada: chart.panchang.nakshatra.pada }) },
                              { label: tw('yoga'), value: lt(chart.panchang.yoga.name) },
                              { label: tw('karana'), value: lt(chart.panchang.karana.name) },
                              { label: tw('sunrise'), value: new Date(chart.panchang.sunrise).toLocaleTimeString(hiLang ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' }) },
                            ].map(({ label, value }) => (
                              <div key={label} className={css.row}>
                                <span className={css.rowLabel}>{label}</span>
                                <span className={css.rowValue}>{value}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ── Graha Yogas ── */}
                    <div className={cn('panel fade-up', dashExpandYogas && css.wide)}>
                      <div className="panel-header">
                        <span>{tw('grahaYogas')}</span>
                        {chart.yogas && <button type="button" onClick={() => setDashExpandYogas(e => !e)} className={css.toggle}>{dashExpandYogas ? '▴' : tStr('full')}</button>}
                      </div>
                      <div className={css.body}>
                        {!chart.yogas ? <p className={css.unavailable}>{tw('unavailable')}</p>
                        : dashExpandYogas ? <YogaList yogas={chart.yogas} chart={chart} />
                        : (
                          <div className={css.yogas}>
                            {/* Summary line */}
                            <div className={css.yogaSummary}>
                              {tYoga('summary', { n: chart.yogas.length, strong: chart.yogas.filter((y: any) => y.strength === 'strong' || y.strength === 'Strong').length })}
                            </div>
                            {/* Compact yoga list */}
                            {chart.yogas.slice(0, 6).map((yoga: any, idx: number) => {
                              const isStrong = yoga.strength === 'strong' || yoga.strength === 'Strong'
                              return (
                                <div key={idx} className={css.yoga}>
                                  <span className={css.yogaName}>
                                    {hiLang ? yogaNameHi(yoga.name) : yoga.name}
                                  </span>
                                  {isStrong && <span className={css.strong}>{tYoga('strong')}</span>}
                                  {yoga.category && <span className={css.category}>{hiLang ? YOGA_CATEGORY_HI[yoga.category] ?? yoga.category : yoga.category}</span>}
                                </div>
                              )
                            })}
                            {chart.yogas.length > 6 && (
                              <div className={css.more}>{tYoga('more', { n: chart.yogas.length - 6 })}</div>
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
                    <BspAheadCard chart={chart} onOpen={() => router.push('/nadi')} />
                    <RemediesCard chart={chart} />

                 </div>
               )}
    </>
  )
}
