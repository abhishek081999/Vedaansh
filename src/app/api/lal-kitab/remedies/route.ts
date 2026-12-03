import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TrackerQuerySchema } from '@/lib/services/remedyTrackerInputs'
import { StartLalKitabRemedySchema, listLalKitabRemedy, startLalKitabRemedy } from '@/lib/services/lalKitab'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'lal-kitab/remedies', security: routeSecurityPresets.userRead(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    query: TrackerQuerySchema, validationError: 'chartKey is required',
    serverError: 'Failed to load remedies',
  },
  ({ userId, query }) => listLalKitabRemedy(userId, query.chartKey),
)

export const POST = defineRoute(
  {
    tag: 'lal-kitab/remedies', security: routeSecurityPresets.userWrite(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    body: StartLalKitabRemedySchema, invalidJsonError: 'Invalid JSON body',
    serverError: 'Failed to start remedy',
  },
  ({ userId, body }) => startLalKitabRemedy(userId, body),
)
