// ─────────────────────────────────────────────────────────────
//  POST /api/readings/career
//  Career desk, method, change and transit readings for a birth moment.
//  Free: teaser only. Gold+: full reading. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import type { SlowSpan, TransitPosition } from '@/lib/engine/careerChange'
import { getSlowTransitSpans } from '@/lib/engine/slowTransitSpans'
import { getCurrentTransitPositions } from '@/lib/engine/transits'
import { buildCareerReading } from '@/lib/readings/career'
import { defineReadingRoute } from '@/lib/readings/handler'

export const runtime = 'nodejs'

/** Slow-planet sign spans for the next 12 years; the same for everyone, so kept per UTC day. */
let spansCache: { day: string; spans: SlowSpan[] } | null = null
function slowSpansFor(now: Date): SlowSpan[] {
  const day = now.toISOString().slice(0, 10)
  if (spansCache?.day !== day) spansCache = { day, spans: getSlowTransitSpans(now, 12) }
  return spansCache.spans
}

export const POST = defineReadingRoute('career', z.object({}).default({}), (chart, { plan, lang, now }) => {
  const ascRashi = chart.lagnas?.ascRashi
  const full = plan !== 'free'
  const sky: TransitPosition[] = full && ascRashi
    ? getCurrentTransitPositions(ascRashi, now).map(p => ({ id: p.planetId, rashi: p.sign, isRetro: p.isRetro }))
    : []
  return buildCareerReading(chart, { plan, lang, now, sky, spans: full ? slowSpansFor(now) : [] })
})
