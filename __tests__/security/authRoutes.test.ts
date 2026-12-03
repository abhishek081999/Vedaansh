import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hashOneTimeToken } from '@/lib/security/tokens'

const m = vi.hoisted(() => ({
  auth: vi.fn(), findOne: vi.fn(), insertOne: vi.fn(), updateOne: vi.fn(), close: vi.fn(),
  sendVerification: vi.fn(), sendReset: vi.fn(), hash: vi.fn(), lean: vi.fn(),
}))
vi.mock('@/auth', () => ({ auth: m.auth }))
vi.mock('@/lib/security/presets', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/security/presets')>(), guardRoute: vi.fn(async () => null),
}))
vi.mock('mongodb', () => ({
  MongoClient: class {
    connect() {}
    close = m.close
    db() { return { collection: () => m } }
  },
}))
vi.mock('bcryptjs', () => ({ default: { hash: m.hash } }))
vi.mock('@/lib/email', () => ({ sendVerificationEmail: m.sendVerification, sendPasswordResetEmail: m.sendReset }))
vi.mock('@/lib/db/mongodb', () => ({ default: vi.fn() }))
vi.mock('@/lib/db/models/User', () => ({ User: { findById: () => ({ select: () => ({ lean: m.lean }) }) } }))

import { POST as signup } from '@/app/api/auth/signup/route'
import { POST as forgot } from '@/app/api/auth/forgot-password/route'
import { POST as reset } from '@/app/api/auth/reset-password/route'
import { POST as verify } from '@/app/api/auth/verify/route'
import { GET as verifyLink } from '@/app/api/auth/verify-email/route'
import { GET as refresh } from '@/app/api/auth/refresh-plan/route'

const ctx = { params: Promise.resolve({}) }
const get = (query = '') => new NextRequest(`http://localhost/api/auth/test${query}`)
const post = (body: unknown) => new NextRequest(get().url, {
  method: 'POST', headers: { 'x-vedaansh-locale': 'hi' }, body: JSON.stringify(body),
})
const account = { name: 'Test', email: 'Tester@example.com', password: 'StrongPass123!' }
const email = account.email.toLowerCase()

beforeEach(() => {
  vi.resetAllMocks()
  m.hash.mockResolvedValue('bcrypt-hash')
  m.sendVerification.mockResolvedValue({ success: true })
})

describe('auth endpoints', () => {
  it('creates a free unverified account, stores only a digest and emails the localized raw token', async () => {
    const res = await signup(post(account), ctx)
    expect(res.status).toBe(201)
    expect(await res.json()).toEqual({ success: true, verified: false, message: 'Verification email sent. Please check your inbox.' })
    const token = m.sendVerification.mock.calls[0][1]
    expect(m.sendVerification).toHaveBeenCalledWith(email, expect.stringMatching(/^[a-f0-9]{64}$/), 'hi')
    expect(m.insertOne).toHaveBeenCalledWith(expect.objectContaining({
      email, passwordHash: 'bcrypt-hash', plan: 'free', emailVerified: null,
      verificationToken: hashOneTimeToken(token), verificationExpires: expect.any(Date),
    }))
    expect(m.hash).toHaveBeenCalledWith(account.password, 12)
    expect(m.auth).not.toHaveBeenCalled()
    m.findOne.mockResolvedValue({ _id: 'existing' })
    expect((await signup(post(account), ctx)).status).toBe(409)
    expect(m.sendVerification).toHaveBeenCalledTimes(1)
  })

  it('rejects invalid input with the existing messages before any DB access', async () => {
    for (const [route, body, error] of [
      [signup, { ...account, name: '' }, 'Name must be at least 2 characters'],
      [forgot, {}, 'Invalid email address'],
      [reset, { token: 't', password: 'short' }, 'Password must be at least 12 characters'],
      [verify, { token: 'a'.repeat(513) }, 'Token is required'],
    ] as const) {
      const res = await route(post(body), ctx)
      expect(res.status).toBe(400)
      expect(await res.json()).toEqual({ success: false, error })
    }
    expect(await (await verifyLink(get(), ctx)).json()).toEqual({ success: false, error: 'Missing token' })
    expect(m.close).not.toHaveBeenCalled()
  })

  it('does not disclose account existence, passwordless accounts or reset cooldowns', async () => {
    for (const user of [null, {}, { passwordHash: 'hash', resetRequestedAt: new Date() }, { passwordHash: 'hash' }]) {
      m.findOne.mockResolvedValue(user)
      const res = await forgot(post({ email: account.email }), ctx)
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ success: true, message: 'If that email exists, a reset link has been sent.' })
    }
    expect(m.sendReset).toHaveBeenCalledTimes(1)
    const token = m.sendReset.mock.calls[0][1]
    expect(m.sendReset).toHaveBeenCalledWith(email, token, 'hi')
    expect(m.updateOne).toHaveBeenCalledTimes(1)
    expect(m.updateOne).toHaveBeenCalledWith({ email }, { $set: {
      resetToken: hashOneTimeToken(token), resetRequestedAt: expect.any(Date), resetTokenExpires: expect.any(Date),
    } })
  })

  it('updates the password only while the matching reset token is valid', async () => {
    m.findOne.mockResolvedValue({ _id: 'u' })
    const req = () => post({ token: 'raw', password: account.password })
    m.updateOne.mockResolvedValueOnce({ matchedCount: 1 }).mockResolvedValueOnce({ matchedCount: 0 })
    expect(await (await reset(req(), ctx)).json()).toEqual({ success: true, message: 'Password updated successfully.' })
    expect(m.updateOne).toHaveBeenCalledWith({
      _id: 'u', resetToken: hashOneTimeToken('raw'), resetTokenExpires: { $gt: expect.any(Date) },
    }, { $set: { passwordHash: 'bcrypt-hash', updatedAt: expect.any(Date) }, $unset: { resetToken: '', resetTokenExpires: '' } })
    expect((await reset(req(), ctx)).status).toBe(400)
  })

  it('consumes verification tokens using either endpoint, with distinct success messages', async () => {
    m.updateOne.mockResolvedValue({ matchedCount: 1 })
    expect(await (await verify(post({ token: 'raw' }), ctx)).json()).toEqual({ success: true, message: 'Email verified' })
    expect(await (await verifyLink(get('?token=raw&token=other'), ctx)).json()).toEqual({ success: true, message: 'Email verified successfully' })
    for (const args of m.updateOne.mock.calls) expect(args).toEqual([
      { verificationToken: hashOneTimeToken('raw'), verificationExpires: { $gt: expect.any(Date) } },
      { $set: { emailVerified: expect.any(Date) }, $unset: { verificationToken: '', verificationExpires: '' } },
    ])
    m.updateOne.mockResolvedValue({ matchedCount: 0 })
    expect((await verify(post({ token: 'expired' }), ctx)).status).toBe(400)
  })

  it('requires a session and derives plan and expiry from the same DB record', async () => {
    const res = await refresh(get(), ctx)
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ success: false, error: 'Not authenticated' })
    expect(m.lean).not.toHaveBeenCalled()
    m.auth.mockResolvedValue({ user: { id: 'u', plan: 'platinum' } })
    m.lean.mockResolvedValueOnce(null)
    expect((await refresh(get(), ctx)).status).toBe(404)
    const expiry = new Date(0)
    m.lean.mockResolvedValueOnce({ plan: 'gold', planExpiresAt: expiry })
    expect(await (await refresh(get(), ctx)).json()).toEqual({ success: true, plan: 'free', expiresAt: expiry.toISOString() })
  })
})
