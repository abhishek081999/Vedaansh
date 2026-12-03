import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SlowTransitsQuerySchema, getSlowTransits } from '@/lib/services/nakshatra'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'nakshatra/slow-transits', security: routeSecurityPresets.muhurtaRead(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    query: SlowTransitsQuerySchema, validationError: 'Invalid query',
    serverError: 'Calculation failed',
  },
  ({ query }) => getSlowTransits(query),
)
