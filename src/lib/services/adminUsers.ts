import { z } from 'zod'
import { APP_ROLES, type AppRole } from '@/lib/security/roles'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { logAdminAction } from '@/lib/services/adminAudit'
import { canChangeUserRole } from '@/lib/admin/guards'
import { parsePaginationParams, paginationMeta } from '@/lib/admin/pagination'
import {
  buildUserListPipeline,
  enrichUserRow,
  formatUserSummary,
  parseUserListFilters,
  ADMIN_USER_HIDDEN_FIELDS,
} from '@/lib/services/adminUsersQuery'
import type { AdminSessionUser } from '@/lib/services/adminAuth'
import { RouteError } from '@/lib/api/errors'
import { Chart } from '@/lib/db/models/Chart'
import { Subscription } from '@/lib/db/models/Subscription'
import { getUserPaymentEvents } from '@/lib/services/adminPayments'
import { getChartSaveLimit } from '@/lib/subscription/entitlements'
import { clearPlanCache } from '@/lib/services/userPlan'

const AdminUserUpdatesSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().email().optional(),
  role: z.enum(APP_ROLES).optional(),
  plan: z.enum(['free', 'gold', 'platinum']).optional(),
  planExpiresAt: z.coerce.date().nullable().optional(),
  emailVerified: z.coerce.date().nullable().optional(),
  brandName: z.string().trim().max(100).nullable().optional(),
  brandLogo: z.string().trim().max(2048).nullable().optional(),
}).strict()

export const AdminUserPatchSchema = z.object({
  userId: z.string().min(1),
  updates: AdminUserUpdatesSchema,
})

export async function listUsers(searchParams: URLSearchParams) {
  const { page, limit, skip } = parsePaginationParams(searchParams)
  const filters = parseUserListFilters(searchParams, skip, limit)

  await connectDB()
  const [result] = await User.aggregate(buildUserListPipeline(filters))
  const users = (result?.data || []).map(enrichUserRow)
  const total = result?.metadata?.[0]?.total ?? 0
  const summary = formatUserSummary(result || {})

  return {
    users,
    summary,
    pagination: paginationMeta(page, limit, total),
  }
}

export async function updateUser(admin: AdminSessionUser, body: z.output<typeof AdminUserPatchSchema>) {
  const { userId, updates } = body
  await connectDB()

  const existing = await User.findById(userId).select('role email').lean() as { role: AppRole; email?: string } | null
  if (!existing) {
    throw new RouteError(404, 'User not found')
  }

  const updatePayload = { ...updates }

  if (updatePayload.email && updatePayload.email.toLowerCase() !== existing.email?.toLowerCase()) {
    const duplicate = await User.findOne({
      email: updatePayload.email.toLowerCase(),
      _id: { $ne: userId },
    }).select('_id').lean()
    if (duplicate) {
      throw new RouteError(409, 'Email already in use')
    }
    updatePayload.email = updatePayload.email.toLowerCase()
  }

  if (updatePayload.role) {
    const adminCount = await User.countDocuments({ role: 'admin' })
    const guard = canChangeUserRole({
      actorId: admin.id,
      targetId: userId,
      targetCurrentRole: existing.role,
      newRole: updatePayload.role,
      adminCount,
    })
    if (!guard.ok) {
      throw new RouteError(400, guard.error)
    }
  }

  const user = await User.findByIdAndUpdate(userId, { $set: updatePayload }, { returnDocument: 'after' })
    .select(ADMIN_USER_HIDDEN_FIELDS)
    .lean()
  if (updatePayload.plan !== undefined || updatePayload.planExpiresAt !== undefined) await clearPlanCache(userId)

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    action: 'user.update',
    targetType: 'user',
    targetId: userId,
    metadata: { updates: updatePayload },
  })

  return {
    user: user ? enrichUserRow(user as { plan?: string; planExpiresAt?: Date | string | null }) : user,
  }
}

export async function getUser(id: string) {
  await connectDB()
  const user = await User.findById(id).select(ADMIN_USER_HIDDEN_FIELDS).lean() as {
    plan?: string
    planExpiresAt?: Date | string | null
    devices?: Array<{ userAgent?: string; lastSeen?: Date }>
    [key: string]: unknown
  } | null

  if (!user) {
    throw new RouteError(404, 'User not found')
  }

  const { devices, ...safeUser } = user
  const enriched = enrichUserRow(safeUser)
  const chartLimit = getChartSaveLimit(user.plan, user.planExpiresAt)

  const [chartCount, recentCharts, subscriptions, activeSubscription, paymentEvents] = await Promise.all([
    Chart.countDocuments({ userId: id }),
    Chart.find({ userId: id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('name birthDate birthTime birthPlace latitude longitude timezone slug createdAt')
      .lean(),
    Subscription.find({ userId: id }).sort({ createdAt: -1 }).lean(),
    Subscription.findOne({ userId: id, status: 'active' }).lean(),
    getUserPaymentEvents(id),
  ])

  return {
    user: {
      ...enriched,
      chartLimit: chartLimit === Infinity ? null : chartLimit,
      deviceCount: devices?.length ?? 0,
      // Browser and last use only: fingerprints and IPs stay on the server.
      devices: (devices ?? []).map(d => ({ userAgent: d.userAgent ?? '', lastSeen: d.lastSeen ?? null })),
      authMethod: user.oauthProvider ? String(user.oauthProvider) : 'email',
    },
    chartCount,
    recentCharts,
    subscriptions,
    activeSubscription,
    paymentEvents,
  }
}
