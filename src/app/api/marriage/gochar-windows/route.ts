import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MarriageWindowsQuerySchema, getMarriageWindows } from '@/lib/services/marriage'

export const GET = defineRoute(
  {
    tag: 'marriage/gochar-windows', security: routeSecurityPresets.publicEphemeris(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    query: MarriageWindowsQuerySchema, validationError: { message: 'Invalid query', details: true },
    serverError: 'Failed to scan marriage transit windows',
  },
  ({ query }) => getMarriageWindows(query),
)
