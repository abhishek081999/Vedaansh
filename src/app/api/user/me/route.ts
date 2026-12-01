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

    const body = await req.json()
    const allowed = [
      'defaultAyanamsha', 'defaultChartStyle', 'defaultHouseSystem',
      'defaultNodeMode', 'karakaScheme', 'language',
      'showDegrees', 'showNakshatra', 'showKaraka',
    ]

    // Build update object
    const update: Record<string, unknown> = {}
    for (const key of allowed) {
      if (key in body) {
        update[`preferences.${key}`] = body[key]
      }
    }

    // Also allow name update
    if (body.name && typeof body.name === 'string') {
      update['name'] = body.name.trim().slice(0, 100)
    }

    await connectDB()
    const effectivePlan = await getEffectivePlanForUserId(session.user.id)

    // Allow brand updates for Platinum users (DB-backed plan)
    if (effectivePlan === 'platinum') {
      if ('brandName' in body) update['brandName'] = body.brandName?.trim().slice(0, 100) || null
      if ('brandLogo' in body) update['brandLogo'] = body.brandLogo?.trim() || null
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
