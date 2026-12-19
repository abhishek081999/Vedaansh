// ─────────────────────────────────────────────────────────────
//  src/lib/services/adminSecurity.ts
//  The admin Security page (GET /api/admin/security): security
//  events per hour, totals, the IPs behind most of them and the
//  latest events, read from what src/lib/security/eventStore.ts keeps.
// ─────────────────────────────────────────────────────────────

import { z } from 'zod'
import { securityRedis } from '@/lib/security/eventStore'
import { securityHourKey, securityIpKey, securityRecentKey } from '@/lib/security/eventNames'
import {
  SECURITY_EVENT_NAMES,
  SECURITY_RANGES,
  dayStarts,
  hourStarts,
  topTotals,
  type SecurityEventEntry,
  type SecurityEventName,
  type SecurityReport,
} from '@/lib/admin/securityEvents'

const RECENT_LIMIT = 100
const TOP_IPS = 10

export const SecurityQuerySchema = z.object({
  hours: z.coerce.number().int().refine((n) => SECURITY_RANGES.some((r) => r.hours === n), {
    message: `hours must be one of ${SECURITY_RANGES.map((r) => r.hours).join(', ')}`,
  }).default(24),
  event: z.enum(SECURITY_EVENT_NAMES).optional(),
})

const isEventName = (k: string): k is SecurityEventName => (SECURITY_EVENT_NAMES as readonly string[]).includes(k)

export async function getSecurityReport(query: z.output<typeof SecurityQuerySchema>): Promise<SecurityReport> {
  const now = new Date()
  const hours = hourStarts(now, query.hours)
  const empty: SecurityReport = { stored: false, hours: query.hours, series: [], totals: {}, lastSeen: {}, topIps: [], recent: [] }
  const redis = securityRedis()
  if (!redis) return empty

  const days = dayStarts(now, query.hours)
  const events = query.event ? [query.event] : [...SECURITY_EVENT_NAMES]

  const p = redis.pipeline()
  for (const h of hours) p.hgetall(securityHourKey(h))
  for (const d of days) p.zrange(securityIpKey(d), 0, TOP_IPS * 5, { rev: true, withScores: true })
  // Latest of every event, for "last seen", even when the list is filtered to one.
  for (const e of SECURITY_EVENT_NAMES) p.lrange(securityRecentKey(e), 0, query.event === e || !query.event ? RECENT_LIMIT - 1 : 0)

  let results: unknown[]
  try {
    results = await p.exec()
  } catch (err) {
    // Upstash's own message (e.g. "max requests limit exceeded"); it carries no credentials.
    return { ...empty, redisError: (err instanceof Error ? err.message : 'Redis did not answer').slice(0, 200) }
  }

  const hourRows = results.slice(0, hours.length) as Array<Record<string, unknown> | null>
  const ipRows = results.slice(hours.length, hours.length + days.length) as Array<Array<string | number>>
  const recentRows = results.slice(hours.length + days.length) as Array<SecurityEventEntry[] | null>

  const totals: Partial<Record<SecurityEventName, number>> = {}
  const series = hours.map((h, i) => {
    const counts: Partial<Record<SecurityEventName, number>> = {}
    for (const [k, v] of Object.entries(hourRows[i] ?? {})) {
      if (!isEventName(k)) continue
      const n = Number(v) || 0
      counts[k] = n
      totals[k] = (totals[k] ?? 0) + n
    }
    return { at: h.toISOString(), counts }
  })

  const lastSeen: Partial<Record<SecurityEventName, string>> = {}
  SECURITY_EVENT_NAMES.forEach((e, i) => {
    const latest = recentRows[i]?.[0]
    if (latest?.at) lastSeen[e] = latest.at
  })

  const since = hours[0].getTime()
  const recent = SECURITY_EVENT_NAMES
    .flatMap((e, i) => (events.includes(e) ? recentRows[i] ?? [] : []))
    .filter((r) => r && typeof r.at === 'string' && Date.parse(r.at) >= since)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, RECENT_LIMIT)

  return {
    stored: true,
    hours: query.hours,
    series,
    totals,
    lastSeen,
    topIps: topTotals(ipRows.map((r) => r ?? []), TOP_IPS).map(({ key, count }) => ({ ip: key, count })),
    recent,
  }
}
