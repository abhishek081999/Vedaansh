import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { PanchangQuerySchema, getPanchang } from '@/lib/services/panchang'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'panchang', security: routeSecurityPresets.publicEphemeris(),
    auth: false, skipSession: true,
    query: PanchangQuerySchema, validationError: { message: 'Invalid parameters', details: true },
    serverError: 'Panchang calculation failed',
  },
  ({ query }) => getPanchang(query),
)
