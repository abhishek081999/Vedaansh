import { afterEach, describe, expect, it, vi } from 'vitest'

const redisMock = {
  eval: vi.fn(),
}

vi.mock('@upstash/redis', () => ({
  Redis: vi.fn(function Redis() {
    return redisMock
  }),
}))

async function loadEnforce() {
  const mod = await import('@/lib/security/rateLimit')
  return mod.enforceRateLimit
}

describe('enforceRateLimit', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
    vi.restoreAllMocks()
    redisMock.eval.mockReset()
  })

  it('counts and repairs the TTL in a single Redis round trip', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.upstash.io')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    // The script re-applies EXPIRE when TTL < 0 and reports the window back.
    redisMock.eval.mockResolvedValue([501, 60])

    const enforceRateLimit = await loadEnforce()
    const result = await enforceRateLimit(
      new Request('https://vedaansh.com/api/panchang', {
        headers: { 'cf-connecting-ip': '203.0.113.9' },
      }),
      { bucket: 'public-ephemeris', limit: 500, windowSeconds: 60 },
    )

    expect(redisMock.eval).toHaveBeenCalledTimes(1)
    const [script, keys, args] = redisMock.eval.mock.calls[0]
    expect(script).toMatch(/INCR[\s\S]*TTL[\s\S]*EXPIRE/)
    expect(keys).toEqual(['rl:public-ephemeris:203.0.113.9'])
    expect(args).toEqual([60])
    expect(result.allowed).toBe(false)
    expect(result.retryAfterSeconds).toBe(60)
  })

  it('allows the first user-facing request in production when Redis is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')

    const enforceRateLimit = await loadEnforce()
    const result = await enforceRateLimit(
      new Request('https://vedaansh.com/api/chart/calculate', {
        headers: { 'cf-connecting-ip': '198.51.100.1' },
      }),
      {
        bucket: 'chart_calculate_anon',
        limit: 120,
        windowSeconds: 60,
      },
    )

    expect(result.allowed).toBe(true)
  })

  it('allows the first strict-bucket request in production when Redis is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')

    const enforceRateLimit = await loadEnforce()
    const result = await enforceRateLimit(
      new Request('https://vedaansh.com/api/auth/forgot-password', {
        headers: { 'cf-connecting-ip': '198.51.100.1' },
      }),
      {
        bucket: 'auth-forgot-password',
        limit: 15,
        windowSeconds: 900,
        strict: true,
      },
    )

    expect(result.allowed).toBe(true)
  })

  it('enforces limits in memory when Redis is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const enforceRateLimit = await loadEnforce()
    const config = { bucket: 'auth-signin', limit: 3, windowSeconds: 900, strict: true }
    const make = (ip: string) =>
      new Request('https://vedaansh.com/api/auth/callback/credentials', {
        headers: { 'cf-connecting-ip': ip },
      })

    const results = []
    for (let i = 0; i < 4; i++) results.push(await enforceRateLimit(make('198.51.100.7'), config))
    expect(results.map(r => r.allowed)).toEqual([true, true, true, false])
    expect(results[3].retryAfterSeconds).toBeGreaterThan(0)

    // Other IPs keep their own counters.
    expect((await enforceRateLimit(make('198.51.100.8'), config)).allowed).toBe(true)
  })

  it('falls back to memory limits when Redis errors', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.upstash.io')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    redisMock.eval.mockRejectedValue(new Error('ERR max requests limit exceeded. quota exceeded'))

    const enforceRateLimit = await loadEnforce()
    const config = { bucket: 'coupon-validate', limit: 2, windowSeconds: 900 }
    const req = () =>
      new Request('https://vedaansh.com/api/subscription/coupon/validate', {
        headers: { 'cf-connecting-ip': '203.0.113.20' },
      })

    expect((await enforceRateLimit(req(), config)).allowed).toBe(true)
    expect((await enforceRateLimit(req(), config)).allowed).toBe(true)
    expect((await enforceRateLimit(req(), config)).allowed).toBe(false)
  })

  it('puts production requests without a client IP in one shared, larger bucket', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const mod = await import('@/lib/security/rateLimit')
    const config = { bucket: 'auth-signin', limit: 2, windowSeconds: 900, strict: true }
    const shared = config.limit * mod.UNKNOWN_IP_LIMIT_MULTIPLIER
    const noIp = () => new Request('https://vedaansh.com/api/auth/callback/credentials')

    const results = []
    for (let i = 0; i < shared + 1; i++) results.push(await mod.enforceRateLimit(noIp(), config))
    expect(results.slice(0, shared).every(r => r.allowed)).toBe(true)
    expect(results[shared].allowed).toBe(false)
    expect(results[shared].limit).toBe(shared)

    // Visitors whose IP is known keep their own normal counters.
    const known = new Request('https://vedaansh.com/api/auth/callback/credentials', {
      headers: { 'cf-connecting-ip': '198.51.100.30' },
    })
    expect((await mod.enforceRateLimit(known, config)).limit).toBe(config.limit)
  })

  it('counts unknown-IP requests under their own Redis key', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://example.upstash.io')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    redisMock.eval.mockResolvedValue([1, 60])

    const enforceRateLimit = await loadEnforce()
    const result = await enforceRateLimit(new Request('https://vedaansh.com/api/atlas/search'), {
      bucket: 'atlas_search',
      limit: 500,
      windowSeconds: 60,
    })

    expect(result.allowed).toBe(true)
    expect(redisMock.eval.mock.calls[0][1]).toEqual(['rl:atlas_search:unknown'])
  })

  it('allows requests in development when Redis is not configured', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')

    const enforceRateLimit = await loadEnforce()
    const result = await enforceRateLimit(new Request('https://vedaansh.com/api/chart/calculate'), {
      bucket: 'chart_calculate_anon',
      limit: 120,
      windowSeconds: 60,
    })

    expect(result.allowed).toBe(true)
  })
})
