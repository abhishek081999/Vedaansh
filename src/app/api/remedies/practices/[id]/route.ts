import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { TrackerPatchSchema } from '@/lib/services/remedyTrackerInputs'
import { deleteRemedyPractice, updateRemedyPractice } from '@/lib/services/remedies'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const params = z.object({ id: objectIdSchema })

export const PATCH = defineRoute(
  {
    tag: 'remedies/practices/[id]', security: routeSecurityPresets.userWrite(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    params, paramsError: { status: 400, error: 'Invalid id' },
    body: TrackerPatchSchema, invalidJsonError: 'Invalid JSON body',
    serverError: 'Failed to update remedy tracker',
  },
  ({ userId, params, body }) => updateRemedyPractice(userId, params.id, body),
)

export const DELETE = defineRoute(
  {
    tag: 'remedies/practices/[id]', security: routeSecurityPresets.userWrite(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    params, paramsError: { status: 400, error: 'Invalid id' },
    serverError: 'Failed to delete remedy tracker',
  },
  ({ userId, params }) => deleteRemedyPractice(userId, params.id),
)
