// ─────────────────────────────────────────────────────────────
//  POST /api/email/unsubscribe?u=<userId>&t=<token>
//  Stops admin announcement emails. Called by the /unsubscribe page
//  and by mail clients' one-click unsubscribe (RFC 8058), which is
//  why there is no same-origin check: the signed token is the auth.
//  No GET: link scanners would unsubscribe people by prefetching.
// ─────────────────────────────────────────────────────────────

import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { UnsubscribeQuerySchema, unsubscribeFromAnnouncements } from '@/lib/services/emailPreferences'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const POST = defineRoute(
  {
    tag: 'email/unsubscribe',
    security: routeSecurityPresets.emailUnsubscribe(),
    auth: false,
    skipSession: true,
    query: UnsubscribeQuerySchema,
    serverError: 'Failed to unsubscribe',
  },
  ({ query }) => unsubscribeFromAnnouncements(query),
)
