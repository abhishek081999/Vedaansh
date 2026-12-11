// ─────────────────────────────────────────────────────────────
//  src/features/prashna/prashnaLink.ts
//  The prashna link format shared by Share prashna, My Charts → Prashna
//  and the M1 page on load. Pure, no React.
// ─────────────────────────────────────────────────────────────

import type { LocationValue } from '@/components/ui/LocationPicker'

export interface PrashnaLink { date: string; time: string; loc: LocationValue; question: string; chartId: string | null }

/** Query params for `/prashna?…` that re-open this exact prashna. */
export function prashnaLinkParams(p: { date: string; time: string; loc: LocationValue; question?: string }): URLSearchParams {
  const params = new URLSearchParams({
    birthDate: p.date,
    birthTime: p.time,
    lat: p.loc.lat.toFixed(4),
    lng: p.loc.lng.toFixed(4),
    tz: p.loc.tz,
    birthPlace: p.loc.name,
  })
  const q = p.question?.trim()
  if (q) params.set('q', q)
  return params
}

/** A prashna link: `/prashna?birthDate=…&birthTime=…&lat=…&lng=…&tz=…&birthPlace=…[&q=…][&chartId=…]`.
 *  Returns null unless every field is present and sane, so a bad link just opens the page at "now". */
export function readPrashnaParams(search: string): PrashnaLink | null {
  const q = new URLSearchParams(search)
  const date = q.get('birthDate') ?? ''
  const time = q.get('birthTime') ?? ''
  const tz = q.get('tz') ?? ''
  const place = (q.get('birthPlace') ?? '').trim()
  const lat = Number(q.get('lat'))
  const lng = Number(q.get('lng'))
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}(:\d{2})?$/.test(time)) return null
  if (!q.get('lat') || !q.get('lng') || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  try { new Intl.DateTimeFormat('en', { timeZone: tz }) } catch { return null }
  if (!tz) return null
  const question = (q.get('q') ?? q.get('name') ?? '').replace(/^(Prashna|प्रश्न):\s*/i, '').trim().slice(0, 300)
  return { date, time, loc: { name: place || `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng, tz }, question, chartId: q.get('chartId') }
}

