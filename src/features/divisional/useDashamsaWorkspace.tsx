'use client'
// D10 workspace state: tab, analysis, classical and practical readings.
import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { useMemo, useState } from 'react'
import { analyzeDashamsa } from '@/lib/engine/dashamsaAnalysis'
import { buildDashamsaClassical } from '@/lib/engine/dashamsaClassical'
import { buildDashamsaPractical } from '@/lib/engine/dashamsaPractical'
import { buildDashamsaSynthesis } from '@/lib/engine/dashamsaSynthesis'
import { useReading } from '@/hooks/useReading'
import type { DashamsaNakshatraReading } from '@/lib/readings/nakshatra'
import { buildDashamsaAdvanced } from '@/lib/engine/dashamsaAdvanced'
import { useTranslations } from 'next-intl'
import { useDivisionalCommon } from '@/features/divisional/useDivisionalCommon'
import type { GrahaId, Rashi } from '@/types/astrology'
import { useVargaTabGroups } from '@/features/divisional/varga/VargaShell'
import { TabId, TABS, DashamsaWorkspaceProps } from './dashamsaShared'
import { useTransitPlanetsQuery } from '@/lib/query/transit'

export function useDashamsaWorkspace({ chart, userPlan: _userPlan = 'free' }: DashamsaWorkspaceProps) {

  const t = useTranslations('divisional.d10')
  const tabGroups = useVargaTabGroups(TABS, (id) => t(`tabs.${id}`), (id) => t(`tabs.${id}Short`))
  const c = useDivisionalCommon()
  const { lang, hi } = c
  const [tab, setTab] = useState<TabId>('energy')
  // Today's gochara for the synthesis; optional, so a failed load just leaves it out.
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const transitQuery = useTransitPlanetsQuery({ date: today, ayanamsha: chart.meta?.settings?.ayanamsha ?? DEFAULT_AYANAMSHA })
  const transitPositions = useMemo<{ id: GrahaId; rashi: Rashi; isRetro?: boolean }[] | undefined>(
    () => (transitQuery.data?.length
      ? transitQuery.data.map((g) => ({ id: g.id as GrahaId, rashi: g.rashi as Rashi, isRetro: g.isRetro }))
      : undefined),
    [transitQuery.data],
  )

  const analysis = useMemo(() => analyzeDashamsa(chart, lang), [chart, lang])
  const practical = useMemo(
    () => (analysis ? buildDashamsaPractical(analysis, chart, lang) : null),
    [analysis, chart, lang],
  )
  const classical = useMemo(
    () => (analysis ? buildDashamsaClassical(analysis, chart, lang) : null),
    [analysis, chart, lang],
  )
  // Nakshatra part of the profession card: Gold, built on the server; asked for when the tab opens.
  const nakshatraReading = useReading<DashamsaNakshatraReading>('nakshatra', chart, { kind: 'dashamsa' }, tab === 'synthesis')
  const nakshatra = nakshatraReading.data?.part ?? null
  const synthesis = useMemo(
    () => (analysis && classical
      ? buildDashamsaSynthesis(analysis, classical, chart, { transitPositions, nakshatra }, lang)
      : null),
    [analysis, classical, chart, transitPositions, nakshatra, lang],
  )
  const advanced = useMemo(
    () => (analysis && classical
      ? buildDashamsaAdvanced(analysis, classical, chart, lang)
      : null),
    [analysis, classical, chart, lang],
  )

  return {
    chart,
    _userPlan,
    t,
    tabGroups,
    c,
    lang,
    hi,
    tab,
    setTab,
    transitPositions,
    analysis,
    practical,
    classical,
    nakshatraReading,
    nakshatra,
    synthesis,
    advanced,
  }
}

export type DashamsaWorkspaceState = ReturnType<typeof useDashamsaWorkspace>
