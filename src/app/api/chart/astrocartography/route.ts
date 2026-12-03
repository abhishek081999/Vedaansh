// ─────────────────────────────────────────────────────────────
//  GET /api/chart/astrocartography?jd=&lat=&lng=&frameJd=&stars=
//  Planetary power lines and paran crossings for world mapping.
//  Logic: src/lib/services/chartCompute.ts
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { AstrocartographyQuerySchema, getAstrocartography } from '@/lib/services/chartCompute'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'chart/astrocartography',
    auth: false,
    security: routeSecurityPresets.publicEphemeris(),
    query: AstrocartographyQuerySchema,
    serverError: 'Failed to calculate ACG lines.',
  },
  ({ query }) => getAstrocartography(query),
)
