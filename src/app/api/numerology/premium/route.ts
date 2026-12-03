import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { PremiumNumerologySchema, premiumReading } from '@/lib/services/numerology'

export const POST = defineRoute(
  {
    tag: 'numerology/premium', security: routeSecurityPresets.userWrite(), plan: 'gold',
    body: PremiumNumerologySchema, unauthorizedError: 'Not authenticated',
    invalidJsonError: 'Invalid JSON body', serverError: 'Failed to build numerology predictions',
  },
  ({ body }) => ({ data: premiumReading(body) }),
)
