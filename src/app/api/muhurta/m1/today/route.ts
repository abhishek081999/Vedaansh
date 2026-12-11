import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MuhurtaM1TodayQuerySchema, getMuhurtaM1Today } from '@/lib/services/muhurtaM1Today'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'muhurta/m1/today', security: routeSecurityPresets.muhurtaRead(),
    plan: 'gold',
    query: MuhurtaM1TodayQuerySchema, validationError: { message: 'Invalid parameters', details: true },
    serverError: 'Failed to build the muhurta day',
  },
  ({ query }) => getMuhurtaM1Today(query),
)
