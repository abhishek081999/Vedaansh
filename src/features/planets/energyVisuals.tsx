'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/energyVisuals.tsx
//  Visuals for Planetary Energy Cycles:
//   • EnergyOrbit: the nine energy forms on a ring around the current age,
//     each node's ring showing its status.
//   • EnergyLifeline: every timed window on a 0–90 age axis (locks, releases,
//     activations, repeating cycles, always-on fields) with a "now" line.
//  Window ages are parsed from the engine's display strings ("29", "36–38",
//  "Every 7 years", "Lifelong"); anything else stays in the cards only.
// ─────────────────────────────────────────────────────────────

import { useId, type KeyboardEvent } from 'react'
import type { GrahaId } from '@/types/astrology'
import { GRAHA_DISPLAY_COLOR } from '@/lib/engine/grahaDisplayColors'
import type { EnergyCycleStatus, EnergyWindow, PlanetaryEnergyCycle } from '@/lib/engine/planetaryEnergyCycles'
import { ICON } from '@/features/planets/PlanetDetailCard'
import css from './energyVisuals.module.css'

export const CYCLE_ORDER: readonly GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

export const STATUS_COLOR: Record<EnergyCycleStatus, string> = {
  active: 'var(--teal)',
  approaching: 'var(--amber)',
  continuous: '#818cf8',
  natal: 'var(--gold)',
  dormant: 'var(--text-muted)',
  not_applicable: 'var(--text-muted)',
}

export const KIND_COLOR: Record<EnergyWindow['kind'], string> = {
  lock: 'var(--rose)',
  release: 'var(--teal)',
  activation: 'var(--gold)',
  cycle: '#818cf8',
}

const MAX_AGE = 90

// ── Window parsing ───────────────────────────────────────────

export type WindowShape =
  | { type: 'span'; start: number; end: number }
  | { type: 'point'; at: number }
  | { type: 'every'; step: number }
  | { type: 'always' }

/** Shape of a window from its age text; null when it is not about age (e.g. a pada or nakshatra list). */
export function windowShape(w: EnergyWindow): WindowShape | null {
  const s = w.ages.trim()
  const range = s.match(/^(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)$/)
  if (range) return { type: 'span', start: Number(range[1]), end: Number(range[2]) }
  const one = s.match(/^(\d+(?:\.\d+)?)$/)
  if (one) return { type: 'point', at: Number(one[1]) }
  // Repeating cycles are written with the digit in every language ("Every 7 years" / "हर 7 वर्ष").
  const every = s.match(/(\d+)/)
  if (every && w.kind !== 'lock' && w.kind !== 'release' && /every|हर|प्रत्येक/i.test(s)) {
    return { type: 'every', step: Number(every[1]) }
  }
  if (/lifelong|natal|ongoing|continuous|आजीवन|जन्म|निरंतर|सतत/i.test(s)) return { type: 'always' }
  return null
}

/** Ages at which a window starts, up to MAX_AGE. */
function startsOf(shape: WindowShape): number[] {
  switch (shape.type) {
    case 'span': return [shape.start]
    case 'point': return [shape.at]
    case 'every': return Array.from({ length: Math.floor(MAX_AGE / shape.step) }, (_, i) => (i + 1) * shape.step)
    case 'always': return []
  }
}

/** The next window to open after `age`, or the one running now. */
export function nextWindow(cycle: PlanetaryEnergyCycle, age: number):
  | { kind: 'now'; label: string }
  | { kind: 'next'; label: string; at: number; years: number }
  | null {
  const running = cycle.windows.find(w => {
    const sh = windowShape(w)
    return w.active && sh && sh.type !== 'always'
  })
  if (running) return { kind: 'now', label: running.label }
  let best: { label: string; at: number } | null = null
  for (const w of cycle.windows) {
    const sh = windowShape(w)
    if (!sh) continue
    for (const at of startsOf(sh)) {
      if (at > age && (!best || at < best.at)) best = { label: w.label, at }
    }
  }
  return best ? { kind: 'next', ...best, years: best.at - age } : null
}

// ── Orbit ────────────────────────────────────────────────────

interface OrbitProps {
  cycles: PlanetaryEnergyCycle[]
  age: number
  selected: GrahaId | null
  onSelect: (id: GrahaId) => void
  /** Free preview: planets outside the preview are shown dim and locked. */
  isOpen: (id: GrahaId) => boolean
  labels: { age: string; active: string; locked: string; aria: string }
}

function StatusRing({ status, r }: { status: EnergyCycleStatus; r: number }) {
  const c = STATUS_COLOR[status]
  switch (status) {
    case 'active':
      return (
        <>
          <circle r={r + 5} fill="none" stroke={c} strokeWidth={2} className={css.pulse} />
          <circle r={r + 3} fill="none" stroke={c} strokeWidth={2.5} />
        </>
      )
    case 'approaching': return <circle r={r + 3} fill="none" stroke={c} strokeWidth={2} strokeDasharray="4 3" />
    case 'continuous':
      return <><circle r={r + 2.5} fill="none" stroke={c} strokeWidth={1.4} /><circle r={r + 6} fill="none" stroke={c} strokeWidth={1} strokeOpacity={0.7} /></>
    case 'natal': return <circle r={r + 3} fill="none" stroke={c} strokeWidth={1.4} />
    default: return <circle r={r + 3} fill="none" stroke="var(--border)" strokeWidth={1} />
  }
}

export function EnergyOrbit({ cycles, age, selected, onSelect, isOpen, labels }: OrbitProps) {
  const uid = useId().replace(/:/g, '')
  const C = 200
  const ORBIT = 128
  const byId = new Map(cycles.map(c => [c.grahaId, c]))
  const nodes = CYCLE_ORDER.flatMap((id, i) => {
    const c = byId.get(id)
    if (!c) return []
    const a = (-90 + (360 / CYCLE_ORDER.length) * i) * (Math.PI / 180)
    const x = C + ORBIT * Math.cos(a)
    const y = C + ORBIT * Math.sin(a)
    const cos = Math.cos(a)
    // Labels sit outside the node: beside it on the flanks, above/below near the poles.
    const anchor: 'start' | 'end' | 'middle' = cos > 0.35 ? 'start' : cos < -0.35 ? 'end' : 'middle'
    const lx = anchor === 'start' ? x + 32 : anchor === 'end' ? x - 32 : x
    const ly = anchor === 'middle' ? y + (Math.sin(a) < 0 ? -38 : 40) : y
    return [{ c, x, y, lx, ly, anchor }]
  })
  const onKey = (id: GrahaId) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(id) }
  }

  return (
    <svg viewBox="-70 -6 540 412" className={css.orbit} role="group" aria-label={labels.aria}>
      <defs>
        <radialGradient id={`core-${uid}`}>
          <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.22} />
          <stop offset="70%" stopColor="var(--gold)" stopOpacity={0.04} />
          <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C} r={190} fill={`url(#core-${uid})`} />
      {[ORBIT - 64, ORBIT - 32, ORBIT, ORBIT + 26].map((r, i) => (
        <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="var(--border)" strokeWidth={i === 2 ? 1.2 : 0.6} strokeDasharray={i === 2 ? undefined : '2 5'} />
      ))}

      {/* Spokes to lit energies */}
      {nodes.map(({ c, x, y }) => {
        const lit = isOpen(c.grahaId) && (c.status === 'active' || c.status === 'approaching' || c.status === 'continuous')
        if (!lit) return null
        return (
          <line key={`s-${c.grahaId}`} x1={C} y1={C} x2={x} y2={y}
            stroke={STATUS_COLOR[c.status]} strokeWidth={c.status === 'active' ? 2 : 1.2}
            strokeOpacity={0.55} strokeDasharray={c.status === 'approaching' ? '4 4' : undefined} />
        )
      })}

      {/* Core */}
      <circle cx={C} cy={C} r={52} fill="var(--surface-2)" stroke="var(--border)" />
      <text x={C} y={C - 16} textAnchor="middle" fontSize={11} fill="var(--text-muted)" fontWeight={600}>{labels.age}</text>
      <text x={C} y={C + 14} textAnchor="middle" fontSize={34} fontWeight={800} fill="var(--text-primary)">{age}</text>
      <text x={C} y={C + 34} textAnchor="middle" fontSize={10.5} fill="var(--teal)" fontWeight={700}>{labels.active}</text>

      {nodes.map(({ c, x, y, lx, ly, anchor }) => {
        const open = isOpen(c.grahaId)
        const active = selected === c.grahaId
        const hue = GRAHA_DISPLAY_COLOR[c.grahaId]
        const faded = !open ? 0.28 : c.status === 'not_applicable' ? 0.38 : c.status === 'dormant' ? 0.6 : 1
        const R = 21
        return (
          <g
            key={c.grahaId}
            role="button"
            tabIndex={open ? 0 : -1}
            aria-pressed={active}
            aria-disabled={!open}
            aria-label={open ? `${c.grahaName}: ${c.title}, ${c.statusLabel}` : `${c.grahaName}: ${labels.locked}`}
            onClick={() => open && onSelect(c.grahaId)}
            onKeyDown={onKey(c.grahaId)}
            className={open ? css.node : css.nodeLocked}
          >
            <g transform={`translate(${x},${y})`}>
              {active && <circle r={R + 11} fill={hue} fillOpacity={0.14} />}
              {open && <StatusRing status={c.status} r={R} />}
              <circle r={R} fill={hue} fillOpacity={faded} stroke="#fff" strokeOpacity={0.5} strokeWidth={1.2} />
              <text textAnchor="middle" dominantBaseline="central" fontSize={19} fill="#fff" opacity={open ? 1 : 0.7}>
                {ICON[c.grahaId]}
              </text>
              {!open && (
                <g transform={`translate(${R * 0.7},${R * 0.7})`}>
                  <circle r={7.5} fill="var(--surface-2)" stroke="var(--border)" />
                  <path d="M-2.6,-0.5 v-1.4 a2.6,2.6 0 0 1 5.2,0 v1.4 M-3.6,-0.5 h7.2 v4.4 h-7.2 z" fill="none" stroke="var(--text-muted)" strokeWidth={1} />
                </g>
              )}
            </g>
            <text x={lx} y={ly - 3} textAnchor={anchor} fontSize={11.5} fontWeight={700} fill={open ? 'var(--text-primary)' : 'var(--text-muted)'}>
              {c.grahaName}
            </text>
            {open && (
              <text x={lx} y={ly + 10} textAnchor={anchor} fontSize={9} fontWeight={600} fill={STATUS_COLOR[c.status]}>
                {c.statusLabel.length > 26 ? `${c.statusLabel.slice(0, 25)}…` : c.statusLabel}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// ── Lifeline ─────────────────────────────────────────────────

interface LifelineProps {
  cycles: PlanetaryEnergyCycle[]
  age: number
  selected: GrahaId | null
  onSelect: (id: GrahaId) => void
  labels: { now: string; aria: string; segTitle: (graha: string, label: string, ages: string) => string }
}

export function EnergyLifeline({ cycles, age, selected, onSelect, labels }: LifelineProps) {
  const lanes = CYCLE_ORDER.flatMap(id => {
    const c = cycles.find(x => x.grahaId === id)
    if (!c) return []
    const shapes = c.windows.flatMap(w => {
      const sh = windowShape(w)
      return sh ? [{ w, sh }] : []
    })
    return shapes.length ? [{ c, shapes }] : []
  })
  if (!lanes.length) return null

  const W = 760
  const GUT = 118
  const X0 = GUT + 6
  const X1 = W - 14
  const TOP = 30
  const LANE = 30
  const H = TOP + lanes.length * LANE + 26
  const x = (a: number) => X0 + (Math.min(MAX_AGE, Math.max(0, a)) / MAX_AGE) * (X1 - X0)
  const nowX = x(age)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={css.lifeline} role="img" aria-label={labels.aria}>
      {/* Jupiter 12-year bands */}
      {Array.from({ length: Math.ceil(MAX_AGE / 12) }, (_, i) => (
        <rect key={i} x={x(i * 12)} y={TOP - 6} width={x(Math.min(MAX_AGE, (i + 1) * 12)) - x(i * 12)} height={lanes.length * LANE + 6}
          fill={i % 2 ? 'var(--surface-3)' : 'transparent'} fillOpacity={0.55} />
      ))}
      {/* Past shade */}
      <rect x={X0} y={TOP - 6} width={nowX - X0} height={lanes.length * LANE + 6} fill="var(--text-muted)" fillOpacity={0.06} />

      {/* Axis */}
      {Array.from({ length: MAX_AGE / 10 + 1 }, (_, i) => i * 10).map(a => (
        <g key={a}>
          <line x1={x(a)} x2={x(a)} y1={TOP + lanes.length * LANE} y2={TOP + lanes.length * LANE + 5} stroke="var(--border)" />
          <text x={x(a)} y={TOP + lanes.length * LANE + 17} textAnchor="middle" fontSize={10} fill="var(--text-muted)">{a}</text>
        </g>
      ))}

      {lanes.map(({ c, shapes }, li) => {
        const cy = TOP + li * LANE + LANE / 2 - 3
        const hue = GRAHA_DISPLAY_COLOR[c.grahaId]
        const isSel = selected === c.grahaId
        return (
          <g key={c.grahaId} className={css.lane} onClick={() => onSelect(c.grahaId)} opacity={c.status === 'not_applicable' ? 0.45 : 1}>
            {isSel && <rect x={0} y={cy - LANE / 2 + 1} width={W} height={LANE - 2} rx={6} fill={hue} fillOpacity={0.08} />}
            <circle cx={14} cy={cy} r={10} fill={hue} />
            <text x={14} y={cy} textAnchor="middle" dominantBaseline="central" fontSize={12} fill="#fff">{ICON[c.grahaId]}</text>
            <text x={30} y={cy + 4} fontSize={11.5} fontWeight={isSel ? 700 : 600} fill="var(--text-primary)">{c.grahaName}</text>
            <line x1={X0} x2={X1} y1={cy} y2={cy} stroke="var(--border-soft)" />

            {shapes.map(({ w, sh }, si) => {
              const col = KIND_COLOR[w.kind]
              const title = labels.segTitle(c.grahaName, w.label, w.ages)
              if (sh.type === 'always') {
                return (
                  <g key={si}>
                    <title>{title}</title>
                    <line x1={X0} x2={X1} y1={cy} y2={cy} stroke={col} strokeWidth={3} strokeOpacity={0.55} strokeDasharray="1 5" strokeLinecap="round" />
                  </g>
                )
              }
              if (sh.type === 'every') {
                return (
                  <g key={si}>
                    <title>{title}</title>
                    {startsOf(sh).map(a => (
                      <circle key={a} cx={x(a)} cy={cy} r={a <= age && age < a + 1 ? 5.5 : 3.5} fill={col} fillOpacity={a < age ? 0.35 : 0.9} />
                    ))}
                  </g>
                )
              }
              if (sh.type === 'point') {
                const past = sh.at + 1 < age
                return (
                  <g key={si}>
                    <title>{title}</title>
                    {w.active && <circle cx={x(sh.at)} cy={cy} r={10} fill={col} fillOpacity={0.25} className={css.pulse} />}
                    <circle cx={x(sh.at)} cy={cy} r={w.active ? 6.5 : 5} fill={col} fillOpacity={past ? 0.35 : 0.92} />
                  </g>
                )
              }
              const start = sh.start
              const end = sh.end
              const past = end < age
              const x0 = x(start)
              const wpx = Math.max(7, x(end) - x0)
              return (
                <g key={si}>
                  <title>{title}</title>
                  {w.active && <rect x={x0 - 3} y={cy - 9} width={wpx + 6} height={18} rx={9} fill={col} fillOpacity={0.22} className={css.pulse} />}
                  <rect x={x0} y={cy - 6} width={wpx} height={12} rx={6} fill={col} fillOpacity={past ? 0.35 : 0.92} />
                </g>
              )
            })}
          </g>
        )
      })}

      {/* Now */}
      <line x1={nowX} x2={nowX} y1={TOP - 10} y2={TOP + lanes.length * LANE} stroke="var(--gold)" strokeWidth={2} />
      <g transform={`translate(${nowX},${TOP - 18})`}>
        <rect x={-30} y={-10} width={60} height={18} rx={9} fill="var(--gold)" />
        <text textAnchor="middle" y={3} fontSize={10.5} fontWeight={800} fill="#fff">{labels.now}</text>
      </g>
    </svg>
  )
}
