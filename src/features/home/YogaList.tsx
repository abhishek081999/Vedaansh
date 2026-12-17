// ─────────────────────────────────────────────────────────────
//  src/features/home/YogaList.tsx
//  Graha Yoga display — classical combinations in the chart
// ─────────────────────────────────────────────────────────────
'use client'

import { useState } from 'react'
import type { YogaResult, YogaCategory } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import { YOGA_CATEGORY_HI, YOGA_STRENGTH_HI, yogaDescriptionHi, yogaEffectHi, yogaNameHi } from '@/lib/engine/locale/yogas.hi'
import type { GrahaId } from '@/types/astrology'
import { Crown, Gem, Sparkles, Moon, Anchor, Sword, ArrowLeftRight, Star, Info, Zap } from 'lucide-react'
import { cn } from '@/lib/ui/cn'
import css from './YogaList.module.css'
import { RamanYogas } from './RamanYogas'
import type { ChartOutput } from '@/types/astrology'

const CATEGORY_CONFIG: Record<YogaCategory, { label: string; icon: any }> = {
  mahapurusha: { label: 'Pancha Mahapurusha', icon: Star },
  raja:        { label: 'Raja Yoga',          icon: Crown },
  dhana:       { label: 'Dhana Yoga',         icon: Gem },
  special:     { label: 'Special Yoga',       icon: Sparkles },
  viparita:    { label: 'Viparita Raja',      icon: Zap },
  lunar:       { label: 'Lunar Yoga',         icon: Moon },
  nabhasa:     { label: 'Nabhasa Yoga',       icon: Anchor },
  malefic:     { label: 'Malefic Yoga',       icon: Sword },
  parivartana: { label: 'Parivartana',        icon: ArrowLeftRight },
}

const PLANET_NAMES: Record<string, string> = {
  Su:'Sun', Mo:'Moon', Ma:'Mars', Me:'Mercury',
  Ju:'Jupiter', Ve:'Venus', Sa:'Saturn', Ra:'Rahu', Ke:'Ketu',
}

const STRENGTH_LABEL = {
  strong:   'Strong',
  moderate: 'Moderate',
  weak:     'Weak',
} as const

const CATEGORY_ORDER: YogaCategory[] = ['mahapurusha', 'raja', 'dhana', 'parivartana', 'special', 'viparita', 'lunar', 'nabhasa', 'malefic']

function YogaCard({ yoga }: { yoga: YogaResult }) {
  const t = useTranslations('chart.yogas')
  const { hi } = useLang()
  const cat = CATEGORY_CONFIG[yoga.category]
  const strLabel = STRENGTH_LABEL[yoga.strength]

  return (
    <div className={cn(css.card, css[yoga.category])}>
      {/* Header */}
      <div className={css.cardHead}>
        <div>
          <div className={css.titleRow}>
            <cat.icon size={16} className={css.icon} />
            <span className={css.name}>
              {hi ? yogaNameHi(yoga.name) : yoga.name}
            </span>
          </div>
          <div className={css.sanskrit}>
            {yoga.sanskrit}
          </div>
        </div>
        {/* Strength badge */}
        <span className={cn(css.badge, css[yoga.strength])}>
          {yoga.strength === 'strong' && <Zap size={10} fill="currentColor" />}
          {hi ? YOGA_STRENGTH_HI[yoga.strength] ?? strLabel : strLabel}
        </span>
      </div>

      {/* Planets involved */}
      <div className={css.chips}>
        {yoga.planets.map(p => (
          <span key={p} className={css.planetChip}>
            {hi ? GRAHA_HI[p as GrahaId] ?? p : PLANET_NAMES[p] ?? p}
          </span>
        ))}
        {yoga.houses.map(h => (
          <span key={`h${h}`} className={css.houseChip}>
            {t('house', { n: h })}
          </span>
        ))}
      </div>

      {/* Description */}
      <div className={css.desc}>
        {hi ? yogaDescriptionHi(yoga.description) : yoga.description}
      </div>

      {/* Effect */}
      <div className={css.effect}>
        {hi ? yogaEffectHi(yoga.name, yoga.effect) : yoga.effect}
      </div>
    </div>
  )
}

export function YogaList({ yogas, chart }: {
  yogas: YogaResult[]
  /** When given, B. V. Raman's 300 combinations are checked and listed below. */
  chart?: Pick<ChartOutput, 'grahas' | 'lagnas' | 'meta' | 'upagrahas' | 'shadbala'>
}) {
  const t = useTranslations('chart.yogas')
  const { hi } = useLang()
  const [showAll, setShowAll] = useState(false)
  
  if (!yogas?.length) {
    return (
      <div className={css.root}>
        <div className={css.empty}>
          No classical yogas detected in this chart.
        </div>
        {chart && <RamanYogas chart={chart} />}
      </div>
    )
  }

  // Flatten for limiting
  const visibleLimit = 3
  const displayYogas = showAll ? yogas : yogas.slice(0, visibleLimit)

  // Group by category (only for the ones we DISPLAY)
  const grouped = CATEGORY_ORDER.reduce<Record<string, YogaResult[]>>((acc, cat) => {
    const items = displayYogas.filter(y => y.category === cat)
    if (items.length) acc[cat] = items
    return acc
  }, {})

  return (
    <div className={css.root}>

      {/* Summary */}
      <div className={css.summary}>
        <div className={css.summaryLeft}>
          <span className={css.count}>
            {t('count', { n: yogas.length })}
          </span>
          <div className={css.vsep} />
          {yogas.filter(y => y.strength === 'strong').length > 0 && (
            <span className={css.strongCount}>
              <div className={css.strongDot} />
              {t('strongCount', { n: yogas.filter(y => y.strength === 'strong').length })}
            </span>
          )}
        </div>

        {!showAll && yogas.length > visibleLimit && (
          <button 
            onClick={() => setShowAll(true)}
            className={css.btnShow}
          >
            {t('showAll', { n: yogas.length })}
          </button>
        )}
        {showAll && (
           <button 
             onClick={() => setShowAll(false)}
             className={css.btnLess}
           >
             {t('showLess')}
           </button>
        )}
      </div>

      {/* Grouped yoga cards */}
      <div className={css.scroll}>
        {CATEGORY_ORDER.map(cat => {
          const items = grouped[cat]
          if (!items?.length) return null
          const cfg = CATEGORY_CONFIG[cat]
          return (
            <div key={cat} className={cn(css.group, css[cat])}>
              <div className={css.groupHead}>
                <cfg.icon size={14} className={css.icon} />
                <span className={css.groupLabel}>
                  {hi ? YOGA_CATEGORY_HI[cat] ?? cfg.label : cfg.label}
                </span>
                <div className={css.groupRule} />
              </div>
              <div className={css.groupCards}>
                {items.map((yoga, i) => <YogaCard key={`${cat}-${i}`} yoga={yoga} />)}
              </div>
            </div>
          )
        })}
      </div>

      {!showAll && yogas.length > visibleLimit && (
        <button 
          onClick={() => setShowAll(true)}
          className={css.viewMore}
        >
          {t('viewMore', { n: yogas.length - visibleLimit })}
        </button>
      )}

      <div className={css.source}>
        {t('source')}
      </div>

      {chart && <RamanYogas chart={chart} />}
    </div>
  )
}
