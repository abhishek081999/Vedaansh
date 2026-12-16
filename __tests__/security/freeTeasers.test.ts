// __tests__/security/freeTeasers.test.ts — Free teasers on Gold features send only the preview.
import { NextRequest } from 'next/server'
import { formatInTimeZone } from 'date-fns-tz'
import { describe, expect, it, vi } from 'vitest'

const deps = vi.hoisted(() => ({
  auth: vi.fn<() => Promise<{ user: { id: string } } | null>>().mockResolvedValue(null),
  plan: vi.fn().mockResolvedValue('gold'),
}))
vi.mock('@/auth', () => ({ auth: deps.auth }))
vi.mock('@/lib/security/presets', () => ({
  guardRoute: () => null,
  routeSecurityPresets: { muhurtaRead: () => ({}) },
}))
vi.mock('@/lib/security/planAccess', () => ({
  getEffectivePlanForUserId: deps.plan,
  isFreePlan: async (userId: string) => ((await deps.plan(userId)) ?? 'free') === 'free',
  planMeetsGate: (plan: string) => plan === 'gold' || plan === 'platinum',
  planGateJsonResponse: () => Response.json({ success: false }, { status: 403 }),
}))
vi.mock('@/lib/redis', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/redis')>(),
  redis: { get: async () => null, set: async () => undefined },
}))

import { GET as today } from '@/app/api/muhurta/m1/today/route'
import { GET as check } from '@/app/api/muhurta/m1/route'
import { GET as slow } from '@/app/api/nakshatra/slow-transits/route'

const ctx = { params: Promise.resolve({}) }
const get = (query: string) => new NextRequest(`http://localhost/?${query}`)
const signedIn = () => deps.auth.mockResolvedValueOnce({ user: { id: 'user' } })
const TZ = 'Asia/Kolkata'
const day = (offsetDays: number) => formatInTimeZone(new Date(Date.now() + offsetDays * 86_400_000), TZ, 'yyyy-MM-dd')
const place = `lat=28.6139&lng=77.209&tz=${encodeURIComponent(TZ)}`

describe('Muhurta day card (Free teaser)', () => {
  it('is open signed out, as Free: today only', async () => {
    expect((await today(get(`date=${day(0)}&${place}`), ctx)).status).toBe(200)
    expect((await today(get(`date=${day(10)}&${place}`), ctx)).status).toBe(403)
  }, 60_000)

  it('gives Free today only and Gold any day', async () => {
    signedIn(); deps.plan.mockResolvedValueOnce('free')
    expect((await today(get(`date=${day(0)}&${place}`), ctx)).status).toBe(200)
    signedIn(); deps.plan.mockResolvedValueOnce('free')
    const far = await today(get(`date=${day(10)}&${place}`), ctx)
    expect(far.status).toBe(403)
    expect(await far.json()).toMatchObject({ upgradeRequired: true })
    signedIn(); deps.plan.mockResolvedValueOnce('gold')
    expect((await today(get(`date=${day(10)}&${place}`), ctx)).status).toBe(200)
  }, 60_000)
})

describe('Muhurta M1 moment check (Free teaser)', () => {
  it('checks today for anyone; other dates only for Gold', async () => {
    expect((await check(get(`date=${day(0)}&time=10:00&${place}`), ctx)).status).toBe(200)
    expect((await check(get(`date=${day(10)}&time=10:00&${place}`), ctx)).status).toBe(403)
    signedIn(); deps.plan.mockResolvedValueOnce('gold')
    expect((await check(get(`date=${day(10)}&time=10:00&${place}`), ctx)).status).toBe(200)
  }, 60_000)
})

describe('Slow-planet star transits (Free teaser)', () => {
  it('sends Free only the stay each planet is in now, uncached', async () => {
    signedIn(); deps.plan.mockResolvedValueOnce('free')
    const free = await slow(get('ayanamsha=lahiri&node=true'), ctx)
    expect(free.headers.get('Cache-Control')).toBe('private, no-store')
    const { data } = await free.json()
    expect(data.preview).toBe(true)
    const now = Date.now()
    for (const stays of Object.values(data.planets) as { start: string; end: string }[][]) {
      expect(stays.length).toBeLessThanOrEqual(1)
      for (const s of stays) expect(Date.parse(s.start) <= now && now < Date.parse(s.end)).toBe(true)
    }
    signedIn(); deps.plan.mockResolvedValueOnce('gold')
    const gold = await (await slow(get('ayanamsha=lahiri&node=true'), ctx)).json()
    expect(gold.data).not.toHaveProperty('preview')
    expect((gold.data.planets.Sa as unknown[]).length).toBeGreaterThan(1)
  }, 60_000)
})
