// ─────────────────────────────────────────────────────────────
//  src/app/api/chart/calculate/route.ts
//  POST /api/chart/calculate
//  Natal (or KP horary) chart for a birth moment and place.
//
//  Cached per moment + place + settings in Redis (see lib/chart/chartCache).
//  The cache holds the Platinum chart; shapeChartForPlan() cuts it down per
//  viewer. Jaimini / Kalachakra dasha trees are rebuilt in the browser.
// ─────────────────────────────────────────────────────────────

import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/auth'
import { getChartCalcQueueDepth } from '@/lib/engine/calculator'
import { shapeChartForPlan } from '@/lib/engine/chartPayload'
import { calculateAndCacheChart, localToUTC, readCachedChart } from '@/lib/chart/chartCache'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import { logSecurityEvent } from '@/lib/security/events'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { rateLimitMessages, userLimits } from '@/lib/security/rateLimitPolicy'
import type { ChartSettings, UserPlan } from '@/types/astrology'

// Force Node.js runtime — sweph is a native C addon, incompatible with Edge
export const runtime = 'nodejs'

// ── Input schema ──────────────────────────────────────────────

const SettingsSchema = z.object({
  ayanamsha:    z.enum(['lahiri','true_chitra','true_revati','true_pushya','raman','usha_shashi','yukteshwar','krishnamurti','lahiri_vp285']).default(DEFAULT_AYANAMSHA),
  houseSystem:  z.enum(['whole_sign','placidus','equal','bhava_chalita']).default('whole_sign'),
  nodeMode:     z.enum(['mean','true']).default('true'),
  karakaScheme: z.union([z.literal(7), z.literal(8)]).default(7),
  gulikaMode:   z.enum(['begin','middle','end','phaladipika']).default('phaladipika'),
  chartStyle:   z.enum(['south','north','circle','bhava','bhava_chalita','sarvatobhadra']).default('south'),
  showDegrees:  z.boolean().default(true),
  showNakshatra:z.boolean().default(false),
  showKaraka:   z.boolean().default(false),
  showRetro:    z.boolean().default(true),
})

const DEFAULT_CHART_SETTINGS = {
  ayanamsha: DEFAULT_AYANAMSHA,
  houseSystem: 'whole_sign',
  nodeMode: 'true',
  karakaScheme: 7,
  gulikaMode: 'phaladipika',
  chartStyle: 'south',
  showDegrees: true,
  showNakshatra: false,
  showKaraka: false,
  showRetro: true,
} as const

const ChartInputSchema = z.object({
  name:      z.string().min(1, 'Name is required').max(100),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
  birthTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Format: HH:MM or HH:MM:SS'),
  birthPlace:z.string().min(1, 'Birth place is required').max(200),
  latitude:  z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  // IANA e.g. 'Asia/Kolkata'. A misspelt zone used to be read as UTC, shifting the chart by hours.
  timezone:  z.string().min(1, 'Timezone is required').refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE),
  gender:    z.enum(['male', 'female', 'other']).default('male'),
  settings:  SettingsSchema.default(DEFAULT_CHART_SETTINGS),
  prashnaNumber: z.number().min(1).max(249).optional(),
})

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

    const utc = localToUTC(input.birthDate, input.birthTime, input.timezone)
    if (!utc) {
      return NextResponse.json({ success: false, error: UNKNOWN_TIMEZONE_MESSAGE }, { status: 400 })
    }

    const cacheInput = {
      name:       input.name,
      birthDate:  input.birthDate,
      birthTime:  input.birthTime,
      utcDate:    utc.utcDate,
      utcTime:    utc.utcTime,
      birthPlace: input.birthPlace,
      latitude:   input.latitude,
      longitude:  input.longitude,
      timezone:   input.timezone,
      gender:     input.gender,
      settings:   input.settings as ChartSettings,
      prashnaNumber: input.prashnaNumber,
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
