import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { buildCalendar, CalendarQuerySchema } from '@/lib/services/numerology'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'numerology/calendar', security: routeSecurityPresets.muhurtaRead(), plan: 'gold',
    query: CalendarQuerySchema, unauthorizedError: 'Not authenticated',
    validationError: { message: 'Invalid query', details: true }, serverError: 'Failed to build calendar',
  },
  async ({ query }) => new Response(await buildCalendar(query), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="numerology-${query.year}.ics"`,
      'Cache-Control': 'private, no-store',
    },
  }),
)
