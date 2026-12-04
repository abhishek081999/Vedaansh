'use client'

// ─────────────────────────────────────────────────────────────
//  src/features/strength/VimsopakaBalaPanel.tsx
//  REDESIGNED: High-performance, luxury-themed Vimsopaka UI
//  Version 3.0 — SVG Gauges, Interactive Heatmap & BPHS Logic
// ─────────────────────────────────────────────────────────────

import React, { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { GrahaId, VimsopakaBalaResult } from '@/lib/engine/vimsopaka'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI } from '@/i18n/jyotish'
import { Crown, Gem, Info, Palette, ScrollText, Sparkles, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '@/lib/ui/cn'
import s from './VimsopakaBalaPanel.module.css'

interface Props {
  vimsopaka: VimsopakaBalaResult
  userPlan?: 'free' | 'gold' | 'platinum'
}

const ORDER: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

const PLANET_NAMES: Record<GrahaId, string> = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury',
  Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn', Ra: 'Rahu', Ke: 'Ketu',
  Ur: 'Uranus', Ne: 'Neptune', Pl: 'Pluto',
}

const PLANET_GLYPHS: Record<GrahaId, string> = {
  Su: '☉', Mo: '☽', Ma: '♂', Me: '☿', Ju: '♃',
  Ve: '♀', Sa: '♄', Ra: '☊', Ke: '☋',
  Ur: '⛢', Ne: '♆', Pl: '♇',
}

const VARGA_IDS = new Set([
  'D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12',
  'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60',
])

const SCHEME_IDS = ['shodasvarga', 'dashavarga', 'saptavarga', 'shadvarga'] as const

type SchemeId = (typeof SCHEME_IDS)[number]

const DIGNITY_IDS = [
  'exalted', 'moolatrikona', 'own', 'great_friend', 'friend',
  'neutral', 'enemy', 'great_enemy', 'debilitated',
] as const

// ── Colour helpers ────────────────────────────────────────────

const DIGNITY_COLORS: Record<string, string> = {
  exalted:      'var(--gold)',
  moolatrikona: 'var(--teal)',
  own:          'var(--accent)',
  great_friend: '#60a5fa',
  friend:       '#93c5fd',
  neutral:      'var(--text-muted)',
  enemy:        '#f97316',
  great_enemy:  'var(--rose)',
  debilitated:  '#dc2626',
}

// Correct BPHS dignity points for display
const DIGNITY_POINTS_DISPLAY: Record<string, number> = {
  exalted: 20, moolatrikona: 18, own: 15, great_friend: 10,
  friend: 7, neutral: 4, enemy: 2, great_enemy: 1, debilitated: 0,
}

function getDignityColor(d: string | null): string {
  if (!d) return 'var(--surface-3)'
  return DIGNITY_COLORS[d] ?? 'var(--surface-3)'
}

function getScoreColor(score: number): string {
  if (score >= 15) return 'var(--text-gold)'
  if (score >= 10) return 'var(--teal)'
  if (score >= 6)  return 'var(--accent)'
  return 'var(--rose)'
}

function getScoreBg(score: number): string {
  if (score >= 15) return 'var(--gold-faint)'
  if (score >= 10) return 'rgba(78,205,196,0.12)'
  if (score >= 6)  return 'var(--accent-glow)'
  return 'rgba(224,123,142,0.12)'
}

function strengthKey(score: number): 'excellent' | 'strong' | 'moderate' | 'weak' {
  if (score >= 15) return 'excellent'
  if (score >= 10) return 'strong'
  if (score >= 6)  return 'moderate'
  return 'weak'
}

// ── SVG Gauge ─────────────────────────────────────────────────

function Gauge({ score, size = 90 }: { score: number; size?: number }) {
  const r = (size - 12) / 2
  const cx = size / 2
  const cy = size / 2
  const circumference = Math.PI * r  // semi-circle
  const progress = Math.min(1, score / 20)
  const dashOffset = circumference * (1 - progress)
  const color = getScoreColor(score)

  // Needle angle: -180deg (0) to 0deg (20)
  const angle = -180 + progress * 180
  const rad = (angle * Math.PI) / 180
  const nx = cx + (r - 4) * Math.cos(rad)
  const ny = cy + (r - 4) * Math.sin(rad)

  return (
    <svg width={size} height={size / 2 + 14} viewBox={`0 0 ${size} ${size / 2 + 14}`}>
      {/* Track */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none" stroke="var(--surface-3)" strokeWidth={8} strokeLinecap="round"
      />
      {/* Progress */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none" stroke={color} strokeWidth={8} strokeLinecap="round"
        strokeDasharray={`${circumference}`}
        strokeDashoffset={dashOffset}
        className={s.gaugeArc}
      />
      {/* Needle */}
      <line x1={cx} y1={cy} x2={nx} y2={ny}
        stroke={color} strokeWidth={2} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={3} fill={color} />
      {/* Score text */}
      <text x={cx} y={cy + 16} textAnchor="middle" fill={color}
        fontSize={13} fontWeight="600">
        {score.toFixed(2)}
      </text>
    </svg>
  )
}

// ── Mini bar ──────────────────────────────────────────────────

function MiniBar({ score, max = 20 }: { score: number; max?: number }) {
  const pct = Math.min(100, (score / max) * 100)
  return (
    <div className={s.mini}>
      <div className={s.miniFill} style={{
        width: `${pct}%`,
        background: `linear-gradient(90deg, ${getScoreColor(score)}, color-mix(in srgb, ${getScoreColor(score)} 67%, transparent))`,
      }} />
    </div>
  )
}

// ── Main Panel ────────────────────────────────────────────────

export function VimsopakaBalaPanel({ vimsopaka, userPlan = 'free' }: Props) {
  void userPlan
  const t = useTranslations('chartTools.vimsopaka')
  const { hi } = useLang()
  const planetName = (id: GrahaId) => (hi ? GRAHA_HI[id] : PLANET_NAMES[id])
  const vargaLabel = (varga: string) => (VARGA_IDS.has(varga) ? t(`vargaName.${varga}`) : '')
  const dignityLabel = (dignity: string) => (DIGNITY_IDS.includes(dignity as (typeof DIGNITY_IDS)[number]) ? t(`dignity.${dignity}`) : dignity)
  const schemeLabel = (id: SchemeId) => t(`scheme.${id}`)
  const [activePlanet, setActivePlanet]   = useState<GrahaId>('Su')
  const [selectedScheme, setSelectedScheme] = useState<SchemeId>('shodasvarga')
  const [showMatrix, setShowMatrix]       = useState(true)
  const [showClassic, setShowClassic]     = useState(false)

  const ranked = useMemo(() => {
    const list = ORDER.map((id) => {
      const p = vimsopaka.planets[id]
      const score = (p ? (p[selectedScheme] as number) : 0) || 0
      return {
        id,
        score,
        percent: (score / 20) * 100,
      }
    })
    return list
      .sort((a, b) => b.score - a.score)
      .map((item, idx) => ({ ...item, rank: idx + 1 }))
  }, [vimsopaka, selectedScheme])

  const curData = vimsopaka?.planets?.[activePlanet]

  const sortedContributions = useMemo(() => {
    return Object.entries(curData?.vargaContributions ?? {})
      .sort((a, b) => b[1] - a[1])
  }, [curData])

  if (!vimsopaka?.planets) {
    return (
      <div className={s.status}>
        {t('unavailable')}
      </div>
    )
  }

  const activeScore = curData ? (curData[selectedScheme] as number) : 0
  const activeRank  = ranked.find(r => r.id === activePlanet)?.rank ?? 1
  const vargaKeys   = Object.keys(curData?.vargaDignities ?? {})

  const headerStats = [
    { key: 'strongest', id: vimsopaka.strongest as GrahaId, tone: s.statGold },
    { key: 'weakest', id: vimsopaka.weakest as GrahaId, tone: s.statRose },
  ] as const

  return (
    <div className={s.root}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div className={cn(s.card, s.header)}>
        <div className={s.titleRow}>
          <Crown size={16} className={s.iconGold} />
          <span className={s.caps}>{t('title')}</span>
          <span className={s.subtitle}>{t('subtitle')}</span>
        </div>
        <div className={s.stats}>
          {headerStats.map(({ key, id, tone }) => (
            <div key={key}>
              <div className={s.caps}>{t(key)}</div>
              <div className={cn(s.statVal, tone)}>
                {PLANET_GLYPHS[id]} {planetName(id)}
                <span className={s.statSub}>
                  {t('scoreOf', { score: vimsopaka.planets[id]?.shodasvarga.toFixed(2) ?? '0' })}
                </span>
              </div>
            </div>
          ))}
          <div>
            <div className={s.caps}>{t('average')}</div>
            <div className={s.statVal}>
              {vimsopaka.insights?.averageShodasvarga?.toFixed(2)} / 20
            </div>
          </div>
          <div>
            <div className={s.caps}>{t('spread')}</div>
            <div className={s.statVal}>
              {vimsopaka.insights?.spread?.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* ── Scheme selector ────────────────────────────────── */}
      <div className={s.pills}>
        {SCHEME_IDS.map(id => (
          <button
            key={id}
            onClick={() => setSelectedScheme(id)}
            className={cn(s.pill, selectedScheme === id && s.pillOn)}
          >
            {schemeLabel(id)}
          </button>
        ))}
      </div>

      {/* ── Planet cards row ────────────────────────────────── */}
      <div className={s.planets}>
        {ORDER.map(id => {
          const p = vimsopaka.planets[id]
          if (!p) return null
          const score = p[selectedScheme] as number
          const active = activePlanet === id
          return (
            <button
              key={id}
              onClick={() => setActivePlanet(id)}
              className={s.planetCard}
              style={{
                borderColor: active ? getScoreColor(score) : 'transparent',
                background: active ? getScoreBg(score) : 'var(--surface-1)',
              }}
            >
              <div className={s.glyph}>{PLANET_GLYPHS[id]}</div>
              <div className={s.cardScore} style={{ color: getScoreColor(score) }}>
                {score.toFixed(2)}
              </div>
              <div className={s.cardId}>
                {id}
              </div>
              <div className={s.cardBar}>
                <MiniBar score={score} />
              </div>
            </button>
          )
        })}
      </div>

      {/* ── Detail + Rankings grid ──────────────────────────── */}
      <div className={s.grid}>

        {/* Planet detail card */}
        <div className={s.card}>
          <div className={s.detailHead}>
            <div>
              <div className={s.caps}>{t('selected')}</div>
              <div className={s.planetTitle}>
                {PLANET_GLYPHS[activePlanet]} {planetName(activePlanet)}
              </div>
            </div>
            <Gauge score={activeScore} size={80} />
          </div>

          {/* Stats chips */}
          <div className={s.chips}>
            {[
              { label: t('rank'), value: `#${activeRank}`, sub: t('of9') },
              { label: t('status'), value: t(`strength.${strengthKey(activeScore)}`), sub: t(`schemeSub.${selectedScheme}`), color: getScoreColor(activeScore) },
              { label: t('score'), value: activeScore.toFixed(2), sub: t('outOf20'), color: getScoreColor(activeScore) },
            ].map((chip, i) => (
              <div key={i} className={s.statChip}>
                <div className={s.caps}>{chip.label}</div>
                <div className={s.chipVal} style={chip.color ? { color: chip.color } : undefined}>
                  {chip.value}
                </div>
                <div className={s.chipSub}>{chip.sub}</div>
              </div>
            ))}
          </div>

          {/* All varga contributions */}
          <div className={cn(s.caps, s.capsSpaced)}>
            {t('contributions')}
          </div>
          <div className={s.contribs}>
            {sortedContributions.map(([varga, val]) => {
              const dignity = curData?.vargaDignities[varga] ?? null
              const pct = Math.min(100, (val / 3.5) * 100) // max weight is 3.5
              const color = getDignityColor(dignity)
              return (
                <div key={varga}>
                  <div className={s.contribHead}>
                    <div className={s.contribName}>
                      <span className={s.swatch} style={{ background: color }} />
                      <span className={s.vargaId}>
                        {varga}
                      </span>
                      <span className={s.muted}>
                        {vargaLabel(varga)}
                      </span>
                    </div>
                    <div className={s.contribRight}>
                      <span className={s.dignity} style={{ color }}>
                        {dignity ? dignityLabel(dignity) : '—'}
                        {dignity ? ` (${DIGNITY_POINTS_DISPLAY[dignity] ?? '?'})` : ''}
                      </span>
                      <span className={s.monoMuted}>
                        {val.toFixed(3)}
                      </span>
                    </div>
                  </div>
                  <div className={s.track}>
                    <div className={s.trackFill} style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg, ${color}, color-mix(in srgb, ${color} 53%, transparent))`,
                    }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Rankings card */}
        <div className={s.card}>
          <div className={cn(s.caps, s.capsRow, s.capsRowTight, s.rankTitle)}>
            <Sparkles size={12} className={s.iconGold} />
            {t('ranking', { scheme: schemeLabel(selectedScheme) })}
          </div>
          <div className={s.ranks}>
            {ranked.map((row, idx) => {
                const isActive = row.id === activePlanet
                return (
                  <button
                    key={row.id}
                    onClick={() => setActivePlanet(row.id)}
                    className={s.rankRow}
                    style={{
                      background: isActive ? getScoreBg(row.score) : 'var(--surface-1)',
                      borderColor: isActive ? getScoreColor(row.score) : 'var(--border-soft)',
                    }}
                  >
                    <div className={s.rankLeft}>
                      <span className={cn(s.rankBadge, idx === 0 && s.rankBadgeTop)}>
                        #{idx + 1}
                      </span>
                      <span className={s.rankGlyph}>{PLANET_GLYPHS[row.id]}</span>
                      <span className={s.rankName}>
                        {planetName(row.id)}
                      </span>
                    </div>
                    <div className={s.rankRight}>
                      <div className={s.rankBar}>
                        <MiniBar score={row.score} />
                      </div>
                      <span className={s.rankScore} style={{ color: getScoreColor(row.score) }}>
                        {row.score.toFixed(2)}
                      </span>
                    </div>
                  </button>
                )
              })}
          </div>
        </div>
      </div>

      {/* ── Dignity Heatmap ─────────────────────────────────── */}
      <div className={s.card}>
        <button onClick={() => setShowMatrix(v => !v)} className={s.toggle}>
          <div className={cn(s.caps, s.capsRow)}>
            <Palette size={12} className={s.iconAccent} />
            {t('heatmap')}
          </div>
          {showMatrix ? <ChevronUp size={14} className={s.iconMuted} /> : <ChevronDown size={14} className={s.iconMuted} />}
        </button>

        {showMatrix && (
          <div className={s.tableWrap}>
            <table className={s.heat}>
              <thead>
                <tr>
                  <th className={s.heatCorner}>
                    {t('varga')}
                  </th>
                  {ORDER.map(id => (
                    <th key={id} className={cn(s.heatTh, activePlanet === id && s.thGold)}>
                      {PLANET_GLYPHS[id]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vargaKeys.map(varga => (
                  <tr key={varga}>
                    <td className={s.heatLabel}>
                      <span className={s.primary}>{varga}</span>
                      <span className={s.heatName}>{vargaLabel(varga)}</span>
                    </td>
                    {ORDER.map(id => {
                      const d = vimsopaka.planets[id]?.vargaDignities[varga] ?? null
                      const pts = d ? DIGNITY_POINTS_DISPLAY[d] : null
                      return (
                        <td
                          key={`${varga}-${id}`}
                          onClick={() => setActivePlanet(id)}
                          title={t('tooltip', {
                            planet: planetName(id),
                            varga,
                            dignity: d ? dignityLabel(d) : dignityLabel('neutral'),
                            pts: pts ?? '?',
                          })}
                          className={s.heatTd}
                        >
                          <div
                            className={cn(s.cell, id === activePlanet && s.cellOn)}
                            style={{
                              background: d ? getDignityColor(d) : 'var(--surface-3)',
                              opacity: d ? (d === 'neutral' ? 0.5 : 1) : 0.2,
                            }}
                          >
                            <span className={s.cellPts}>
                              {pts !== null ? pts : ''}
                            </span>
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Classic table ───────────────────────────────────── */}
      <div className={s.card}>
        <button onClick={() => setShowClassic(v => !v)} className={s.toggle}>
          <div className={cn(s.caps, s.capsRow)}>
            <ScrollText size={12} className={s.iconGold} />
            {t('classic')}
          </div>
          {showClassic ? <ChevronUp size={14} className={s.iconMuted} /> : <ChevronDown size={14} className={s.iconMuted} />}
        </button>

        {showClassic && (
          <div className={s.tableWrap}>
            <table className={s.classic}>
              <thead>
                <tr className={s.classicHead}>
                  <th className={s.classicCorner}>{t('schemeCol')}</th>
                  {ORDER.map(id => (
                    <th key={id} className={cn(s.classicTh, activePlanet === id && s.thGold)}>
                      {PLANET_GLYPHS[id]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SCHEME_IDS.map(schemeId => (
                  <tr key={schemeId} className={s.classicRow}>
                    <td className={s.classicName}>{schemeLabel(schemeId)}</td>
                    {ORDER.map(id => {
                      const score = (vimsopaka.planets[id]?.[schemeId] as number) ?? 0
                      return (
                        <td
                          key={`${schemeId}-${id}`}
                          onClick={() => { setActivePlanet(id); setSelectedScheme(schemeId) }}
                          className={cn(s.classicTd, activePlanet === id && s.classicTdOn)}
                          style={{ color: getScoreColor(score) }}
                        >
                          {score.toFixed(2)}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Legend + Info ───────────────────────────────────── */}
      <div className={cn(s.card, s.legendCard)}>
        <div className={cn(s.caps, s.capsRow, s.capsRowTight, s.legendTitle)}>
          <Gem size={12} className={s.iconGold} />
          {t('legend')}
        </div>
        <div className={s.legend}>
          {DIGNITY_IDS.map((key) => (
            <div key={key} className={s.legendItem}>
              <span className={s.legendSwatch} style={{ background: getDignityColor(key) }} />
              <span className={s.legendLabel}>
                {t(`dignity.${key}`)}
              </span>
              <span className={s.legendPts}>
                ({DIGNITY_POINTS_DISPLAY[key] ?? '?'})
              </span>
            </div>
          ))}
        </div>
        <div className={s.info}>
          <Info size={13} className={s.infoIcon} />
          <div>
            <strong className={s.infoLabel}>{t('formulaLabel')} </strong>
            {t('formula')}
          </div>
        </div>
      </div>

    </div>
  )
}
