import { z } from 'zod'
import { ephemerisSampler, janmaNakshatraDays, moonCalendarMonth, vedicBirthdays, SLOW_PLANETS, slowPlanetSampler, slowPlanetStays } from '@/lib/engine/nakshatraReturns'
import { DEFAULT_AYANAMSHA, type Rashi } from '@/types/astrology'

const AYANAMSHAS = ['lahiri', 'true_chitra', 'true_revati', 'true_pushya', 'raman', 'usha_shashi', 'yukteshwar', 'krishnamurti', 'lahiri_vp285'] as const

export const MoonCalendarQuerySchema = z.object({
  year: z.coerce.number().int().min(1900).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  tzOffset: z.coerce.number().int().min(-720).max(840).default(330),
  ayanamsha: z.enum(AYANAMSHAS).default(DEFAULT_AYANAMSHA),
})

export function getMoonCalendar({ year, month, tzOffset, ayanamsha }: z.output<typeof MoonCalendarQuerySchema>) {
  const days = moonCalendarMonth(year, month, tzOffset, ephemerisSampler('Mo', ayanamsha))
  return Response.json(
    { success: true, data: { days } },
    { headers: { 'Cache-Control': 'public, max-age=86400' } },
  )
}

export const NakshatraReturnsQuerySchema = z.object({
  birthNak: z.coerce.number().int().min(0).max(26),
  sunRashi: z.coerce.number().int().min(1).max(12),
  ayanamsha: z.enum(AYANAMSHAS).default(DEFAULT_AYANAMSHA),
})

const YEARS = 5
const RETURN_DAYS = 366

export function getNakshatraReturns({ birthNak, sunRashi, ayanamsha }: z.output<typeof NakshatraReturnsQuerySchema>) {
  const moon = ephemerisSampler('Mo', ayanamsha)
  const sun = ephemerisSampler('Su', ayanamsha)
  const now = Date.now()
  const thisYear = new Date(now).getUTCFullYear()
  const birthdays = vedicBirthdays(birthNak, sunRashi as Rashi, thisYear, YEARS, moon, sun)
  const returns = janmaNakshatraDays(birthNak, now, RETURN_DAYS, moon)
  return Response.json(
    { success: true, data: { birthdays, returns } },
    { headers: { 'Cache-Control': 'private, max-age=3600' } },
  )
}

export const SlowTransitsQuerySchema = z.object({
  ayanamsha: z.enum(AYANAMSHAS).default(DEFAULT_AYANAMSHA),
  node: z.enum(['mean', 'true']).default('true'),
})

const YEARS_AHEAD = 5

/** `preview` (Free): only the stay each planet is in now; the timeline and coming stays are Gold. */
export function getSlowTransits({ ayanamsha, node }: z.output<typeof SlowTransitsQuerySchema>, preview = false) {
  const year = new Date().getUTCFullYear()
  const from = Date.UTC(year - 1, 0, 1)
  const to = Date.UTC(year + YEARS_AHEAD, 0, 1)
  const planets = Object.fromEntries(
    SLOW_PLANETS.map(p => [p, slowPlanetStays(p, from, to, slowPlanetSampler(p, ayanamsha, node))]),
  )
  const now = Date.now()
  const shown = preview
    ? Object.fromEntries(Object.entries(planets).map(([p, stays]) => [p, stays.filter(s => Date.parse(s.start) <= now && now < Date.parse(s.end))]))
    : planets
  return Response.json(
    { success: true, data: { from: new Date(from).toISOString(), to: new Date(to).toISOString(), planets: shown, ...(preview ? { preview: true } : {}) } },
    // A preview is not cached, so an upgrade shows the full timeline at once.
    { headers: { 'Cache-Control': preview ? 'private, no-store' : 'private, max-age=21600' } },
  )
}
