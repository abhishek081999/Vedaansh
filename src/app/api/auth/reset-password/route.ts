import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { ResetPasswordSchema, resetPassword } from '@/lib/services/auth'
import { zodFirstIssueMessage } from '@/lib/validation/zodHelpers'

export const POST = defineRoute(
  {
    tag: 'auth/reset-password', security: routeSecurityPresets.authResetPassword(),
    auth: false, skipSession: true, serverError: 'Internal server error',
    body: ResetPasswordSchema, validationError: zodFirstIssueMessage,
  },
  ({ body }) => resetPassword(body),
)
