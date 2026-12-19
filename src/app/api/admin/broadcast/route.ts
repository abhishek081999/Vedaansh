import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import {
  BroadcastCountQuerySchema,
  BroadcastSchema,
  broadcast,
  countBroadcastRecipients,
} from '@/lib/services/adminOps'

export const POST = defineAdminRoute(
  {
    tag: 'admin/broadcast',
    security: routeSecurityPresets.adminBroadcast(),
    body: BroadcastSchema,
    serverError: 'Failed to create broadcast',
  },
  ({ admin, body }) => broadcast(admin, body),
)

/** Recipient count for the confirm step. */
export const GET = defineAdminRoute(
  {
    tag: 'admin/broadcast',
    security: routeSecurityPresets.adminRead(),
    query: BroadcastCountQuerySchema,
    serverError: 'Failed to count recipients',
  },
  ({ query }) => countBroadcastRecipients(query),
)
