// ─────────────────────────────────────────────────────────────
//  src/lib/engine/transitDegreePasses.ts
//  Exact-degree contacts of Jupiter, Saturn, Rahu and Ketu with natal
//  planets and the Lagna degree: conjunction or full graha drishti, each
//  dated pass (first contact, retrograde revisit, final pass) and the
//  1° orb window around them.
// ─────────────────────────────────────────────────────────────

import { NODE_IDS, SWISSEPH_IDS, dateToJD, getPlanetPosition, jdToDate } from '@/lib/engine/ephemeris'
import { GRAHA_ASPECTS, type TransitRelation } from '@/lib/engine/aspects'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gName, rName } from '@/lib/engine/divisionalLang'
import { TRANSIT_ASPECTS_HI } from '@/lib/engine/locale/transitAspects.hi'
import { effectText, fmtDay, type NatalTargetId } from '@/lib/engine/transitAspects'
import { isoDateInZone } from '@/lib/engine/zoneDate'
import { calcBhriguBinduLon } from '@/lib/engine/astroDetailsDerived'
import { calculateYogiPoint } from '@/lib/engine/yogiPoint'
import { DEFAULT_AYANAMSHA, GRAHA_NAMES, RASHI_NAMES, type AyanamshaMode, type GrahaId, type Rashi } from '@/types/astrology'

export type PassStage = 'first' | 'revisit' | 'final' | 'single'

/** Sensitive points: Bhrigu Bindu, 22nd Drekkana (Khara), 64th Navamsha, Yogi and Avayogi points. */
export type SensitivePointId = 'BB' | 'Kh' | 'N64' | 'Yo' | 'Av'
export type DegreeTargetId = NatalTargetId | SensitivePointId

const POINT_ORDER: readonly SensitivePointId[] = ['BB', 'Kh', 'N64', 'Yo', 'Av']

const POINT_LABEL_EN: Record<SensitivePointId, string> = {
  BB: 'Bhrigu Bindu', Kh: '22nd Drekkana (Khara)', N64: '64th Navamsha', Yo: 'Yogi point', Av: 'Avayogi point',
}

const POINT_EFFECT_EN: Record<SensitivePointId, Record<SlowLord, string>> = {
  BB: {
    Ju: 'Jupiter on your Bhrigu Bindu often marks a major good turn: a new job, marriage, a child or a windfall.',
    Sa: 'Saturn on your Bhrigu Bindu often marks a major, sobering event: more responsibility, a move or a loss that reshapes your plans.',
    Ra: 'Rahu on your Bhrigu Bindu brings a sudden, unexpected turn. Check big decisions twice.',
    Ke: 'Ketu on your Bhrigu Bindu brings a sudden ending or a change of direction.',
  },
  Kh: {
    Ju: 'Jupiter protects this sensitive point, so troubles linked to it ease.',
    Sa: 'Saturn over the 22nd Drekkana is a classical warning for health and setbacks. Take care and get check-ups.',
    Ra: 'Rahu over the 22nd Drekkana is a classical warning: sudden trouble, accidents or health scares. Avoid risks.',
    Ke: 'Ketu over the 22nd Drekkana is a classical warning: sudden losses or minor injuries. Avoid risks.',
  },
  N64: {
    Ju: 'Jupiter protects this sensitive point, so worries linked to it ease.',
    Sa: 'Saturn over the 64th Navamsha from your Moon is a classical warning: health strain, grief or trouble among close family. Take care and avoid risks.',
    Ra: 'Rahu over the 64th Navamsha from your Moon is a classical warning: sudden worry, health scares or upsets at home. Avoid risks.',
    Ke: 'Ketu over the 64th Navamsha from your Moon is a classical warning: sudden losses or a sense of separation. Keep routines steady.',
  },
  Yo: {
    Ju: 'Jupiter on your Yogi point favours gains and good fortune.',
    Sa: 'Saturn on your Yogi point brings slow but lasting gains through effort.',
    Ra: 'Rahu on your Yogi point can bring sudden gains. Keep them safe.',
    Ke: 'Ketu on your Yogi point makes gains feel less satisfying. Spend on what matters.',
  },
  Av: {
    Ju: 'Jupiter on your Avayogi point limits losses and obstacles.',
    Sa: 'Saturn on your Avayogi point is a time of losses and obstacles. Avoid risky spending.',
    Ra: 'Rahu on your Avayogi point: watch for hidden losses, fraud or overspending.',
    Ke: 'Ketu on your Avayogi point brings sudden expenses or losses. Keep a reserve.',
  },
}

/** Natal sensitive points derived from the natal degrees that were sent. */
export function sensitivePoints(lons: Partial<Record<NatalTargetId, number>>): Partial<Record<SensitivePointId, number>> {
  const out: Partial<Record<SensitivePointId, number>> = {}
  if (lons.Mo != null && lons.Ra != null) out.BB = calcBhriguBinduLon(lons.Mo, lons.Ra)
  // 22nd drekkana from the Lagna's: 21 drekkanas (210°) on from the Lagna degree.
  if (lons.Lg != null) out.Kh = (lons.Lg + 210) % 360
  // 64th navamsha from the Moon's: 63 navamshas of 3°20′ (210°) on from the Moon degree.
  if (lons.Mo != null) out.N64 = (lons.Mo + 210) % 360
  if (lons.Su != null && lons.Mo != null) {
    const y = calculateYogiPoint(lons.Su, lons.Mo)
    out.Yo = y.yogiPoint
    out.Av = y.avayogiPoint
  }
  return out
}

export interface DegreePass {
  dateIso: string
  motion: 'direct' | 'retrograde'
  stage: PassStage
}

export interface DegreeContact {
  id: string
  transitLord: SlowLord
  transitLordName: string
  targetId: DegreeTargetId
  /** True for Bhrigu Bindu, 22nd Drekkana, 64th Navamsha, Yogi and Avayogi points. */
  sensitive?: boolean
  targetLabel: string
  relation: TransitRelation
  /** Drishti counted inclusively (Saturn 3 / 7 / 10, Jupiter 5 / 7 / 9) when relation is 'aspect'. */
  aspectHouse?: number
  /** "14°20′ Cancer" — the natal point's position. */
  natalPosition: string
  passes: DegreePass[]
  orbStartIso: string
  orbEndIso: string
  isActive: boolean
  summary: string
}

export type SlowLord = 'Ju' | 'Sa' | 'Ra' | 'Ke'

export interface DegreeContactsInput {
  natalLongitudes: Partial<Record<NatalTargetId, number>>
  asOf: Date
  months: number
  lang?: EngineLang
  tz?: string
  ayanamsha?: AyanamshaMode
  nodeMode?: 'mean' | 'true'
}

const LORDS: readonly SlowLord[] = ['Ju', 'Sa', 'Ra', 'Ke']
const TARGET_ORDER: readonly NatalTargetId[] = ['Lg', 'Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']
/** Orb (degrees) for the "within reach" window around exact passes. */
export const DEGREE_ORB = 1
const LOOKBACK_DAYS = 400
/** Passes closer than this belong to the same retrograde loop. */
const LOOP_GAP_DAYS = 400

const wrap180 = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180

function lonAndSpeed(lord: SlowLord, jd: number, ayanamsha: AyanamshaMode, nodeMode: 'mean' | 'true'): { lon: number; speed: number } {
  const id = lord === 'Ra' || lord === 'Ke' ? NODE_IDS[nodeMode] : SWISSEPH_IDS[lord]
  const pos = getPlanetPosition(jd, id, true, false, false, ayanamsha)
  const lon = lord === 'Ke' ? (pos.longitude + 180) % 360 : pos.longitude
  return { lon, speed: pos.speed }
}

function isPoint(id: DegreeTargetId): id is SensitivePointId {
  return (POINT_ORDER as readonly string[]).includes(id)
}

function targetLabel(id: DegreeTargetId, lang: EngineLang): string {
  if (isPoint(id)) return lang === 'hi' ? TRANSIT_ASPECTS_HI.degree.point[id] : POINT_LABEL_EN[id]
  if (id === 'Lg') return lang === 'hi' ? TRANSIT_ASPECTS_HI.lagna : 'Lagna'
  return lang === 'hi' ? gName(id, 'hi') : GRAHA_NAMES[id]
}

function position(lon: number, lang: EngineLang): string {
  const rashi = (Math.floor(lon / 30) % 12) + 1 as Rashi
  const inSign = lon % 30
  const d = Math.floor(inSign)
  const m = Math.floor((inSign - d) * 60)
  return `${d}°${String(m).padStart(2, '0')}′ ${lang === 'hi' ? rName(rashi, 'hi') : RASHI_NAMES[rashi]}`
}

function stageOf(i: number, n: number): PassStage {
  if (n === 1) return 'single'
  if (i === 0) return 'first'
  if (i === n - 1) return 'final'
  return 'revisit'
}

const ORD_EN: Record<number, string> = { 3: '3rd', 5: '5th', 7: '7th', 9: '9th', 10: '10th' }

/** Exact-degree contacts whose 1° window is still open or opens within the horizon. */
export function buildDegreeContacts(input: DegreeContactsInput): DegreeContact[] {
  const lang = input.lang ?? 'en'
  const ayanamsha = input.ayanamsha ?? DEFAULT_AYANAMSHA
  const nodeMode = input.nodeMode ?? 'mean'
  const asOfJd = dateToJD(input.asOf)
  const startJd = Math.floor(asOfJd - LOOKBACK_DAYS)
  const endJd = Math.ceil(asOfJd + input.months * 30.44)
  const asOfIso = isoDateInZone(input.asOf, input.tz)
  const iso = (jd: number) => isoDateInZone(jdToDate(jd), input.tz)
  const D = TRANSIT_ASPECTS_HI.degree
  const contacts: DegreeContact[] = []

  for (const lord of LORDS) {
    const days: number[] = []
    const lons: number[] = []
    for (let jd = startJd; jd <= endJd; jd += 1) {
      days.push(jd)
      lons.push(lonAndSpeed(lord, jd, ayanamsha, nodeMode).lon)
    }
    // Nodes have no classical drishti: conjunction only.
    const houses = lord === 'Ra' || lord === 'Ke' ? [] : (GRAHA_ASPECTS[lord as GrahaId] ?? [])
    const contactKinds: Array<{ relation: TransitRelation; house?: number; offset: number }> = [
      { relation: 'conjunction', offset: 0 },
      ...houses.map(h => ({ relation: 'aspect' as const, house: h, offset: (h - 1) * 30 })),
    ]

    const points = sensitivePoints(input.natalLongitudes)
    const targets: DegreeTargetId[] = [...TARGET_ORDER, ...POINT_ORDER]
    for (const targetId of targets) {
      const sensitive = isPoint(targetId)
      const natalLon = sensitive ? points[targetId] : input.natalLongitudes[targetId]
      if (natalLon == null || !Number.isFinite(natalLon)) continue
      // Sensitive points are read by a slow graha crossing them, not by aspect.
      for (const kind of sensitive ? contactKinds.slice(0, 1) : contactKinds) {
        // The transit point that aspects / conjoins the natal degree.
        const point = ((natalLon - kind.offset) % 360 + 360) % 360
        const diff = lons.map(l => wrap180(l - point))

        // Exact crossings: sign change of the difference near zero, then bisect.
        const crossings: Array<{ jd: number; motion: 'direct' | 'retrograde' }> = []
        for (let i = 1; i < diff.length; i += 1) {
          const a = diff[i - 1]
          const b = diff[i]
          if (Math.abs(a) > 5 || Math.abs(b) > 5) continue
          if ((a < 0 && b >= 0) || (a > 0 && b <= 0)) {
            let lo = days[i - 1]
            let hi = days[i]
            const loSign = Math.sign(a)
            for (let k = 0; k < 24; k += 1) {
              const mid = (lo + hi) / 2
              const d = wrap180(lonAndSpeed(lord, mid, ayanamsha, nodeMode).lon - point)
              if (Math.sign(d) === loSign) lo = mid
              else hi = mid
            }
            const speed = lonAndSpeed(lord, hi, ayanamsha, nodeMode).speed
            crossings.push({ jd: hi, motion: speed < 0 ? 'retrograde' : 'direct' })
          }
        }
        if (!crossings.length) continue

        // Group crossings into retrograde loops.
        const groups: Array<typeof crossings> = []
        for (const c of crossings) {
          const g = groups[groups.length - 1]
          if (g && c.jd - g[g.length - 1].jd <= LOOP_GAP_DAYS) g.push(c)
          else groups.push([c])
        }

        for (const g of groups) {
          // 1° window: walk out from the first and last pass.
          const idxOf = (jd: number) => Math.max(0, Math.min(days.length - 1, Math.round(jd - startJd)))
          let s = idxOf(g[0].jd)
          while (s > 0 && Math.abs(diff[s - 1]) <= DEGREE_ORB) s -= 1
          let e = idxOf(g[g.length - 1].jd)
          while (e < diff.length - 1 && Math.abs(diff[e + 1]) <= DEGREE_ORB) e += 1
          const orbStartIso = iso(days[s])
          const orbEndIso = iso(days[e])
          if (orbEndIso < asOfIso) continue

          const passes: DegreePass[] = g.map((c, i) => ({ dateIso: iso(c.jd), motion: c.motion, stage: stageOf(i, g.length) }))
          const lordName = lang === 'hi' ? gName(lord, 'hi') : GRAHA_NAMES[lord]
          const tLabel = targetLabel(targetId, lang)
          const natalPosition = position(natalLon, lang)
          const effect = sensitive
            ? (lang === 'hi' ? TRANSIT_ASPECTS_HI.degree.pointEffect[targetId][lord] : POINT_EFFECT_EN[targetId][lord])
            : effectText(lord, kind.relation, targetId, lang)
          const start = fmtDay(orbStartIso, lang)
          const end = fmtDay(orbEndIso, lang)

          let summary: string
          if (lang === 'hi') {
            const verb = kind.relation === 'conjunction'
              ? D.verbConj
              : fill(D.verbAspect, { ord: D.ordAspect[kind.house ?? 7] ?? String(kind.house) })
            const list = passes.map(p => `${fmtDay(p.dateIso, lang)} (${D.stage[p.stage]})`).join(', ')
            summary = fill(passes.length > 1 ? D.multi : D.single, {
              lord: lordName, target: sensitive ? tLabel : `${D.natal} ${tLabel}`, deg: natalPosition, verb, n: passes.length, list, start, end, effect,
            })
          } else {
            const verb = kind.relation === 'conjunction'
              ? 'crosses the exact degree of'
              : `casts its ${ORD_EN[kind.house ?? 7] ?? `${kind.house}th`} aspect exactly on`
            const stageEn: Record<PassStage, string> = {
              first: 'first contact', revisit: 'retrograde revisit', final: 'final pass', single: 'single pass',
            }
            const list = passes.map(p => `${fmtDay(p.dateIso, 'en')} (${stageEn[p.stage]})`).join(', ')
            const who = sensitive ? `your ${tLabel}` : `your natal ${tLabel}`
            summary = passes.length > 1
              ? `${lordName} ${verb} ${who} (${natalPosition}) ${passes.length} times: ${list}. The whole contact spans ${start} – ${end}, strongest within a few days of each pass. ${effect}`
              : `${lordName} ${verb} ${who} (${natalPosition}) on ${list.replace(' (single pass)', '')}. Within 1° from ${start} to ${end}. ${effect}`
          }

          contacts.push({
            id: `${lord}-${targetId}-${kind.relation}-${kind.house ?? 1}-${passes[0].dateIso}`,
            transitLord: lord,
            transitLordName: lordName,
            targetId,
            ...(sensitive ? { sensitive: true } : {}),
            targetLabel: tLabel,
            relation: kind.relation,
            aspectHouse: kind.house,
            natalPosition,
            passes,
            orbStartIso,
            orbEndIso,
            isActive: orbStartIso <= asOfIso && asOfIso <= orbEndIso,
            summary,
          })
        }
      }
    }
  }

  const horizonIso = iso(endJd)
  return contacts
    .filter(c => c.orbStartIso <= horizonIso)
    .sort((a, b) => (a.isActive !== b.isActive ? (a.isActive ? -1 : 1) : a.orbStartIso.localeCompare(b.orbStartIso)))
}
