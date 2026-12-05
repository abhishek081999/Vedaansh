'use client'
// ─────────────────────────────────────────────────────────────
//  src/features/planets/chakraVisuals.tsx
//  SVG pieces for the Seven Chakras panel: the traditional lotus symbol
//  of each chakra (petal count, yantra shape, Devanagari bija) and the
//  seated body map with the chakras on the spine.
// ─────────────────────────────────────────────────────────────

import { useId, type KeyboardEvent } from 'react'
import type { ChakraId } from '@/lib/engine/sevenChakras'

/** Traditional chakra colours, root to crown. */
export const CHAKRA_HUE: Record<ChakraId, string> = {
  muladhara: '#d64545',
  svadhisthana: '#ec7a2f',
  manipura: '#e0aa1f',
  anahata: '#3aa864',
  vishuddha: '#3b8fd9',
  ajna: '#5b55c9',
  sahasrara: '#a066d3',
}

/** Petals drawn per lotus (Sahasrara's thousand shown as 20 in two rings). */
const PETALS: Record<ChakraId, number> = {
  muladhara: 4, svadhisthana: 6, manipura: 10, anahata: 12, vishuddha: 16, ajna: 2, sahasrara: 20,
}

/** Devanagari bija in the lotus centre (Sahasrara: a bindu). */
const SEED: Record<ChakraId, string> = {
  muladhara: 'लं', svadhisthana: 'वं', manipura: 'रं', anahata: 'यं', vishuddha: 'हं', ajna: 'ॐ', sahasrara: '',
}

function petalPath(r1: number, R: number, w: number) {
  const mid = (r1 + R) / 2
  return `M0,${-r1} Q${w},${-mid} 0,${-R} Q${-w},${-mid} 0,${-r1} Z`
}

function Yantra({ id, r }: { id: ChakraId; r: number }) {
  const s = { fill: 'none', stroke: '#fff', strokeWidth: r * 0.07, strokeLinejoin: 'round' as const, opacity: 0.85 }
  const tri = (k: number, down: boolean) => {
    const y = down ? 1 : -1
    return `M${-k * 0.87},${-y * k * 0.5} L${k * 0.87},${-y * k * 0.5} L0,${y * k} Z`
  }
  switch (id) {
    case 'muladhara': return <rect x={-r * 0.62} y={-r * 0.62} width={r * 1.24} height={r * 1.24} {...s} />
    case 'svadhisthana': return <path d={`M${-r * 0.7},${r * 0.05} A${r * 0.7},${r * 0.7} 0 0 0 ${r * 0.7},${r * 0.05} A${r * 0.55},${r * 0.45} 0 0 1 ${-r * 0.7},${r * 0.05} Z`} {...s} />
    case 'manipura': return <path d={tri(r * 0.8, true)} {...s} />
    case 'anahata': return <g><path d={tri(r * 0.78, true)} {...s} /><path d={tri(r * 0.78, false)} {...s} /></g>
    case 'vishuddha': return <g><path d={tri(r * 0.82, true)} {...s} /><circle r={r * 0.36} {...s} /></g>
    case 'ajna': return <circle r={r * 0.72} {...s} />
    case 'sahasrara': return <g><circle r={r * 0.55} {...s} /><circle r={r * 0.14} fill="#fff" opacity={0.9} /></g>
  }
}

/** One chakra lotus, centred on (0,0), outer radius R. */
export function ChakraLotus({ id, R, glow = 0.6 }: { id: ChakraId; R: number; glow?: number }) {
  const uid = useId().replace(/:/g, '')
  const hue = CHAKRA_HUE[id]
  const n = PETALS[id]
  const r1 = R * 0.58
  const rings = id === 'sahasrara' ? [0, 180 / n] : [0]
  const w = Math.min(R * 0.55, ((Math.PI * R) / n) * 1.05)
  const gid = `glow-${id}-${uid}`
  return (
    <g>
      <defs>
        <radialGradient id={gid}>
          <stop offset="0%" stopColor={hue} stopOpacity={0.55 * glow} />
          <stop offset="100%" stopColor={hue} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle r={R * 1.75} fill={`url(#${gid})`} />
      {rings.map((off, k) => (
        <g key={k} opacity={k ? 0.7 : 1}>
          {Array.from({ length: n }, (_, i) => (
            <path
              key={i}
              d={id === 'ajna' ? petalPath(r1 * 0.9, R * 1.12, R * 0.62) : petalPath(r1, R * (k ? 0.92 : 1), w)}
              transform={`rotate(${(id === 'ajna' ? 90 : 0) + off + (360 / n) * i})`}
              fill={hue}
              stroke="#fff"
              strokeOpacity={0.4}
              strokeWidth={R * 0.035}
            />
          ))}
        </g>
      ))}
      <circle r={r1} fill={hue} stroke="#fff" strokeOpacity={0.8} strokeWidth={R * 0.05} />
      <circle r={r1 * 0.86} fill="#000" fillOpacity={0.12} />
      <Yantra id={id} r={r1} />
      {SEED[id] && (
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={r1 * 0.78}
          fontWeight={700}
          fill="#fff"
          style={{ fontFamily: 'inherit' }}
        >
          {SEED[id]}
        </text>
      )}
    </g>
  )
}

// ── Body map ─────────────────────────────────────────────────

/** Spine height of each chakra in the 300 × 350 figure. */
export const CHAKRA_Y: Record<ChakraId, number> = {
  sahasrara: 28, ajna: 70, vishuddha: 122, anahata: 168, manipura: 212, svadhisthana: 250, muladhara: 288,
}
const SPINE_X = 150

function Figure({ uid }: { uid: string }) {
  return (
    <g fill={`url(#fig-${uid})`} stroke="var(--chakra-figure-edge)" strokeWidth={1.2}>
      <circle cx={150} cy={70} r={30} />
      <rect x={139} y={96} width={22} height={22} rx={6} />
      <path d="M104,124 Q150,106 196,124 Q210,160 206,200 Q212,250 192,282 L108,282 Q88,250 94,200 Q90,160 104,124 Z" />
      <path d="M106,128 Q80,165 84,212 Q86,250 66,288 L86,296 Q110,256 110,214 Q108,178 120,150 Z" />
      <path d="M194,128 Q220,165 216,212 Q214,250 234,288 L214,296 Q190,256 190,214 Q192,178 180,150 Z" />
      <path d="M34,312 Q52,276 112,272 L188,272 Q248,276 266,312 Q270,334 234,340 L66,340 Q30,334 34,312 Z" />
      <ellipse cx={74} cy={294} rx={11} ry={8} />
      <ellipse cx={226} cy={294} rx={11} ry={8} />
    </g>
  )
}

export interface BodyMapRow {
  id: ChakraId
  name: string
  plainName: string
  total: number
  natal: number
  stateLabel: string
}

interface BodyMapProps {
  rows: BodyMapRow[]
  selected: ChakraId | null
  moonChakra: ChakraId | null
  onSelect: (id: ChakraId) => void
  /** Draw labels, bars and connectors to the right of the figure. */
  withLabels: boolean
  ariaLabel: string
  className?: string
}

/** Seated figure with the seven lotuses on the spine; lotus glow follows the score. */
export function ChakraBodyMap({ rows, selected, moonChakra, onSelect, withLabels, ariaLabel, className }: BodyMapProps) {
  const W = withLabels ? 660 : 300
  const uid = useId().replace(/:/g, '')
  const onKey = (id: ChakraId) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(id) }
  }
  return (
    <svg viewBox={`0 0 ${W} 350`} className={className} role="group" aria-label={ariaLabel}>
      <defs>
        <radialGradient id={`aura-${uid}`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.14} />
          <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`fig-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--chakra-figure-top)" />
          <stop offset="100%" stopColor="var(--chakra-figure)" />
        </linearGradient>
        <linearGradient id={`spine-${uid}`} x1="0" y1="1" x2="0" y2="0">
          {rows.map((r, i) => (
            <stop key={r.id} offset={`${(i / (rows.length - 1)) * 100}%`} stopColor={CHAKRA_HUE[r.id]} />
          ))}
        </linearGradient>
      </defs>
      <ellipse cx={150} cy={175} rx={150} ry={175} fill={`url(#aura-${uid})`} />
      <Figure uid={uid} />
      <line x1={SPINE_X} y1={CHAKRA_Y.muladhara} x2={SPINE_X} y2={CHAKRA_Y.sahasrara} stroke={`url(#spine-${uid})`} strokeWidth={3} strokeOpacity={0.55} />

      {rows.map(r => {
        const y = CHAKRA_Y[r.id]
        const R = r.id === 'sahasrara' ? 19 : 16
        const active = selected === r.id
        const hue = CHAKRA_HUE[r.id]
        return (
          <g
            key={r.id}
            role="button"
            tabIndex={0}
            aria-pressed={active}
            aria-label={`${r.name} ${r.total}`}
            onClick={() => onSelect(r.id)}
            onKeyDown={onKey(r.id)}
            style={{ cursor: 'pointer', outline: 'none' }}
            className="chakra-hit"
          >
            {withLabels && (
              <>
                <line x1={SPINE_X + R + 4} y1={y} x2={322} y2={y} stroke={hue} strokeOpacity={active ? 0.9 : 0.4} strokeWidth={1} strokeDasharray={active ? undefined : '3 3'} />
                <circle cx={322} cy={y} r={2.5} fill={hue} />
                <text x={334} y={y - 3} fontSize={14} fontWeight={700} fill="var(--text-primary)">
                  {r.name}
                  <tspan dx={6} fontSize={11} fontWeight={500} fill="var(--text-muted)">{r.plainName}</tspan>
                </text>
                <rect x={334} y={y + 6} width={230} height={5} rx={2.5} fill="var(--surface-3)" />
                <rect x={334} y={y + 6} width={2.3 * r.natal} height={5} rx={2.5} fill={hue} fillOpacity={0.35} />
                <rect x={334} y={y + 8} width={2.3 * r.total} height={3} rx={1.5} fill={hue} />
                <text x={652} y={y + 1} textAnchor="end" fontSize={18} fontWeight={800} fill={hue}>{r.total}</text>
                <text x={652} y={y + 14} textAnchor="end" fontSize={9.5} fontWeight={600} fill="var(--text-muted)">{r.stateLabel}</text>
              </>
            )}
            {active && <circle cx={SPINE_X} cy={y} r={R * 1.55} fill="none" stroke={hue} strokeWidth={1.5} />}
            <g transform={`translate(${SPINE_X},${y})`}>
              <ChakraLotus id={r.id} R={R} glow={0.25 + r.total / 100} />
            </g>
            {moonChakra === r.id && (
              <g transform={`translate(${SPINE_X - R - 22},${y})`} aria-hidden>
                <path d="M3,-9 A9,9 0 1 0 3,9 A7,7 0 1 1 3,-9 Z" fill="#e8c766" stroke="#b8932f" strokeWidth={0.8} />
              </g>
            )}
            {!withLabels && (
              <text x={SPINE_X + R + 26} y={y + 4} fontSize={12} fontWeight={800} fill={hue}>{r.total}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
