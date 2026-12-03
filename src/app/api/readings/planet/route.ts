// ─────────────────────────────────────────────────────────────
//  POST /api/readings/planet   options: { planet: 'sun' | 'sun-houses' | 'moon' | … | 'ketu' }
//  Planet panel reading for a birth moment.
//  Free: the overview fields only. Gold+: the full analysis. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { PLANET_TOPICS, buildPlanetReading } from '@/lib/readings/planets'
import { defineReadingRoute } from '@/lib/readings/handler'

export const runtime = 'nodejs'

export const POST = defineReadingRoute(
  'planet',
  z.object({ planet: z.enum(PLANET_TOPICS) }),
  (chart, { plan, lang, options }) => buildPlanetReading(options.planet, chart, { plan, lang }),
)
