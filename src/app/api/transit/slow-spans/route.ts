// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/slow-spans/route.ts
//  Saturn / Jupiter / Rahu / Ketu sign spans over the next N years.
//  Public ephemeris data (no birth data needed); used by the career
//  change desk to check dasha windows against future gochar.
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SlowSpansQuerySchema, getSlowSpans } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/slow-spans',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: SlowSpansQuerySchema,
    serverError: 'Transit spans could not be calculated',
  },
  ({ query }) => Response.json({ success: true, ...getSlowSpans(query) }, {
    headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  }),
)
