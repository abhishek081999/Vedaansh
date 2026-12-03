import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getBilling, BillingUpdateSchema, updateBilling } from '@/lib/services/adminBilling'

export const GET = defineAdminRoute(
  {
    tag: 'admin/billing',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch billing config',
  },
  getBilling,
)

export const PUT = defineAdminRoute(
  {
    tag: 'admin/billing',
    security: routeSecurityPresets.adminMutate(),
    body: BillingUpdateSchema,
    serverError: 'Failed to update billing config',
  },
  ({ admin, body }) => updateBilling(admin, body),
)
