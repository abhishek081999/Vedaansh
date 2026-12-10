// Pure: safe to import from routes, the engine and the browser.

import { fromZonedTime } from 'date-fns-tz'

/**
 * True for any IANA zone (or alias such as `Asia/Calcutta`, `UTC`) the runtime knows.
 * A misspelt zone must be rejected: date-fns-tz throws on it, and a silent UTC
 * fallback shifts the birth time by hours and changes the lagna.
 */
export function isValidTimeZone(tz: string): boolean {
  if (!tz || tz.length > 64) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export const UNKNOWN_TIMEZONE_MESSAGE = 'Unknown timezone'

/**
 * Local birth date/time in an IANA zone → UTC parts for the calculator.
 * Returns null for an unknown zone: callers must reject it, never fall back to UTC.
 */
export function localToUTC(date: string, time: string, tz: string): { utcDate: string; utcTime: string } | null {
  const safeTime = /^\d{2}:\d{2}:\d{2}$/.test(time) ? time : `${time}:00`
  try {
    const iso = fromZonedTime(`${date}T${safeTime}`, tz).toISOString()
    return { utcDate: iso.slice(0, 10), utcTime: iso.slice(11, 19) }
  } catch {
    return null
  }
}

/**
 * Birth moment of a chart saved before dates and zones were validated.
 * Tolerates an ISO timestamp as the date; an unknown zone falls back to UTC
 * (the old reading, flagged by `zoneFallback`). Null when the date or time
 * cannot be read at all: such a chart cannot be cast.
 */
export function resolveSavedBirthMoment(
  birthDate: string,
  birthTime: string,
  tz: string,
): { birthDate: string; utcDate: string; utcTime: string; zoneFallback: boolean } | null {
  const date = /^\d{4}-\d{2}-\d{2}/.exec(String(birthDate ?? ''))?.[0]
  if (!date) return null
  const zoned = localToUTC(date, birthTime, tz)
  if (zoned) return { birthDate: date, ...zoned, zoneFallback: false }
  const utc = localToUTC(date, birthTime, 'UTC')
  return utc ? { birthDate: date, ...utc, zoneFallback: true } : null
}
