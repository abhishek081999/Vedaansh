// ─────────────────────────────────────────────────────────────
//  GET /api/chart/list
//  Returns saved charts for the current user (most recent first)
//  Supports ?page=1&limit=20
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import connectDB from '@/lib/db/mongodb'
import { Chart } from '@/lib/db/models/Chart'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import { z } from 'zod'

const ChartListQuerySchema = z.object({
  page:  z.coerce.number().int().min(1).max(10_000).default(1),
  // Larger requests (e.g. SavedChartSelector asks for 100) are capped, not rejected.
  limit: z.coerce.number().int().min(1).default(20).transform((n) => Math.min(50, n)),
})

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const blocked = await guardRoute(req, routeSecurityPresets.chartRead())
    if (blocked) return blocked

    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 })
    }

    const { searchParams } = req.nextUrl
    const paging = ChartListQuerySchema.safeParse({
      page:  searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    })
    if (!paging.success) {
      return NextResponse.json({ success: false, error: 'Invalid page or limit' }, { status: 400 })
    }
    const { page, limit } = paging.data
    const skip  = (page - 1) * limit

    await connectDB()

    const [charts, total] = await Promise.all([
      Chart.find({ userId: session.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('name birthDate birthTime birthPlace latitude longitude timezone gender settings isPublic isPersonal slug views lastViewedAt tags createdAt')
        .lean(),
      Chart.countDocuments({ userId: session.user.id }),
    ])

    return NextResponse.json({
      success: true,
      charts: charts.map((c) => ({
        ...c,
        tags: Array.isArray(c.tags) ? c.tags : [],
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (err) {
    console.error('[chart/list]', err)
    return NextResponse.json({ success: false, error: 'Failed to fetch charts' }, { status: 500 })
  }
}