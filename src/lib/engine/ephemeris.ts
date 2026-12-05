import sweph from 'sweph'
import fs from 'fs'
import path from 'path'
import { DEFAULT_AYANAMSHA, type GrahaId, type AyanamshaMode, type PlanetPosition } from '@/types/astrology'

const ephePath = process.env.EPHE_PATH
  ? path.resolve(process.env.EPHE_PATH)
  : path.resolve(process.cwd(), 'ephe')

sweph.set_ephe_path(ephePath)

// One-time visibility on Render/OOM incidents when sepl_*.se1 is missing from the deploy tree.
try {
  const needed = ['sepl_18.se1', 'semo_18.se1', 'seas_18.se1']
  const missing = needed.filter((f) => !fs.existsSync(path.join(ephePath, f)))
  if (missing.length) {
    console.warn(`[ephemeris] Missing SwissEph files in ${ephePath}: ${missing.join(', ')} — using Moshier fallback (slower, more RAM)`)
  }
} catch {
  /* ignore fs errors during module init */
}

const C = sweph.constants

export const PLANET_IDS: Record<Exclude<GrahaId, 'Ke'>, number> = {
  Su: C.SE_SUN,   Mo: C.SE_MOON,    Ma: C.SE_MARS,
  Me: C.SE_MERCURY, Ju: C.SE_JUPITER, Ve: C.SE_VENUS,
  Sa: C.SE_SATURN,  Ra: C.SE_MEAN_NODE, // Default, will be overridden by settings
  Ur: C.SE_URANUS,  Ne: C.SE_NEPTUNE,  Pl: C.SE_PLUTO,
}

export const NODE_IDS = {
  mean: C.SE_MEAN_NODE,
  true: C.SE_TRUE_NODE,
}

export const SWISSEPH_IDS = PLANET_IDS  // backward compat

const AYANAMSHA_IDS: Record<AyanamshaMode, number> = {
  lahiri:      C.SE_SIDM_LAHIRI,
  true_chitra: C.SE_SIDM_TRUE_CITRA,
  true_revati: C.SE_SIDM_TRUE_REVATI,
  true_pushya: C.SE_SIDM_TRUE_PUSHYA,
  raman:       C.SE_SIDM_RAMAN,
  usha_shashi: C.SE_SIDM_USHASHASHI,
  yukteshwar:  C.SE_SIDM_YUKTESHWAR,
  krishnamurti: C.SE_SIDM_KRISHNAMURTI,
  lahiri_vp285: C.SE_SIDM_LAHIRI_VP285,
}

/** Modes returned as true ayanamsha (with nutation) instead of mean. */
const TRUE_AYANAMSHA_MODES: ReadonlySet<AyanamshaMode> = new Set(['lahiri_vp285'])

export const FLAGS_TROPICAL = C.SEFLG_SWIEPH | C.SEFLG_SPEED
export const FLAGS_SIDEREAL = C.SEFLG_SWIEPH | C.SEFLG_SPEED | C.SEFLG_SIDEREAL

export function toJulianDay(y: number, m: number, d: number, h: number): number {
  return sweph.julday(y, m, d, h, C.SE_GREG_CAL)
}

export function localToUT(hour: number, min: number, sec: number, utcOffset: number): number {
  return (hour + min / 60 + sec / 3600) - utcOffset
}

/**
 * Sidereal position via tropical longitude minus ayanamsha.
 * Matches houses, panchang, and JHora-style Lahiri (not SEFLG_SIDEREAL alone).
 */
export function getPlanetPositionSidereal(
  jd: number,
  planetId: number,
  ayanamsha: number,
  isEquatorial = false,
  isHeliocentric = false,
): PlanetPosition {
  const trop = getPlanetPosition(jd, planetId, false, isEquatorial, isHeliocentric)
  return {
    ...trop,
    longitude: toSidereal(trop.longitude, ayanamsha),
  }
}

function hasPlanetCalcData(r: { data?: unknown }): boolean {
  return Array.isArray(r?.data) && r.data.length >= 4 && Number.isFinite(Number(r.data[0]))
}

/**
 * Planet position. With `isSidereal`, the longitude is tropical − the given
 * ayanamsha (default: app default) — never Swiss Ephemeris' global sidereal
 * mode, which holds whatever ayanamsha the last request set (equatorial sidereal
 * sets that mode for the call).
 */
export function getPlanetPosition(
  jd: number,
  planetId: number,
  isSidereal = false,
  isEquatorial = false,
  isHeliocentric = false,
  ayanamshaMode: AyanamshaMode = DEFAULT_AYANAMSHA,
): PlanetPosition {
  if (isSidereal && !isEquatorial) {
    const trop = getPlanetPosition(jd, planetId, false, false, isHeliocentric)
    return { ...trop, longitude: toSidereal(trop.longitude, getAyanamsha(jd, ayanamshaMode)) }
  }
  // Sidereal + equatorial goes through SEFLG_SIDEREAL, which reads the global sidereal
  // mode: set it to this call's ayanamsha first (calc_ut is synchronous, so nothing interleaves).
  if (isSidereal) sweph.set_sid_mode(AYANAMSHA_IDS[ayanamshaMode], 0, 0)
  let flags = isSidereal ? FLAGS_SIDEREAL : FLAGS_TROPICAL
  if (isEquatorial) flags |= C.SEFLG_EQUATORIAL
  if (isHeliocentric) flags |= C.SEFLG_HELCTR

  let r = sweph.calc_ut(jd, planetId, flags) as any

  // SwissEph may return coordinates AND a "file not found … using Moshier" warning.
  // Only fall back / throw when we do not have usable data.
  if (!hasPlanetCalcData(r) && typeof r?.error === 'string' && r.error.includes('not found')) {
    const fallbackFlags = flags & ~C.SEFLG_SWIEPH
    r = sweph.calc_ut(jd, planetId, fallbackFlags) as any
  }

  if (!hasPlanetCalcData(r)) {
    throw new Error(`sweph error planet ${planetId}: ${r?.error || 'no position data'}`)
  }

  // r.data[0]=lon(RA), r.data[1]=lat(Dec), r.data[2]=dist, r.data[3]=speed
  const lon   = r.data[0]
  const lat   = r.data[1]
  const dist  = r.data[2]
  const speed = r.data[3]
  return {
    longitude: lon,
    latitude:  lat,
    distance:  dist,
    speed:     speed,
    isRetro:   speed < 0,
  }
}

export function getAyanamsha(jd: number, mode: AyanamshaMode): number {
  sweph.set_sid_mode(AYANAMSHA_IDS[mode], 0, 0)
  if (TRUE_AYANAMSHA_MODES.has(mode)) {
    const t = sweph.get_ayanamsa_ex_ut(jd, C.SEFLG_SWIEPH) as any
    return typeof t === 'number' ? t : t.data
  }
  const r = sweph.get_ayanamsa_ut(jd) as any
  return typeof r === 'number' ? r : r.data?.[0] ?? r.data ?? r
}

export function toSidereal(tropical: number, ayanamsha: number): number {
  return ((tropical - ayanamsha) + 360) % 360
}

export function signOf(lon: number): number {
  return Math.floor(((lon % 360) + 360) % 360 / 30) + 1
}

export function degreeInSign(lon: number): number {
  return ((lon % 360) + 360) % 360 % 30
}

export function nakshatraOf(lon: number): number {
  const normalized = ((lon % 360) + 360) % 360
  if (isNaN(normalized)) return 0
  const index = Math.floor(normalized / (360 / 27))
  return Math.min(26, Math.max(0, index))
}

export function padaOf(lon: number): number {
  const normalized = ((lon % 360) + 360) % 360
  if (isNaN(normalized)) return 1
  const nak = 360 / 27
  const pada = Math.floor((normalized % nak) / (nak / 4)) + 1
  return Math.min(4, Math.max(1, pada))
}

export function ketuLongitude(rahuLon: number): number {
  return (rahuLon + 180) % 360
}

export function getAscendant(jd: number, lat: number, lng: number, hsys = 'W') {
  let r = sweph.houses(jd, lat, lng, hsys) as any
  
  // Fallback if SwissEph files are missing (houses also use them for obliquity etc)
  if (r.error && r.error.includes('not found')) {
    // There isn't a direct 'no-swieph' flag for houses in the node wrapper usually,
    // but often it falls back automatically or we can try with a different house system.
    // However, sweph.houses usually just works with Moshier if files are missing, 
    // but the error might still be reported.
  }

  if (r.error) throw new Error(`houses error: ${r.error}`)
  return {
    ascendant: r.ascendant ?? r.data?.ascendant ?? 0,
    mc:        r.mc        ?? r.data?.mc        ?? 0,
    cusps:     r.cusps     ?? r.data?.cusps     ?? [],
  }
}

export function isCombust(id: GrahaId, planetLon: number, sunLon: number): boolean {
  const orbs: Partial<Record<GrahaId, number>> = {
    Mo:12, Ma:17, Me:14, Ju:11, Ve:10, Sa:15
  }
  const orb = orbs[id]
  if (!orb) return false
  let diff = Math.abs(planetLon - sunLon) % 360
  if (diff > 180) diff = 360 - diff
  return diff < orb
}

export function jdToDate(jd: number): Date {
  const r = sweph.revjul(jd, C.SE_GREG_CAL) as any
  const h = Math.floor(r.hour), mn = Math.floor((r.hour - h) * 60)
  const s = Math.round(((r.hour - h) * 60 - mn) * 60)
  return new Date(Date.UTC(r.year, r.month - 1, r.day, h, mn, s))
}

export function dateToJD(date: Date): number {
  return toJulianDay(
    date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(),
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600,
  )
}

/**
 * Free Swiss Ephemeris memory buffers.
 * Useful on memory-constrained environments (like Render Free Tier)
 * to prevent OOM errors when calculating multiple charts.
 *
 * swe_close() resets ephe path — must re-set it or later charts miss sepl_*.se1
 * and fall back to slow Moshier (or throw on warning strings).
 */
export function cleanupEphemeris(): void {
  if (typeof sweph.close === 'function') {
    sweph.close()
  }
  sweph.set_ephe_path(ephePath)
}