import { describe, expect, it, vi, beforeEach } from 'vitest'
import { canRestrictUser } from '@/lib/admin/guards'
import { syncSessionToken, type SessionTokenFields } from '@/lib/security/sessionToken'

const ADMIN = { id: 'a1', email: 'admin@example.com', name: 'Admin', role: 'admin' as const }
const ID = '64b000000000000000000009'

describe('canRestrictUser', () => {
  it('blocks yourself and admins, allows others', () => {
    expect(canRestrictUser({ actorId: 'a1', targetId: 'a1', targetRole: 'user' }).ok).toBe(false)
    expect(canRestrictUser({ actorId: 'a1', targetId: 'b2', targetRole: 'admin' }).ok).toBe(false)
    expect(canRestrictUser({ actorId: 'a1', targetId: 'b2', targetRole: 'power' }).ok).toBe(true)
  })
})

describe('session of a suspended user', () => {
  it('is flagged on the next sync', async () => {
    const token = await syncSessionToken<SessionTokenFields>(
      { id: ID, role: 'user', plan: 'gold', planSyncedAt: 0 },
      {},
      { getPlan: async () => 'gold', getRole: async () => 'user', isSuspended: async () => true },
      1_800_000_000_000,
    )
    expect(token.suspended).toBe(true)
  })

  it('stays normal when not suspended', async () => {
    const token = await syncSessionToken<SessionTokenFields>(
      { id: ID, role: 'user', plan: 'free', planSyncedAt: 0 },
      {},
      { getPlan: async () => 'free', getRole: async () => 'user', isSuspended: async () => false },
      1_800_000_000_000,
    )
    expect(token.suspended).toBeUndefined()
  })
})

const { userDoc, updateOne, audit, deleteAccount, sendReset, sendVerify } = vi.hoisted(() => ({
  userDoc: { current: null as Record<string, unknown> | null },
  updateOne: vi.fn(async () => ({})),
  audit: vi.fn(async () => {}),
  deleteAccount: vi.fn(async () => {}),
  sendReset: vi.fn(async () => ({ success: true })),
  sendVerify: vi.fn(async () => ({ success: true })),
}))

vi.mock('@/lib/db/mongodb', () => ({ default: vi.fn(async () => {}) }))
vi.mock('@/lib/db/models/User', () => ({
  User: {
    findById: () => ({ select: () => ({ lean: async () => userDoc.current }) }),
    updateOne,
  },
}))
vi.mock('@/lib/services/adminAudit', () => ({ logAdminAction: audit }))
vi.mock('@/lib/services/accountLifecycle', () => ({ deleteUserAccount: deleteAccount }))
vi.mock('@/lib/email', () => ({ sendPasswordResetEmail: sendReset, sendVerificationEmail: sendVerify }))

import { runAdminUserAction } from '@/lib/services/adminUserActions'

describe('runAdminUserAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    userDoc.current = { _id: ID, email: 'user@example.com', role: 'user', passwordHash: 'x', emailVerified: null, devices: [{}, {}] }
  })

  it('suspends with a reason and audits it', async () => {
    await runAdminUserAction(ADMIN, ID, { action: 'suspend', reason: 'spam' })
    expect(updateOne).toHaveBeenCalledWith({ _id: ID }, { $set: expect.objectContaining({ suspendedReason: 'spam' }) })
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'user.suspend', targetId: ID }))
  })

  it('refuses to suspend an admin', async () => {
    userDoc.current = { ...userDoc.current!, role: 'admin' }
    await expect(runAdminUserAction(ADMIN, ID, { action: 'suspend', reason: 'x' })).rejects.toThrow(/normal user/)
    expect(updateOne).not.toHaveBeenCalled()
  })

  it('deletes only when the typed email matches', async () => {
    await expect(runAdminUserAction(ADMIN, ID, { action: 'delete', confirmEmail: 'other@example.com' })).rejects.toThrow(/does not match/)
    expect(deleteAccount).not.toHaveBeenCalled()
    const out = await runAdminUserAction(ADMIN, ID, { action: 'delete', confirmEmail: 'USER@example.com' })
    expect(out).toMatchObject({ deleted: true })
    expect(deleteAccount).toHaveBeenCalledWith(ID)
  })

  it('stores a hashed reset token and emails the plain one', async () => {
    await runAdminUserAction(ADMIN, ID, { action: 'sendPasswordReset' })
    const token = (sendReset.mock.calls[0] as unknown[])[1] as string
    const set = (updateOne.mock.calls[0] as unknown[])[1] as { $set: { resetToken: string } }
    expect(set.$set.resetToken).not.toBe(token)
    expect(set.$set.resetToken).toHaveLength(64)
  })

  it('has no password reset for Google-only users', async () => {
    userDoc.current = { ...userDoc.current!, passwordHash: null }
    await expect(runAdminUserAction(ADMIN, ID, { action: 'sendPasswordReset' })).rejects.toThrow(/Google/)
  })

  it('clears devices', async () => {
    const out = await runAdminUserAction(ADMIN, ID, { action: 'clearDevices' })
    expect(updateOne).toHaveBeenCalledWith({ _id: ID }, { $set: { devices: [] } })
    expect(out.message).toMatch(/2 devices/)
  })
})
