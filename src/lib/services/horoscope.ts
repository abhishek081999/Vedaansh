import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { getDailyHoroscope, todayHoroscopeDate } from '@/lib/horoscope/daily'
import { rashiFromSlug } from '@/lib/engine/dailyRashiHoroscope'
import type { Rashi } from '@/types/astrology'

export const DailyHoroscopeQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sign: z.string().max(20).optional(),
  lang: z.enum(['en', 'hi']).optional(),
})

/** Keep the public endpoint to a sensible window around today. */
const MAX_OFFSET_DAYS = 400

export async function readDailyHoroscope(input: z.output<typeof DailyHoroscopeQuerySchema>) {
  const date = input.date ?? todayHoroscopeDate()
  const ms = Date.parse(`${date}T00:00:00Z`)
  if (!Number.isFinite(ms) || Math.abs(ms - Date.now()) > MAX_OFFSET_DAYS * 86_400_000) {
    throw new RouteError(400, 'Date out of range')
  }

  let rashi: Rashi | null = null
  if (input.sign) {
    const n = Number(input.sign)
    rashi = Number.isInteger(n) && n >= 1 && n <= 12 ? (n as Rashi) : rashiFromSlug(input.sign)
    if (!rashi) throw new RouteError(400, 'Unknown sign')
  }

  const lang = input.lang ?? 'en'
  const report = await getDailyHoroscope(date, lang)
  const data = rashi ? { ...report, signs: report.signs.filter((s) => s.rashi === rashi) } : report
  return Response.json(
    { success: true, data },
    { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' } },
  )
}
