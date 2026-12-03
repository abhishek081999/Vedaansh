import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { setFeatureVote } from '@/lib/services/featureRequests'

export const runtime = 'nodejs'

const params = z.object({ id: objectIdSchema })

export const POST = defineRoute(
  {
    tag: 'feature-requests/[id]/vote', security: routeSecurityPresets.featureVote(),
    params, paramsError: { status: 404, error: 'Request not found' },
    unauthorizedError: 'Please sign in to vote.',
    serverError: 'Could not record your vote.',
  },
  ({ userId, params }) => setFeatureVote(userId, params.id, true),
)

export const DELETE = defineRoute(
  {
    tag: 'feature-requests/[id]/vote', security: routeSecurityPresets.featureVote(),
    params, paramsError: { status: 404, error: 'Request not found' },
    unauthorizedError: 'Please sign in to vote.',
    serverError: 'Could not remove your vote.',
  },
  ({ userId, params }) => setFeatureVote(userId, params.id, false),
)
