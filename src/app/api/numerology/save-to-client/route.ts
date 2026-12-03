import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { SaveToClientSchema, saveToClient } from '@/lib/services/numerology'

export const runtime = 'nodejs'

export const POST = defineRoute(
  {
    tag: 'numerology/save-to-client', security: routeSecurityPresets.clientsWrite(), plan: 'platinum',
    body: SaveToClientSchema, unauthorizedError: 'Not authenticated',
    invalidJsonError: 'Invalid JSON body', serverError: 'Failed to save to client',
  },
  async ({ userId, body }) => ({ data: await saveToClient(userId, body) }),
)
