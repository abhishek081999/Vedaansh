// ─────────────────────────────────────────────────────────────
//  Effective plan from MongoDB (not the JWT). Used by defineRoute
//  plan gates, the proxy, readings and account surfaces.
//
//  The stored plan and its expiry are cached in Redis for a minute,
//  so gated requests skip the user lookup. Every write that changes
//  a plan calls clearPlanCache(); the short TTL bounds anything else
//  (a manual database edit). Expiry is checked on each read, so a
//  plan still lapses on time from the cache.
// ─────────────────────────────────────────────────────────────

import connectDB from '@/lib/db/mongodb'
import { toAppRole, type AppRole } from '@/lib/security/roles'
import { User } from '@/lib/db/models/User'
import { redis } from '@/lib/redis'
import { getEffectivePlan } from '@/lib/subscription/entitlements'
import type { UserPlan } from '@/types/astrology'

const PLAN_CACHE_TTL_SECONDS = 60

type StoredPlan = { plan: string | null; planExpiresAt: string | null }

export function planCacheKey(userId: string): string {
  return `plan:v1:${userId}`
}

export async function getEffectivePlanForUserId(userId: string): Promise<UserPlan | null> {
  const key = planCacheKey(userId)
  const cached = await redis.get<StoredPlan>(key)
  if (cached && typeof cached === 'object' && 'plan' in cached) {
    return getEffectivePlan(cached.plan, cached.planExpiresAt)
  }

  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean() as {
    plan?: string
    planExpiresAt?: Date | null
  } | null
  if (!user) return null

  const stored: StoredPlan = {
    plan: user.plan ?? null,
    planExpiresAt: user.planExpiresAt ? new Date(user.planExpiresAt).toISOString() : null,
  }
  await redis.set(key, stored, PLAN_CACHE_TTL_SECONDS)
  return getEffectivePlan(stored.plan, stored.planExpiresAt)
}

/** Role from MongoDB, for the JWT sync. Null when the user record is gone. Not cached: read at most once a minute per session. */
export async function getRoleForUserId(userId: string): Promise<AppRole | null> {
  await connectDB()
  const user = await User.findById(userId).select('role').lean() as { role?: string } | null
  if (!user) return null
  return toAppRole(user.role)
}

/** True when an admin has suspended the account. */
export async function isUserSuspended(userId: string): Promise<boolean> {
  await connectDB()
  const user = await User.findById(userId).select('suspendedAt').lean() as { suspendedAt?: Date | null } | null
  return Boolean(user?.suspendedAt)
}

/** Call after any write to a user's plan or planExpiresAt (payment, refund, admin edit, deletion). */
export async function clearPlanCache(userId: unknown): Promise<void> {
  await redis.del(planCacheKey(String(userId)))
}
