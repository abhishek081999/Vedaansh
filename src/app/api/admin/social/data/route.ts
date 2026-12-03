import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SocialDataQuerySchema, getSocialData } from '@/lib/services/adminSocialData'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineAdminRoute(
  {
    tag: 'admin/social/data',
    security: routeSecurityPresets.adminRead(),
    query: SocialDataQuerySchema,
    serverError: 'Could not build social data',
  },
  ({ query }) => getSocialData(query),
)
