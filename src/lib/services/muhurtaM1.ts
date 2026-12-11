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
import {
  ACTIVITIES, CARDINALS, DEATH_NEWS, DIKS, YONIS, analyzeMuhurtaM1, M1_PURPOSES, M1_REGIONS, MARRIAGE_EVENTS, SAMSKARAS, SHAKHAS, TRANSIT_PLANETS, VARGAS, VARNAS,
  matchCharts, regionsAt, WORK_NATURES,
  type ActivityId, type Cardinal, type DeathNews, type Dik, type Yoni, type M1ActivityInput, type M1Input, type M1MarriageInput, type M1MarriagePerson, type M1Region, type M1SamskaraInput, type MarriageEventId,
  type TransitPlanet, type VargaId,
} from '@/lib/engine/muhurtaM1'
import { m1GeneralInput } from './muhurtaM1General'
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
  /** Natal Moon's sidereal longitude (Chapter 4 transit, Janma rashi). */
  natalMoon: optionalNumber(z.coerce.number().min(0).lt(360)),
  /** Natal lagna sign 1–12 (coronation lagna-from-natal and natal lagna lord). */
  natalLagna: optionalNumber(z.coerce.number().int().min(1).max(12)),
  /** Running Vimshottari mahadasha lord at the muhurta (Su…Sa, Ra, Ke). */
  dashaLord: z.enum(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']).optional(),
  /** Ashtakavarga bindus: 7 planets (Su … Sa) × 12 signs, one digit each. */
  bav: z.string().regex(/^[0-8]{84}$/).optional(),
  /** Birth instant (epoch ms) of the chart, for the samskara's age window and Janma masa. */
  birthAt: optionalNumber(z.coerce.number().int()),
  samskara: z.enum(SAMSKARAS as unknown as [string, ...string[]]).optional(),
  sex: z.enum(['male', 'female']).optional(),
  varna: z.enum(VARNAS as unknown as [string, ...string[]]).optional(),
  shakha: z.enum(SHAKHAS as unknown as [string, ...string[]]).optional(),
  eldest: z.enum(['0', '1']).optional(),
  pregnant: z.enum(['0', '1']).optional(),
  /** Chapter 6: the marriage event, the bride's and groom's charts and the wedding day. */
  marriage: z.enum(MARRIAGE_EVENTS as unknown as [string, ...string[]]).optional(),
  brideMoon: optionalNumber(z.coerce.number().min(0).lt(360)),
  groomMoon: optionalNumber(z.coerce.number().min(0).lt(360)),
  brideLagna: optionalNumber(z.coerce.number().int().min(1).max(12)),
  groomLagna: optionalNumber(z.coerce.number().int().min(1).max(12)),
  brideBav: z.string().regex(/^[0-8]{84}$/).optional(),
  groomBav: z.string().regex(/^[0-8]{84}$/).optional(),
  brideVarga: z.enum(VARGAS as unknown as [string, ...string[]]).optional(),
  groomVarga: z.enum(VARGAS as unknown as [string, ...string[]]).optional(),
  eldestBoth: z.enum(['0', '1']).optional(),
  wedding: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  /** Chapters 7–11: the activity, death news, master/servant, direction and door. */
  activity: z.enum(ACTIVITIES as unknown as [string, ...string[]]).optional(),
  news: z.enum(DEATH_NEWS as unknown as [string, ...string[]]).optional(),
  masterMoon: optionalNumber(z.coerce.number().min(0).lt(360)),
  servantMoon: optionalNumber(z.coerce.number().min(0).lt(360)),
  animal: z.enum(YONIS as unknown as [string, ...string[]]).optional(),
  direction: z.enum(DIKS as unknown as [string, ...string[]]).optional(),
  door: z.enum(CARDINALS as unknown as [string, ...string[]]).optional(),
  pindaLength: optionalNumber(z.coerce.number().positive().max(1e6)),
  pindaWidth: optionalNumber(z.coerce.number().positive().max(1e6)),
  houseVarna: z.enum(['brahmin', 'kshatriya', 'vaishya', 'shudra', 'outcaste']).optional(),
  villageSector: z.enum(['center', 'east', 'se', 'south', 'sw', 'west', 'nw', 'north', 'ne']).optional(),
  /** First day of menstruation (Garbhadhana) and day of conception (Punsavana, Seemanta). */
  menses: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  conception: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  conceptionLagna: optionalNumber(z.coerce.number().int().min(1).max(12)),
  /** Chapter 3 regions; left out → from the place. */
  regions: z
    .string()
    .optional()
    .transform(s => (s == null ? undefined : s.split(',').map(x => x.trim()).filter(Boolean)))
    .pipe(z.array(z.enum(M1_REGIONS as unknown as [string, ...string[]])).max(M1_REGIONS.length).optional()),
})

function optionalNumber<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess(v => (v === '' || v == null ? undefined : v), schema.optional())
}

const MODE: AyanamshaMode = DEFAULT_AYANAMSHA
const DAY_MS = 86_400_000
const NAK_SPAN = 360 / 27

/** Whole days between two local calendar dates (YYYY-MM-DD). */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

function lagnaSignAt(jd: number, lat: number, lng: number): number {
  const lon = toSidereal(getAscendant(jd, lat, lng).ascendant, getAyanamsha(jd, MODE))
  return Math.floor((((lon % 360) + 360) % 360) / 30)
}

/** Rising and setting times of the lagna running at jd (lagna gandanta). */
function lagnaSpan(jd: number, lat: number, lng: number): { start: number; end: number } | null {
  const k0 = lagnaSignAt(jd, lat, lng)
  const step = 2 / 1440
  const edge = (dir: 1 | -1) => {
    let a = jd
    let b = jd + dir * step
    for (let i = 0; i < 120 && lagnaSignAt(b, lat, lng) === k0; i++) { a = b; b += dir * step }
    if (lagnaSignAt(b, lat, lng) === k0) return null
    while (Math.abs(b - a) > 1 / 86400 * 10) {
      const m = (a + b) / 2
      if (lagnaSignAt(m, lat, lng) === k0) a = m
      else b = m
    }
    return jdToMs(b)
  }
  const start = edge(-1)
  const end = edge(1)
  return start != null && end != null ? { start, end } : null
}

const jdToMs = (jd: number) => (jd - 2440587.5) * DAY_MS

function parseBav(bav: string | undefined): M1Input['bav'] {
  if (!bav) return undefined
  const ids = TRANSIT_PLANETS.slice(0, 7) as TransitPlanet[]
  return Object.fromEntries(ids.map((id, i) => [id, [...bav.slice(i * 12, i * 12 + 12)].map(Number)]))
}

export function sidereal(jd: number) {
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

function marriagePerson(moon: number | undefined, lagna: number | undefined, bav: string | undefined): M1MarriagePerson | null {
  return moon == null ? null : { natalMoonLon: moon, natalLagnaSign: lagna ?? null, bav: parseBav(bav) }
}

export function marriageInput(q: z.output<typeof MuhurtaM1QuerySchema>, dayDate: string): M1MarriageInput | null {
  if (!q.marriage) return null
  return {
    event: q.marriage as MarriageEventId,
    bride: marriagePerson(q.brideMoon, q.brideLagna, q.brideBav),
    groom: marriagePerson(q.groomMoon, q.groomLagna, q.groomBav),
    eldestBoth: q.eldestBoth === '1',
    daysFromWedding: q.wedding ? daysBetween(q.wedding, dayDate) : null,
  }
}

/** Koota matching when both charts are in (Chapter 6). */
function matchingFor(q: z.output<typeof MuhurtaM1QuerySchema>) {
  if (q.brideMoon == null || q.groomMoon == null) return null
  return matchCharts(
    { moonLon: q.brideMoon, varga: (q.brideVarga as VargaId | undefined) ?? null },
    { moonLon: q.groomMoon, varga: (q.groomVarga as VargaId | undefined) ?? null },
  )
}

export function samskaraInput(q: z.output<typeof MuhurtaM1QuerySchema>, dayDate: string): M1SamskaraInput | null {
  if (!q.samskara) return null
  const birthDate = q.birthAt != null ? formatInTimeZone(new Date(q.birthAt), q.tz, 'yyyy-MM-dd') : null
  return {
    id: q.samskara as M1SamskaraInput['id'],
    sex: (q.sex as M1SamskaraInput['sex']) ?? null,
    varna: (q.varna as M1SamskaraInput['varna']) ?? null,
    shakha: (q.shakha as M1SamskaraInput['shakha']) ?? null,
    eldest: q.eldest === '1',
    motherPregnant: q.pregnant === '1',
    daysSinceBirth: birthDate ? daysBetween(birthDate, dayDate) : null,
    // The night of the first day of menstruation is night 1.
    night: q.menses ? daysBetween(q.menses, dayDate) + 1 : null,
    daysSinceConception: q.conception ? daysBetween(q.conception, dayDate) : null,
    conceptionLagna: q.conceptionLagna ?? null,
    birthMonth: q.birthAt != null ? lunarMonth(dateToJulianDayUtc(new Date(q.birthAt))).index : null,
  }
}

export function activityInput(q: z.output<typeof MuhurtaM1QuerySchema>, dayDate: string): M1ActivityInput | null {
  if (!q.activity) return null
  const birthDate = q.birthAt != null ? formatInTimeZone(new Date(q.birthAt), q.tz, 'yyyy-MM-dd') : null
  return {
    id: q.activity as ActivityId,
    news: (q.news as DeathNews | undefined) ?? null,
    master: q.masterMoon != null ? { moonLon: q.masterMoon } : null,
    servant: q.servantMoon != null ? { moonLon: q.servantMoon } : null,
    animal: (q.animal as Yoni | undefined) ?? null,
    direction: (q.direction as Dik | undefined) ?? null,
    door: (q.door as Cardinal | undefined) ?? null,
    pindaLength: q.pindaLength ?? null,
    pindaWidth: q.pindaWidth ?? null,
    varna: (q.houseVarna as M1ActivityInput['varna']) ?? null,
    villageSector: (q.villageSector as M1ActivityInput['villageSector']) ?? null,
    birthMonth: q.birthAt != null ? lunarMonth(dateToJulianDayUtc(new Date(q.birthAt))).index : null,
    daysSinceBirth: birthDate ? daysBetween(birthDate, dayDate) : null,
  }
}

/** One step later than a slot start, so the moment sits inside that slot. */
const NEXT_STEP_MS = 60_000

/**
 * The moment's analysis, and when it is to be avoided, the first later muhurta
 * slot of the same Vedic day that is not (Chapter 15: when time is short).
 */
export function getMuhurtaM1(q: z.output<typeof MuhurtaM1QuerySchema>) {
  const at = fromZonedTime(`${q.date}T${q.time}:00`, q.tz)
  if (Number.isNaN(at.getTime())) throw new RouteError(400, 'Invalid date or time')
  const result = analyzeAt(q, at)
  let next: { at: number; verdict: 'good' | 'caution' } | null = null
  if (result.verdict === 'avoid') {
    for (const slot of result.muhurtas) {
      if (slot.start <= result.at) continue
      const later = analyzeAt(q, new Date(slot.start + NEXT_STEP_MS))
      if (later.verdict !== 'avoid') {
        next = { at: later.at, verdict: later.verdict }
        break
      }
    }
  }
  return { ...result, next }
}

/** The moment without the look-ahead (the month calendar checks many moments). */
export function getMuhurtaM1Moment(q: z.output<typeof MuhurtaM1QuerySchema>) {
  const at = fromZonedTime(`${q.date}T${q.time}:00`, q.tz)
  if (Number.isNaN(at.getTime())) throw new RouteError(400, 'Invalid date or time')
  return analyzeAt(q, at)
}

function analyzeAt(q: z.output<typeof MuhurtaM1QuerySchema>, at: Date) {
  const { input, dayDate, regions } = m1InputAt(q, at)
  return { ...analyzeMuhurtaM1(input), at: input.at, dayDate, regions, regionsAuto: q.regions == null, matching: matchingFor(q) }
}

/** All the astronomy for one moment, as the engine's input, with its Vedic day. */
export function m1InputAt(q: z.output<typeof MuhurtaM1QuerySchema>, at: Date): { input: M1Input; dayDate: string; regions: M1Region[] } {
  // The Vedic day runs sunrise → next sunrise; before sunrise belongs to the previous day.
  const date = formatInTimeZone(at, q.tz, 'yyyy-MM-dd')
  let dayDate = date
  let { sunrise, sunset } = getSunriseSunset(dayDate, q.lat, q.lng, q.tz)
  if (at < sunrise) {
    dayDate = formatInTimeZone(addDays(fromZonedTime(`${date}T12:00:00`, q.tz), -1), q.tz, 'yyyy-MM-dd')
    ;({ sunrise, sunset } = getSunriseSunset(dayDate, q.lat, q.lng, q.tz))
  }
  const nextDate = formatInTimeZone(addDays(fromZonedTime(`${dayDate}T12:00:00`, q.tz), 1), q.tz, 'yyyy-MM-dd')
  const nextSunrise = getSunrise(nextDate, q.lat, q.lng, q.tz)

  const jd = dateToJulianDayUtc(at)
  const { sun, moon, ayan } = sidereal(jd)
  const tithi = getTithi(moon, sun)
  const elong = ((moon - sun) % 360 + 360) % 360
  const regions = (q.regions ?? regionsAt(q.lat, q.lng)) as M1Region[]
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
    planets: getPanchangPlanetSnapshot(jd, MODE).map(p => ({ id: p.id, sign: Math.floor(p.longitude / 30) + 1, lon: p.longitude, retro: p.retro })),
    natalNak: q.natalNak ?? (q.natalMoon != null ? Math.floor(q.natalMoon / NAK_SPAN) : null),
    natalMoonSign: q.natalMoon != null ? Math.floor(q.natalMoon / 30) + 1 : null,
    natalLagnaSign: q.natalLagna ?? null,
    dashaLord: (q.dashaLord as M1Input['dashaLord']) ?? null,
    bav: parseBav(q.bav),
    lagnaLon,
    lagnaSpan: lagnaSpan(jd, q.lat, q.lng),
    samskara: samskaraInput(q, dayDate),
    marriage: marriageInput(q, dayDate),
    activity: activityInput(q, dayDate),
    nature: (q.nature as M1Input['nature']) ?? null,
    purposes: q.purposes as M1Input['purposes'],
    regions,
    general: m1GeneralInput(at.getTime(), { lat: q.lat, lng: q.lng, tz: q.tz }, MODE),
  }

  return { input, dayDate, regions }
}
