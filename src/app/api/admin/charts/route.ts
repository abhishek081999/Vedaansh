import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { listCharts } from '@/lib/services/adminCharts'

export const GET = defineAdminRoute(
  {
    tag: 'admin/charts',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch charts',
  },
  ({ req }) => listCharts(req.nextUrl.searchParams),
)
