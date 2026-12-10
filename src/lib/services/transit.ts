import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { findEclipses, type EclipseInfo } from '@/lib/engine/eclipses'
import { analyzeMoorthyNirnaya } from '@/lib/engine/moorthyNirnaya'
import { analyzeNadiGocharTriggers } from '@/lib/engine/nadiGocharTriggers'
import { analyzeSadeSati } from '@/lib/engine/sadeSati'
import { getSlowTransitSpans } from '@/lib/engine/slowTransitSpans'
import { analyzeTransitAspects, type NatalTargetId } from '@/lib/engine/transitAspects'
import { buildDegreeContacts } from '@/lib/engine/transitDegreePasses'
import { buildTransitMonthCalendar, transitCalendarToHtml } from '@/lib/engine/transitCalendar'
import { buildTransitForecast } from '@/lib/engine/transitForecast'
import { calculatePersonalTransits, getCurrentTransitPositions } from '@/lib/engine/transits'
import { isValidTimeZone } from '@/lib/engine/zoneDate'
import { KAKSHYA_LORDS } from '@/lib/engine/ashtakavargaKakshya'
import { redis } from '@/lib/redis'
import { AYANAMSHA_NAMES } from '@/types/astrology'
import type { AyanamshaMode, GrahaId, Rashi } from '@/types/astrology'

const rashi = z.number().int().min(1).max(12).transform(n => n as Rashi)
const queryRashi = z.coerce.number().pipe(rashi)
const lang = z.enum(['en', 'hi']).default('en')
/** Viewer's IANA time zone — event dates are given in it. */
const timeZone = z.string().max(64).refine(isValidTimeZone, 'Unknown time zone').optional()
const graha = z.enum(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'])
const dayAtNoon = z.iso.date().transform(day => new Date(`${day}T12:00:00Z`))

export const PersonalTransitQuerySchema = z.object({
  ascRashi: queryRashi.default(1),
  months: z.coerce.number().int().min(1).max(24).default(12),
  startDate: dayAtNoon.optional(),
  lang,
  tz: timeZone,
})

export function getPersonalTransits(input: z.output<typeof PersonalTransitQuerySchema>) {
  const start = input.startDate ?? new Date()
  return {
    data: calculatePersonalTransits(input.ascRashi, start, input.months, input.lang, input.tz),
    currentPositions: getCurrentTransitPositions(input.ascRashi, start),
  }
}

export const TransitAspectsQuerySchema = z.object({
  ascRashi: queryRashi,
  natal: z.string().min(3).max(120),
  /** Exact natal longitudes, e.g. "Lg-12.5,Su-123.45" — enables degree-level passes. */
  natalDeg: z.string().max(240).optional(),
  ayanamsha: z.enum(Object.keys(AYANAMSHA_NAMES) as [AyanamshaMode, ...AyanamshaMode[]]).optional(),
  node: z.enum(['mean', 'true']).optional(),
  asOf: dayAtNoon.optional(),
  months: z.coerce.number().int().min(1).max(36).optional(),
  lang,
  tz: timeZone,
})

export function getTransitAspects({ natal, natalDeg, ayanamsha, node, ...options }: z.output<typeof TransitAspectsQuerySchema>) {
  const natalRashis: Partial<Record<GrahaId, Rashi>> = {}
  const parts = natal.split(',').map(s => s.trim()).filter(Boolean)
  const invalid = () => new RouteError(400, 'Invalid natal map (expected Su-5,Mo-4,...)')
  if (!parts.length) throw invalid()
  for (const part of parts) {
    const match = /^([A-Za-z]{2})-(\d{1,2})$/.exec(part)
    if (!match) throw invalid()
    const id = graha.safeParse(match[1])
    const sign = queryRashi.safeParse(match[2])
    if (!id.success || !sign.success) throw invalid()
    natalRashis[id.data] = sign.data
  }
  const report = analyzeTransitAspects({ ...options, natalRashis })
  if (!natalDeg) return { data: report }
  const natalLongitudes: Partial<Record<NatalTargetId, number>> = {}
  for (const part of natalDeg.split(',').map(s => s.trim()).filter(Boolean)) {
    const match = /^(Lg|Su|Mo|Ma|Me|Ju|Ve|Sa|Ra|Ke)-(\d{1,3}(?:\.\d{1,4})?)$/.exec(part)
    const lon = match ? Number(match[2]) : NaN
    if (!match || !(lon >= 0 && lon < 360)) throw new RouteError(400, 'Invalid natal degrees (expected Lg-12.5,Su-123.45,...)')
    natalLongitudes[match[1] as NatalTargetId] = lon
  }
  const degreeContacts = buildDegreeContacts({
    natalLongitudes,
    asOf: options.asOf ?? new Date(),
    months: options.months ?? 18,
    lang: options.lang,
    tz: options.tz,
    ayanamsha,
    nodeMode: node,
  })
  return { data: { ...report, degreeContacts } }
}

export const TransitCalendarQuerySchema = z.object({
  ascRashi: queryRashi,
  moonRashi: queryRashi,
  year: z.coerce.number().int().min(1900).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  format: z.enum(['json', 'html']).optional(),
  name: z.string().max(80).optional(),
  lang,
})

export function getTransitCalendar({ format, name, ...options }: z.output<typeof TransitCalendarQuerySchema>) {
  const data = buildTransitMonthCalendar(options)
  if (format !== 'html') return { data }
  return new Response(transitCalendarToHtml(data, name, options.lang), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `inline; filename="gochar-${data.year}-${String(data.month).padStart(2, '0')}.html"`,
    },
  })
}

const DAY_MS = 86_400_000
export const EclipseQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  years: z.coerce.number().int().min(1).max(3).default(2),
})

export async function getEclipses({ lat, lng, years }: z.output<typeof EclipseQuerySchema>) {
  const now = new Date()
  const key = `eclipses:v1:${now.toISOString().slice(0, 10)}:${lat.toFixed(2)}:${lng.toFixed(2)}:${years}`
  let eclipses = await redis.get<EclipseInfo[]>(key)
  if (!eclipses) {
    // Include eclipses already in progress today.
    const from = new Date(now.getTime() - DAY_MS)
    const to = new Date(from.getTime() + years * 365.25 * DAY_MS)
    eclipses = findEclipses(from, to, { lat, lng })
    await redis.set(key, eclipses, DAY_MS / 1000)
  }
  return { data: { eclipses } }
}

const dashaDate = z.string().regex(/^\d{4}-\d{2}-\d{2}/)
export const TransitForecastBodySchema = z.object({
  ascRashi: rashi,
  moonRashi: rashi,
  bav: z.partialRecord(z.enum(['Su', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']), z.array(z.number().int().min(0).max(8)).length(12)).optional(),
  sav: z.array(z.number().int().min(0).max(56)).length(12).optional(),
  dashas: z.array(z.object({ md: graha, ad: graha, startIso: dashaDate, endIso: dashaDate })).max(60).optional(),
  natalRashis: z.partialRecord(graha, rashi).optional(),
  moonNakshatra: z.number().int().min(0).max(26).optional(),
  arudhaRashi: rashi.optional(),
  birthIso: z.iso.date().optional(),
  kakshya: z.partialRecord(
    z.enum(['Ju', 'Sa']),
    z.partialRecord(z.enum(KAKSHYA_LORDS), z.array(z.number().int().min(0).max(1)).length(12)),
  ).optional(),
  natalDignity: z.partialRecord(graha, z.enum(['exalted', 'moolatrikona', 'own', 'great_friend', 'friend', 'neutral', 'enemy', 'great_enemy', 'debilitated'])).optional(),
  asOf: dayAtNoon.optional(),
  months: z.number().int().min(1).max(24).optional(),
  lang,
  tz: timeZone,
})

export function getTransitForecast({ asOf, months, lang, tz, ...natal }: z.output<typeof TransitForecastBodySchema>) {
  return { data: buildTransitForecast({ natal, asOf, months, lang, tz }) }
}

const nadiNatalGraha = z.object({ rashi, d9: rashi.optional(), d6: rashi.optional() })

export const NadiTriggersBodySchema = z.object({
  ascRashi: rashi,
  natal: z.partialRecord(graha, nadiNatalGraha),
  asOf: dayAtNoon.optional(),
  backYears: z.number().int().min(0).max(30).optional(),
  aheadYears: z.number().int().min(1).max(15).optional(),
  lang,
})

export function getNadiTriggers(input: z.output<typeof NadiTriggersBodySchema>) {
  return { data: analyzeNadiGocharTriggers(input) }
}

/** `moonRashi` (natal Moon sign) switches the metal to the Moon's-house method. */
export const MoorthyQuerySchema = z.object({ asOf: dayAtNoon.optional(), lang, moonRashi: queryRashi.optional() })

export function getMoorthy({ asOf, lang, moonRashi }: z.output<typeof MoorthyQuerySchema>) {
  return { data: analyzeMoorthyNirnaya(asOf ?? new Date(), lang, moonRashi) }
}

export const SadeSatiQuerySchema = z.object({
  moonRashi: queryRashi,
  ascRashi: queryRashi.optional(),
  asOf: dayAtNoon.optional(),
  lookbackYears: z.coerce.number().int().min(1).max(40).optional(),
  lookAheadYears: z.coerce.number().int().min(1).max(40).optional(),
  lang,
})

export function getSadeSati({ moonRashi, ...options }: z.output<typeof SadeSatiQuerySchema>) {
  return { data: analyzeSadeSati(moonRashi, options) }
}

export const SlowSpansQuerySchema = z.object({
  years: z.coerce.number().int().min(1).max(20).default(12),
  start: dayAtNoon.optional(),
})

export function getSlowSpans({ years, start }: z.output<typeof SlowSpansQuerySchema>) {
  return { data: getSlowTransitSpans(start ?? new Date(), years) }
}
