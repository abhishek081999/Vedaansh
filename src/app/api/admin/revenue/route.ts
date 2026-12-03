import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getRevenue } from '@/lib/services/adminRevenue'

export const GET = defineAdminRoute(
  {
    tag: 'admin/revenue',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch revenue stats',
  },
  ({ req }) => getRevenue(req.nextUrl.searchParams),
)
