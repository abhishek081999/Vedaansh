// __tests__/security/muhurtaM1DaysCache.test.ts — the M1 month calendar is built once and then read from Redis
import { describe, it, expect, vi, beforeEach } from 'vitest'

const store = vi.hoisted(() => new Map<string, unknown>())
vi.mock('@/lib/redis', async importOriginal => {
  const real = await importOriginal<typeof import('@/lib/redis')>()
  return {
    ...real,
    redis: {
      get: vi.fn(async (k: string) => store.get(k) ?? null),
      set: vi.fn(async (k: string, v: unknown) => { store.set(k, v) }),
    },
  }
})

import { redis, muhurtaM1DaysCacheKey } from '@/lib/redis'
import { getMuhurtaM1Days, MuhurtaM1DaysQuerySchema } from '@/lib/services/muhurtaM1Days'

const parse = (extra: Record<string, string> = {}) =>
  MuhurtaM1DaysQuerySchema.parse({ month: '2027-02', lat: '28.6139', lng: '77.209', tz: 'Asia/Kolkata', ...extra })

describe('M1 month calendar cache', () => {
  beforeEach(() => { store.clear(); vi.mocked(redis.set).mockClear() })

  it('builds a month once and serves the second request from the cache', async () => {
    const first = await getMuhurtaM1Days(parse())
    expect(first.days).toHaveLength(28)
    expect(redis.set).toHaveBeenCalledTimes(1)
    const second = await getMuhurtaM1Days(parse({ regions: 'yamuna,madhyaDesha' }))
    expect(second).toBe(first) // Delhi's auto regions and the same explicit list share one entry
    expect(redis.set).toHaveBeenCalledTimes(1)
  }, 60_000)

  it('keys on every option, with lists in any order', () => {
    const base = { month: '2027-02', lat: 28.6139, lng: 77.209, tz: 'Asia/Kolkata', purposes: ['marriage', 'house'], regions: [], natalNak: null, nature: null }
    const key = muhurtaM1DaysCacheKey(base)
    expect(muhurtaM1DaysCacheKey({ ...base, purposes: ['house', 'marriage'] })).toBe(key)
    for (const change of [{ month: '2027-03' }, { natalNak: 4 }, { nature: 'kshipra' }, { regions: ['pushkar'] }, { purposes: [] }]) {
      expect(muhurtaM1DaysCacheKey({ ...base, ...change })).not.toBe(key)
    }
  })
})
