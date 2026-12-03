// ─────────────────────────────────────────────────────────────
//  src/app/api/clients/[id]/route.ts
//  GET    one client
//  PATCH  edit fields, or a remedy's status, or remove a remedy
//  POST   add a note or a remedy
//  DELETE remove the client
//  Platinum only. A malformed id answers 404 like a missing one.
//  Logic: src/lib/services/clients.ts
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { objectIdSchema } from '@/lib/security/validation'
import {
  addClientEntry,
  ClientEntrySchema,
  deleteClient,
  getClient,
  updateClient,
  UpdateClientSchema,
} from '@/lib/services/clients'

export const runtime = 'nodejs'

const params = z.object({ id: objectIdSchema })
const paramsError = { status: 404, error: 'Client not found' }
const notFound = (error = 'Client not found') => new RouteError(404, error)

export const GET = defineRoute(
  { tag: 'clients/[id]', security: routeSecurityPresets.clientsRead(), plan: 'platinum', params, paramsError },
  async ({ userId, params }) => {
    const client = await getClient(userId, params.id)
    if (!client) throw notFound()
    return { client }
  },
)

export const PATCH = defineRoute(
  {
    tag: 'clients/[id]',
    security: routeSecurityPresets.clientsWrite(),
    plan: 'platinum',
    params,
    paramsError,
    body: UpdateClientSchema,
  },
  async ({ userId, params, body }) => {
    const client = await updateClient(userId, params.id, body)
    if (!client) throw notFound('Client not found or update failed')
    return { client }
  },
)

export const POST = defineRoute(
  {
    tag: 'clients/[id]',
    security: routeSecurityPresets.clientsWrite(),
    plan: 'platinum',
    params,
    paramsError,
    body: ClientEntrySchema,
  },
  async ({ userId, params, body }) => {
    const client = await addClientEntry(userId, params.id, body)
    if (!client) throw notFound()
    return { client }
  },
)

export const DELETE = defineRoute(
  { tag: 'clients/[id]', security: routeSecurityPresets.clientsWrite(), plan: 'platinum', params, paramsError },
  async ({ userId, params }) => {
    if (!(await deleteClient(userId, params.id))) throw notFound()
  },
)
