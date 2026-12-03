'use client'
// Desktop dashboard card renderers used by DashboardDetails, the one-screen
// view and the mobile dashboard.
import { RASHI_HI } from '@/i18n/jyotish'
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import { getCurrentMahaDashaLord } from '@/features/home/MajorKundaliStrip'
import type { ChartOutput } from '@/types/astrology'
import { RASHI_SHORT } from '@/types/astrology'
import { DashboardAvViewSelect, DashboardSavChart } from '@/features/home/dashboard/DashboardSavChart'
import { VimshottariDashaBlock, YoginiDashaBlock } from '@/features/home/dashboard/DashaBlocks'
import { DashaTree, DashaInterpretationTeaserFromChart, PersonalDayCard, GrahaTable, AshtakavargaGrid, ShadbalaTable, ShadbalaTotalChart, ActiveHousesCard, AstroDetailsPanel } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'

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
          <div
            className="panel-header"
            style={{
              flexWrap: 'nowrap',
              gap: '0.45rem',
              alignItems: 'center',
              minWidth: 0,
            }}
          >
            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tw('planetaryDetails')}</span>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                marginLeft: 'auto',
                flexWrap: 'nowrap',
                flex: 'none',
              }}
            >
              <div
                role="tablist"
                aria-label={tw('planetaryView')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={planetaryDetailTab === 'planets'}
                  onClick={() => setPlanetaryDetailTab('planets')}
                  style={{
                    height: 26,
                    padding: '0 0.55rem',
                    fontSize: '0.64rem',
                    borderRadius: 999,
                    border: `1px solid ${planetaryDetailTab === 'planets' ? 'var(--gold)' : 'var(--border-soft)'}`,
                    background: planetaryDetailTab === 'planets' ? 'var(--gold-faint)' : 'transparent',
                    color: planetaryDetailTab === 'planets' ? 'var(--text-gold)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-body)',
                    fontWeight: planetaryDetailTab === 'planets' ? 700 : 500,
                    lineHeight: 1,
                  }}
                >
                  {tTab('planets')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={planetaryDetailTab === 'dasha'}
                  onClick={() => setPlanetaryDetailTab('dasha')}
                  style={{
                    height: 26,
                    padding: '0 0.55rem',
                    fontSize: '0.64rem',
                    borderRadius: 999,
                    border: `1px solid ${planetaryDetailTab === 'dasha' ? 'var(--gold)' : 'var(--border-soft)'}`,
                    background: planetaryDetailTab === 'dasha' ? 'var(--gold-faint)' : 'transparent',
                    color: planetaryDetailTab === 'dasha' ? 'var(--text-gold)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-body)',
                    fontWeight: planetaryDetailTab === 'dasha' ? 700 : 500,
                    lineHeight: 1,
                  }}
                >
                  {tTab('dasha')}
                </button>
              </div>
              {planetaryDetailTab === 'planets' ? (
                <button
                  className="btn btn-ghost btn-sm"
                  style={{
                    height: 26,
                    fontSize: '0.64rem',
                    padding: '0 0.5rem',
                    fontFamily: 'var(--font-body)',
                    lineHeight: 1,
                  }}
                  onClick={() => setExpandGraha(!expandGraha)}
                >
                  {expandGraha ? tTab('less') : tTab('more')}
                </button>
              ) : (
                <select
                  value={dashaSystem}
                  onChange={(e) => setDashaSystem(e.target.value as any)}
                  aria-label={tw('dashaSystem')}
                  style={{
                    height: 26,
                    maxWidth: '7.5rem',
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
              )}
            </div>
          </div>
          {planetaryDetailTab === 'planets' ? (
            <div style={{ padding: '0.4rem 0' }}>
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
            <div style={{ padding: '0.5rem 0.65rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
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
              {dashaSystem === 'ashtottari' && (dashboardChart.dashas.ashtottari?.length ? <DashaTree nodes={dashboardChart.dashas.ashtottari} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>{tw('computationRequired', { system: tw('dasha.ashtottari') })}</div>)}
              {dashaSystem === 'kalachakra' && (dashboardChart.dashas.kalachakra?.length ? <DashaTree nodes={dashboardChart.dashas.kalachakra} birthDate={birthUtcFromMeta(dashboardChart.meta)} timezone={dashboardChart.meta.timezone} maxDepth={3} /> : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>{tw('computationRequired', { system: tw('dasha.kalachakra') })}</div>)}
              {dashaSystem === 'yogini' && (dashboardChart.dashas.yogini?.length ? <YoginiDashaBlock nodes={dashboardChart.dashas.yogini} birthDate={birthUtcFromMeta(dashboardChart.meta)} timezone={dashboardChart.meta.timezone} /> : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>{tw('computationRequired', { system: tw('dasha.yogini') })}</div>)}
              {dashaSystem === 'chara' && (dashboardChart.dashas.chara?.length ? <DashaTree nodes={dashboardChart.dashas.chara} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>{tw('computationRequired', { system: tw('dasha.chara') })}</div>)}
              {dashaSystem === 'chara_fe' && (dashboardChart.dashas.chara_fe?.length ? <DashaTree nodes={dashboardChart.dashas.chara_fe} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>{tw('computationRequired', { system: tw('dasha.chara_fe') })}</div>)}
              {dashaSystem === 'mandook' && (dashboardChart.dashas.mandook?.length ? <DashaTree nodes={dashboardChart.dashas.mandook} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>{tw('computationRequired', { system: tw('dasha.mandook') })}</div>)}
              {dashaSystem === 'sthir' && (dashboardChart.dashas.sthir?.length ? <DashaTree nodes={dashboardChart.dashas.sthir} birthDate={new Date(dashboardChart.meta.birthDate)} maxDepth={3} /> : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.75rem', textAlign: 'center' }}>{tw('computationRequired', { system: tw('dasha.sthir') })}</div>)}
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
            <button className="btn btn-ghost btn-sm" style={{ fontSize: '0.72rem', padding: '0.2rem 0.45rem', fontFamily: 'var(--font-body)' }} onClick={() => setExpandAstro(!expandAstro)}>
              {expandAstro ? tTab('less') : tTab('more')}
            </button>
          </div>
          <div style={{ maxHeight: expandAstro ? 'none' : '220px', overflow: 'hidden', position: 'relative', padding: '0.4rem 0.5rem' }}>
            <AstroDetailsPanel chart={dashboardChart} hideIdentity />
            {!expandAstro && (
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '48px', background: 'linear-gradient(transparent, var(--surface-1))', pointerEvents: 'none' }} />
            )}
          </div>
        </div>
      )
    }

    if (cardId === 'summary') {
      return (
        <div className="panel fade-up">
          <div className="panel-header" style={{ flexWrap: 'wrap', gap: '0.5rem', padding: '0.5rem 0.65rem' }}>
            <span style={{ whiteSpace: 'nowrap' }}>{tw('todayTimeline')}</span>
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end', flex: 1 }}>
              <span className="hide-mobile" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', opacity: 0.8 }}>☽ {dashboardChart.panchang.nakshatra.name}</span>
              <select
                value={dashaSystem}
                onChange={(e) => setDashaSystem(e.target.value as any)}
                style={{ padding: '0.16rem 0.36rem', fontSize: '0.7rem', background: 'var(--surface-3)', color: 'var(--text-primary)', border: '1px solid var(--border-soft)', borderRadius: '3px', fontFamily: 'var(--font-body)', cursor: 'pointer' }}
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
                if (!nodes || nodes.length === 0) return <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem', fontFamily: 'var(--font-body)' }}>{tw('noData')}</div>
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
              <div style={{ marginTop: '0.55rem' }}>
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
          <span style={{ fontSize: '0.58rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            ☽ {dashboardChart.panchang.nakshatra.name}
          </span>
        </div>
        <div style={{ padding: '0.45rem 0.55rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>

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
              <div style={{ borderTop: '1px solid var(--border-soft)' }} />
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
                    <div className="panel fade-up" style={{ gridColumn: dashExpandAv ? '1 / -1' : undefined }}>
                      <div className="panel-header">
                        <span>{tw('ashtakavarga')}</span>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          {chart.ashtakavarga && !dashExpandAv ? (
                            <DashboardAvViewSelect value={dashboardAvView} onChange={setDashboardAvView} />
                          ) : null}
                          {chart.ashtakavarga && <button type="button" onClick={() => setDashExpandAv(e => !e)} style={{ fontSize: '0.6rem', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>{dashExpandAv ? '▴' : tStr('full')}</button>}
                        </div>
                      </div>
                      <div style={{ padding: '0.35rem 0.55rem' }}>
                        {!chart.ashtakavarga ? <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', margin: 0 }}>{tw('unavailable')}</p>
                        : dashExpandAv ? <AshtakavargaGrid userPlan={userPlan} ashtakavarga={chart.ashtakavarga} ascRashi={chart.lagnas.ascRashi ?? 1} transitGrahas={transitGrahas ?? chart.grahas} ayanamsha={chart.meta.settings.ayanamsha} grahas={chart.grahas} janmaNakshatraIndex={chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex} dashaLord={getCurrentMahaDashaLord(chart) ?? undefined} />
                        : dashboardAshtakSummary ? (
                          <div className="dash-av-summary" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: 0 }}>
                            <div
                              className="dash-av-chartbox"
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '0.3rem',
                                padding: '0.4rem',
                                border: '1px solid var(--border-soft)',
                                borderRadius: 'var(--r-sm)',
                                background: 'var(--surface-1)',
                                minWidth: 0,
                                boxSizing: 'border-box',
                              }}
                            >
                              <div style={{
                                width: '100%',
                                fontSize: '0.62rem',
                                color: 'var(--text-muted)',
                                textTransform: 'none',
                                letterSpacing: 0,
                                textAlign: 'center',
                              }}>
                                {dashboardAshtakSummary.title}
                              </div>
                              <div className="dash-av-chart" style={{
                                width: '100%',
                                maxWidth: 148,
                                margin: '0 auto',
                                minWidth: 0,
                                boxSizing: 'border-box',
                              }}>
                                <DashboardSavChart
                                  sav={dashboardAshtakSummary.values}
                                  ascRashi={chart.lagnas.ascRashi ?? 1}
                                  size={180}
                                  mode={dashboardAshtakSummary.mode}
                                />
                              </div>
                            </div>
                            <div className="dash-av-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.35rem' }}>
                              <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-sm)', padding: '0.3rem 0.4rem', boxSizing: 'border-box', minWidth: 0 }}>
                                <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{dashboardAshtakSummary.totalLabel}</div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--text-gold)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                                  {dashboardAshtakSummary.total}
                                  <span style={{ marginLeft: 3, fontSize: '0.54rem', fontWeight: 600, color: 'var(--text-muted)' }}>{tStr('perSign', { n: dashboardAshtakSummary.avg })}</span>
                                </div>
                              </div>
                              <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-sm)', padding: '0.3rem 0.4rem', boxSizing: 'border-box', minWidth: 0 }}>
                                <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{tw('strongSign')}</div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--teal)', fontWeight: 600 }}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.highest.sign] : RASHI_SHORT[dashboardAshtakSummary.highest.sign]}
                                  <span style={{ marginLeft: 3, fontSize: '0.54rem', color: 'var(--text-muted)', fontWeight: 600 }}>({dashboardAshtakSummary.highest.val})</span>
                                </div>
                              </div>
                              <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border-soft)', borderRadius: 'var(--r-sm)', padding: '0.3rem 0.4rem', boxSizing: 'border-box', minWidth: 0 }}>
                                <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)' }}>{tw('weakSign')}</div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--rose)', fontWeight: 600 }}>
                                  {hiLang ? RASHI_HI[dashboardAshtakSummary.lowest.sign] : RASHI_SHORT[dashboardAshtakSummary.lowest.sign]}
                                  <span style={{ marginLeft: 3, fontSize: '0.54rem', color: 'var(--text-muted)', fontWeight: 600 }}>({dashboardAshtakSummary.lowest.val})</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
  )

  const renderDashShadbalaCard = (chart: ChartOutput) => (
                    <div className="panel fade-up" style={{ gridColumn: dashExpandShad ? '1 / -1' : undefined }}>
                      <div className="panel-header">
                        <span>{tw('shadbala')}</span>
                        {chart.shadbala && <button type="button" onClick={() => setDashExpandShad(e => !e)} style={{ fontSize: '0.6rem', border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>{dashExpandShad ? '▴' : tStr('full')}</button>}
                      </div>
                      <div style={{ padding: '0.35rem 0.55rem' }}>
                        {!chart.shadbala ? <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', margin: 0 }}>{tw('unavailable')}</p>
                        : dashExpandShad ? (
                          <ShadbalaTable
                            shadbala={chart.shadbala}
                            preferClassicCharts={true}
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
        <div className="panel-header" style={{ gap: '0.45rem' }}>
          <span style={{ whiteSpace: 'nowrap' }}>{tw('dashaTimeline')}</span>
          <select
            value={dashaSystem}
            onChange={(e) => setDashaSystem(e.target.value as any)}
            aria-label={tw('dashaSystem')}
            style={{ marginLeft: 'auto', height: 26, padding: '0 0.45rem', fontSize: '0.64rem', background: 'var(--surface-3)', color: 'var(--text-primary)', border: '1px solid var(--border-soft)', borderRadius: 999, fontFamily: 'var(--font-body)', cursor: 'pointer' }}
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
        <div style={{ padding: '0.35rem 0.55rem' }}>
          {!nodes || nodes.length === 0 ? (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem' }}>{tw('noData')}</div>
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
