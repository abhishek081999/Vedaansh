// ─────────────────────────────────────────────────────────────
//  src/lib/engine/finance/marketSky.ts
//  The sky for the market calendar: one sample a day, the new and full
//  moons, and the month's sign changes, stations and combustions.
//  Server-side (ephemeris). The rules (market.ts) are pure and take this
//  object, so tests can feed a sky by hand.
//
//  Daily samples are taken at 00:30 UTC (06:00 IST, about sunrise in
//  India), the moment the Indian trade almanacs read the day from.
//  Event times are found to the minute by bisection.
// ─────────────────────────────────────────────────────────────

import { DEFAULT_AYANAMSHA, type AyanamshaMode } from '@/types/astrology'
import { NODE_IDS, PLANET_IDS, dateToJD, getPlanetPosition, isCombust, jdToDate, ketuLongitude } from '@/lib/engine/ephemeris'

export type MarketGraha = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export const MARKET_GRAHAS: readonly MarketGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

export interface MPos {
  /** Sidereal longitude. */
  lon: number
  /** Degrees a day; negative when retrograde. */
  speed: number
}

export type MSky = Record<MarketGraha, MPos>

export interface MarketDay {
  /** 'YYYY-MM-DD' (UTC date of the 00:30 UTC sample). */
  date: string
  pos: MSky
}

export interface MarketLunation {
  kind: 'new' | 'full'
  /** ISO time of the exact conjunction / opposition. */
  at: string
  pos: MSky
}

export type SkyEventKind = 'ingress' | 'station-retro' | 'station-direct' | 'combust-start' | 'combust-end'

export interface MarketSkyEvent {
  kind: SkyEventKind
  planet: MarketGraha
  /** ISO time. Combustion is found to the day. */
  at: string
  /** Sign entered (ingress) or the sign the planet stands in. */
  sign: number
}

export interface MarketEclipse {
  max: string
  kind: 'solar' | 'lunar'
  sign: number
}

export interface MarketSkyInput {
  days: MarketDay[]
  lunations: MarketLunation[]
  events: MarketSkyEvent[]
  eclipses: MarketEclipse[]
}

const SAMPLE_HOUR_UTC = 0.5
const STATIONARY: readonly MarketGraha[] = ['Ma', 'Me', 'Ju', 'Ve', 'Sa']
const INGRESS: readonly MarketGraha[] = ['Su', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra']
const COMBUST: readonly MarketGraha[] = ['Ma', 'Me', 'Ju', 'Ve', 'Sa']

const signOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30) + 1
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180

function skyAt(jd: number, ayanamsha: AyanamshaMode, nodeMode: 'true' | 'mean'): MSky {
  const out = {} as MSky
  for (const id of ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const) {
    const p = getPlanetPosition(jd, PLANET_IDS[id], true, false, false, ayanamsha)
    out[id] = { lon: p.longitude, speed: p.speed }
  }
  const ra = getPlanetPosition(jd, nodeMode === 'mean' ? NODE_IDS.mean : NODE_IDS.true, true, false, false, ayanamsha)
  out.Ra = { lon: ra.longitude, speed: ra.speed }
  out.Ke = { lon: ketuLongitude(ra.longitude), speed: ra.speed }
  return out
}

/** Smallest jd in [a, b] where f changes sign, to about a minute. */
function bisect(f: (jd: number) => number, a: number, b: number): number {
  let fa = f(a)
  for (let i = 0; i < 24 && b - a > 1 / 1440; i++) {
    const m = (a + b) / 2
    const fm = f(m)
    if ((fa <= 0) === (fm <= 0)) { a = m; fa = fm } else b = m
  }
  return (a + b) / 2
}

const iso = (jd: number) => jdToDate(jd).toISOString()

/** Samples `days` days from the UTC date of `start`. */
export function sampleMarketSky(
  start: Date,
  days: number,
  eclipses: MarketEclipse[] = [],
  ayanamsha: AyanamshaMode = DEFAULT_AYANAMSHA,
  nodeMode: 'true' | 'mean' = 'true',
): MarketSkyInput {
  const lon = (jd: number, id: MarketGraha) => skyAt(jd, ayanamsha, nodeMode)[id].lon
  const out: MarketSkyInput = { days: [], lunations: [], events: [], eclipses }
  const jds: number[] = []
  for (let i = 0; i <= days; i++) {
    const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i, 0, 30))
    const jd = dateToJD(d)
    jds.push(jd)
    if (i < days) out.days.push({ date: d.toISOString().slice(0, 10), pos: skyAt(jd, ayanamsha, nodeMode) })
  }
  const last = skyAt(jds[days], ayanamsha, nodeMode)
  const sky = (i: number) => (i < days ? out.days[i].pos : last)

  for (let i = 0; i < days; i++) {
    const a = jds[i], b = jds[i + 1], pa = sky(i), pb = sky(i + 1)

    // New moon: elongation crosses 0; full moon: crosses 180.
    for (const [kind, target] of [['new', 0], ['full', 180]] as const) {
      const ea = wrap180(pa.Mo.lon - pa.Su.lon - target)
      const eb = wrap180(pb.Mo.lon - pb.Su.lon - target)
      if (ea < 0 && eb >= 0) {
        const jd = bisect(j => wrap180(lon(j, 'Mo') - lon(j, 'Su') - target), a, b)
        out.lunations.push({ kind, at: iso(jd), pos: skyAt(jd, ayanamsha, nodeMode) })
      }
    }

    for (const id of INGRESS) {
      const sa = signOf(pa[id].lon), sb = signOf(pb[id].lon)
      if (sa === sb) continue
      // Signed distance past the cusp being crossed: the new sign's start going forward, the old sign's start going back.
      const retro = pb[id].speed < 0
      const cusp = retro ? (sa - 1) * 30 : (sb - 1) * 30
      const jd = bisect(j => (retro ? wrap180(cusp - lon(j, id)) : wrap180(lon(j, id) - cusp)), a, b)
      out.events.push({ kind: 'ingress', planet: id, at: iso(jd), sign: sb })
    }

    for (const id of STATIONARY) {
      if ((pa[id].speed < 0) === (pb[id].speed < 0)) continue
      const goingRetro = pb[id].speed < 0
      const jd = bisect(j => {
        const s = getPlanetPosition(j, PLANET_IDS[id as Exclude<MarketGraha, 'Ke' | 'Ra'>], true, false, false, ayanamsha).speed
        return goingRetro ? -s : s
      }, a, b)
      out.events.push({ kind: goingRetro ? 'station-retro' : 'station-direct', planet: id, at: iso(jd), sign: signOf(pb[id].lon) })
    }

    for (const id of COMBUST) {
      const ca = isCombust(id, pa[id].lon, pa.Su.lon), cb = isCombust(id, pb[id].lon, pb.Su.lon)
      if (ca === cb) continue
      out.events.push({ kind: cb ? 'combust-start' : 'combust-end', planet: id, at: iso(b), sign: signOf(pb[id].lon) })
    }
  }
  out.events.sort((x, y) => x.at.localeCompare(y.at))
  return out
}
