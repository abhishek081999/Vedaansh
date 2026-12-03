import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'
import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { updateSocialPostSchema } from '@/lib/social/posts/schema'
import { updateSocialPost, deleteSocialPost } from '@/lib/services/adminSocialPosts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const params = z.object({ id: objectIdSchema })

export const PATCH = defineAdminRoute(
  {
    tag: 'admin/social/posts/[id]',
    security: routeSecurityPresets.adminMutate(),
    params,
    paramsError: { status: 404, error: 'Post not found' },
    body: updateSocialPostSchema,
    serverError: 'Failed to update post',
  },
  ({ admin, params, body }) => updateSocialPost(admin, params.id, body),
)

export const DELETE = defineAdminRoute(
  {
    tag: 'admin/social/posts/[id]',
    security: routeSecurityPresets.adminMutate(),
    params,
    paramsError: { status: 404, error: 'Post not found' },
    serverError: 'Failed to delete post',
  },
  ({ admin, params }) => deleteSocialPost(admin, params.id),
)
