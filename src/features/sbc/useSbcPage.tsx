'use client'
// SBC dashboard state: chart, transits, grid analysis, tabs and advisor search.
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { useState, useEffect, useMemo, useCallback, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { Grid3X3, TrendingUp, Globe, Flame, Zap, Heart, Pill, Sparkles, LineChart } from 'lucide-react'
import { BREAKPOINTS } from '@/lib/ui/breakpoints'
import { planMeetsUiGate } from '@/lib/ui/planGate'
import { useChart } from '@/components/providers/ChartProvider'
import { fetchTransitPlanets } from '@/lib/query/transit'
import { getSBCGrid, getPlanetsOnSBC, analyzeSBCExtended, PLANET_REMEDIES, nakFromLon, nameToNakshatra, getTithiInfo, type SBCCell, type SBCGrahaInput, type SBCAnalysisExtended, type LifeAreaKey } from '@/lib/engine/sarvatobhadra'
import { NAKSHATRA_NAMES } from '@/types/astrology'
import { GRAHA_HI, NAKSHATRA_HI } from '@/i18n/jyotish'
import { SBC_REMEDY_HI } from '@/lib/engine/locale/sbcUseCases.hi'
import type { GrahaId } from '@/types/astrology'
import { USE_CASES, computePlanetStatuses, assessSingleUseCase, assessCategory, getCategorySummaries, localizeUseCase } from '@/lib/engine/sbcUseCases'
import { todayIST, PLANET_NAME, RightTab, MobileView, isRightTabView } from './sbcShared'

export function useSbcPage() {

  const t = useTranslations('sbc')
  const tu = useTranslations('sbc.ui')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const pname = (id: string) => (hi ? GRAHA_HI[id as GrahaId] ?? PLANET_NAME[id] : PLANET_NAME[id]) ?? id
  const nakName = (idx: number) => (hi ? NAKSHATRA_HI[idx] : NAKSHATRA_NAMES[idx]?.split(' ')[0]) ?? ''
  const remedyOf = <T extends { planet: string }>(rem: T): T => {
    const h = hi ? SBC_REMEDY_HI[rem.planet] : undefined
    return h ? { ...rem, ...h } : rem
  }
  const howTags = { b: (chunks: ReactNode) => <b>{chunks}</b> }
  const { chart }  = useChart()
  const { data: session } = useSession()
  const userPlan = (session?.user?.plan ?? 'free')
  const canUseSbc = planMeetsUiGate(userPlan, 'gold')
  const showFull = canUseSbc
  const grid       = useMemo(() => getSBCGrid(), [])

  // State
  const [transitDate,   setTransitDate]   = useState(todayIST)
  const [transitRaw,    setTransitRaw]    = useState<SBCGrahaInput[]>([])
  const [sunLon,        setSunLon]        = useState<number | null>(null)
  const [moonLon,       setMoonLon]       = useState<number | null>(null)
  const [loading,       setLoading]       = useState(false)
  const [showTransits,  setShowTransits]  = useState(true)
  const [selectedCell,  setSelectedCell]  = useState<SBCCell | null>(null)
  const [queryName,     setQueryName]     = useState('')
  const [gridSize,      setGridSize]      = useState(700)
  const [fontScale,     setFontScale]     = useState(1.5)
  const [fontWeight,    setFontWeight]    = useState(600)
  const [rightTab,      setRightTab]      = useState<RightTab>('pulse')
  const [lifeTab,       setLifeTab]       = useState<LifeAreaKey>('wealth')
  const [isMobile,      setIsMobile]      = useState(false)
  const [mobileView,    setMobileView]    = useState<MobileView>('grid')
  const [showControls,  setShowControls]  = useState(false)

  // Life Advisor state
  const [advisorCat,    setAdvisorCat]    = useState('health')
  const [searchQuery,   setSearchQuery]   = useState('')
  const [expandedUC,    setExpandedUC]    = useState<string | null>(null)

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < BREAKPOINTS.lg)
    check(); window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  useEffect(() => {
    if (isMobile) setGridSize(Math.min(window.innerWidth - 32, 560))
    else           setGridSize(700)
  }, [isMobile])

  useEffect(() => {
    if (!isMobile) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [mobileView, isMobile])

  // Fetch transits
  const fetchTransits = useCallback(async (date: string) => {
    setLoading(true)
    try {
      const grahas = await fetchTransitPlanets({ date, ayanamsha: 'lahiri' })
      setTransitRaw(grahas)
      const su = grahas.find(g => g.id === 'Su')
      const mo = grahas.find(g => g.id === 'Mo')
      if (su) setSunLon(su.lonSidereal)
      if (mo) setMoonLon(mo.lonSidereal)
    } catch {} finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchTransits(transitDate) }, [transitDate, fetchTransits])

  // Derived data
  const natalGrahas = useMemo<SBCGrahaInput[]>(() => {
    if (!chart) return []
    return chart.grahas
      .filter(g => !['Ur', 'Ne', 'Pl'].includes(g.id))
      .map(g => ({ id: g.id, lonSidereal: g.lonSidereal }))
  }, [chart])

  const birthNakIdx = useMemo(() => {
    const mo = chart?.grahas.find(g => g.id === 'Mo')
    return mo ? nakFromLon(mo.lonSidereal) : undefined
  }, [chart])

  const nameNakIdx = useMemo(() => {
    if (!queryName.trim()) return undefined
    const n = nameToNakshatra(queryName.trim())
    return n !== null ? n : undefined
  }, [queryName])

  const natalOnGrid   = useMemo(() => getPlanetsOnSBC(natalGrahas, true),  [natalGrahas])
  const transitOnGrid = useMemo(() => showTransits ? getPlanetsOnSBC(transitRaw, false) : [], [transitRaw, showTransits])

  const analysis = useMemo<SBCAnalysisExtended | null>(() => {
    if (!transitRaw.length && !natalGrahas.length) return null
    return analyzeSBCExtended(
      natalGrahas,
      showTransits ? transitRaw : [],
      grid,
      birthNakIdx,
      nameNakIdx,
      lang,
    )
  }, [natalGrahas, transitRaw, showTransits, grid, birthNakIdx, nameNakIdx, lang])

  const tithi = useMemo(() => {
    if (sunLon === null || moonLon === null) return null
    return getTithiInfo(sunLon, moonLon, lang)
  }, [sunLon, moonLon, lang])

  const cellVedhas = useMemo(() => {
    if (!selectedCell || !analysis) return []
    return analysis.vedhas.filter(v =>
      (selectedCell.nakshatraIndex !== undefined && v.affectedNakshatras.includes(selectedCell.nakshatraIndex)) ||
      (selectedCell.rashiIndex !== undefined && v.affectedRashis.includes(selectedCell.rashiIndex))
    )
  }, [selectedCell, analysis])

  const pulse      = analysis?.financialPulse
  const pulseColor = pulse
    ? (pulse.score > 8 ? '#4db66a' : pulse.score < -8 ? '#e84040' : '#c9a84c')
    : '#888'

  const tithiColor = tithi
    ? (tithi.quality === 'best' ? '#4db66a' : tithi.quality === 'good' ? '#a3c65a' : tithi.quality === 'bad' ? '#e84040' : tithi.quality === 'special' ? '#9B59B6' : '#c9a84c')
    : '#888'

  const activeLifeArea = analysis?.lifeAreas.find(l => l.area === lifeTab)
  const birthRemedies  = analysis?.birthVedhas
    .filter(v => v.isMalefic)
    .map(v => PLANET_REMEDIES.find(r => r.planet === v.planet))
    .filter(Boolean) ?? []

  // ── Life Advisor computed data ─────────────────────────────
  const planetStatuses = useMemo(() => {
    if (!transitRaw.length || !analysis) return new Map()
    return computePlanetStatuses(transitRaw, analysis.vedhas)
  }, [transitRaw, analysis])

  const categorySummaries = useMemo(
    () => getCategorySummaries(planetStatuses, lang),
    [planetStatuses, lang],
  )

  const advisorResults = useMemo(() => {
    if (!planetStatuses.size) return []
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return USE_CASES
        .filter(uc => {
          const shown = localizeUseCase(uc, lang).label.toLowerCase()
          return shown.includes(q) || uc.label.toLowerCase().includes(q) || uc.cat.includes(q)
        })
        .map(uc => assessSingleUseCase(uc, planetStatuses, lang))
        .sort((a, b) => b.score - a.score)
    }
    return assessCategory(advisorCat, planetStatuses, lang)
  }, [advisorCat, planetStatuses, searchQuery, lang])

  const RIGHT_TABS: Array<[RightTab, string, string]> = [
    ['pulse',       '', t('page.tabs.pulse')],
    ['life',        '', t('page.tabs.life')],
    ['muhurta',     '', t('page.tabs.muhurta')],
    ['activations', '', t('page.tabs.activations')],
    ['body',        '', t('page.tabs.body')],
    ['remedies',    '', t('page.tabs.remedies')],
  ]

  const mobileTabs = [
    { id: 'grid' as const, icon: Grid3X3, label: t('page.tabs.grid') },
    { id: 'pulse' as const, icon: TrendingUp, label: t('page.tabs.pulse') },
    { id: 'life' as const, icon: Globe, label: t('page.tabs.life') },
    { id: 'muhurta' as const, icon: Flame, label: t('page.tabs.muhurta') },
    { id: 'activations' as const, icon: Zap, label: t('page.tabs.activations') },
    { id: 'body' as const, icon: Heart, label: t('page.tabs.body') },
    { id: 'remedies' as const, icon: Pill, label: t('page.tabs.fix') },
    { id: 'advisor' as const, icon: Sparkles, label: t('page.tabs.guide') },
    { id: 'market' as const, icon: LineChart, label: t('page.tabs.more') },
  ]

  const showLeftPanel = showFull && (!isMobile || mobileView === 'grid')
  const showGridDetails = showFull && (!isMobile || mobileView === 'grid')
  const showRightSection = showFull && (!isMobile || isRightTabView(mobileView))
  const showAdvisorSection = showFull && (!isMobile || mobileView === 'advisor')
  const showExtendedSection = showFull && (!isMobile || mobileView === 'market')
  const showFreeBirthCard = !showFull
  const activeRightTab: RightTab = isMobile && isRightTabView(mobileView) ? mobileView : rightTab

  const handleMobileTab = (id: MobileView) => {
    setMobileView(id)
    if (isRightTabView(id)) setRightTab(id)
  }

  return {
    t,
    tu,
    lang,
    hi,
    pname,
    nakName,
    remedyOf,
    howTags,
    chart,
    session,
    userPlan,
    canUseSbc,
    showFull,
    grid,
    transitDate,
    setTransitDate,
    transitRaw,
    setTransitRaw,
    sunLon,
    setSunLon,
    moonLon,
    setMoonLon,
    loading,
    setLoading,
    showTransits,
    setShowTransits,
    selectedCell,
    setSelectedCell,
    queryName,
    setQueryName,
    gridSize,
    setGridSize,
    fontScale,
    setFontScale,
    fontWeight,
    setFontWeight,
    rightTab,
    setRightTab,
    lifeTab,
    setLifeTab,
    isMobile,
    setIsMobile,
    mobileView,
    setMobileView,
    showControls,
    setShowControls,
    advisorCat,
    setAdvisorCat,
    searchQuery,
    setSearchQuery,
    expandedUC,
    setExpandedUC,
    fetchTransits,
    natalGrahas,
    birthNakIdx,
    nameNakIdx,
    natalOnGrid,
    transitOnGrid,
    analysis,
    tithi,
    cellVedhas,
    pulse,
    pulseColor,
    tithiColor,
    activeLifeArea,
    birthRemedies,
    planetStatuses,
    categorySummaries,
    advisorResults,
    RIGHT_TABS,
    mobileTabs,
    showLeftPanel,
    showGridDetails,
    showRightSection,
    showAdvisorSection,
    showExtendedSection,
    showFreeBirthCard,
    activeRightTab,
    handleMobileTab,
  }
}

export type SbcPageState = ReturnType<typeof useSbcPage>
