'use client'
// Full-width workspace tabs → their panel (lazy-loaded). Extracted from HomeClient.tsx.

import dynamic from 'next/dynamic'
import { PanelLoader } from '@/components/ui/primitives/PanelLoader'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { isChartTabId, type ChartTabId } from '@/lib/ui/chartTabRegistry'

// Reserve space with a spinner while a lazy panel's chunk loads (no blank flash).
const panelLoading = () => <PanelLoader />

const VarshaphalPanel = dynamic(() => import('@/components/ui/VarshaphalPanel').then(m => m.VarshaphalPanel), { ssr: false, loading: panelLoading })

const PlanetsWorkspace = dynamic(() => import('@/components/ui/PlanetsWorkspace').then(m => m.PlanetsWorkspace), { ssr: false, loading: panelLoading })
const NavamshaWorkspace = dynamic(() => import('@/components/ui/NavamshaWorkspace').then(m => m.NavamshaWorkspace), { ssr: false, loading: panelLoading })
const ChaturthamsaWorkspace = dynamic(() => import('@/components/ui/ChaturthamsaWorkspace').then(m => m.ChaturthamsaWorkspace), { ssr: false, loading: panelLoading })
const SaptamshaWorkspace = dynamic(() => import('@/components/ui/SaptamshaWorkspace').then(m => m.SaptamshaWorkspace), { ssr: false, loading: panelLoading })
const DashamsaWorkspace = dynamic(() => import('@/components/ui/DashamsaWorkspace').then(m => m.DashamsaWorkspace), { ssr: false, loading: panelLoading })
const DwadashamshaWorkspace = dynamic(() => import('@/components/ui/DwadashamshaWorkspace').then(m => m.DwadashamshaWorkspace), { ssr: false, loading: panelLoading })
const DrekkanaWorkspace = dynamic(() => import('@/components/ui/DrekkanaWorkspace').then(m => m.DrekkanaWorkspace), { ssr: false, loading: panelLoading })
const NakshatramshaWorkspace = dynamic(() => import('@/components/ui/NakshatramshaWorkspace').then(m => m.NakshatramshaWorkspace), { ssr: false, loading: panelLoading })
const InterpretationHub = dynamic(() => import('@/components/ui/InterpretationHub').then(m => m.InterpretationHub), { ssr: false, loading: panelLoading })
const TattvaPredictionPanel = dynamic(() => import('@/components/ui/TattvaPredictionPanel').then(m => m.TattvaPredictionPanel), { ssr: false, loading: panelLoading })
const NaamkaranPanel = dynamic(() => import('@/components/ui/NaamkaranPanel').then(m => m.NaamkaranPanel), { ssr: false, loading: panelLoading })
const HousePanel = dynamic(() => import('@/components/ui/HousePanel').then(m => m.HousePanel), { ssr: false, loading: panelLoading })
const KPStellarPanel = dynamic(() => import('@/components/ui/KPStellarPanel').then(m => m.KPStellarPanel), { ssr: false, loading: panelLoading })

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
