'use client'
// Home module-level pieces shared by HomeClient and its regions:
// lazy-loaded panels, constants and small helpers.
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { Grid3x3, Scale, Home, BarChart3 } from 'lucide-react'
import type { ChartOutput } from '@/types/astrology'

export const panelLoading = () => <PanelLoader />

export const BirthForm = dynamic(() => import('@/features/charts/BirthForm').then(m => m.BirthForm), { ssr: false })

export const VargaSwitcher = dynamic(() => import('@/features/chakra/VargaSwitcher').then(m => m.VargaSwitcher), { ssr: false, loading: panelLoading })

export const DashaTree = dynamic(() => import('@/features/dasha/DashaTree').then(m => m.DashaTree), { ssr: false, loading: panelLoading })

export const DashaVisualizer = dynamic(() => import('@/features/dasha/DashaVisualizer').then(m => m.DashaVisualizer), { ssr: false, loading: panelLoading })

export const YoginiInterpretationPanel = dynamic(() => import('@/features/dasha/YoginiInterpretationPanel').then(m => m.YoginiInterpretationPanel), { ssr: false, loading: panelLoading })

export const VimshottariInterpretationPanel = dynamic(() => import('@/features/dasha/DashaInterpretationPanel').then(m => m.VimshottariInterpretationPanel), { ssr: false, loading: panelLoading })

export const DashaInterpretationTeaserFromChart = dynamic(() => import('@/features/dasha/DashaInterpretationTeaser').then(m => m.DashaInterpretationTeaserFromChart), { ssr: false })

export const PersonalDayCard = dynamic(() => import('@/features/dashboard/PersonalDayCard').then(m => m.PersonalDayCard), { ssr: false })

export const GrahaTable = dynamic(() => import('@/features/planets/GrahaTable').then(m => m.GrahaTable), { ssr: false, loading: panelLoading })

export const AshtakavargaGrid = dynamic(() => import('@/features/ashtakavarga/AshtakavargaGrid').then(m => m.AshtakavargaGrid), { ssr: false, loading: panelLoading })

export const YogaList = dynamic(() => import('@/features/home/YogaList').then(m => m.YogaList), { ssr: false, loading: panelLoading })

export const TransitOverlay = dynamic(() => import('@/features/transit/TransitOverlay').then(m => m.TransitOverlay), { ssr: false, loading: panelLoading })

export const ShadbalaTable = dynamic(() => import('@/features/strength/ShadbalaTable').then(m => m.ShadbalaTable), { ssr: false, loading: panelLoading })

export const ShadbalaTotalChart = dynamic(() => import('@/features/strength/ShadbalaTable').then(m => m.ShadbalaTotalChart), { ssr: false })

export const ONE_SCREEN_KEY = 'vedaansh.oneScreenView'

export const BhavaBalaTable = dynamic(() => import('@/features/strength/BhavaBalaTable').then(m => m.BhavaBalaTable), { ssr: false, loading: panelLoading })

export const VimsopakaBalaPanel = dynamic(() => import('@/features/strength/VimsopakaBalaPanel').then(m => m.VimsopakaBalaPanel), { ssr: false, loading: panelLoading })

export const ActiveHousesCard = dynamic(() => import('@/features/dashboard/ActiveHousesCard').then(m => m.ActiveHousesCard), { ssr: false })

export const DoshaSnapshotCard = dynamic(() => import('@/features/dashboard/DashboardInsightCards').then(m => m.DoshaSnapshotCard), { ssr: false })

export const RemediesCard = dynamic(() => import('@/features/dashboard/DashboardInsightCards').then(m => m.RemediesCard), { ssr: false })

export const DivisionalSnapshotCard = dynamic(() => import('@/features/dashboard/DashboardInsightCards').then(m => m.DivisionalSnapshotCard), { ssr: false })

export const LifeHighlightsCard = dynamic(() => import('@/features/dashboard/DashboardInsightCards').then(m => m.LifeHighlightsCard), { ssr: false })
export const BspAheadCard = dynamic(() => import('@/features/dashboard/BspAheadCard').then(m => m.BspAheadCard), { ssr: false })

export const TodayPanchangCard = dynamic(() => import('@/features/dashboard/DashboardLiveCards').then(m => m.TodayPanchangCard), { ssr: false })

export const TransitSnapshotCard = dynamic(() => import('@/features/dashboard/DashboardLiveCards').then(m => m.TransitSnapshotCard), { ssr: false })

export const TodayBriefCard = dynamic(() => import('@/features/dashboard/TodayBriefCard').then(m => m.TodayBriefCard), { ssr: false })

export const ExportPdfButton = dynamic(() => import('@/features/charts/ExportPdfButton').then(m => m.ExportPdfButton), { ssr: false })

export const ChartWorkspaceToolbar = dynamic(
  () => import('@/features/home/ChartWorkspaceToolbar').then((m) => m.ChartWorkspaceToolbar),
  { ssr: false },
)

export const AstroDetailsPanel = dynamic(() => import('@/features/home/AstroDetailsPanel').then(m => m.AstroDetailsPanel), { ssr: false, loading: panelLoading })

export const NatalPanchangPanel = dynamic(() => import('@/features/panchang/NatalPanchangPanel').then(m => m.NatalPanchangPanel), { ssr: false, loading: panelLoading })

export const LandingStickyMobileCta = dynamic(() => import('@/features/home/LandingStickyMobileCta').then(m => m.LandingStickyMobileCta), { ssr: false })

export const AboutPreview = dynamic(() => import('@/features/about/AboutPreview').then(m => m.AboutPreview), { ssr: false })

export const LandingWorkspaceShowcase = dynamic(() => import('@/features/home/LandingWorkspaceShowcase').then(m => m.LandingWorkspaceShowcase), { ssr: false })

export const LandingAudience = dynamic(() => import('@/features/home/LandingAudience').then(m => m.LandingAudience), { ssr: false })

export const LandingTestimonials = dynamic(() => import('@/features/home/LandingTestimonials').then(m => m.LandingTestimonials), { ssr: false })

export const LandingPlans = dynamic(() => import('@/features/home/LandingPlans').then(m => m.LandingPlans), { ssr: false })

export const LandingGuides = dynamic(() => import('@/features/home/LandingGuidesInstall').then(m => m.LandingGuides), { ssr: false })

export const LandingAppGuide = dynamic(() => import('@/features/home/LandingGuidesInstall').then(m => m.LandingAppGuide), { ssr: false })

export const LandingInstallStrip = dynamic(() => import('@/features/home/LandingGuidesInstall').then(m => m.LandingInstallStrip), { ssr: false })

export const DailyHoroscope = dynamic(() => import('@/features/horoscope/DailyHoroscope').then(m => m.DailyHoroscope), { ssr: false })

export const SavedChartSelector = dynamic(
  () => import('@/features/charts/SavedChartSelector').then((m) => m.SavedChartSelector),
  { ssr: false },
)

export const MOBILE_STRENGTH_TABS = [
  { id: 'ashtakavarga' as const, icon: Grid3x3, label: 'Ashtaka' },
  { id: 'shadbala' as const, icon: Scale, label: 'Shadbala' },
  { id: 'bhava' as const, icon: Home, label: 'Bhava' },
  { id: 'vimsopaka' as const, icon: BarChart3, label: 'Vimsho' },
]

export function scrollElementIntoMain(el: HTMLElement | null) {
  if (!el) return
  const main = document.getElementById('main-content')
  if (main) {
    const mainRect = main.getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    const top = elRect.top - mainRect.top + main.scrollTop - 8
    main.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  } else {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

export const newUrlSession = {
  handled: false,
  /** Set when calculate succeeds; blocks remount from re-opening the blank form. */
  committed: false,
}

export function chartMatchesSearchParams(
  chart: import('@/types/astrology').ChartOutput | null,
  params: URLSearchParams,
): boolean {
  if (!chart) return false
  const name = params.get('name')
  const birthDate = params.get('birthDate')
  const birthTime = params.get('birthTime')
  const lat = params.get('lat')
  const lng = params.get('lng')
  if (!name || !birthDate || !birthTime || lat == null || lng == null) return false

  const norm = (t: string) => (/^\d{2}:\d{2}:\d{2}$/.test(t) ? t : `${t}:00`)
  return (
    chart.meta.name === name &&
    chart.meta.birthDate === birthDate &&
    norm(chart.meta.birthTime) === norm(birthTime) &&
    Math.abs(chart.meta.latitude - Number(lat)) < 1e-4 &&
    Math.abs(chart.meta.longitude - Number(lng)) < 1e-4
  )
}
