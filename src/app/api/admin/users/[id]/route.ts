import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getUser } from '@/lib/services/adminUsers'

const params = z.object({ id: objectIdSchema })

export const GET = defineAdminRoute(
  {
    tag: 'admin/users/[id]',
    security: routeSecurityPresets.adminRead(),
    params,
    paramsError: { status: 404, error: 'User not found' },
    serverError: 'Failed to fetch user',
  },
  ({ params }) => getUser(params.id),
)
