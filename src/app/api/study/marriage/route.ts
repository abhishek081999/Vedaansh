// ─────────────────────────────────────────────────────────────
//  POST /api/study/marriage
//  Marriage lab: promise (D1 + D9 + the 7th + ashtakavarga), the planet
//  most prominent for marriage, the soul's exam, karma bond and debt,
//  marriage energies (Venus × Jupiter, Moon, Saturn-Moon, Rahu), class
//  rules, unmarried yogas, timing windows, an optional marriage date and
//  an optional partner chart, with charts, dasha and class notes.
//  Power users and admins only — the role is read from MongoDB, never the JWT.
//  body: { birth, lang, options: { asOf, marriedOn: YYYY-MM-DD | null, partner: ChartInput | null } }
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { ChartInputSchema } from '@/lib/chart/chartInput'
import { buildMarriageLab, marriageLabView } from '@/lib/engine/marriageLab'
import { loadReadingChart, readingBodySchema } from '@/lib/readings/handler'
import { canSeeStudyTools } from '@/lib/security/roles'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getRoleForUserId } from '@/lib/services/userPlan'

export const runtime = 'nodejs'

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => { const y = Number(d.slice(0, 4)); return y >= 1800 && y <= 2200 && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) }, 'Invalid date')

const optionsSchema = z.object({
  asOf: day.nullable().default(null),
  marriedOn: day.nullable().default(null),
  partner: ChartInputSchema.nullable().default(null),
})

export const POST = defineRoute(
  {
    tag: 'study/marriage',
    security: routeSecurityPresets.readings(true),
    body: readingBodySchema(optionsSchema),
  },
  async ({ userId, body }) => {
    const role = await getRoleForUserId(userId)
    if (!canSeeStudyTools(role)) throw new RouteError(403, 'The Marriage lab is for power users and admins.')
    const { birth, lang, options } = body
    // Study tool: D9 and the full dasha tree, whatever the plan.
    const chart = await loadReadingChart(birth, 'platinum')
    const partner = options.partner ? await loadReadingChart(options.partner, 'platinum') : null
    const now = new Date()
    const asOf = options.asOf ? new Date(`${options.asOf}T06:00:00Z`) : now
    const marriedOn = options.marriedOn ? new Date(`${options.marriedOn}T06:00:00Z`) : null
    const lab = buildMarriageLab(chart, { lang, now, asOf, marriedOn, partner })
    return { data: { ...lab, view: marriageLabView(chart, partner) } }
  },
)
