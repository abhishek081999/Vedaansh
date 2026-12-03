import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { DailyHoroscopeQuerySchema, readDailyHoroscope } from '@/lib/services/horoscope'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'horoscope/daily', security: routeSecurityPresets.publicEphemeris(),
    auth: false, skipSession: true,
    query: DailyHoroscopeQuerySchema, validationError: 'Invalid query',
    serverError: 'Could not build horoscope',
  },
  ({ query }) => readDailyHoroscope(query),
)
