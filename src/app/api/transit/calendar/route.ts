// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/calendar/route.ts
//  Personal monthly gochar calendar
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitCalendarQuerySchema, getTransitCalendar } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/calendar',
    plan: 'gold',
    security: routeSecurityPresets.publicEphemeris(),
    query: TransitCalendarQuerySchema,
    serverError: 'Failed to build transit calendar',
  },
  ({ query }) => getTransitCalendar(query),
)
