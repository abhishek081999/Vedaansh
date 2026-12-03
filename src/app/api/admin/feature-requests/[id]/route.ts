import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import {
  FeatureRequestUpdateSchema,
  updateFeatureRequest,
  deleteFeatureRequest,
} from '@/lib/services/adminFeatureRequests'

const params = z.object({ id: objectIdSchema })

export const PATCH = defineAdminRoute(
  {
    tag: 'admin/feature-requests/[id]',
    security: routeSecurityPresets.adminMutate(),
    params,
    paramsError: { status: 404, error: 'Not found' },
    body: FeatureRequestUpdateSchema,
    serverError: 'Update failed',
  },
  ({ admin, params, body }) => updateFeatureRequest(admin, params.id, body),
)

export const DELETE = defineAdminRoute(
  {
    tag: 'admin/feature-requests/[id]',
    security: routeSecurityPresets.adminMutate(),
    params,
    paramsError: { status: 404, error: 'Not found' },
    serverError: 'Delete failed',
  },
  ({ admin, params }) => deleteFeatureRequest(admin, params.id),
)
