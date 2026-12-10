// ─────────────────────────────────────────────────────────────
//  src/lib/engine/transitAspects.ts
//  Gochara aspects + double/triple transit windows (slow grahas)
// ─────────────────────────────────────────────────────────────

import {
  SWISSEPH_IDS,
  dateToJD,
  jdToDate,
  getPlanetPosition,
  signOf,
  ketuLongitude,
} from '@/lib/engine/ephemeris'
import { transitRelationToSign, type TransitRelation } from '@/lib/engine/aspects'
import { fill, type EngineLang } from '@/lib/engine/lang'
import { gName, rName } from '@/lib/engine/divisionalLang'
import { TRANSIT_ASPECTS_HI } from '@/lib/engine/locale/transitAspects.hi'
import { isoDateInZone } from '@/lib/engine/zoneDate'
import { GRAHA_NAMES, RASHI_NAMES, type GrahaId, type Rashi } from '@/types/astrology'

export type NatalTargetId = 'Lg' | GrahaId

export interface NatalTarget {
  id: NatalTargetId
  label: string
  rashi: Rashi
}

export interface TransitAspectHit {
  transitLord: GrahaId
  transitLordName: string
  targetId: NatalTargetId
  targetLabel: string
  relation: TransitRelation
  transitSign: Rashi
  transitSignName: string
  natalSign: Rashi
  natalSignName: string
  houseFromLagna: number
}

export type MultiTransitTone = 'supportive' | 'caution' | 'mixed'

export interface MultiTransitWindow {
  id: string
  grade: 2 | 3 | 4
  gradeLabel: string
  targetId: NatalTargetId
  targetLabel: string
  transitLords: GrahaId[]
  transitLordNames: string[]
  startIso: string
  endIso: string
  isCurrent: boolean
  tone: MultiTransitTone
  summary: string
}

export interface TransitAspectEvent {
  dateIso: string
  transitLord: GrahaId
  transitLordName: string
  targetId: NatalTargetId
  targetLabel: string
  relation: TransitRelation
  transitSign: Rashi
  transitSignName: string
  label: string
  detail: string
}

export interface TransitAspectReport {
  asOfIso: string
  windowStartIso: string
  windowEndIso: string
  nowHits: TransitAspectHit[]
  nowMulti: MultiTransitWindow[]
  multiWindows: MultiTransitWindow[]
  upcomingEvents: TransitAspectEvent[]
  summary: string
  /** Exact-degree contacts with dated passes (when natal degrees were sent). */
  degreeContacts?: import('@/lib/engine/transitDegreePasses').DegreeContact[]
}

const MAJOR_LORDS: GrahaId[] = ['Ju', 'Sa', 'Ra', 'Ke']
const NATAL_GRAHA_ORDER: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke']

/** What each natal point stands for, in plain words. */
const TARGET_MEANING: Partial<Record<NatalTargetId, string>> = {
  Lg: 'body, health and direction in life',
  Su: 'confidence, father, authority and recognition at work',
  Mo: 'mind, mood, mother and home life',
  Ma: 'energy, courage, siblings and property',
  Me: 'thinking, communication, studies and business',
  Ju: 'wisdom, children, teachers and fortune',
  Ve: 'relationships, marriage, comforts and money',
  Sa: 'work, discipline, duties and long-term plans',
  Ra: 'ambitions and worldly desires',
  Ke: 'detachment, spiritual life and old patterns',
}

type SlowLord = 'Ju' | 'Sa' | 'Ra' | 'Ke'

/** What a slow transit does to a natal point — `{meaning}` is the point's topics. */
const EFFECT: Record<SlowLord, Record<TransitRelation, string>> = {
  Ju: {
    conjunction: 'It brings growth, protection and good advice to your {meaning}.',
    aspect: 'It lends support and optimism to your {meaning}.',
  },
  Sa: {
    conjunction: 'It puts steady pressure and responsibility on your {meaning}.',
    aspect: 'It tests and slows down your {meaning}.',
  },
  Ra: {
    conjunction: 'It amplifies and unsettles your {meaning}.',
    aspect: 'It stirs restless ambition around your {meaning}.',
  },
  Ke: {
    conjunction: 'It brings detachment and inner questioning to your {meaning}.',
    aspect: 'It loosens attachment to your {meaning}.',
  },
}

const TONE_TEXT: Record<MultiTransitTone, string> = {
  supportive: 'A strong, supportive trigger for your {meaning}.',
  caution: 'A heavy stretch of pressure and change for your {meaning}.',
  mixed: 'A major turning point for your {meaning}, with growth and pressure together.',
}

export function targetMeaning(id: NatalTargetId, lang: EngineLang): string {
  return (lang === 'hi' ? TRANSIT_ASPECTS_HI.meaning[id] : TARGET_MEANING[id]) ?? 'chart'
}

export function effectText(lord: GrahaId, rel: TransitRelation, target: NatalTargetId, lang: EngineLang): string {
  const table = lang === 'hi' ? TRANSIT_ASPECTS_HI.effect : EFFECT
  const tpl = table[lord as SlowLord]?.[rel]
  return tpl ? fill(tpl, { meaning: targetMeaning(target, lang) }) : ''
}

function hitLabel(h: { transitLordName: string; targetLabel: string; relation: TransitRelation }, lang: EngineLang): string {
  if (lang === 'hi') {
    return fill(h.relation === 'conjunction' ? TRANSIT_ASPECTS_HI.eventOver : TRANSIT_ASPECTS_HI.eventAspects, {
      lord: h.transitLordName,
      target: h.targetLabel,
    })
  }
  return `${h.transitLordName} ${h.relation === 'conjunction' ? 'over' : 'aspects'} your ${h.targetLabel}`
}

export function fmtDay(iso: string, lang: EngineLang): string {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(`${iso}T12:00:00Z`))
}

interface SignSegment {
  rashi: Rashi
  startJd: number
  endJd: number
}

function utcNoon(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0))
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function houseFromLagna(sign: Rashi, ascRashi: Rashi): number {
  return ((sign - ascRashi + 12) % 12) + 1
}

function planetRashiAtJd(pid: GrahaId, jd: number): Rashi {
  if (pid === 'Ke') {
    const rahu = getPlanetPosition(jd, SWISSEPH_IDS.Ra, true)
    return signOf(ketuLongitude(rahu.longitude)) as Rashi
  }
  const pos = getPlanetPosition(jd, SWISSEPH_IDS[pid as keyof typeof SWISSEPH_IDS], true)
  return signOf(pos.longitude) as Rashi
}

function findSignChangeJd(pid: GrahaId, leftJd: number, rightJd: number, prevRashi: Rashi): number {
  let lo = leftJd
  let hi = rightJd
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2
    if (planetRashiAtJd(pid, mid) === prevRashi) lo = mid
    else hi = mid
  }
  return hi
}

export function buildPlanetSignTimeline(pid: GrahaId, startDate: Date, endDate: Date): SignSegment[] {
  const start = utcNoon(startDate)
  const end = utcNoon(endDate)
  const startJd = dateToJD(start)
  const endJd = dateToJD(end)
  if (endJd <= startJd) return []

  const stepDays = pid === 'Ju' || pid === 'Sa' || pid === 'Ra' || pid === 'Ke' ? 5 : 2
  const segments: SignSegment[] = []
  let boundaryJd = startJd
  let prevRashi = planetRashiAtJd(pid, boundaryJd)

  for (let jd = startJd + stepDays; jd <= endJd + stepDays; jd += stepDays) {
    const sampleJd = Math.min(jd, endJd)
    const rashi = planetRashiAtJd(pid, sampleJd)
    if (rashi !== prevRashi) {
      const changeJd = findSignChangeJd(pid, boundaryJd, sampleJd, prevRashi)
      segments.push({ rashi: prevRashi, startJd: boundaryJd, endJd: changeJd })
      boundaryJd = changeJd
      prevRashi = rashi
    }
    if (sampleJd >= endJd) break
  }
  segments.push({ rashi: prevRashi, startJd: boundaryJd, endJd: endJd })
  return segments.filter(s => s.endJd > s.startJd)
}

function rashiAt(timeline: SignSegment[], jd: number): Rashi | null {
  for (const seg of timeline) {
    if (jd >= seg.startJd && jd < seg.endJd) return seg.rashi
    // last segment may include endJd exclusive — treat end as previous
    if (jd === seg.endJd && seg === timeline[timeline.length - 1]) return seg.rashi
  }
  // fallback: last segment whose start <= jd
  for (let i = timeline.length - 1; i >= 0; i -= 1) {
    if (jd >= timeline[i].startJd) return timeline[i].rashi
  }
  return timeline[0]?.rashi ?? null
}

function grahaLabel(id: GrahaId, lang: EngineLang): string {
  return lang === 'hi' ? gName(id, 'hi') : GRAHA_NAMES[id]
}

function rashiLabel(rashi: Rashi, lang: EngineLang): string {
  return lang === 'hi' ? rName(rashi, 'hi') : RASHI_NAMES[rashi]
}

export function buildNatalTargets(
  ascRashi: Rashi,
  natalRashis: Partial<Record<GrahaId, Rashi>>,
  lang: EngineLang = 'en',
): NatalTarget[] {
  const targets: NatalTarget[] = [
    { id: 'Lg', label: lang === 'hi' ? TRANSIT_ASPECTS_HI.lagna : 'Lagna', rashi: ascRashi },
  ]
  for (const id of NATAL_GRAHA_ORDER) {
    const r = natalRashis[id]
    if (r == null) continue
    targets.push({ id, label: grahaLabel(id, lang), rashi: r })
  }
  return targets
}

function hitsAtSigns(
  lordSigns: Partial<Record<GrahaId, Rashi>>,
  targets: NatalTarget[],
  ascRashi: Rashi,
  lang: EngineLang,
): TransitAspectHit[] {
  const hits: TransitAspectHit[] = []
  for (const lord of MAJOR_LORDS) {
    const tSign = lordSigns[lord]
    if (tSign == null) continue
    for (const target of targets) {
      const rel = transitRelationToSign(tSign, lord, target.rashi)
      if (!rel) continue
      hits.push({
        transitLord: lord,
        transitLordName: grahaLabel(lord, lang),
        targetId: target.id,
        targetLabel: target.label,
        relation: rel,
        transitSign: tSign,
        transitSignName: rashiLabel(tSign, lang),
        natalSign: target.rashi,
        natalSignName: rashiLabel(target.rashi, lang),
        houseFromLagna: houseFromLagna(tSign, ascRashi),
      })
    }
  }
  return hits
}

function toneForLords(lords: GrahaId[]): MultiTransitTone {
  const hasJu = lords.includes('Ju')
  const hasSa = lords.includes('Sa')
  const hasNode = lords.includes('Ra') || lords.includes('Ke')
  if (hasJu && !hasSa && !hasNode) return 'supportive'
  if (hasSa && !hasJu) return 'caution'
  if (hasJu && hasSa) return 'mixed'
  if (hasNode && !hasJu) return 'caution'
  return 'mixed'
}

function gradeLabel(n: number, lang: EngineLang = 'en'): string {
  if (lang === 'hi') {
    if (n >= 4) return TRANSIT_ASPECTS_HI.grade[4]
    if (n === 3) return TRANSIT_ASPECTS_HI.grade[3]
    return TRANSIT_ASPECTS_HI.grade[2]
  }
  if (n >= 4) return 'Quadruple transit'
  if (n === 3) return 'Triple transit'
  return 'Double transit'
}

function lordsKey(lords: GrahaId[]): string {
  return [...lords].sort().join('+')
}

function multiFromHits(
  hits: TransitAspectHit[],
  startIso: string,
  endIso: string,
  nowMs: number,
  lang: EngineLang,
): MultiTransitWindow[] {
  const byTarget = new Map<NatalTargetId, TransitAspectHit[]>()
  for (const h of hits) {
    const list = byTarget.get(h.targetId) ?? []
    list.push(h)
    byTarget.set(h.targetId, list)
  }

  const windows: MultiTransitWindow[] = []
  for (const [targetId, list] of byTarget) {
    const uniqueLords = [...new Set(list.map(h => h.transitLord))]
    if (uniqueLords.length < 2) continue
    const grade = Math.min(4, uniqueLords.length) as 2 | 3 | 4
    const startMs = new Date(`${startIso}T12:00:00Z`).getTime()
    const endMs = new Date(`${endIso}T12:00:00Z`).getTime()
    const isCurrent = nowMs >= startMs && nowMs < endMs
    const tone = toneForLords(uniqueLords)
    const targetLabel = list[0].targetLabel
    const names = uniqueLords.map(id => grahaLabel(id, lang))
    const gLabel = gradeLabel(grade, lang)
    const meaning = targetMeaning(targetId, lang)
    windows.push({
      id: `${targetId}-${lordsKey(uniqueLords)}-${startIso}`,
      grade,
      gradeLabel: gLabel,
      targetId,
      targetLabel,
      transitLords: uniqueLords,
      transitLordNames: names,
      startIso,
      endIso,
      isCurrent,
      tone,
      summary:
        lang === 'hi'
          ? fill(TRANSIT_ASPECTS_HI.multiSummary, {
              grade: gLabel,
              target: targetLabel,
              lords: names.join(' + '),
              tone: fill(TRANSIT_ASPECTS_HI.tone[tone], { meaning }),
            })
          : `${gLabel} on your ${targetLabel}: ${names.join(' + ')} together. ${fill(TONE_TEXT[tone], { meaning })}`,
    })
  }
  return windows
}

function mergeMultiWindows(windows: MultiTransitWindow[]): MultiTransitWindow[] {
  if (windows.length === 0) return []
  const sorted = [...windows].sort((a, b) => {
    const t = a.targetId.localeCompare(b.targetId)
    if (t !== 0) return t
    const l = lordsKey(a.transitLords).localeCompare(lordsKey(b.transitLords))
    if (l !== 0) return l
    return a.startIso.localeCompare(b.startIso)
  })

  const out: MultiTransitWindow[] = [{ ...sorted[0] }]
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = out[out.length - 1]
    const cur = sorted[i]
    const same =
      prev.targetId === cur.targetId &&
      lordsKey(prev.transitLords) === lordsKey(cur.transitLords) &&
      prev.endIso === cur.startIso
    if (same) {
      prev.endIso = cur.endIso
      if (cur.isCurrent) prev.isCurrent = true
    } else {
      out.push({ ...cur })
    }
  }
  return out
}

export interface AnalyzeTransitAspectsInput {
  ascRashi: Rashi
  natalRashis: Partial<Record<GrahaId, Rashi>>
  asOf?: Date
  months?: number
  lang?: EngineLang
  /** Viewer's IANA zone for sign-change dates; UTC when omitted. */
  tz?: string
}

/**
 * Slow-planet gochara aspects + overlapping double/triple windows.
 */
export function analyzeTransitAspects(input: AnalyzeTransitAspectsInput): TransitAspectReport {
  const lang = input.lang ?? 'en'
  const asOf = utcNoon(input.asOf ?? new Date())
  const months = Math.max(1, Math.min(36, input.months ?? 18))
  const windowStart = asOf
  const windowEnd = new Date(asOf)
  windowEnd.setUTCMonth(windowEnd.getUTCMonth() + months)

  const targets = buildNatalTargets(input.ascRashi, input.natalRashis, lang)
  const timelines: Record<GrahaId, SignSegment[]> = {
    Ju: buildPlanetSignTimeline('Ju', windowStart, windowEnd),
    Sa: buildPlanetSignTimeline('Sa', windowStart, windowEnd),
    Ra: buildPlanetSignTimeline('Ra', windowStart, windowEnd),
    Ke: buildPlanetSignTimeline('Ke', windowStart, windowEnd),
  } as Record<GrahaId, SignSegment[]>

  const boundaries = new Set<number>()
  const startJd = dateToJD(windowStart)
  const endJd = dateToJD(windowEnd)
  boundaries.add(startJd)
  boundaries.add(endJd)
  for (const pid of MAJOR_LORDS) {
    for (const seg of timelines[pid]) {
      boundaries.add(seg.startJd)
      boundaries.add(seg.endJd)
    }
  }
  const sortedBounds = [...boundaries].sort((a, b) => a - b)

  const nowMs = asOf.getTime()
  const nowJd = dateToJD(asOf)
  const nowSigns: Partial<Record<GrahaId, Rashi>> = {}
  for (const pid of MAJOR_LORDS) {
    nowSigns[pid] = planetRashiAtJd(pid, nowJd)
  }
  const nowHits = hitsAtSigns(nowSigns, targets, input.ascRashi, lang)
  const nowMulti = multiFromHits(
    nowHits,
    toIsoDate(asOf),
    toIsoDate(new Date(asOf.getTime() + 24 * 60 * 60 * 1000)),
    nowMs,
    lang,
  ).map(w => ({ ...w, isCurrent: true, endIso: w.startIso }))

  // Rebuild nowMulti with open-ended current feel — use actual overlapping window later
  const rawMulti: MultiTransitWindow[] = []
  const upcomingEvents: TransitAspectEvent[] = []
  let prevHitKeys = new Set<string>()

  for (let i = 0; i < sortedBounds.length - 1; i += 1) {
    const a = sortedBounds[i]
    const b = sortedBounds[i + 1]
    if (b <= a) continue
    const mid = (a + b) / 2
    const signs: Partial<Record<GrahaId, Rashi>> = {}
    for (const pid of MAJOR_LORDS) {
      const r = rashiAt(timelines[pid], mid)
      if (r != null) signs[pid] = r
    }
    const hits = hitsAtSigns(signs, targets, input.ascRashi, lang)
    const startIso = isoDateInZone(jdToDate(a), input.tz)
    const endIso = isoDateInZone(jdToDate(b), input.tz)
    rawMulti.push(...multiFromHits(hits, startIso, endIso, nowMs, lang))

    const hitKeys = new Set(hits.map(h => `${h.transitLord}:${h.targetId}:${h.relation}`))
    if (a >= nowJd - 0.01) {
      for (const h of hits) {
        const key = `${h.transitLord}:${h.targetId}:${h.relation}`
        if (!prevHitKeys.has(key)) {
          upcomingEvents.push({
            dateIso: startIso,
            transitLord: h.transitLord,
            transitLordName: h.transitLordName,
            targetId: h.targetId,
            targetLabel: h.targetLabel,
            relation: h.relation,
            transitSign: h.transitSign,
            transitSignName: h.transitSignName,
            label: hitLabel(h, lang),
            detail:
              lang === 'hi'
                ? fill(
                    h.relation === 'conjunction'
                      ? TRANSIT_ASPECTS_HI.detailConjunct
                      : TRANSIT_ASPECTS_HI.detailAspect,
                    {
                      lord: h.transitLordName,
                      sign: h.transitSignName,
                      target: h.targetLabel,
                      natal: h.natalSignName,
                      effect: effectText(h.transitLord, h.relation, h.targetId, lang),
                    },
                  )
                : `${h.transitLordName}, now in ${h.transitSignName}, ${h.relation === 'conjunction' ? 'passes over' : 'aspects'} your natal ${h.targetLabel} (${h.natalSignName}). ${effectText(h.transitLord, h.relation, h.targetId, lang)}`,
          })
        }
      }
    }
    prevHitKeys = hitKeys
  }

  const multiWindows = mergeMultiWindows(rawMulti)
    .filter(w => w.grade >= 2)
    .sort((a, b) => {
      if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1
      return a.startIso.localeCompare(b.startIso)
    })

  // Prefer real current multi windows from timeline
  const currentMulti = multiWindows.filter(w => w.isCurrent)
  const effectiveNowMulti = currentMulti.length > 0 ? currentMulti : nowMulti.filter(w => w.grade >= 2)

  const upcomingUnique = upcomingEvents
    .filter((ev, idx, arr) =>
      arr.findIndex(x =>
        x.dateIso === ev.dateIso &&
        x.transitLord === ev.transitLord &&
        x.targetId === ev.targetId &&
        x.relation === ev.relation,
      ) === idx,
    )
    .slice(0, 40)

  const summaryParts: string[] = []
  if (effectiveNowMulti.length) {
    const list = effectiveNowMulti
      .slice(0, 2)
      .map(w =>
        lang === 'hi'
          ? fill(TRANSIT_ASPECTS_HI.summaryActiveItem, { grade: w.gradeLabel, target: w.targetLabel, meaning: targetMeaning(w.targetId, lang) })
          : `${w.gradeLabel.toLowerCase()} on your ${w.targetLabel} (${targetMeaning(w.targetId, 'en')})`,
      )
      .join('; ')
    summaryParts.push(
      lang === 'hi'
        ? fill(TRANSIT_ASPECTS_HI.summaryActive, { list })
        : `Right now: ${list}.`,
    )
  } else if (nowHits.length) {
    const list = nowHits.slice(0, 3).map(h => hitLabel(h, lang)).join('; ')
    summaryParts.push(
      lang === 'hi' ? fill(TRANSIT_ASPECTS_HI.summaryNow, { list }) : `Right now: ${list}.`,
    )
  } else {
    summaryParts.push(lang === 'hi' ? TRANSIT_ASPECTS_HI.summaryNone : 'No slow planet (Jupiter, Saturn, Rahu or Ketu) is touching the key points of your chart right now.')
  }
  const nextMulti = multiWindows.find(w => !w.isCurrent && new Date(w.startIso) > asOf)
  if (nextMulti) {
    summaryParts.push(
      lang === 'hi'
        ? fill(TRANSIT_ASPECTS_HI.summaryNext, {
            grade: nextMulti.gradeLabel,
            target: nextMulti.targetLabel,
            date: fmtDay(nextMulti.startIso, lang),
          })
        : `Next combined trigger: ${nextMulti.gradeLabel.toLowerCase()} on your ${nextMulti.targetLabel} from ${fmtDay(nextMulti.startIso, 'en')}.`,
    )
  }

  return {
    asOfIso: toIsoDate(asOf),
    windowStartIso: toIsoDate(windowStart),
    windowEndIso: toIsoDate(windowEnd),
    nowHits,
    nowMulti: effectiveNowMulti,
    multiWindows,
    upcomingEvents: upcomingUnique,
    summary: summaryParts.join(' '),
  }
}
