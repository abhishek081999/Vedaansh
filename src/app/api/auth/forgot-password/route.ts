import { defineRoute } from '@/lib/api/defineRoute'
import { engineLangFromRequest } from '@/lib/requestLang'
import { routeSecurityPresets } from '@/lib/security/presets'
import { ForgotPasswordSchema, forgotPassword } from '@/lib/services/auth'

export const POST = defineRoute(
  {
    tag: 'auth/forgot-password', security: routeSecurityPresets.authForgotPassword(),
    auth: false, skipSession: true, serverError: 'Internal server error',
    body: ForgotPasswordSchema, validationError: 'Invalid email address',
  },
  ({ body, req }) => forgotPassword(body, engineLangFromRequest(req)),
)
