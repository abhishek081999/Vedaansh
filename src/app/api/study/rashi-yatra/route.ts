// ─────────────────────────────────────────────────────────────
//  POST /api/study/rashi-yatra
//  Rashi Yatra lab: the twelve rashis as mental and emotional life
//  stages on the Kalapurusha's seven-year age arc (0–84), the stage
//  running at the person's age, the planets in each stage and how they
//  deliver through it, the yogas taught in the same class, and the
//  class notes. Power users and admins only — the role is read from
//  MongoDB, never the JWT.
//  body: { birth, lang, options: { asOf: YYYY-MM-DD | null } }
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { buildRashiYatraLab, rashiYatraLabView } from '@/lib/engine/rashiYatra'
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
    tag: 'study/rashi-yatra',
    security: routeSecurityPresets.readings(true),
    body: readingBodySchema(optionsSchema),
  },
  async ({ userId, body }) => {
    const role = await getRoleForUserId(userId)
    if (!canSeeStudyTools(role)) throw new RouteError(403, 'The Rashi Yatra lab is for power users and admins.')
    const { birth, lang, options } = body
    // Study tool: the full chart and dasha tree, whatever the plan.
    const chart = await loadReadingChart(birth, 'platinum')
    const now = new Date()
    const asOf = options.asOf ? new Date(`${options.asOf}T06:00:00Z`) : now
    const lab = buildRashiYatraLab(chart, { lang, now, asOf })
    return { data: { ...lab, view: rashiYatraLabView(chart) } }
  },
)
