// ─────────────────────────────────────────────────────────────
//  src/app/api/clients/route.ts
//  GET  /api/clients?q=  list the consultant's clients (with running dasha)
//  POST /api/clients     add a client (idempotent)
//  Platinum only. Logic: src/lib/services/clients.ts
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { ClientInputSchema, createClient, listClients } from '@/lib/services/clients'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'clients',
    security: routeSecurityPresets.clientsRead(),
    plan: 'platinum',
    query: z.object({ q: z.string().optional() }),
  },
  async ({ userId, query }) => ({ clients: await listClients(userId, query.q) }),
)

export const POST = defineRoute(
  {
    tag: 'clients',
    security: routeSecurityPresets.clientsWrite(),
    plan: 'platinum',
    body: ClientInputSchema,
  },
  async ({ userId, body }) => {
    const { client, existing } = await createClient(userId, body)
    return existing ? { client, existing } : { client }
  },
)
