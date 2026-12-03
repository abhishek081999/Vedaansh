import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { NakshatraReturnsQuerySchema, getNakshatraReturns } from '@/lib/services/nakshatra'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'nakshatra/returns', security: routeSecurityPresets.muhurtaRead(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    query: NakshatraReturnsQuerySchema, validationError: 'Invalid query',
    serverError: 'Calculation failed',
  },
  ({ query }) => getNakshatraReturns(query),
)
