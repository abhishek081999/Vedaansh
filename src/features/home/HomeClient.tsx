'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/home/HomeClient.tsx
//  Home: landing page, or the chart workspace once a chart is open.
//  State and effects: useHomeWorkspace. Regions: ChartHeaderStrip,
//  DashaInterpretationTab, MobileDashboard, AnalysisSidebar,
//  DashboardDetails, HomeLanding, HomeFormDrawer.
// ─────────────────────────────────────────────────────────────
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import { getCurrentMahaDashaLord, MajorKundaliStrip } from '@/features/home/MajorKundaliStrip'
import { useChart } from '@/components/providers/ChartProvider'
import { PanelErrorBoundary } from '@/components/ui/errors/PanelErrorBoundary'
import { MobileDashboardNav } from '@/features/home/MobileDashboardNav'
import { PinnedOverlayChip, WorkspaceChartDock } from '@/features/home/WorkspaceChartDock'
import dockStyles from '@/features/home/WorkspaceChartDock.module.css'
import { ChartActionToast } from '@/features/home/ChartActionToast'
import { ChartActionNotice } from '@/features/home/ChartActionNotice'
import { WorkspaceInsightDrawers } from '@/features/home/WorkspaceInsightDrawers'
import { Suspense } from 'react'
import { VedaanshLoader } from '@/components/ui/primitives/VedaanshLoader'
import { YoginiDashaBlock } from '@/features/home/dashboard/DashaBlocks'
import { renderFullWidthPanel } from '@/features/home/fullWidthPanels'
import { isChartDockTab, isFlushPaddingChartTab, isFullWidthChartTab } from '@/lib/ui/chartTabRegistry'
import { VargaSwitcher, DashaTree, AshtakavargaGrid, TransitOverlay, ShadbalaTable, BhavaBalaTable, VimsopakaBalaPanel, TodayBriefCard, ExportPdfButton, SavedChartSelector, MOBILE_STRENGTH_TABS, scrollElementIntoMain } from './homeShared'
import { useHomeWorkspace } from './useHomeWorkspace'
import { makeDashboardRenderers } from './dashboardRenderers'
import { ChartHeaderStrip } from './ChartHeaderStrip'
import { DashaInterpretationTab } from './DashaInterpretationTab'
import { MobileDashboard } from './MobileDashboard'
import { AnalysisSidebar } from './AnalysisSidebar'
import { DashboardDetails } from './DashboardDetails'
import { ShortcutsDialog } from './ShortcutsDialog'
import { HomeLanding } from './HomeLanding'
import { HomeFormDrawer } from './HomeFormDrawer'

function HomeContent() {
  const s = useHomeWorkspace()
  const r = makeDashboardRenderers(s)
  const { status, chart, activeTab, userPlan, transitGrahas, setTransitGrahas, pinLibraryOpen, setPinLibraryOpen, pins, pinPartner, pinComparisonGrahas, pinTransitGrahas, vimshottariTribhagi, chartActiveVarga, setChartActiveVarga, vimshottariNodes, tw, tBhava, tVim, loading, savedChartId, actionNotice, dismissActionNotice, actionToast, dismissActionToast, handleSave, todayPanchang, isMobile, oneScreen, mobileDashTab, mobileDashContentRef, analysisPanelRef, showStrengthSubNav, showMainDashBottomNav, strengthSubNavStacked, highlightedDashTab, handleDashTabChange, activeStrengthSubTab, handleStrengthSubTab, moonNakIndex, tithiNumber, varaNumber, makeDesktopCardContainerProps, oneScreenActive, leftDashboardCards } = s
  const { renderDesktopDashboardCard, renderDashAshtakCard, renderDashShadbalaCard, renderDashaCompactCard } = r

  return (
    <div className="main-responsive-padding" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      {loading ? (
        <div key="home-loading" style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', padding: '6rem 2rem', minHeight: '60vh' }}>
          <div className="spin-loader" style={{ width: 56, height: 56, border: '4px solid var(--border-soft)', borderTopColor: 'var(--gold)', borderRadius: '50%', borderLeftColor: 'transparent' }} />
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', color: 'var(--text-gold)', margin: '0 0 0.5rem 0', fontWeight: 500 }}>{tw('recalculating')}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-ui)' }}>{tw('aligning')}</p>
          </div>
        </div>
      ) : chart ? (
         <div key="home-chart" className="fade-up notranslate workspace-shell" translate="no" style={{ minWidth: 0, paddingBottom: showMainDashBottomNav ? (showStrengthSubNav ? '9rem' : '6rem') : undefined }}>
            
            {/* Compact Header Strip */}
            <ChartHeaderStrip s={s} r={r} chart={chart} />

            <ChartActionNotice notice={actionNotice} onDismiss={dismissActionNotice} />
            <ChartActionToast toast={actionToast} onDismiss={dismissActionToast} />
            <PanelErrorBoundary area="chart" resetKeys={[activeTab, chart]}>

            {activeTab === 'dashboard' && (
              <>
                <MajorKundaliStrip chart={chart} todayPanchang={todayPanchang} isMobile={isMobile} />
                {!isMobile && !oneScreen && <TodayBriefCard chart={chart} />}
              </>
            )}
           
            {/* ── Full-width workspaces (replaces two-column layout) ── */}
            {isFullWidthChartTab(activeTab) && (
              <div
                className={
                  isChartDockTab(activeTab)
                    ? `${isMobile ? dockStyles.layoutStack : dockStyles.layout} fade-up`
                    : 'fade-up'
                }
                style={{ width: '100%' }}
              >
                {isChartDockTab(activeTab) && (
                  <WorkspaceChartDock
                    chart={chart}
                    userPlan={userPlan}
                    moonNakIndex={moonNakIndex}
                    tithiNumber={tithiNumber}
                    varaNumber={varaNumber}
                    transitGrahas={transitGrahas}
                    pins={pins}
                    onOpenLibrary={() => {
                      pins.setPickerOpen(false)
                      setPinLibraryOpen(true)
                    }}
                    compact={isMobile}
                    footer={
                      <WorkspaceInsightDrawers
                        chart={chart}
                        userPlan={userPlan}
                        savedChartId={savedChartId}
                        authenticated={status === 'authenticated'}
                        onSaveChart={() => { void handleSave('regular') }}
                      />
                    }
                  />
                )}
                <div
                  className={isFlushPaddingChartTab(activeTab) ? '' : 'panel'}
                  style={{ padding: isFlushPaddingChartTab(activeTab) ? '0' : '0.65rem', width: '100%', minWidth: 0 }}
                >
                  {renderFullWidthPanel(activeTab, chart, userPlan)}
                </div>
              </div>
            )}

             {/* Laptop one-screen view: charts, planets, dasha, ashtakavarga, shadbala */}
             {oneScreenActive && (
               <div className="one-screen-grid fade-up">
                 <div className="one-screen-cell one-screen-charts">
                   <VargaSwitcher
                     vargas={chart.vargas}
                     vargaLagnas={chart.vargaLagnas ?? {}}
                     ascRashi={chart.lagnas.ascRashi}
                     lagnas={chart.lagnas}
                     arudhas={chart.arudhas}
                     userPlan={userPlan}
                     moonNakIndex={moonNakIndex}
                     tithiNumber={tithiNumber}
                     varaNumber={varaNumber}
                     onActiveVargaChange={setChartActiveVarga}
                     transitGrahas={(pinTransitGrahas ?? transitGrahas) ?? undefined}
                     comparisonGrahas={pinComparisonGrahas}
                     chart={chart}
                     transitMoonLon={todayPanchang?.moonLongitudeSidereal}
                     compact
                   />
                 </div>
                 <div className="one-screen-cell one-screen-planets">{renderDesktopDashboardCard('planetary', chart)}</div>
                 <div className="one-screen-cell one-screen-dasha">{renderDashaCompactCard(chart)}</div>
                 <div className="one-screen-cell one-screen-av">{renderDashAshtakCard(chart)}</div>
                 <div className="one-screen-cell one-screen-sb">{renderDashShadbalaCard(chart)}</div>
               </div>
             )}

             {/* Responsive: Dominant CHART | Tab Analysis — hidden when full-width workspace active */}
             {!isFullWidthChartTab(activeTab) && !oneScreenActive && <div
               className="chart-layout-grid"
               style={activeTab === 'dasha-interpretation' ? { gridTemplateColumns: '1fr' } : undefined}
             >
               {/* LEFT: Dominant chart area (Primary Focus) */}
               <div style={{ 
                 flex: activeTab === 'dasha-interpretation' ? '1 1 100%' : '1 1 460px', 
                 minWidth: activeTab === 'dasha-interpretation' ? '100%' : 'min(100%, 380px)', 
                 maxWidth: activeTab === 'dasha-interpretation' ? '100%' : undefined,
                 display: 'flex', 
                 flexDirection: 'column', 
                 gap: '1rem',
               }}>
                  <PinnedOverlayChip pins={pins} timeZone={chart.meta.timezone} />
                  <TransitOverlay natalChart={chart} onTransitLoad={setTransitGrahas} />
                  <VargaSwitcher
                     vargas={chart.vargas}
                     vargaLagnas={chart.vargaLagnas ?? {}}
                     ascRashi={chart.lagnas.ascRashi}
                     lagnas={chart.lagnas}
                     arudhas={chart.arudhas}
                     userPlan={userPlan}
                     moonNakIndex={moonNakIndex}
                     tithiNumber={tithiNumber}
                     varaNumber={varaNumber}
                     onActiveVargaChange={setChartActiveVarga}
                     mobileSelectedVarga={chartActiveVarga}
                     onMobileSelectedVargaChange={setChartActiveVarga}
                     hideMobileSelector={isMobile}
                     transitGrahas={(pinTransitGrahas ?? transitGrahas) ?? undefined}
                     comparisonGrahas={pinComparisonGrahas}
                     chart={chart}
                     transitMoonLon={todayPanchang?.moonLongitudeSidereal}
                  />

                  <DashaInterpretationTab s={s} r={r} chart={chart} />

                  {/* ── MOBILE DASHBOARD CONTENT ─────────────────────── */}
                  <MobileDashboard s={s} r={r} chart={chart} />

                  {/* Bottom tab bar rendered via portal — see below */}

                  {activeTab === 'dashboard' && !isMobile && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {leftDashboardCards.map((cardId) => (
                        <div key={cardId} {...makeDesktopCardContainerProps(cardId)}>
                          {renderDesktopDashboardCard(cardId, chart)}
                        </div>
                      ))}
                    </div>
                  )}
               </div>

               {/* RIGHT: Active Tab Content (Sidebar Analysis) — hidden on mobile dashboard */}
              <AnalysisSidebar s={s} r={r} chart={chart} />
             </div>}  {/* end chart-layout-grid conditional */}

              {/* BOTTOM: Full-width all dashas below chart + sidebar */}
              {activeTab === 'dasha' && (
                <div className="panel fade-up" style={{ marginTop: '0.75rem' }}>
                  <div className="panel-header">
                    <span>{tw('allDashas')}</span>
                    <ExportPdfButton
                      chart={chart}
                      compact
                      label={tw('dashaPdf')}
                      title={tw('dashaPdfTitle')}
                    />
                  </div>
                  <div style={{ padding: '0.5rem 0.65rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
                    {([
                      { id: 'vimshottari', label: vimshottariTribhagi ? tw('dasha.tribhagi') : tw('dasha.vimshottari'), nodes: vimshottariNodes },
                      { id: 'yogini', label: tw('dasha.yogini'), nodes: chart.dashas.yogini ?? [] },
                      { id: 'chara', label: tw('dasha.chara'), nodes: chart.dashas.chara ?? [] },
                      { id: 'chara_fe', label: tw('dasha.chara_fe'), nodes: chart.dashas.chara_fe ?? [] },
                      { id: 'mandook', label: tw('dasha.mandook'), nodes: chart.dashas.mandook ?? [] },
                      { id: 'sthir', label: tw('dasha.sthir'), nodes: chart.dashas.sthir ?? [] },
                      { id: 'ashtottari', label: tw('dasha.ashtottari'), nodes: chart.dashas.ashtottari ?? [] },
                      { id: 'kalachakra', label: tw('dasha.kalachakra'), nodes: chart.dashas.kalachakra ?? [] },
                    ] as const).map((system) => (
                      <div
                        key={system.id}
                        style={{
                          border: '1px solid var(--border-soft)',
                          borderRadius: 8,
                          background: 'var(--surface-1)',
                          overflow: 'hidden',
                        }}
                      >
                        <div style={{ padding: '0.4rem 0.55rem', borderBottom: '1px solid var(--border-soft)', fontSize: 'var(--text-2xs)', fontWeight: 600, letterSpacing: 0, color: 'var(--text-muted)', textTransform: 'none' }}>
                          {system.label}
                        </div>
                        <div style={{ padding: '0.4rem 0.45rem' }}>
                          {system.nodes.length > 0 ? (
                            system.id === 'yogini' ? (
                              <YoginiDashaBlock
                                nodes={system.nodes}
                                birthDate={birthUtcFromMeta(chart.meta)}
                                timezone={chart.meta.timezone}
                              />
                            ) : (
                              <DashaTree
                                nodes={system.nodes}
                                birthDate={new Date(chart.meta.birthDate)}
                                showNakshatra={system.id === 'vimshottari' && vimshottariTribhagi}
                                tribhagi={system.id === 'vimshottari' && vimshottariTribhagi}
                                maxDepth={system.id === 'vimshottari' ? (userPlan !== 'free' ? 6 : 4) : 3}
                              />
                            )
                          ) : (
                            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', padding: '0.55rem', textAlign: 'center' }}>
                              {tw('dashaUnavailable')}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

               {/* BOTTOM: Full-width Shadbala below charts */}
               {activeTab === 'shadbala' && (
                 <div className="panel fade-up" style={{ marginTop: '0.75rem' }}>
                   <div className="panel-header"><span>{tw('shadbalaStrength')}</span></div>
                   <div style={{ padding: '0.5rem 0.65rem' }}>
                     {chart.shadbala ? (
                       <ShadbalaTable
                         shadbala={chart.shadbala}
                         dashaNodes={vimshottariNodes}
                         grahas={chart.grahas}
                         ascRashi={chart.lagnas.ascRashi}
                       />
                     ) : (
                       <div style={{ color: 'var(--text-muted)', fontStyle: 'normal', fontSize: 'var(--text-xs)' }}>{tw('recalcShadbala')}</div>
                     )}
                   </div>
                 </div>
               )}

               {/* BOTTOM: Full-width Bhava Bala below charts */}
               {activeTab === 'bhava-bala' && (
                 <div className="panel fade-up" style={{ marginTop: '0.75rem' }}>
                   <div className="panel-header"><span>{tBhava('panelTitle')}</span></div>
                   <div style={{ padding: '0.5rem 0.65rem' }}>
                     {chart.bhavaBala ? <BhavaBalaTable bhavaBala={chart.bhavaBala} chart={chart} /> : <div style={{ color: 'var(--text-muted)', fontStyle: 'normal', fontSize: 'var(--text-xs)' }}>{tw('recalcBhavaBala')}</div>}
                   </div>
                 </div>
               )}

                {/* BOTTOM: Full-width Ashtakavarga below charts */}
                {activeTab === 'ashtakavarga' && (
                  <div className="panel fade-up" style={{ marginTop: '0.75rem' }}>
                    <div className="panel-header"><span>{tw('ashtakavargaIntelligence')}</span></div>
                    <div style={{ padding: '0.5rem 0.65rem' }}>
                     {chart.ashtakavarga ? <AshtakavargaGrid userPlan={userPlan} ashtakavarga={chart.ashtakavarga} ascRashi={chart.lagnas.ascRashi ?? 1} transitGrahas={transitGrahas ?? chart.grahas} ayanamsha={chart.meta.settings.ayanamsha} grahas={chart.grahas} janmaNakshatraIndex={chart.grahas.find(g => g.id === 'Mo')?.nakshatraIndex} dashaLord={getCurrentMahaDashaLord(chart) ?? undefined} /> : <div style={{ color: 'var(--text-muted)', fontStyle: 'normal', fontSize: 'var(--text-xs)' }}>{tw('recalcAshtakavarga')}</div>}
                    </div>
                  </div>
                )}

                {/* BOTTOM: Full-width Vimsopaka below charts */}
                {activeTab === 'vimsopaka' && (
                  <div className="panel fade-up" style={{ marginTop: '0.75rem' }}>
                    <div className="panel-header"><span>{tVim('title')}</span></div>
                    {chart.vimsopaka ? <VimsopakaBalaPanel vimsopaka={chart.vimsopaka} userPlan={userPlan} /> : <div style={{ color: 'var(--text-muted)', fontStyle: 'normal', padding: '0.75rem', fontSize: 'var(--text-xs)' }}>{tw('vimsopakaRecalc')}</div>}
                  </div>
                )}

                {/* BOTTOM: Dashboard Extended Details */}
                <DashboardDetails s={s} r={r} chart={chart} />
                <ShortcutsDialog open={s.shortcutsHelpOpen} onOpenChange={s.setShortcutsHelpOpen} />
            </PanelErrorBoundary>
             </div>
      ) : (
        <HomeLanding s={s} r={r} />
      )}

      <HomeFormDrawer s={s} r={r} />

      {pinLibraryOpen && (
        <SavedChartSelector
          onClose={() => setPinLibraryOpen(false)}
          onSelect={(saved) => {
            setPinLibraryOpen(false)
            void pinPartner(saved)
          }}
        />
      )}

      <MobileDashboardNav
        showMainNav={showMainDashBottomNav}
        showStrengthSubNav={showStrengthSubNav}
        strengthSubNavStacked={strengthSubNavStacked}
        mobileDashTab={mobileDashTab}
        highlightedDashTab={highlightedDashTab}
        activeStrengthSubTab={activeStrengthSubTab}
        strengthTabs={MOBILE_STRENGTH_TABS}
        onDashTabChange={handleDashTabChange}
        onStrengthSubTabChange={handleStrengthSubTab}
        onScrollToDashContent={() => scrollElementIntoMain(mobileDashContentRef.current)}
        onScrollToStrengthContent={() => {
          const el =
            activeTab === 'dashboard'
              ? mobileDashContentRef.current
              : analysisPanelRef.current
          scrollElementIntoMain(el)
        }}
      />

    </div>
  )
}

function HomeSuspenseFallback() {
  const { chart } = useChart()
  // Chart already hydrated (e.g. Open Chart calc-first) — avoid a second spinner.
  if (chart) return null
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <VedaanshLoader />
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSuspenseFallback />}>
      <HomeContent />
    </Suspense>
  )
}
