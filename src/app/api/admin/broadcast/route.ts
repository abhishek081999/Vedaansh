import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { BroadcastSchema, broadcast } from '@/lib/services/adminOps'

export const POST = defineAdminRoute(
  {
    tag: 'admin/broadcast',
    security: routeSecurityPresets.adminBroadcast(),
    body: BroadcastSchema,
    serverError: 'Failed to create broadcast',
  },
  ({ admin, body }) => broadcast(admin, body),
)
