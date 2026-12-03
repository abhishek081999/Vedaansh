'use client'
// Home workspace state, effects and actions (chart, tabs, dashboard layout,
// mobile navigation, landing CTAs). The region components read from its result.
import { apiFetch } from '@/lib/query/api'
import { fetchPanchang } from '@/lib/query/panchang'
import { usePathname, useRouter } from '@/i18n/navigation'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { GRAHA_HI, termHi } from '@/i18n/jyotish'
import { Star, Compass, Layers } from 'lucide-react'
import { birthUtcFromMeta } from '@/lib/engine/dasha/hydrateChara'
import { useAppLayout } from '@/components/providers/LayoutProvider'
import { useChart } from '@/components/providers/ChartProvider'
import { routeAllowsWithoutChart } from '@/lib/chartGateRoutes'
import type { GrahaId, Rashi, ChartSettings } from '@/types/astrology'
import { DEFAULT_SETTINGS, GRAHA_NAMES } from '@/types/astrology'
import { track } from '@/lib/monitoring/analytics'
import { type MobileDashTab, type MobileStrengthSubTab } from '@/features/home/MobileDashboardNav'
import { useWorkspacePin } from '@/features/home/useWorkspacePin'
import { useTabUrlSync } from '@/features/home/useTabUrlSync'
import { useWorkspaceShortcuts } from '@/features/home/useWorkspaceShortcuts'
import { useChartActions } from '@/features/home/useChartActions'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { DashboardAvView, DASHBOARD_MASONRY_GAP } from '@/features/home/dashboard/DashboardSavChart'
import { useFetchCalculatedChart } from '@/features/charts/calculateQuery'
import { useMasonryGrid } from '@/hooks/useMasonryGrid'
import { isChartDockTab, isFullWidthChartTab, isStrengthAnalyticsTab } from '@/lib/ui/chartTabRegistry'
import { ONE_SCREEN_KEY, scrollElementIntoMain, newUrlSession } from './homeShared'

export function useHomeWorkspace() {

  const { data: session, status } = useSession()
  const fetchChart = useFetchCalculatedChart()
  const {
    chart,
    setChart,
    isFormOpen,
    setIsFormOpen,
    pendingDestination,
    setPendingDestination,
    skipUrlHydration,
    setSkipUrlHydration,
  } = useChart()
  const { activeTab, setActiveTab, openWorkspace } = useAppLayout()

  const userPlan = (session?.user?.plan ?? 'free')
  const [userPrefs, setUserPrefs] = useState<ChartSettings>(DEFAULT_SETTINGS)
  const [transitGrahas, setTransitGrahas] = useState<import('@/types/astrology').GrahaData[] | null>(null)
  const [pinLibraryOpen, setPinLibraryOpen] = useState(false)
  const pins = useWorkspacePin(chart)
  const { pinPartner, comparisonGrahas: pinComparisonGrahas, pinTransitGrahas } = pins
  const [dashaSystem, setDashaSystem] = useState<'vimshottari' | 'ashtottari' | 'kalachakra' | 'yogini' | 'chara' | 'chara_fe' | 'mandook' | 'sthir'>('vimshottari')
  const [dashaView, setDashaView] = useState<'graphics' | 'table'>('graphics')
  const [vimshottariTara, setVimshottariTara] = useState<string>('Mo')
  const [vimshottariTribhagi, setVimshottariTribhagi] = useState(false)
  const [chartActiveVarga, setChartActiveVarga] = useState<string>('D1')
  const [altVimshottari, setAltVimshottari] = useState<import('@/types/astrology').DashaNode[] | null>(null)

  const vimshottariNodes = useMemo(() => {
    if (!chart) return [] as import('@/types/astrology').DashaNode[]
    if (vimshottariTara === 'Mo' && !vimshottariTribhagi) return chart.dashas.vimshottari
    return altVimshottari ?? chart.dashas.vimshottari
  }, [chart, vimshottariTara, vimshottariTribhagi, altVimshottari])
  const [selectedAcgPlanets, setSelectedAcgPlanets] = useState<Set<any>>(new Set(['Su', 'Mo', 'Ju', 'Ve']))
  const [activeAcgParans, setActiveAcgParans] = useState<any[]>([])
  const [acgNatalData, setAcgNatalData] = useState<any[]>([])
  const liveSearchParams = useSearchParams()
  // `?tab=` is owned by useTabUrlSync. Strip it here so switching tabs does
  // not re-run the chart-loading effects below, which depend on searchParams.
  const searchKey = useMemo(() => {
    const p = new URLSearchParams(liveSearchParams.toString())
    p.delete('tab')
    return p.toString()
  }, [liveSearchParams])
  const searchParams = useMemo(() => new URLSearchParams(searchKey), [searchKey])
  const router = useRouter()
  const pathname = usePathname()
  const tHome = useTranslations('home')
  const tw = useTranslations('chart.workspace')
  const tAct = useTranslations('chart.actions')
  const tTab = useTranslations('chart.panelTabs')
  const hiLang = useLocale() === 'hi'
  const lt = (en: string) => (hiLang ? termHi(en) : en)
  const tStr = useTranslations('chart.strength')
  const tYoga = useTranslations('chart.yogas')
  const tBhava = useTranslations('chartTools.bhavaBala')
  const tVim = useTranslations('chartTools.vimsopaka')
  const gName = React.useCallback((id: string) => (hiLang ? GRAHA_HI[id as GrahaId] : GRAHA_NAMES[id as GrahaId]) ?? id, [hiLang])
  const urlChartId = searchParams.get('chartId')

  const [loading,    setLoading]    = useState(false)
  const [chartTags,  setChartTags]  = useState<string[]>([])
  const [defaultChart, setDefaultChart] = useState<any>(null)
  const [fetchingDefault, setFetchingDefault] = useState(false)
  const [birthFormKey, setBirthFormKey] = useState(0)
  const [freshNewChart, setFreshNewChart] = useState(false)

  // Own Chart loads without ?chartId= — still treat it as a library chart when birth data matches
  const isNewChartSession = freshNewChart || searchParams.get('new') === 'true'
  const matchesOwnChart = Boolean(
    !isNewChartSession &&
    !urlChartId &&
    chart &&
    defaultChart?.chartId &&
    chart.meta.birthDate === defaultChart.birthDate &&
    chart.meta.birthTime === defaultChart.birthTime &&
    Number(chart.meta.latitude) === Number(defaultChart.latitude) &&
    Number(chart.meta.longitude) === Number(defaultChart.longitude),
  )
  const savedChartId = urlChartId || (matchesOwnChart ? String(defaultChart.chartId) : null)
  const isSavedChart = Boolean(savedChartId && status === 'authenticated')
  const isDefaultChart = Boolean(
    status === 'authenticated' &&
    savedChartId &&
    defaultChart?.chartId &&
    String(defaultChart.chartId) === String(savedChartId),
  )
  const {
    saving,
    saveDone,
    shareCopied,
    crmSaving,
    crmDone,
    notice: actionNotice,
    dismissNotice: dismissActionNotice,
    toast: actionToast,
    dismissToast: dismissActionToast,
    handleSave,
    handleShare,
    handleSaveToCRM,
  } = useChartActions({
    chart,
    chartTags,
    savedChartId,
    isSavedChart,
    hindi: hiLang,
    onSavedNew: (chartId) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('chartId', chartId)
      router.replace(`?${params.toString()}`, { scroll: false })
    },
  })
  useTabUrlSync(activeTab, setActiveTab, Boolean(chart), searchKey)
  useWorkspaceShortcuts({
    enabled: Boolean(chart) && !isFormOpen,
    activeTab,
    openTab: openWorkspace,
    onSave: status === 'authenticated' && !saving && !saveDone ? () => { void handleSave('regular') } : undefined,
    // Pins show in the dock and above the two-column chart; other full-width tabs don't overlay them.
    onPinTransit: isChartDockTab(activeTab) || !isFullWidthChartTab(activeTab)
      ? () => { void pins.pinTransit() }
      : undefined,
  })
  const [settingDefault, setSettingDefault] = useState(false)
  const [todayPanchang,   setTodayPanchang]   = useState<import('@/types/astrology').PanchangData | null>(null)
  const [dashExpandAv, setDashExpandAv] = useState(false)
  const [dashboardAvView, setDashboardAvView] = useState<DashboardAvView>('sav')
  const [dashExpandShad, setDashExpandShad] = useState(false)
  const [dashExpandBhava, setDashExpandBhava] = useState(false)
  const [dashExpandVim, setDashExpandVim] = useState(false)
  const [dashExpandPanchang, setDashExpandPanchang] = useState(false)
  const [dashExpandYogas, setDashExpandYogas] = useState(false)
  const [expandGraha, setExpandGraha] = useState(false)
  const [expandAstro, setExpandAstro] = useState(false)
  const [planetaryDetailTab, setPlanetaryDetailTab] = useState<'planets' | 'dasha'>('planets')
  const [desktopDashboardCardOrder, setDesktopDashboardCardOrder] = useState<Array<'summary' | 'cosmic' | 'planetary' | 'astronomical'>>([
    'summary',
    'astronomical',
    'planetary',
    'cosmic',
  ])
  const [draggingDashboardCard, setDraggingDashboardCard] = useState<'summary' | 'cosmic' | 'planetary' | 'astronomical' | null>(null)

  const [isMobile, setIsMobile] = useState(false)
  const [oneScreen, setOneScreen] = useState(false)
  useEffect(() => {
    try { setOneScreen(window.localStorage.getItem(ONE_SCREEN_KEY) === '1') } catch { /* storage unavailable */ }
  }, [])
  const toggleOneScreen = React.useCallback(() => {
    setOneScreen((v) => {
      const next = !v
      try { window.localStorage.setItem(ONE_SCREEN_KEY, next ? '1' : '0') } catch { /* storage unavailable */ }
      return next
    })
  }, [])
  const [isPhone, setIsPhone] = useState(false)
  const [mobileChartActionsOpen, setMobileChartActionsOpen] = useState(false)
  const [mobileDashCategory, setMobileDashCategory] = useState<'astrology' | 'panchang' | 'nakshatra' | 'advanced'>('astrology')
  const [mobileDashTab, setMobileDashTab] = useState<MobileDashTab>('overview')
  const [mobileStrengthTab, setMobileStrengthTab] = useState<'shadbala' | 'bhava' | 'vimsopaka' | 'ashtakavarga'>('ashtakavarga')
  const mobileDashContentRef = useRef<HTMLDivElement>(null)
  const analysisPanelRef = useRef<HTMLDivElement>(null)
  const dashboardMasonryRef = useMasonryGrid<HTMLDivElement>(DASHBOARD_MASONRY_GAP)
  const skipMobileDashScrollRef = useRef(true)
  const skipStrengthScrollRef = useRef(true)
  const prevActiveTabRef = useRef(activeTab)
  const skipOverviewResetRef = useRef(false)

  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < BREAKPOINTS.lg)
      setIsPhone(window.innerWidth < BREAKPOINTS.md)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    try {
      setMobileChartActionsOpen(localStorage.getItem('vedaansh-mobile-chart-actions') === 'true')
    } catch {
      /* ignore */
    }
  }, [])

  const toggleMobileChartActions = () => {
    setMobileChartActionsOpen((open) => {
      const next = !open
      try {
        localStorage.setItem('vedaansh-mobile-chart-actions', String(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }

  // Chart stays on top; bottom-bar tabs scroll the panel below into view (not page top).
  useEffect(() => {
    if (!isMobile || activeTab !== 'dashboard') return
    if (skipMobileDashScrollRef.current) {
      skipMobileDashScrollRef.current = false
      return
    }
    const id = window.requestAnimationFrame(() => {
      scrollElementIntoMain(mobileDashContentRef.current)
    })
    return () => window.cancelAnimationFrame(id)
  }, [mobileDashTab, isMobile, activeTab])

  const isStrengthAnalyticsTabActive = isStrengthAnalyticsTab(activeTab)
  const showStrengthSubNav = isMobile && !!chart && (
    (activeTab === 'dashboard' && mobileDashTab === 'strengths') ||
    isStrengthAnalyticsTabActive
  )
  const showMainDashBottomNav = isMobile && !!chart
  const strengthSubNavStacked = showMainDashBottomNav && showStrengthSubNav
  const highlightedDashTab: MobileDashTab | null =
    activeTab === 'dashboard' ? mobileDashTab : null

  const handleDashTabChange = (tab: MobileDashTab) => {
    skipOverviewResetRef.current = true
    setActiveTab('dashboard')
    setMobileDashTab(tab)
  }

  // Sidenav / KP Dashboard link → land on overview (not a stale section tab).
  useEffect(() => {
    const prev = prevActiveTabRef.current
    prevActiveTabRef.current = activeTab
    if (activeTab !== 'dashboard' || prev === 'dashboard') return
    if (skipOverviewResetRef.current) {
      skipOverviewResetRef.current = false
      return
    }
    setMobileDashTab('overview')
  }, [activeTab])

  const activeStrengthSubTab: MobileStrengthSubTab = useMemo(() => {
    if (activeTab === 'ashtakavarga') return 'ashtakavarga'
    if (activeTab === 'shadbala') return 'shadbala'
    if (activeTab === 'bhava-bala') return 'bhava'
    if (activeTab === 'vimsopaka') return 'vimsopaka'
    return mobileStrengthTab
  }, [activeTab, mobileStrengthTab])

  const handleStrengthSubTab = (id: MobileStrengthSubTab) => {
    if (activeTab === 'dashboard') {
      setMobileStrengthTab(id)
    } else {
      const map = { ashtakavarga: 'ashtakavarga', shadbala: 'shadbala', bhava: 'bhava-bala', vimsopaka: 'vimsopaka' } as const
      setActiveTab(map[id])
    }
  }

  useEffect(() => {
    if (!isMobile || !showStrengthSubNav) return
    if (skipStrengthScrollRef.current) {
      skipStrengthScrollRef.current = false
      return
    }
    const id = window.requestAnimationFrame(() => {
      const el =
        activeTab === 'dashboard'
          ? mobileDashContentRef.current
          : analysisPanelRef.current
      scrollElementIntoMain(el)
    })
    return () => window.cancelAnimationFrame(id)
  }, [activeStrengthSubTab, isMobile, showStrengthSubNav, activeTab])

  const dashboardAshtakSummary = useMemo(() => {
    if (!chart?.ashtakavarga) return null
    const isSav = dashboardAvView === 'sav'
    const values = isSav
      ? chart.ashtakavarga.sav
      : (chart.ashtakavarga.bav[dashboardAvView]?.bindus ?? Array(12).fill(0))
    const total = isSav
      ? chart.ashtakavarga.savTotal
      : (chart.ashtakavarga.bav[dashboardAvView]?.total ?? values.reduce((a, b) => a + b, 0))
    const signs = values.map((val, i) => ({ sign: (i + 1) as Rashi, val }))
    const sorted = [...signs].sort((a, b) => b.val - a.val)
    const planetName = isSav ? null : gName(dashboardAvView)
    return {
      isSav,
      mode: (isSav ? 'sav' : 'bav') as 'sav' | 'bav',
      values,
      title: isSav ? tStr('sav') : tStr('bav', { planet: planetName ?? '' }),
      totalLabel: isSav ? tStr('savTotal') : tStr('bavTotal'),
      total,
      avg: (total / 12).toFixed(1),
      highest: sorted[0],
      lowest: sorted[sorted.length - 1],
    }
  }, [chart, dashboardAvView, gName, tStr])

  const dashboardBhavaBalaSummary = useMemo(() => {
    if (!chart?.bhavaBala?.houses) return null
    const strongestHouse = chart.bhavaBala.strongestHouse
    const weakestHouse = chart.bhavaBala.weakestHouse
    const strong = chart.bhavaBala.houses[strongestHouse]
    const weak = chart.bhavaBala.houses[weakestHouse]
    if (!strong || !weak) return null
    const totals = Object.values(chart.bhavaBala.houses).map((h) => h.totalRupa)
    const avgRupa = totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : null
    return {
      strongestHouse,
      weakestHouse,
      strongTotal: strong.totalRupa.toFixed(2),
      weakTotal: weak.totalRupa.toFixed(2),
      avgRupa: avgRupa != null ? avgRupa.toFixed(2) : '—',
      spreadRupa: (strong.totalRupa - weak.totalRupa).toFixed(2),
    }
  }, [chart])

  const dashboardVimsopakaSummary = useMemo(() => {
    if (!chart?.vimsopaka?.planets) return null
    const v = chart.vimsopaka
    const board = v.leaderboard?.length ? v.leaderboard : []
    const top3 = board.slice(0, 3)
    const strongScore = v.planets[v.strongest]?.shodasvarga
    const weakScore = v.planets[v.weakest]?.shodasvarga
    return {
      strongest: gName(v.strongest),
      weakest: gName(v.weakest),
      strongScore: strongScore != null ? strongScore.toFixed(2) : '—',
      weakScore: weakScore != null ? weakScore.toFixed(2) : '—',
      avg: v.insights?.averageShodasvarga != null ? v.insights.averageShodasvarga.toFixed(2) : null,
      top3,
    }
  }, [chart, gName])

  const showSecondaryAnalysisColumn =
    activeTab === 'dashboard' ||
    activeTab === 'dasha' ||
    activeTab === 'panchang' ||
    activeTab === 'astro-details' ||
    activeTab === 'yogas' ||
    activeTab === 'arudhas' ||
    activeTab === 'ashtakavarga' ||
    activeTab === 'shadbala' ||
    activeTab === 'bhava-bala' ||
    activeTab === 'vimsopaka'

  const handleAcgPlanetsChange = React.useCallback((planets: Set<any>, parans: any[], rawNatal?: any[]) => {
    setSelectedAcgPlanets(prev => {
        if (prev.size === planets.size && Array.from(planets).every(p => prev.has(p))) return prev
        return planets
    })
    setActiveAcgParans(parans)
    if (rawNatal) setAcgNatalData(rawNatal)
  }, [])

  // 1. Fetch default chart if logged in (with client-side caching)
  useEffect(() => {
    if (status === 'authenticated') {
      // Check local cache first for instant load
      const cached = sessionStorage.getItem('jyotish_user_me')
      if (cached) {
        try {
          const data = JSON.parse(cached)
          if (data.success) {
            if (data.personalChart) setDefaultChart(data.personalChart)
            if (data.user?.preferences) {
              const prefs = data.user.preferences
              setUserPrefs(prev => ({
                ...prev,
                ...(prefs.defaultAyanamsha    ? { ayanamsha:    prefs.defaultAyanamsha    } : {}),
                ...(prefs.defaultHouseSystem  ? { houseSystem:  prefs.defaultHouseSystem  } : {}),
                ...(prefs.defaultNodeMode     ? { nodeMode:     prefs.defaultNodeMode     } : {}),
                karakaScheme: (prefs.karakaScheme === 8) ? 7 : (prefs.karakaScheme || 7),
                ...(prefs.showDegrees   != null ? { showDegrees:  prefs.showDegrees   } : {}),
                ...(prefs.showNakshatra != null ? { showNakshatra:prefs.showNakshatra } : {}),
                ...(prefs.showKaraka    != null ? { showKaraka:   prefs.showKaraka    } : {}),
              }))
            }
          }
        } catch (e) {
          sessionStorage.removeItem('jyotish_user_me')
        }
      }

      setFetchingDefault(true)
      apiFetch<{
        personalChart?: typeof defaultChart
        user?: { preferences?: Record<string, unknown> }
      }>('/api/user/me')
        .then(data => {
          // Update cache
          sessionStorage.setItem('jyotish_user_me', JSON.stringify(data))

          if (data.personalChart) {
            setDefaultChart(data.personalChart)
          }
          // Apply user preferences
          if (data.user?.preferences) {
            const prefs = data.user.preferences as {
              defaultAyanamsha?: string
              defaultChartStyle?: string
              defaultHouseSystem?: string
              defaultNodeMode?: string
              karakaScheme?: number
              showDegrees?: boolean
              showNakshatra?: boolean
              showKaraka?: boolean
            }
            setUserPrefs(prev => ({
              ...prev,
              ...(prefs.defaultAyanamsha    ? { ayanamsha:    prefs.defaultAyanamsha as ChartSettings['ayanamsha'] } : {}),
              ...(prefs.defaultChartStyle   ? { chartStyle:   prefs.defaultChartStyle as ChartSettings['chartStyle'] } : {}),
              ...(prefs.defaultHouseSystem  ? { houseSystem:  prefs.defaultHouseSystem as ChartSettings['houseSystem'] } : {}),
              ...(prefs.defaultNodeMode     ? { nodeMode:     prefs.defaultNodeMode as ChartSettings['nodeMode'] } : {}),
              karakaScheme: ((prefs.karakaScheme === 8) ? 7 : (prefs.karakaScheme || 7)) as ChartSettings['karakaScheme'],
              ...(prefs.showDegrees   != null ? { showDegrees:  prefs.showDegrees   } : {}),
              ...(prefs.showNakshatra != null ? { showNakshatra:prefs.showNakshatra } : {}),
              ...(prefs.showKaraka    != null ? { showKaraka:   prefs.showKaraka    } : {}),
            }))
          }
        })
        // Network blips (offline, dev server restarting) — keep the cached/default state.
        .catch(() => {})
        .finally(() => setFetchingDefault(false))
    }
  }, [status])

  // 1b. Fetch today's panchang for dashboard insights
  useEffect(() => {
    if (chart && activeTab === 'dashboard' && !todayPanchang) {
      const todayString = new Date().toISOString().split('T')[0]
      fetchPanchang({
        date: todayString,
        lat: chart.meta.latitude,
        lng: chart.meta.longitude,
        tz: chart.meta.timezone,
      })
        .then(setTodayPanchang)
        .catch(() => {})
    }
  }, [chart, activeTab, todayPanchang])

  // 2. Open blank form once URL is clean (?new=true) — avoids BirthForm
  // auto-submitting leftover name/birthDate/lat/lng from a saved chart URL.
  // Only clear chart on the first entry into ?new=true for this URL session.
  // Remounts (useSearchParams Suspense) must not wipe a chart just calculated.
  const isNewUrl = searchParams.get('new') === 'true'
  const hasBirthUrl = !!searchParams.get('name')
  useEffect(() => {
    if (!isNewUrl) {
      newUrlSession.handled = false
      newUrlSession.committed = false
      return
    }
    // Calculate already succeeded; wait for router to drop ?new= — do not reset UI.
    if (newUrlSession.committed) return
    if (!newUrlSession.handled) {
      newUrlSession.handled = true
      setChart(null)
      setChartTags([])
      setFreshNewChart(true)
      setBirthFormKey((k) => k + 1)
    }
    setIsFormOpen(true)
  }, [isNewUrl, setIsFormOpen, setChart])

  // Brand/logo cleared chart → allow URL auto-hydrate again only after params are gone.
  useEffect(() => {
    if (!hasBirthUrl && !isNewUrl && skipUrlHydration) {
      setSkipUrlHydration(false)
    }
  }, [hasBirthUrl, isNewUrl, skipUrlHydration, setSkipUrlHydration])

  async function handleSetDefault() {
    if (!chart || status !== 'authenticated' || settingDefault || isDefaultChart) return
    setSettingDefault(true)
    try {
      let chartId = savedChartId ? String(savedChartId) : null
      if (!chartId) {
        chartId = await handleSave('regular')
      }
      if (!chartId) return

      await apiFetch('/api/user/default-chart', { method: 'POST', json: { chartId } })
      setDefaultChart({
        chartId,
        name: chart.meta.name,
        birthDate: chart.meta.birthDate,
        birthTime: chart.meta.birthTime,
        birthPlace: chart.meta.birthPlace,
        latitude: chart.meta.latitude,
        longitude: chart.meta.longitude,
        timezone: chart.meta.timezone,
        settings: chart.meta.settings,
        tags: chartTags,
      })
    } catch (e) {
      console.error('Failed to set default chart', e)
    } finally {
      setSettingDefault(false)
    }
  }

  const startNewChart = React.useCallback(() => {
    // Navigate to a clean URL first so BirthForm never sees saved-chart query
    // params (name/birthDate/…). Opening the form before that remounts the form
    // against the old URL and auto-submits — chart "reloads" instead of going blank.
    newUrlSession.committed = false
    if (searchParams.get('new') === 'true') {
      newUrlSession.handled = true
      setChart(null)
      setChartTags([])
      setFreshNewChart(true)
      setBirthFormKey((k) => k + 1)
      setIsFormOpen(true)
      return
    }
    router.push('/?new=true')
  }, [router, searchParams, setChart, setIsFormOpen])

  useEffect(() => {
    if (!chart || (vimshottariTara === 'Mo' && !vimshottariTribhagi)) {
      setAltVimshottari(null)
      return
    }
    let refLon: number | null = null
    if (vimshottariTara === 'As') {
      refLon = chart.lagnas.ascDegree
    } else {
      const g = chart.grahas.find(g => g.id === vimshottariTara)
      if (g) refLon = g.lonSidereal
    }
    if (refLon === null) { setAltVimshottari(null); return }
    import('@/lib/engine/dasha/vimshottari').then(({ calcVimshottari }) => {
      const nodes = calcVimshottari(refLon!, birthUtcFromMeta(chart.meta), 6, undefined, {
        tribhagi: vimshottariTribhagi,
      })
      setAltVimshottari(nodes)
    })
  }, [chart, vimshottariTara, vimshottariTribhagi])

    const moonNakIndex = chart?.grahas.find((g) => g.id === 'Mo')?.nakshatraIndex ?? 0
  const tithiNumber  = chart?.panchang.tithi.number ?? 1
  const varaNumber   = chart?.panchang.vara.number  ?? 0

  const closeDrawer = React.useCallback(() => {
    setIsFormOpen(false)
    setFreshNewChart(false)
    setPendingDestination(null)
    newUrlSession.committed = false
    if (searchParams.get('new') === 'true') {
      const params = new URLSearchParams(searchParams.toString())
      params.delete('new')
      const p = params.toString()
      // Unprefixed path from next-intl; its router adds /hi back when needed.
      router.replace(p ? `?${p}` : pathname, { scroll: false })
    }
  }, [searchParams, router, pathname, setIsFormOpen, setPendingDestination])

  // Load hashtags when opening a saved chart from My Charts (chartId in URL)
  useEffect(() => {
    const chartId = searchParams.get('chartId')
    if (!chartId || status !== 'authenticated') return

    let cancelled = false
    apiFetch<{ chart?: { tags?: string[] } }>(`/api/chart/${chartId}`)
      .then(json => {
        if (!cancelled && Array.isArray(json.chart?.tags)) {
          setChartTags(json.chart.tags)
        }
      })
      .catch(() => {})

    return () => { cancelled = true }
  }, [searchParams, status])

  // Hashtags from default / personal chart profile
  useEffect(() => {
    if (searchParams.get('chartId')) return
    if (searchParams.get('new') === 'true') {
      setChartTags([])
      return
    }
    if (searchParams.get('name')) {
      setChartTags([])
      return
    }
    if (Array.isArray(defaultChart?.tags)) {
      setChartTags(defaultChart.tags)
    }
  }, [defaultChart, searchParams])

  const openAstrologyApp = React.useCallback(() => {
    newUrlSession.committed = false
    if (searchParams.get('new') === 'true') {
      newUrlSession.handled = true
      setChart(null)
      setChartTags([])
      setFreshNewChart(true)
      setBirthFormKey((k) => k + 1)
      setIsFormOpen(true)
      return
    }
    router.push('/?new=true')
  }, [router, searchParams, setChart, setIsFormOpen])

  const openSectionWithChartGate = React.useCallback((href: string, e?: React.MouseEvent<HTMLElement>) => {
    if (routeAllowsWithoutChart(href)) {
      return
    }

    const isAstrologyTarget = href === '/' || href.startsWith('/?')
    if (!chart && !isAstrologyTarget) {
      e?.preventDefault()
      setPendingDestination(href)
      newUrlSession.committed = false
      if (searchParams.get('new') === 'true') {
        newUrlSession.handled = true
        setChart(null)
        setChartTags([])
        setFreshNewChart(true)
        setBirthFormKey((k) => k + 1)
        setIsFormOpen(true)
      } else {
        router.push('/?new=true')
      }
      return
    }
    if (!chart && isAstrologyTarget) {
      e?.preventDefault()
      newUrlSession.committed = false
      if (searchParams.get('new') === 'true') {
        newUrlSession.handled = true
        setChart(null)
        setChartTags([])
        setFreshNewChart(true)
        setBirthFormKey((k) => k + 1)
        setIsFormOpen(true)
      } else {
        router.push('/?new=true')
      }
    }
  }, [chart, router, searchParams, setChart, setIsFormOpen, setPendingDestination])

  const openMyDefaultChart = React.useCallback(async () => {
    if (!defaultChart) {
      router.push('/?new=true')
      return
    }
    const fallbackParams = new URLSearchParams({
      name: String(defaultChart.name ?? ''),
      birthDate: String(defaultChart.birthDate ?? ''),
      birthTime: String(defaultChart.birthTime ?? ''),
      birthPlace: String(defaultChart.birthPlace ?? ''),
      lat: String(defaultChart.latitude ?? ''),
      lng: String(defaultChart.longitude ?? ''),
      tz: String(defaultChart.timezone ?? ''),
    })
    if (defaultChart.chartId) fallbackParams.set('chartId', String(defaultChart.chartId))

    setLoading(true)
    try {
      const data = await fetchChart({
        ...defaultChart,
        settings: { ...userPrefs, ...defaultChart.settings },
      })
      setChart(data)
      setFreshNewChart(false)
      if (Array.isArray(defaultChart?.tags)) {
        setChartTags(defaultChart.tags)
      }
      // Keep chartId in URL so edit form / save treat this as a library chart
      const params = new URLSearchParams({
        name: String(defaultChart.name ?? data.meta.name ?? ''),
        birthDate: String(defaultChart.birthDate ?? data.meta.birthDate),
        birthTime: String(defaultChart.birthTime ?? data.meta.birthTime),
        birthPlace: String(defaultChart.birthPlace ?? data.meta.birthPlace),
        lat: String(defaultChart.latitude ?? data.meta.latitude),
        lng: String(defaultChart.longitude ?? data.meta.longitude),
        tz: String(defaultChart.timezone ?? data.meta.timezone),
      })
      if (defaultChart.chartId) params.set('chartId', String(defaultChart.chartId))
      router.push(`/?${params.toString()}`)
      return
    } catch (error) {
      console.error('Default chart load failed', error)
      router.push(`/?${fallbackParams.toString()}`)
    } finally {
      setLoading(false)
    }
  }, [defaultChart, router, setChart, userPrefs, fetchChart])

  // Copy: messages/<locale>/home.json → why / how / ctaBand
  const landingWhyVedaansh = [
    { id: 'accuracy', title: tHome('why.pillars.accuracy.title'), detail: tHome('why.pillars.accuracy.detail'), icon: Compass },
    { id: 'workspace', title: tHome('why.pillars.workspace.title'), detail: tHome('why.pillars.workspace.detail'), icon: Layers },
    { id: 'consultation', title: tHome('why.pillars.consultation.title'), detail: tHome('why.pillars.consultation.detail'), icon: Star },
  ]

  const landingJourney = (['01', '02', '03'] as const).map((step) => ({
    step,
    title: tHome(`how.steps.${step}.title`),
    text: tHome(`how.steps.${step}.text`),
  }))

  const landingTrustStats = (['vargas', 'precision', 'free'] as const).map((id) => ({
    id,
    value: tHome(`why.stats.${id}.value`),
    label: tHome(`why.stats.${id}.label`),
  }))

  const landingVariant = searchParams.get('lpv') === 'b' ? 'b' : 'a'

  const trackLandingCta = React.useCallback((ctaName: string) => {
    const payload = {
      event: 'landing_cta_click',
      ctaName,
      variant: landingVariant,
      ts: Date.now(),
    }

    if (typeof window === 'undefined') return
    ;(window as any).__vedaanshLandingEvents = (window as any).__vedaanshLandingEvents ?? []
    ;(window as any).__vedaanshLandingEvents.push(payload)

    // Future-proof bridge for common analytics providers when connected.
    if (typeof (window as any).plausible === 'function') {
      ;(window as any).plausible('landing_cta_click', { props: { ctaName, variant: landingVariant } })
    }
    if (typeof (window as any).umami?.track === 'function') {
      ;(window as any).umami.track('landing_cta_click', { ctaName, variant: landingVariant })
    }
    track('landing_cta_click', { ctaName, variant: landingVariant })
  }, [landingVariant])

  const moveDashboardCard = (
    sourceCard: 'summary' | 'cosmic' | 'planetary' | 'astronomical',
    targetCard: 'summary' | 'cosmic' | 'planetary' | 'astronomical',
  ) => {
    if (sourceCard === targetCard) return
    setDesktopDashboardCardOrder((current) => {
      const sourceIndex = current.indexOf(sourceCard)
      const targetIndex = current.indexOf(targetCard)
      if (sourceIndex < 0 || targetIndex < 0) return current
      const updated = [...current]
      updated.splice(sourceIndex, 1)
      updated.splice(targetIndex, 0, sourceCard)
      return updated
    })
  }

  const makeDesktopCardContainerProps = (
    cardId: 'summary' | 'cosmic' | 'planetary' | 'astronomical',
  ) => ({
    draggable: true,
    onDragStart: () => setDraggingDashboardCard(cardId),
    onDragEnd: () => setDraggingDashboardCard(null),
    onDragOver: (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault() },
    onDrop: (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      if (!draggingDashboardCard) return
      moveDashboardCard(draggingDashboardCard, cardId)
      setDraggingDashboardCard(null)
    },
    style: {
      opacity: draggingDashboardCard === cardId ? 0.55 : 1,
      cursor: 'grab',
    },
  })

  const oneScreenActive = oneScreen && activeTab === 'dashboard' && !isMobile

  const leftDashboardCards = desktopDashboardCardOrder.slice(0, 2)
  const rightDashboardCards = desktopDashboardCardOrder.slice(2)
  const phoneQuickActionCount = status === 'authenticated' ? 4 : 3

  return {
    session,
    status,
    fetchChart,
    chart,
    setChart,
    isFormOpen,
    setIsFormOpen,
    pendingDestination,
    setPendingDestination,
    skipUrlHydration,
    setSkipUrlHydration,
    activeTab,
    setActiveTab,
    openWorkspace,
    userPlan,
    userPrefs,
    setUserPrefs,
    transitGrahas,
    setTransitGrahas,
    pinLibraryOpen,
    setPinLibraryOpen,
    pins,
    pinPartner,
    pinComparisonGrahas,
    pinTransitGrahas,
    dashaSystem,
    setDashaSystem,
    dashaView,
    setDashaView,
    vimshottariTara,
    setVimshottariTara,
    vimshottariTribhagi,
    setVimshottariTribhagi,
    chartActiveVarga,
    setChartActiveVarga,
    altVimshottari,
    setAltVimshottari,
    vimshottariNodes,
    selectedAcgPlanets,
    setSelectedAcgPlanets,
    activeAcgParans,
    setActiveAcgParans,
    acgNatalData,
    setAcgNatalData,
    liveSearchParams,
    searchKey,
    searchParams,
    router,
    pathname,
    tHome,
    tw,
    tAct,
    tTab,
    hiLang,
    lt,
    tStr,
    tYoga,
    tBhava,
    tVim,
    gName,
    urlChartId,
    loading,
    setLoading,
    chartTags,
    setChartTags,
    defaultChart,
    setDefaultChart,
    fetchingDefault,
    setFetchingDefault,
    birthFormKey,
    setBirthFormKey,
    freshNewChart,
    setFreshNewChart,
    isNewChartSession,
    matchesOwnChart,
    savedChartId,
    isSavedChart,
    isDefaultChart,
    saving,
    saveDone,
    shareCopied,
    crmSaving,
    crmDone,
    actionNotice,
    dismissActionNotice,
    actionToast,
    dismissActionToast,
    handleSave,
    handleShare,
    handleSaveToCRM,
    settingDefault,
    setSettingDefault,
    todayPanchang,
    setTodayPanchang,
    dashExpandAv,
    setDashExpandAv,
    dashboardAvView,
    setDashboardAvView,
    dashExpandShad,
    setDashExpandShad,
    dashExpandBhava,
    setDashExpandBhava,
    dashExpandVim,
    setDashExpandVim,
    dashExpandPanchang,
    setDashExpandPanchang,
    dashExpandYogas,
    setDashExpandYogas,
    expandGraha,
    setExpandGraha,
    expandAstro,
    setExpandAstro,
    planetaryDetailTab,
    setPlanetaryDetailTab,
    desktopDashboardCardOrder,
    setDesktopDashboardCardOrder,
    draggingDashboardCard,
    setDraggingDashboardCard,
    isMobile,
    setIsMobile,
    oneScreen,
    setOneScreen,
    toggleOneScreen,
    isPhone,
    setIsPhone,
    mobileChartActionsOpen,
    setMobileChartActionsOpen,
    mobileDashCategory,
    setMobileDashCategory,
    mobileDashTab,
    setMobileDashTab,
    mobileStrengthTab,
    setMobileStrengthTab,
    mobileDashContentRef,
    analysisPanelRef,
    dashboardMasonryRef,
    skipMobileDashScrollRef,
    skipStrengthScrollRef,
    prevActiveTabRef,
    skipOverviewResetRef,
    toggleMobileChartActions,
    isStrengthAnalyticsTabActive,
    showStrengthSubNav,
    showMainDashBottomNav,
    strengthSubNavStacked,
    highlightedDashTab,
    handleDashTabChange,
    activeStrengthSubTab,
    handleStrengthSubTab,
    dashboardAshtakSummary,
    dashboardBhavaBalaSummary,
    dashboardVimsopakaSummary,
    showSecondaryAnalysisColumn,
    handleAcgPlanetsChange,
    isNewUrl,
    hasBirthUrl,
    handleSetDefault,
    startNewChart,
    moonNakIndex,
    tithiNumber,
    varaNumber,
    closeDrawer,
    openAstrologyApp,
    openSectionWithChartGate,
    openMyDefaultChart,
    landingWhyVedaansh,
    landingJourney,
    landingTrustStats,
    landingVariant,
    trackLandingCta,
    moveDashboardCard,
    makeDesktopCardContainerProps,
    oneScreenActive,
    leftDashboardCards,
    rightDashboardCards,
    phoneQuickActionCount,
  }
}

export type HomeWorkspace = ReturnType<typeof useHomeWorkspace>
