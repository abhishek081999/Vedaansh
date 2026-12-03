'use client'
// SBC stock panel state: tab, signal and today's lookups.
import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import type { GrahaId } from '@/types/astrology'
import { PLANET_SECTORS, NAK_TRADING, HORA_GUIDE, WEEKDAY_PLAN, STRATEGIES, PORTFOLIO_PLANS, JUPITER_SIGNS, STOCK_EN, STOCK_HI } from './sbcStockData'
import type { Props, StockTabId } from './sbcStockData'
import { getDayOfWeek, computeSignal } from './sbcStockSignal'

export function useSbcStock({ pulse, tithi, transitDate, transitRaw, analysis }: Props) {

  const t = useTranslations('sbc.stock')
  const u = useTranslations('sbc.stock.ui')
  const { lang } = useLang()
  const hi = lang === 'hi'
  const { NAK_TRADING, HORA_GUIDE, WEEKDAY_PLAN, STRATEGIES, PORTFOLIO_PLANS, PLANET_SECTORS, JUPITER_SIGNS } = hi ? STOCK_HI : STOCK_EN
  const lines = (key: string) => u.raw(key) as string[]
  const gname = (id: string) => (hi ? GRAHA_HI[id as GrahaId] ?? id : id)
  const [activeTab, setActiveTab] = useState<StockTabId>('signal')
  const [isMobile,  setIsMobile]  = useState(false)

  // responsive
  typeof window !== 'undefined' && !isMobile && window.innerWidth < 768 && setIsMobile(true)

  const signal = useMemo(
    () => computeSignal(pulse, tithi, transitDate, transitRaw, hi),
    [pulse, tithi, transitDate, transitRaw, hi],
  )

  const dow        = getDayOfWeek(transitDate)
  const todayPlan  = WEEKDAY_PLAN[dow]
  const moonGraha  = transitRaw.find(g => g.id === 'Mo')
  const moonNakIdx = moonGraha ? Math.floor((moonGraha.lonSidereal % 360) / (360/27)) : -1
  const moonNak    = moonNakIdx >= 0 ? NAK_TRADING[moonNakIdx] : null

  // Determine dominant portfolio based on pulse
  const dominantPortfolio = useMemo(() => {
    if (!pulse) return PORTFOLIO_PLANS[0]
    if (pulse.score > 10)  return PORTFOLIO_PLANS[0] // Jupiter
    if (pulse.score < -10) return PORTFOLIO_PLANS[1] // Saturn
    if (pulse.trend === 'expansion') return PORTFOLIO_PLANS[3] // Venus
    return PORTFOLIO_PLANS[2] // Rahu/volatile
  }, [pulse, PORTFOLIO_PLANS])

  return {
    pulse,
    tithi,
    transitDate,
    transitRaw,
    analysis,
    t,
    u,
    lang,
    hi,
    NAK_TRADING,
    HORA_GUIDE,
    WEEKDAY_PLAN,
    STRATEGIES,
    PORTFOLIO_PLANS,
    PLANET_SECTORS,
    JUPITER_SIGNS,
    lines,
    gname,
    activeTab,
    setActiveTab,
    isMobile,
    setIsMobile,
    signal,
    dow,
    todayPlan,
    moonGraha,
    moonNakIdx,
    moonNak,
    dominantPortfolio,
  }
}

export type SbcStockState = ReturnType<typeof useSbcStock>
