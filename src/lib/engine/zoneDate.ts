// ─────────────────────────────────────────────────────────────
//  src/lib/engine/zoneDate.ts
//  Calendar dates of instants in the viewer's time zone, so an
//  evening ingress in India is not shown on the previous (UTC) day.
// ─────────────────────────────────────────────────────────────

/** True for an IANA zone name the runtime knows (e.g. "Asia/Kolkata"). */
export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** YYYY-MM-DD of `d` in `tz`; UTC when `tz` is missing or unknown. */
export function isoDateInZone(d: Date, tz?: string): string {
  if (!tz || tz === 'UTC' || !isValidTimeZone(tz)) return d.toISOString().slice(0, 10)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(d)
}
