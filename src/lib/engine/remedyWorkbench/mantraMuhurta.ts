// ─────────────────────────────────────────────────────────────
//  src/lib/engine/remedyWorkbench/mantraMuhurta.ts
//  The five panchang limbs at local sunrise, for picking the day to
//  start a mantra (graded in mantra.ts). Uses the ephemeris, so the
//  route calls it and hands the raw limbs to buildRemedyWorkbench.
//  Server only (scripts/readingBoundary.mjs).
// ─────────────────────────────────────────────────────────────

import type { AyanamshaMode } from '@/types/astrology'
import { PLANET_IDS, dateToJD, getPlanetPosition } from '@/lib/engine/ephemeris'
import { getSunrise } from '@/lib/engine/sunrise'
import { LUNAR_MASA_NAMES, getLunarMonth } from '@/lib/engine/panchangVishesh'

export interface MantraDayLimbs {
  /** Local date YYYY-MM-DD. */
  date: string
  /** 0 = Sunday … 6 = Saturday. */
  vara: number
  /** 1–30 (1–15 Shukla, 16–30 Krishna; 15 Purnima, 30 Amavasya). */
  tithi: number
  /** 0–26. */
  nakshatra: number
  /** 1–27 (1 = Vishkambha). */
  yoga: number
  /** Index into KARANA_IDS. */
  karana: number
  /** Amanta month, 0 = Chaitra … 11 = Phalguna (approximate; adhika masa not resolved). */
  amanta: number
}

export const KARANA_IDS = ['Kimstughna', 'Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti', 'Shakuni', 'Chatushpada', 'Naga'] as const

const norm = (x: number) => ((x % 360) + 360) % 360

/** Karana index from the Sun–Moon elongation (60 half-tithis per month). */
export function karanaIndex(elongation: number): number {
  const k = Math.floor(norm(elongation) / 6)
  if (k === 0) return 0
  if (k <= 56) return 1 + ((k - 1) % 7)
  return 8 + (k - 57)
}

/** Panchang limbs from sidereal Sun and Moon longitudes. */
export function limbsFromLongitudes(date: string, sun: number, moon: number): MantraDayLimbs {
  const elong = norm(moon - sun)
  const masa = getLunarMonth(sun, moon).amanta
  return {
    date,
    vara: new Date(`${date}T12:00:00Z`).getUTCDay(),
    tithi: Math.floor(elong / 12) + 1,
    nakshatra: Math.floor(norm(moon) / (360 / 27)),
    yoga: Math.floor(norm(sun + moon) / (360 / 27)) + 1,
    karana: karanaIndex(elong),
    amanta: LUNAR_MASA_NAMES.indexOf(masa),
  }
}

/** Limbs at local sunrise on `date` at this place. */
export function mantraDayLimbs(date: string, lat: number, lng: number, tz: string, ayanamsha: AyanamshaMode): MantraDayLimbs {
  const jd = dateToJD(getSunrise(date, lat, lng, tz))
  const sun = getPlanetPosition(jd, PLANET_IDS.Su, true, false, false, ayanamsha).longitude
  const moon = getPlanetPosition(jd, PLANET_IDS.Mo, true, false, false, ayanamsha).longitude
  return limbsFromLongitudes(date, sun, moon)
}
