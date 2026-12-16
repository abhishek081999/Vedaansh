// ─────────────────────────────────────────────────────────────
//  src/lib/services/transitPreview.ts
//  Free teasers for the Gold transit tabs (Forecast, Aspects, Nadi
//  triggers, Calendar). The route builds the full report, then a
//  Free caller gets only its headline and a few lines; the dated
//  tables, curves and windows stay Gold.
// ─────────────────────────────────────────────────────────────

import type { TransitForecastReport } from '@/lib/engine/transitForecast'
import type { TransitAspectReport } from '@/lib/engine/transitAspects'
import type { NadiGocharReport } from '@/lib/engine/nadiGocharTriggers'
import type { TransitCalendarMonth } from '@/lib/engine/transitCalendar'

export interface TransitPreview {
  preview: true
  headline: string
  lines: string[]
}

const clean = (lines: (string | undefined | null)[]) => lines.filter((l): l is string => !!l && l.trim().length > 0)

export function forecastPreview(r: TransitForecastReport): TransitPreview {
  return { preview: true, headline: r.headline, lines: clean([r.daysSummary]) }
}

export function aspectsPreview(r: TransitAspectReport): TransitPreview {
  return {
    preview: true,
    headline: r.summary,
    lines: clean(r.nowHits.slice(0, 2).map(h => `${h.transitLordName} → ${h.targetLabel} · ${h.transitSignName}`)),
  }
}

export function nadiPreview(r: NadiGocharReport): TransitPreview {
  const active = r.windows.find(w => w.status === 'current') ?? r.windows[0]
  return { preview: true, headline: r.summary, lines: clean([active?.title]) }
}

export function calendarPreview(r: TransitCalendarMonth): TransitPreview {
  return { preview: true, headline: r.summary, lines: clean([r.monthLabel]) }
}
