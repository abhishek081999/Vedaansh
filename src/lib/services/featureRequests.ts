import { z } from 'zod'
import { Types } from 'mongoose'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import {
  FeatureRequest,
  FEATURE_REQUEST_CATEGORIES,
  FEATURE_REQUEST_STATUSES,
} from '@/lib/db/models/FeatureRequest'
import { RouteError } from '@/lib/api/errors'

export const FeatureRequestSchema = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().max(2000).default(''),
  category: z.enum(FEATURE_REQUEST_CATEGORIES).default('other'),
})

const PAGE_SIZE = 30

export async function listFeatureRequests(accountId: string | undefined, params: URLSearchParams) {
  const sort = params.get('sort') === 'new' ? 'new' : 'top'
  const status = params.get('status') ?? ''
  const page = Math.max(1, Math.min(100, Number(params.get('page')) || 1))

  const filter: Record<string, unknown> = {}
  if ((FEATURE_REQUEST_STATUSES as readonly string[]).includes(status)) filter.status = status
  else if (status !== 'all') filter.status = { $ne: 'declined' }

  const viewerId = accountId && Types.ObjectId.isValid(accountId)
    ? new Types.ObjectId(accountId)
    : null

  await connectDB()
  const [rows, total] = await Promise.all([
    FeatureRequest.aggregate([
      { $match: filter },
      { $sort: sort === 'new' ? { createdAt: -1 } : { voteCount: -1, createdAt: -1 } },
      { $skip: (page - 1) * PAGE_SIZE },
      { $limit: PAGE_SIZE },
      {
        $project: {
          title: 1, description: 1, category: 1, status: 1, adminNote: 1,
          authorName: 1, voteCount: 1, createdAt: 1,
          hasVoted: viewerId ? { $in: [viewerId, '$voters'] } : { $literal: false },
          isMine: viewerId ? { $eq: ['$userId', viewerId] } : { $literal: false },
        },
      },
    ]),
    FeatureRequest.countDocuments(filter),
  ])

  return {
    requests: rows,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  }
}

export async function createFeatureRequest(accountId: string, input: z.output<typeof FeatureRequestSchema>) {
  await connectDB()
  const user = await User.findById(accountId).select('name').lean() as { name?: string } | null
  if (!user) {
    throw new RouteError(404, 'User not found')
  }

  const userId = new Types.ObjectId(accountId)
  const created = await FeatureRequest.create({
    userId,
    authorName: (user.name ?? '').trim().split(/\s+/)[0]?.slice(0, 40) ?? '',
    ...input,
    // The requester's own vote counts.
    voters: [userId],
    voteCount: 1,
  })

  return Response.json({ success: true, id: String(created._id) }, { status: 201 })
}

export async function setFeatureVote(accountId: string, id: string, add: boolean) {
  const userId = new Types.ObjectId(accountId)
  await connectDB()

  // Conditional update so a double click or replay never counts twice.
  await FeatureRequest.updateOne(
    add ? { _id: id, voters: { $ne: userId } } : { _id: id, voters: userId },
    add
      ? { $addToSet: { voters: userId }, $inc: { voteCount: 1 } }
      : { $pull: { voters: userId }, $inc: { voteCount: -1 } },
  )

  const doc = await FeatureRequest.findById(id).select('voteCount').lean() as { voteCount: number } | null
  if (!doc) {
    throw new RouteError(404, 'Request not found')
  }
  return { voteCount: doc.voteCount, hasVoted: add }
}
