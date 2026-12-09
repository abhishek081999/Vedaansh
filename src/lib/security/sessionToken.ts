// ─────────────────────────────────────────────────────────────
//  src/lib/security/sessionToken.ts
//  The NextAuth jwt callback's logic, kept apart so it can be tested.
//
//  `session.update(data)` posts `data` from the browser to
//  /api/auth/session, and Auth.js hands it to the jwt callback as
//  `session`. It is client-controlled, so it must never set `role` or
//  `plan`: an update only forces a fresh read of both from MongoDB.
// ─────────────────────────────────────────────────────────────

import type { UserPlan } from '@/types/astrology'

import type { AppRole } from '@/lib/security/roles'
export type { AppRole }

export type SessionTokenFields = {
  sub?: string
  id?: string
  role?: AppRole
  plan?: UserPlan
  planSyncedAt?: number
}

export type SignInUser = { id?: string; role?: AppRole; plan?: UserPlan }

export type TokenLookups = {
  getPlan: (userId: string) => Promise<UserPlan | null>
  getRole: (userId: string) => Promise<AppRole | null>
}

/** How long role and plan in the JWT may lag MongoDB. */
export const TOKEN_SYNC_INTERVAL_MS = 60_000

export async function syncSessionToken<T extends SessionTokenFields>(
  token: T,
  { user, trigger }: { user?: SignInUser | null; trigger?: string },
  lookups: TokenLookups,
  now: number = Date.now(),
): Promise<T> {
  // On sign-in the user comes from our own authorize() or the adapter, not the browser.
  if (user) {
    token.role = user.role ?? 'user'
    token.plan = user.plan ?? 'free'
    token.id = user.id
  }

  const userId = token.id ?? token.sub
  if (!userId) return token

  const lastSync = typeof token.planSyncedAt === 'number' ? token.planSyncedAt : 0
  if (trigger !== 'update' && now - lastSync <= TOKEN_SYNC_INTERVAL_MS) return token

  try {
    const [plan, role] = await Promise.all([lookups.getPlan(userId), lookups.getRole(userId)])
    if (plan) token.plan = plan
    if (role) token.role = role
    if (plan && role) token.planSyncedAt = now
  } catch (err) {
    console.error('[auth] token sync error:', err)
  }
  return token
}
