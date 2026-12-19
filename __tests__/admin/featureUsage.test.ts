import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db/mongodb', () => ({ default: vi.fn(async () => undefined) }))

const aggregates = vi.hoisted(() => ({ calls: [] as { model: string; pipeline: unknown[] }[], results: {} as Record<string, unknown[][]> }))
function fakeModel(name: string) {
  return {
    collection: { name: name.toLowerCase() + 's' },
    aggregate: vi.fn(async (pipeline: unknown[]) => {
      aggregates.calls.push({ model: name, pipeline })
      return aggregates.results[name]?.shift() ?? []
    }),
    countDocuments: vi.fn(async () => 3),
  }
}
vi.mock('@/lib/db/models/User', () => ({ User: fakeModel('User') }))
vi.mock('@/lib/db/models/Chart', () => ({ Chart: fakeModel('Chart') }))
vi.mock('@/lib/db/models/KundaliMilan', () => ({ KundaliMilan: fakeModel('KundaliMilan') }))
vi.mock('@/lib/db/models/NumerologyReading', () => ({ NumerologyReading: fakeModel('NumerologyReading') }))
vi.mock('@/lib/db/models/LalKitabRemedy', () => ({ LalKitabRemedy: fakeModel('LalKitabRemedy') }))
vi.mock('@/lib/db/models/RemedyPractice', () => ({ RemedyPractice: fakeModel('RemedyPractice') }))
vi.mock('@/lib/db/models/Client', () => ({ Client: fakeModel('Client') }))

import { effectivePlanExpr, nearLimitFloor } from '@/lib/admin/featureUsage'
import { UsageQuerySchema, getUsage } from '@/lib/services/adminUsage'

const A = '64b7f0c2a1b2c3d4e5f60701'
const B = '64b7f0c2a1b2c3d4e5f60702'

describe('feature usage helpers', () => {
  it('counts users from 80% of a limited plan, never on Platinum', () => {
    expect(nearLimitFloor('free')).toBe(16)
    expect(nearLimitFloor('gold')).toBe(160)
    expect(nearLimitFloor('platinum')).toBeNull()
  })

  it('treats an expired paid plan as free, like getEffectivePlan', () => {
    const now = new Date('2026-12-19T00:00:00Z')
    const expr = effectivePlanExpr(now) as { $cond: [{ $and: unknown[] }, string, string] }
    expect(expr.$cond[1]).toBe('$plan')
    expect(expr.$cond[2]).toBe('free')
    expect(JSON.stringify(expr.$cond[0])).toContain('"$gte":["$planExpiresAt"')
  })

  it('takes only the offered ranges', () => {
    expect(UsageQuerySchema.parse({})).toEqual({ days: 30 })
    expect(UsageQuerySchema.safeParse({ days: '45' }).success).toBe(false)
  })
})

describe('getUsage', () => {
  it('sums plans per feature and lists users close to their limit, fullest first', async () => {
    aggregates.results = {
      User: [
        [{ _id: 'free', n: 100 }, { _id: 'gold', n: 10 }, { _id: 'platinum', n: 2 }],
        [{ _id: A, name: 'A', plan: 'free' }, { _id: B, name: 'B', plan: 'gold' }],
      ],
      Chart: [
        [{ _id: A, n: 20 }, { _id: B, n: 170 }],
        [{ _id: 'free', users: 40, activeUsers: 5, records: 90, newRecords: 7 }, { _id: 'gold', users: 8, activeUsers: 2, records: 300, newRecords: 4 }],
      ],
      LalKitabRemedy: [[], [{ _id: 'active', n: 2 }, { _id: 'completed', n: 1 }]],
    }
    const r = await getUsage({ days: 30 })

    expect(r.planUsers).toEqual({ free: 100, gold: 10, platinum: 2 })
    const charts = r.features.find((f) => f.key === 'charts')!
    expect(charts.total).toEqual({ users: 48, activeUsers: 7, records: 390, newRecords: 11 })
    expect(charts.byPlan.platinum.users).toBe(0)
    expect(charts.anonymous).toBe(3)
    expect(r.features.find((f) => f.key === 'lalKitab')!.statuses).toEqual({ active: 2, completed: 1 })
    expect(r.nearLimit.map((u) => [u._id, u.charts, u.limit])).toEqual([[A, 20, 20], [B, 170, 200]])

    // The plan comes from the user document, not from the record.
    const chartPlans = aggregates.calls.find((c) => c.model === 'Chart' && JSON.stringify(c.pipeline).includes('$lookup'))!
    expect(JSON.stringify(chartPlans.pipeline)).toContain('"from":"users"')
  })
})
