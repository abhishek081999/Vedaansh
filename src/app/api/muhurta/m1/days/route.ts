import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MuhurtaM1DaysQuerySchema, getMuhurtaM1Days } from '@/lib/services/muhurtaM1Days'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'muhurta/m1/days', security: routeSecurityPresets.muhurtaRead(),
    plan: 'gold',
    query: MuhurtaM1DaysQuerySchema, validationError: { message: 'Invalid parameters', details: true },
    serverError: 'Failed to build the muhurta calendar',
  },
  ({ query }) => getMuhurtaM1Days(query),
)
