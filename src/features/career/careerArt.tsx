'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/career/careerArt.tsx
//  Visual pieces for the Career and profession desk:
//  the karma skyline (the five scores as buildings under the
//  midheaven sun), the change signpost, the locked briefcase,
//  and the score-meter icons. Pure SVG, token-themed.
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import { Briefcase, Coins, Crown, Landmark, Wrench, type LucideIcon } from 'lucide-react'
import { rashiName } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput, Rashi } from '@/types/astrology'
import { RASHI_NAMES } from '@/types/astrology'
import type { CareerScore } from '@/lib/engine/careerProfession'
import s from '@/features/career/careerArt.module.css'

export const CAREER_SCORE_ICONS: Record<CareerScore['id'], LucideIcon> = {
  status: Crown,
  authority: Landmark,
  profession: Briefcase,
  skill: Wrench,
  gains: Coins,
}

const RASHI_GLYPH: Record<Rashi, string> = {
  1: '♈︎', 2: '♉︎', 3: '♊︎', 4: '♋︎', 5: '♌︎', 6: '♍︎',
  7: '♎︎', 8: '♏︎', 9: '♐︎', 10: '♑︎', 11: '♒︎', 12: '♓︎',
}

function toneClass(score: number): string {
  return score >= 7 ? s.toneSupportive : score <= 3 ? s.toneCaution : s.toneMixed
}

const GROUND = 150
const BW = 40
const GAP = 13
const X0 = (300 - (5 * BW + 4 * GAP)) / 2

/** Each score gets its own roofline, so the skyline reads as five kinds of work. */
function roof(id: CareerScore['id'], x: number, top: number): React.ReactNode {
  const mid = x + BW / 2
  switch (id) {
    case 'status': // palace dome with a spire
      return (
        <>
          <path d={`M${x + 4} ${top} A${BW / 2 - 4} ${BW / 2 - 6} 0 0 1 ${x + BW - 4} ${top}Z`} />
          <path d={`M${mid} ${top - 14} L${mid} ${top - 24}`} className={s.spire} />
          <circle cx={mid} cy={top - 25} r={2.2} className={s.finial} />
        </>
      )
    case 'authority': // a pediment over columns
      return <path d={`M${x - 3} ${top} L${mid} ${top - 13} L${x + BW + 3} ${top}Z`} />
    case 'profession': // office tower with an antenna
      return (
        <>
          <rect x={x + 8} y={top - 6} width={BW - 16} height={6} />
          <path d={`M${mid} ${top - 6} L${mid} ${top - 20}`} className={s.spire} />
          <circle cx={mid} cy={top - 21} r={1.8} className={s.beacon} />
        </>
      )
    case 'skill': // workshop sawtooth roof
      return <path d={`M${x} ${top} L${x} ${top - 9} L${x + BW / 3} ${top} L${x + BW / 3} ${top - 9} L${x + (2 * BW) / 3} ${top} L${x + (2 * BW) / 3} ${top - 9} L${x + BW} ${top}Z`} />
    case 'gains': // treasury with a coin on top
      return (
        <>
          <rect x={x + 5} y={top - 4} width={BW - 10} height={4} />
          <circle cx={mid} cy={top - 13} r={8} className={s.coin} />
          <text x={mid} y={top - 13} className={s.coinMark} textAnchor="middle" dominantBaseline="central">₹</text>
        </>
      )
  }
}

/**
 * The karma skyline: the five career scores as buildings whose height is the score,
 * with windows lit in proportion, under the sun at the midheaven carrying the 10th sign.
 */
export function KarmaSkyline({ chart, scores }: { chart: ChartOutput; scores: CareerScore[] }) {
  const t = useTranslations('careerProfession.art')
  const { lang } = useLang()
  const asc = chart.lagnas.ascRashi as Rashi
  const tenth = ((((asc - 1) + 9) % 12) + 1) as Rashi
  const tenthName = rashiName(tenth, lang, RASHI_NAMES[tenth])
  const shown = scores.slice(0, 5)

  return (
    <figure className={s.skyWrap}>
      <svg
        className={s.sky}
        viewBox="0 0 300 178"
        role="img"
        aria-label={t('skylineAria', {
          sign: tenthName,
          scores: shown.map(d => `${d.label} ${d.score}/10`).join(', '),
        })}
      >
        <defs>
          <linearGradient id="karma-sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="karma-sun" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="60%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#c2410c" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width="300" height={GROUND} rx="10" fill="url(#karma-sky)" />

        {/* Midheaven sun: the 10th sign at the top of the sky */}
        <g className={s.rays}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6
            return (
              <line
                key={i}
                x1={150 + Math.cos(a) * 22}
                y1={27 + Math.sin(a) * 22}
                x2={150 + Math.cos(a) * 29}
                y2={27 + Math.sin(a) * 29}
              />
            )
          })}
        </g>
        <circle cx="150" cy="27" r="18" fill="url(#karma-sun)" className={s.sun} />
        <text x="150" y="26" className={s.sunGlyph} textAnchor="middle" dominantBaseline="central">{RASHI_GLYPH[tenth]}</text>
        <text x="182" y="20" className={s.sunLabel}>{t('midheaven')}</text>
        <text x="182" y="31" className={s.sunSign}>{tenthName}</text>

        {/* Buildings */}
        {shown.map((d, i) => {
          const x = X0 + i * (BW + GAP)
          const h = 16 + Math.max(0, Math.min(10, d.score)) * 8
          const top = GROUND - h
          const rows = Math.max(0, Math.floor((h - 22) / 11))
          const total = rows * 3
          const lit = Math.round((Math.max(0, Math.min(10, d.score)) / 10) * total)
          return (
            <g key={d.id} className={`${s.building} ${toneClass(d.score)}`} style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
              <title>{`${d.label} · ${d.planet} · ${d.score}/10`}</title>
              <g className={s.roof}>{roof(d.id, x, top)}</g>
              <rect className={s.body} x={x} y={top} width={BW} height={h} rx="1.5" />
              {Array.from({ length: total }, (_, w) => {
                const row = Math.floor(w / 3)
                const col = w % 3
                // Light from the ground up, the way a building fills in the evening.
                const fromBottom = (rows - 1 - row) * 3 + col
                return (
                  <rect
                    key={w}
                    className={fromBottom < lit ? s.windowLit : s.window}
                    x={x + 6 + col * 11}
                    y={top + 6 + row * 11}
                    width={6}
                    height={6}
                    rx="0.8"
                  />
                )
              })}
              <rect className={s.door} x={x + BW / 2 - 8} y={GROUND - 15} width={16} height={15} rx="2" />
              <text className={s.score} x={x + BW / 2} y={GROUND - 4} textAnchor="middle">{d.score}</text>
              <text className={s.label} x={x + BW / 2} y={GROUND + 15} textAnchor="middle">{d.label}</text>
            </g>
          )
        })}

        <line className={s.ground} x1="6" x2="294" y1={GROUND} y2={GROUND} />
      </svg>
    </figure>
  )
}

/** A two-way signpost: stay and grow, or move on. Art for the change teaser. */
export function Signpost({ size = 64 }: { size?: number }) {
  return (
    <svg className={s.signpost} width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable="false">
      <rect x="29.5" y="10" width="5" height="50" rx="1.5" className={s.post} />
      <g className={s.boardRight}>
        <path d="M34 14 H54 L60 20 L54 26 H34 Z" className={s.boardA} />
        <path d="M40 20 H52" className={s.boardLine} />
      </g>
      <g className={s.boardLeft}>
        <path d="M30 30 H10 L4 36 L10 42 H30 Z" className={s.boardB} />
        <path d="M14 36 H26" className={s.boardLine} />
      </g>
      <ellipse cx="32" cy="60" rx="14" ry="2.5" className={s.postShadow} />
    </svg>
  )
}

/** A briefcase with a spark: the art on the Gold teaser card. */
export function BriefcaseArt({ size = 70 }: { size?: number }) {
  return (
    <svg className={s.briefcase} width={size} height={size * 0.86} viewBox="0 0 80 69" aria-hidden focusable="false">
      <defs>
        <linearGradient id="case-body" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id="case-gold" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#d4a017" />
        </linearGradient>
      </defs>
      <path d="M28 20 V14 a4 4 0 0 1 4 -4 H48 a4 4 0 0 1 4 4 V20" fill="none" stroke="url(#case-gold)" strokeWidth="4" />
      <rect x="8" y="20" width="64" height="44" rx="6" fill="url(#case-body)" />
      <path d="M8 36 H72" stroke="#451a03" strokeOpacity="0.5" strokeWidth="1.5" />
      <rect x="34" y="31" width="12" height="10" rx="2" fill="url(#case-gold)" />
      <path className={s.caseSpark} d="M68 2 L70 8 L76 10 L70 12 L68 18 L66 12 L60 10 L66 8 Z" fill="#fbbf24" />
    </svg>
  )
}
