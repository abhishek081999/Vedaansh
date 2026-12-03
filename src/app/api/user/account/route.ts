import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { DeleteAccountSchema, deleteOwnAccount } from '@/lib/services/userAccount'

export const runtime = 'nodejs'

export const DELETE = defineRoute(
  {
    tag: 'user/account', security: routeSecurityPresets.userDelete(),
    body: DeleteAccountSchema, validationError: 'Type DELETE in the confirmation field to proceed',
    serverError: 'Failed to delete account',
  },
  ({ userId, role, body }) => deleteOwnAccount(userId, role, body.password),
)
