import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getMuhurtaTimeline } from '@/lib/services/muhurta'

export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    // Muhurta M2 is free for everyone (signed out too; rate limited by IP).
    tag: 'muhurta/timeline', security: routeSecurityPresets.muhurtaRead(), auth: false,
  },
  ({ req }) => getMuhurtaTimeline(req.nextUrl.searchParams),
)
