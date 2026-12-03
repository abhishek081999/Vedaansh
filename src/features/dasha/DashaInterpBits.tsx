'use client'
// Dasha interpretation panel: planet disc, pills, upsell, mix bar, scripture block, chain tiles and the life band.

import { Link } from '@/i18n/navigation'
import React, { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { useLang } from '@/i18n/useLang'
import { Crown, ScrollText } from 'lucide-react'
import type { DashaNode } from '@/types/astrology'
import { type VimshottariPeriodAnalysis } from '@/lib/engine/dasha/vimshottariAnalysis'
import { type ScripturePassage } from '@/lib/engine/dasha/vimshottariScriptures'
import { cn } from '@/lib/ui/cn'
import { Button } from '@/components/ui/primitives/Button'
import styles from './DashaInterpretationPanel.module.css'
import { TimelineBand, type BandSegment } from '@/components/ui/viz'
import { lordColor } from '@/features/dasha/dashaPalette'
import { LEVEL_KEYS, toneClass, planetVars, planetName, toMs, periodProgress, formatRemaining, formatNodeDate } from './dashaInterpShared'
import type { Tone } from './dashaInterpShared'

// ── Small pieces ─────────────────────────────────────────────

export function Disc({ lord, size }: { lord: string; size?: 'sm' | 'lg' }) {
  return (
    <span
      className={cn(styles.disc, size === 'sm' && styles.discSm, size === 'lg' && styles.discLg)}
      style={planetVars(lord)}
      aria-hidden
    >
      {lord}
    </span>
  )
}

export function Pill({ tone, children, title, className }: {
  tone: Tone
  children: React.ReactNode
  title?: string
  className?: string
}) {
  return (
    <span className={cn(styles.pill, toneClass(tone), className)} title={title}>
      <span className={styles.pillDot} aria-hidden />
      {children}
    </span>
  )
}

export function Upsell({ text }: { text: string }) {
  const t = useTranslations('dashaPanel.vim')
  return (
    <div className={styles.upsell}>
      <div className={styles.upsellText}>
        <Crown size={16} aria-hidden style={{ color: 'var(--text-gold)', flex: '0 0 auto', marginTop: 2 }} />
        <div>
          <strong>{t('upsell.title')}</strong>
          {text}
        </div>
      </div>
      <Link href="/pricing" style={{ textDecoration: 'none' }}>
        <Button variant="primary" size="sm">{t('upsell.plans')}</Button>
      </Link>
    </div>
  )
}

export function MixBar({ analysis }: { analysis: VimshottariPeriodAnalysis }) {
  const t = useTranslations('dashaPanel.vim')
  const segs: { label: string; value: number; tone: Tone }[] = [
    { label: t('mix.favorable'), value: analysis.favorableShare, tone: 'supportive' },
    { label: t('mix.neutral'), value: analysis.neutralShare, tone: 'mixed' },
    { label: t('mix.challenging'), value: analysis.challengingShare, tone: 'caution' },
  ]
  return (
    <div className={styles.mix}>
      <div className={styles.mixBar} role="img" aria-label={segs.map(s => `${s.label} ${s.value}%`).join(', ')}>
        {segs.filter(s => s.value > 0).map(s => (
          <div
            key={s.label}
            className={cn(styles.mixSeg, toneClass(s.tone))}
            style={{ flexGrow: s.value, flexBasis: 0 }}
            title={`${s.label} ${s.value}%`}
          />
        ))}
      </div>
      <div className={styles.mixLegend}>
        {segs.map(s => (
          <span key={s.label} className={cn(styles.mixLegendItem, toneClass(s.tone))}>
            <span className={styles.pillDot} aria-hidden />
            {s.label} <span className={styles.mixLegendValue}>{s.value}%</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function ScriptureBlock({ passages, level }: { passages: ScripturePassage[]; level: string }) {
  const t = useTranslations('dashaPanel.vim')
  if (!passages.length) return null
  return (
    <details className={styles.scriptures}>
      <summary className={styles.scripturesSummary}>
        <ScrollText size={14} aria-hidden />
        {t('scripture.title', { level })}
        <span className={styles.scripturesCount}>{passages.length}</span>
      </summary>
      <div className={styles.scripturesBody}>
        {passages.map((p, i) => (
          <figure key={`${p.source}-${i}`} className={styles.passage}>
            <figcaption className={styles.passageSource}>
              {t(`sources.${p.source}`)}{p.ref ? ` · ${p.ref}` : ''}
            </figcaption>
            <p className={styles.passageText}>{p.text}</p>
          </figure>
        ))}
        <div className={styles.note} style={{ fontStyle: 'normal' }}>
          {t('scripture.disclaimer')}
        </div>
      </div>
    </details>
  )
}

// ── Hero: active period chain ────────────────────────────────

export function ChainTile({ node, index, now }: { node: DashaNode; index: number; now: number }) {
  const t = useTranslations('dashaPanel.vim')
  const { lang } = useLang()
  const levelName = t(`levels.${LEVEL_KEYS[index]}`)
  const progress = periodProgress(node, now)
  const remaining = toMs(node.end) - now
  return (
    <div className={cn(styles.chainTile, index === 0 && styles.chainTilePrimary)} style={planetVars(node.lord)}>
      <div className={styles.chainHead}>
        <Disc lord={node.lord} size={index === 0 ? 'lg' : undefined} />
        <div style={{ minWidth: 0 }}>
          <div className={styles.chainLevel}>{levelName}</div>
          <div className={styles.chainName}>{planetName(node.lord, lang)}</div>
        </div>
      </div>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label={t('chain.elapsed', { level: levelName })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div className={styles.progressFill} style={{ width: `${Math.max(2, progress * 100)}%` }} />
      </div>
      <div className={styles.chainMeta}>
        <span className={styles.chainDates}>{formatNodeDate(node.start, lang)} → {formatNodeDate(node.end, lang)}</span>
        <span className={styles.chainMetaStrong}>{formatRemaining(remaining, t)}</span>
      </div>
    </div>
  )
}

// ── Period card ──────────────────────────────────────────────

export const PHASES = [
  { key: 'phaseStart', label: 'opening' },
  { key: 'phaseMiddle', label: 'middle' },
  { key: 'phaseEnd', label: 'closing' },
] as const

/** Whole-life Mahadasha lane + current Mahadasha's Antardashas, both on one time axis. */
export function DashaLifeBand({ nodes, mahaNode, now }: { nodes: DashaNode[]; mahaNode: DashaNode; now: number }) {
  const t = useTranslations('dashaPanel.vim')
  const { lang } = useLang()
  const segments = useMemo<BandSegment[]>(() => {
    const mahas = nodes.filter(n => n.level === 1).length ? nodes.filter(n => n.level === 1) : nodes
    const out: BandSegment[] = mahas.map((n, i) => ({
      key: `m-${i}`,
      start: n.start,
      end: n.end,
      lane: 0,
      color: lordColor(n.lord),
      label: n.lord,
      emphasis: n.isCurrent,
      title: t('band2.mahaTitle', { lord: planetName(n.lord, lang), start: formatNodeDate(n.start, lang), end: formatNodeDate(n.end, lang) }),
    }))
    ;(mahaNode.children ?? []).forEach((a, i) => {
      out.push({
        key: `a-${i}`,
        start: a.start,
        end: a.end,
        lane: 1,
        color: lordColor(a.lord),
        label: a.lord,
        emphasis: a.isCurrent,
        title: `${planetName(mahaNode.lord, lang)}–${planetName(a.lord, lang)} · ${formatNodeDate(a.start, lang)} → ${formatNodeDate(a.end, lang)}`,
      })
    })
    return out
  }, [nodes, mahaNode, t, lang])
  if (!segments.length) return null
  return (
    <TimelineBand
      segments={segments}
      laneLabels={[t('band2.lane'), t('band2.antars', { lord: planetName(mahaNode.lord, lang) })]}
      now={now}
      ticks={8}
      laneHeight={22}
      ariaLabel={t('band2.aria')}
    />
  )
}
