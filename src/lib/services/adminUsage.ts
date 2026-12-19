// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminUsage.ts
//  The admin Usage page (GET /api/admin/usage): for each saved
//  feature, how many users on each plan use it and how much was
//  added in the range, tracker outcomes, and the users close to
//  their chart or match save limit. Plans are effective plans now.
//  Paid readings are built on request and not saved, so they are
//  not counted here.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { Types, type Model, type PipelineStage } from 'mongoose'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { Chart } from '@/lib/db/models/Chart'
import { KundaliMilan } from '@/lib/db/models/KundaliMilan'
import { NumerologyReading } from '@/lib/db/models/NumerologyReading'
import { LalKitabRemedy } from '@/lib/db/models/LalKitabRemedy'
import { RemedyPractice } from '@/lib/db/models/RemedyPractice'
import { Client } from '@/lib/db/models/Client'
import { CHART_SAVE_LIMITS } from '@/lib/subscription/entitlements'
import type { UserPlan } from '@/types/astrology'
import {
  USAGE_FEATURES,
  USAGE_PLANS,
  USAGE_RANGES,
  effectivePlanExpr,
  emptyPlanUsage,
  nearLimitFloor,
  type FeatureUsage,
  type NearLimitUser,
  type UsageFeatureKey,
  type UsageReport,
} from '@/lib/admin/featureUsage'

const NEAR_LIMIT_LIST = 30

export const UsageQuerySchema = z.object({
  days: z.coerce.number().int().refine((n) => (USAGE_RANGES as readonly number[]).includes(n), {
    message: `days must be one of ${USAGE_RANGES.join(', ')}`,
  }).default(30),
})

const MODELS: Record<UsageFeatureKey, Model<any>> = {
  charts: Chart,
  milan: KundaliMilan,
  numerology: NumerologyReading,
  lalKitab: LalKitabRemedy,
  remedies: RemedyPractice,
  clients: Client,
}
const WITH_STATUS: UsageFeatureKey[] = ['lalKitab', 'remedies']

type PlanRow = { _id: UserPlan; users: number; activeUsers: number; records: number; newRecords: number }

/** Records per user → that user's effective plan → totals per plan. Deleted users drop out. */
function byPlanPipeline(since: Date, now: Date): PipelineStage[] {
  return [
    { $match: { userId: { $type: 'objectId' } } },
    { $group: {
      _id: '$userId',
      records: { $sum: 1 },
      newRecords: { $sum: { $cond: [{ $gte: ['$createdAt', since] }, 1, 0] } },
    } },
    { $lookup: {
      from: User.collection.name,
      localField: '_id',
      foreignField: '_id',
      as: 'user',
      pipeline: [{ $project: { plan: effectivePlanExpr(now) } }],
    } },
    { $unwind: '$user' },
    { $group: {
      _id: '$user.plan',
      users: { $sum: 1 },
      activeUsers: { $sum: { $cond: [{ $gt: ['$newRecords', 0] }, 1, 0] } },
      records: { $sum: '$records' },
      newRecords: { $sum: '$newRecords' },
    } },
  ]
}

async function featureUsage(key: UsageFeatureKey, since: Date, now: Date): Promise<FeatureUsage> {
  const model = MODELS[key]
  const [rows, statuses, anonymous] = await Promise.all([
    model.aggregate<PlanRow>(byPlanPipeline(since, now)),
    WITH_STATUS.includes(key)
      ? model.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }])
      : Promise.resolve(null),
    key === 'charts' ? model.countDocuments({ userId: null }) : Promise.resolve(undefined),
  ])

  const byPlan = { free: emptyPlanUsage(), gold: emptyPlanUsage(), platinum: emptyPlanUsage() }
  const total = emptyPlanUsage()
  for (const r of rows) {
    if (!USAGE_PLANS.includes(r._id)) continue
    byPlan[r._id] = { users: r.users, activeUsers: r.activeUsers, records: r.records, newRecords: r.newRecords }
    total.users += r.users
    total.activeUsers += r.activeUsers
    total.records += r.records
    total.newRecords += r.newRecords
  }
  return {
    key,
    byPlan,
    total,
    ...(statuses ? { statuses: Object.fromEntries(statuses.map((s) => [s._id ?? 'unknown', s.n])) } : {}),
    ...(anonymous !== undefined ? { anonymous } : {}),
  }
}

/** Users whose saved charts or matches are at 80% or more of their plan's limit. */
async function nearLimitUsers(now: Date): Promise<NearLimitUser[]> {
  const countPerUser = (model: Model<any>) => model.aggregate<{ _id: unknown; n: number }>([
    { $match: { userId: { $type: 'objectId' } } },
    { $group: { _id: '$userId', n: { $sum: 1 } } },
    // The lowest floor (Free): nobody below it can be close on any plan.
    { $match: { n: { $gte: nearLimitFloor('free') ?? 0 } } },
  ])
  const [charts, milan] = await Promise.all([countPerUser(Chart), countPerUser(KundaliMilan)])
  const counts = new Map<string, { charts: number; milan: number }>()
  for (const c of charts) counts.set(String(c._id), { charts: c.n, milan: 0 })
  for (const m of milan) counts.set(String(m._id), { ...(counts.get(String(m._id)) ?? { charts: 0 }), milan: m.n })
  if (!counts.size) return []

  const users = await User.aggregate<{ _id: unknown; name?: string; email?: string; plan: UserPlan }>([
    { $match: { _id: { $in: [...counts.keys()].map((id) => new Types.ObjectId(id)) } } },
    { $project: { name: 1, email: 1, plan: effectivePlanExpr(now) } },
  ])

  return users
    .map((u) => {
      const c = counts.get(String(u._id))!
      return { _id: String(u._id), name: u.name, email: u.email, plan: u.plan, limit: CHART_SAVE_LIMITS[u.plan], ...c }
    })
    .filter((u) => {
      const floor = nearLimitFloor(u.plan)
      return floor != null && (u.charts >= floor || u.milan >= floor)
    })
    .sort((a, b) => Math.max(b.charts, b.milan) / b.limit - Math.max(a.charts, a.milan) / a.limit)
    .slice(0, NEAR_LIMIT_LIST)
}

export async function getUsage(query: z.output<typeof UsageQuerySchema>): Promise<UsageReport> {
  const now = new Date()
  const since = new Date(now.getTime() - query.days * 86_400_000)
  await connectDB()

  const [planRows, nearLimit, ...features] = await Promise.all([
    User.aggregate<{ _id: UserPlan; n: number }>([
      { $project: { plan: effectivePlanExpr(now) } },
      { $group: { _id: '$plan', n: { $sum: 1 } } },
    ]),
    nearLimitUsers(now),
    ...USAGE_FEATURES.map((f) => featureUsage(f.key, since, now)),
  ])

  const planUsers = { free: 0, gold: 0, platinum: 0 }
  for (const r of planRows) if (USAGE_PLANS.includes(r._id)) planUsers[r._id] = r.n

  return { days: query.days, planUsers, features, nearLimit }
}
