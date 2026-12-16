// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/forecast/route.ts
//  Predictive transit forecast — gochar + BAV + dasha + double transit
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { isFreePlan } from '@/lib/security/planAccess'
import { forecastPreview } from '@/lib/services/transitPreview'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitForecastBodySchema, getTransitForecast } from '@/lib/services/transit'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'transit/forecast',
    security: routeSecurityPresets.publicEphemeris(),
    body: TransitForecastBodySchema,
    serverError: 'Failed to compute transit forecast',
  },
  // Gold: the full forecast. Free: headline and the 30-day line (teaser).
  async ({ body, userId }) => {
    const res = getTransitForecast(body)
    return (await isFreePlan(userId)) ? { data: forecastPreview(res.data) } : res
  },
)
