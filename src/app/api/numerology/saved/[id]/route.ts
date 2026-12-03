import { z } from 'zod'
import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { objectIdSchema } from '@/lib/security/validation'
import { deleteReading, getReading } from '@/lib/services/numerology'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const params = z.object({ id: objectIdSchema })
const paramsError = { status: 400, error: 'Invalid id' }

export const GET = defineRoute(
  {
    tag: 'numerology/saved/[id]', security: routeSecurityPresets.chartRead(), params, paramsError,
    unauthorizedError: 'Not authenticated', serverError: 'Failed to open reading',
  },
  async ({ userId, params }) => ({ reading: await getReading(userId, params.id) }),
)

export const DELETE = defineRoute(
  {
    tag: 'numerology/saved/[id]', security: routeSecurityPresets.chartWrite(), params, paramsError,
    unauthorizedError: 'Not authenticated', serverError: 'Failed to delete reading',
  },
  ({ userId, params }) => deleteReading(userId, params.id),
)
