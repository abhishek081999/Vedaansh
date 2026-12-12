// ─────────────────────────────────────────────────────────────
//  POST /api/remedies/workbench
//  Remedy Workbench: the class method for choosing a remedy (promise,
//  capability, activation, karma origin, guna, deity layers, targets),
//  mantra fitness and start days, and when remedies start to work.
//  Power users and admins only — the role is read from MongoDB, never the
//  JWT — so the framework never reaches other visitors.
//  body: { birth, lang, options: { focus, prashna?: { date, time } | 'now' | null, priorRemedies? } }
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import { defineRoute, RouteError } from '@/lib/api/defineRoute'
import { PLANET_IDS, dateToJD, getPlanetPosition, signOf } from '@/lib/engine/ephemeris'
import { REMEDY_FOCUSES, buildRemedyWorkbench, mantraDayLimbs, type MantraDayLimbs } from '@/lib/engine/remedyWorkbench'
import { loadReadingChart, readingBodySchema } from '@/lib/readings/handler'
import { canSeeStudyTools } from '@/lib/security/roles'
import { routeSecurityPresets } from '@/lib/security/presets'
import { getRoleForUserId } from '@/lib/services/userPlan'

export const runtime = 'nodejs'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}(:\d{2})?$/

const optionsSchema = z.object({
  focus: z.enum(REMEDY_FOCUSES).default('general'),
  /** Prashna moment in the birth chart's timezone and place: 'now', an explicit date/time, or none. */
  prashna: z.union([
    z.literal('now'),
    z.object({ date: z.string().regex(DATE), time: z.string().regex(TIME) }),
    z.null(),
  ]).default(null),
  /** Person has already done many random remedies or wears gems: balance first. */
  priorRemedies: z.boolean().default(false),
})

export const POST = defineRoute(
  {
    tag: 'remedies/workbench',
    security: routeSecurityPresets.readings(true),
    body: readingBodySchema(optionsSchema),
  },
  async ({ userId, body }) => {
    const role = await getRoleForUserId(userId)
    if (!canSeeStudyTools(role)) throw new RouteError(403, 'Remedy Workbench is for power users and admins.')

    const { birth, lang, options } = body
    const now = new Date()
    // Study tool: read the full chart (all vargas, full dasha depth) whatever the user's plan.
    const chart = await loadReadingChart(birth, 'platinum')

    let prashna = null
    let prashnaAt: Date | undefined
    if (options.prashna) {
      const tz = birth.timezone
      const local = options.prashna === 'now'
        ? { date: formatInTimeZone(now, tz, 'yyyy-MM-dd'), time: formatInTimeZone(now, tz, 'HH:mm:00') }
        : { date: options.prashna.date, time: options.prashna.time.length === 5 ? `${options.prashna.time}:00` : options.prashna.time }
      prashnaAt = fromZonedTime(`${local.date}T${local.time}`, tz)
      prashna = await loadReadingChart({ ...birth, name: 'Prashna', birthDate: local.date, birthTime: local.time }, 'platinum')
    }

    // Sidereal Sun now (chart's ayanamsha) → this solar month's Aditya.
    const sunNow = getPlanetPosition(dateToJD(now), PLANET_IDS.Su, true, false, false, chart.meta.settings.ayanamsha)
    const currentSunRashi = signOf(sunNow.longitude)

    // Mantra start days: panchang limbs at sunrise at the birth place, today + 44 days.
    const ayan = chart.meta.settings.ayanamsha
    const { lat, lng, tz } = chart.panchang.location
    const mantraDays: MantraDayLimbs[] = []
    try {
      const base = new Date(`${formatInTimeZone(now, tz, 'yyyy-MM-dd')}T12:00:00Z`)
      for (let i = 0; i < 45; i++) {
        const day = new Date(base.getTime() + i * 86_400_000).toISOString().slice(0, 10)
        mantraDays.push(mantraDayLimbs(day, lat, lng, tz, ayan))
      }
    } catch {
      mantraDays.length = 0
    }

    // Jupiter and Saturn on a date, for the double transit on the natal 9th.
    const transitAt = (d: Date) => {
      const jd = dateToJD(d)
      return {
        Ju: signOf(getPlanetPosition(jd, PLANET_IDS.Ju, true, false, false, ayan).longitude),
        Sa: signOf(getPlanetPosition(jd, PLANET_IDS.Sa, true, false, false, ayan).longitude),
      }
    }

    return {
      data: buildRemedyWorkbench(chart, {
        focus: options.focus, lang, now, prashna, prashnaAt, currentSunRashi, priorRemedies: options.priorRemedies, mantraDays, transitAt,
      }),
    }
  },
)
