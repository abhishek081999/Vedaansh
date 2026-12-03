import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { listUsers, AdminUserPatchSchema, updateUser } from '@/lib/services/adminUsers'

export const GET = defineAdminRoute(
  {
    tag: 'admin/users',
    security: routeSecurityPresets.adminRead(),
    serverError: 'Failed to fetch users',
  },
  ({ req }) => listUsers(req.nextUrl.searchParams),
)

export const PATCH = defineAdminRoute(
  {
    tag: 'admin/users',
    security: routeSecurityPresets.adminMutate(),
    body: AdminUserPatchSchema,
    serverError: 'Failed to update user',
  },
  ({ admin, body }) => updateUser(admin, body),
)
