'use client'
// Compare page building blocks (saved chart loader) and constants.
import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import { useTranslations } from 'next-intl'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import { RASHI_HI } from '@/i18n/jyotish'
import type { KootaKey } from '@/lib/engine/ashtakoot'

export const panelLoading = () => <PanelLoader />

export const BirthForm = dynamic(() => import('@/features/charts/BirthForm').then(m => m.BirthForm), { ssr: false })

export const VargaSwitcher = dynamic(() => import('@/features/chakra/VargaSwitcher').then(m => m.VargaSwitcher), { ssr: false, loading: panelLoading })

export const DashaTree = dynamic(() => import('@/features/dasha/DashaTree').then(m => m.DashaTree), { ssr: false, loading: panelLoading })

export const AshtakavargaGrid = dynamic(() => import('@/features/ashtakavarga/AshtakavargaGrid').then(m => m.AshtakavargaGrid), { ssr: false, loading: panelLoading })

export const ShadbalaTable = dynamic(() => import('@/features/strength/ShadbalaTable').then(m => m.ShadbalaTable), { ssr: false, loading: panelLoading })

export const YogaList = dynamic(() => import('@/features/home/YogaList').then(m => m.YogaList), { ssr: false, loading: panelLoading })

export const CompatibilityDoshaPanel = dynamic(() => import('@/features/milan/CompatibilityDoshaPanel').then(m => m.CompatibilityDoshaPanel), { ssr: false, loading: panelLoading })

export const MilanDeepAnalysisPanel = dynamic(() => import('@/features/milan/MilanDeepAnalysisPanel').then(m => m.MilanDeepAnalysisPanel), { ssr: false, loading: panelLoading })

export const MilanExpandPanel = dynamic(() => import('@/features/milan/MilanExpandPanel').then(m => m.MilanExpandPanel), { ssr: false })

export const CoupleNumerologyCard = dynamic(() => import('@/features/numerology/CoupleNumerologyCard').then(m => m.CoupleNumerologyCard), { ssr: false })

export const MilanMarriedLifePanel = dynamic(() => import('@/features/milan/MilanMarriedLifePanel').then(m => m.MilanMarriedLifePanel), { ssr: false, loading: panelLoading })

export const MilanMatchMakingPanel = dynamic(() => import('@/features/milan/MilanMatchMakingPanel').then(m => m.MilanMatchMakingPanel), { ssr: false, loading: panelLoading })

export const RelationshipMarriagePanel = dynamic(() => import('@/features/relationship/RelationshipMarriagePanel').then(m => m.RelationshipMarriagePanel), { ssr: false, loading: panelLoading })

export const PartnerCompatPanel = dynamic(() => import('@/features/milan/PartnerCompatPanel').then(m => m.PartnerCompatPanel), { ssr: false, loading: panelLoading })

export const NatalPanchangPanel = dynamic(() => import('@/features/panchang/NatalPanchangPanel').then(m => m.NatalPanchangPanel), { ssr: false, loading: panelLoading })

export function ChartLibraryLoader() {
  const t = useTranslations('compare')
  return (
    <div
      role="status"
      aria-label={t('loader.chartLibrary')}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3000,
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div className="spin-loader" style={{ width: 36, height: 36, borderTopColor: 'var(--gold)' }} />
    </div>
  )
}

export const SavedChartSelector = dynamic(
  () => import('@/features/charts/SavedChartSelector').then(m => m.SavedChartSelector),
  { ssr: false, loading: ChartLibraryLoader },
)

export function signOf(deg: number): number {
  return Math.floor(((deg % 360) + 360) % 360 / 30) + 1
}

export function signDiff(a: number, b: number): number {
  return ((b - a + 12) % 12) + 1
}

export function rn(s: number, hi: boolean): string {
  if (hi) return RASHI_HI[s as Rashi] ?? '—'
  return RASHI_NAMES[s as keyof typeof RASHI_NAMES] ?? '—'
}

export const KOOTA_ORDER: KootaKey[] = ['varna', 'vashya', 'tara', 'yoni', 'maitri', 'gana', 'bhakoot', 'nadi']

export const GRAHA_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

export const GRAHA_SYM: Record<string, string> = { Su: '☀', Mo: '☽', Ma: '♂', Me: '☿', Ju: '♃', Ve: '♀', Sa: '♄', Ra: '☊', Ke: '☋' }

export type View = 'verdict' | 'match' | 'partners' | 'people' | 'charts'

export type ChartTool = 'charts' | 'overlay' | 'planets' | 'dasha' | 'panchang' | 'ashtakavarga' | 'compat'

export function personPayload(chart: ChartOutput) {
  return {
    name: chart.meta.name,
    birthDate: chart.meta.birthDate,
    birthTime: chart.meta.birthTime,
    birthPlace: chart.meta.birthPlace,
    latitude: chart.meta.latitude,
    longitude: chart.meta.longitude,
    timezone: chart.meta.timezone,
    gender: chart.meta.gender,
    settings: chart.meta.settings,
  }
}
