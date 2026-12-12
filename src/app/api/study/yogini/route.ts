// ─────────────────────────────────────────────────────────────
//  POST /api/study/yogini
//  Yogini Dasha lab: the class method for reading events from the
//  yogini dasha (36-year phase → the yogini's nakshatra → its sign as
//  lagna → MD / AD planets read from there) and an event check against
//  Vimshottari. Power users and admins only — the role is read from
//  MongoDB, never the JWT.
//  body: { birth, lang, options: { event: { date, kind } | null } }
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { EVENT_KINDS, buildYoginiLab, yoginiLabView } from '@/lib/engine/yoginiLab'
import { loadReadingChart, readingBodySchema } from '@/lib/readings/handler'
import { canSeeStudyTools } from '@/lib/security/roles'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getRoleForUserId } from '@/lib/services/userPlan'

export const runtime = 'nodejs'

const optionsSchema = z.object({
  event: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    kind: z.enum(EVENT_KINDS),
  }).nullable().default(null),
})

export const POST = defineRoute(
  {
    tag: 'study/yogini',
    security: routeSecurityPresets.readings(true),
    body: readingBodySchema(optionsSchema),
  },
  async ({ userId, body }) => {
    const role = await getRoleForUserId(userId)
    if (!canSeeStudyTools(role)) throw new RouteError(403, 'The Yogini Dasha lab is for power users and admins.')
    const { birth, lang, options } = body
    // Study tool: read the full dasha tree whatever the user's plan.
    const chart = await loadReadingChart(birth, 'platinum')
    const lab = buildYoginiLab(chart, { lang, now: new Date(), event: options.event })
    return { data: { ...lab, view: yoginiLabView(chart) } }
  },
)
