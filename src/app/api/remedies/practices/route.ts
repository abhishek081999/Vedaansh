import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { TrackerQuerySchema } from '@/lib/services/remedyTrackerInputs'
import { StartRemedyPracticeSchema, listRemedyPractice, startRemedyPractice } from '@/lib/services/remedies'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineRoute(
  {
    tag: 'remedies/practices', security: routeSecurityPresets.userRead(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    query: TrackerQuerySchema, validationError: 'chartKey is required',
    serverError: 'Failed to load remedy trackers',
  },
  ({ userId, query }) => listRemedyPractice(userId, query.chartKey),
)

export const POST = defineRoute(
  {
    tag: 'remedies/practices', security: routeSecurityPresets.userWrite(),
    plan: 'gold', unauthorizedError: 'Not authenticated',
    body: StartRemedyPracticeSchema, invalidJsonError: 'Invalid JSON body',
    serverError: 'Failed to start remedy tracker',
  },
  ({ userId, body }) => startRemedyPractice(userId, body),
)
