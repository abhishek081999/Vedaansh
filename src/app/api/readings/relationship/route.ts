// ─────────────────────────────────────────────────────────────
//  POST /api/readings/relationship
//  Relationship & Marriage desk for a birth moment.
//  Free: hero + score teaser. Gold+: every section. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { buildRelationshipReading } from '@/lib/readings/relationship'
import { gocharWindowsFor } from '@/lib/readings/gocharWindows'
import { defineReadingRoute } from '@/lib/readings/handler'
import type { Rashi } from '@/types/astrology'

export const runtime = 'nodejs'

export const POST = defineReadingRoute('relationship', z.object({}).default({}), (chart, { plan, lang, now }) => {
  const asc = chart.lagnas?.ascRashi as Rashi | undefined
  const windows = plan !== 'free' ? gocharWindowsFor(asc, now) : []
  return buildRelationshipReading(chart, { plan, lang, windows })
})
