'use client'
// SBC advanced panel state: tab, prashna query, predict mode, direction and prashna analysis.
import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { nakFromLon } from '@/lib/engine/sarvatobhadra'
import { useLang } from '@/i18n/useLang'
import { tables } from './sbcAdvancedData'
import type { Props, AdvTab, PredictMode } from './sbcAdvancedData'
import { getPlanetDirections, analyzePrashna, analyzeFiveFold } from './sbcAdvancedAnalysis'

export function useSbcAdvanced({ grid, transitRaw, natalGrahas, analysis, tithi, transitDate, isMobile }: Props) {

  const t = useTranslations('sbc.advanced')
  const u = useTranslations('sbc.advanced.ui')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const { DIRECTIONS, PRASHNA_CATEGORIES, PREDICT_MODES, PLANET_NAME, NAKSHATRA_NAMES, nakShort } = tables(hi)
  const [activeTab,     setActiveTab]     = useState<AdvTab>('directions')
  const [prashnaQuery,  setPrashnaQuery]  = useState('business')
  const [predictMode,   setPredictMode]   = useState<PredictMode>('lost')
  const [expandedDir,   setExpandedDir]   = useState<string | null>(null)

  const dirMap  = useMemo(() => getPlanetDirections(transitRaw), [transitRaw])
  const natalDirMap = useMemo(() => getPlanetDirections(natalGrahas), [natalGrahas])
  const pResult = useMemo(
    () => analyzePrashna(prashnaQuery, transitRaw, natalGrahas, tithi, analysis, hi),
    [prashnaQuery, transitRaw, natalGrahas, tithi, analysis, hi]
  )
  const ff      = useMemo(() => analyzeFiveFold(transitRaw, tithi, transitDate, analysis, hi), [transitRaw, tithi, transitDate, analysis, hi])

  const currentMoonNak = useMemo(() => {
    const mo = transitRaw.find(g => g.id === 'Mo')
    return mo ? nakFromLon(mo.lonSidereal) : -1
  }, [transitRaw])

  const ADV_TABS: { id: AdvTab; icon: string; label: string }[] = [
    { id:'directions', icon:'', label: t('tabs.directions') },
    { id:'prashna',    icon:'', label: t('tabs.prashna') },
    { id:'fivefold',   icon:'', label: t('tabs.fivefold') },
    { id:'predict',    icon:'', label: t('tabs.predict') },
    { id:'vedhamap',   icon:'', label: t('tabs.vedhamap') },
  ]

  return {
    grid,
    transitRaw,
    natalGrahas,
    analysis,
    tithi,
    transitDate,
    isMobile,
    t,
    u,
    lang,
    hi,
    DIRECTIONS,
    PRASHNA_CATEGORIES,
    PREDICT_MODES,
    PLANET_NAME,
    NAKSHATRA_NAMES,
    nakShort,
    activeTab,
    setActiveTab,
    prashnaQuery,
    setPrashnaQuery,
    predictMode,
    setPredictMode,
    expandedDir,
    setExpandedDir,
    dirMap,
    natalDirMap,
    pResult,
    ff,
    currentMoonNak,
    ADV_TABS,
  }
}

export type SbcAdvancedState = ReturnType<typeof useSbcAdvanced>
