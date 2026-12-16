// ─────────────────────────────────────────────────────────────
//  src/lib/security/cronAuth.ts
//  Scheduled jobs (/api/cron/*) are called by GitHub Actions with
//  `Authorization: Bearer <CRON_SECRET>`. Without the secret set,
//  every call is refused.
// ─────────────────────────────────────────────────────────────

import crypto from 'crypto'

/** Shortest secret accepted: `openssl rand -hex 32` gives 64 characters. */
const MIN_SECRET_LENGTH = 32

export type CronAuthResult = 'ok' | 'not_configured' | 'unauthorized'

export function checkCronAuth(authorization: string | null, secret: string | undefined = process.env.CRON_SECRET): CronAuthResult {
  if (!secret || secret.length < MIN_SECRET_LENGTH) return 'not_configured'
  const match = /^Bearer (.+)$/.exec(authorization ?? '')
  if (!match) return 'unauthorized'
  // Hash both sides so the compare takes the same time whatever the lengths.
  const given = crypto.createHash('sha256').update(match[1]).digest()
  const expected = crypto.createHash('sha256').update(secret).digest()
  return crypto.timingSafeEqual(given, expected) ? 'ok' : 'unauthorized'
}
