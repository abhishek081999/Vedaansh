// ─────────────────────────────────────────────────────────────
//  src/app/api/chart/send-email/route.ts
//  POST /api/chart/send-email
//
//  Sends the Jyotish Master Dossier (HTML attachment) to a client.
//  Tier: Platinum only
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { resolveChartForExport } from '@/lib/chart/resolveChartForExport'
import { generateChartHTML, type Branding } from '@/lib/pdf/chartHtml'
import { sendChartEmail } from '@/lib/email'
import { engineLangFromRequest } from '@/lib/requestLang'
import { getEffectivePlanForUserId, requirePlanGate } from '@/lib/security/planAccess'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import { z } from 'zod'

const SendEmailBodySchema = z.object({
  // The chart body itself is checked by resolveChartForExport below.
  chart: z.looseObject({ meta: z.unknown().optional(), grahas: z.unknown().optional() }).nullish(),
  targetEmail: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() : v),
    z.email('A valid target email is required.').max(254),
  ),
})

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const blockedResponse = await guardRoute(req, routeSecurityPresets.chartSendEmail())
    if (blockedResponse) return blockedResponse

    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const planBlocked = await requirePlanGate(session.user.id, 'platinum')
    if (planBlocked) return planBlocked

    const parsed = SendEmailBodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid request.' },
        { status: 400 }
      )
    }
    const { chart, targetEmail } = parsed.data

    const userId = session?.user?.id
    const effectivePlan = (await getEffectivePlanForUserId(userId!)) ?? 'free'
    const resolvedChart = await resolveChartForExport(
      chart?.meta ? { meta: chart.meta, grahas: chart.grahas } : chart,
      effectivePlan,
    )
    if (!resolvedChart) {
      return NextResponse.json(
        { error: 'Chart data is required.' },
        { status: 400 }
      )
    }
    let branding: Branding | null = null
    let senderName = process.env.NEXT_PUBLIC_APP_NAME || 'Vedaansh'
    let userLanguage: string | undefined

    if (userId) {
      const { User } = await import('@/lib/db/models/User')
      await (await import('@/lib/db/mongodb')).default()
      const user = await User.findById(userId).select('plan brandName brandLogo preferences.language').lean() as {
        plan?: string
        brandName?: string
        brandLogo?: string
        preferences?: { language?: string }
      } | null
      userLanguage = user?.preferences?.language
      
      if (user?.plan === 'platinum') {
        branding = {
          brandName: user.brandName,
          brandLogo: user.brandLogo
        }
        if (user.brandName) {
            senderName = user.brandName
        }
      }
    }

    const lang = engineLangFromRequest(req, userLanguage)

    // 1. Generate the HTML dossier (gochar chapter is Node-only / sweph)
    const { buildGocharChapterHtml } = await import('@/lib/pdf/gocharChapter')
    const { buildRashiChapterHtml } = await import('@/lib/pdf/rashiChapter')
    const { buildLalKitabChapterHtml } = await import('@/lib/pdf/lalKitabHtml')
    const htmlContent = generateChartHTML(resolvedChart, branding, {
      gocharChapterHtml: buildGocharChapterHtml(resolvedChart, lang),
      rashiChapterHtml: buildRashiChapterHtml(resolvedChart, lang),
      lalKitabChapterHtml: buildLalKitabChapterHtml(resolvedChart, lang),
    }, lang)

    // 2. Send the email
    const result = await sendChartEmail(targetEmail, resolvedChart.meta.name, htmlContent, senderName, lang)

    if (result.success) {
      return NextResponse.json({ success: true, message: 'Chart emailed successfully.' })
    } else {
      console.error('[send-email] Resend error:', result.error)
      return NextResponse.json({ success: false, error: 'Failed to send email.' }, { status: 500 })
    }

  } catch (err) {
    console.error('[send-email] Fatal error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error.' }, { status: 500 })
  }
}
