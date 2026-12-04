// ─────────────────────────────────────────────────────────────
//  src/features/ashtakavarga/AshtakavargaGrid.tsx
//  REDESIGNED: Modern-Classic Ashtakavarga Workspace
//  Features: Interactive SAV/BAV, Traditional Chart Views, & Heatmaps
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Spinner } from '@/components/ui/primitives/Spinner'
import { PlanGate } from '@/components/ui/patterns/PlanGate'
import { AshtakavargaAdvancedInsights } from '@/features/ashtakavarga/AshtakavargaAdvancedInsights'
import { BhinnashtakavargaGuide } from '@/features/ashtakavarga/BhinnashtakavargaGuide'
import {
  KakshyaTimeline,
  PrastaraTable,
  RekhasView,
  SodhyaGuidePanel,
} from '@/features/ashtakavarga/AshtakavargaExtendedPanels'
import { toHousesFromLagna } from '@/lib/engine/ashtakavarga'
import { bavTransitQuality, estimateDashaResultPercent } from '@/lib/engine/ashtakavargaInsights'
import { datesFromToday, useTransitPlanetsForDates } from '@/lib/query/transit'
import { RASHI_SHORT, GRAHA_NAMES, DEFAULT_AYANAMSHA } from '@/types/astrology'
import type { AshtakavargaResult, GrahaData, GrahaId, Rashi, UserPlan } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, RASHI_HI } from '@/i18n/jyotish'
import styles from '@/features/ashtakavarga/AshtakavargaWorkspace.module.css'
import { cn } from '@/lib/ui/cn'
import css from './AshtakavargaGrid.module.css'

function signName(rashi: number, hi: boolean): string {
  const r = rashi as Rashi
  if (hi) return RASHI_HI[r] ?? String(rashi)
  return RASHI_SHORT[r] ?? String(rashi)
}

function planetDisplay(p: BavPlanet, hi: boolean): string {
  if (p === 'As') return hi ? 'लग्न' : PLANET_NAMES.As
  return hi ? GRAHA_HI[p] : PLANET_NAMES[p]
}

const PLANET_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const
const BAV_PLANET_ORDER = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'As'] as const
type BavPlanet = (typeof BAV_PLANET_ORDER)[number]
type ReductionMode = 'raw' | 'sodhya' | 'mandala'
const PLANET_NAMES: Record<BavPlanet, string> = {
  Su: 'Sun',
  Mo: 'Moon',
  Ma: 'Mars',
  Me: 'Mercury',
  Ju: 'Jupiter',
  Ve: 'Venus',
  Sa: 'Saturn',
  As: 'Lagna',
}

function rashiLabel(i: number): string {
  return RASHI_SHORT[(i + 1) as Rashi] ?? String(i + 1)
}

/** Prefer reduced tables when present (new charts); fall back for saved charts. */
function bavBindus(av: AshtakavargaResult, planet: string, mode: ReductionMode): number[] {
  if (mode === 'sodhya' && av.bavReduced?.[planet]?.bindus) return av.bavReduced[planet].bindus
  return av.bav[planet]?.bindus ?? Array(12).fill(0)
}

function bavTotal(av: AshtakavargaResult, planet: string, mode: ReductionMode): number {
  if (mode === 'sodhya' && av.bavReduced?.[planet]) return av.bavReduced[planet].total
  return av.bav[planet]?.total ?? 0
}

function savValues(av: AshtakavargaResult, mode: ReductionMode): number[] {
  if (mode === 'mandala' && av.savMandalaReduced) return av.savMandalaReduced
  if (mode === 'sodhya' && av.savReduced) return av.savReduced
  return av.sav
}

function savTotalValue(av: AshtakavargaResult, mode: ReductionMode, activeSav: number[]): number {
  if (mode === 'mandala') return av.savMandalaReducedTotal ?? activeSav.reduce((a, b) => a + b, 0)
  if (mode === 'sodhya') return av.savReducedTotal ?? activeSav.reduce((a, b) => a + b, 0)
  return av.savTotal
}

/** SVG fills (the text colours live in AshtakavargaGrid.module.css with the same fallbacks). */
const COLOR = {
  teal: 'var(--teal, #4fd1c5)',
  blue: 'var(--blue, #60a5fa)',
  gold: 'var(--text-gold, #f6d365)',
  rose: 'var(--rose, #fb7185)',
  muted: 'var(--text-muted, #94a3b8)',
  accent: 'var(--gold, #f6d365)',
} as const

type Tone = 'teal' | 'blue' | 'gold' | 'rose'
const TONE_CLASS: Record<Tone, string> = { teal: css.teal, blue: css.blue, gold: css.gold, rose: css.rose }

function binduTone(v: number, isSav: boolean): Tone {
  if (isSav) {
    if (v >= 32) return 'teal'
    if (v >= 28) return 'blue'
    if (v >= 24) return 'gold'
    return 'rose'
  }
  if (v >= 6) return 'teal'
  if (v >= 4) return 'blue'
  if (v >= 3) return 'gold'
  return 'rose'
}

/** SVG fill for a bindu count. */
const binduColor = (v: number, isSav: boolean): string => COLOR[binduTone(v, isSav)]
/** Text colour class for a bindu count. */
const binduClass = (v: number, isSav: boolean): string => TONE_CLASS[binduTone(v, isSav)]

function NorthIndianAshtakavargaChart({
  valuesByRashi,
  ascRashi,
  title,
  size = 320,
}: {
  valuesByRashi: number[]
  ascRashi: number
  title: string
  size?: number
}) {
  const { hi } = useLang()
  const S = size
  const Q = S / 4
  const M = S / 2
  const isSav = valuesByRashi.reduce((a, b) => a + b, 0) > 100

  const polyPts = (h: number): [number, number][] => {
    switch (h) {
      case 1: return [[Q, Q], [M, M], [3 * Q, Q], [M, 0]]
      case 2: return [[0, 0], [Q, Q], [M, 0]]
      case 3: return [[0, 0], [0, M], [Q, Q]]
      case 4: return [[0, M], [Q, 3 * Q], [M, M], [Q, Q]]
      case 5: return [[0, M], [0, S], [Q, 3 * Q]]
      case 6: return [[Q, 3 * Q], [0, S], [M, S]]
      case 7: return [[Q, 3 * Q], [M, S], [3 * Q, 3 * Q], [M, M]]
      case 8: return [[3 * Q, 3 * Q], [M, S], [S, S]]
      case 9: return [[3 * Q, 3 * Q], [S, S], [S, M]]
      case 10: return [[3 * Q, Q], [M, M], [3 * Q, 3 * Q], [S, M]]
      case 11: return [[3 * Q, Q], [S, M], [S, 0]]
      case 12: return [[M, 0], [3 * Q, Q], [S, 0]]
      default: return []
    }
  }

  const centroid = (pts: [number, number][]) => ({
    x: pts.reduce((sum, p) => sum + p[0], 0) / pts.length,
    y: pts.reduce((sum, p) => sum + p[1], 0) / pts.length,
  })

  return (
    <div className={`card ${styles.chartCard}`}>
      {title ? <div className={styles.chartTitle}>{title}</div> : null}
      <svg viewBox={`0 0 ${S} ${S}`} className={styles.chartSvg}>
        {Array.from({ length: 12 }, (_, i) => i + 1).map((houseNo) => {
          const pts = polyPts(houseNo)
          const pos = centroid(pts)
          // Ashtakavarga arrays are indexed by rashi (1..12), not by house.
          const rashi = ((ascRashi - 1 + houseNo - 1) % 12) + 1
          const val = valuesByRashi[rashi - 1] ?? 0
          const c = binduColor(val, isSav)
          return (
            <g key={houseNo}>
              <polygon
                points={pts.map((p) => p.join(',')).join(' ')}
                fill="var(--surface-1)"
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={S * 0.095}
                fontWeight="600"
                fill={c}
              >
                {val}
              </text>
              <text
                x={pos.x}
                y={pos.y + S * 0.058}
                textAnchor="middle"
                fontSize={S * 0.032}
                fill={rashi === ascRashi ? COLOR.accent : COLOR.muted}
                fontWeight={rashi === ascRashi ? 800 : 600}
              >
                {signName(rashi, hi)}
              </text>
            </g>
          )
        })}
        <rect width={S} height={S} fill="none" stroke="var(--gold)" strokeWidth="1.5" />
      </svg>
    </div>
  )
}

function BAVTable({
  ashtakavarga,
  mode,
  ascRashi,
  columnMode,
}: {
  ashtakavarga: AshtakavargaResult
  mode: ReductionMode
  ascRashi: number
  columnMode: 'rasi' | 'house'
}) {
  const t = useTranslations('ashtakavarga')
  const { hi } = useLang()
  const savRaw = savValues(ashtakavarga, mode)
  const sav = columnMode === 'house' ? toHousesFromLagna(savRaw, ascRashi) : savRaw
  const savTotal = savTotalValue(ashtakavarga, mode, savRaw)
  const lagnaRaw = bavBindus(ashtakavarga, 'As', mode)
  const lagnaBindus = columnMode === 'house' ? toHousesFromLagna(lagnaRaw, ascRashi) : lagnaRaw
  const lagnaTotal = bavTotal(ashtakavarga, 'As', mode)
  const hasLagna = Boolean(ashtakavarga.bav.As)

  const colLabel = (i: number) => {
    if (columnMode === 'house') {
      const rashi = ((ascRashi - 1 + i) % 12) + 1
      return `${hi ? t('insights.house', { n: i + 1 }) : `H${i + 1}`}\n${signName(rashi, hi)}`
    }
    return hi ? signName(i + 1, true) : rashiLabel(i)
  }

  const modeNote = mode === 'sodhya'
    ? t('table.noteSodhya')
    : mode === 'mandala'
      ? t('table.noteMandala')
      : t('table.noteRaw')

  return (
    <div className={`card no-scrollbar ${styles.tableWrap}`}>
      <div className={styles.tableHint}>{t('table.swipe')}</div>
      <div className={css.tableNote}>
        {columnMode === 'house' ? t('table.houseCols') : t('table.signCols')}
        {modeNote}
      </div>
      <table className={styles.dataTable}>
        <thead>
          <tr className={css.headRow}>
            <th className={cn(css.stickyTh, css.sticky)}>{t('table.graha')}</th>
            {Array.from({ length: 12 }, (_, i) => (
              <th key={i} className={css.colTh}>
                {colLabel(i)}
              </th>
            ))}
            <th className={css.totTh}>{t('table.tot')}</th>
          </tr>
        </thead>
        <tbody>
          {PLANET_ORDER.map((p) => {
            const raw = bavBindus(ashtakavarga, p, mode)
            const bindus = columnMode === 'house' ? toHousesFromLagna(raw, ascRashi) : raw
            return (
              <tr key={p} className={css.row}>
                <td className={cn(css.nameTd, css.sticky)}>{p}</td>
                {bindus.map((v, i) => (
                  <td key={i} className={cn(css.cell, binduClass(v, mode !== 'raw'))}>
                    {v}
                  </td>
                ))}
                <td className={cn(css.totCell, css.blue)}>{bavTotal(ashtakavarga, p, mode)}</td>
              </tr>
            )
          })}
          <tr>
            <td className={cn(css.nameTd, css.textGold, css.sticky)}>SAV</td>
            {sav.map((v, i) => (
              <td key={i} className={cn(css.cell, binduClass(v, mode === 'raw'))}>
                {v}
              </td>
            ))}
            <td className={cn(css.totCell, css.teal)}>{savTotal}</td>
          </tr>
          {hasLagna ? (
            <tr>
              <td className={cn(css.nameTd, css.sticky)}>As</td>
              {lagnaBindus.map((v, i) => (
                <td key={i} className={cn(css.cell, binduClass(v, mode !== 'raw'))}>
                  {v}
                </td>
              ))}
              <td className={cn(css.totCell, css.blue)}>{lagnaTotal}</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}

function SodhyaPindaTable({ ashtakavarga }: { ashtakavarga: AshtakavargaResult }) {
  const t = useTranslations('ashtakavarga')
  if (!ashtakavarga.sodhyaPindas) {
    return (
      <div className={cn('card', css.note, css.muted)}>
        {t('table.recalcSodhya')}
      </div>
    )
  }
  return (
    <div className={cn('card no-scrollbar', css.scrollCard)}>
      <div className={css.sodhyaTitle}>{t('table.sodhyaTitle')}</div>
      <div className={css.sodhyaMethod}>
        {t('table.sodhyaMethod')}
      </div>
      <table className={css.sTable}>
        <thead>
          <tr className={css.headRow}>
            <th className={cn(css.sCell, css.left)}>{t('table.graha')}</th>
            <th className={cn(css.sCell, css.center)}>{t('table.rasiPinda')}</th>
            <th className={cn(css.sCell, css.center)}>{t('table.grahaPinda')}</th>
            <th className={cn(css.sCell, css.center)}>{t('table.sodhyaPinda')}</th>
          </tr>
        </thead>
        <tbody>
          {PLANET_ORDER.map((p) => {
            const row = ashtakavarga.sodhyaPindas![p]
            return (
              <tr key={p} className={css.row}>
                <td className={cn(css.sCell, css.bold)}>{p}</td>
                <td className={cn(css.sCell, css.center)}>{row.rasiPinda}</td>
                <td className={cn(css.sCell, css.center)}>{row.grahaPinda}</td>
                <td className={cn(css.sCell, css.center, css.teal, css.bold)}>{row.sodhyaPinda}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ClassicalNinePanels({
  ashtakavarga,
  ascRashi,
  mode,
}: {
  ashtakavarga: AshtakavargaResult
  ascRashi: number
  mode: ReductionMode
}) {
  const t = useTranslations('ashtakavarga')
  const { hi } = useLang()
  const lagnaValues = bavBindus(ashtakavarga, 'As', mode)
  const hasLagna = Boolean(ashtakavarga.bav.As)
  const ascName = signName(ascRashi, hi)

  const items: Array<{ key: string; title: string; values: number[] }> = [
    { key: 'SAV', title: t('tabs.sav'), values: savValues(ashtakavarga, mode) },
    ...(hasLagna ? [{ key: 'As', title: t('charts.asBav'), values: lagnaValues }] : []),
    ...PLANET_ORDER.map((p) => ({ key: p, title: t('charts.bavOf', { planet: p }), values: bavBindus(ashtakavarga, p, mode) })),
  ]

  return (
    <div className={cn('card', css.nineCard)}>
      <div className={css.nineTitle}>
        {t('charts.title')}
      </div>
      <div className={css.nineIntro}>
        {t('charts.intro', { asc: ascName })}
        {mode === 'sodhya' ? t('charts.sodhita') : mode === 'mandala' ? t('charts.mandala') : t('charts.raw')}
      </div>
      <div className={styles.nineGrid}>
        {items.map((item) => (
          <div key={item.key} className={styles.panelCard}>
            <div className={css.panelTitle}>{item.title}</div>
            <NorthIndianAshtakavargaChart
              valuesByRashi={item.values}
              ascRashi={ascRashi}
              title=""
              size={220}
            />
          </div>
        ))}
      </div>
      {hasLagna ? (
        <div className={css.foot}>
          {t('charts.asNote')}
        </div>
      ) : (
        <div className={css.foot}>
          {t('charts.recalcLagna')}
        </div>
      )}
    </div>
  )
}

function AshtakavargaInterpretation({
  ashtakavarga,
  transitGrahas,
  ayanamsha,
  dashaLord,
  grahas,
  ascRashi,
}: {
  ashtakavarga: AshtakavargaResult
  transitGrahas?: GrahaData[]
  ayanamsha?: string
  dashaLord?: string
  grahas?: GrahaData[]
  ascRashi?: number
}) {
  const t = useTranslations('ashtakavarga')
  const { hi } = useLang()

  const insights = useMemo(() => {
    const savRanked = ashtakavarga.sav
      .map((val, i) => ({ sign: i + 1, val }))
      .sort((a, b) => b.val - a.val)
    const top3 = savRanked.slice(0, 3)
    const low3 = savRanked.slice(-3)

    const planetFocus = PLANET_ORDER.map((p) => {
      const vals = ashtakavarga.bav[p].bindus
      let bestIdx = 0
      let worstIdx = 0
      for (let i = 1; i < vals.length; i++) {
        if (vals[i] > vals[bestIdx]) bestIdx = i
        if (vals[i] < vals[worstIdx]) worstIdx = i
      }
      return {
        planet: p,
        bestSign: bestIdx + 1,
        bestVal: vals[bestIdx],
        weakSign: worstIdx + 1,
        weakVal: vals[worstIdx],
        total: ashtakavarga.bav[p].total,
      }
    })
      .sort((a, b) => b.total - a.total)

    const guidance = [
      ashtakavarga.sav[top3[0].sign - 1] >= 32
        ? t('read.high', { sign: signName(top3[0].sign, hi) })
        : t('read.moderate', { sign: signName(top3[0].sign, hi) }),
      ashtakavarga.sav[low3[2].sign - 1] <= 23
        ? t('read.caution', { sign: signName(low3[2].sign, hi) })
        : t('read.watch', { sign: signName(low3[2].sign, hi) }),
      t('read.thumb'),
    ]

    return { top3, low3, planetFocus, guidance }
  }, [ashtakavarga, hi, t])

  const dashaHouseInsight = useMemo(() => {
    if (!dashaLord || !grahas?.length || !ascRashi) return null
    const lord = dashaLord as GrahaId
    if (!(PLANET_ORDER as readonly string[]).includes(lord)) return null
    const natal = grahas.find((g) => g.id === lord)
    if (!natal?.rashi) return null
    const house = ((natal.rashi - ascRashi + 12) % 12) + 1
    const houseSav = toHousesFromLagna(ashtakavarga.sav, ascRashi)
    const sav = houseSav[house - 1] ?? 0
    const bav = ashtakavarga.bav[lord]?.bindus[natal.rashi - 1] ?? 0
    const resultPct = estimateDashaResultPercent(sav)
    const bavQuality = bavTransitQuality(bav)
    return {
      lord,
      house,
      sign: natal.rashi,
      sav,
      bav,
      resultPct,
      bavQuality,
    }
  }, [dashaLord, grahas, ascRashi, ashtakavarga])

  const transitActivation = useMemo(() => {
    if (!transitGrahas?.length) return null

    const rows = PLANET_ORDER.map((p) => {
      const transit = transitGrahas.find((g) => g.id === p)
      const sign = transit?.rashi
      if (!sign) {
        return { planet: p, available: false as const }
      }
      const bav = ashtakavarga.bav[p].bindus[sign - 1] ?? 0
      const sav = ashtakavarga.sav[sign - 1] ?? 0
      const score = Math.round((bav / 8) * 55 + (sav / 40) * 45)
      const band = score >= 72 ? 'high' : score >= 55 ? 'moderate' : 'low'
      const bavQuality = bavTransitQuality(bav)
      return {
        planet: p,
        available: true as const,
        sign,
        bav,
        sav,
        score,
        band,
        bavQuality,
      }
    })

    return rows.sort((a, b) => {
      if (!a.available && !b.available) return 0
      if (!a.available) return 1
      if (!b.available) return -1
      return b.score - a.score
    })
  }, [ashtakavarga, transitGrahas])

  // Next 30 days sampled every 5 days; each date is a cached transit query.
  const forecastDates = useMemo(() => datesFromToday([0, 5, 10, 15, 20, 25, 30]), [])
  const forecastTransits = useTransitPlanetsForDates(forecastDates, ayanamsha ?? DEFAULT_AYANAMSHA)
  const forecastLoading = forecastTransits.loading
  const forecastRows = useMemo(() => {
    const samples = forecastTransits.samples
    if (!samples) return null
    const scored = samples.map(({ date, grahas }) => {
      const scores = PLANET_ORDER.map((p) => {
        const tg = grahas.find((g) => g.id === p)
        if (!tg?.rashi) return 0
        const bav = ashtakavarga.bav[p].bindus[tg.rashi - 1] ?? 0
        const sav = ashtakavarga.sav[tg.rashi - 1] ?? 0
        return (bav / 8) * 55 + (sav / 40) * 45
      })
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
      return { date, score: avg }
    })
    const ranked = [...scored].sort((a, b) => b.score - a.score)
    const bestSet = new Set(ranked.slice(0, 2).map((x) => x.date))
    const lowSet = new Set(ranked.slice(-2).map((x) => x.date))
    return scored.map((row) => ({
      ...row,
      tag: (bestSet.has(row.date) ? 'best' : lowSet.has(row.date) ? 'caution' : 'good') as 'best' | 'good' | 'caution',
    }))
  }, [forecastTransits.samples, ashtakavarga])

  return (
    <div className={css.stack}>
      <div className={cn('card', css.pad85)}>
        <div className={css.cardHead}>{t('read.highlights')}</div>
        <div className={styles.cardGrid}>
          <div className={css.box}>
            <div className={css.boxLabel}>{t('read.topSav')}</div>
            <div className={css.boxText}>
              {insights.top3.map((x) => `${signName(x.sign, hi)} (${x.val})`).join(' · ')}
            </div>
          </div>
          <div className={css.box}>
            <div className={css.boxLabel}>{t('read.lowSav')}</div>
            <div className={css.boxText}>
              {insights.low3.map((x) => `${signName(x.sign, hi)} (${x.val})`).join(' · ')}
            </div>
          </div>
        </div>
      </div>

      <div className={cn('card', css.pad85)}>
        <div className={css.cardHead}>{t('read.planetFocus')}</div>
        <div className={styles.cardGrid}>
          {insights.planetFocus.map((p) => (
            <div key={p.planet} className={cn(css.box, css.boxTight)}>
              <div className={css.split}>
                <span className={css.planet}>{p.planet}</span>
                <span className={cn(css.small, css.blue, css.bold)}>{p.total}</span>
              </div>
              <div className={css.focusText}>
                {t('read.best')} <span className={css.teal}>{signName(p.bestSign, hi)} ({p.bestVal})</span>
                {' · '}
                {t('read.weak')} <span className={css.rose}>{signName(p.weakSign, hi)} ({p.weakVal})</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={cn('card', css.pad85)}>
        <div className={css.cardHead}>{t('read.guidance')}</div>
        <div className={css.lines}>
          {insights.guidance.map((line, i) => (
            <div key={i} className={css.line}>
              {i + 1}. {line}
            </div>
          ))}
        </div>
      </div>

      {dashaHouseInsight ? (
        <div className={cn('card', css.pad85)}>
          <div className={css.cardHead}>
            {t('read.dashaTitle')}
          </div>
          <div className={css.boxText}>
            {t('read.dashaBody', {
              lord: hi ? (GRAHA_HI[dashaHouseInsight.lord] ?? dashaHouseInsight.lord) : (GRAHA_NAMES[dashaHouseInsight.lord] ?? dashaHouseInsight.lord),
              house: dashaHouseInsight.house,
              sign: signName(dashaHouseInsight.sign, hi),
              sav: dashaHouseInsight.sav,
              pct: dashaHouseInsight.resultPct,
              bav: dashaHouseInsight.bav,
              quality: t(`read.quality.${dashaHouseInsight.bavQuality}`),
              suffix: dashaHouseInsight.bavQuality === 'excellent'
                ? t('read.suffixExcellent')
                : dashaHouseInsight.bavQuality === 'good'
                  ? t('read.suffixGood')
                  : dashaHouseInsight.bavQuality === 'borderline'
                    ? t('read.suffixBorderline')
                    : t('read.suffixWeak'),
            })}
          </div>
        </div>
      ) : null}

      <div className={cn('card', css.pad85)}>
        <div className={css.cardHead}>{t('read.transitTitle')}</div>
        <div className={css.hint}>
          {t('read.transitHint')}
        </div>
        {!transitActivation ? (
          <div className={css.msg}>
            {t('read.transitMissing')}
          </div>
        ) : (
          <div className={styles.cardGrid}>
            {transitActivation.map((row) => {
              if (!row.available) {
                return (
                  <div key={row.planet} className={cn(css.box, css.boxTight, css.unavailable)}>
                    {t('read.transitUnavailable', { planet: row.planet })}
                  </div>
                )
              }
              const bandClass = row.band === 'high' ? css.teal : row.band === 'moderate' ? css.gold : css.rose
              const qClass = row.bavQuality === 'excellent' || row.bavQuality === 'good'
                ? css.teal
                : row.bavQuality === 'borderline'
                  ? css.blue
                  : css.rose
              return (
                <div key={row.planet} className={cn(css.box, css.boxTight)}>
                  <div className={cn(css.split, css.split22)}>
                    <span className={css.planet}>{row.planet}</span>
                    <span className={cn(css.small, css.bold, bandClass)}>{row.score}</span>
                  </div>
                  <div className={css.signLine}>
                    {t('read.signLine', { sign: signName(row.sign, hi), bav: row.bav, sav: row.sav })}
                  </div>
                  <div className={cn(css.quality, qClass)}>
                    {t('read.bavQuality', { quality: t(`read.quality.${row.bavQuality}`) })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className={cn('card', css.pad85)}>
        <div className={css.cardHead}>{t('read.windows')}</div>
        {forecastLoading ? (
          <div className={css.loading}>
            <Spinner size={18} label={t('read.calculating')} />
            {t('read.calculatingDots')}
          </div>
        ) : !forecastRows ? (
          <div className={css.msg}>{t('read.forecastUnavailable')}</div>
        ) : (
          <div className={styles.statGrid}>
            {forecastRows.map((row) => {
              const c = row.tag === 'best' ? css.teal : row.tag === 'good' ? css.gold : css.rose
              return (
                <div key={row.date} className={cn(css.box, css.boxSmall)}>
                  <div className={cn(css.split, css.split2)}>
                    <span className={cn(css.small, css.secondary)}>{row.date}</span>
                    <span className={cn(css.small, css.bold, c)}>{row.score}</span>
                  </div>
                  <div className={cn(css.tag, c)}>
                    {t(`read.tag.${row.tag}`)}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

type AvTab = 'sav' | 'bav' | 'table' | 'prastara' | 'rekhas' | 'advanced' | 'sodhya' | 'bavGuide' | 'interpretation' | 'kakshya'

export function AshtakavargaGrid({
  ashtakavarga,
  ascRashi,
  transitGrahas,
  ayanamsha,
  grahas,
  janmaNakshatraIndex,
  dashaLord,
  userPlan = 'free',
}: {
  ashtakavarga: AshtakavargaResult
  ascRashi: number
  transitGrahas?: GrahaData[]
  ayanamsha?: string
  grahas?: GrahaData[]
  /** 0–26 Moon birth nakshatra index */
  janmaNakshatraIndex?: number
  /** Current Vimshottari mahadasha lord (GrahaId) */
  dashaLord?: string
  userPlan?: UserPlan
}) {
  const t = useTranslations('ashtakavarga')
  const { hi } = useLang()
  const [tab, setTab] = useState<AvTab>('sav')
  const [selected, setSelected] = useState<BavPlanet>('Su')
  const hasReduced = Boolean(ashtakavarga.savReduced && ashtakavarga.bavReduced)
  const hasMandala = Boolean(ashtakavarga.savMandalaReduced)
  const [mode, setMode] = useState<ReductionMode>('raw')
  const [columnMode, setColumnMode] = useState<'rasi' | 'house'>('house')

  const activeSav = savValues(ashtakavarga, mode)
  const strongestSav = useMemo(() => {
    let idx = 0
    for (let i = 1; i < activeSav.length; i++) {
      if (activeSav[i] > activeSav[idx]) idx = i
    }
    return (idx + 1) as Rashi
  }, [activeSav])

  const tabBtn = (id: AvTab) => (
    <button
      type="button"
      title={t(`tabs.${id}Title`)}
      aria-label={t(`tabs.${id}Title`)}
      onClick={() => setTab(id)}
      className={`${styles.tabBtn} ${tab === id ? styles.tabBtnActive : ''}`}
    >
      {t(`tabs.${id}`)}
    </button>
  )

  const chipBtn = (active: boolean, onClick: () => void, label: string) => (
    <button type="button" onClick={onClick} className={`${styles.chipBtn} ${active ? styles.chipBtnActive : ''}`}>
      {label}
    </button>
  )

  return (
    <div className={styles.workspace}>
      <div className={`card ${styles.toolbar}`}>
        <div className={styles.tabScroll}>
          <div className={styles.tabRow}>
            {tabBtn('sav')}
            {tabBtn('bav')}
            {tabBtn('table')}
            {tabBtn('prastara')}
            {tabBtn('rekhas')}
            {tabBtn('advanced')}
            {tabBtn('sodhya')}
            {tabBtn('bavGuide')}
            {tabBtn('interpretation')}
            {tabBtn('kakshya')}
          </div>
        </div>
        <div className={styles.statsRow}>
          <div className={styles.statsChips}>
            <span>{t('stats.savTotal')} <b className={css.teal}>{savTotalValue(ashtakavarga, mode, activeSav)}</b></span>
          <span>{t('stats.strongest')} <b className={css.blue}>{signName(strongestSav, hi)} ({activeSav[strongestSav - 1]})</b></span>
          <span>{t('stats.asc')} <b className={css.gold}>{signName(ascRashi, hi)}</b></span>
          </div>
          <div className={styles.controls}>
            {chipBtn(columnMode === 'house', () => setColumnMode('house'), t('mode.fromLagna'))}
            {chipBtn(columnMode === 'rasi', () => setColumnMode('rasi'), t('mode.ariesPisces'))}
            {hasReduced ? (
              <>
                {chipBtn(mode === 'raw', () => setMode('raw'), t('mode.raw'))}
                {chipBtn(mode === 'sodhya', () => setMode('sodhya'), t('mode.sodhya'))}
              </>
            ) : null}
            {hasMandala ? chipBtn(mode === 'mandala', () => setMode('mandala'), t('mode.mandala')) : null}
          </div>
        </div>
      </div>


      {tab === 'sav' ? (
        <>
          <ClassicalNinePanels ashtakavarga={ashtakavarga} ascRashi={ascRashi} mode={mode} />
          <NorthIndianAshtakavargaChart
            valuesByRashi={activeSav}
            ascRashi={ascRashi}
            title={mode === 'raw' ? t('charts.titleRaw') : mode === 'sodhya' ? t('charts.titleSodhita') : t('charts.titleMandala')}
            size={320}
          />
          <BAVTable ashtakavarga={ashtakavarga} mode={mode} ascRashi={ascRashi} columnMode={columnMode} />
          <SodhyaPindaTable ashtakavarga={ashtakavarga} />
        </>
      ) : tab === 'bav' ? (
        <>
          <div className={cn('card', css.pad75)}>
            <div className={styles.planetGrid}>
              {BAV_PLANET_ORDER.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setSelected(p)}
                  className={`${styles.planetBtn} ${selected === p ? styles.planetBtnActive : ''}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <NorthIndianAshtakavargaChart
            valuesByRashi={bavBindus(ashtakavarga, selected, mode)}
            ascRashi={ascRashi}
            title={t('charts.planetTitle', { planet: planetDisplay(selected, hi), mode: mode === 'raw' ? t('charts.modeRaw') : mode })}
            size={320}
          />

          <div className={cn('card', css.noteWide)}>
            {t('charts.hasBindus', { planet: planetDisplay(selected, hi), total: bavTotal(ashtakavarga, selected, mode) })}
            {selected === 'As' ? t('charts.lagnaExtra') : mode === 'raw' ? t('charts.classicalExtra', { total: ashtakavarga.bav[selected]?.total ?? 0 }) : t('charts.dot')}
            {' '}{t('charts.bySign')}
          </div>
        </>
      ) : tab === 'table' ? (
        <div className={css.stack}>
          <div className={cn('card', css.note, css.secondary)}>
            {t('charts.matrixIntro')}
          </div>
          <BAVTable ashtakavarga={ashtakavarga} mode={mode} ascRashi={ascRashi} columnMode={columnMode} />
          <SodhyaPindaTable ashtakavarga={ashtakavarga} />
        </div>
      ) : tab === 'prastara' ? (
        <PrastaraTable ashtakavarga={ashtakavarga} ascRashi={ascRashi} columnMode={columnMode} />
      ) : tab === 'rekhas' ? (
        <RekhasView ashtakavarga={ashtakavarga} ascRashi={ascRashi} NorthIndianChart={NorthIndianAshtakavargaChart} />
      ) : tab === 'advanced' ? (
        <PlanGate userPlan={userPlan} required="gold" featureName={t('gate.advanced')}>
          <AshtakavargaAdvancedInsights
            ashtakavarga={ashtakavarga}
            ascRashi={ascRashi}
            grahas={grahas}
            janmaNakshatraIndex={janmaNakshatraIndex}
          />
        </PlanGate>
      ) : tab === 'sodhya' ? (
        <PlanGate userPlan={userPlan} required="gold" featureName={t('gate.sodhya')}>
          <SodhyaGuidePanel ashtakavarga={ashtakavarga} />
        </PlanGate>
      ) : tab === 'bavGuide' ? (
        <PlanGate userPlan={userPlan} required="gold" featureName={t('gate.bav')}>
          <BhinnashtakavargaGuide
            ashtakavarga={ashtakavarga}
            ascRashi={ascRashi}
            grahas={grahas}
            transitGrahas={transitGrahas}
            dashaLord={dashaLord}
            janmaNakshatraIndex={janmaNakshatraIndex}
            ayanamsha={ayanamsha}
          />
        </PlanGate>
      ) : tab === 'kakshya' ? (
        <PlanGate userPlan={userPlan} required="gold" featureName={t('gate.kakshya')}>
          <KakshyaTimeline ashtakavarga={ashtakavarga} transitGrahas={transitGrahas} ayanamsha={ayanamsha} />
        </PlanGate>
      ) : tab === 'interpretation' ? (
        <PlanGate userPlan={userPlan} required="gold" featureName={t('gate.interpretation')}>
          <AshtakavargaInterpretation
            ashtakavarga={ashtakavarga}
            transitGrahas={transitGrahas}
            ayanamsha={ayanamsha}
            dashaLord={dashaLord}
            grahas={grahas}
            ascRashi={ascRashi}
          />
        </PlanGate>
      ) : null}
    </div>
  )
}