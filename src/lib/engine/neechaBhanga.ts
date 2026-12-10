// ─────────────────────────────────────────────────────────────
//  src/lib/engine/neechaBhanga.ts
//  Neecha Bhanga (cancellation of debilitation), whole-sign.
//  BPHS / Phaladeepika: a debilitation is cancelled when, counted
//  from the Lagna or from the Moon, a kendra (1, 4, 7, 10) holds
//    1. the lord of the debilitation sign, or
//    2. the lord of the planet's exaltation sign, or
//    3. the planet that is exalted in the debilitation sign.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { DEBILITATION_SIGN, EXALTATION_SIGN } from '@/lib/engine/dignity'

const SIGN_LORD: Record<number, GrahaId> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me',
  7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}
const SEVEN: GrahaId[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
const KENDRA = new Set([1, 4, 7, 10])

export type NeechaBhangaRule = 'debilitation-lord' | 'exaltation-lord' | 'exalted-in-sign'

export interface NeechaBhangaReason {
  rule: NeechaBhangaRule
  /** The planet whose placement cancels the debilitation. */
  by: GrahaId
  from: 'lagna' | 'moon'
  /** House counted from the Lagna or from the Moon (1, 4, 7 or 10). */
  house: number
}

export interface NeechaBhangaResult {
  planet: GrahaId
  cancelled: boolean
  reasons: NeechaBhangaReason[]
}

/** 1-based sign distance from `from` to `to`. */
function signCount(from: number, to: number): number {
  return ((to - from + 12) % 12) + 1
}

/** True when the planet sits in its debilitation sign (the seven visible grahas only). */
export function isDebilitated(g: GrahaData): boolean {
  return SEVEN.includes(g.id) && DEBILITATION_SIGN[g.id] === g.rashi
}

/** Neecha Bhanga for one debilitated planet; `null` when it is not debilitated. */
export function assessNeechaBhanga(g: GrahaData, grahas: GrahaData[], ascRashi: Rashi | number): NeechaBhangaResult | null {
  if (!isDebilitated(g)) return null
  const moon = grahas.find(x => x.id === 'Mo')
  const exaltSign = EXALTATION_SIGN[g.id]
  const candidates: Array<[NeechaBhangaRule, GrahaId | undefined]> = [
    ['debilitation-lord', SIGN_LORD[g.rashi]],
    ['exaltation-lord', exaltSign ? SIGN_LORD[exaltSign] : undefined],
    ['exalted-in-sign', SEVEN.find(id => EXALTATION_SIGN[id] === g.rashi)],
  ]
  const reasons: NeechaBhangaReason[] = []
  for (const [rule, id] of candidates) {
    if (!id || id === g.id) continue
    const by = grahas.find(x => x.id === id)
    if (!by) continue
    const fromLagna = signCount(ascRashi, by.rashi)
    if (KENDRA.has(fromLagna)) reasons.push({ rule, by: id, from: 'lagna', house: fromLagna })
    // The Moon is always 1st from itself, so as a canceller it counts from the Lagna only.
    if (moon && id !== 'Mo') {
      const fromMoon = signCount(moon.rashi, by.rashi)
      if (KENDRA.has(fromMoon)) reasons.push({ rule, by: id, from: 'moon', house: fromMoon })
    }
  }
  return { planet: g.id, cancelled: reasons.length > 0, reasons }
}

/** Every debilitated graha in the chart with its Neecha Bhanga check. */
export function assessAllNeechaBhanga(grahas: GrahaData[], ascRashi: Rashi | number): NeechaBhangaResult[] {
  return grahas.flatMap(g => {
    const r = assessNeechaBhanga(g, grahas, ascRashi)
    return r ? [r] : []
  })
}

// ── Birth-chart marking ─────────────────────────────────────
// Many readings judge weakness from one planet object with no chart in scope. They call
// markNeechaBhanga(chart grahas, lagna) once at entry; isFallenDebility(g) then answers per
// planet. Only the D1 objects passed in are marked, so a Navamsha row of the same planet
// (a different object) is never treated as cancelled. The cache is keyed by the grahas array.

const MARKED = new WeakMap<readonly GrahaData[], true>()
const CANCELLED = new WeakSet<GrahaData>()

/** Records which birth-chart planets have a cancelled debilitation. Safe to call repeatedly. */
export function markNeechaBhanga(grahas: readonly GrahaData[] | undefined, ascRashi: Rashi | number | undefined): void {
  if (!grahas?.length || !ascRashi || MARKED.has(grahas)) return
  MARKED.set(grahas, true)
  for (const g of grahas) {
    if (assessNeechaBhanga(g, grahas as GrahaData[], ascRashi)?.cancelled) CANCELLED.add(g)
  }
}

/** True when this exact planet object was marked as having its debilitation cancelled. */
export function hasNeechaBhanga(g: GrahaData | undefined): boolean {
  return !!g && CANCELLED.has(g)
}

/** Debilitated and not cancelled by Neecha Bhanga: the planet still counts as fallen. */
export function isFallenDebility(g: GrahaData | undefined): boolean {
  return !!g && g.dignity === 'debilitated' && !CANCELLED.has(g)
}
