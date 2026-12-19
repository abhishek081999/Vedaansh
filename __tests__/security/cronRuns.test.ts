import { beforeEach, expect, it, vi } from 'vitest'

const store = new Map<string, unknown>()
vi.mock('@/lib/redis', () => ({
  redis: {
    isConfigured: true,
    set: async (k: string, v: unknown) => { store.set(k, v) },
    get: async (k: string) => store.get(k) ?? null,
  },
}))

import { getLastCronRun, recordCronRun } from '@/lib/services/cronRuns'

beforeEach(() => store.clear())

it('records a successful run with its result', async () => {
  const out = await recordCronRun('plan-expiry', async () => ({ sent: 2, failed: 0 }))
  expect(out).toEqual({ sent: 2, failed: 0 })
  const run = await getLastCronRun('plan-expiry')
  expect(run).toMatchObject({ ok: true, result: { sent: 2, failed: 0 } })
})

it('records a failed run and still throws', async () => {
  await expect(recordCronRun('plan-expiry', async () => { throw new Error('db down') })).rejects.toThrow('db down')
  expect(await getLastCronRun('plan-expiry')).toMatchObject({ ok: false, error: 'db down' })
})
