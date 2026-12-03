import { defineRoute } from '@/lib/api/defineRoute'
import { engineLangFromRequest } from '@/lib/requestLang'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SignupSchema, signup } from '@/lib/services/auth'
import { zodFirstIssueMessage } from '@/lib/validation/zodHelpers'

export const POST = defineRoute(
  {
    tag: 'auth/signup', security: routeSecurityPresets.authSignup(),
    auth: false, skipSession: true, serverError: 'Internal server error',
    body: SignupSchema, validationError: zodFirstIssueMessage,
  },
  async ({ body, req }) => Response.json({ success: true, ...await signup(body, engineLangFromRequest(req)) }, { status: 201 }),
)
