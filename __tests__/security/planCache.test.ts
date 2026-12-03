// The effective plan is cached in Redis for a minute; writes clear it,
// and expiry is still checked on every read.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, unknown>()
const db = { reads: 0, user: null as null | { plan?: string; planExpiresAt?: Date | null } }

vi.mock('@/lib/redis', () => ({
  redis: {
    get: async (k: string) => store.get(k) ?? null,
    set: async (k: string, v: unknown) => { store.set(k, JSON.parse(JSON.stringify(v))) },
    del: async (k: string) => { store.delete(k) },
  },
}))
vi.mock('@/lib/db/mongodb', () => ({ default: async () => {} }))
vi.mock('@/lib/db/models/User', () => ({
  User: {
    findById: () => ({ select: () => ({ lean: async () => { db.reads++; return db.user && { ...db.user } } }) }),
  },
}))

const { getEffectivePlanForUserId, clearPlanCache, planCacheKey } = await import('@/lib/services/userPlan')

const ID = '64b000000000000000000001'
const future = () => new Date(Date.now() + 86_400_000)

beforeEach(() => {
  store.clear()
  db.reads = 0
  db.user = { plan: 'gold', planExpiresAt: future() }
})

describe('plan cache', () => {
  it('reads MongoDB once, then Redis', async () => {
    expect(await getEffectivePlanForUserId(ID)).toBe('gold')
    expect(await getEffectivePlanForUserId(ID)).toBe('gold')
    expect(db.reads).toBe(1)
  })

  it('reads MongoDB again after clearPlanCache', async () => {
    await getEffectivePlanForUserId(ID)
    db.user = { plan: 'platinum', planExpiresAt: future() }
    expect(await getEffectivePlanForUserId(ID)).toBe('gold')
    await clearPlanCache(ID)
    expect(await getEffectivePlanForUserId(ID)).toBe('platinum')
    expect(db.reads).toBe(2)
  })

  it('checks expiry on a cached plan', async () => {
    store.set(planCacheKey(ID), { plan: 'gold', planExpiresAt: new Date(Date.now() - 1000).toISOString() })
    expect(await getEffectivePlanForUserId(ID)).toBe('free')
    expect(db.reads).toBe(0)
  })

  it('does not cache a missing user', async () => {
    db.user = null
    expect(await getEffectivePlanForUserId(ID)).toBeNull()
    expect(store.size).toBe(0)
  })
})
