// ─────────────────────────────────────────────────────────────
//  src/app/api/user/me/route.ts
//  Returns current user profile + personal birth chart
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { Chart } from '@/lib/db/models/Chart'
import { getEffectivePlanForUserId } from '@/lib/security/planAccess'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import { z } from 'zod'
import { brandLogoSchema } from '@/lib/security/validation'
import { LOCALES } from '@/i18n/config'
import {
  AYANAMSHA_NAMES,
  HOUSE_SYSTEM_NAMES,
  type AyanamshaMode,
  type HouseSystem,
} from '@/types/astrology'

const AYANAMSHA_MODES = Object.keys(AYANAMSHA_NAMES) as [AyanamshaMode, ...AyanamshaMode[]]
const HOUSE_SYSTEMS = Object.keys(HOUSE_SYSTEM_NAMES) as [HouseSystem, ...HouseSystem[]]

/** An unknown preference value is dropped (not written), so one stale value can't block the save. */
const pref = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined)

const trimmed = (value: unknown) => (typeof value === 'string' ? value.trim() : value)

const PreferencesPatchSchema = z.object({
  defaultAyanamsha:   pref(z.enum(AYANAMSHA_MODES)),
  defaultChartStyle:  pref(z.enum(['south', 'north', 'circle', 'sarvatobhadra'])),
  defaultHouseSystem: pref(z.enum(HOUSE_SYSTEMS)),
  defaultNodeMode:    pref(z.enum(['mean', 'true'])),
  karakaScheme:       pref(z.union([z.literal(7), z.literal(8)])),
  // Only locales the app ships (en, hi); the model type still lists sa/ru, which nothing renders.
  language:           pref(z.enum(LOCALES)),
  showDegrees:        pref(z.boolean()),
  showNakshatra:      pref(z.boolean()),
  showKaraka:         pref(z.boolean()),
})

const PREFERENCE_KEYS = Object.keys(PreferencesPatchSchema.shape) as (keyof typeof PreferencesPatchSchema.shape)[]

const UserPatchSchema = PreferencesPatchSchema.extend({
  name:      z.preprocess(trimmed, z.string().transform((v) => v.slice(0, 100)).optional().catch(undefined)),
  brandName: z.preprocess(trimmed, z.string().transform((v) => v.slice(0, 100)).nullable().optional()),
  // Checked only for Platinum (the only plan that writes it) — see brandLogoSchema.
  brandLogo: z.unknown().optional(),
})

export async function GET(req: NextRequest) {
  try {
    const blocked = await guardRoute(req, routeSecurityPresets.userRead())
    if (blocked) return blocked

    // Parallelize session check and DB connection
    const [session] = await Promise.all([
      auth(),
      connectDB()
    ])

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const userDoc = await User.findById(session.user.id).select('+passwordHash').lean() as {
      passwordHash?: string | null
      [key: string]: unknown
    } | null

    if (!userDoc) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    const hasPassword = Boolean(userDoc.passwordHash)
    const { passwordHash: _omit, ...user } = userDoc

    type PersonalChartDoc = {
      _id?: { toString(): string }
      name?: string; birthDate?: string; birthTime?: string; birthPlace?: string
      latitude?: number; longitude?: number; timezone?: string
      settings?: unknown; tags?: unknown
    }
    const personalChart = user.defaultChartId
      ? await Chart.findById(user.defaultChartId).lean<PersonalChartDoc>()
      : await Chart.findOne({ userId: session.user.id, isPersonal: true }).lean<PersonalChartDoc>()

    return NextResponse.json({
      success: true,
      user,
      hasPassword,
      personalChart: personalChart ? {
        chartId:    personalChart._id?.toString(),
        name:       personalChart.name,
        birthDate:  personalChart.birthDate,
        birthTime:  personalChart.birthTime,
        birthPlace: personalChart.birthPlace,
        latitude:   personalChart.latitude,
        longitude:  personalChart.longitude,
        timezone:   personalChart.timezone,
        settings:   personalChart.settings,
        tags:       Array.isArray(personalChart.tags) ? personalChart.tags : [],
      } : null,
    })

  } catch (err) {
    console.error('[user/me] error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// ── PATCH — update preferences ────────────────────────────────
export async function PATCH(req: NextRequest) {
  try {
    const blocked = await guardRoute(req, routeSecurityPresets.userWrite())
    if (blocked) return blocked

    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const parsed = UserPatchSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 },
      )
    }
    const body = parsed.data

    // Build update object
    const update: Record<string, unknown> = {}
    for (const key of PREFERENCE_KEYS) {
      if (body[key] !== undefined) update[`preferences.${key}`] = body[key]
    }

    if (body.name) update['name'] = body.name

    await connectDB()
    const effectivePlan = await getEffectivePlanForUserId(session.user.id)

    // Allow brand updates for Platinum users (DB-backed plan)
    if (effectivePlan === 'platinum') {
      if (body.brandName !== undefined) update['brandName'] = body.brandName || null
      if (body.brandLogo !== undefined) {
        const logo = brandLogoSchema.safeParse(body.brandLogo)
        if (!logo.success) {
          return NextResponse.json(
            { success: false, error: logo.error.issues[0]?.message ?? 'Invalid logo link', code: 'invalid_logo' },
            { status: 400 },
          )
        }
        update['brandLogo'] = logo.data || null
      }
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ success: false, error: 'No valid fields to update' }, { status: 400 })
    }

    await User.findByIdAndUpdate(session.user.id, { $set: update })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[user/me PATCH]', err)
    return NextResponse.json({ success: false, error: 'Update failed' }, { status: 500 })
  }
}
