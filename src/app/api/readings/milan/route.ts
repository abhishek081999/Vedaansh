// ─────────────────────────────────────────────────────────────
//  src/app/api/readings/milan/route.ts
//  POST /api/readings/milan
//  Kundali Milan pair reading: married life, match-making, every pair
//  section and the muhurta search window. `birth` is person A, the
//  partner's birth details come in options.partner.
//  Free: summary teaser. Gold+: full reading. Plan is read from MongoDB.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { ChartInputSchema } from '@/lib/chart/chartInput'
import { gocharWindowsFor } from '@/lib/readings/gocharWindows'
import { handleReadingRequest, loadReadingChart } from '@/lib/readings/handler'
import { buildMilanReading } from '@/lib/readings/milan'
import { auth } from '@/auth'
import { guardRoute, routeSecurityPresets } from '@/lib/security/presets'
import type { Rashi } from '@/types/astrology'

export const runtime = 'nodejs'

const MilanOptionsSchema = z.object({
  partner: ChartInputSchema,
  roleA: z.enum(['boy', 'girl']).default('boy'),
  roleB: z.enum(['boy', 'girl']).default('girl'),
})

export async function POST(req: Request) {
  const session = await auth()
  const userId = session?.user?.id
  const blocked = await guardRoute(req, routeSecurityPresets.readings(Boolean(userId)), { userId })
  if (blocked) return blocked
  return handleReadingRequest(req, userId, 'milan', MilanOptionsSchema, async (chartA, { plan, lang, now, options }) => {
    const chartB = await loadReadingChart(options.partner, plan)
    const full = plan !== 'free'
    return buildMilanReading(chartA, chartB, {
      plan,
      lang,
      now,
      roleA: options.roleA,
      roleB: options.roleB,
      windowsA: full ? gocharWindowsFor(chartA.lagnas?.ascRashi as Rashi | undefined, now) : [],
      windowsB: full ? gocharWindowsFor(chartB.lagnas?.ascRashi as Rashi | undefined, now) : [],
    })
  })
}
