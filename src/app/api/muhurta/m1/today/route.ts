import { defineRoute } from '@/lib/api/defineRoute'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { routeSecurityPresets } from '@/lib/security/presets'
import { MuhurtaM1TodayQuerySchema, assertFreeMuhurtaDay, getMuhurtaM1Today } from '@/lib/services/muhurtaM1Today'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Free teaser: anyone (signed out counts as Free) gets today's card at the place; other days are Gold.
export const GET = defineRoute(
  {
    tag: 'muhurta/m1/today', security: routeSecurityPresets.muhurtaRead(), auth: false,
    query: MuhurtaM1TodayQuerySchema, validationError: { message: 'Invalid parameters', details: true },
    serverError: 'Failed to build the muhurta day',
  },
  async ({ query, userId }) => {
    const plan = (userId && (await getEffectivePlanForUserId(userId))) || 'free'
    if (plan === 'free') assertFreeMuhurtaDay(query.date, query.tz)
    return getMuhurtaM1Today(query)
  },
)
