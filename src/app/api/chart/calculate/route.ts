// ─────────────────────────────────────────────────────────────
//  src/app/api/chart/calculate/route.ts
//  POST /api/chart/calculate
//  Natal (or KP horary) chart for a birth moment and place.
//
//  Cached per moment + place + settings in Redis (see lib/chart/chartCache).
//  The cache holds the Platinum chart; shapeChartForPlan() cuts it down per
//  viewer. Jaimini / Kalachakra dasha trees are rebuilt in the browser.
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getChartCalcQueueDepth } from '@/lib/engine/calculator'
import { shapeChartForPlan } from '@/lib/engine/chartPayload'
import { calculateAndCacheChart, readCachedChart } from '@/lib/chart/chartCache'
import { ChartInputSchema, toChartCacheInput } from '@/lib/chart/chartInput'
import { UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import { logSecurityEvent } from '@/lib/security/events'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { rateLimitMessages, userLimits } from '@/lib/security/rateLimitPolicy'
import type { UserPlan } from '@/types/astrology'

// Force Node.js runtime — sweph is a native C addon, incompatible with Edge
export const runtime = 'nodejs'

// ── Handler ───────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    const isAuthenticated = Boolean(session?.user?.id)

    // 0. Security & Rate Limiting (stricter for anonymous IPs)
    const securityBlocked = await guardRoute(
      req,
      routeSecurityPresets.chartCalculate(isAuthenticated),
      { userId: isAuthenticated ? session?.user?.id : undefined },
    )
    if (securityBlocked) return securityBlocked

    const body = await req.json().catch(() => null)
    if (!body) {
      return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 })
    }

    const result = ChartInputSchema.safeParse(body)
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: result.error.issues },
        { status: 400 },
      )
    }
    const input = result.data

    const cacheInput = toChartCacheInput(input)
    if (!cacheInput) {
      return NextResponse.json({ success: false, error: UNKNOWN_TIMEZONE_MESSAGE }, { status: 400 })
    }

    const [plan, cached] = await Promise.all([
      session?.user?.id
        ? getEffectivePlanForUserId(session.user.id).then((p): UserPlan => p ?? 'free')
        : Promise.resolve<UserPlan>('free'),
      readCachedChart(cacheInput),
    ])

    if (cached) {
      return NextResponse.json({ success: true, data: shapeChartForPlan(cached, plan), fromCache: true })
    }

    // Load shedding: calcs run one at a time, so an anonymous flood would make
    // signed-in users wait behind it. Turn anonymous cache misses away once a
    // backlog has built up; signed-in users still queue.
    if (!isAuthenticated && getChartCalcQueueDepth() >= userLimits.chartCalculateAnonMaxQueue) {
      logSecurityEvent('chart_calc_shed', { queueDepth: getChartCalcQueueDepth() })
      return NextResponse.json(
        { success: false, error: rateLimitMessages.chartCalculate },
        { status: 503, headers: { 'Retry-After': '5' } },
      )
    }

    const chartData = await calculateAndCacheChart(cacheInput)

    return NextResponse.json({
      success: true,
      data: shapeChartForPlan(chartData, plan),
      fromCache: false,
    })

  } catch (err) {
    console.error('[chart/calculate] Unhandled error:', err)
    return NextResponse.json(
      { success: false, error: 'Calculation failed. Please try again.' },
      { status: 500 },
    )
  }
}
