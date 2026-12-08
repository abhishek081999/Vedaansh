// ─────────────────────────────────────────────────────────────
//  src/features/nadi/bspFeedbackStore.ts
//  "Did it happen?" marks for lived BSP years, kept in this
//  browser only (localStorage). The key is a hash of the birth
//  details, so no birth data is written in clear and each chart
//  keeps its own marks.
// ─────────────────────────────────────────────────────────────
import type { BspEventId, BspFeedback, BspOutcome } from '@/lib/engine/nadi/bspPredict'

const PREFIX = 'vedaansh:bsp-feedback:'
const OUTCOMES: readonly BspOutcome[] = ['yes', 'partly', 'no']

function hash(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export function bspFeedbackKey(meta: { birthDate: string; birthTime: string; latitude: number; longitude: number }): string {
  return PREFIX + hash(`${meta.birthDate}|${meta.birthTime}|${meta.latitude.toFixed(3)}|${meta.longitude.toFixed(3)}`)
}

export function readBspFeedback(key: string): BspFeedback[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = JSON.parse(window.localStorage.getItem(key) ?? '[]') as unknown
    if (!Array.isArray(raw)) return []
    return raw
      .filter((x): x is BspFeedback =>
        !!x && typeof x === 'object'
        && Number.isInteger((x as BspFeedback).year)
        && OUTCOMES.includes((x as BspFeedback).outcome))
      .map((x) => ({ year: x.year, outcome: x.outcome, event: (x.event ?? null) as BspEventId | null }))
  } catch {
    return []
  }
}

export function writeBspFeedback(key: string, items: readonly BspFeedback[]): void {
  if (typeof window === 'undefined') return
  try {
    if (items.length) window.localStorage.setItem(key, JSON.stringify(items))
    else window.localStorage.removeItem(key)
  } catch {
    // Storage full or blocked: the marks just do not persist.
  }
}
