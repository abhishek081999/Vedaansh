'use client'
// Region of the Home chart workspace. Reads what it needs from useHomeWorkspace().
import { ChartFormDrawer } from '@/features/home/ChartFormDrawer'
import { ChartSummary } from '@/features/home/ChartSummary'
import { isChartTabId } from '@/lib/ui/chartTabRegistry'
import { BirthForm, newUrlSession, chartMatchesSearchParams } from './homeShared'
import type { HomeWorkspace } from './useHomeWorkspace'
import type { DashboardRenderers } from './dashboardRenderers'

/** Birth form drawer (new chart, edit chart, saved charts). */
export function HomeFormDrawer({ s }: { s: HomeWorkspace; r: DashboardRenderers }) {
  const { status, chart, setChart, isFormOpen, setIsFormOpen, pendingDestination, setPendingDestination, skipUrlHydration, setSkipUrlHydration, setActiveTab, userPrefs, searchParams, router, setLoading, chartTags, setChartTags, defaultChart, fetchingDefault, birthFormKey, freshNewChart, setFreshNewChart, savedChartId, closeDrawer, reportSaveError, requestedTab, setRequestedTab } = s
  return (
    <>
      <ChartFormDrawer open={isFormOpen} onClose={closeDrawer}
        summary={chart ? <ChartSummary chart={chart} /> : undefined}
      >
            {(status === 'unauthenticated' || !fetchingDefault || !!searchParams.get('name') || !!searchParams.get('new') || freshNewChart) && (
              <BirthForm
                key={freshNewChart || searchParams.get('new') === 'true' ? `new-${birthFormKey}` : `edit-${savedChartId || birthFormKey}`}
                onResult={(data, save) => {
                  // Commit chart before URL sync so dashboard can render even if
                  // replace suspends HomeContent before searchParams update.
                  // Only while ?new=true is still in the URL: a chart hydrated from a
                  // link must not leave this set, or a later /?new=true is ignored.
                  newUrlSession.committed = new URLSearchParams(window.location.search).get('new') === 'true'
                  setSkipUrlHydration(false)
                  setChart(data)
                  if (save?.error) reportSaveError(save.error, data)
                  setFreshNewChart(false)
                  setLoading(false)
                  // A shared link (`?name=…&tab=house`) hydrates through this form:
                  // keep its tab. A tab picked in the sidenav before any chart
                  // existed opens next. Otherwise a new chart starts on the dashboard.
                  const urlTab = new URLSearchParams(window.location.search).get('tab')
                  setActiveTab(
                    isChartTabId(urlTab) && chartMatchesSearchParams(data, searchParams) ? urlTab
                      : requestedTab ?? 'dashboard',
                  )
                  setRequestedTab(null)
                  setIsFormOpen(false)

                  const params = new URLSearchParams(searchParams.toString())
                  params.delete('new')
                  params.set('name', data.meta.name)
                  params.set('birthDate', data.meta.birthDate)
                  params.set('birthTime', data.meta.birthTime)
                  params.set('birthPlace', data.meta.birthPlace)
                  params.set('lat', String(data.meta.latitude))
                  params.set('lng', String(data.meta.longitude))
                  params.set('tz', data.meta.timezone)
                  // Back/Forward re-hydrates from these params: keep gender with them.
                  if (data.meta.gender) params.set('gender', data.meta.gender)
                  else params.delete('gender')
                  // A first save from this form returns the new id: keep it so the
                  // toolbar offers Update (not a second Save) for this chart.
                  const chartId = save?.chartId ?? savedChartId
                  if (chartId) {
                    params.set('chartId', chartId)
                  } else {
                    params.delete('chartId')
                  }
                  const qs = `?${params.toString()}`
                  // Keep address bar in sync immediately; Next router may lag and
                  // briefly remount while still seeing ?new=true.
                  if (typeof window !== 'undefined') {
                    // Keep the current path (it carries the /hi prefix on Hindi pages).
                    window.history.replaceState(window.history.state, '', `${window.location.pathname}${qs}`)
                  }
                  router.replace(qs, { scroll: false })

                  if (pendingDestination) {
                    const destination = pendingDestination
                    setPendingDestination(null)
                    router.push(destination)
                  }
                }}
                onLoading={(isLoading) => {
                  // Avoid full-page "Recalculating…" when chart already matches URL (Open Chart path).
                  if (isLoading && chartMatchesSearchParams(chart, searchParams)) return
                  setLoading(isLoading)
                }}
                onSaveTagsChange={setChartTags}
                initialTags={chartTags}
                savedChartId={savedChartId}
                autoSubmit={
                  !skipUrlHydration &&
                  !!searchParams.get('name') &&
                  !chartMatchesSearchParams(chart, searchParams)
                }
                initialName="Untitled"
                initialData={
                  freshNewChart || searchParams.get('new') === 'true'
                    ? undefined
                    : chart ? {
                  name: chart.meta.name,
                  birthDate: chart.meta.birthDate,
                  birthTime: chart.meta.birthTime,
                  birthPlace: chart.meta.birthPlace,
                  latitude: chart.meta.latitude,
                  longitude: chart.meta.longitude,
                  timezone: chart.meta.timezone,
                  gender: chart.meta.gender,
                  settings: { 
                    ...userPrefs, 
                    ...chart.meta.settings,
                    karakaScheme: (chart.meta.settings?.karakaScheme === 8 || userPrefs.karakaScheme === 8) ? 7 : (chart.meta.settings?.karakaScheme || 7)
                  },
                } : (defaultChart ? {
                  ...defaultChart,
                  gender: (defaultChart as any).gender || 'male',
                  settings: {
                    ...defaultChart.settings,
                    karakaScheme: (defaultChart.settings?.karakaScheme === 8) ? 7 : (defaultChart.settings?.karakaScheme || 7)
                  }
                } : undefined)
                }
              />
            )}
      </ChartFormDrawer>
    </>
  )
}
