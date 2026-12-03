import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { z } from 'zod'
import type { Rashi } from '@/types/astrology'
import { redis, panchangCacheKey, CACHE_TTL } from '@/lib/redis'
import { personalBalaPayload } from '@/lib/panchang/tara-chandra-bala'
import { buildPanchangDay } from '@/lib/panchang/buildPanchangDay'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'
import { RouteError } from '@/lib/api/errors'
import { LUNAR_MASA_NAMES } from '@/lib/engine/panchangVishesh'
import { lkIsTimeZone } from '@/lib/engine/lalKitab/trackerDays'
import {
  FESTIVAL_KINDS,
  buildFestivalCalendar,
  festivalCalendarIcs,
  type FestivalCalendarEntry,
  type FestivalKind,
} from '@/lib/panchang/festivalCalendar'

export const PanchangQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
  lat:  z.coerce.number().min(-90).max(90),
  lng:  z.coerce.number().min(-180).max(180),
  tz:   z.string().refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE).default('Asia/Kolkata'),
  ayanamsha: z.enum([
    'lahiri','true_chitra','true_revati','true_pushya',
    'raman','usha_shashi','yukteshwar','krishnamurti','lahiri_vp285'
  ]).default(DEFAULT_AYANAMSHA),
  birthNak: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().int().min(0).max(26).optional(),
  ),
  birthMoonRashi: z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().int().min(1).max(12).optional(),
  ),
})

function mergePersonalBala(
  data: Record<string, unknown>,
  birthNak: number | undefined,
  birthMoonRashi: number | undefined,
): Record<string, unknown> {
  if (birthNak === undefined) return data
  const nak = data.nakshatra as { index: number } | undefined
  const moonR = data.moonRashi as { rashi: number } | undefined
  if (!nak || moonR?.rashi == null) return data
  return {
    ...data,
    personalBala: personalBalaPayload(
      birthNak,
      nak.index,
      moonR.rashi as Rashi,
      birthMoonRashi,
    ),
  }
}

export async function getPanchang({ date, lat, lng, tz, ayanamsha, birthNak, birthMoonRashi }: z.output<typeof PanchangQuerySchema>) {
  // Check cache
  const cacheKey = panchangCacheKey(date, lat, lng, ayanamsha)
  const cached   = await redis.get(cacheKey)
  if (cached) {
    const data = mergePersonalBala(cached as Record<string, unknown>, birthNak, birthMoonRashi)
    return { data, fromCache: true }
  }

  const panchang = buildPanchangDay({ date, lat, lng, tz, ayanamsha })

  // Cache for 24 hours (personal Tara/Chandra bala is merged per-request, not stored)
  await redis.set(cacheKey, panchang, CACHE_TTL.PANCHANG)

  const data = mergePersonalBala(panchang as Record<string, unknown>, birthNak, birthMoonRashi)

  return Response.json(
    { success: true, data, fromCache: false },
    { headers: { 'Cache-Control': 'public, s-maxage=3600' } },
  )
}

const CACHE_TTL_SECONDS = 30 * 86_400
const CACHE_VERSION = 1

const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number().int().min(min).max(max).optional(),
  )

export const FestivalsQuerySchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  tz: z.string().trim().max(64).default('Asia/Kolkata').refine(lkIsTimeZone, 'Unknown time zone'),
  place: z.string().trim().max(80).default(''),
  lang: z.enum(['en', 'hi']).default('en'),
  kinds: z
    .string()
    .default(FESTIVAL_KINDS.join(','))
    .transform((s) => s.split(',').map((k) => k.trim()).filter(Boolean))
    .pipe(z.array(z.enum(FESTIVAL_KINDS))),
  birthTithi: optionalInt(1, 30),
  birthMasa: z.enum(LUNAR_MASA_NAMES).optional(),
  format: z.enum(['json', 'ics']).default('json'),
})

/** Control characters and quotes have no place in a city name or a file name. */
function cleanPlace(s: string): string {
  return s.replace(/[\u0000-\u001f"\\<>]/g, '').trim()
}

export async function getFestivals(q: z.output<typeof FestivalsQuerySchema>) {
  const place = cleanPlace(q.place) || `${q.lat.toFixed(2)}, ${q.lng.toFixed(2)}`
  const kinds = [...new Set(q.kinds)].sort() as FestivalKind[]
  const birth =
    q.birthTithi !== undefined && q.birthMasa ? { tithi: q.birthTithi, masa: q.birthMasa } : undefined

  // Place-level cache (rounded to ~1 km); the birthday is personal, so it is never cached.
  const key = [
    'festivals', `v${CACHE_VERSION}`, q.year, q.lat.toFixed(2), q.lng.toFixed(2), q.tz, q.lang,
    kinds.join('+'), encodeURIComponent(place),
  ].join(':')
  let entries = kinds.length === 0 ? [] : (await redis.get<FestivalCalendarEntry[]>(key)) ?? null
  if (!entries) {
    entries = buildFestivalCalendar({
      year: q.year,
      loc: { id: 'custom', name: place, lat: q.lat, lng: q.lng, tz: q.tz },
      kinds,
      lang: q.lang,
    })
    await redis.set(key, entries, CACHE_TTL_SECONDS)
  }
  if (birth) {
    const own = buildFestivalCalendar({
      year: q.year,
      loc: { id: 'custom', name: place, lat: q.lat, lng: q.lng, tz: q.tz },
      kinds: [],
      lang: q.lang,
      birth,
    })
    entries = [...entries, ...own].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
  }

  if (entries.length === 0 && !birth) {
    throw new RouteError(400, 'Choose at least one kind of event')
  }

  if (q.format === 'ics') {
    const body = festivalCalendarIcs(entries, { year: q.year, lang: q.lang, place })
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="vedaansh-festivals-${q.year}.ics"`,
        'Cache-Control': 'private, no-store',
      },
    })
  }

  return { data: { year: q.year, place, events: entries } }
}
