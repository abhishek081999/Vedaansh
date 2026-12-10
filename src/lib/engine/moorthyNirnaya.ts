// ─────────────────────────────────────────────────────────────
//  src/lib/engine/moorthyNirnaya.ts
//  Moorthy Nirnaya for Ju/Sa gochar
//  Main (Phaladeepika 26): the transiting Moon's house from the natal
//  Moon at the ingress — 1/6/11 gold, 2/5/9 silver, 3/7/10 copper,
//  4/8/12 iron. Needs a birth chart.
//  Second (weekday of the ingress): Su/Ju gold, Mo/Ve silver, Ma copper,
//  Me/Sa iron. Used alone when there is no birth chart (social posts).
// ─────────────────────────────────────────────────────────────

import type { GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES, RASHI_NAMES } from '@/types/astrology'
import { buildPlanetSignTimeline } from '@/lib/engine/transitAspects'
import { SWISSEPH_IDS, dateToJD, getPlanetPosition, jdToDate, signOf } from '@/lib/engine/ephemeris'
import { houseFrom } from '@/lib/engine/gocharRules'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gName, rName } from '@/lib/engine/divisionalLang'
import { MOORTHY_HI, MOORTHY_METAL_HI, MOORTHY_WEEKDAY_HI } from '@/lib/engine/locale/moorthyNirnaya.hi'

export type MoorthyMetal = 'swarna' | 'rajata' | 'tamra' | 'loha'

export type MoorthyTone = 'supportive' | 'mixed' | 'caution'

/** Which rule set the main metal: the Moon's house (personal) or the weekday (general). */
export type MoorthyMethod = 'moonHouse' | 'weekday'

export interface MoorthyResult {
  planetId: 'Ju' | 'Sa'
  planetName: string
  /** The main metal: by the Moon's house when a natal Moon is given, else by the weekday. */
  metal: MoorthyMetal
  metalLabel: string
  tone: MoorthyTone
  method: MoorthyMethod
  /** Transiting Moon's house from the natal Moon at the ingress (Moon's-house method only). */
  moonHouse?: number
  weekday: string
  weekdayLord: GrahaId
  /** The weekday method's metal, kept as a second opinion. */
  weekdayMetal: MoorthyMetal
  weekdayMetalLabel: string
  ingressIso: string
  rashi: Rashi
  rashiName: string
  summary: string
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
const WEEKDAY_LORDS: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']

const METAL_META: Record<MoorthyMetal, { label: string; tone: MoorthyTone; blurb: string }> = {
  swarna: {
    label: 'Swarna (Gold)',
    tone: 'supportive',
    blurb: 'Strongly supportive delivery of the transit’s house themes.',
  },
  rajata: {
    label: 'Rajata (Silver)',
    tone: 'supportive',
    blurb: 'Generally favourable — results come with steadiness.',
  },
  tamra: {
    label: 'Tamra (Copper)',
    tone: 'mixed',
    blurb: 'Mixed / effortful — gains after friction or delay.',
  },
  loha: {
    label: 'Loha (Iron)',
    tone: 'caution',
    blurb: 'Heavier moorthy — discipline required; confirm with dasha.',
  },
}

/** Phaladeepika: transiting Moon 1/6/11 from the natal Moon gold, 2/5/9 silver, 3/7/10 copper, 4/8/12 iron. */
export function moorthyMetalFromMoonHouse(moonHouse: number): MoorthyMetal {
  if (moonHouse === 1 || moonHouse === 6 || moonHouse === 11) return 'swarna'
  if (moonHouse === 2 || moonHouse === 5 || moonHouse === 9) return 'rajata'
  if (moonHouse === 3 || moonHouse === 7 || moonHouse === 10) return 'tamra'
  return 'loha'
}

/** Map weekday lord → Moorthy metal. */
export function moorthyMetalFromWeekdayLord(lord: GrahaId): MoorthyMetal {
  if (lord === 'Su' || lord === 'Ju') return 'swarna'
  if (lord === 'Mo' || lord === 'Ve') return 'rajata'
  if (lord === 'Ma') return 'tamra'
  return 'loha' // Me, Sa
}

export function moorthyFromIngressDate(
  ingress: Date,
  lang: EngineLang = 'en',
): {
  metal: MoorthyMetal
  metalLabel: string
  tone: MoorthyTone
  weekday: string
  weekdayLord: GrahaId
  blurb: string
} {
  const dow = ingress.getUTCDay() // 0 = Sunday
  const weekdayLord = WEEKDAY_LORDS[dow]
  const metal = moorthyMetalFromWeekdayLord(weekdayLord)
  const meta = METAL_META[metal]
  const hi = lang === 'hi' ? MOORTHY_METAL_HI[metal] : null
  return {
    metal,
    metalLabel: hi?.label ?? meta.label,
    tone: meta.tone,
    weekday: lang === 'hi' ? MOORTHY_WEEKDAY_HI[dow] : WEEKDAY_NAMES[dow],
    weekdayLord,
    blurb: hi?.blurb ?? meta.blurb,
  }
}

function utcNoon(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0))
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function metalLabelOf(metal: MoorthyMetal, lang: EngineLang): string {
  return lang === 'hi' ? MOORTHY_METAL_HI[metal].label : METAL_META[metal].label
}

function ordinalEn(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}

/**
 * Moorthy for Ju/Sa in their current signs at `asOf`, from the most recent
 * ingress into that sign. With `natalMoonRashi` the metal comes from the
 * transiting Moon's house from it at that moment, and the weekday metal is
 * added as a note; without it, from the weekday alone.
 */
export function analyzeMoorthyNirnaya(
  asOf: Date = new Date(),
  lang: EngineLang = 'en',
  natalMoonRashi?: Rashi,
): MoorthyResult[] {
  const now = utcNoon(asOf)
  const lookbackStart = new Date(now)
  lookbackStart.setUTCFullYear(lookbackStart.getUTCFullYear() - 4)
  const lookAheadEnd = new Date(now)
  lookAheadEnd.setUTCMonth(lookAheadEnd.getUTCMonth() + 1)

  const nowJd = dateToJD(now)
  const results: MoorthyResult[] = []

  for (const pid of ['Ju', 'Sa'] as const) {
    const timeline = buildPlanetSignTimeline(pid, lookbackStart, lookAheadEnd)
    const current = timeline.find(s => nowJd >= s.startJd && nowJd < s.endJd)
      ?? timeline[timeline.length - 1]
    if (!current) continue

    const ingress = jdToDate(current.startJd)
    const m = moorthyFromIngressDate(utcNoon(ingress), lang)
    const rashi = current.rashi
    const planetName = lang === 'hi' ? gName(pid, 'hi') : GRAHA_NAMES[pid]
    const rashiName = lang === 'hi' ? rName(rashi, 'hi') : RASHI_NAMES[rashi]

    const moonHouse = natalMoonRashi
      ? houseFrom(signOf(getPlanetPosition(current.startJd, SWISSEPH_IDS.Mo, true).longitude), natalMoonRashi)
      : undefined
    const metal = moonHouse != null ? moorthyMetalFromMoonHouse(moonHouse) : m.metal
    const metalLabel = metalLabelOf(metal, lang)
    const blurb = lang === 'hi' ? MOORTHY_METAL_HI[metal].blurb : METAL_META[metal].blurb

    let summary: string
    if (moonHouse == null) {
      summary = lang === 'hi'
        ? fill(MOORTHY_HI.summary, { planet: planetName, rashi: rashiName, weekday: m.weekday, metal: m.metalLabel, blurb: m.blurb })
        : `${planetName} entered ${rashiName} on ${m.weekday} → ${m.metalLabel}. ${m.blurb}`
    } else if (lang === 'hi') {
      summary = fill(MOORTHY_HI.summaryMoon, {
        planet: planetName,
        rashi: rashiName,
        nth: MOORTHY_HI.ordinal[moonHouse] ?? String(moonHouse),
        metal: metalLabel,
        blurb,
      }) + ' ' + fill(metal === m.metal ? MOORTHY_HI.weekdayAgrees : MOORTHY_HI.weekdayDiffers, {
        weekday: m.weekday,
        metal: m.metalLabel,
      })
    } else {
      summary = `${planetName} entered ${rashiName} with the Moon ${ordinalEn(moonHouse)} from your Moon sign → ${metalLabel}. ${blurb} `
        + (metal === m.metal
          ? `The weekday method (${m.weekday}) agrees.`
          : `By the weekday method (${m.weekday}) it would be ${m.metalLabel}.`)
    }

    results.push({
      planetId: pid,
      planetName,
      metal,
      metalLabel,
      tone: METAL_META[metal].tone,
      method: moonHouse != null ? 'moonHouse' : 'weekday',
      ...(moonHouse != null ? { moonHouse } : {}),
      weekday: m.weekday,
      weekdayLord: m.weekdayLord,
      weekdayMetal: m.metal,
      weekdayMetalLabel: m.metalLabel,
      ingressIso: toIsoDate(ingress),
      rashi,
      rashiName,
      summary,
    })
  }

  return results
}
