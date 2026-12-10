// ─────────────────────────────────────────────────────────────
//  src/lib/engine/transits.ts
//  Calculates personal transits for a date range with detailed interpretations
// ─────────────────────────────────────────────────────────────

import { 
  SWISSEPH_IDS, 
  dateToJD, 
  jdToDate,
  getPlanetPosition, 
  signOf,
  ketuLongitude,
} from './ephemeris'
import { GRAHA_NAMES, RASHI_NAMES, type GrahaId, type Rashi } from '@/types/astrology'
import { termHi } from '@/i18n/jyotish'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gName, rName } from '@/lib/engine/divisionalLang'
import { TRANSITS_HI } from '@/lib/engine/locale/transits.hi'
import { getNakshatra } from './nakshatra'
import { houseTopics, transitHouseText } from '@/lib/engine/transitHouseText'
import { isoDateInZone } from '@/lib/engine/zoneDate'
import { ORDINAL_HI, ORDINAL_OBLIQUE_HI } from '@/lib/engine/locale/eclipseImpact.hi'

export interface TransitEvent {
  planetId:  GrahaId
  date:      string
  type:      'sign_change' | 'house_change' | 'nakshatra_change' | 'pada_change' | 'retrograde_start' | 'retrograde_end'
  from:      number | string
  to:        number | string
  sign:      Rashi
  house:     number
  nakshatra: string
  pada:      number
  description: string
  isMajor: boolean
}

type PlanetTransitState = {
  rashi: Rashi
  house: number
  nakshatra: string
  pada: number
  isRetro: boolean
}

export interface TransitPosition {
  planetId: GrahaId
  sign: Rashi
  house: number
  nakshatra: string
  pada: number
  isRetro: boolean
}

export { TRANSIT_INTERPRETATIONS } from '@/lib/engine/transitHouseText'

function nakLabel(name: string, lang: EngineLang): string {
  return lang === 'hi' ? termHi(name) : name
}

function getDetailedInterpretation(
  pid: GrahaId,
  house: number,
  type: string,
  lang: EngineLang = 'en',
): string {
  const base =
    transitHouseText(pid, house, lang)
    ?? (lang === 'hi'
      ? fill(TRANSITS_HI.fallback, { graha: gName(pid, 'hi'), house })
      : `${GRAHA_NAMES[pid]} transits your ${house}${getOrdinal(house)} house.`)
  const topics = houseTopics(house, lang)

  if (lang === 'hi') {
    const ord = ORDINAL_OBLIQUE_HI[house] ?? String(house)
    switch (type) {
      case 'house_change':
        return fill(TRANSITS_HI.activation, { ord: ORDINAL_HI[house] ?? String(house), topics, base })
      case 'retrograde_start':
        return fill(TRANSITS_HI.reflection, { ord, topics })
      case 'retrograde_end':
        return fill(TRANSITS_HI.progress, { ord, topics })
      default:
        return base
    }
  }

  const ord = `${house}${getOrdinal(house)}`
  switch (type) {
    case 'house_change':
      return `Your ${ord} house — ${topics}. ${base}`
    case 'retrograde_start':
      return `Review phase for your ${ord} house (${topics}): revisit, repair and re-plan rather than launch something new.`
    case 'retrograde_end':
      return `Matters of your ${ord} house (${topics}) start moving forward again.`
    default:
      return base
  }
}

const PLANETS_FOR_ROADMAP: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
const MAJOR_PLANETS = new Set<GrahaId>(['Ju', 'Sa', 'Ra', 'Ke'])

/** The Moon changes house every ~2.5 days: never a headline event. */
function isMajorTransit(pid: GrahaId, type: TransitEvent['type']) {
  if (pid === 'Mo') return false
  return MAJOR_PLANETS.has(pid) || type === 'house_change'
}

/**
 * The Moon crosses a pada every ~6 h and can pass a whole nakshatra within
 * one daily step, so its nakshatra / pada events cannot be found reliably at
 * daily sampling — and would flood the roadmap. They are skipped.
 */
const NO_NAKSHATRA_EVENTS = new Set<GrahaId>(['Mo'])

export function calculatePersonalTransits(
  birthAscRashi: number,
  startDate: Date,
  months: number = 12,
  lang: EngineLang = 'en',
  /** Viewer's IANA zone for event dates; UTC when omitted. */
  tz?: string,
): TransitEvent[] {
  const events: TransitEvent[] = []
  const planets: GrahaId[] = PLANETS_FOR_ROADMAP
  const totalDays = Math.max(1, Math.round(months * 30))

  const startUtcNoon = new Date(Date.UTC(
    startDate.getUTCFullYear(),
    startDate.getUTCMonth(),
    startDate.getUTCDate(),
    12, 0, 0,
  ))
  const startJd = dateToJD(startUtcNoon)

  function stateAtJd(pid: GrahaId, jd: number): PlanetTransitState {
    const pos = pid === 'Ke'
      ? (() => {
          const rahuPos = getPlanetPosition(jd, SWISSEPH_IDS.Ra, true)
          return {
            ...rahuPos,
            longitude: ketuLongitude(rahuPos.longitude),
          }
        })()
      : getPlanetPosition(jd, SWISSEPH_IDS[pid as keyof typeof SWISSEPH_IDS], true)
    const rashi = signOf(pos.longitude) as Rashi
    const nakshatra = getNakshatra(pos.longitude)
    const house = ((rashi - birthAscRashi + 12) % 12) + 1
    return {
      rashi,
      house,
      nakshatra: nakshatra.name,
      pada: nakshatra.pada,
      isRetro: pos.isRetro,
    }
  }

  function findTransitionJd<T>(pid: GrahaId, leftJd: number, rightJd: number, previousValue: T, pick: (s: PlanetTransitState) => T): number {
    let lo = leftJd
    let hi = rightJd
    for (let i = 0; i < 20; i += 1) {
      const mid = (lo + hi) / 2
      const midVal = pick(stateAtJd(pid, mid))
      if (midVal === previousValue) lo = mid
      else hi = mid
    }
    return hi
  }

  for (const pid of planets) {
    let prevBoundaryJd = startJd
    let prev = stateAtJd(pid, prevBoundaryJd)
    const planet = gName(pid, lang)

    for (let day = 1; day <= totalDays; day += 1) {
      const currentBoundaryJd = startJd + day
      const curr = stateAtJd(pid, currentBoundaryJd)

      if (prev.rashi !== curr.rashi) {
        const jdEvent = findTransitionJd(pid, prevBoundaryJd, currentBoundaryJd, prev.rashi, (s) => s.rashi)
        const eventState = stateAtJd(pid, jdEvent)
        const dateStr = isoDateInZone(jdToDate(jdEvent), tz)
        const interp = getDetailedInterpretation(pid, eventState.house, 'sign_change', lang)
        const rashi = rName(eventState.rashi, lang)
        events.push({
          planetId: pid,
          date: dateStr,
          type: 'sign_change',
          from: prev.rashi,
          to: eventState.rashi,
          sign: eventState.rashi,
          house: eventState.house,
          nakshatra: eventState.nakshatra,
          pada: eventState.pada,
          description: lang === 'hi'
            ? fill(TRANSITS_HI.enters, { graha: planet, rashi, interp })
            : `${GRAHA_NAMES[pid]} enters ${RASHI_NAMES[eventState.rashi]}. ${interp}`,
          isMajor: isMajorTransit(pid, 'sign_change'),
        })
      }

      if (prev.house !== curr.house) {
        const jdEvent = findTransitionJd(pid, prevBoundaryJd, currentBoundaryJd, prev.house, (s) => s.house)
        const eventState = stateAtJd(pid, jdEvent)
        const dateStr = isoDateInZone(jdToDate(jdEvent), tz)
        events.push({
          planetId: pid,
          date: dateStr,
          type: 'house_change',
          from: prev.house,
          to: eventState.house,
          sign: eventState.rashi,
          house: eventState.house,
          nakshatra: eventState.nakshatra,
          pada: eventState.pada,
          description: getDetailedInterpretation(pid, eventState.house, 'house_change', lang),
          isMajor: isMajorTransit(pid, 'house_change'),
        })
      }

      if (!NO_NAKSHATRA_EVENTS.has(pid) && prev.nakshatra !== curr.nakshatra) {
        const jdEvent = findTransitionJd(pid, prevBoundaryJd, currentBoundaryJd, prev.nakshatra, (s) => s.nakshatra)
        const eventState = stateAtJd(pid, jdEvent)
        const dateStr = isoDateInZone(jdToDate(jdEvent), tz)
        events.push({
          planetId: pid,
          date: dateStr,
          type: 'nakshatra_change',
          from: prev.nakshatra,
          to: eventState.nakshatra,
          sign: eventState.rashi,
          house: eventState.house,
          nakshatra: eventState.nakshatra,
          pada: eventState.pada,
          description: lang === 'hi'
            ? fill(TRANSITS_HI.nakshatraMove, {
                graha: planet,
                from: nakLabel(prev.nakshatra, lang),
                to: nakLabel(eventState.nakshatra, lang),
                pada: eventState.pada,
              })
            : `${GRAHA_NAMES[pid]} moves from ${prev.nakshatra} to ${eventState.nakshatra}, Pada ${eventState.pada}.`,
          isMajor: isMajorTransit(pid, 'nakshatra_change'),
        })
      }

      if (!NO_NAKSHATRA_EVENTS.has(pid) && prev.pada !== curr.pada) {
        const jdEvent = findTransitionJd(pid, prevBoundaryJd, currentBoundaryJd, prev.pada, (s) => s.pada)
        const eventState = stateAtJd(pid, jdEvent)
        const dateStr = isoDateInZone(jdToDate(jdEvent), tz)
        events.push({
          planetId: pid,
          date: dateStr,
          type: 'pada_change',
          from: prev.pada,
          to: eventState.pada,
          sign: eventState.rashi,
          house: eventState.house,
          nakshatra: eventState.nakshatra,
          pada: eventState.pada,
          description: lang === 'hi'
            ? fill(TRANSITS_HI.padaShift, {
                graha: planet,
                nakshatra: nakLabel(eventState.nakshatra, lang),
                pada: eventState.pada,
              })
            : `${GRAHA_NAMES[pid]} shifts to Pada ${eventState.pada} of ${eventState.nakshatra}.`,
          isMajor: isMajorTransit(pid, 'pada_change'),
        })
      }

      if (prev.isRetro !== curr.isRetro) {
        const jdEvent = findTransitionJd(pid, prevBoundaryJd, currentBoundaryJd, prev.isRetro, (s) => s.isRetro)
        const eventState = stateAtJd(pid, jdEvent)
        const dateStr = isoDateInZone(jdToDate(jdEvent), tz)
        const turningDirect = prev.isRetro
        const interp = getDetailedInterpretation(
          pid,
          eventState.house,
          turningDirect ? 'retrograde_end' : 'retrograde_start',
          lang,
        )
        events.push({
          planetId: pid,
          date: dateStr,
          type: turningDirect ? 'retrograde_end' : 'retrograde_start',
          from: turningDirect
            ? (lang === 'hi' ? TRANSITS_HI.retrograde : 'Retrograde')
            : (lang === 'hi' ? TRANSITS_HI.direct : 'Direct'),
          to: turningDirect
            ? (lang === 'hi' ? TRANSITS_HI.direct : 'Direct')
            : (lang === 'hi' ? TRANSITS_HI.retrograde : 'Retrograde'),
          sign: eventState.rashi,
          house: eventState.house,
          nakshatra: eventState.nakshatra,
          pada: eventState.pada,
          description: lang === 'hi'
            ? fill(turningDirect ? TRANSITS_HI.turnsDirect : TRANSITS_HI.turnsRetrograde, {
                graha: planet,
                interp,
              })
            : turningDirect
              ? `${GRAHA_NAMES[pid]} turns direct. ${interp}`
              : `${GRAHA_NAMES[pid]} turns retrograde. ${interp}`,
          isMajor: isMajorTransit(pid, turningDirect ? 'retrograde_end' : 'retrograde_start'),
        })
      }

      prevBoundaryJd = currentBoundaryJd
      prev = curr
    }
  }

  const unique = events.filter((ev, idx, self) => {
    return self.findIndex((t) =>
      t.date === ev.date &&
      t.planetId === ev.planetId &&
      t.type === ev.type &&
      t.from === ev.from &&
      t.to === ev.to &&
      t.nakshatra === ev.nakshatra &&
      t.pada === ev.pada
    ) === idx
  })

  const filtered = unique.filter((ev, _, self) => {
    if (ev.type !== 'sign_change') return true
    return !self.some((x) =>
      x.planetId === ev.planetId &&
      x.date === ev.date &&
      x.type === 'house_change' &&
      x.house === ev.house
    )
  })

  return filtered.sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date)
    if (dateCmp !== 0) return dateCmp
    return a.planetId.localeCompare(b.planetId)
  })
}

export function getCurrentTransitPositions(
  birthAscRashi: number,
  date: Date = new Date()
): TransitPosition[] {
  const jd = dateToJD(date)
  return PLANETS_FOR_ROADMAP.map((pid) => {
    const pos = pid === 'Ke'
      ? (() => {
          const rahuPos = getPlanetPosition(jd, SWISSEPH_IDS.Ra, true)
          return {
            ...rahuPos,
            longitude: ketuLongitude(rahuPos.longitude),
          }
        })()
      : getPlanetPosition(jd, SWISSEPH_IDS[pid as keyof typeof SWISSEPH_IDS], true)
    const sign = signOf(pos.longitude) as Rashi
    const nakshatra = getNakshatra(pos.longitude)
    const house = ((sign - birthAscRashi + 12) % 12) + 1
    return {
      planetId: pid,
      sign,
      house,
      nakshatra: nakshatra.name,
      pada: nakshatra.pada,
      isRetro: pos.isRetro,
    }
  })
}

function getOrdinal(n: number) {
  const s = ["th", "st", "nd", "rd"]
  const v = n % 100
  return s[(v - 20) % 10] || s[v] || s[0]
}
