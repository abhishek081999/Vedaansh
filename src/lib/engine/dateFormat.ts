// ─────────────────────────────────────────────────────────────
//  src/lib/engine/dateFormat.ts
//  Shared Intl.DateTimeFormat instances. Date#toLocale*String with
//  options builds a new formatter on every call (~0.1 ms each); in
//  dasha loops that cost hundreds of ms per reading. Same output.
// ─────────────────────────────────────────────────────────────

const cache = new Map<string, Intl.DateTimeFormat>()

/** Cached formatter; throws like Intl.DateTimeFormat for an unknown time zone. */
export function dateFormat(locale: string | string[], options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, options])
  let f = cache.get(key)
  if (!f) {
    f = new Intl.DateTimeFormat(locale, options)
    cache.set(key, f)
  }
  return f
}
