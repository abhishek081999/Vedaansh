// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/calendar/route.ts
//  Personal monthly gochar calendar
// ─────────────────────────────────────────────────────────────

import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { isFreePlan } from '@/lib/security/planAccess'
import { calendarPreview } from '@/lib/services/transitPreview'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitCalendarQuerySchema, getTransitCalendar } from '@/lib/services/transit'

export const GET = defineRoute(
  {
    tag: 'transit/calendar',
    security: routeSecurityPresets.publicEphemeris(),
    query: TransitCalendarQuerySchema,
    serverError: 'Failed to build transit calendar',
  },
  // Gold: the month grid and the printable HTML. Free: the month summary (teaser).
  async ({ query, userId }) => {
    if (!(await isFreePlan(userId))) return getTransitCalendar(query)
    if (query.format === 'html') throw new RouteError(403, 'This feature requires Gold or Platinum plan', { upgradeRequired: true })
    const res = getTransitCalendar({ ...query, format: 'json' })
    return res instanceof Response ? res : { data: calendarPreview(res.data) }
  },
)
