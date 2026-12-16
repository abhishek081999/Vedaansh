import { NextResponse } from 'next/server'
import { getEffectivePlanForUserId } from '@/lib/services/userPlan'
import type { UserPlan } from '@/types/astrology'

export type PlanGate = 'gold' | 'platinum'

export { getEffectivePlanForUserId }

export function planMeetsGate(plan: UserPlan, gate: PlanGate): boolean {
  if (gate === 'gold') return plan === 'gold' || plan === 'platinum'
  return plan === 'platinum'
}

/** Teaser routes: true when the MongoDB plan is Free (or unknown), so the route sends the preview. */
export async function isFreePlan(userId: string): Promise<boolean> {
  return ((await getEffectivePlanForUserId(userId)) ?? 'free') === 'free'
}

export function planGateJsonResponse(gate: PlanGate): NextResponse {
  const isGold = gate === 'gold'
  return NextResponse.json(
    {
      success: false,
      error: isGold
        ? 'This feature requires Gold or Platinum plan'
        : 'This feature requires Platinum plan',
      upgradeRequired: true,
      upgradeUrl: isGold ? '/pricing?plan=gold' : '/pricing?plan=platinum',
    },
    { status: 403 },
  )
}

/**
 * Reads plan from MongoDB (not JWT) and returns 403 when the gate is not met.
 */
export async function requirePlanGate(userId: string, gate: PlanGate): Promise<NextResponse | null> {
  const plan = await getEffectivePlanForUserId(userId)
  if (!plan || !planMeetsGate(plan, gate)) {
    return planGateJsonResponse(gate)
  }
  return null
}
