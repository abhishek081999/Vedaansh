import { afterEach, describe, expect, it, vi } from 'vitest'

// A Redis that never answers until released: models an Upstash slowdown.
const pending: Array<() => void> = []
const setMock = vi.fn(() => new Promise<void>(resolve => { pending.push(resolve) }))

vi.mock('@upstash/redis', () => ({
  Redis: class { set = setMock; get = vi.fn() },
}))

describe('chart cache write queue', () => {
  afterEach(() => { delete process.env.UPSTASH_REDIS_REST_URL; delete process.env.UPSTASH_REDIS_REST_TOKEN })

  it('stays bounded while Redis is stalled, so charts are not held in memory', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example.invalid'
    process.env.UPSTASH_REDIS_REST_TOKEN = 't'
    const { redis, pendingChartCacheWrites } = await import('@/lib/redis')

    for (let i = 0; i < 50; i++) redis.cacheChart(`v27:chart:${i}`, { grahas: [i] })
    redis.cacheChart('v27:chart:0', { grahas: [0] }) // duplicate key is not queued twice
    expect(pendingChartCacheWrites()).toBe(4)

    // Drain: each write starts only after the previous one finishes.
    while (pending.length || pendingChartCacheWrites()) {
      await new Promise(r => setTimeout(r, 0))
      pending.shift()?.()
    }
    expect(setMock).toHaveBeenCalledTimes(4)
    expect(pendingChartCacheWrites()).toBe(0)

    redis.cacheChart('v27:chart:after', { grahas: [] })
    expect(pendingChartCacheWrites()).toBe(1)
  })
})
