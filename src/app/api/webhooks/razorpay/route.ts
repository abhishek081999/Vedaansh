import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { processRazorpayWebhook } from '@/lib/services/webhookRazorpay'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'webhooks/razorpay', security: routeSecurityPresets.webhook(),
    auth: false, skipSession: true,
  },
  ({ req }) => processRazorpayWebhook(req),
)
