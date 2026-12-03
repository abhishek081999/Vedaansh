import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { exportOwnAccount } from '@/lib/services/userAccount'

export const GET = defineRoute(
  {
    tag: 'user/export', security: routeSecurityPresets.userExport(),
    serverError: 'Export failed',
  },
  ({ userId }) => exportOwnAccount(userId),
)
