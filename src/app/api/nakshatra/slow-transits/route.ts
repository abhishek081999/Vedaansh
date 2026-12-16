import { defineRoute } from '@/lib/api/defineRoute'
import { isFreePlan } from '@/lib/security/planAccess'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SlowTransitsQuerySchema, getSlowTransits } from '@/lib/services/nakshatra'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'nakshatra/slow-transits', security: routeSecurityPresets.muhurtaRead(),
    unauthorizedError: 'Not authenticated',
    query: SlowTransitsQuerySchema, validationError: 'Invalid query',
    serverError: 'Calculation failed',
  },
  // Gold: the full timeline. Free: each planet's current star only (teaser).
  async ({ query, userId }) => getSlowTransits(query, await isFreePlan(userId)),
)
