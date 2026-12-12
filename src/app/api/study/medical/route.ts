// ─────────────────────────────────────────────────────────────
//  POST /api/study/medical
//  Advanced Medical Astrology lab: karma nakshatras, mukha zones,
//  22nd drekkana, 64th navamsha, balarishta, classical combinations,
//  organ systems, and timing by dasha + transit. Power users and admins
//  only — the role is read from MongoDB, never the JWT.
//  body: { birth, lang, options: { asOf: YYYY-MM-DD | null } }
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { buildMedicalLab, medicalLabView } from '@/lib/engine/medicalLab'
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
    tag: 'study/medical',
    security: routeSecurityPresets.readings(true),
    body: readingBodySchema(optionsSchema),
  },
  async ({ userId, body }) => {
    const role = await getRoleForUserId(userId)
    if (!canSeeStudyTools(role)) throw new RouteError(403, 'The Medical Astrology lab is for power users and admins.')
    const { birth, lang, options } = body
    // Study tool: every varga (D3, D6, D9, D27, D30) and the full dasha tree, whatever the plan.
    const chart = await loadReadingChart(birth, 'platinum')
    const now = new Date()
    // Read the chosen day at local noon-ish UTC so the dasha and transit sit inside that date.
    const asOf = options.asOf ? new Date(`${options.asOf}T06:00:00Z`) : now
    const lab = buildMedicalLab(chart, { lang, now, asOf })
    return { data: { ...lab, view: medicalLabView(chart) } }
  },
)
