import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { verifyEmail } from '@/lib/services/auth'

export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'auth/verify-email', security: routeSecurityPresets.authVerifyEmail(),
    auth: false, skipSession: true, serverError: 'Internal server error',
  },
  async ({ req }) => {
    await verifyEmail(new URL(req.url).searchParams.get('token'))
    return { message: 'Email verified successfully' }
  },
)
