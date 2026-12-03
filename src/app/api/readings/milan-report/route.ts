// ─────────────────────────────────────────────────────────────
//  POST /api/readings/milan-report   (Gold+)
//  Printable Kundali Milan report as HTML. Built here so the report
//  generator and the readings it quotes never ship to the browser.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ChartInputSchema } from '@/lib/chart/chartInput'
import { defineReadingRoute, loadReadingChart, ReadingError } from '@/lib/readings/handler'
import { pairAshtakoot } from '@/lib/milan/pairAshtakoot'
import { buildMilanReportInput, generateMilanHTML } from '@/lib/pdf/milanHtml'

export const runtime = 'nodejs'

export const POST = defineReadingRoute(
  'milan-report',
  z.object({
    partner: ChartInputSchema,
    roleA: z.enum(['boy', 'girl']).default('boy'),
    roleB: z.enum(['boy', 'girl']).default('girl'),
    ganaSchool: z.enum(['classical', 'parampara']).default('classical'),
  }),
  async (chartA, { plan, lang, options }) => {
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
  },
)
