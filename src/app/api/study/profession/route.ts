// ─────────────────────────────────────────────────────────────
//  POST /api/study/profession
//  Advanced Profession lab: the class method for career reading
//  (lagna, 10th, job or business, skills, income, D10, karma layers,
//  planet roles and combinations, timing), with charts, dasha,
//  strength and ashtakavarga. Power users and admins only — the role
//  is read from MongoDB, never the JWT.
//  body: { birth, lang, options: { asOf: YYYY-MM-DD | null } }
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { buildProfessionLab, professionLabView } from '@/lib/engine/professionLab'
import { loadReadingChart, readingBodySchema } from '@/lib/readings/handler'
import { canSeeStudyTools } from '@/lib/security/roles'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getRoleForUserId } from '@/lib/services/userPlan'

export const runtime = 'nodejs'

const optionsSchema = z.object({
  asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((d) => { const y = Number(d.slice(0, 4)); return y >= 1800 && y <= 2200 && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) }, 'Invalid date')
    .nullable().default(null),
})

export const POST = defineRoute(
  {
    tag: 'study/profession',
    security: routeSecurityPresets.readings(true),
    body: readingBodySchema(optionsSchema),
  },
  async ({ userId, body }) => {
    const role = await getRoleForUserId(userId)
    if (!canSeeStudyTools(role)) throw new RouteError(403, 'The Profession lab is for power users and admins.')
    const { birth, lang, options } = body
    // Study tool: every varga (D2, D9, D10, D24), strength and the full dasha tree, whatever the plan.
    const chart = await loadReadingChart(birth, 'platinum')
    const now = new Date()
    const asOf = options.asOf ? new Date(`${options.asOf}T06:00:00Z`) : now
    const lab = buildProfessionLab(chart, { lang, now, asOf })
    return { data: { ...lab, view: professionLabView(chart, asOf) } }
  },
)
