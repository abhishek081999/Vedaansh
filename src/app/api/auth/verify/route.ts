import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { VerifyBodySchema, verifyEmail } from '@/lib/services/auth'

export const POST = defineRoute(
  {
    tag: 'auth/verify', security: routeSecurityPresets.authVerify(),
    auth: false, skipSession: true, serverError: 'Internal server error',
    body: VerifyBodySchema, validationError: 'Token is required',
  },
  async ({ body }) => {
    await verifyEmail(body.token)
    return { message: 'Email verified' }
  },
)
