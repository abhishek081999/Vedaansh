// ─────────────────────────────────────────────────────────────
//  src/app/api/chart/bulk-export/route.ts
//  POST /api/chart/bulk-export
//
//  Receives an array of chart IDs, recalculates them,
//  generates HTML dossiers, and returns a .zip archive.
//
//  Tier: Platinum Only
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import connectDB from '@/lib/db/mongodb'
import { Chart } from '@/lib/db/models/Chart'
import { User } from '@/lib/db/models/User'
import { calculateChart } from '@/lib/engine/calculator'
import { generateChartHTML, type Branding } from '@/lib/pdf/chartHtml'
import { engineLangFromRequest } from '@/lib/requestLang'
import JSZip from 'jszip'
import { requirePlanGate } from '@/lib/security/planAccess'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import type { ChartSettings, UserPlan } from '@/types/astrology'
import { z } from 'zod'
import { objectIdSchema } from '@/lib/security/validation'

const BulkExportBodySchema = z.object({
  chartIds: z.array(objectIdSchema).min(1, 'No chart IDs provided.').max(50, 'Maximum 50 charts per bulk export.'),
})

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const blocked = await guardRoute(req, routeSecurityPresets.chartHeavy())
    if (blocked) return blocked

    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const planBlocked = await requirePlanGate(session.user.id, 'platinum')
    if (planBlocked) return planBlocked

    const parsed = BulkExportBodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid chart IDs.' }, { status: 400 })
    }
    const { chartIds } = parsed.data

    await connectDB()
    const userId = session?.user?.id
    
    // 1. Fetch user branding
    const user = await User.findById(userId).select('brandName brandLogo preferences.language').lean() as {
      brandName?: string
      brandLogo?: string
      preferences?: { language?: string }
    } | null
    const lang = engineLangFromRequest(req, user?.preferences?.language)
    const branding: Branding = {
      brandName: user?.brandName,
      brandLogo: user?.brandLogo
    }

    // 2. Fetch all charts from DB
    const savedCharts = await Chart.find({
      _id: { $in: chartIds },
      userId
    }).lean()

    if (savedCharts.length === 0) {
      return NextResponse.json({ error: 'No charts found.' }, { status: 404 })
    }

    // 3. Generate dossiers and add to ZIP
    const zip = new JSZip()
    const folder = zip.folder('Jyotish_Dossiers')

    // Helper for local-to-UTC (simplified version of the logic in calculate/route.ts)
    const { fromZonedTime } = await import('date-fns-tz')
    const localToUTC = (date: string, time: string, tz: string) => {
      const safeTime = /^\d{2}:\d{2}:\d{2}$/.test(time) ? time : `${time}:00`
      const localDT  = `${date}T${safeTime}`
      const utcDate = fromZonedTime(localDT, tz)
      return { 
        utcDate: utcDate.toISOString().slice(0, 10), 
        utcTime: utcDate.toISOString().slice(11, 19) 
      }
    }

    // Process in small batches to avoid overwhelming the engine or memory
    const batchSize = 2; // Reduced from 5 to avoid OOM on Render free tier
    for (let i = 0; i < savedCharts.length; i += batchSize) {
      const batch = savedCharts.slice(i, i + batchSize)
      await Promise.all(batch.map(async (sc) => {
        try {
          const { utcDate, utcTime } = localToUTC(sc.birthDate, sc.birthTime, sc.timezone)
          
          // Recalculate full chart output
          const chartData = await calculateChart({
            name:       sc.name,
            birthDate:  sc.birthDate,
            birthTime:  sc.birthTime,
            utcDate,
            utcTime,
            birthPlace: sc.birthPlace,
            latitude:   sc.latitude,
            longitude:  sc.longitude,
            timezone:   sc.timezone,
            gender:     sc.gender === 'female' || sc.gender === 'other' ? sc.gender : 'male',
            settings:   (sc.settings || {}) as ChartSettings,
          }, 'platinum', { dashaDepth: 4 })

          // Generate HTML dossier (gochar chapter is Node-only / sweph)
          const { buildGocharChapterHtml } = await import('@/lib/pdf/gocharChapter')
          const { buildRashiChapterHtml } = await import('@/lib/pdf/rashiChapter')
          const { buildLalKitabChapterHtml } = await import('@/lib/pdf/lalKitabHtml')
          const html = generateChartHTML(chartData, branding, {
            gocharChapterHtml: buildGocharChapterHtml(chartData, lang),
            rashiChapterHtml: buildRashiChapterHtml(chartData, lang),
            lalKitabChapterHtml: buildLalKitabChapterHtml(chartData, lang),
          }, lang)
          
          // Add to ZIP (escaped filename)
          const filename = `${sc.name.replace(/[^a-z0-9]/gi, '_')}.html`
          folder?.file(filename, html)
        } catch (err) {
          console.error(`[bulk-export] Error processing chart ${sc._id}:`, err)
        }
      }))

      // Only defined when Node runs with --expose-gc.
      const { gc } = globalThis as { gc?: () => void }
      if (typeof gc === 'function') gc()
    }

    // 4. Generate ZIP binary
    const zipData = await zip.generateAsync({ type: 'arraybuffer' })

    const timestamp = new Date().toISOString().slice(0, 10)
    return new NextResponse(zipData, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="Vedaansh_Export_${timestamp}.zip"`,
        'Cache-Control': 'no-store'
      }
    })

  } catch (err) {
    console.error('[bulk-export] Fatal error:', err)
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 })
  }
}
