import { redactForLog } from '@/lib/security/safeLog'
import type { SecurityEventName } from '@/lib/security/eventNames'
import { storeSecurityEvent } from '@/lib/security/eventStore'

export type { SecurityEventName } from '@/lib/security/eventNames'

/**
 * Logs a security event to the console and keeps it in Redis for the admin
 * Security page (src/lib/security/eventStore.ts). Pass `ip` (getClientIp) where
 * there is a request, so the page can list the addresses behind most events.
 * Never throws and never waits on Redis.
 */
export function logSecurityEvent(
  event: SecurityEventName,
  meta: Record<string, unknown> = {},
): void {
  const payload = redactForLog({
    event,
    ...meta,
    at: new Date().toISOString(),
  })
  console.warn('[security-event]', JSON.stringify(payload))
  storeSecurityEvent(payload)
}
