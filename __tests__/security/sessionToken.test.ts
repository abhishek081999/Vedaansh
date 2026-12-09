// session.update(data) sends `data` from the browser to the jwt callback.
// It must never grant a role or plan: those come from sign-in and MongoDB only.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { syncSessionToken, TOKEN_SYNC_INTERVAL_MS, type SessionTokenFields, type TokenLookups } from '@/lib/security/sessionToken'

const ID = '64b000000000000000000001'
const NOW = 1_800_000_000_000

function lookups(plan: 'free' | 'gold' | 'platinum' | null, role: 'user' | 'admin' | null): TokenLookups & {
  getPlan: ReturnType<typeof vi.fn>
  getRole: ReturnType<typeof vi.fn>
} {
  return { getPlan: vi.fn(async () => plan), getRole: vi.fn(async () => role) }
}

const freshUserToken = (): SessionTokenFields => ({ id: ID, role: 'user', plan: 'free', planSyncedAt: NOW })

describe('src/auth.ts jwt callback', () => {
  it('never copies client update() data into the token', () => {
    const src = readFileSync(join(process.cwd(), 'src/auth.ts'), 'utf8')
    const jwt = src.slice(src.indexOf('async jwt('), src.indexOf('async session('))
    expect(jwt).toContain('syncSessionToken(')
    expect(jwt).not.toMatch(/\bsession\s*\??\.\s*(role|plan)\b/)
    expect(jwt).not.toMatch(/async jwt\(\{[^}]*\bsession\b/)
  })
})

describe('syncSessionToken', () => {
  it('ignores a role or plan the client sends with update()', async () => {
    // The callback no longer receives `session` at all; the update only forces a re-read.
    const token = await syncSessionToken(freshUserToken(), { trigger: 'update' }, lookups('free', 'user'), NOW)
    expect(token.role).toBe('user')
    expect(token.plan).toBe('free')
  })

  it('forces a MongoDB read on update even inside the sync interval', async () => {
    const l = lookups('gold', 'user')
    const token = await syncSessionToken(freshUserToken(), { trigger: 'update' }, l, NOW + 1)
    expect(l.getPlan).toHaveBeenCalledWith(ID)
    expect(l.getRole).toHaveBeenCalledWith(ID)
    expect(token.plan).toBe('gold')
  })

  it('skips the lookup inside the interval without an update', async () => {
    const l = lookups('gold', 'admin')
    const token = await syncSessionToken(freshUserToken(), {}, l, NOW + 1)
    expect(l.getPlan).not.toHaveBeenCalled()
    expect(token.role).toBe('user')
  })

  it('demotes a stale admin token once the interval passes', async () => {
    const token = await syncSessionToken(
      { id: ID, role: 'admin', plan: 'free', planSyncedAt: NOW },
      {},
      lookups('free', 'user'),
      NOW + TOKEN_SYNC_INTERVAL_MS + 1,
    )
    expect(token.role).toBe('user')
    expect(token.planSyncedAt).toBe(NOW + TOKEN_SYNC_INTERVAL_MS + 1)
  })

  it('takes role and plan from the signed-in user, then MongoDB', async () => {
    const token = await syncSessionToken<SessionTokenFields>({ sub: ID }, { user: { id: ID, role: 'user', plan: 'free' } }, lookups('platinum', 'user'), NOW)
    expect(token.id).toBe(ID)
    expect(token.plan).toBe('platinum')
    expect(token.planSyncedAt).toBe(NOW)
  })

  it('keeps the token and retries next request when a lookup fails', async () => {
    const l: TokenLookups = { getPlan: async () => { throw new Error('down') }, getRole: async () => 'admin' }
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const token = await syncSessionToken<SessionTokenFields>({ id: ID, role: 'user', plan: 'free' }, { trigger: 'update' }, l, NOW)
    expect(token.role).toBe('user')
    expect(token.planSyncedAt).toBeUndefined()
    errors.mockRestore()
  })
})
