import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MoonCalendarQuerySchema, getMoonCalendar } from '@/lib/services/nakshatra'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'nakshatra/moon-calendar', security: routeSecurityPresets.publicEphemeris(),
    auth: false, skipSession: true,
    query: MoonCalendarQuerySchema, validationError: 'Invalid query',
    serverError: 'Calculation failed',
  },
  ({ query }) => getMoonCalendar(query),
)
