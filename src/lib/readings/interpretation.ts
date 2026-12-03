// ─────────────────────────────────────────────────────────────
//  src/lib/readings/interpretation.ts
//  Interpretation hub as sent by POST /api/readings/interpretation
//  (and built by the public chart page for its Free preview).
//  Pure: the caller passes in the current transit positions.
//
//  Free keeps the hub's shape so the panel renders the same way:
//  the first overview cards in full, titles only for the two blurred
//  ones, and id + tone for every other item (enough for tab counts
//  and the tone ring). Gold+ gets every section in full.
// ─────────────────────────────────────────────────────────────

import { buildInterpretationHub, type HubItem, type HubSection } from '@/lib/engine/interpretationHub'
import type { EngineLang } from '@/lib/engine/lang'
import type { TransitPosition } from '@/lib/engine/transits'
import type { ChartOutput, UserPlan } from '@/types/astrology'

/** Overview cards Free sees in full, and the blurred ones after them that show a title. */
export const HUB_FREE_OVERVIEW = 3
export const HUB_FREE_LOCKED_TITLES = 2

export interface InterpretationReading {
  full: boolean
  sections: HubSection[]
}

const stub = (item: HubItem, title = ''): HubItem => ({ id: item.id, title, tone: item.tone, summary: '', points: [] })

export function buildInterpretationReading(
  chart: ChartOutput,
  { plan, lang, now, transits }: { plan: UserPlan; lang: EngineLang; now: Date; transits: TransitPosition[] },
): InterpretationReading {
  const full = plan !== 'free'
  const sections = buildInterpretationHub(chart, full ? transits : [], now.getTime(), lang)
  if (full) return { full, sections }

  return {
    full,
    sections: sections.map(s => ({
      id: s.id,
      label: s.label,
      intro: '',
      items: s.items.map((item, i) => {
        if (s.id !== 'overview') return stub(item)
        if (i < HUB_FREE_OVERVIEW) return item
        return stub(item, i < HUB_FREE_OVERVIEW + HUB_FREE_LOCKED_TITLES ? item.title : '')
      }),
    })),
  }
}
