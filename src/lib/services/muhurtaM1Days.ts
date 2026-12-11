// ─────────────────────────────────────────────────────────────
//  src/lib/services/muhurtaM1Days.ts
//  Muhurta M1 month calendar: each Vedic day of a month (sunrise to
//  sunrise) split where the tithi or nakshatra changes; each piece
//  is checked at its middle with the M1 engine and keeps only the
//  checks that hold for the whole piece.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { formatInTimeZone } from 'date-fns-tz'
import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { getSunrise } from '@/lib/engine/sunrise'
import { dateToJulianDayUtc, findNextNakshatraEnd, findNextTithiEnd } from '@/lib/panchang/transitions'
import { bestGood, dayLevelChecks, gradeOf, worstBad, type M1Day, type M1DaySegment, type M1Status } from '@/lib/engine/muhurtaM1'
import { MuhurtaM1QuerySchema, getMuhurtaM1Moment } from './muhurtaM1'
import { CACHE_TTL, muhurtaM1DaysCacheKey, redis } from '@/lib/redis'
import { regionsAt, type M1Region } from '@/lib/engine/muhurtaM1'

export const MuhurtaM1DaysQuerySchema = MuhurtaM1QuerySchema
  .omit({ date: true, time: true })
  .extend({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Format: YYYY-MM') })

const MIN_SEGMENT = 20 * 60_000

export type M1DaysResult = { month: string; days: M1Day[] }

/** Cached in Redis (7 days) by month, place and every option; builds the month on a miss. */
export async function getMuhurtaM1Days(q: z.output<typeof MuhurtaM1DaysQuerySchema>): Promise<M1DaysResult> {
  // Resolve regions first so "from the place" and the same explicit list share one entry.
  const regions = (q.regions ?? regionsAt(q.lat, q.lng)) as M1Region[]
  const key = muhurtaM1DaysCacheKey({ ...q, regions })
  const hit = await redis.get<M1DaysResult>(key)
  if (hit) return hit
  const result = buildMuhurtaM1Days({ ...q, regions })
  await redis.set(key, result, CACHE_TTL.MUHURTA_M1_DAYS)
  return result
}

/** Sunrise, every tithi or nakshatra end before the next sunrise (pieces under 20 min merged), next sunrise. */
export function segmentCuts(sunrise: number, nextSunrise: number): number[] {
  const cuts = [sunrise]
  let t = sunrise
  for (let i = 0; i < 6; i++) {
    const jd = dateToJulianDayUtc(new Date(t + 1000))
    const next = Math.min(
      findNextTithiEnd(jd, DEFAULT_AYANAMSHA)?.getTime() ?? Infinity,
      findNextNakshatraEnd(jd, DEFAULT_AYANAMSHA)?.getTime() ?? Infinity,
    )
    if (!(next < nextSunrise)) break
    if (next - cuts[cuts.length - 1] >= MIN_SEGMENT) cuts.push(next)
    t = next
  }
  if (nextSunrise - cuts[cuts.length - 1] < MIN_SEGMENT && cuts.length > 1) cuts.pop()
  cuts.push(nextSunrise)
  return cuts
}

export function buildMuhurtaM1Days(q: z.output<typeof MuhurtaM1DaysQuerySchema>): M1DaysResult {
  const [y, m] = q.month.split('-').map(Number)
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const days: M1Day[] = []
  const nextDateOf = (d: number) => (d < count ? `${q.month}-${String(d + 1).padStart(2, '0')}` : formatInTimeZone(new Date(Date.UTC(y, m, 1, 12)), 'UTC', 'yyyy-MM-dd'))

  for (let d = 1; d <= count; d++) {
    const date = `${q.month}-${String(d).padStart(2, '0')}`
    const sunrise = getSunrise(date, q.lat, q.lng, q.tz).getTime()
    const nextSunrise = getSunrise(nextDateOf(d), q.lat, q.lng, q.tz).getTime()

    const cuts = segmentCuts(sunrise, nextSunrise)

    const segments: M1DaySegment[] = []
    let vaar = 0
    for (let i = 0; i < cuts.length - 1; i++) {
      const mid = new Date((cuts[i] + cuts[i + 1]) / 2)
      const r = getMuhurtaM1Moment({
        ...q,
        date: formatInTimeZone(mid, q.tz, 'yyyy-MM-dd'),
        time: formatInTimeZone(mid, q.tz, 'HH:mm'),
      })
      vaar = r.facts.vaar.number
      const checks = dayLevelChecks(r.checks)
      segments.push({
        start: cuts[i],
        end: cuts[i + 1],
        date: formatInTimeZone(mid, q.tz, 'yyyy-MM-dd'),
        time: formatInTimeZone(mid, q.tz, 'HH:mm'),
        tithi: r.facts.tithi.number,
        nakshatra: r.facts.nakshatra.index,
        grade: gradeOf(checks),
        good: bestGood(checks),
        bad: worstBad(checks),
        counts: {
          good: checks.filter(c => c.status === 'good').length,
          avoid: checks.filter(c => c.status === 'avoid').length,
          caution: checks.filter(c => c.status === 'caution').length,
        },
      })
    }
    // A day is as good as its best piece.
    const rank: M1Status[] = ['good', 'info', 'caution', 'avoid']
    const grade = rank.find(g => segments.some(s => s.grade === g)) ?? 'info'
    days.push({ date, vaar, grade, segments })
  }
  return { month: q.month, days }
}
