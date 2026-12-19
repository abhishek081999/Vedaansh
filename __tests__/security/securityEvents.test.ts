import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A fake Upstash client: records pipeline commands; exec answers from `replies`.
const fake = vi.hoisted(() => ({
  commands: [] as Array<[string, ...unknown[]]>,
  replies: [] as unknown[],
  fail: false,
}))

vi.mock('@upstash/redis', () => ({
  Redis: class {
    pipeline() {
      const p: Record<string, unknown> = {}
      for (const cmd of ['hincrby', 'expire', 'lpush', 'ltrim', 'zincrby', 'hgetall', 'zrange', 'lrange']) {
        p[cmd] = (...args: unknown[]) => { fake.commands.push([cmd, ...args]); return p }
      }
      p.exec = async () => { if (fake.fail) throw new Error('redis down'); return fake.replies }
      return p
    }
  },
}))

beforeEach(() => {
  fake.commands.length = 0
  fake.replies = []
  fake.fail = false
  vi.resetModules()
  vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example.test')
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'token')
})
afterEach(() => { vi.unstubAllEnvs() })

describe('pure helpers', () => {
  it('builds UTC hour and day keys', async () => {
    const { securityHourKey, securityIpKey, securityRecentKey } = await import('@/lib/security/eventNames')
    const at = new Date('2026-12-19T14:35:00Z')
    expect(securityHourKey(at)).toBe('sec:h:2026121914')
    expect(securityIpKey(at)).toBe('sec:ip:20261219')
    expect(securityRecentKey('login_failed')).toBe('sec:recent:login_failed')
  })

  it('lists the hours and UTC days a range covers', async () => {
    const { hourStarts, dayStarts } = await import('@/lib/admin/securityEvents')
    const now = new Date('2026-12-19T02:10:00Z')
    const hours = hourStarts(now, 24)
    expect(hours).toHaveLength(24)
    expect(hours[0].toISOString()).toBe('2026-12-18T03:00:00.000Z')
    expect(hours[23].toISOString()).toBe('2026-12-19T02:00:00.000Z')
    expect(dayStarts(now, 24).map((d) => d.toISOString().slice(0, 10))).toEqual(['2026-12-18', '2026-12-19'])
    expect(dayStarts(now, 168)).toHaveLength(8)
  })

  it('adds up IP scores across days', async () => {
    const { topTotals } = await import('@/lib/admin/securityEvents')
    expect(topTotals([['1.1.1.1', 5, '2.2.2.2', 3], ['2.2.2.2', '4', '3.3.3.3', 1]], 2)).toEqual([
      { key: '2.2.2.2', count: 7 },
      { key: '1.1.1.1', count: 5 },
    ])
  })
})

describe('logSecurityEvent', () => {
  it('stores the redacted event: hourly count, recent list and the IP', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { logSecurityEvent } = await import('@/lib/security/events')
    logSecurityEvent('login_failed', { ip: '9.9.9.9', email: 'a@b.test', emailDomain: 'b.test' })
    const names = fake.commands.map((c) => c[0])
    expect(names).toEqual(['hincrby', 'expire', 'lpush', 'ltrim', 'expire', 'zincrby', 'expire'])
    expect(fake.commands[0]).toEqual(['hincrby', expect.stringMatching(/^sec:h:\d{10}$/), 'login_failed', 1])
    const stored = fake.commands[2][2] as Record<string, unknown>
    expect(stored).toMatchObject({ event: 'login_failed', ip: '9.9.9.9', emailDomain: 'b.test', email: '[redacted]' })
    expect(fake.commands[3]).toEqual(['ltrim', 'sec:recent:login_failed', 0, 99])
    expect(fake.commands[5]).toEqual(['zincrby', expect.stringMatching(/^sec:ip:\d{8}$/), 1, '9.9.9.9'])
  })

  it('skips the IP ranking without a known IP, and never throws when Redis fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    fake.fail = true
    const { logSecurityEvent } = await import('@/lib/security/events')
    expect(() => logSecurityEvent('csrf_blocked', { ip: 'unknown', path: '/api/x' })).not.toThrow()
    expect(fake.commands.map((c) => c[0])).not.toContain('zincrby')
    await new Promise((r) => setTimeout(r, 0)) // the rejected exec is swallowed
  })

  it('keeps nothing without Redis', async () => {
    vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { logSecurityEvent } = await import('@/lib/security/events')
    logSecurityEvent('rate_limit_exceeded', { ip: '1.2.3.4' })
    expect(fake.commands).toHaveLength(0)
  })
})

describe('getSecurityReport', () => {
  it('turns hourly hashes, IP rankings and recent lists into the report', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-19T02:10:00Z'), toFake: ['Date'] })
    const { SECURITY_EVENT_NAMES } = await import('@/lib/security/eventNames')
    const hours = Array.from({ length: 24 }, (_, i) => (i === 23 ? { login_failed: '3', rate_limit_exceeded: 2, junk: 9 } : null))
    const ips = [['5.5.5.5', 2], ['5.5.5.5', 3, '6.6.6.6', 1]]
    const recent = SECURITY_EVENT_NAMES.map((e) => e === 'login_failed'
      ? [{ event: e, at: '2026-12-19T02:05:00.000Z', ip: '5.5.5.5' }, { event: e, at: '2026-12-10T00:00:00.000Z' }]
      : [])
    fake.replies = [...hours, ...ips, ...recent]
    const { getSecurityReport } = await import('@/lib/services/adminSecurity')
    const report = await getSecurityReport({ hours: 24 })
    vi.useRealTimers()

    expect(report.stored).toBe(true)
    expect(report.series).toHaveLength(24)
    expect(report.series[23].counts).toEqual({ login_failed: 3, rate_limit_exceeded: 2 })
    expect(report.totals).toEqual({ login_failed: 3, rate_limit_exceeded: 2 })
    expect(report.topIps).toEqual([{ ip: '5.5.5.5', count: 5 }, { ip: '6.6.6.6', count: 1 }])
    expect(report.lastSeen.login_failed).toBe('2026-12-19T02:05:00.000Z')
    // The 10 Dec entry is outside the 24 hours.
    expect(report.recent).toEqual([{ event: 'login_failed', at: '2026-12-19T02:05:00.000Z', ip: '5.5.5.5' }])
  })

  it('says nothing is stored when Redis fails', async () => {
    fake.fail = true
    const { getSecurityReport } = await import('@/lib/services/adminSecurity')
    const report = await getSecurityReport({ hours: 168 })
    expect(report).toMatchObject({ stored: false, series: [], recent: [], redisError: 'redis down' })
  })
})
