// ─────────────────────────────────────────────────────────────
//  src/lib/services/muhurtaM1.ts
//  Muhurta M1: gathers the astronomy for one moment and place
//  (limb start / end times, sunrises, amanta month with Adhika /
//  Kshaya, Sankranti, lagna, planets) and runs the pure M1 engine.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { addDays } from 'date-fns'
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz'
import { DEFAULT_AYANAMSHA, type AyanamshaMode } from '@/types/astrology'
import { getAscendant, getAyanamsha, getPlanetPosition, SWISSEPH_IDS, toSidereal } from '@/lib/engine/ephemeris'
import { getNakshatra, getTithi, getYoga, varaFromDateStr } from '@/lib/engine/nakshatra'
import { getSunriseSunset, getSunrise } from '@/lib/engine/sunrise'
import { getPanchangPlanetSnapshot } from '@/lib/panchang/planets-snapshot'
import {
  dateToJulianDayUtc, findKaranaStart, findNakshatraStart, findNextKaranaEnd,
  findNextNakshatraEnd, findNextTithiEnd, findNextYogaEnd, findTithiStart, findYogaStart,
} from '@/lib/panchang/transitions'
import { analyzeMuhurtaM1, M1_PURPOSES, WORK_NATURES, type M1Input } from '@/lib/engine/muhurtaM1'
import { isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE } from '@/lib/validation/timezone'
import { RouteError } from '@/lib/api/errors'

export const MuhurtaM1QuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format: YYYY-MM-DD'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Format: HH:mm'),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  tz: z.string().refine(isValidTimeZone, UNKNOWN_TIMEZONE_MESSAGE).default('Asia/Kolkata'),
  natalNak: z.preprocess(
    v => (v === '' || v == null ? undefined : v),
    z.coerce.number().int().min(0).max(26).optional(),
  ),
  nature: z.enum(WORK_NATURES as unknown as [string, ...string[]]).optional(),
  purposes: z
    .string()
    .default('')
    .transform(s => s.split(',').map(x => x.trim()).filter(Boolean))
    .pipe(z.array(z.enum(M1_PURPOSES as unknown as [string, ...string[]])).max(M1_PURPOSES.length)),
})

const MODE: AyanamshaMode = DEFAULT_AYANAMSHA

function sidereal(jd: number) {
  const ayan = getAyanamsha(jd, MODE)
  return {
    sun: toSidereal(getPlanetPosition(jd, SWISSEPH_IDS.Su).longitude, ayan),
    moon: toSidereal(getPlanetPosition(jd, SWISSEPH_IDS.Mo).longitude, ayan),
    ayan,
  }
}

function elongation(jd: number): number {
  const { sun, moon } = sidereal(jd)
  return ((moon - sun) % 360 + 360) % 360
}

/** New moon near a guess: bisect the signed elongation through 0 within ±2 days. */
function newMoonNear(jdGuess: number): number {
  const signed = (jd: number) => {
    const e = elongation(jd)
    return e > 180 ? e - 360 : e
  }
  let low = jdGuess - 2
  let high = jdGuess + 2
  // Bring the bracket to one side of the wrap: below 0 at low, above 0 at high.
  for (let i = 0; i < 48 && signed(low) > 0; i++) low -= 0.25
  for (let i = 0; i < 48 && signed(high) < 0; i++) high += 0.25
  while (high - low > 1 / 1440) {
    const mid = (low + high) / 2
    if (signed(mid) < 0) low = mid
    else high = mid
  }
  return high
}

function sunSign(jd: number): number {
  return Math.floor(sidereal(jd).sun / 30) + 1
}

/** Amanta month (0 = Chaitra) holding jd, and whether it is Adhika (no Sankranti) or Kshaya (two). */
function lunarMonth(jd: number): { index: number; adhika: boolean; kshaya: boolean } {
  const e = elongation(jd)
  const prev = newMoonNear(jd - e / 12.19)
  const next = newMoonNear(prev + 29.53)
  const s0 = sunSign(prev)
  const s1 = sunSign(next)
  const sankrantis = (s1 - s0 + 12) % 12
  return { index: s0 % 12, adhika: sankrantis === 0, kshaya: sankrantis >= 2 }
}

function requireTime(d: Date | null, what: string): number {
  if (!d) throw new RouteError(500, `Could not find the ${what} time`)
  return d.getTime()
}

export function getMuhurtaM1(q: z.output<typeof MuhurtaM1QuerySchema>) {
  const at = fromZonedTime(`${q.date}T${q.time}:00`, q.tz)
  if (Number.isNaN(at.getTime())) throw new RouteError(400, 'Invalid date or time')

  // The Vedic day runs sunrise → next sunrise; before sunrise belongs to the previous day.
  let dayDate = q.date
  let { sunrise, sunset } = getSunriseSunset(dayDate, q.lat, q.lng, q.tz)
  if (at < sunrise) {
    dayDate = formatInTimeZone(addDays(fromZonedTime(`${q.date}T12:00:00`, q.tz), -1), q.tz, 'yyyy-MM-dd')
    ;({ sunrise, sunset } = getSunriseSunset(dayDate, q.lat, q.lng, q.tz))
  }
  const nextDate = formatInTimeZone(addDays(fromZonedTime(`${dayDate}T12:00:00`, q.tz), 1), q.tz, 'yyyy-MM-dd')
  const nextSunrise = getSunrise(nextDate, q.lat, q.lng, q.tz)

  const jd = dateToJulianDayUtc(at)
  const { sun, moon, ayan } = sidereal(jd)
  const tithi = getTithi(moon, sun)
  const elong = ((moon - sun) % 360 + 360) % 360
  const lagnaLon = toSidereal(getAscendant(jd, q.lat, q.lng).ascendant, ayan)

  const input: M1Input = {
    at: at.getTime(),
    sunrise: sunrise.getTime(),
    sunset: sunset.getTime(),
    nextSunrise: nextSunrise.getTime(),
    vaar: varaFromDateStr(dayDate).number,
    sunLon: sun,
    moonLon: moon,
    tithi: {
      number: tithi.number,
      start: requireTime(findTithiStart(jd, MODE), 'tithi start'),
      end: requireTime(findNextTithiEnd(jd, MODE), 'tithi end'),
    },
    nakshatra: {
      index: getNakshatra(moon).index,
      start: requireTime(findNakshatraStart(jd, MODE), 'nakshatra start'),
      end: requireTime(findNextNakshatraEnd(jd, MODE), 'nakshatra end'),
    },
    yoga: {
      number: getYoga(sun, moon).number,
      start: requireTime(findYogaStart(jd, MODE), 'yoga start'),
      end: requireTime(findNextYogaEnd(jd, MODE), 'yoga end'),
    },
    karana: {
      start: requireTime(findKaranaStart(jd, MODE), 'karana start'),
      end: requireTime(findNextKaranaEnd(jd, MODE), 'karana end'),
      half: (elong % 12) >= 6 ? 1 : 0,
    },
    month: lunarMonth(jd),
    sankrantiDay: sunSign(dateToJulianDayUtc(sunrise)) !== sunSign(dateToJulianDayUtc(nextSunrise)),
    lagnaSign: Math.floor((((lagnaLon % 360) + 360) % 360) / 30) + 1,
    planets: getPanchangPlanetSnapshot(jd, MODE).map(p => ({ id: p.id, sign: Math.floor(p.longitude / 30) + 1 })),
    natalNak: q.natalNak ?? null,
    nature: (q.nature as M1Input['nature']) ?? null,
    purposes: q.purposes as M1Input['purposes'],
  }

  return { ...analyzeMuhurtaM1(input), at: input.at, dayDate }
}
