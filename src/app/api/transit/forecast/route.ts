// ─────────────────────────────────────────────────────────────
//  src/app/api/transit/forecast/route.ts
//  Predictive transit forecast — gochar + BAV + dasha + double transit
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitForecastBodySchema, getTransitForecast } from '@/lib/services/transit'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'transit/forecast',
    plan: 'gold',
    security: routeSecurityPresets.publicEphemeris(),
    body: TransitForecastBodySchema,
    serverError: 'Failed to compute transit forecast',
  },
  ({ body }) => getTransitForecast(body),
)
