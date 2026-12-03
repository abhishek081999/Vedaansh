// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/milan-report/route.ts
//  POST /api/readings/milan-report   (Gold+)
//  Printable Kundali Milan report as HTML. Built here so the report
//  generator and the readings it quotes never ship to the browser.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ChartInputSchema } from '@/lib/chart/chartInput'
import { handleReadingRequest, loadReadingChart, ReadingError } from '@/lib/readings/handler'
import { pairAshtakoot } from '@/lib/milan/pairAshtakoot'
import { buildMilanReportInput, generateMilanHTML } from '@/lib/pdf/milanHtml'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'

export const runtime = 'nodejs'

const OptionsSchema = z.object({
  partner: ChartInputSchema,
  roleA: z.enum(['boy', 'girl']).default('boy'),
  roleB: z.enum(['boy', 'girl']).default('girl'),
  ganaSchool: z.enum(['classical', 'parampara']).default('classical'),
})

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'milan-report', OptionsSchema, async (chartA, { plan, lang, options }) => {
    if (plan === 'free') {
      throw new ReadingError(403, 'This feature requires Gold or Platinum plan', {
        upgradeRequired: true,
        upgradeUrl: '/pricing?plan=gold',
      })
    }
    const chartB = await loadReadingChart(options.partner, plan)
    const ashtakoot = pairAshtakoot(chartA, chartB, options.roleA, options.ganaSchool, lang)
    if (!ashtakoot) throw new ReadingError(400, 'Both charts need a Moon position.')
    const input = buildMilanReportInput(chartA, chartB, ashtakoot, options.roleA, options.roleB, lang)
    return { html: generateMilanHTML(input) }
  })
}
