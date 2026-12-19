import { createHmac } from 'node:crypto'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  auth: vi.fn(), guard: vi.fn(), verify: vi.fn(), remove: vi.fn(), export: vi.fn(),
  get: vi.fn(), set: vi.fn(), activate: vi.fn(), revoke: vi.fn(), record: vi.fn(),
}))
vi.mock('@/auth', () => ({ auth: m.auth }))
vi.mock('@/lib/security/presets', async original => ({
  ...await original<typeof import('@/lib/security/presets')>(), guardRoute: m.guard,
}))
vi.mock('@/lib/services/accountLifecycle', () => ({
  deleteUserAccount: m.remove, verifyAccountDeletionPassword: m.verify, buildUserDataExport: m.export,
}))
vi.mock('@/lib/redis', () => ({
  redis: { get: m.get, set: m.set }, atlasCacheKey: (q: string) => q,
  atlasReverseCacheKey: () => 'reverse', CACHE_TTL: { ATLAS: 100 },
}))
vi.mock('@/lib/services/activation', () => ({ activatePayment: m.activate, revokePayment: m.revoke }))
vi.mock('@/lib/security/events', () => ({ logSecurityEvent: vi.fn() }))
vi.mock('@/lib/services/paymentEvents', () => ({ recordPaymentEvent: m.record }))
import { DELETE } from '@/app/api/user/account/route'
import { GET as download } from '@/app/api/user/export/route'
import { POST as webhook } from '@/app/api/webhooks/razorpay/route'
import { GET as atlas } from '@/app/api/atlas/search/route'

const ctx = { params: Promise.resolve({}) }
const uid = 'abcdef1234567890'
const request = (method: string, body?: string, headers?: Record<string, string>) =>
  new NextRequest('https://example.test/api/test', { method, body, headers })
const del = (confirmPhrase = 'DELETE') => request('DELETE', JSON.stringify({ confirmPhrase, password: 'pass', userId: 'other' }))

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('RAZORPAY_WEBHOOK_SECRET', 'test-key')
})
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

describe('account lifecycle endpoints', () => {
  it('requires a session and prevents admin self-deletion', async () => {
    expect((await DELETE(del(), ctx)).status).toBe(401)
    expect((await download(request('GET'), ctx)).status).toBe(401)
    m.auth.mockResolvedValue({ user: { id: uid, role: 'admin' } })
    expect((await DELETE(del(), ctx)).status).toBe(403)
    expect(m.verify).not.toHaveBeenCalled()
    expect(m.remove).not.toHaveBeenCalled()
    expect(m.export).not.toHaveBeenCalled()
  })

  it('requires confirmation and password verification, then deletes only the session owner', async () => {
    m.auth.mockResolvedValue({ user: { id: uid } })
    expect((await DELETE(del('delete'), ctx)).status).toBe(400)
    expect(m.verify).not.toHaveBeenCalled()
    m.verify.mockResolvedValueOnce({ ok: false, error: 'Incorrect password' })
    expect(await (await DELETE(del(), ctx)).json()).toEqual({ success: false, error: 'Incorrect password' })
    expect(m.remove).not.toHaveBeenCalled()
    m.verify.mockResolvedValueOnce({ ok: true })
    expect(await (await DELETE(del(), ctx)).json()).toEqual({ success: true })
    expect(m.verify).toHaveBeenLastCalledWith(uid, 'pass')
    expect(m.remove).toHaveBeenCalledExactlyOnceWith(uid)
  })

  it('downloads the unwrapped owner export without caching', async () => {
    m.auth.mockResolvedValue({ user: { id: uid } })
    m.export.mockResolvedValueOnce(null).mockResolvedValueOnce({ charts: [] })
    expect((await download(request('GET'), ctx)).status).toBe(404)
    const res = await download(request('GET'), ctx)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(res.headers.get('Content-Disposition')).toMatch(/attachment; filename="vedaansh-export-34567890-\d+\.json"/)
    expect(await res.json()).toEqual({ charts: [] })
    expect(m.export).toHaveBeenLastCalledWith(uid)
  })
})

describe('Razorpay deliveries', () => {
  const raw = '{ "event": "refund.processed", "payload": {"refund":{"entity":{"payment_id":"p","amount":42}}} }'
  const signature = createHmac('sha256', 'test-key').update(raw).digest('hex')
  const send = (body: string) => webhook(request('POST', body, { 'x-razorpay-signature': signature }), ctx)

  it('checks the signature against the unmodified body without accessing a session', async () => {
    const res = await send(JSON.stringify(JSON.parse(raw)))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Invalid signature' })
    expect(m.get).not.toHaveBeenCalled()
    expect(m.revoke).not.toHaveBeenCalled()
    expect(m.auth).not.toHaveBeenCalled()
  })

  it('records success, skips duplicate deliveries, and leaves failed deliveries retryable', async () => {
    m.revoke.mockRejectedValueOnce(new Error('temporary'))
    expect((await send(raw)).status).toBe(500)
    expect(m.set).not.toHaveBeenCalled()
    expect(await (await send(raw)).json()).toEqual({ received: true })
    expect(m.revoke).toHaveBeenLastCalledWith('p', 'refund', 42)
    expect(m.set).toHaveBeenCalledExactlyOnceWith(m.get.mock.calls[0][0], '1', 21600)
    m.get.mockResolvedValueOnce('1')
    expect(await (await send(raw)).json()).toEqual({ received: true, duplicate: true })
    expect(m.revoke).toHaveBeenCalledTimes(2)
    expect(m.auth).not.toHaveBeenCalled()
    // The failed delivery is in the admin payment log; the bad signature from the first test too.
    expect(m.record).toHaveBeenCalledWith(expect.objectContaining({ kind: 'webhook_error', paymentId: 'p', message: 'refund.processed: temporary' }))
  })

  it('logs a failed payment from our checkout and ignores one from elsewhere', async () => {
    const signed = (body: string) => webhook(request('POST', body, {
      'x-razorpay-signature': createHmac('sha256', 'test-key').update(body).digest('hex'),
    }), ctx)
    const failed = (notes: object) => JSON.stringify({ event: 'payment.failed', payload: { payment: { entity: {
      id: 'pay_f', order_id: 'order_f', amount: 16800, currency: 'INR',
      error_description: 'Card declined by bank', error_reason: 'payment_failed', notes,
    } } } })
    m.record.mockClear()
    expect(await (await signed(failed({ userId: 'u1', plan: 'gold', interval: 'monthly' }))).json()).toEqual({ received: true })
    expect(m.record).toHaveBeenCalledExactlyOnceWith({
      kind: 'payment_failed', userId: 'u1', orderId: 'order_f', paymentId: 'pay_f', plan: 'gold', interval: 'monthly',
      amount: 16800, currency: 'INR', message: 'Card declined by bank — payment_failed',
    })
    m.record.mockClear()
    await signed(failed({}))
    expect(m.record).not.toHaveBeenCalled()
    expect(m.activate).not.toHaveBeenCalled()
  })
})

it('serves Atlas cache hits without consuming upstream quota; blocks misses before any fetch', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  m.guard.mockImplementation((_req, policy) => policy.rateLimit ? new Response(null, { status: 429 }) : null)
  for (const [query, cached] of [['q=Delhi', [{ name: 'Delhi' }]], ['lat=1&lng=2', { name: 'Delhi' }]] as const) {
    const get = () => atlas(new NextRequest(`https://example.test/api/atlas/search?${query}`), ctx)
    m.get.mockResolvedValueOnce(cached)
    expect(await (await get()).json()).toEqual({ results: [{ name: 'Delhi' }], fromCache: true })
    expect((await get()).status).toBe(429)
  }
  expect(fetch).not.toHaveBeenCalled()
  expect(m.auth).not.toHaveBeenCalled()
})
