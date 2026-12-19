import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Account deletion must remove every row that points at the user.
// No database: each model records the calls deleteUserAccount makes.

const calls = vi.hoisted(() => [] as Array<{ model: string; op: string; filter: any; update?: any }>)

const recorder = vi.hoisted(() => (model: string) => ({
  deleteMany: async (filter: any) => { calls.push({ model, op: 'deleteMany', filter }) },
  deleteOne: async (filter: any) => { calls.push({ model, op: 'deleteOne', filter }) },
  updateMany: async (filter: any, update: any) => { calls.push({ model, op: 'updateMany', filter, update }) },
}))

const CHARTS = vi.hoisted(() => [{ _id: 'chart-1', cachedDataId: 'cache-1' }])

vi.mock('@/lib/db/mongodb', () => ({ default: async () => {} }))
vi.mock('@/lib/services/userPlan', () => ({ clearPlanCache: async () => {} }))
vi.mock('@/lib/db/rawMongo', () => ({
  getMongoDb: async () => ({ collection: (name: string) => recorder(`raw:${name}`) }),
}))
vi.mock('@/lib/db/models/User', () => ({
  User: { ...recorder('User'), findById: () => ({ select: () => ({ lean: async () => ({ email: 'Owner@X.test' }) }) }) },
}))
vi.mock('@/lib/db/models/Chart', () => ({
  Chart: { ...recorder('Chart'), find: () => ({ select: () => ({ lean: async () => CHARTS }) }) },
  ChartCache: recorder('ChartCache'),
}))
vi.mock('@/lib/db/models/Client', () => ({ Client: recorder('Client') }))
vi.mock('@/lib/db/models/Subscription', () => ({ Subscription: recorder('Subscription') }))
vi.mock('@/lib/db/models/KundaliMilan', () => ({ KundaliMilan: recorder('KundaliMilan') }))
vi.mock('@/lib/db/models/NumerologyReading', () => ({ NumerologyReading: recorder('NumerologyReading') }))
vi.mock('@/lib/db/models/LalKitabRemedy', () => ({ LalKitabRemedy: recorder('LalKitabRemedy') }))
vi.mock('@/lib/db/models/RemedyPractice', () => ({ RemedyPractice: recorder('RemedyPractice') }))
vi.mock('@/lib/db/models/PaymentRequest', () => ({ PaymentRequest: recorder('PaymentRequest') }))
vi.mock('@/lib/db/models/PaymentEvent', () => ({ PaymentEvent: recorder('PaymentEvent') }))
vi.mock('@/lib/db/models/EmailEvent', () => ({ EmailEvent: recorder('EmailEvent') }))
vi.mock('@/lib/db/models/FeatureRequest', () => ({ FeatureRequest: recorder('FeatureRequest') }))

import { deleteUserAccount } from '@/lib/services/accountLifecycle'

const USER_ID = '64b7f0c2a1b2c3d4e5f60718'

/** Models whose schema has a `userId` that refers to User, read from the model files. */
function userOwnedModels(): string[] {
  const dir = join(process.cwd(), 'src/lib/db/models')
  return readdirSync(dir)
    .filter((f) => f.endsWith('.ts'))
    .filter((f) => /userId:\s*\{[^}]*ref:\s*'User'/.test(readFileSync(join(dir, f), 'utf8')))
    .map((f) => f.replace(/\.ts$/, ''))
}

const isUser = (v: unknown) => String(v) === USER_ID

describe('deleteUserAccount', () => {
  beforeEach(() => { calls.length = 0 })

  it('deletes the rows of every model that stores the user id', async () => {
    await deleteUserAccount(USER_ID)
    const deleted = new Set(
      calls.filter((c) => c.op === 'deleteMany' && isUser(c.filter?.userId)).map((c) => c.model),
    )
    const owned = userOwnedModels()
    expect(owned.length).toBeGreaterThan(5)
    for (const model of owned) expect(deleted, `${model} rows survive account deletion`).toContain(model)
  })

  it('removes the user, their chart caches, and their auth rows', async () => {
    await deleteUserAccount(USER_ID)
    expect(calls.some((c) => c.model === 'User' && c.op === 'deleteOne' && isUser(c.filter._id))).toBe(true)
    expect(calls.some((c) => c.model === 'ChartCache' && c.filter._id?.$in?.includes('cache-1'))).toBe(true)
    expect(calls.some((c) => c.model === 'ChartCache' && c.filter.chartId?.$in?.includes('chart-1'))).toBe(true)
    for (const name of ['raw:accounts', 'raw:sessions']) {
      expect(calls.some((c) => c.model === name && isUser(c.filter.userId))).toBe(true)
    }
    expect(calls.some((c) => c.model === 'raw:users' && isUser(c.filter._id))).toBe(true)
  })

  it('removes failed-send logs that hold the user\'s address', async () => {
    await deleteUserAccount(USER_ID)
    expect(calls.some((c) => c.model === 'EmailEvent' && c.op === 'deleteMany' && c.filter.to === 'owner@x.test')).toBe(true)
  })

  it('takes back the user\'s votes on other people\'s feature requests', async () => {
    await deleteUserAccount(USER_ID)
    const pull = calls.find((c) => c.model === 'FeatureRequest' && c.op === 'updateMany')
    expect(pull).toBeDefined()
    expect(isUser(pull!.filter.voters)).toBe(true)
    expect(isUser(pull!.update.$pull.voters)).toBe(true)
    expect(pull!.update.$inc).toEqual({ voteCount: -1 })
  })
})
