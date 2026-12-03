// ─────────────────────────────────────────────────────────────
//  Effective plan from MongoDB (not the JWT). Used by defineRoute
//  plan gates and account surfaces.
// ─────────────────────────────────────────────────────────────

import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { getEffectivePlan } from '@/lib/subscription/entitlements'
import type { UserPlan } from '@/types/astrology'

export async function getEffectivePlanForUserId(userId: string): Promise<UserPlan | null> {
  await connectDB()
  const user = await User.findById(userId).select('plan planExpiresAt').lean() as {
    plan?: string
    planExpiresAt?: Date | null
  } | null
  if (!user) return null
  return getEffectivePlan(user.plan, user.planExpiresAt)
}
