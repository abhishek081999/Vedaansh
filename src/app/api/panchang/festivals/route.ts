import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { FestivalsQuerySchema, getFestivals } from '@/lib/services/panchang'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'panchang/festivals', security: routeSecurityPresets.publicEphemeris(),
    auth: false, skipSession: true,
    query: FestivalsQuerySchema,
    serverError: 'Failed to build the festival calendar',
  },
  ({ query }) => getFestivals(query),
)
