// ─────────────────────────────────────────────────────────────
//  src/lib/admin/featureUsage.ts
//  The features the admin Usage page counts, the plan rule as a
//  Mongo expression (same as getEffectivePlan), "close to the save
//  limit", and the report shape. Pure: shared by the service, the
//  page and tests.
// ─────────────────────────────────────────────────────────────

import { CHART_SAVE_LIMITS } from '@/lib/subscription/entitlements'
import type { UserPlan } from '@/types/astrology'

export const USAGE_FEATURES = [
  { key: 'charts', label: 'Saved charts', plans: 'Every plan (20 / 200 / unlimited)' },
  { key: 'milan', label: 'Kundali Milan matches', plans: 'Every plan (20 / 200 / unlimited)' },
  { key: 'numerology', label: 'Numerology readings', plans: 'Every plan' },
  { key: 'lalKitab', label: 'Lal Kitab 43-day tracker', plans: 'Gold and Platinum' },
  { key: 'remedies', label: 'Remedy tracker', plans: 'Gold and Platinum' },
  { key: 'clients', label: 'Client CRM', plans: 'Platinum' },
] as const

export type UsageFeatureKey = (typeof USAGE_FEATURES)[number]['key']
export const USAGE_PLANS: UserPlan[] = ['free', 'gold', 'platinum']

export const USAGE_RANGES = [30, 90] as const
export type UsageRange = (typeof USAGE_RANGES)[number]

/** A user counts as close to the save limit from this share of it. */
export const NEAR_LIMIT_SHARE = 0.8

/**
 * Mongo expression for a user's effective plan from `$plan` and `$planExpiresAt`,
 * the same rule as getEffectivePlan(): a paid plan whose expiry has passed is free.
 */
export function effectivePlanExpr(now: Date) {
  return {
    $cond: [
      {
        $and: [
          { $in: ['$plan', ['gold', 'platinum']] },
          { $or: [{ $eq: [{ $ifNull: ['$planExpiresAt', null] }, null] }, { $gte: ['$planExpiresAt', now] }] },
        ],
      },
      '$plan',
      'free',
    ],
  }
}

/** The smallest saved count that is close to `plan`'s limit; null when there is no limit. */
export function nearLimitFloor(plan: UserPlan): number | null {
  const limit = CHART_SAVE_LIMITS[plan]
  return Number.isFinite(limit) ? Math.ceil(limit * NEAR_LIMIT_SHARE) : null
}

export type PlanUsage = {
  /** Users on this plan with at least one record. */
  users: number
  /** Of those, users who added one in the range. */
  activeUsers: number
  records: number
  newRecords: number
}

export type FeatureUsage = {
  key: UsageFeatureKey
  byPlan: Record<UserPlan, PlanUsage>
  total: PlanUsage
  /** Tracker features only: how many entries are active, completed or abandoned. */
  statuses?: Record<string, number>
  /** Charts only: saved without an account (shared or calculated signed out). */
  anonymous?: number
}

export type NearLimitUser = {
  _id: string
  name?: string
  email?: string
  plan: UserPlan
  limit: number
  charts: number
  milan: number
}

/** Shape of GET /api/admin/usage. */
export type UsageReport = {
  days: number
  /** Users per effective plan, for adoption shares. */
  planUsers: Record<UserPlan, number>
  features: FeatureUsage[]
  nearLimit: NearLimitUser[]
}

export const emptyPlanUsage = (): PlanUsage => ({ users: 0, activeUsers: 0, records: 0, newRecords: 0 })
