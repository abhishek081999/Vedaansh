// ─────────────────────────────────────────────────────────────
//  src/lib/services/emailEvents.ts
//  Logs each email send for the admin Email page. Never throws and
//  never delays a send: it writes only when the database is already
//  connected (every sender runs after connectDB) and is not awaited.
// ─────────────────────────────────────────────────────────────

import mongoose from 'mongoose'
import { EmailEvent } from '@/lib/db/models/EmailEvent'
import { emailErrorText, type EmailKind } from '@/lib/admin/emailEvents'

export type EmailEventInput = { kind: EmailKind; ok: boolean; count?: number; to?: string | string[]; error?: unknown }

export function toEmailEventDoc(input: EmailEventInput) {
  const to = Array.isArray(input.to) ? input.to.join(', ') : input.to
  return {
    kind: input.kind,
    ok: input.ok,
    count: Math.max(1, Math.floor(input.count ?? 1)),
    ...(input.ok ? {} : { to: to ? to.slice(0, 320) : undefined, error: emailErrorText(input.error) }),
  }
}

export function recordEmailEvent(input: EmailEventInput): void {
  if (mongoose.connection.readyState !== 1) return
  try {
    EmailEvent.create(toEmailEventDoc(input)).catch((err: unknown) => {
      console.warn('[email-events] could not record', input.kind, err instanceof Error ? err.message : err)
    })
  } catch {
    // Logging must never break a send.
  }
}

/** Passes a sender's result through, logging whether it went out. */
export function trackEmail<T extends { success: boolean; error?: unknown }>(
  kind: EmailKind,
  to: string | string[],
  send: Promise<T>,
): Promise<T> {
  return send.then((result) => {
    recordEmailEvent({ kind, ok: result.success, to, error: result.error })
    return result
  })
}
