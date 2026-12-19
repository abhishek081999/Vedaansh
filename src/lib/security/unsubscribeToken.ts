// ─────────────────────────────────────────────────────────────
//  src/lib/security/unsubscribeToken.ts
//  Signed, non-expiring token for the announcement unsubscribe
//  link: HMAC-SHA256 of the user id with AUTH_SECRET. The link
//  carries the user id, never the email address.
// ─────────────────────────────────────────────────────────────

import crypto from 'crypto'

function secret(): string {
  const value = process.env.AUTH_SECRET
  if (!value) throw new Error('AUTH_SECRET is not configured')
  return value
}

export function createUnsubscribeToken(userId: string): string {
  return crypto.createHmac('sha256', secret()).update(`unsubscribe:${userId}`).digest('base64url')
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  const expected = Buffer.from(createUnsubscribeToken(userId))
  const given = Buffer.from(token)
  return expected.length === given.length && crypto.timingSafeEqual(expected, given)
}
