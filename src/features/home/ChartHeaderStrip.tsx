'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { LayoutDashboard } from 'lucide-react'
import type { ChartOutput } from '@/types/astrology'
import { ChartContextBar } from '@/components/ui/patterns'
import { ChartWorkspaceToolbar } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'

/** Compact strip above the chart: name, birth data, save / share / default actions. */
export function ChartHeaderStrip({ s, chart }: { s: HomeWorkspace; r: DashboardRenderers; chart: ChartOutput }) {
  const { status, setIsFormOpen, activeTab, userPlan, tw, chartTags, isSavedChart, isDefaultChart, saving, saveDone, shareCopied, crmSaving, crmDone, handleSave, handleShare, handleSaveToCRM, settingDefault, oneScreen, toggleOneScreen, isPhone, mobileChartActionsOpen, toggleMobileChartActions, handleSetDefault, startNewChart, phoneQuickActionCount } = s
  return (
    <>
      <div className="chart-header-row" style={isPhone ? { position: 'relative' } : undefined}>
              <div className={isPhone ? 'chart-header-name-line' : undefined} style={isPhone ? { position: 'relative', width: '100%' } : { flex: '1 1 auto', minWidth: 0 }}>
              <ChartContextBar
                chart={chart}
                tags={chartTags}
                isMobile={isPhone}
                mobileReserveRight={isPhone
                  ? (mobileChartActionsOpen ? '2.5rem' : `calc(4rem + ${phoneQuickActionCount} * 2.15rem)`)
                  : undefined}
                showDefaultStar={status === 'authenticated'}
                isDefaultChart={isDefaultChart}
                defaultStarBusy={settingDefault || saving}
                onSetDefault={handleSetDefault}
              />

              {isPhone && (
                <ChartWorkspaceToolbar
                  chart={chart}
                  variant="phone-chrome"
                  authenticated={status === 'authenticated'}
                  userPlan={userPlan}
                  isSavedChart={isSavedChart}
                  saving={saving}
                  saveDone={saveDone}
                  shareCopied={shareCopied}
                  crmSaving={crmSaving}
                  crmDone={crmDone}
                  mobileOpen={mobileChartActionsOpen}
                  onToggleMobile={toggleMobileChartActions}
                  onSave={() => { void handleSave('regular') }}
                  onShare={() => { void handleShare(true) }}
                  onEdit={() => setIsFormOpen(true)}
                  onNew={startNewChart}
                  onCrm={() => { void handleSaveToCRM() }}
                />
              )}
              </div>

              {isPhone && (
                <ChartWorkspaceToolbar
                  chart={chart}
                  variant="phone-panel"
                  authenticated={status === 'authenticated'}
                  userPlan={userPlan}
                  isSavedChart={isSavedChart}
                  saving={saving}
                  saveDone={saveDone}
                  shareCopied={shareCopied}
                  crmSaving={crmSaving}
                  crmDone={crmDone}
                  mobileOpen={mobileChartActionsOpen}
                  onToggleMobile={toggleMobileChartActions}
                  onSave={() => { void handleSave('regular') }}
                  onShare={() => { void handleShare(true) }}
                  onEdit={() => setIsFormOpen(true)}
                  onNew={startNewChart}
                  onCrm={() => { void handleSaveToCRM() }}
                />
              )}

              {!isPhone && (
                <ChartWorkspaceToolbar
                  chart={chart}
                  variant="desktop"
                  leading={activeTab === 'dashboard' ? (
                    <button
                      type="button"
                      onClick={toggleOneScreen}
                      aria-pressed={oneScreen}
                      title={tw('oneScreenHint')}
                      className={`btn ${oneScreen ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                    >
                      <LayoutDashboard size={14} strokeWidth={2} aria-hidden />
                      <span>{oneScreen ? tw('standardView') : tw('oneScreenView')}</span>
                    </button>
                  ) : undefined}
                  authenticated={status === 'authenticated'}
                  userPlan={userPlan}
                  isSavedChart={isSavedChart}
                  saving={saving}
                  saveDone={saveDone}
                  shareCopied={shareCopied}
                  crmSaving={crmSaving}
                  crmDone={crmDone}
                  onSave={() => { void handleSave('regular') }}
                  onShare={() => { void handleShare(false) }}
                  onEdit={() => setIsFormOpen(true)}
                  onNew={startNewChart}
                  onCrm={() => { void handleSaveToCRM() }}
                />
              )}
            </div>
    </>
  )
}
