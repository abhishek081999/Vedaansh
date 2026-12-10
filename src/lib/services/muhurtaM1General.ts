// ─────────────────────────────────────────────────────────────
//  src/lib/services/muhurtaM1General.ts
//  Astronomy for the Chapter 3 general considerations (server
//  only: sweph): eclipses and their size, Jupiter / Venus
//  combustion with the weak days around it, the Sun's ingresses
//  with the sunrises around them, the nakshatras Mars, Saturn,
//  Rahu and Ketu afflict, and planetary wars.
// ─────────────────────────────────────────────────────────────

import { addDays } from 'date-fns'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import type { AyanamshaMode, GrahaId } from '@/types/astrology'
import { getAyanamsha, getPlanetPosition, isCombust, ketuLongitude, SWISSEPH_IDS, toSidereal } from '@/lib/engine/ephemeris'
import { findEclipses } from '@/lib/engine/eclipses'
import { getSunriseSunset } from '@/lib/engine/sunrise'
import { dateToJulianDayUtc, findSunIngress } from '@/lib/panchang/transitions'
import {
  AFFLICTING_MALEFICS, COMBUST_WEAK_DAYS, WAR_ORB, WAR_PLANETS,
  type EclipseClass, type M1Eclipse, type M1GeneralInput, type M1Ingress,
} from '@/lib/engine/muhurtaM1'

const DAY = 86_400_000
const NAK_SPAN = 360 / 27
const nakOf = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / NAK_SPAN)

interface Place { lat: number; lng: number; tz: string }

function lonOf(jd: number, id: GrahaId, mode: AyanamshaMode): { lon: number; speed: number } {
  const ayan = getAyanamsha(jd, mode)
  if (id === 'Ke') {
    const r = getPlanetPosition(jd, SWISSEPH_IDS.Ra)
    return { lon: ketuLongitude(toSidereal(r.longitude, ayan)), speed: r.speed }
  }
  const p = getPlanetPosition(jd, SWISSEPH_IDS[id as keyof typeof SWISSEPH_IDS])
  return { lon: toSidereal(p.longitude, ayan), speed: p.speed }
}

const shiftDate = (date: string, n: number, tz: string) =>
  formatInTimeZone(addDays(fromZonedTime(`${date}T12:00:00`, tz), n), tz, 'yyyy-MM-dd')
const midnight = (date: string, tz: string) => fromZonedTime(`${date}T00:00:00`, tz).getTime()

function dayOf(date: string, p: Place) {
  const { sunrise, sunset } = getSunriseSunset(date, p.lat, p.lng, p.tz)
  return { start: sunrise.getTime(), end: sunset.getTime() }
}

function eclipses(at: number, p: Place): M1Eclipse[] {
  const list = findEclipses(new Date(at - 190 * DAY), new Date(at + 4 * DAY), p)
  const out: M1Eclipse[] = []
  for (const e of list) {
    if (e.type === 'penumbral') continue
    const cls: EclipseClass = e.type === 'partial' ? ((e.magnitude ?? 0) >= 0.5 ? 'half' : 'quarter') : 'full'
    let blocked: M1Eclipse['blocked'] = null
    let rule: M1Eclipse['rule'] = null
    if (e.local.visible && e.local.max) {
      const d = formatInTimeZone(new Date(e.local.max), p.tz, 'yyyy-MM-dd')
      // Sets eclipsed → the 3 days before; rises eclipsed → the 3 days after; else both and the day.
      rule = e.local.inProgressAtSet ? 'sets' : e.local.inProgressAtRise ? 'rises' : 'both'
      const from = rule === 'rises' ? d : shiftDate(d, -3, p.tz)
      const to = rule === 'sets' ? d : shiftDate(d, 3, p.tz)
      blocked = { start: midnight(from, p.tz), end: midnight(shiftDate(to, 1, p.tz), p.tz) }
    }
    out.push({ kind: e.kind, cls, max: Date.parse(e.max), nak: nakOf(e.longitude), blocked, rule })
  }
  return out
}

function combustion(jd: number, mode: AyanamshaMode): M1GeneralInput['combust'] {
  const out: M1GeneralInput['combust'] = []
  const burnt = (id: 'Ju' | 'Ve', j: number) => isCombust(id, lonOf(j, id, mode).lon, lonOf(j, 'Su', mode).lon)
  for (const id of ['Ju', 'Ve'] as const) {
    if (burnt(id, jd)) { out.push({ id, phase: 'combust' }); continue }
    const days = Array.from({ length: COMBUST_WEAK_DAYS }, (_, i) => i + 1)
    if (days.some(n => burnt(id, jd + n))) out.push({ id, phase: 'before' })
    else if (days.some(n => burnt(id, jd - n))) out.push({ id, phase: 'after' })
  }
  return out
}

function ingresses(jd: number, at: number, p: Place, mode: AyanamshaMode): M1Ingress[] {
  const out: M1Ingress[] = []
  for (const dir of [-1, 1] as const) {
    const t = findSunIngress(jd, mode, dir)
    if (!t || Math.abs(t.getTime() - at) > 2 * DAY) continue
    const d = formatInTimeZone(t, p.tz, 'yyyy-MM-dd')
    const sign = Math.floor(lonOf(dateToJulianDayUtc(new Date(t.getTime() + 60_000)), 'Su', mode).lon / 30) + 1
    out.push({
      sign,
      time: t.getTime(),
      days: { prev: dayOf(shiftDate(d, -1, p.tz), p), day: dayOf(d, p), next: dayOf(shiftDate(d, 1, p.tz), p) },
    })
  }
  return out
}

/** Malefic, the nakshatra it is in, the next one it moves into, and the one it left (until the Moon passes it again). */
function malefics(jd: number, mode: AyanamshaMode): M1GeneralInput['malefics'] {
  return AFFLICTING_MALEFICS.map(id => {
    const { lon, speed } = lonOf(jd, id, mode)
    const current = nakOf(lon)
    const dir = speed < 0 ? -1 : 1
    const next = (current + dir + 27) % 27
    // When did it leave the previous nakshatra? Only the last 28 days matter: the Moon passes every star in that time.
    let leftJd: number | null = null
    for (let d = 1; d <= 28; d++) {
      if (nakOf(lonOf(jd - d, id, mode).lon) !== current) { leftJd = jd - d; break }
    }
    if (leftJd === null) return { id, current, next, left: null }
    const leftNak = nakOf(lonOf(leftJd, id, mode).lon)
    // Has the Moon been through that nakshatra and out again since?
    let inside = false
    let passed = false
    for (let j = leftJd; j <= jd; j += 1 / 12) {
      const there = nakOf(lonOf(j, 'Mo', mode).lon) === leftNak
      if (there) inside = true
      else if (inside) { passed = true; break }
    }
    return { id, current, next, left: passed ? null : leftNak }
  })
}

function wars(jd: number, mode: AyanamshaMode): M1GeneralInput['wars'] {
  const pos = WAR_PLANETS.map(id => ({ id, lon: lonOf(jd, id, mode).lon }))
  const out: M1GeneralInput['wars'] = []
  for (let i = 0; i < pos.length; i++) {
    for (let k = i + 1; k < pos.length; k++) {
      const diff = Math.abs(pos[i].lon - pos[k].lon)
      if (Math.min(diff, 360 - diff) < WAR_ORB) out.push({ a: pos[i].id, b: pos[k].id, nak: nakOf(pos[i].lon) })
    }
  }
  return out
}

export function m1GeneralInput(at: number, p: Place, mode: AyanamshaMode): M1GeneralInput {
  const jd = dateToJulianDayUtc(new Date(at))
  return {
    eclipses: eclipses(at, p),
    combust: combustion(jd, mode),
    jupiterLon: lonOf(jd, 'Ju', mode).lon,
    ingresses: ingresses(jd, at, p, mode),
    malefics: malefics(jd, mode),
    wars: wars(jd, mode),
  }
}
