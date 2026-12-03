'use client'
// Ashtakavarga insights state: sub-tab, focused house, computed insights.
import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { analyzeAshtakavargaInsights, bhavaBhaavam } from '@/lib/engine/ashtakavargaInsights'
import type { AshtakavargaResult, GrahaData } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { SubTab } from './ashtakavargaInsightsShared'

export function useAshtakavargaInsights({
  ashtakavarga,
  ascRashi,
  grahas,
  janmaNakshatraIndex,
}: {
  ashtakavarga: AshtakavargaResult
  ascRashi: number
  grahas?: GrahaData[]
  janmaNakshatraIndex?: number
}) {

  const t = useTranslations('ashtakavarga')
  const { lang, hi } = useLang()
  const [subTab, setSubTab] = useState<SubTab>('overview')
  const [focusHouse, setFocusHouse] = useState(10)

  const moonNak = useMemo(() => {
    if (typeof janmaNakshatraIndex === 'number' && janmaNakshatraIndex >= 0) return janmaNakshatraIndex
    const moon = grahas?.find((g) => g.id === 'Mo')
    return moon?.nakshatraIndex ?? 0
  }, [grahas, janmaNakshatraIndex])

  const insights = useMemo(() => {
    if (!ashtakavarga.sav?.length) return null
    return analyzeAshtakavargaInsights({
      savByRashi: ashtakavarga.sav,
      ascRashi,
      grahas: (grahas ?? []).map((g) => ({ id: g.id, rashi: g.rashi })),
      janmaNakshatraIndex: moonNak,
      lang,
    })
  }, [ashtakavarga.sav, ascRashi, grahas, moonNak, lang])

  const bb = useMemo(() => {
    if (!insights) return null
    return bhavaBhaavam(insights.houseSav, focusHouse, lang)
  }, [insights, focusHouse, lang])

  return {
    ashtakavarga,
    ascRashi,
    grahas,
    janmaNakshatraIndex,
    t,
    lang,
    hi,
    subTab,
    setSubTab,
    focusHouse,
    setFocusHouse,
    moonNak,
    insights,
    bb,
  }
}

export type AshtakavargaInsightsState = ReturnType<typeof useAshtakavargaInsights>
