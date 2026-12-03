// ─────────────────────────────────────────────────────────────
//  src/lib/readings/handler.ts
//  Shared helpers for /api/readings/* (defineRoute + runReading).
//  Server only (sweph, Redis, Mongo).
//
//  Paid readings are built here instead of in the browser, so the reading
//  code and its Gold text never ship to visitors who have not paid. The
//  browser sends the birth details from chart.meta; the server loads its own
//  chart (Redis cache, else a fresh calculation), shapes and hydrates it the
//  same way the browser does, reads the plan from MongoDB and builds the
//  reading for that plan.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute } from '@/lib/api/defineRoute'
import { RouteError } from '@/lib/api/errors'
import { calculateAndCacheChart, readCachedChart } from '@/lib/chart/chartCache'
import { ChartInputSchema, toChartCacheInput, type ChartInput } from '@/lib/chart/chartInput'
import { getChartCalcQueueDepth } from '@/lib/engine/calculator'
import { shapeChartForPlan } from '@/lib/engine/chartPayload'
import { hydrateCharaDashas } from '@/lib/engine/dasha/hydrateChara'
import type { EngineLang } from '@/lib/engine/lang'
import { logSecurityEvent } from '@/lib/security/events'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { routeSecurityPresets } from '@/lib/security/presets'
import { rateLimitMessages, userLimits } from '@/lib/security/rateLimitPolicy'
import { UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'
import type { ChartOutput, UserPlan } from '@/types/astrology'

/** Thrown from a build function to answer with this status instead of a 500. */
export class ReadingError extends RouteError {}

/** Body every /api/readings/* POST accepts: birth moment, language, topic options. */
export function readingBodySchema<S extends z.ZodType>(optionsSchema: S) {
  return z.object({
    birth: ChartInputSchema,
    lang: z.enum(['en', 'hi']).default('en'),
    options: optionsSchema,
  })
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

type ReadingBody<O> = { birth: ChartInput; lang: EngineLang; options: O }

/**
 * Plan + chart + build for one reading. Call from a defineRoute handler after
 * the body has already been Zod-checked. Throws ReadingError / RouteError for
 * client errors; other failures become defineRoute's plain 500.
 */
export async function runReading<O, R>(
  userId: string | undefined,
  tag: string,
  input: ReadingBody<O>,
  build: (chart: ChartOutput, ctx: ReadingContext<O>) => R | Promise<R>,
): Promise<R> {
  const cacheInput = toChartCacheInput(input.birth)
  if (!cacheInput) throw new ReadingError(400, UNKNOWN_TIMEZONE_MESSAGE)

  const [plan, cached] = await Promise.all([
    userId ? getEffectivePlanForUserId(userId).then((p): UserPlan => p ?? 'free') : Promise.resolve<UserPlan>('free'),
    readCachedChart(cacheInput),
  ])

  // Same load shedding as /api/chart/calculate: anonymous cache misses wait behind nobody.
  if (!cached && !userId && getChartCalcQueueDepth() >= userLimits.chartCalculateAnonMaxQueue) {
    logSecurityEvent('chart_calc_shed', { queueDepth: getChartCalcQueueDepth(), route: tag })
    throw new ReadingError(503, rateLimitMessages.chartCalculate, {}, { 'Retry-After': '5' })
  }

  const base = cached ?? (await calculateAndCacheChart(cacheInput))
  // The browser receives the plan-shaped chart and rebuilds the dropped dasha trees; do the same.
  const chart = hydrateCharaDashas(shapeChartForPlan(base, plan))

  return build(chart, {
    plan,
    lang: input.lang,
    now: new Date(),
    options: input.options,
  })
}

/**
 * One /api/readings/* POST on defineRoute: optional auth, auth-aware rate limit,
 * shared body shape, `{ data }` response. Topic options and the build stay in the route file.
 */
export function defineReadingRoute<S extends z.ZodType, R>(
  tag: string,
  optionsSchema: S,
  build: (chart: ChartOutput, ctx: ReadingContext<z.output<S>>) => R | Promise<R>,
) {
  const bodySchema = readingBodySchema(optionsSchema)
  return defineRoute(
    {
      tag: `readings/${tag}`,
      auth: false,
      security: (userId) => routeSecurityPresets.readings(Boolean(userId)),
      body: bodySchema,
    },
    async ({ userId, body }) => {
      // Zod output always includes `options` (defaults applied); the generic can look optional.
      const input = body as z.output<typeof bodySchema> & { options: z.output<S> }
      return { data: await runReading(userId, tag, input, build) }
    },
  )
}
