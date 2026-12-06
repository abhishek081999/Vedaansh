'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/relationship/bondArt.tsx
//  Visual pieces for the Relationship and marriage panel:
//  the union wheel (Lagna ↔ 7th with the marriage karakas),
//  the Self ↔ Partner medallions, and the score-meter icons.
//  Pure SVG, token-themed; reads only the chart already in the browser.
// ─────────────────────────────────────────────────────────────

import React from 'react'
import { useTranslations } from 'next-intl'
import { Flame, Gem, Infinity as InfinityIcon, Sparkles, Sun, type LucideIcon } from 'lucide-react'
import { grahaName, rashiName } from '@/i18n/jyotish'
import { useLang } from '@/i18n/useLang'
import type { ChartOutput, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import type { DimensionScore, LifeTone } from '@/lib/engine/marriedLifeAnalysis'
import s from '@/features/relationship/bondArt.module.css'

/** Sign rulers (whole-sign). */
const SIGN_LORDS: Record<Rashi, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

/** Zodiac glyphs, forced to text presentation so no platform draws them as emoji. */
const RASHI_GLYPH: Record<Rashi, string> = {
  1: '♈︎', 2: '♉︎', 3: '♊︎', 4: '♋︎', 5: '♌︎', 6: '♍︎',
  7: '♎︎', 8: '♏︎', 9: '♐︎', 10: '♑︎', 11: '♒︎', 12: '♓︎',
}

/** The karakas of marriage, drawn on the wheel. The 7th lord is added when it is another planet. */
const KARAKAS: GrahaId[] = ['Ve', 'Ju', 'Ma', 'Sa']

export const DIMENSION_ICONS: Record<DimensionScore['id'], LucideIcon> = {
  flavor: Sparkles,
  passion: Flame,
  longevity: InfinityIcon,
  blessing: Sun,
  outcome: Gem,
}

function toneClass(tone: LifeTone): string {
  return tone === 'supportive' ? s.toneSupportive : tone === 'caution' ? s.toneCaution : s.toneMixed
}

function scoreTone(score: number): LifeTone {
  return score >= 7 ? 'supportive' : score <= 3 ? 'caution' : 'mixed'
}

const signOf = (asc: Rashi, house: number) => ((((asc - 1) + house - 1) % 12) + 1) as Rashi
const houseOf = (asc: Rashi, rashi: Rashi) => ((rashi - asc + 12) % 12) + 1

/** Screen point on the wheel. House 1 sits on the left (the rising horizon) and houses run counter-clockwise. */
function at(cx: number, cy: number, r: number, deg: number) {
  const a = (deg * Math.PI) / 180
  return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) }
}

/** Angle of a point inside a house, 0–30° through the sign. */
const houseAngle = (house: number, degInSign = 15) => 180 + (house - 1) * 30 - 15 + degInSign

function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) {
  const p0 = at(cx, cy, r1, a0)
  const p1 = at(cx, cy, r1, a1)
  const p2 = at(cx, cy, r0, a1)
  const p3 = at(cx, cy, r0, a0)
  return `M${p0.x} ${p0.y} A${r1} ${r1} 0 0 0 ${p1.x} ${p1.y} L${p2.x} ${p2.y} A${r0} ${r0} 0 0 1 ${p3.x} ${p3.y}Z`
}

interface Marker {
  id: GrahaId
  house: number
  angle: number
  r: number
  isLord: boolean
}

/**
 * The union wheel: twelve houses with the Lagna (you) on the left and the 7th (the partner)
 * on the right, the marriage karakas placed by sign and degree, and the overall score at the hub.
 */
export function BondWheel({ chart, score }: { chart: ChartOutput; score: number }) {
  const t = useTranslations('relationshipMarriage.art')
  const { lang } = useLang()
  const asc = chart.lagnas.ascRashi as Rashi
  const seventhSign = signOf(asc, 7)
  const lord = SIGN_LORDS[seventhSign]
  const shown = KARAKAS.includes(lord) ? KARAKAS : [...KARAKAS, lord]

  const C = 130
  const R_OUT = 118
  const R_BAND = 96
  const R_PLANET = 78
  const R_HUB = 38

  // Place markers by real degree; nudge inward when two sit within 11° of each other.
  const markers: Marker[] = []
  for (const id of shown) {
    const g = chart.grahas.find(x => x.id === id)
    if (!g) continue
    const house = houseOf(asc, g.rashi)
    const angle = houseAngle(house, Math.max(3, Math.min(27, g.degree)))
    const clashes = markers.filter(m => Math.abs(m.angle - angle) < 11).length
    markers.push({ id, house, angle, r: R_PLANET - clashes * 17, isLord: id === lord })
  }

  const clamped = Math.max(0, Math.min(10, score))
  const hubCirc = 2 * Math.PI * (R_HUB - 4)
  const hubOffset = hubCirc * (1 - clamped / 10)
  const tone = scoreTone(score)

  const self = at(C, C, R_HUB + 6, 180)
  const partner = at(C, C, R_HUB + 6, 0)
  const selfEnd = at(C, C, R_BAND - 4, 180)
  const partnerEnd = at(C, C, R_BAND - 4, 0)

  return (
    <figure className={`${s.wheelWrap} ${toneClass(tone)}`}>
      <svg
        className={s.wheel}
        viewBox="-16 0 292 260"
        role="img"
        aria-label={t('wheelAria', {
          score: score.toFixed(1),
          lagna: rashiName(asc, lang, RASHI_NAMES[asc]),
          seventh: rashiName(seventhSign, lang, RASHI_NAMES[seventhSign]),
        })}
      >
        <defs>
          <linearGradient id="bond-axis" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="var(--gold)" />
            <stop offset="100%" stopColor="var(--rose)" />
          </linearGradient>
          <radialGradient id="bond-glow">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={C} cy={C} r={R_OUT + 8} fill="url(#bond-glow)" />

        {/* House band */}
        {Array.from({ length: 12 }, (_, i) => {
          const house = i + 1
          const mid = houseAngle(house)
          const sign = signOf(asc, house)
          const glyph = at(C, C, (R_OUT + R_BAND) / 2, mid)
          const num = at(C, C, R_BAND - 9, mid)
          const cls = house === 1 ? s.segSelf : house === 7 ? s.segPartner : s.seg
          return (
            <g key={house}>
              <path className={cls} d={sector(C, C, R_BAND, R_OUT, mid - 15, mid + 15)} />
              <text className={s.glyph} x={glyph.x} y={glyph.y} dominantBaseline="central" textAnchor="middle">
                {RASHI_GLYPH[sign]}
              </text>
              <text className={s.houseNum} x={num.x} y={num.y} dominantBaseline="central" textAnchor="middle">
                {house}
              </text>
            </g>
          )
        })}

        {/* Inner guide ring */}
        <circle className={s.guide} cx={C} cy={C} r={R_BAND - 18} />

        {/* The axis: you to partner */}
        <line className={s.axis} pathLength={1} x1={selfEnd.x} y1={selfEnd.y} x2={self.x} y2={self.y} />
        <line className={s.axis} pathLength={1} x1={partner.x} y1={partner.y} x2={partnerEnd.x} y2={partnerEnd.y} />
        <circle className={s.axisNodeSelf} cx={selfEnd.x} cy={selfEnd.y} r={4} />
        <circle className={s.axisNodePartner} cx={partnerEnd.x} cy={partnerEnd.y} r={4} />

        {/* Karakas */}
        {markers.map((m, i) => {
          const p = at(C, C, m.r, m.angle)
          return (
            <g key={m.id} className={s.planet} style={{ animationDelay: `${0.35 + i * 0.09}s` }}>
              <title>
                {grahaName(m.id, lang, GRAHA_NAMES[m.id])}
                {m.isLord ? ` · ${t('lordTag')}` : ''} · {t('houseN', { house: m.house })}
              </title>
              {m.isLord ? <circle className={s.lordHalo} cx={p.x} cy={p.y} r={13} /> : null}
              <circle cx={p.x} cy={p.y} r={10} fill={`var(--bond-${m.id.toLowerCase()})`} className={s.planetDot} />
              <text className={s.planetText} x={p.x} y={p.y} dominantBaseline="central" textAnchor="middle">
                {m.id}
              </text>
            </g>
          )
        })}

        {/* Hub: overall score */}
        <circle className={s.hubFace} cx={C} cy={C} r={R_HUB} />
        <circle className={s.hubTrack} cx={C} cy={C} r={R_HUB - 4} />
        <circle
          className={s.hubValue}
          cx={C}
          cy={C}
          r={R_HUB - 4}
          strokeDasharray={hubCirc}
          strokeDashoffset={hubOffset}
          transform={`rotate(-90 ${C} ${C})`}
          style={{ '--hub-full': hubCirc, '--hub-offset': hubOffset } as React.CSSProperties}
        />
        <text className={s.hubScore} x={C} y={C - 4} textAnchor="middle" dominantBaseline="central">
          {score.toFixed(1)}
        </text>
        <text className={s.hubCaption} x={C} y={C + 15} textAnchor="middle" dominantBaseline="central">
          {t('of10')}
        </text>

        {/* End labels, set along the horizon */}
        <text className={s.endLabel} x={C - R_OUT - 8} y={C} textAnchor="middle" transform={`rotate(-90 ${C - R_OUT - 8} ${C})`}>{t('you')}</text>
        <text className={`${s.endLabel} ${s.endPartner}`} x={C + R_OUT + 8} y={C} textAnchor="middle" transform={`rotate(90 ${C + R_OUT + 8} ${C})`}>{t('partner')}</text>
      </svg>
      <figcaption className={s.legend}>
        {markers.map(m => (
          <span key={m.id} className={s.legendItem}>
            <span className={s.legendDot} style={{ background: `var(--bond-${m.id.toLowerCase()})` }} aria-hidden />
            {grahaName(m.id, lang, GRAHA_NAMES[m.id])}
            {m.isLord ? <span className={s.legendTag}>{t('lordTag')}</span> : null}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

/**
 * Two medallions for the Lagna–7th axis: the sign you rise in and the sign you seek in a partner.
 */
export function AxisMedallions({ chart }: { chart: ChartOutput }) {
  const t = useTranslations('relationshipMarriage.art')
  const { lang } = useLang()
  const asc = chart.lagnas.ascRashi as Rashi
  const seventh = signOf(asc, 7)
  const medal = (rashi: Rashi, role: string, house: number, cls: string) => (
    <div className={`${s.medal} ${cls}`}>
      <span className={s.medalRing} aria-hidden>
        <span className={s.medalGlyph}>{RASHI_GLYPH[rashi]}</span>
      </span>
      <span className={s.medalRole}>{role}</span>
      <strong className={s.medalSign}>{rashiName(rashi, lang, RASHI_NAMES[rashi])}</strong>
      <span className={s.medalMeta}>{t('houseLord', { house, lord: grahaName(SIGN_LORDS[rashi], lang, GRAHA_NAMES[SIGN_LORDS[rashi]]) })}</span>
    </div>
  )
  return (
    <div className={s.axisArt} role="img" aria-label={t('axisAria', {
      lagna: rashiName(asc, lang, RASHI_NAMES[asc]),
      seventh: rashiName(seventh, lang, RASHI_NAMES[seventh]),
    })}>
      {medal(asc, t('you'), 1, s.medalSelf)}
      <svg className={s.thread} viewBox="0 0 160 40" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="bond-thread" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="var(--gold)" />
            <stop offset="100%" stopColor="var(--rose)" />
          </linearGradient>
        </defs>
        <path className={s.threadPath} pathLength={1} d="M0 20 C 40 2, 60 38, 80 20 S 120 2, 160 20" />
        <path className={s.threadPath2} pathLength={1} d="M0 20 C 40 38, 60 2, 80 20 S 120 38, 160 20" />
        <circle cx="80" cy="20" r="5" className={s.knot} />
      </svg>
      {medal(seventh, t('partner'), 7, s.medalPartner)}
    </div>
  )
}

/**
 * A marigold toran: the garland hung over a doorway for a wedding. Drawn as a repeating
 * tile so it spans any width without stretching the flowers.
 */
export function Toran() {
  return (
    <svg className={s.toran} aria-hidden focusable="false">
      <defs>
        <radialGradient id="toran-bloom" cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#ffd166" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d9480f" />
        </radialGradient>
        <linearGradient id="toran-leaf" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#4d7c0f" />
          <stop offset="100%" stopColor="#3f6212" />
        </linearGradient>
        <pattern id="toran-tile" width="72" height="44" patternUnits="userSpaceOnUse">
          {/* The swag of the string */}
          <path d="M0 6 Q36 26 72 6" fill="none" stroke="#b45309" strokeWidth="1.2" strokeOpacity="0.55" />
          {/* Marigolds on the string */}
          {[[0, 6], [72, 6], [18, 13.5], [54, 13.5]].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r={x % 72 === 0 ? 6 : 4.2} fill="url(#toran-bloom)" />
              <circle cx={x} cy={y} r={x % 72 === 0 ? 6 : 4.2} fill="none" stroke="#c2410c" strokeOpacity="0.45" strokeDasharray="1.4 1.2" />
            </g>
          ))}
          {/* A mango leaf at the dip, with a bead */}
          <g className={s.toranLeaf}>
            <path d="M36 16 C 31 24, 32 32, 36 38 C 40 32, 41 24, 36 16 Z" fill="url(#toran-leaf)" />
            <path d="M36 18 L36 36" stroke="#d9f99d" strokeOpacity="0.5" strokeWidth="0.6" />
          </g>
          <circle cx="36" cy="16" r="2.6" fill="#dc2626" />
        </pattern>
      </defs>
      <rect width="100%" height="44" fill="url(#toran-tile)" />
    </svg>
  )
}

/** Two interlocking wedding bands with a spark: the art on the Gold teaser card. */
export function WeddingRings({ size = 76 }: { size?: number }) {
  return (
    <svg className={s.rings} width={size} height={size * 0.8} viewBox="0 0 100 80" aria-hidden focusable="false">
      <defs>
        <linearGradient id="ring-gold" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#d4a017" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id="ring-rose" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#fecdd3" />
          <stop offset="50%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <circle cx="38" cy="46" r="22" fill="none" stroke="url(#ring-gold)" strokeWidth="6" />
      <circle cx="62" cy="46" r="22" fill="none" stroke="url(#ring-rose)" strokeWidth="6" />
      {/* Re-draw the top of the gold band's right arc over the rose band so the rings interlock */}
      <path d="M50 27.6 A22 22 0 0 1 60 46" fill="none" stroke="url(#ring-gold)" strokeWidth="6" />
      <path className={s.ringSpark} d="M62 6 L64.2 12.8 L71 15 L64.2 17.2 L62 24 L59.8 17.2 L53 15 L59.8 12.8 Z" fill="#fbbf24" />
    </svg>
  )
}
