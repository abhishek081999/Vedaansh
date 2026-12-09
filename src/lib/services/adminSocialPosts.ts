import connectDB from '@/lib/db/mongodb'
import { SocialPost } from '@/lib/db/models/SocialPost'
import { logAdminAction } from '@/lib/services/adminAudit'
import {
  createSocialPostSchema,
  listSocialPostsQuerySchema,
  parseScheduledFor,
  resolveListRange,
  updateSocialPostSchema,
} from '@/lib/social/posts/schema'
import { RouteError } from '@/lib/api/errors'
import { z } from 'zod'
import type { AdminSessionUser } from '@/lib/services/adminAuth'

const LIST_LIMIT = 500

export async function listSocialPosts(query: z.output<typeof listSocialPostsQuerySchema>) {
  const range = resolveListRange(query)
  if ('error' in range) {
    throw new RouteError(400, range.error)
  }

  const filter: Record<string, unknown> = { scheduledFor: { $gte: range.start, $lt: range.end } }
  if (query.status) filter.status = query.status
  if (query.templateId) filter.templateId = query.templateId

  await connectDB()
  const posts = await SocialPost.find(filter).sort({ scheduledFor: 1, createdAt: 1 }).limit(LIST_LIMIT).lean()

  return {
    posts,
    range: { from: range.start.toISOString(), to: range.end.toISOString() },
  }
}

export async function createSocialPost(admin: AdminSessionUser, body: z.output<typeof createSocialPostSchema>) {
  const { scheduledFor, ...rest } = body

  await connectDB()
  const post = await SocialPost.create({
    ...rest,
    scheduledFor: parseScheduledFor(scheduledFor),
    createdBy: admin.id,
  })

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'social_post.create',
    targetType: 'social_post',
    targetId: String(post._id),
    metadata: { templateId: post.templateId, scheduledFor: post.scheduledFor, status: post.status },
  })

  return { post: post.toObject() }
}

export async function updateSocialPost(admin: AdminSessionUser, id: string, body: z.output<typeof updateSocialPostSchema>) {
  const $set: Record<string, unknown> = {}
  const $unset: Record<string, ''> = {}
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined) continue
    if (value === null) $unset[key] = ''
    else if (key === 'scheduledFor') $set.scheduledFor = parseScheduledFor(value as string)
    else $set[key] = value
  }
  const update: Record<string, unknown> = {}
  if (Object.keys($set).length) update.$set = $set
  if (Object.keys($unset).length) update.$unset = $unset

  await connectDB()
  const post = await SocialPost.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true }).lean()
  if (!post) {
    throw new RouteError(404, 'Post not found')
  }

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'social_post.update',
    targetType: 'social_post',
    targetId: id,
    metadata: { fields: Object.keys(body) },
  })

  return { post }
}

export async function deleteSocialPost(admin: AdminSessionUser, id: string) {
  await connectDB()
  const post = await SocialPost.findByIdAndDelete(id).select('templateId scheduledFor status').lean() as {
    templateId?: string
    scheduledFor?: Date
    status?: string
  } | null
  if (!post) {
    throw new RouteError(404, 'Post not found')
  }

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'social_post.delete',
    targetType: 'social_post',
    targetId: id,
    metadata: { templateId: post.templateId, scheduledFor: post.scheduledFor, status: post.status },
  })
}
