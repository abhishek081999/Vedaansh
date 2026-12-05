// ─────────────────────────────────────────────────────────────
//  src/features/houses/HouseVisuals.tsx
//  House workspace visuals — Bhava Chalit wheel (Sripati houses
//  over the zodiac), Bhava Bala rose, Purushartha house grid,
//  and the per-house sandhi → madhya → sandhi position meter
// ─────────────────────────────────────────────────────────────
'use client'

import React, { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import type { BhavaBalaResult, GrahaData, Rashi } from '@/types/astrology'
import { RASHI_NAMES, RASHI_SHORT } from '@/types/astrology'
import { useLang } from '@/i18n/useLang'
import { GRAHA_HI, GRAHA_SHORT_HI, RASHI_HI } from '@/i18n/jyotish'
import { lordColor } from '@/features/dasha/dashaPalette'
import { arcPath, polar, VizCard, Legend } from '@/components/ui/viz'
import { cn } from '@/lib/ui/cn'
import css from './HouseVisuals.module.css'

/** Planet glyph: English two-letter id, Hindi short name; Md/Gk stay as they are. */
function glyph(id: string, hi: boolean): string {
  return hi ? (GRAHA_SHORT_HI as Record<string, string>)[id] ?? id : id
}

const TAU = Math.PI * 2
const RAD = Math.PI / 180

function norm360(x: number): number {
  return ((x % 360) + 360) % 360
}

/** Forward distance from a to b along the zodiac (0–360). */
function span(a: number, b: number): number {
  return norm360(b - a)
}

export interface HouseVizDatum {
  houseNum: number
  madhya: number
  sandhiStart: number
  sandhiEnd: number
  rashi: Rashi
  planetsInHouse: GrahaData[]
  upagrahasInHouse: { id: string; lon: number }[]
}

// ── Bhava Chalit wheel ────────────────────────────────────────

/**
 * Lagna sits at 9 o'clock and the zodiac runs counter-clockwise, as on a
 * printed chart wheel. Outer band = signs (equal 30°), middle band = Sripati
 * bhavas (unequal, sandhi to sandhi), inner ring = planets at true longitude.
 */
export function BhavaChalitWheel({
  houses,
  grahas,
  ascDegree,
  ascRashi,
  selected,
  onSelect,
}: {
  houses: HouseVizDatum[]
  grahas: GrahaData[]
  ascDegree: number
  ascRashi: Rashi
  selected: number | null
  onSelect: (house: number) => void
}) {
  const t = useTranslations('houseGuide.visuals')
  const { hi } = useLang()
  const S = 420
  const c = S / 2
  const R_SIGN_O = 200
  const R_SIGN_I = 176
  const R_HOUSE_O = 172
  const R_HOUSE_I = 128
  const R_PLANET = 104

  // Longitude → polar angle (0 = top, clockwise). Lagna → 9 o'clock (−π/2).
  const ang = (lon: number) => -Math.PI / 2 - span(ascDegree, lon) * RAD
  // Ring slice from lon a forward to lon b (counter-clockwise on screen).
  const slice = (a: number, b: number, rO: number, rI: number) => {
    const end = ang(a)
    return arcPath(c, c, rO, rI, end - span(a, b) * RAD, end)
  }

  const shifts = useMemo(
    () =>
      grahas
        .map((g) => {
          const ws = ((g.rashi - ascRashi + 12) % 12) + 1
          const h = houses.find((x) => x.planetsInHouse.some((p) => p.id === g.id))?.houseNum
          return h && h !== ws ? { id: g.id, from: ws, to: h } : null
        })
        .filter((x): x is { id: GrahaData['id']; from: number; to: number } => x !== null),
    [grahas, houses, ascRashi],
  )

  // Stagger planet glyphs: each takes the outermost tier where no neighbour's
  // glyph would touch it (gap measured around the circle so clusters at the
  // Lagna wrap correctly). Inner tiers need a wider angle for the same pixels.
  const placed = useMemo(() => {
    const TIER_R = [R_PLANET, R_PLANET - 24, R_PLANET - 48, R_PLANET - 72]
    const taken: { lon: number; tier: number }[] = []
    const gap = (a: number, b: number) => Math.min(span(a, b), span(b, a))
    return [...grahas]
      .sort((a, b) => a.lonSidereal - b.lonSidereal)
      .map((g) => {
        let tier = 0
        const clash = (t: number) => {
          const minDeg = (24 / TIER_R[t]) / RAD
          return taken.some((x) => x.tier === t && gap(x.lon, g.lonSidereal) < minDeg)
        }
        while (tier < TIER_R.length - 1 && clash(tier)) tier++
        taken.push({ lon: g.lonSidereal, tier })
        return { g, r: TIER_R[tier] }
      })
  }, [grahas])

  const shiftIds = new Set(shifts.map((s) => s.id))

  return (
    <div className={css.wheel}>
      <svg viewBox={`0 0 ${S} ${S}`} width="100%" className={css.svg} role="img" aria-label={t('wheelAria')}>
        <defs>
          <radialGradient id="hv-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.12} />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={c} cy={c} r={R_SIGN_O + 6} fill="var(--surface-1)" stroke="var(--border)" />
        <circle cx={c} cy={c} r={R_HOUSE_I - 2} fill="url(#hv-core)" />

        {/* Sign band */}
        {Array.from({ length: 12 }, (_, i) => {
          const r = (i + 1) as Rashi
          const start = i * 30
          const [tx, ty] = polar(c, c, (R_SIGN_O + R_SIGN_I) / 2, ang(start + 15))
          const isAsc = r === ascRashi
          return (
            <g key={`s${r}`}>
              <path d={slice(start, start + 30, R_SIGN_O, R_SIGN_I)} fill={isAsc ? 'var(--gold-faint)' : i % 2 ? 'var(--surface-2)' : 'var(--surface-3)'} stroke="var(--border-soft)" />
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight="600" fill={isAsc ? 'var(--text-gold)' : 'var(--text-muted)'}>
                {hi ? RASHI_HI[r] : RASHI_SHORT[r]}
              </text>
            </g>
          )
        })}

        {/* Sripati houses */}
        {houses.map((h) => {
          const isSel = selected === h.houseNum
          const kendra = h.houseNum % 3 === 1
          const [tx, ty] = polar(c, c, (R_HOUSE_O + R_HOUSE_I) / 2, ang(h.madhya))
          return (
            <g key={`h${h.houseNum}`} onClick={() => onSelect(h.houseNum)} className={css.svgHit}>
              <title>{t('houseTitle', { n: h.houseNum, sign: hi ? RASHI_HI[h.rashi] : RASHI_NAMES[h.rashi], width: span(h.sandhiStart, h.sandhiEnd).toFixed(1) })}</title>
              <path
                d={slice(h.sandhiStart, h.sandhiEnd, R_HOUSE_O, R_HOUSE_I)}
                fill={isSel ? 'var(--gold)' : kendra ? 'var(--surface-3)' : 'var(--surface-2)'}
                fillOpacity={isSel ? 0.35 : 1}
                stroke={isSel ? 'var(--gold)' : 'var(--border)'}
                strokeWidth={isSel ? 1.6 : 0.8}
              />
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fontSize={15} fontWeight="600" fill={isSel ? 'var(--text-primary)' : kendra ? 'var(--text-gold)' : 'var(--text-secondary)'} className={css.houseNum}>
                {h.houseNum}
              </text>
            </g>
          )
        })}

        {/* Sandhi spokes + madhya ticks */}
        {houses.map((h) => {
          const [x0, y0] = polar(c, c, R_HOUSE_I - 10, ang(h.sandhiEnd))
          const [x1, y1] = polar(c, c, R_SIGN_O, ang(h.sandhiEnd))
          const [m0, m1] = [polar(c, c, R_HOUSE_O - 7, ang(h.madhya)), polar(c, c, R_HOUSE_O, ang(h.madhya))]
          return (
            <g key={`sp${h.houseNum}`} pointerEvents="none">
              <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--border-bright)" strokeWidth={0.8} strokeDasharray="2 2" />
              <line x1={m0[0]} y1={m0[1]} x2={m1[0]} y2={m1[1]} stroke="var(--gold)" strokeWidth={2} />
            </g>
          )
        })}

        {/* Lagna and MC axes */}
        {[{ lon: ascDegree, label: t('asc') }, { lon: houses[9]?.madhya, label: t('mc') }].map((a) =>
          a.lon === undefined ? null : (() => {
            const [x0, y0] = polar(c, c, R_HOUSE_I - 4, ang(a.lon))
            const [x1, y1] = polar(c, c, R_SIGN_O + 6, ang(a.lon))
            const [lx, ly] = polar(c, c, R_SIGN_I - 4, ang(a.lon))
            return (
              <g key={a.label} pointerEvents="none">
                <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--gold)" strokeWidth={1.8} />
                <text x={lx + 4} y={ly - 7} textAnchor="start" fontSize={9} fontWeight="600" fill="var(--gold)" paintOrder="stroke" stroke="var(--surface-1)" strokeWidth={3}>
                  {a.label}
                </text>
              </g>
            )
          })(),
        )}

        {/* Planets */}
        {placed.map(({ g, r }) => {
          const a = ang(g.lonSidereal)
          const [px, py] = polar(c, c, r, a)
          const [tx, ty] = polar(c, c, R_HOUSE_I - 3, a)
          const col = lordColor(g.id)
          const shifted = shiftIds.has(g.id)
          return (
            <g key={g.id}>
              <title>{`${hi ? GRAHA_HI[g.id] : g.name} ${hi ? RASHI_HI[g.rashi] : g.rashiName} ${g.degree.toFixed(1)}°${g.isRetro ? ' (R)' : ''}${shifted ? t('shiftTitle') : ''}`}</title>
              <line x1={px} y1={py} x2={tx} y2={ty} stroke={col} strokeOpacity={0.45} strokeWidth={1} />
              <circle cx={tx} cy={ty} r={2} fill={col} />
              <circle cx={px} cy={py} r={10.5} fill="var(--surface-1)" stroke={col} strokeWidth={shifted ? 2.2 : 1.2} strokeDasharray={shifted ? '3 2' : undefined} />
              <text x={px} y={py} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fontWeight="600" fill={col} className={css.planetGlyph}>
                {glyph(g.id, hi)}
                {g.isRetro ? 'ᴿ' : ''}
              </text>
            </g>
          )
        })}

        {/* Upagrahas (Mandi / Gulika) */}
        {houses.flatMap((h) => h.upagrahasInHouse).map((u) => {
          const [ux, uy] = polar(c, c, R_HOUSE_I + 8, ang(u.lon))
          return (
            <g key={u.id}>
              <title>{u.id}</title>
              <rect x={ux - 4} y={uy - 4} width={8} height={8} transform={`rotate(45 ${ux} ${uy})`} fill="var(--rose)" />
            </g>
          )
        })}
      </svg>
      <Legend
        items={[
          { label: t('legendMadhya'), color: 'var(--gold)' },
          { label: t('legendSandhi'), color: 'var(--border-bright)', dashed: true },
          { label: t('legendUpagraha'), color: 'var(--rose)' },
        ]}
      />
      {shifts.length > 0 ? (
        <div className={css.shifts}>
          <span className={css.shiftsLabel}>{t('shiftsLabel')}</span>
          {shifts.map((s) => (
            <span key={s.id} className={css.shiftChip} style={{ border: `1px solid ${lordColor(s.id)}`, color: lordColor(s.id) }}>
              {glyph(s.id, hi)} {hi ? `भाव ${s.from} → भाव ${s.to}` : `H${s.from} → H${s.to}`}
            </span>
          ))}
        </div>
      ) : (
        <div className={css.noShifts}>{t('noShifts')}</div>
      )}
    </div>
  )
}

// ── Bhava Bala rose ───────────────────────────────────────────

/** 12 equal wedges in house order; wedge length = Bhava Bala in rupas. */
export function HouseStrengthRose({
  bhavaBala,
  selected,
  onSelect,
}: {
  bhavaBala: BhavaBalaResult
  selected: number | null
  onSelect: (house: number) => void
}) {
  const t = useTranslations('houseGuide.visuals')
  const S = 260
  const c = S / 2
  const R0 = 26
  const R1 = 108
  const rows = Array.from({ length: 12 }, (_, i) => bhavaBala.houses[i + 1]).filter(Boolean)
  const max = Math.max(1, ...rows.map((h) => h.totalRupa))
  const step = TAU / 12
  // House 1 at 9 o'clock, counter-clockwise — same orientation as the wheel.
  const a0 = (h: number) => -Math.PI / 2 - h * step

  return (
    <svg viewBox={`0 0 ${S} ${S}`} width="100%" className={css.svgRose} role="img" aria-label={t('roseAria')}>
      {[0.5, 1].map((p) => (
        <circle key={p} cx={c} cy={c} r={R0 + (R1 - R0) * p} fill="none" stroke="var(--border-soft)" strokeDasharray={p === 1 ? undefined : '2 3'} />
      ))}
      {rows.map((h) => {
        const r = R0 + (R1 - R0) * (h.totalRupa / max)
        const end = a0(h.house - 1) + step / 2
        const start = end - step
        const isSel = selected === h.house
        const color = h.house === bhavaBala.strongestHouse ? 'var(--teal)' : h.house === bhavaBala.weakestHouse ? 'var(--rose)' : h.isStrong ? 'var(--gold)' : 'var(--accent)'
        const [lx, ly] = polar(c, c, R1 + 12, end - step / 2)
        return (
          <g key={h.house} onClick={() => onSelect(h.house)} className={css.svgHit}>
            <title>{`${t('roseTitle', { n: h.house, rupa: h.totalRupa.toFixed(2) })}${h.isStrong ? t('roseStrong') : ''}`}</title>
            <path d={arcPath(c, c, R1, R0, start + 0.03, end - 0.03)} fill="var(--surface-2)" />
            <path d={arcPath(c, c, r, R0, start + 0.03, end - 0.03)} fill={color} fillOpacity={isSel ? 1 : 0.75} stroke={isSel ? 'var(--text-primary)' : 'none'} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize={9.5} fontWeight={isSel ? 800 : 600} fill={isSel ? 'var(--text-primary)' : 'var(--text-muted)'}>
              {h.house}
            </text>
          </g>
        )
      })}
      <text x={c} y={c} textAnchor="middle" dominantBaseline="middle" fontSize={9} fill="var(--text-muted)">
        {t('rupa')}
      </text>
    </svg>
  )
}

// ── Purushartha grid ──────────────────────────────────────────

const PURUSHARTHA: { id: string; label: string; houses: number[] }[] = [
  { id: 'dharma', label: 'Dharma', houses: [1, 5, 9] },
  { id: 'artha', label: 'Artha', houses: [2, 6, 10] },
  { id: 'kama', label: 'Kama', houses: [3, 7, 11] },
  { id: 'moksha', label: 'Moksha', houses: [4, 8, 12] },
]

const GROUPS: { id: string; label: string; houses: number[] }[] = [
  { id: 'kendra', label: 'Kendra', houses: [1, 4, 7, 10] },
  { id: 'trikona', label: 'Trikona', houses: [1, 5, 9] },
  { id: 'upachaya', label: 'Upachaya', houses: [3, 6, 10, 11] },
  { id: 'dusthana', label: 'Dusthana', houses: [6, 8, 12] },
]

/** Four aims of life × three houses each, with occupants and group counts. */
export function PurusharthaGrid({
  houses,
  bhavaBala,
  selected,
  onSelect,
}: {
  houses: HouseVizDatum[]
  bhavaBala?: BhavaBalaResult | null
  selected: number | null
  onSelect: (house: number) => void
}) {
  const t = useTranslations('houseGuide.visuals')
  const { hi } = useLang()
  const occ = (n: number) => houses.find((h) => h.houseNum === n)?.planetsInHouse ?? []
  const max = bhavaBala ? Math.max(1, ...Object.values(bhavaBala.houses).map((h) => h.totalRupa)) : 1

  return (
    <div className={css.grid}>
      <div className={css.aims}>
        {PURUSHARTHA.map((row) => {
          const count = row.houses.reduce((s, n) => s + occ(n).length, 0)
          return (
            <React.Fragment key={row.id}>
              <span className={cn(css.aimLabel, css[`aim-${row.id}`])}>{t(`purushartha.${row.id}`)}</span>
              {row.houses.map((n) => {
                const planets = occ(n)
                const bb = bhavaBala?.houses[n]
                const isSel = selected === n
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onSelect(n)}
                    title={bb ? t('gridTitleRupa', { n, rupa: bb.totalRupa.toFixed(2) }) : t('gridTitle', { n })}
                    className={cn(css.cell, isSel && css.sel)}
                  >
                    {bb && (
                      <span
                        aria-hidden
                        className={cn(css.bar, css[`bar-${row.id}`])}
                        style={{ width: `${(bb.totalRupa / max) * 100}%` }}
                      />
                    )}
                    <span className={css.cellNum}>{n}</span>
                    <span className={css.planets}>
                      {planets.map((p) => (
                        <span key={p.id} className={css.planet} style={{ color: lordColor(p.id) }}>
                          {glyph(p.id, hi)}
                        </span>
                      ))}
                    </span>
                  </button>
                )
              })}
              <span className={css.aimCount}>{count}</span>
            </React.Fragment>
          )
        })}
      </div>
      <div className={css.groups}>
        {GROUPS.map((g) => {
          const count = g.houses.reduce((s, n) => s + occ(n).length, 0)
          return (
            <div key={g.label} className={css.group}>
              <div className={css.groupN}>{count}</div>
              <div className={css.groupLabel}>{t(`groups.${g.id}`)}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Per-house position meter ──────────────────────────────────

/**
 * Sandhi → Madhya → Sandhi strip with each occupant placed by longitude.
 * A planet near the madhya gives the house's results fully; near a sandhi
 * it is weak and partly carries into the neighbouring house.
 */
export function SandhiMeter({ house }: { house: HouseVizDatum }) {
  const t = useTranslations('houseGuide.visuals')
  const { hi } = useLang()
  const total = span(house.sandhiStart, house.sandhiEnd) || 1
  const madhyaAt = span(house.sandhiStart, house.madhya) / total
  const items = [
    ...house.planetsInHouse.map((p) => ({ id: p.id as string, lon: p.lonSidereal, color: lordColor(p.id) })),
    ...house.upagrahasInHouse.map((u) => ({ id: u.id === 'Maandi' ? 'Md' : 'Gk', lon: u.lon, color: 'var(--rose)' })),
  ]
  const hasItems = items.length > 0
  return (
    <div>
      <div className={cn(css.meterLabels, hasItems && css.hasItems)}>
        <span>{t('sandhi')}</span>
        <span className={css.madhyaLabel}>{t('madhya')}</span>
        <span>{t('sandhi')}</span>
      </div>
      <div
        className={css.track}
        style={{
          background: `linear-gradient(90deg, var(--surface-3) 0%, var(--gold-faint) ${madhyaAt * 100}%, var(--surface-3) 100%)`,
        }}
      >
        <span aria-hidden className={css.madhyaTick} style={{ left: `${madhyaAt * 100}%` }} />
        {items.map((it, i) => {
          const at = span(house.sandhiStart, it.lon) / total
          const half = at <= madhyaAt ? madhyaAt : 1 - madhyaAt
          const strength = Math.max(0, 1 - Math.abs(at - madhyaAt) / (half || 1))
          return (
            <span
              key={it.id}
              title={t('meterTitle', { id: glyph(it.id, hi), pct: (strength * 100).toFixed(0) })}
              className={cn(css.marker, i % 2 ? css.below : css.above)}
              style={{
                left: `${Math.min(100, Math.max(0, at * 100))}%`,
                border: `1px solid ${it.color}`,
                color: it.color,
              }}
            >
              {glyph(it.id, hi)}
            </span>
          )
        })}
      </div>
      <div className={cn(css.meterNote, hasItems && css.hasItems)}>
        {t('wide', { deg: total.toFixed(1) })}{total > 34 ? t('expanded') : total < 26 ? t('compressed') : ''}
      </div>
    </div>
  )
}

/** Overview block placed above the house cards. */
export function HouseVisualsOverview({
  houses,
  grahas,
  ascDegree,
  ascRashi,
  bhavaBala,
  selected,
  onSelect,
}: {
  houses: HouseVizDatum[]
  grahas: GrahaData[]
  ascDegree: number
  ascRashi: Rashi
  bhavaBala?: BhavaBalaResult | null
  selected: number | null
  onSelect: (house: number) => void
}) {
  const t = useTranslations('houseGuide.visuals')
  return (
    <div className={css.overview}>
      <VizCard
        title={t('wheelCardTitle')}
        caption={t('wheelCardCaption')}
      >
        <BhavaChalitWheel houses={houses} grahas={grahas} ascDegree={ascDegree} ascRashi={ascRashi} selected={selected} onSelect={onSelect} />
      </VizCard>
      {bhavaBala && (
        <VizCard
          title={t('roseCardTitle')}
          caption={t('roseCardCaption', { strong: bhavaBala.strongestHouse, weak: bhavaBala.weakestHouse })}
          legend={[
            { label: t('legendStrongest'), color: 'var(--teal)' },
            { label: t('legendStrong'), color: 'var(--gold)' },
            { label: t('legendBelow'), color: 'var(--accent)' },
            { label: t('legendWeakest'), color: 'var(--rose)' },
          ]}
        >
          <HouseStrengthRose bhavaBala={bhavaBala} selected={selected} onSelect={onSelect} />
        </VizCard>
      )}
      <VizCard title={t('aimsTitle')} caption={t('aimsCaption')}>
        <PurusharthaGrid houses={houses} bhavaBala={bhavaBala} selected={selected} onSelect={onSelect} />
      </VizCard>
    </div>
  )
}
