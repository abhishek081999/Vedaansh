// ─────────────────────────────────────────────────────────────
//  src/lib/security/eventStore.ts
//  Keeps security events in Redis for the admin Security page:
//  a count per event per hour, the last 100 of each event, and the
//  IPs that raised the most each day. Everything expires after
//  8 days. Writing is fire-and-forget with a short timeout: a
//  request is never slowed down or failed by its log line, and
//  without Redis nothing is kept.
// ─────────────────────────────────────────────────────────────

import { Redis } from '@upstash/redis'
import { securityHourKey, securityIpKey, securityRecentKey, type SecurityEventName } from '@/lib/security/eventNames'

export const SECURITY_RETAIN_SECONDS = 8 * 24 * 60 * 60
export const SECURITY_RECENT_PER_EVENT = 100
const TIMEOUT_MS = 1_000

/** One stored event: its name, when, and the (already redacted) details it was logged with. */
export type StoredSecurityEvent = { event: SecurityEventName; at: string } & Record<string, unknown>

let client: Redis | null | undefined

export function securityRedis(): Redis | null {
  if (client !== undefined) return client
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  client = url && token
    ? new Redis({ url, token, retry: false, signal: () => AbortSignal.timeout(TIMEOUT_MS) })
    : null
  return client
}

/** Queue the writes for one event and return at once. */
export function storeSecurityEvent(stored: StoredSecurityEvent): void {
  const redis = securityRedis()
  if (!redis) return
  try {
    const at = new Date(stored.at)
    const hour = securityHourKey(at)
    const recent = securityRecentKey(stored.event)
    const p = redis.pipeline()
    p.hincrby(hour, stored.event, 1)
    p.expire(hour, SECURITY_RETAIN_SECONDS)
    p.lpush(recent, stored)
    p.ltrim(recent, 0, SECURITY_RECENT_PER_EVENT - 1)
    p.expire(recent, SECURITY_RETAIN_SECONDS)
    if (typeof stored.ip === 'string' && stored.ip && stored.ip !== 'unknown') {
      const day = securityIpKey(at)
      p.zincrby(day, 1, stored.ip)
      p.expire(day, SECURITY_RETAIN_SECONDS)
    }
    p.exec().catch(() => {
      // The console line in logSecurityEvent is still written.
    })
  } catch {
    // Same: never let the store break the caller.
  }
}
