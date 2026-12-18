// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/comingUp.ts
//  Pure helpers for the Workspace "Coming up" card: the next
//  Vimshottari period changes, slow-planet sign changes, Saturn–Moon
//  phase edges and eclipses, merged into one dated list. No React,
//  no fetching — the card passes in what the transit APIs returned.
// ─────────────────────────────────────────────────────────────

import type { ChartOutput, DashaNode, Rashi } from '@/types/astrology'
import type { SadeSatiReport, SaturnMoonPhaseKind } from '@/lib/engine/sadeSati'
import { eclipseImpact, type EclipseForImpact, type EclipseImpactLevel } from '@/lib/engine/eclipseImpact'

export type DashaLevel = 1 | 2 | 3
export type SlowPlanet = 'Sa' | 'Ju' | 'Ra'

export type ComingEvent =
  | { kind: 'dasha'; at: number; level: DashaLevel; from: string; to: string; chain: string[] }
  | { kind: 'ingress'; at: number; planet: SlowPlanet; rashi: Rashi; ketuRashi?: Rashi; houseLagna: number; houseMoon: number | null }
  | { kind: 'sade'; at: number; phase: SaturnMoonPhaseKind; edge: 'start' | 'end' }
  | { kind: 'eclipse'; at: number; eclipseKind: 'solar' | 'lunar'; type: string; houseLagna: number; level: EclipseImpactLevel; visible: boolean }

export interface SlowSpan {
  id: string
  rashi: Rashi
  start: string
  end: string
}

const ms = (v: Date | string) => new Date(v).getTime()

/** Nodes active at `t`, from mahadasha down (one per level present). */
export function dashaChainAt(nodes: readonly DashaNode[] | undefined, t: number): DashaNode[] {
  const chain: DashaNode[] = []
  let level = nodes
  while (level && level.length) {
    const hit = level.find(n => ms(n.start) <= t && t < ms(n.end))
    if (!hit) break
    chain.push(hit)
    level = hit.children
  }
  return chain
}

/** The next change at mahadasha, antardasha and pratyantar level. */
export function nextDashaChanges(nodes: readonly DashaNode[] | undefined, now: number): ComingEvent[] {
  const chain = dashaChainAt(nodes, now)
  const out: ComingEvent[] = []
  for (let i = 0; i < Math.min(3, chain.length); i++) {
    const end = ms(chain[i].end)
    const after = dashaChainAt(nodes, end + 1000)
    const next = after[i]
    if (!next) continue
    out.push({
      kind: 'dasha',
      at: end,
      level: (i + 1) as DashaLevel,
      from: chain[i].lord,
      to: next.lord,
      chain: after.slice(0, i + 1).map(n => n.lord),
    })
  }
  return out
}

const houseFrom = (rashi: number, from: number) => ((rashi - from + 12) % 12) + 1

/** First sign change after `today` (YYYY-MM-DD) for Saturn, Jupiter and the nodes. */
export function nextIngresses(spans: readonly SlowSpan[] | null | undefined, today: string, ascRashi: Rashi, moonRashi: Rashi | null): ComingEvent[] {
  if (!spans) return []
  const out: ComingEvent[] = []
  for (const planet of ['Sa', 'Ju', 'Ra'] as const) {
    const next = spans
      .filter(s => s.id === planet && s.start.slice(0, 10) > today)
      .sort((a, b) => a.start.localeCompare(b.start))[0]
    if (!next) continue
    const ketu = planet === 'Ra'
      ? spans.find(s => s.id === 'Ke' && s.start.slice(0, 10) === next.start.slice(0, 10))
      : undefined
    out.push({
      kind: 'ingress',
      at: ms(`${next.start.slice(0, 10)}T12:00:00Z`),
      planet,
      rashi: next.rashi,
      ...(ketu ? { ketuRashi: ketu.rashi } : {}),
      houseLagna: houseFrom(next.rashi, ascRashi),
      houseMoon: moonRashi ? houseFrom(next.rashi, moonRashi) : null,
    })
  }
  return out
}

/**
 * The end of the current Saturn–Moon phase and the start of the next one.
 * When the next phase begins the day the current one ends (rising → peak),
 * only the start is listed: it is one change, not two.
 */
export function sadeSatiEdges(report: SadeSatiReport | null | undefined): ComingEvent[] {
  if (!report) return []
  const out: ComingEvent[] = []
  const cur = report.currentPhase
  const next = report.upcoming[0]
  if (cur && cur.kind !== 'clear' && cur.endIso !== next?.startIso) {
    out.push({ kind: 'sade', at: ms(`${cur.endIso}T12:00:00Z`), phase: cur.kind, edge: 'end' })
  }
  if (next) out.push({ kind: 'sade', at: ms(`${next.startIso}T12:00:00Z`), phase: next.kind, edge: 'start' })
  return out
}

/** Eclipses still ahead, read against the natal chart. */
export function eclipseEvents(eclipses: readonly EclipseForImpact[] | null | undefined, chart: ChartOutput, now: number): ComingEvent[] {
  if (!eclipses) return []
  return eclipses
    .filter(e => ms(e.max) > now)
    .map(e => {
      const impact = eclipseImpact(e, chart)
      return {
        kind: 'eclipse' as const,
        at: ms(e.max),
        eclipseKind: e.kind,
        type: e.type,
        houseLagna: impact.houseFromLagna,
        level: impact.level,
        visible: e.local.visible,
      }
    })
}

/** Everything inside the horizon, soonest first. */
export function mergeComingUp(groups: ComingEvent[][], now: number, horizonMs: number, limit = 8): ComingEvent[] {
  return groups
    .flat()
    .filter(e => e.at > now && e.at <= now + horizonMs)
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)
}
