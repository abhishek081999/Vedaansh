// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/general.ts
//  Muhurta M1 — Chapter 3 "some more general considerations"
//  (section G): eclipses, nakshatras afflicted by malefics,
//  planetary war, Jupiter / Venus combustion, Jupiter in Leo or
//  Capricorn, and the Sankranti Punya-kala. The astronomy (eclipse
//  list, combustion phases, ingress times, …) comes in as input.
// ─────────────────────────────────────────────────────────────

import type { GrahaId } from '@/types/astrology'
import type { M1Check, M1Input, M1Status, Span } from './analyze'
import type { M1Purpose } from './tables'
import type { M1Region } from './regions'
import {
  COMBUST_PURPOSES, ECLIPSE_BAR_MONTHS, JUPITER_CAPRICORN_REGIONS, JUPITER_LEO_BAD_END,
  JUPITER_LEO_NAVAMSHA, PUNYA_GHATIS, PUNYA_GHATI_MS, SANDHYA_MS, sankrantiKind,
  type EclipseClass,
} from './yogaTables'
import { SAMSKARA_SPECS } from './samskaraTables'

export interface M1Eclipse {
  kind: 'solar' | 'lunar'
  cls: EclipseClass
  /** Greatest eclipse (epoch ms) and the Moon's nakshatra then (0–26). */
  max: number
  nak: number
  /** Days around the eclipse to avoid at this place (null when it is not visible here). */
  blocked: Span | null
  /** Which three-day rule made `blocked`. */
  rule: 'sets' | 'rises' | 'both' | null
}

/** Sunrise and sunset of the civil days around a Sankranti, for the Punya-kala rules. */
export interface IngressDays {
  /** Sunrise / sunset of the day before, the day of, and the day after the ingress (epoch ms). */
  prev: Span
  day: Span
  next: Span
}

export interface M1Ingress {
  /** Sign the Sun enters (1–12) and the exact time. */
  sign: number
  time: number
  days: IngressDays
}

export interface M1GeneralInput {
  eclipses: M1Eclipse[]
  /** Jupiter / Venus while combust, or within the weak days before combustion / after rising. */
  combust: { id: 'Ju' | 'Ve'; phase: 'combust' | 'before' | 'after' }[]
  /** Jupiter's sidereal longitude. */
  jupiterLon: number
  /** The Sankrantis just before and after the moment. */
  ingresses: M1Ingress[]
  /** Malefics and the nakshatras they afflict (0–26). `left` is null once the Moon has passed it again. */
  malefics: { id: GrahaId; current: number; next: number; left: number | null }[]
  /** Pairs at war and the nakshatra of the war. */
  wars: { a: GrahaId; b: GrahaId; nak: number }[]
}

const DAY_MS = 86_400_000
const MONTH_MS = 30.44 * DAY_MS
const inSpan = (t: number, s: Span) => t >= s.start && t < s.end
const norm = (lon: number) => ((lon % 360) + 360) % 360

/** Punya-kala windows of one Sankranti, by the chapter's rules (1)–(5) and the special daytime rule. */
export function punyaKala(ing: M1Ingress): Span[] {
  const g = PUNYA_GHATI_MS
  const T = ing.time
  const { prev, day, next } = ing.days
  const half = (d: Span, which: 1 | 2): Span => {
    const mid = (d.start + d.end) / 2
    return which === 1 ? { start: d.start, end: mid } : { start: mid, end: d.end }
  }

  // Daytime ingress: the special Punya-kala by the sign entered.
  if (T >= day.start && T < day.end) {
    if ([2, 4, 5, 8, 11].includes(ing.sign)) return [{ start: T - PUNYA_GHATIS * g, end: T }]
    if (ing.sign === 1 || ing.sign === 7) return [{ start: T - 8 * g, end: T + 8 * g }]
    return [{ start: T, end: T + PUNYA_GHATIS * g }]
  }

  // Night: the days on either side of this night, and its midnight.
  const evening = T >= day.end
  const before = evening ? day : prev
  const after = evening ? next : day
  const midnight = (before.end + after.start) / 2

  if (ing.sign === 4) {
    // Cancer at night → previous day's second half; within the dawn sandhya → next day.
    return T >= after.start - SANDHYA_MS ? [half(after, 1)] : [half(before, 2)]
  }
  if (ing.sign === 10) {
    // Capricorn at night → next day's first half; within the evening sandhya → previous day.
    return T < before.end + SANDHYA_MS ? [half(before, 2)] : [half(after, 1)]
  }
  if (Math.abs(T - midnight) < 60_000) return [half(before, 2), half(after, 1)]
  return T < midnight ? [half(before, 2)] : [half(after, 1)]
}

export function generalChecks(input: M1Input, gen: M1GeneralInput): M1Check[] {
  const out: M1Check[] = []
  const add = (id: string, status: M1Status, params?: M1Check['params'], window?: Span) =>
    out.push({ id, group: 'general', status, ...(params ? { params } : {}), ...(window ? { window } : {}) })
  // Samskaras after Annaprashana fall under the combustion list; the earlier ones are exempt (Ch 5).
  const spec = input.samskara ? SAMSKARA_SPECS[input.samskara.id] : null
  const scoped = (list: readonly M1Purpose[]) => (spec ? !spec.early : false) || list.some(p => input.purposes.includes(p))
  const exempt: Record<string, number> = spec?.early ? { exempt: 1 } : {}
  // The exempt samskaras stay exempt even when they also count as a listed purpose (Vishnu puja as religious).
  const barred = (list: readonly M1Purpose[]) => !spec?.early && scoped(list)
  const regions: readonly M1Region[] = input.regions ?? []
  const at = input.at
  const nak = input.nakshatra.index
  const sunSign = Math.floor(norm(input.sunLon) / 30) + 1

  // ── Eclipses ──
  for (const e of gen.eclipses) {
    const barredUntil = e.max + ECLIPSE_BAR_MONTHS[e.cls] * MONTH_MS
    if (e.nak === nak && at >= e.max && at < barredUntil) {
      add('eclipseNakshatra', 'avoid', { kind: e.kind, cls: e.cls, months: ECLIPSE_BAR_MONTHS[e.cls] }, { start: e.max, end: barredUntil })
    }
    if (e.blocked && inSpan(at, e.blocked)) {
      add('eclipseDays', 'avoid', { kind: e.kind, rule: e.rule ?? 'both' }, e.blocked)
    }
  }

  // ── Nakshatras afflicted by malefics ──
  for (const m of gen.malefics) {
    const where = m.current === nak ? 'in' : m.next === nak ? 'entering' : m.left === nak ? 'left' : null
    if (where) add('maleficNakshatra', 'avoid', { planet: m.id, where })
  }
  for (const w of gen.wars) {
    if (w.nak === nak) add('planetaryWar', 'avoid', { a: w.a, b: w.b })
  }

  // ── Jupiter / Venus combustion ──
  for (const c of gen.combust) {
    add('combustion', barred(COMBUST_PURPOSES) ? 'avoid' : 'info', { planet: c.id, phase: c.phase, ...exempt })
  }

  // ── Jupiter in Leo / Capricorn ──
  const jLon = norm(gen.jupiterLon)
  const jSign = Math.floor(jLon / 30) + 1
  const jDeg = jLon % 30
  if (jSign === 5) {
    const navamsha = jDeg >= JUPITER_LEO_NAVAMSHA[0] && jDeg < JUPITER_LEO_NAVAMSHA[1]
    const nullified = sunSign === 1
    const strong = jDeg < JUPITER_LEO_BAD_END
    const here = regions.includes('gangaGodavari')
    let status: M1Status = 'info'
    if (navamsha && !spec?.early) status = 'avoid'
    else if (!nullified && barred(COMBUST_PURPOSES)) status = strong || here ? 'avoid' : 'caution'
    add('jupiterLeo', status, {
      navamsha: navamsha ? 1 : 0,
      magha: strong ? 1 : 0,
      region: here ? 1 : 0,
      nullified: nullified && !navamsha ? 1 : 0,
      ...exempt,
    })
  }
  if (jSign === 10) {
    const here = JUPITER_CAPRICORN_REGIONS.some(r => regions.includes(r))
    const wells = input.purposes.length > 0 && input.purposes.every(p => p === 'digging')
    add('jupiterCapricorn', here && !wells ? 'caution' : 'info', { region: here ? 1 : 0, wells: wells ? 1 : 0 })
  }

  // ── Sankranti Punya-kala ──
  for (const ing of gen.ingresses) {
    const windows = punyaKala(ing)
    const hit = windows.find(w => inSpan(at, w))
    const sameDay = ing.time >= input.sunrise && ing.time < input.nextSunrise
    if (hit) {
      add('punyaKala', scoped(['religious']) ? 'good' : 'avoid', { sign: ing.sign, kind: sankrantiKind(ing.sign) }, hit)
    } else if (sameDay) {
      add('sankranti', 'info', { sign: ing.sign, kind: sankrantiKind(ing.sign), time: ing.time }, windows[0])
    }
  }

  return out
}
