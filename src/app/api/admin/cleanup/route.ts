import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { CleanupSchema, cleanCache, getCacheStatus } from '@/lib/services/adminOps'

export const POST = defineAdminRoute(
  {
    tag: 'admin/cleanup',
    security: routeSecurityPresets.adminCleanup(),
    body: CleanupSchema,
    serverError: 'Failed to run cache cleanup',
  },
  ({ admin, body }) => cleanCache(admin, body),
)

export const GET = defineAdminRoute(
  {
    tag: 'admin/cleanup',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to check cache status',
  },
  getCacheStatus,
)
