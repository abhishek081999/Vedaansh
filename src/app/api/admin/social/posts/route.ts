import { defineAdminRoute } from '@/lib/api/defineAdminRoute'
import { routeSecurityPresets } from '@/lib/security/presets'
import { listSocialPostsQuerySchema, createSocialPostSchema } from '@/lib/social/posts/schema'
import { listSocialPosts, createSocialPost } from '@/lib/services/adminSocialPosts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export const GET = defineAdminRoute(
  {
    tag: 'admin/social/posts',
    security: routeSecurityPresets.adminRead(),
    query: listSocialPostsQuerySchema,
    serverError: 'Failed to load posts',
  },
  ({ query }) => listSocialPosts(query),
)

export const POST = defineAdminRoute(
  {
    tag: 'admin/social/posts',
    security: routeSecurityPresets.adminMutate(),
    body: createSocialPostSchema,
    serverError: 'Failed to create post',
  },
  async ({ admin, body }) => {
    const result = await createSocialPost(admin, body)
    return Response.json({ success: true, ...result }, {
      status: 201,
      headers: { 'Cache-Control': 'private, no-store' },
    })
  },
)
