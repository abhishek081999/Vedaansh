import { defineRoute } from '@/lib/api/defineRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { FeatureRequestSchema, createFeatureRequest, listFeatureRequests } from '@/lib/services/featureRequests'

export const runtime = 'nodejs'

export const GET = defineRoute(
  {
    tag: 'feature-requests', security: routeSecurityPresets.userRead(),
    auth: false,
    serverError: 'Failed to load requests',
  },
  ({ userId, req }) => listFeatureRequests(userId, req.nextUrl.searchParams),
)

export const POST = defineRoute(
  {
    tag: 'feature-requests', security: routeSecurityPresets.featureRequest(),
    unauthorizedError: 'Please sign in to request a feature.',
    body: FeatureRequestSchema, validationError: 'Please check the form and try again.',
    serverError: 'Could not save your request.',
  },
  ({ userId, body }) => createFeatureRequest(userId, body),
)
