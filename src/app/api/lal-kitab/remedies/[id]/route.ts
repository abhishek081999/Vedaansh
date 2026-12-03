import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { TrackerPatchSchema } from '@/lib/services/remedyTrackerInputs'
import { deleteLalKitabRemedy, updateLalKitabRemedy } from '@/lib/services/lalKitab'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const params = z.object({ id: objectIdSchema })

export const PATCH = defineRoute(
  {
    tag: 'lal-kitab/remedies/[id]', security: routeSecurityPresets.userWrite(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    params, paramsError: { status: 400, error: 'Invalid id' },
    body: TrackerPatchSchema, invalidJsonError: 'Invalid JSON body',
    serverError: 'Failed to update remedy',
  },
  ({ userId, params, body }) => updateLalKitabRemedy(userId, params.id, body),
)

export const DELETE = defineRoute(
  {
    tag: 'lal-kitab/remedies/[id]', security: routeSecurityPresets.userWrite(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    params, paramsError: { status: 400, error: 'Invalid id' },
    serverError: 'Failed to delete remedy',
  },
  ({ userId, params }) => deleteLalKitabRemedy(userId, params.id),
)
