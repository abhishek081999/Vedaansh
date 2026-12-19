// ─────────────────────────────────────────────────────────────
//  src/lib/admin/growth.ts
//  Pure helpers for the admin growth page: week keys, filling
//  missing weeks and period-over-period change. Weeks start on
//  Monday, India time, to match the Mongo `$dateTrunc` grouping
//  in src/lib/services/adminGrowth.ts.
// ─────────────────────────────────────────────────────────────

export const GROWTH_TIMEZONE = 'Asia/Kolkata'
export const GROWTH_RANGES = [12, 26, 52] as const
export type GrowthRange = (typeof GROWTH_RANGES)[number]

const DAY_MS = 86_400_000
const WEEK_MS = 7 * DAY_MS
/** India has no daylight saving: always UTC+5:30. */
const IST_OFFSET_MS = 330 * 60_000

/** The Monday (India time) of the week `date` falls in, as YYYY-MM-DD. */
export function weekKey(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS)
  const daysSinceMonday = (ist.getUTCDay() + 6) % 7
  return new Date(ist.getTime() - daysSinceMonday * DAY_MS).toISOString().slice(0, 10)
}

/** The moment a week key starts: Monday 00:00 India time. */
export function weekStart(key: string): Date {
  return new Date(Date.parse(`${key}T00:00:00.000Z`) - IST_OFFSET_MS)
}

/** `weeks` week keys, oldest first, ending with the week `now` is in. */
export function weekKeys(now: Date, weeks: number): string[] {
  const last = weekStart(weekKey(now)).getTime()
  return Array.from({ length: weeks }, (_, i) => weekKey(new Date(last - (weeks - 1 - i) * WEEK_MS)))
}

export type WeekCount = { _id: string; n: number }

/** One number per key, 0 where the aggregation returned no row. */
export function fillWeeks(keys: string[], rows: WeekCount[]): number[] {
  const byKey = new Map(rows.map((r) => [r._id, r.n]))
  return keys.map((k) => byKey.get(k) ?? 0)
}

/** Percent change from `prev` to `cur`; null when there is nothing to compare with. */
export function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return null
  return Math.round(((cur - prev) / prev) * 1000) / 10
}

/** Share of `of` that `part` makes up, as a percent with one decimal; null when `of` is 0. */
export function rate(part: number, of: number): number | null {
  if (of === 0) return null
  return Math.round((part / of) * 1000) / 10
}

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

// Shape of GET /api/admin/growth (built in src/lib/services/adminGrowth.ts).

export type GrowthWeek = {
  week: string
  signups: number
  firstPayments: number
  lapsed: number
  /** Users who signed up this week and have paid since. */
  signupsPaid: number
  /** The current week, still running. */
  partial: boolean
}

export type GrowthTotal = { value: number; prev: number; change: number | null }

export type GrowthReport = {
  weeks: number
  timezone: string
  from: string
  series: GrowthWeek[]
  totals: {
    signups: GrowthTotal
    firstPayments: GrowthTotal
    lapsed: GrowthTotal
    /** Percent of the range's signups who have paid; `prev` is the same for the weeks before. */
    conversion: { value: number | null; prev: number | null }
  }
  paidNow: number
}
