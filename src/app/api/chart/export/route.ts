// ─────────────────────────────────────────────────────────────
//  src/app/api/chart/export/route.ts
//  GET /api/chart/export
//
//  Accepts chart meta (birth details) as POST body and returns
//  a print-ready HTML document. Recalculates server-side.
//
//  Tier: Gold+ (gated in middleware + checked here)
//  Usage: open in new tab → browser prints to PDF
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { resolveChartForExport } from '@/lib/chart/resolveChartForExport'
import { generateChartHTML, type Branding } from '@/lib/pdf/chartHtml'
import { engineLangFromRequest } from '@/lib/requestLang'
import { getEffectivePlanForUserId, requirePlanGate } from '@/lib/security/planAccess'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const blocked = await guardRoute(req, routeSecurityPresets.chartHeavy())
    if (blocked) return blocked

    // ── Auth check ────────────────────────────────────────────
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const planBlocked = await requirePlanGate(session.user.id, 'gold')
    if (planBlocked) return planBlocked

    // ── Parse body (slim meta preferred; legacy full ChartOutput still accepted) ──
    const body = await req.json().catch(() => null)
    const userId = session.user.id
    const effectivePlan = (await getEffectivePlanForUserId(userId)) ?? 'free'
    const chart = await resolveChartForExport(body, effectivePlan)
    if (!chart) {
      return NextResponse.json(
        { error: 'Invalid chart data.' },
        { status: 400 },
      )
    }

    // ── Fetch branding (Platinum) and the account language ──
    const { User } = await import('@/lib/db/models/User')
    await (await import('@/lib/db/mongodb')).default()
    const user = await User.findById(userId).select('brandName brandLogo preferences.language').lean() as {
      brandName?: string
      brandLogo?: string
      preferences?: { language?: string }
    } | null
    const lang = engineLangFromRequest(req, user?.preferences?.language)
    let branding: Branding | null = null
    if (effectivePlan === 'platinum') {
      branding = {
        brandName: user?.brandName,
        brandLogo: user?.brandLogo,
      }
    }

    // ── Generate HTML (gochar chapter loaded only on Node — keeps client bundles free of sweph) ──
    const { buildGocharChapterHtml } = await import('@/lib/pdf/gocharChapter')
    const { buildRashiChapterHtml } = await import('@/lib/pdf/rashiChapter')
    const { buildLalKitabChapterHtml } = await import('@/lib/pdf/lalKitabHtml')
    const html = generateChartHTML(chart, branding, {
      gocharChapterHtml: buildGocharChapterHtml(chart, lang),
      rashiChapterHtml: buildRashiChapterHtml(chart, lang),
      lalKitabChapterHtml: buildLalKitabChapterHtml(chart, lang),
    }, lang)

    // ── Return as HTML document ───────────────────────────────
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        // Hint filename for when user saves from print dialog
        'Content-Disposition': `inline; filename="${encodeURIComponent(chart.meta.name)}-jyotish.html"`,
      },
    })
  } catch (err) {
    console.error('[chart/export] Error:', err)
    return NextResponse.json(
      { error: 'Export failed. Please try again.' },
      { status: 500 },
    )
  }
}
