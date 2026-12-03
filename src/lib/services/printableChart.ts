import { RouteError } from '@/lib/api/errors'
import { resolveChartForExport } from '@/lib/chart/resolveChartForExport'
import connectDB from '@/lib/db/mongodb'
import { User } from '@/lib/db/models/User'
import { engineLangFromRequest } from '@/lib/requestLang'
import type { UserPlan } from '@/types/astrology'

export async function printableChart(userId: string, plan: UserPlan, body: unknown, req: Request) {
  const chart = await resolveChartForExport(body, plan)
  if (!chart) throw new RouteError(400, 'Invalid chart data.')
  await connectDB()
  const user = await User.findById(userId).select('brandName preferences.language').lean<{
    brandName?: string; preferences?: { language?: string }
  }>()
  return {
    chart,
    branding: (plan === 'platinum' && user?.brandName) || 'Vedaansh',
    lang: engineLangFromRequest(req, user?.preferences?.language),
  }
}

export function printableResponse(html: string, name: string, topic: string) {
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Disposition': `inline; filename="${encodeURIComponent(name || topic)}-${topic}.html"`,
    },
  })
}
