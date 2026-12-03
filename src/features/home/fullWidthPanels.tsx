'use client'
// Full-width workspace tabs → their panel (lazy-loaded). Extracted from HomeClient.tsx.

import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { isChartTabId, type ChartTabId } from '@/lib/ui/chartTabRegistry'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const VarshaphalPanel = dynamic(() => import('@/features/home/VarshaphalPanel').then(m => m.VarshaphalPanel), { ssr: false, loading: panelLoading })

const PlanetsWorkspace = dynamic(() => import('@/features/planets/PlanetsWorkspace').then(m => m.PlanetsWorkspace), { ssr: false, loading: panelLoading })
const NavamshaWorkspace = dynamic(() => import('@/features/divisional/NavamshaWorkspace').then(m => m.NavamshaWorkspace), { ssr: false, loading: panelLoading })
const ChaturthamsaWorkspace = dynamic(() => import('@/features/divisional/ChaturthamsaWorkspace').then(m => m.ChaturthamsaWorkspace), { ssr: false, loading: panelLoading })
const SaptamshaWorkspace = dynamic(() => import('@/features/divisional/SaptamshaWorkspace').then(m => m.SaptamshaWorkspace), { ssr: false, loading: panelLoading })
const DashamsaWorkspace = dynamic(() => import('@/features/divisional/DashamsaWorkspace').then(m => m.DashamsaWorkspace), { ssr: false, loading: panelLoading })
const DwadashamshaWorkspace = dynamic(() => import('@/features/divisional/DwadashamshaWorkspace').then(m => m.DwadashamshaWorkspace), { ssr: false, loading: panelLoading })
const DrekkanaWorkspace = dynamic(() => import('@/features/divisional/DrekkanaWorkspace').then(m => m.DrekkanaWorkspace), { ssr: false, loading: panelLoading })
const NakshatramshaWorkspace = dynamic(() => import('@/features/divisional/NakshatramshaWorkspace').then(m => m.NakshatramshaWorkspace), { ssr: false, loading: panelLoading })
const InterpretationHub = dynamic(() => import('@/features/interpretation/InterpretationHub').then(m => m.InterpretationHub), { ssr: false, loading: panelLoading })
const TattvaPredictionPanel = dynamic(() => import('@/features/dosha/TattvaPredictionPanel').then(m => m.TattvaPredictionPanel), { ssr: false, loading: panelLoading })
const NaamkaranPanel = dynamic(() => import('@/features/nakshatra/NaamkaranPanel').then(m => m.NaamkaranPanel), { ssr: false, loading: panelLoading })
const HousePanel = dynamic(() => import('@/features/houses/HousePanel').then(m => m.HousePanel), { ssr: false, loading: panelLoading })
const KPStellarPanel = dynamic(() => import('@/features/home/KPStellarPanel').then(m => m.KPStellarPanel), { ssr: false, loading: panelLoading })

type FullWidthPanelProps = { chart: ChartOutput; userPlan: UserPlan }

/** Full-width workspace tabs → their panel. Varshaphal is the fallback. */
const FULL_WIDTH_PANELS: Partial<Record<ChartTabId, (p: FullWidthPanelProps) => React.ReactNode>> = {
  planets: (p) => <PlanetsWorkspace {...p} />,
  navamsha: (p) => <NavamshaWorkspace {...p} />,
  chaturthamsa: (p) => <ChaturthamsaWorkspace {...p} />,
  saptamsha: (p) => <SaptamshaWorkspace {...p} />,
  dashamsa: (p) => <DashamsaWorkspace {...p} />,
  dwadashamsha: (p) => <DwadashamshaWorkspace {...p} />,
  drekkana: (p) => <DrekkanaWorkspace {...p} />,
  nakshatramsha: (p) => <NakshatramshaWorkspace {...p} />,
  house: ({ chart }) => <HousePanel chart={chart} />,
  interpretation: (p) => <InterpretationHub {...p} />,
  tattva: (p) => <TattvaPredictionPanel {...p} />,
  naamkaran: (p) => <NaamkaranPanel {...p} />,
  'kp-stellar': (p) => <KPStellarPanel {...p} />,
  varshaphal: ({ chart }) => <VarshaphalPanel natalChart={chart} />,
}

export function renderFullWidthPanel(tab: string, chart: ChartOutput, userPlan: UserPlan): React.ReactNode {
  const render = isChartTabId(tab) ? FULL_WIDTH_PANELS[tab] : undefined
  return (render ?? FULL_WIDTH_PANELS.varshaphal!)({ chart, userPlan })
}
