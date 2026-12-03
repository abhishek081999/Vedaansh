// ─────────────────────────────────────────────────────────────
//  src/lib/readings/redact.ts
//  Free teaser of a reading that keeps the full result's shape:
//  listed fields stay (lists cut to what the Free view shows), every
//  other string becomes '' and every other list []. Numbers, booleans
//  and null stay, so tone colours, scores and flags still work.
// ─────────────────────────────────────────────────────────────

export interface TeaserFields {
  /** Dotted paths from the result root that the Free view reads. A listed path keeps its whole subtree,
   *  unless a deeper path is also listed: then only those deeper fields are kept. */
  keep: readonly string[]
  /** Max list length for a kept path (the Free view's own `.slice(0, n)`). */
  caps: Readonly<Record<string, number>>
}

/** Same shape with every string '' and every list []; numbers, booleans and null kept. */
export function blank<T>(value: T): T
export function blank(value: unknown): unknown {
  if (typeof value === 'string') return ''
  if (Array.isArray(value)) return []
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blank(v)]))
  }
  return value
}

function capLists(value: unknown, path: string, caps: TeaserFields['caps']): unknown {
  if (Array.isArray(value)) {
    const max = caps[path]
    return (max === undefined ? value : value.slice(0, max)).map(v => capLists(v, path, caps))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, capLists(v, `${path}.${k}`, caps)]))
  }
  return value
}

function walk(value: unknown, path: string, fields: TeaserFields): unknown {
  const listed = fields.keep.includes(path)
  const deeper = fields.keep.some(k => k.startsWith(`${path}.`))
  if (listed && !deeper) return capLists(value, path, fields.caps)
  if (!deeper || !value || typeof value !== 'object' || Array.isArray(value)) return blank(value)
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, walk(v, path ? `${path}.${k}` : k, fields)]),
  )
}

export function redactForTeaser<T extends object>(value: T, fields: TeaserFields): T {
  const out = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, k, fields)]))
  return out as T
}
