import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { AdminUserActionSchema, runAdminUserAction } from '@/lib/services/adminUserActions'

const params = z.object({ id: objectIdSchema })

export const POST = defineAdminRoute(
  {
    tag: 'admin/users/[id]/actions',
    security: routeSecurityPresets.adminMutate(),
    params,
    paramsError: { status: 404, error: 'User not found' },
    body: AdminUserActionSchema,
    serverError: 'Failed to run the action',
  },
  ({ admin, params, body }) => runAdminUserAction(admin, params.id, body),
)
