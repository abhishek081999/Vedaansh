import { defineRoute } from '@/lib/api/defineRoute'
import { isFreePlan } from '@/lib/security/planAccess'
import { routeSecurityPresets } from '@/lib/security/presets'
import { PremiumNumerologySchema, premiumPreview, premiumReading } from '@/lib/services/numerology'

export const POST = defineRoute(
  {
    tag: 'numerology/premium', security: routeSecurityPresets.userWrite(),
    body: PremiumNumerologySchema, unauthorizedError: 'Not authenticated',
    invalidJsonError: 'Invalid JSON body', serverError: 'Failed to build numerology predictions',
  },
  // Gold: predictions and remedies. Free: this year's theme and today's colours (teaser).
  async ({ body, userId }) => ({ data: (await isFreePlan(userId)) ? premiumPreview(body) : premiumReading(body) }),
)
