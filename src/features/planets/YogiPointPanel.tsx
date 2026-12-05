'use client'
import React from 'react'
import type { YogiPointResult, GrahaId } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES, RASHI_SHORT } from '@/types/astrology'
import type { Rashi } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import { getYogiPointText } from '@/lib/engine/yogiPoint'
import { cn } from '@/lib/ui/cn'
import css from './YogiPointPanel.module.css'

// ─────────────────────────────────────────────────────────────
//  YogiPointPanel.tsx
//  Displays Yogi Point, Sahayogi, Avayogi for prosperity analysis
// ─────────────────────────────────────────────────────────────

interface YogiPointPanelProps {
  yogiPoint: YogiPointResult
  grahas?: Array<{ id: string; lonSidereal: number; name: string }>
}

// Format longitude to sign + degree
function formatLon(lon: number, hi = false) {
  const normalized = ((lon % 360) + 360) % 360
  const sign = Math.floor(normalized / 30) + 1 as Rashi
  const deg = normalized % 30
  return {
    sign,
    signName: hi ? RASHI_HI[sign] : RASHI_NAMES[sign],
    signShort: RASHI_SHORT[sign],
    degree: deg,
    display: `${hi ? RASHI_HI[sign] : RASHI_SHORT[sign]} ${deg.toFixed(2)}°`,
  }
}

function grahaLabel(id: GrahaId, hi: boolean): string {
  return hi ? GRAHA_HI[id] : GRAHA_NAMES[id]
}

// Check if planet is conjunct a point
function isConjunct(planetLon: number, pointLon: number, orb: number = 5): boolean {
  let diff = Math.abs(planetLon - pointLon) % 360
  if (diff > 180) diff = 360 - diff
  return diff <= orb
}

export function YogiPointPanel({ yogiPoint, grahas = [] }: YogiPointPanelProps) {
  const t = useTranslations('planetsB.yogi')
  const { lang, hi } = useLang()
  const text = getYogiPointText(yogiPoint, lang)
  const yogi = formatLon(yogiPoint.yogiPoint, hi)
  const sahayogi = formatLon(yogiPoint.sahayogiPoint, hi)
  const avayogi = formatLon(yogiPoint.avayogiPoint, hi)
  const names = (list: Array<{ id: string; name: string }>) =>
    list.map((g) => (hi && g.id in GRAHA_HI ? GRAHA_HI[g.id as GrahaId] : g.name)).join(', ')
  
  // Find planets conjunct each point
  const conjunctYogi = grahas.filter(g => isConjunct(g.lonSidereal, yogiPoint.yogiPoint))
  const conjunctAvayogi = grahas.filter(g => isConjunct(g.lonSidereal, yogiPoint.avayogiPoint))
  
  return (
    <div className={cn('card', css.root)}>
      {/* Header */}
      <div className={css.head}>
        <div>
          <div className={css.system}>
            {t('system')}
          </div>
          <div className={css.subtitle}>
            {t('subtitle')}
          </div>
        </div>
        <div className={css.rupee}>
          ₹
        </div>
      </div>
      
      {/* Three Points Grid */}
      <div className={css.grid}>
        {/* Yogi Point */}
        <div className={cn(css.point, css.yogi)}>
          <div className={css.pointLabel}>
            {t('yogiPoint')}
          </div>
          <div className={css.pointDeg}>
            {yogi.display}
          </div>
          <div className={css.pointLord}>
            {t('lord')} <strong>{grahaLabel(yogiPoint.yogiGraha, hi)}</strong>
          </div>
          {conjunctYogi.length > 0 && (
            <div className={css.conjunct}>
              {t('conjunct')} {names(conjunctYogi)}
            </div>
          )}
        </div>
        
        {/* Sahayogi Point */}
        <div className={cn(css.point, css.sahayogi)}>
          <div className={css.pointLabel}>
            {t('sahayogi')}
          </div>
          <div className={css.pointDeg}>
            {sahayogi.display}
          </div>
          <div className={css.pointLord}>
            {t('lord')} <strong>{grahaLabel(yogiPoint.sahayogiGraha, hi)}</strong>
          </div>
        </div>
        
        {/* Avayogi Point */}
        <div className={cn(css.point, css.avayogi)}>
          <div className={css.pointLabel}>
            {t('avayogi')}
          </div>
          <div className={css.pointDeg}>
            {avayogi.display}
          </div>
          <div className={css.pointLord}>
            {t('lord')} <strong>{grahaLabel(yogiPoint.avayogiGraha, hi)}</strong>
          </div>
          {conjunctAvayogi.length > 0 && (
            <div className={css.conjunct}>
              {t('conjunct')} {names(conjunctAvayogi)}
            </div>
          )}
        </div>
      </div>
      
      {/* Interpretation */}
      <div className={css.interp}>
        <div className={css.interpLabel}>
          {t('interpretation')}
        </div>
        <div className={css.interpBody}>
          <p className={css.para}>
            <strong className={css.cYogi}>{t('yogiLabel')}</strong> {text.interpretation.yogi}
          </p>
          <p className={css.para}>
            <strong className={css.cSahayogi}>{t('sahayogiLabel')}</strong> {text.interpretation.sahayogi}
          </p>
          <p className={css.para}>
            <strong className={css.cAvayogi}>{t('avayogiLabel')}</strong> {text.interpretation.avayogi}
          </p>
        </div>
      </div>
      
      {/* Remedy */}
      <div className={css.remedy}>
        <div className={css.remedyText}>
          {t('remedy')} {text.remedy}
        </div>
      </div>
    </div>
  )
}

// Export a compact version for sidebars
export function YogiPointCompact({ yogiPoint }: { yogiPoint: YogiPointResult }) {
  const t = useTranslations('planetsB.yogi')
  const { hi } = useLang()
  const yogi = formatLon(yogiPoint.yogiPoint, hi)
  
  return (
    <div className={css.compact}>
      <span className={css.compactLabel}>{t('compact')}</span>
      <span className={css.compactDeg}>
        {yogi.display}
      </span>
      <span className={css.compactLord}>
        ({grahaLabel(yogiPoint.yogiGraha, hi)})
      </span>
    </div>
  )
}
