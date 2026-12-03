// ─────────────────────────────────────────────────────────────
//  src/lib/readings/handler.ts
//  Shared POST handler for /api/readings/*. Server only (sweph, Redis, Mongo).
//
//  Paid readings are built here instead of in the browser, so the reading
//  code and its Gold text never ship to visitors who have not paid. The
//  browser sends the birth details from chart.meta; the server loads its own
//  chart (Redis cache, else a fresh calculation), shapes and hydrates it the
//  same way the browser does, reads the plan from MongoDB and builds the
//  reading for that plan.
// ─────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server'
import { z } from 'zod'
import { calculateAndCacheChart, readCachedChart } from '@/lib/chart/chartCache'
import { ChartInputSchema, toChartCacheInput, type ChartInput } from '@/lib/chart/chartInput'
import { getChartCalcQueueDepth } from '@/lib/engine/calculator'
import { shapeChartForPlan } from '@/lib/engine/chartPayload'
import { hydrateCharaDashas } from '@/lib/engine/dasha/hydrateChara'
import type { EngineLang } from '@/lib/engine/lang'
import { logSecurityEvent } from '@/lib/security/events'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { rateLimitMessages, userLimits } from '@/lib/security/rateLimitPolicy'
import { UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'
import type { ChartOutput, UserPlan } from '@/types/astrology'

/** Throw from a build function to answer with this status instead of a 500. */
export class ReadingError extends Error {
  constructor(readonly status: number, message: string, readonly extra: Record<string, unknown> = {}) {
    super(message)
  }
}

/** Server copy of a chart for these birth details: Redis cache, else a fresh calculation. Shaped and hydrated like the browser's. */
export async function loadReadingChart(birth: ChartInput, plan: UserPlan): Promise<ChartOutput> {
  const cacheInput = toChartCacheInput(birth)
  if (!cacheInput) throw new ReadingError(400, UNKNOWN_TIMEZONE_MESSAGE)
  const base = (await readCachedChart(cacheInput)) ?? (await calculateAndCacheChart(cacheInput))
  return hydrateCharaDashas(shapeChartForPlan(base, plan))
}

export interface ReadingContext<O> {
  plan: UserPlan
  lang: EngineLang
  now: Date
  options: O
}

/**
 * Handles one reading request after the route's own guardRoute call:
 * body → plan + chart → build → JSON. `userId` is the signed-in user, if any.
 */
export async function handleReadingRequest<S extends z.ZodType, R>(
  req: Request,
  userId: string | undefined,
  tag: string,
  optionsSchema: S,
  build: (chart: ChartOutput, ctx: ReadingContext<z.output<S>>) => R | Promise<R>,
): Promise<NextResponse> {
  try {
    const body = await req.json().catch(() => null)
    const parsed = z
      .object({
        birth: ChartInputSchema,
        lang: z.enum(['en', 'hi']).default('en'),
        options: optionsSchema,
      })
      .safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: parsed.error.issues },
        { status: 400 },
      )
    }

    const cacheInput = toChartCacheInput(parsed.data.birth)
    if (!cacheInput) {
      return NextResponse.json({ success: false, error: UNKNOWN_TIMEZONE_MESSAGE }, { status: 400 })
    }

    const [plan, cached] = await Promise.all([
      userId ? getEffectivePlanForUserId(userId).then((p): UserPlan => p ?? 'free') : Promise.resolve<UserPlan>('free'),
      readCachedChart(cacheInput),
    ])

    // Same load shedding as /api/chart/calculate: anonymous cache misses wait behind nobody.
    if (!cached && !userId && getChartCalcQueueDepth() >= userLimits.chartCalculateAnonMaxQueue) {
      logSecurityEvent('chart_calc_shed', { queueDepth: getChartCalcQueueDepth(), route: tag })
      return NextResponse.json(
        { success: false, error: rateLimitMessages.chartCalculate },
        { status: 503, headers: { 'Retry-After': '5' } },
      )
    }

    const base = cached ?? (await calculateAndCacheChart(cacheInput))
    // The browser receives the plan-shaped chart and rebuilds the dropped dasha trees; do the same.
    const chart = hydrateCharaDashas(shapeChartForPlan(base, plan))

    const data = await build(chart, {
      plan,
      lang: parsed.data.lang,
      now: new Date(),
      options: (parsed.data as { options: z.output<S> }).options,
    })
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (err) {
    if (err instanceof ReadingError) {
      return NextResponse.json({ success: false, error: err.message, ...err.extra }, { status: err.status })
    }
    console.error(`[readings/${tag}]`, err)
    return NextResponse.json(
      { success: false, error: 'Reading could not be prepared. Please try again.' },
      { status: 500 },
    )
  }
}
