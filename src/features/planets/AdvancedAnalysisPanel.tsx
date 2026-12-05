'use client'
import React from 'react'
import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { RASHI_SHORT, RASHI_NAMES } from '@/types/astrology'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import {
  GANDANTA_POSITION_HI,
  GANDANTA_TYPE_HI,
  MRITYU_REMEDY_HI,
  PUSHKARA_REMEDY_HI,
  SEVERITY_HI,
} from '@/lib/engine/locale/advancedInterpretation.hi'
import { cn } from '@/lib/ui/cn'
import css from './AdvancedAnalysisPanel.module.css'

// ─────────────────────────────────────────────────────────────
//  AdvancedAnalysisPanel.tsx
//  Displays Gandanta, Pushkara, Mrityu Bhaga, Yuddha status
// ─────────────────────────────────────────────────────────────

interface AdvancedAnalysisPanelProps {
  grahas: GrahaData[]
}

function gandantaTone(severity: string) {
  return severity === 'exact' ? css['t-g-exact'] : css['t-g-near']
}

function mrityuTone(severity: string) {
  if (severity === 'exact') return css['t-m-exact']
  if (severity === 'near') return css['t-m-near']
  return css['t-m-wide']
}

// Gandanta badge component
function GandantaBadge({ gandanta }: { gandanta: GrahaData['gandanta'] }) {
  const t = useTranslations('planetsB.advanced')
  const { hi } = useLang()
  if (!gandanta.isGandanta) return null

  const typeLabel = hi
    ? (gandanta.type ? GANDANTA_TYPE_HI[gandanta.type] ?? gandanta.type : '')
    : gandanta.type?.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) || ''
  const position = hi
    ? (gandanta.position ? GANDANTA_POSITION_HI[gandanta.position] ?? gandanta.position : '')
    : gandanta.position?.replace('-', ' ')

  return (
    <div className={cn(css.box, gandantaTone(gandanta.severity))}>
      <div className={cn(css.row, css.rowMb)}>
        <span className={cn(css.label, css.labelCaps)}>
          {t('gandanta')}
        </span>
        <span className={css.pill}>
          {hi ? SEVERITY_HI[gandanta.severity] ?? gandanta.severity : gandanta.severity.toUpperCase()}
        </span>
      </div>
      <div className={css.detail}>
        {typeLabel} · {position} · {t('fromJunction', { deg: gandanta.distanceFromJunction?.toFixed(2) ?? '' })}
      </div>
    </div>
  )
}

// Pushkara badge component
function PushkaraBadge({ pushkara }: { pushkara: GrahaData['pushkara'] }) {
  const t = useTranslations('planetsB.advanced')
  const { hi } = useLang()
  if (!pushkara.isPushkara) return null

  const label = t('pushkara')

  return (
    <div className={cn(css.box, css['t-p-navamsha'])}>
      <div className={css.row}>
        <span className={css.label}>
          ✦ {label}
        </span>
      </div>
      {pushkara.remedy && (
        <div className={css.remedy}>
          {hi ? PUSHKARA_REMEDY_HI : pushkara.remedy}
        </div>
      )}
    </div>
  )
}

// Mrityu Bhaga badge component
function MrityuBadge({ mrityuBhaga }: { mrityuBhaga: GrahaData['mrityuBhaga'] }) {
  const t = useTranslations('planetsB.advanced')
  const { hi } = useLang()
  if (!mrityuBhaga.isMrityuBhaga) return null

  return (
    <div className={cn(css.box, mrityuTone(mrityuBhaga.severity))}>
      <div className={cn(css.row, css.rowMb)}>
        <span className={css.label}>
          {t('mrityu')}
        </span>
        <span className={css.sev}>
          {hi ? SEVERITY_HI[mrityuBhaga.severity] ?? mrityuBhaga.severity : mrityuBhaga.severity.toUpperCase()}
        </span>
      </div>
      <div className={css.detail}>
        {t('fromPoint', { dist: mrityuBhaga.distanceFromMrityu.toFixed(2), point: mrityuBhaga.mrityuDegree })}
      </div>
      {mrityuBhaga.remedy && (
        <div className={css.remedyMuted}>
          {hi ? MRITYU_REMEDY_HI[mrityuBhaga.severity] ?? mrityuBhaga.remedy : mrityuBhaga.remedy}
        </div>
      )}
    </div>
  )
}

// Yuddha badge component
function YuddhaBadge({ yuddha, planetId }: { yuddha: GrahaData['yuddha']; planetId: string }) {
  const t = useTranslations('planetsB.advanced')
  const { hi } = useLang()
  if (!yuddha.isWarring) return null
  if (planetId !== 'Me' && planetId !== 'Ve') return null

  const isWinner = yuddha.winner === planetId

  return (
    <div className={cn(css.box, isWinner ? css['t-y-winner'] : css['t-y-loser'])}>
      <div className={css.row}>
        <span className={css.label}>
          {t('yuddha')}
        </span>
        <span className={css.pill}>
          {isWinner ? t('winner') : t('loser')}
        </span>
      </div>
      <div className={cn(css.detail, css.detailMt)}>
        {t('fromGraha', { deg: yuddha.degreeDifference.toFixed(2), graha: otherGraha(isWinner ? yuddha.loser : yuddha.winner, hi) })}
      </div>
    </div>
  )
}

function otherGraha(id: string | null | undefined, hi: boolean): string {
  if (!id) return ''
  return hi && id in GRAHA_HI ? GRAHA_HI[id as GrahaId] : id
}

// Main component
export function AdvancedAnalysisPanel({ grahas }: AdvancedAnalysisPanelProps) {
  const t = useTranslations('planetsB.advanced')
  const { hi } = useLang()
  // Filter planets with special conditions
  const planetsWithConditions = grahas.filter(g =>
    g.gandanta?.isGandanta ||
    g.pushkara?.isPushkara ||
    g.mrityuBhaga?.isMrityuBhaga ||
    g.yuddha?.isWarring
  )

  if (planetsWithConditions.length === 0) {
    return (
      <div className={cn('card', css.root)}>
        <div className={css.titleMuted}>
          {t('title')}
        </div>
        <div className={css.emptyBody}>
          {t('none')}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('card', css.root)}>
      <div className={css.title}>
        {t('titleConditions')}
      </div>

      <div className={css.grid}>
        {planetsWithConditions.map(g => (
          <div
            key={g.id}
            className={css.planetCard}
          >
            {/* Planet Header */}
            <div className={css.planetHead}>
              <span className={css.planetName}>{hi ? GRAHA_HI[g.id] ?? g.name : g.name}</span>
              <span className={css.planetPos}>
                {hi ? RASHI_HI[g.rashi] : RASHI_SHORT[g.rashi]} {g.degree.toFixed(2)}°
              </span>
            </div>

            {/* Conditions */}
            <GandantaBadge gandanta={g.gandanta} />
            <PushkaraBadge pushkara={g.pushkara} />
            <MrityuBadge mrityuBhaga={g.mrityuBhaga} />
            <YuddhaBadge yuddha={g.yuddha} planetId={g.id} />
          </div>
        ))}
      </div>
    </div>
  )
}

// Export a compact badge row for GrahaTable (C/G/P/Y + optional M/B like Pushkara)
export function ConditionBadges({
  graha,
  isMaraka,
  isBadhaka,
}: {
  graha?: GrahaData | null
  isMaraka?: boolean
  isBadhaka?: boolean
}) {
  const { hi } = useLang()
  const tTip = useTranslations('chart.tooltip')
  const tChakra = useTranslations('chart.chakra')
  const badges: React.ReactNode[] = []
  if (graha?.isCombust) {
    badges.push(
      <span key="combust" className={cn(css.chip, css['chip-combust'])} title={tTip('combust')}>
        {tChakra('combust')}
      </span>
    )
  }

  if (isMaraka) {
    badges.push(
      <span key="maraka" className={cn(css.chip, css['chip-maraka'])} title={tTip('maraka')}>
        {tChakra('maraka')}
      </span>
    )
  }

  if (isBadhaka) {
    badges.push(
      <span key="badhaka" className={cn(css.chip, css['chip-badhaka'])} title={tTip('badhaka')}>
        {tChakra('badhaka')}
      </span>
    )
  }

  if (graha?.gandanta?.isGandanta) {
    const tone = graha.gandanta.severity === 'exact' ? css['chip-g-exact'] : css['chip-g-near']
    badges.push(
      <span key="gandanta" className={cn(css.chip, tone)} title={tTip('gandanta')}>
        {hi ? 'ग' : 'G'}{graha.gandanta.severity === 'exact' ? '!' : ''}
      </span>
    )
  }

  if (graha?.pushkara?.isPushkara) {
    badges.push(
      <span key="pushkara" className={cn(css.chip, css['chip-p-navamsha'])} title={tTip('pushkara')}>
        {hi ? 'पु' : 'P'}
      </span>
    )
  }

  if (graha?.yuddha?.isWarring && (graha.id === 'Me' || graha.id === 'Ve')) {
    const isWinner = graha.yuddha.winner === graha.id
    badges.push(
      <span key="yuddha" className={cn(css.chip, isWinner ? css['chip-y-winner'] : css['chip-y-loser'])} title={tTip('yuddha')}>
        {hi ? (isWinner ? 'यु↑' : 'यु↓') : `Y${isWinner ? 'W' : 'L'}`}
      </span>
    )
  }

  if (badges.length === 0) return null

  return (
    <div className={css.chipRow}>
      {badges}
    </div>
  )
}
