// ─────────────────────────────────────────────────────────────
//  src/lib/readings/gocharWindows.ts   (server-only: sweph)
//  Ju–Sa marriage transit windows for an ascendant. They depend only on the
//  ascendant and the day, so one scan per ascendant per UTC day is kept.
// ─────────────────────────────────────────────────────────────

import { scanMarriageTransitWindows } from '@/lib/engine/marriageGocharScan'
import type { GocharWindows } from '@/lib/readings/relationship'
import type { Rashi } from '@/types/astrology'

const windowsCache = new Map<string, GocharWindows>()

export function gocharWindowsFor(asc: Rashi | undefined, now: Date): GocharWindows {
  if (!asc) return []
  const day = now.toISOString().slice(0, 10)
  const key = `${day}:${asc}`
  let windows = windowsCache.get(key)
  if (!windows) {
    for (const k of windowsCache.keys()) if (!k.startsWith(day)) windowsCache.delete(k)
    windows = scanMarriageTransitWindows(asc, { now, years: 8 })
    windowsCache.set(key, windows)
  }
  return windows
}
