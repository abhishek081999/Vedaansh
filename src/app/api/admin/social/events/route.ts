import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SocialEventsQuerySchema, getSocialEvents } from '@/lib/services/adminSocialEvents'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineAdminRoute(
  {
    tag: 'admin/social/events',
    security: routeSecurityPresets.adminRead(),
    query: SocialEventsQuerySchema,
    serverError: 'Could not compute events',
  },
  ({ query }) => getSocialEvents(query),
)
