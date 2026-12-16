import { defineRoute } from '@/lib/api/defineRoute'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MuhurtaM1QuerySchema, getMuhurtaM1 } from '@/lib/services/muhurtaM1'
import { assertFreeMuhurtaDay } from '@/lib/services/muhurtaM1Today'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// The moment check. Gold: any date. Free and signed out: today only (teaser).
export const GET = defineRoute(
  {
    tag: 'muhurta/m1', security: routeSecurityPresets.muhurtaRead(), auth: false,
    query: MuhurtaM1QuerySchema, validationError: { message: 'Invalid parameters', details: true },
    serverError: 'Failed to analyse muhurta',
  },
  async ({ query, userId }) => {
    const plan = (userId && (await getEffectivePlanForUserId(userId))) || 'free'
    if (plan === 'free') assertFreeMuhurtaDay(query.date, query.tz)
    return getMuhurtaM1(query)
  },
)
