/**
 * src/app/api/transits/planets/route.ts
 * GET /api/transits/planets?date=YYYY-MM-DD&ayanamsha=lahiri[&at=ISO_INSTANT][&node=mean|true]
 *
 * Returns geocentric sidereal positions of all 9 navagrahas for a given date
 * (06:00 UTC) or for the exact instant in `at`.
 * Used by the SBC page and dashboard transit card (date mode) and by
 * Today's Reading (exact-instant mode).
 * Node.js runtime required — uses sweph native addon.
 */

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TransitPlanetsQuerySchema, getTransitPlanets } from '@/lib/services/transitPlanets'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'transits/planets',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: TransitPlanetsQuerySchema,
    serverError: 'Failed to load planet positions',
  },
  ({ query }) => getTransitPlanets(query),
)
