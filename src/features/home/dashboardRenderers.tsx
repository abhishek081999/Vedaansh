'use client'
// Desktop dashboard card renderers used by DashboardDetails, the one-screen
// view and the mobile dashboard.
import { NAKSHATRA_HI, RASHI_HI } from '@/i18n/jyotish'
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import { getCurrentMahaDashaLord } from '@/features/home/MajorKundaliStrip'
import type { ChartOutput } from '@/types/astrology'
import { RASHI_SHORT } from '@/types/astrology'
import { DashboardAvViewSelect, DashboardSavChart } from '@/features/home/dashboard/DashboardSavChart'
import { VimshottariDashaBlock, YoginiDashaBlock } from '@/features/home/dashboard/DashaBlocks'
import { DashaTree, DashaInterpretationTeaserFromChart, PersonalDayCard, GrahaTable, AshtakavargaGrid, ShadbalaTable, ShadbalaTotalChart, ActiveHousesCard, AstroDetailsPanel } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import { cn } from '@/lib/ui/cn'
import css from './dashboardRenderers.module.css'

/** The dashboard card renderers. Plain functions (no hooks), built each render from the workspace state. */
export function makeDashboardRenderers(s: HomeWorkspace) {
  const { chart, setActiveTab, userPlan, transitGrahas, dashaSystem, setDashaSystem, vimshottariTara, setVimshottariTara, vimshottariTribhagi, setVimshottariTribhagi, vimshottariNodes, tw, tTab, hiLang, tStr, todayPanchang, dashExpandAv, setDashExpandAv, dashboardAvView, setDashboardAvView, dashExpandShad, setDashExpandShad, expandGraha, setExpandGraha, expandAstro, setExpandAstro, planetaryDetailTab, setPlanetaryDetailTab, dashboardAshtakSummary } = s


  const renderDesktopDashboardCard = (
    cardId: 'summary' | 'cosmic' | 'planetary' | 'astronomical',
    dashboardChart: ChartOutput,
  ) => {
    if (cardId === 'planetary') {
      return (
        <div className="panel fade-up">
          <div className={cn('panel-header', css.hdrPlanetary)}>
            <span className={css.titleClip}>{tw('planetaryDetails')}</span>
            <div className={css.headerTools}>
              <div role="tablist" aria-label={tw('planetaryView')} className={css.tabs}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={planetaryDetailTab === 'planets'}
                  onClick={() => setPlanetaryDetailTab('planets')}
                  className={cn(css.tab, planetaryDetailTab === 'planets' && css.tabOn)}
                >
                  {tTab('planets')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={planetaryDetailTab === 'dasha'}
                  onClick={() => setPlanetaryDetailTab('dasha')}
                  className={cn(css.tab, planetaryDetailTab === 'dasha' && css.tabOn)}
                >
                  {tTab('dasha')}
                </button>
              </div>
              {planetaryDetailTab === 'planets' ? (
                <button
                  className={cn('btn btn-ghost btn-sm', css.moreBtn)}
                  onClick={() => setExpandGraha(!expandGraha)}
                >
                  {expandGraha ? tTab('less') : tTab('more')}
                </button>
              ) : (
                <select
                  value={dashaSystem}
                  onChange={(e) => setDashaSystem(e.target.value as any)}
                  aria-label={tw('dashaSystem')}
                  className={css.pillSelect}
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
              )}
            </div>
          </div>
          {planetaryDetailTab === 'planets' ? (
            <div className={css.planetsBody}>
              <GrahaTable
                grahas={dashboardChart.grahas}
                vargas={dashboardChart.vargas}
                vargaLagnas={dashboardChart.vargaLagnas}
                lagnas={dashboardChart.lagnas}
                upagrahas={dashboardChart.upagrahas}
                arudhas={dashboardChart.arudhas}
                limited={!expandGraha}
              />
            </div>
          ) : (
            <div className={css.dashaBody}>
              {dashaSystem === 'vimshottari' && (
                <VimshottariDashaBlock
                  nodes={vimshottariNodes}
                  birthDate={birthUtcFromMeta(dashboardChart.meta)}
                  timezone={dashboardChart.meta.timezone}
                  tara={vimshottariTara}
                  tribhagi={vimshottariTribhagi}
                  userPlan={userPlan}
                  onTara={setVimshottariTara}
                  onTribhagi={setVimshottariTribhagi}
                />
              )}
              {dashaSystem === 'ashtottari' && (dashboardChart.dashas.ashtottari?.length ? <DashaTree nodes={dashboardChart.dashas.ashtottari} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.ashtottari') })}</div>)}
              {dashaSystem === 'kalachakra' && (dashboardChart.dashas.kalachakra?.length ? <DashaTree nodes={dashboardChart.dashas.kalachakra} birthDate={birthUtcFromMeta(dashboardChart.meta)} timezone={dashboardChart.meta.timezone} maxDepth={3} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.kalachakra') })}</div>)}
              {dashaSystem === 'yogini' && (dashboardChart.dashas.yogini?.length ? <YoginiDashaBlock nodes={dashboardChart.dashas.yogini} birthDate={birthUtcFromMeta(dashboardChart.meta)} timezone={dashboardChart.meta.timezone} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.yogini') })}</div>)}
              {dashaSystem === 'chara' && (dashboardChart.dashas.chara?.length ? <DashaTree nodes={dashboardChart.dashas.chara} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.chara') })}</div>)}
              {dashaSystem === 'chara_fe' && (dashboardChart.dashas.chara_fe?.length ? <DashaTree nodes={dashboardChart.dashas.chara_fe} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.chara_fe') })}</div>)}
              {dashaSystem === 'mandook' && (dashboardChart.dashas.mandook?.length ? <DashaTree nodes={dashboardChart.dashas.mandook} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.mandook') })}</div>)}
              {dashaSystem === 'sthir' && (dashboardChart.dashas.sthir?.length ? <DashaTree nodes={dashboardChart.dashas.sthir} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div className={css.note}>{tw('computationRequired', { system: tw('dasha.sthir') })}</div>)}
            </div>
          )}
        </div>
      )
    }

    if (cardId === 'astronomical') {
      return (
        <div className="panel fade-up">
          <div className="panel-header">
            <span>{tw('astronomical')}</span>
            <button className={cn('btn btn-ghost btn-sm', css.astroBtn)} onClick={() => setExpandAstro(!expandAstro)}>
              {expandAstro ? tTab('less') : tTab('more')}
            </button>
          </div>
          <div className={cn(css.astroBody, expandAstro && css.astroOpen)}>
            <AstroDetailsPanel chart={dashboardChart} hideIdentity />
            {!expandAstro && (
              <div className={css.fade} />
            )}
          </div>
        </div>
      )
    }

    if (cardId === 'summary') {
      return (
        <div className="panel fade-up">
          <div className={cn('panel-header', css.hdrSummary)}>
            <span className={css.nowrap}>{tw('todayTimeline')}</span>
            <div className={css.summaryTools}>
              <span className={cn('hide-mobile', css.nak)}>☽ {hiLang ? NAKSHATRA_HI[dashboardChart.panchang.nakshatra.index] ?? dashboardChart.panchang.nakshatra.name : dashboardChart.panchang.nakshatra.name}</span>
              <select
                value={dashaSystem}
                onChange={(e) => setDashaSystem(e.target.value as any)}
                className={css.summarySelect}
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
          </div>
          <div className="timeline-dashboard-grid">
            <div>
              {(() => {
                const nodes = dashaSystem === 'vimshottari'
                  ? vimshottariNodes
                  : (dashboardChart.dashas[dashaSystem] ?? [])
                if (!nodes || nodes.length === 0) return <div className={cn(css.noData, css.bodyFont)}>{tw('noData')}</div>
                return (
                  <DashaTree
                    nodes={nodes}
                    birthDate={new Date(dashboardChart.meta.birthDate)}
                    showNakshatra={dashaSystem === 'vimshottari' && vimshottariTribhagi}
                    tribhagi={dashaSystem === 'vimshottari' && vimshottariTribhagi}
                    maxDepth={dashaSystem === 'vimshottari' ? (userPlan !== 'free' ? 6 : 4) : 3}
                  />
                )
              })()}
            </div>
            <div>
              <ActiveHousesCard chart={dashboardChart} transitMoonLon={todayPanchang?.moonLongitudeSidereal} />
              <div className={css.mt}>
                <DashaInterpretationTeaserFromChart
                  chart={dashboardChart}
                  nodes={vimshottariNodes}
                  onOpenFull={() => setActiveTab('dasha-interpretation')}
                />
              </div>
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="panel fade-up">
        <div className="panel-header">
          <span>{tw('cosmicWeather')}</span>
          <span className={css.nakSmall}>
            ☽ {hiLang ? NAKSHATRA_HI[dashboardChart.panchang.nakshatra.index] ?? dashboardChart.panchang.nakshatra.name : dashboardChart.panchang.nakshatra.name}
          </span>
        </div>
        <div className={css.cosmicBody}>

          {/* Cosmic weather compact block */}
          <PersonalDayCard
            birthMoonNakIdx={dashboardChart.panchang.nakshatra.index}
            birthMoonName={dashboardChart.panchang.nakshatra.name}
            latitude={dashboardChart.meta.latitude}
            longitude={dashboardChart.meta.longitude}
            timezone={dashboardChart.meta.timezone}
            todayPanchang={todayPanchang}
            birthDate={dashboardChart.meta.birthDate}
            userPlan={userPlan}
          />

          {vimshottariNodes?.length > 0 && (
            <>
              <div className={css.rule} />
              <DashaInterpretationTeaserFromChart
                chart={dashboardChart}
                nodes={vimshottariNodes}
                onOpenFull={() => setActiveTab('dasha-interpretation')}
              />
            </>
          )}

        </div>
      </div>
    )
  }

  const renderDashAshtakCard = (chart: ChartOutput) => (
                    <div className={cn('panel fade-up', dashExpandAv && css.wide)}>
                      <div className="panel-header">
                        <span>{tw('ashtakavarga')}</span>
                        <div className={css.avTools}>
                          {chart.ashtakavarga && !dashExpandAv ? (
                            <DashboardAvViewSelect value={dashboardAvView} onChange={setDashboardAvView} />
                          ) : null}
                          {chart.ashtakavarga && <button type="button" onClick={() => setDashExpandAv(e => !e)} className={css.toggle}>{dashExpandAv ? '▴' : tStr('full')}</button>}
                        </div>
                      </div>
                      <div className={css.body}>
                        {!chart.ashtakavarga ? <p className={css.unavail}>{tw('unavailable')}</p>
                        : dashExpandAv ? <AshtakavargaGrid userPlan={userPlan} ashtakavarga={chart.ashtakavarga} ascRashi={chart.lagnas.ascRashi ?? 1} transitGrahas={transitGrahas ?? chart.grahas} ayanamsha={chart.meta.settings.ayanamsha} grahas={chart.grahas} janmaNakshatraIndex={chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex} dashaLord={getCurrentMahaDashaLord(chart) ?? undefined} />
                        : dashboardAshtakSummary ? (
                          <div className={cn('dash-av-summary', css.avSummary)}>
                            <div className={cn('dash-av-chartbox', css.avChartbox)}>
                              <div className={css.avTitle}>
                                {dashboardAshtakSummary.title}
                              </div>
                              <div className={cn('dash-av-chart', css.avChart)}>
                                <DashboardSavChart
                                  sav={dashboardAshtakSummary.values}
                                  ascRashi={chart.lagnas.ascRashi ?? 1}
                                  size={180}
                                  mode={dashboardAshtakSummary.mode}
                                />
                              </div>
                            </div>
                            <div className={cn('dash-av-stats', css.avStats)}>
                              <div className={css.stat}>
                                <div className={css.statLabel}>{dashboardAshtakSummary.totalLabel}</div>
                                <div className={cn(css.statValue, css.statGold)}>
                                  {dashboardAshtakSummary.total}
                                  <span className={css.statSub}>{tStr('perSign', { n: dashboardAshtakSummary.avg })}</span>
                                </div>
                              </div>
                              <div className={css.stat}>
                                <div className={css.statLabel}>{tw('strongSign')}</div>
                                <div className={cn(css.statValue, css.statTeal)}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.highest.sign] : RASHI_SHORT[dashboardAshtakSummary.highest.sign]}
                                  <span className={css.statSub}>({dashboardAshtakSummary.highest.val})</span>
                                </div>
                              </div>
                              <div className={css.stat}>
                                <div className={css.statLabel}>{tw('weakSign')}</div>
                                <div className={cn(css.statValue, css.statRose)}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.lowest.sign] : RASHI_SHORT[dashboardAshtakSummary.lowest.sign]}
                                  <span className={css.statSub}>({dashboardAshtakSummary.lowest.val})</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
  )

  const renderDashShadbalaCard = (chart: ChartOutput) => (
                    <div className={cn('panel fade-up', dashExpandShad && css.wide)}>
                      <div className="panel-header">
                        <span>{tw('shadbala')}</span>
                        {chart.shadbala && <button type="button" onClick={() => setDashExpandShad(e => !e)} className={css.toggle}>{dashExpandShad ? '▴' : tStr('full')}</button>}
                      </div>
                      <div className={css.body}>
                        {!chart.shadbala ? <p className={css.unavail}>{tw('unavailable')}</p>
                        : dashExpandShad ? (
                          <ShadbalaTable
                            shadbala={chart.shadbala}
                            dashaNodes={vimshottariNodes}
                            grahas={chart.grahas}
                            ascRashi={chart.lagnas.ascRashi}
                          />
                        )
                        : <ShadbalaTotalChart shadbala={chart.shadbala} />}
                      </div>
                    </div>
  )

  const renderDashaCompactCard = (dashboardChart: ChartOutput) => {
    const nodes = dashaSystem === 'vimshottari'
      ? vimshottariNodes
      : (dashboardChart.dashas[dashaSystem] ?? [])
    return (
      <div className="panel fade-up">
        <div className={cn('panel-header', css.hdrCompact)}>
          <span className={css.nowrap}>{tw('dashaTimeline')}</span>
          <select
            value={dashaSystem}
            onChange={(e) => setDashaSystem(e.target.value as any)}
            aria-label={tw('dashaSystem')}
            className={css.compactSelect}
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
        <div className={css.body}>
          {!nodes || nodes.length === 0 ? (
            <div className={css.noData}>{tw('noData')}</div>
          ) : (
            <DashaTree
              nodes={nodes}
              birthDate={new Date(dashboardChart.meta.birthDate)}
              showNakshatra={dashaSystem === 'vimshottari' && vimshottariTribhagi}
              tribhagi={dashaSystem === 'vimshottari' && vimshottariTribhagi}
              maxDepth={dashaSystem === 'vimshottari' ? (userPlan !== 'free' ? 6 : 4) : 3}
            />
          )}
        </div>
      </div>
    )
  }

  return { renderDesktopDashboardCard, renderDashAshtakCard, renderDashShadbalaCard, renderDashaCompactCard }
}

export type DashboardRenderers = ReturnType<typeof makeDashboardRenderers>
