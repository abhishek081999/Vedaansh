import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getMuhurtaTimeline } from '@/lib/services/muhurta'

export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'muhurta/timeline', security: routeSecurityPresets.muhurtaRead(),
    plan: 'gold',
  },
  ({ req }) => getMuhurtaTimeline(req.nextUrl.searchParams),
)
