import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  mongoUp: true,
  mongoCalls: 0,
  redisConfigured: true,
  redisUp: true,
  queueDepth: 0,
}))

vi.mock('@/lib/db/mongodb', () => ({
  default: async () => {
    state.mongoCalls++
    if (!state.mongoUp) throw new Error('down')
  },
}))
vi.mock('mongoose', () => ({
  default: {
    connection: {
      get db() {
        return { admin: () => ({ command: async () => ({ ok: 1 }) }) }
      },
    },
  },
}))
vi.mock('@/lib/redis', () => ({
  redis: {
    get isConfigured() { return state.redisConfigured },
    ping: async () => state.redisUp,
  },
}))
vi.mock('@/lib/engine/calculator', () => ({ getChartCalcQueueDepth: () => state.queueDepth }))

import { getReadiness, resetReadinessCache } from '@/lib/services/health'

beforeEach(() => {
  Object.assign(state, { mongoUp: true, mongoCalls: 0, redisConfigured: true, redisUp: true, queueDepth: 0 })
  resetReadinessCache()
})

describe('getReadiness', () => {
  it('is ok when every dependency answers', async () => {
    const r = await getReadiness()
    expect(r.status).toBe('ok')
    expect(r.checks).toEqual({ mongo: 'ok', redis: 'ok', chartQueue: 'ok' })
  })

  it('fails when MongoDB is down', async () => {
    state.mongoUp = false
    const r = await getReadiness()
    expect(r).toMatchObject({ status: 'fail', checks: { mongo: 'down' } })
  })

  it('fails when configured Redis is down, but not when Redis is off', async () => {
    state.redisUp = false
    expect((await getReadiness()).checks.redis).toBe('down')
    resetReadinessCache()
    state.redisConfigured = false
    const r = await getReadiness()
    expect(r).toMatchObject({ status: 'ok', checks: { redis: 'off' } })
  })

  it('fails when the chart queue is backed up', async () => {
    state.queueDepth = 50
    expect(await getReadiness()).toMatchObject({ status: 'fail', checks: { chartQueue: 'busy' } })
  })

  it('reuses one answer for probes within 10 seconds', async () => {
    const t = Date.now()
    await getReadiness(t)
    await getReadiness(t + 5_000)
    expect(state.mongoCalls).toBe(1)
    await getReadiness(t + 11_000)
    expect(state.mongoCalls).toBe(2)
  })
})
