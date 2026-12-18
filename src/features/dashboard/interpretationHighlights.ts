// ─────────────────────────────────────────────────────────────
//  src/features/dashboard/interpretationHighlights.ts
//  Pure: picks what the Workspace "Chart highlights" card shows from
//  an Interpretation hub reading (Free teaser or Gold full).
// ─────────────────────────────────────────────────────────────

import type { HubItem, HubSection, HubTone } from '@/lib/engine/interpretationHub'
import type { InterpretationReading } from '@/lib/readings/interpretation'

const TOP_OVERVIEW = 3

export interface HighlightsView {
  /** Items shown in full. */
  top: HubItem[]
  /** Free: overview items that only carry a title. */
  locked: string[]
  /** Sections after the overview, with a count per tone. */
  tallies: { id: HubSection['id']; label: string; total: number; tones: Record<HubTone, number> }[]
}

const emptyTones = (): Record<HubTone, number> => ({ supportive: 0, mixed: 0, caution: 0, neutral: 0 })

/** Top overview items (+ the running dasha on Gold), Free's locked titles, and tone counts per section. */
export function highlightsView(reading: InterpretationReading | null): HighlightsView {
  if (!reading) return { top: [], locked: [], tallies: [] }
  const overview = reading.sections.find(s => s.id === 'overview')?.items ?? []
  const top = overview.filter(i => i.summary).slice(0, TOP_OVERVIEW)
  const dashaNow = reading.sections.find(s => s.id === 'dasha')?.items.find(i => i.id === 'dasha-now' && i.summary)
  if (dashaNow) top.push(dashaNow)
  const locked = reading.full ? [] : overview.filter(i => !i.summary && i.title).map(i => i.title)
  const tallies = reading.sections
    .filter(s => s.id !== 'overview' && s.items.length > 0)
    .map(s => {
      const tones = emptyTones()
      for (const i of s.items) tones[i.tone] += 1
      return { id: s.id, label: s.label, total: s.items.length, tones }
    })
  return { top, locked, tallies }
}
