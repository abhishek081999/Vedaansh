// ─────────────────────────────────────────────────────────────
//  src/lib/services/chartCompute.ts
//  Chart calculation and sky helpers (no saved-library CRUD).
//  Routes: /api/chart/{calculate,public,relocate,astrocartography,
//          acg-transits,varshaphal}
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { calculateAndCacheChart, readCachedChart } from '@/lib/chart/chartCache'
import { ChartInputSchema, toChartCacheInput } from '@/lib/chart/chartInput'
import connectDB from '@/lib/db/mongodb'
import { Chart } from '@/lib/db/models/Chart'
import { User } from '@/lib/db/models/User'
import { acgTransitWindows, calculateACG } from '@/lib/engine/astrocartography'
import { calculateChart, getChartCalcQueueDepth } from '@/lib/engine/calculator'
import { shapeChartForPlan } from '@/lib/engine/chartPayload'
import { getAscendant } from '@/lib/engine/ephemeris'
import { getMunthaRashi, getTajikaYogas } from '@/lib/engine/tajika'
import { findSolarReturnJD, jdToDate } from '@/lib/engine/varshaphal'
import { logSecurityEvent } from '@/lib/security/events'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { rateLimitMessages, userLimits } from '@/lib/security/rateLimitPolicy'
import { relocateBodySchema } from '@/lib/security/validation'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'
import { DEFAULT_AYANAMSHA, type ChartSettings, type Rashi, type UserPlan } from '@/types/astrology'

export { ChartInputSchema, relocateBodySchema }

export const PublicChartQuerySchema = z.object({
  slug: z.string().min(1, 'Missing slug'),
})

export const AstrocartographyQuerySchema = z.object({
  // Swiss Ephemeris covers roughly 5400 BCE – 5400 CE.
  jd: z.coerce.number().min(-251_000).max(3_700_000),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  /** Natal JD: draws transiting positions in the natal frame (cyclocartography). */
  frameJd: z.coerce.number().min(-251_000).max(3_700_000).optional(),
  stars: z.enum(['0', '1']).optional(),
})

export const AcgTransitsQuerySchema = z.object({
  natalJd: z.coerce.number().min(-251_000).max(3_700_000),
  lat: z.coerce.number().min(-80).max(80),
  lng: z.coerce.number().min(-180).max(180),
  years: z.coerce.number().int().min(1).max(10).default(3),
})

export const VarshaphalSchema = z.object({
  natalSunSidereal: z.number(),
  returnYear:       z.number().int().min(1900).max(2100),
  latitude:         z.number().min(-90).max(90),
  longitude:        z.number().min(-180).max(180),
  timezone:         z.string().refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE),
  birthPlace:       z.string(),
  settings:         z.record(z.string(), z.unknown()),
  natalName:        z.string().optional(),
  gender:           z.enum(['male', 'female', 'other']).default('male'),
  // Optional Tajika age inputs (accepted outside the strict calc fields historically).
  birthDate:        z.string().optional(),
  natalAscRashi:    z.number().int().min(1).max(12).optional(),
})

/** Natal (or KP horary) chart for a birth moment; Redis-cached Platinum payload, shaped per plan. */
export async function calculateChartForViewer(
  userId: string | undefined,
  input: z.output<typeof ChartInputSchema>,
) {
  const cacheInput = toChartCacheInput(input)
  if (!cacheInput) throw new RouteError(400, UNKNOWN_TIMEZONE_MESSAGE)

  const [plan, cached] = await Promise.all([
    userId
      ? getEffectivePlanForUserId(userId).then((p): UserPlan => p ?? 'free')
      : Promise.resolve<UserPlan>('free'),
    readCachedChart(cacheInput),
  ])

  if (cached) {
    return { data: shapeChartForPlan(cached, plan), fromCache: true }
  }

  // Load shedding: calcs run one at a time, so an anonymous flood would make
  // signed-in users wait behind it. Turn anonymous cache misses away once a
  // backlog has built up; signed-in users still queue.
  if (!userId && getChartCalcQueueDepth() >= userLimits.chartCalculateAnonMaxQueue) {
    logSecurityEvent('chart_calc_shed', { queueDepth: getChartCalcQueueDepth() })
    throw new RouteError(503, rateLimitMessages.chartCalculate, {}, { 'Retry-After': '5' })
  }

  const chartData = await calculateAndCacheChart(cacheInput)
  return { data: shapeChartForPlan(chartData, plan), fromCache: false }
}

/** Public share page: metadata + Platinum owner branding, view counter bumped. */
export async function getPublicChart(slug: string) {
  await connectDB()
  const chart = await Chart.findOneAndUpdate(
    { slug, isPublic: true },
    { $inc: { views: 1 }, $set: { lastViewedAt: new Date() } },
    { returnDocument: 'after' },
  )
    .select('userId name birthDate birthTime birthPlace latitude longitude timezone settings slug views lastViewedAt createdAt')
    .lean<{ userId?: unknown; [key: string]: unknown }>()

  if (!chart) throw new RouteError(404, 'Chart not found or not public')

  const owner = await User.findById(chart.userId).select('plan brandName brandLogo')
    .lean<{ plan?: string; brandName?: string | null; brandLogo?: string | null }>()

  const branding = owner?.plan === 'platinum' ? {
    brandName: owner.brandName,
    brandLogo: owner.brandLogo,
  } : null

  return { chart, branding }
}

/** House cusps / Asc for a new place at the same JD (tropical; client subtracts ayanamsha). */
export function relocateChart(input: z.output<typeof relocateBodySchema>) {
  const houseData = getAscendant(input.jd, input.lat, input.lng, 'W')
  return {
    relocatedAsc: houseData.ascendant,
    relocatedMc: houseData.mc,
    relocatedCusps: houseData.cusps,
  }
}

export function getAstrocartography(input: z.output<typeof AstrocartographyQuerySchema>) {
  const result = calculateACG(input.jd, input.lat, input.lng, {
    frameJd: input.frameJd,
    stars: input.stars === '1',
  })
  if (result.lines.length === 0) {
    throw new RouteError(500, 'Planet calculation returned no results.')
  }
  return { lines: result.lines, parans: result.parans, starParans: result.starParans ?? [] }
}

export function getAcgTransitWindows(input: z.output<typeof AcgTransitsQuerySchema>) {
  const fromJd = Math.floor(Date.now() / 86400000 + 2440587.5)
  const windows = acgTransitWindows(input.natalJd, input.lat, input.lng, fromJd, Math.round(input.years * 365.25))
  return { windows }
}

/** Solar return chart for a year, with Tajika muntha / yogas attached. */
export async function buildVarshaphal(input: z.output<typeof VarshaphalSchema>) {
  const ayanamsha = typeof input.settings.ayanamsha === 'string' ? input.settings.ayanamsha : DEFAULT_AYANAMSHA
  const returnJD = findSolarReturnJD(input.natalSunSidereal, input.returnYear, ayanamsha)
  const returnDate = jdToDate(returnJD)

  const year  = returnDate.getUTCFullYear()
  const month = String(returnDate.getUTCMonth() + 1).padStart(2, '0')
  const day   = String(returnDate.getUTCDate()).padStart(2, '0')
  const hour  = String(returnDate.getUTCHours()).padStart(2, '0')
  const min   = String(returnDate.getUTCMinutes()).padStart(2, '0')
  const sec   = String(returnDate.getUTCSeconds()).padStart(2, '0')
  const dateStr = `${year}-${month}-${day}`
  const timeStr = `${hour}:${min}:${sec}`

  const chart = await calculateChart(
    {
      name:       `${input.natalName ?? 'Chart'} — Varshaphal ${input.returnYear}`,
      birthDate:  dateStr,
      birthTime:  timeStr,
      utcDate:    dateStr,
      utcTime:    timeStr,
      birthPlace: input.birthPlace,
      latitude:   input.latitude,
      longitude:  input.longitude,
      timezone:   'UTC',
      gender:     input.gender,
      settings:   input.settings as unknown as ChartSettings,
    },
    'platinum',
  )

  const birthYear = parseInt(input.birthDate?.slice(0, 4) || '1990', 10)
  const completedAge = input.returnYear - birthYear
  const natalAscRashi = (input.natalAscRashi || 1) as Rashi
  const munthaRashi = getMunthaRashi(natalAscRashi, completedAge)
  const tajikaYogas = getTajikaYogas(chart.grahas, chart.lagnas.ascRashi)

  chart.varshaphal = {
    returnYear: input.returnYear,
    munthaRashi,
    completedAge,
    tajikaYogas,
  }

  return { chart, meta: chart.varshaphal }
}
