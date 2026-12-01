'use client'
// Full-width workspace tabs → their panel (lazy-loaded). Extracted from HomeClient.tsx.

import dynamic from 'next/dynamic'
import type { ChartOutput, UserPlan } from '@/types/astrology'
import { isChartTabId, type ChartTabId } from '@/lib/ui/chartTabRegistry'

const VarshaphalPanel = dynamic(() => import('@/components/ui/VarshaphalPanel').then(m => m.VarshaphalPanel), { ssr: false })

const PlanetsWorkspace = dynamic(() => import('@/components/ui/PlanetsWorkspace').then(m => m.PlanetsWorkspace), { ssr: false })
const NavamshaWorkspace = dynamic(() => import('@/components/ui/NavamshaWorkspace').then(m => m.NavamshaWorkspace), { ssr: false })
const ChaturthamsaWorkspace = dynamic(() => import('@/components/ui/ChaturthamsaWorkspace').then(m => m.ChaturthamsaWorkspace), { ssr: false })
const SaptamshaWorkspace = dynamic(() => import('@/components/ui/SaptamshaWorkspace').then(m => m.SaptamshaWorkspace), { ssr: false })
const DashamsaWorkspace = dynamic(() => import('@/components/ui/DashamsaWorkspace').then(m => m.DashamsaWorkspace), { ssr: false })
const DwadashamshaWorkspace = dynamic(() => import('@/components/ui/DwadashamshaWorkspace').then(m => m.DwadashamshaWorkspace), { ssr: false })
const DrekkanaWorkspace = dynamic(() => import('@/components/ui/DrekkanaWorkspace').then(m => m.DrekkanaWorkspace), { ssr: false })
const NakshatramshaWorkspace = dynamic(() => import('@/components/ui/NakshatramshaWorkspace').then(m => m.NakshatramshaWorkspace), { ssr: false })
const InterpretationHub = dynamic(() => import('@/components/ui/InterpretationHub').then(m => m.InterpretationHub), { ssr: false })
const TattvaPredictionPanel = dynamic(() => import('@/components/ui/TattvaPredictionPanel').then(m => m.TattvaPredictionPanel), { ssr: false })
const NaamkaranPanel = dynamic(() => import('@/components/ui/NaamkaranPanel').then(m => m.NaamkaranPanel), { ssr: false })
const HousePanel = dynamic(() => import('@/components/ui/HousePanel').then(m => m.HousePanel), { ssr: false })
const KPStellarPanel = dynamic(() => import('@/components/ui/KPStellarPanel').then(m => m.KPStellarPanel), { ssr: false })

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
