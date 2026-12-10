import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MuhurtaM1QuerySchema, getMuhurtaM1 } from '@/lib/services/muhurtaM1'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'muhurta/m1', security: routeSecurityPresets.muhurtaRead(),
    plan: 'gold',
    query: MuhurtaM1QuerySchema, validationError: { message: 'Invalid parameters', details: true },
    serverError: 'Failed to analyse muhurta',
  },
  ({ query }) => getMuhurtaM1(query),
)
