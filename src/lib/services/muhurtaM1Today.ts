// ─────────────────────────────────────────────────────────────
//  src/lib/services/muhurtaM1Today.ts
//  Muhurta M1 "Today": one Vedic day (sunrise to sunrise) at a
//  place — the run of tithis, nakshatras, yogas and karanas, the
//  day's special yogas — and every work (activities, samskaras,
//  marriage events) graded for the day with the day-level checks
//  the month calendar uses. Hour-bound rules stay in the checker.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { RouteError } from '@/lib/api/errors'
import { addDays } from 'date-fns'
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz'
import { DEFAULT_AYANAMSHA } from '@/types/astrology'
import { getNakshatra, getTithi, getYoga, varaFromDateStr } from '@/lib/engine/nakshatra'
import { getSunriseSunset, getSunrise } from '@/lib/engine/sunrise'
import {
  dateToJulianDayUtc, findNextKaranaEnd, findNextNakshatraEnd, findNextTithiEnd, findNextYogaEnd,
} from '@/lib/panchang/transitions'
import {
  ACTIVITIES, ACTIVITY_GROUP_OF, EVENTS_NEED_WEDDING, MARRIAGE_EVENTS, SAMSKARAS,
  analyzeMuhurtaM1, bestGood, dayLevelChecks, gradeOf, karanaOf, regionsAt, worstBad,
  type Karana, type M1Input, type M1Region, type M1Status, type M1TodayResult, type M1TodayRun, type M1TodayWork, type M1WorkKind, type M1WorkTopic,
} from '@/lib/engine/muhurtaM1'
import { CACHE_TTL, muhurtaM1TodayCacheKey, redis } from '@/lib/redis'
import { MuhurtaM1QuerySchema, activityInput, m1InputAt, marriageInput, samskaraInput, sidereal } from './muhurtaM1'
import { segmentCuts } from './muhurtaM1Days'

/** The day, the place and the person; the work is left out because every work is graded. */
export const MuhurtaM1TodayQuerySchema = MuhurtaM1QuerySchema.pick({
  date: true, lat: true, lng: true, tz: true, natalNak: true, natalMoon: true, natalLagna: true,
  dashaLord: true, bav: true, birthAt: true, regions: true,
})
type TodayQuery = z.output<typeof MuhurtaM1TodayQuerySchema>

/**
 * Free (and signed-out) users get Muhurta M1 for today only: the day card and the moment
 * check. A day either side is accepted so a clock near midnight is not refused.
 */
export function assertFreeMuhurtaDay(date: string, tz: string, now = new Date()): void {
  const today = formatInTimeZone(now, tz, 'yyyy-MM-dd')
  const gap = Math.abs(Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`))
  if (!(gap <= 86_400_000)) {
    throw new RouteError(403, 'Other days need the Gold plan', { upgradeRequired: true, requiredPlan: 'gold' })
  }
}

const RANK: Record<M1Status, number> = { good: 0, info: 1, caution: 2, avoid: 3 }

export async function getMuhurtaM1Today(q: TodayQuery): Promise<M1TodayResult> {
  const regions = (q.regions ?? regionsAt(q.lat, q.lng)) as M1Region[]
  const key = muhurtaM1TodayCacheKey({ ...q, regions })
  const hit = await redis.get<M1TodayResult>(key)
  if (hit) return hit
  const result = buildMuhurtaM1Today({ ...q, regions })
  await redis.set(key, result, CACHE_TTL.MUHURTA_M1_DAYS)
  return result
}

/** One limb's run from sunrise to the next sunrise: each value with its start and end. */
function limbRun(from: number, to: number, valueAt: (jd: number) => number | string, nextEnd: (jd: number) => Date | null): M1TodayRun[] {
  const out: M1TodayRun[] = []
  let start = from
  for (let i = 0; i < 8 && start < to; i++) {
    const jd = dateToJulianDayUtc(new Date(start + 1000))
    const end = nextEnd(jd)?.getTime() ?? to
    out.push({ value: valueAt(jd), start, end })
    start = end
  }
  return out
}

function elongation(jd: number) {
  const { sun, moon } = sidereal(jd)
  return ((moon - sun) % 360 + 360) % 360
}

export function buildMuhurtaM1Today(q: TodayQuery): M1TodayResult {
  const { sunrise, sunset } = getSunriseSunset(q.date, q.lat, q.lng, q.tz)
  const nextDate = formatInTimeZone(addDays(fromZonedTime(`${q.date}T12:00:00`, q.tz), 1), q.tz, 'yyyy-MM-dd')
  const rise = sunrise.getTime()
  const nextSunrise = getSunrise(nextDate, q.lat, q.lng, q.tz).getTime()
  const cuts = segmentCuts(rise, nextSunrise)
  const base = MuhurtaM1QuerySchema.parse({ date: q.date, time: '12:00', lat: q.lat, lng: q.lng, tz: q.tz })
  const full = { ...base, ...q, purposes: [] as string[] }

  const works: { kind: M1WorkKind; id: string; topic: M1WorkTopic }[] = [
    ...ACTIVITIES.map(id => ({ kind: 'activity' as const, id: id as string, topic: ACTIVITY_GROUP_OF(id) as M1WorkTopic })),
    ...SAMSKARAS.map(id => ({ kind: 'samskara' as const, id: id as string, topic: 'samskaras' as const })),
    ...MARRIAGE_EVENTS.filter(e => !EVENTS_NEED_WEDDING.includes(e)).map(id => ({ kind: 'marriage' as const, id: id as string, topic: 'marriage' as const })),
  ]
  const best = new Map<string, M1TodayWork>()
  const scores = new Map<string, number>()
  const dayYogas: M1TodayResult['dayYogas'] = []
  let month: M1TodayResult['month'] | null = null

  for (let i = 0; i < cuts.length - 1; i++) {
    const mid = new Date((cuts[i] + cuts[i + 1]) / 2)
    const { input, dayDate } = m1InputAt(full, mid)
    const date = formatInTimeZone(mid, q.tz, 'yyyy-MM-dd')
    const time = formatInTimeZone(mid, q.tz, 'HH:mm')
    const plain = analyzeMuhurtaM1(input)
    month ??= plain.facts.month
    for (const c of dayLevelChecks(plain.checks)) {
      if ((c.group !== 'yogas' && c.group !== 'general') || c.status === 'info') continue
      const same = dayYogas.find(d => d.check.id === c.id && JSON.stringify(d.check.params) === JSON.stringify(c.params) && d.end === cuts[i])
      if (same) same.end = cuts[i + 1]
      else dayYogas.push({ check: c, start: cuts[i], end: cuts[i + 1] })
    }

    for (const w of works) {
      const one = { ...full, [w.kind]: w.id }
      const withWork: M1Input = {
        ...input,
        activity: w.kind === 'activity' ? activityInput(one, dayDate) : null,
        samskara: w.kind === 'samskara' ? samskaraInput(one, dayDate) : null,
        marriage: w.kind === 'marriage' ? marriageInput(one, dayDate) : null,
      }
      const checks = dayLevelChecks(analyzeMuhurtaM1(withWork).checks)
      const grade = gradeOf(checks)
      const key = `${w.kind}:${w.id}`
      const score = RANK[grade] * 1000 + checks.filter(c => c.status === 'avoid').length * 10 + checks.filter(c => c.status === 'caution').length
      if (score < (scores.get(key) ?? Infinity)) {
        scores.set(key, score)
        best.set(key, { ...w, grade, start: cuts[i], end: cuts[i + 1], date, time, good: bestGood(checks), bad: worstBad(checks) })
      }
    }
  }

  const tithiAt = (jd: number) => { const { sun, moon } = sidereal(jd); return getTithi(moon, sun).number }
  const karanaAt = (jd: number): Karana => {
    const e = elongation(jd)
    return karanaOf(Math.floor(e / 12) + 1, (e % 12) >= 6 ? 1 : 0)
  }
  return {
    date: q.date,
    vaar: varaFromDateStr(q.date).number,
    sunrise: rise,
    sunset: sunset.getTime(),
    nextSunrise,
    month: month!,
    tithis: limbRun(rise, nextSunrise, tithiAt, jd => findNextTithiEnd(jd, DEFAULT_AYANAMSHA)),
    nakshatras: limbRun(rise, nextSunrise, jd => getNakshatra(sidereal(jd).moon).index, jd => findNextNakshatraEnd(jd, DEFAULT_AYANAMSHA)),
    yogas: limbRun(rise, nextSunrise, jd => { const { sun, moon } = sidereal(jd); return getYoga(sun, moon).number }, jd => findNextYogaEnd(jd, DEFAULT_AYANAMSHA)),
    karanas: limbRun(rise, nextSunrise, karanaAt, jd => findNextKaranaEnd(jd, DEFAULT_AYANAMSHA)),
    dayYogas,
    works: [...best.values()],
  }
}
