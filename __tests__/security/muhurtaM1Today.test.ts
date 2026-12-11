// __tests__/security/muhurtaM1Today.test.ts — the M1 day card: panchang runs, every work graded once, cached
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

import { redis } from '@/lib/redis'
import { ACTIVITIES, SAMSKARAS } from '@/lib/engine/muhurtaM1'
import { getMuhurtaM1Today, MuhurtaM1TodayQuerySchema } from '@/lib/services/muhurtaM1Today'

const parse = (extra: Record<string, string> = {}) =>
  MuhurtaM1TodayQuerySchema.parse({ date: '2027-01-12', lat: '28.6139', lng: '77.209', tz: 'Asia/Kolkata', ...extra })

describe('M1 day card', () => {
  beforeEach(() => { store.clear(); vi.mocked(redis.set).mockClear() })

  it('runs the limbs from sunrise to the next sunrise and grades every work once', async () => {
    const r = await getMuhurtaM1Today(parse())
    for (const run of [r.tithis, r.nakshatras, r.yogas, r.karanas]) {
      expect(run[0].start).toBe(r.sunrise)
      expect(run[run.length - 1].end).toBeGreaterThanOrEqual(r.nextSunrise)
      run.slice(1).forEach((x, i) => expect(x.start).toBe(run[i].end))
    }
    // Wedding-dated marriage events need the wedding day and are left out.
    expect(r.works.length).toBe(ACTIVITIES.length + SAMSKARAS.length + 4)
    expect(new Set(r.works.map(w => `${w.kind}:${w.id}`)).size).toBe(r.works.length)
    for (const w of r.works) {
      expect(w.start).toBeGreaterThanOrEqual(r.sunrise)
      expect(w.end).toBeLessThanOrEqual(r.nextSunrise)
      if (w.grade === 'avoid') expect(w.bad?.status).toBe('avoid')
    }
    await getMuhurtaM1Today(parse())
    expect(redis.set).toHaveBeenCalledTimes(1)
  }, 60_000)

  it('ignores any work options in the query', () => {
    expect(parse({ activity: 'journey' } as Record<string, string>)).not.toHaveProperty('activity')
  })
})
