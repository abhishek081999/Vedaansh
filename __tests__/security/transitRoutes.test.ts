import { NextRequest } from 'next/server'
import { describe, expect, it, vi } from 'vitest'
import { GET as personal } from '@/app/api/transit/route'
import { GET as aspects } from '@/app/api/transit/aspects/route'
import { GET as calendar } from '@/app/api/transit/calendar/route'
import { GET as eclipses } from '@/app/api/transit/eclipses/route'
import { POST as forecast } from '@/app/api/transit/forecast/route'
import { POST as moon } from '@/app/api/transit/moon/route'
import { GET as slowSpans } from '@/app/api/transit/slow-spans/route'
import { GET as planets } from '@/app/api/transits/planets/route'

const deps = vi.hoisted(() => ({
  auth: vi.fn<() => Promise<{ user: { id: string } } | null>>().mockResolvedValue(null),
  plan: vi.fn().mockResolvedValue('gold'),
  cache: vi.fn().mockResolvedValue([]),
}))
vi.mock('@/auth', () => ({ auth: deps.auth }))
vi.mock('@/lib/security/presets', () => ({
  guardRoute: () => null,
  routeSecurityPresets: { publicEphemeris: () => ({}) },
}))
vi.mock('@/lib/security/planAccess', () => ({
  getEffectivePlanForUserId: deps.plan,
  isFreePlan: async (userId: string) => ((await deps.plan(userId)) ?? 'free') === 'free',
  planMeetsGate: (plan: string) => plan === 'gold' || plan === 'platinum',
  planGateJsonResponse: () => Response.json({ success: false }, { status: 403 }),
}))
vi.mock('@/lib/redis', () => ({ redis: { get: deps.cache } }))

const ctx = { params: Promise.resolve({}) }
const get = (query: string) => new NextRequest(`http://localhost/?${query}`)
const post = (body: unknown) => new NextRequest('http://localhost/', { method: 'POST', body: JSON.stringify(body) })
const signedIn = () => deps.auth.mockResolvedValueOnce({ user: { id: 'user' } })

describe('transit HTTP contracts', () => {
  it('keeps the personal timeline and current positions as siblings', async () => {
    const res = await personal(get('months=1&startDate=2026-03-01'), ctx)
    expect(await res.json()).toMatchObject({ success: true, data: expect.any(Array), currentPositions: expect.any(Array) })
  })

  it('caps the public timeline at 24 months', async () => {
    expect((await personal(get('months=25'), ctx)).status).toBe(400)
    expect((await personal(get('months=100000'), ctx)).status).toBe(400)
  })

  it('rejects an unknown time zone', async () => {
    expect((await personal(get('months=1&tz=Not/AZone'), ctx)).status).toBe(400)
  })

  it('returns all nine planets at the requested instant, at the top level', async () => {
    const res = await planets(get('date=2000-01-01&at=2000-01-01T12:00:00Z&ayanamsha=lahiri&node=true'), ctx)
    const body = await res.json()
    expect(body).toMatchObject({ success: true, date: '2000-01-01', ayanamsha: 'lahiri', julianDay: 2451545 })
    expect(body.grahas.map((g: { id: string }) => g.id)).toEqual(['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'])
  })

  it('requires sign-in, and sends Free only a headline preview of each Gold tab', async () => {
    const validForecast = () => post({ ascRashi: 1, moonRashi: 2 })
    const validCalendar = () => get('ascRashi=1&moonRashi=2&year=2026&month=3')
    const validAspects = () => get('ascRashi=1&natal=Su-5,Mo-4')
    for (const [handler, request] of [[forecast, validForecast], [calendar, validCalendar], [aspects, validAspects]] as const) {
      expect((await handler(request(), ctx)).status).toBe(401)
      signedIn()
      deps.plan.mockResolvedValueOnce('free')
      const free = await handler(request(), ctx)
      expect(free.status).toBe(200)
      const { data } = await free.json()
      expect(Object.keys(data).sort()).toEqual(['headline', 'lines', 'preview'])
      expect(data.preview).toBe(true)
      expect(data.lines.length).toBeLessThanOrEqual(2)
      signedIn()
      const gold = await (await handler(request(), ctx)).json()
      expect(gold.data).not.toHaveProperty('preview')
    }
    // The printable month stays Gold.
    signedIn()
    deps.plan.mockResolvedValueOnce('free')
    expect((await calendar(get('ascRashi=1&moonRashi=2&year=2026&month=3&format=html'), ctx)).status).toBe(403)
  })

  it('returns printable calendar HTML without a JSON envelope', async () => {
    signedIn()
    const res = await calendar(get('ascRashi=1&moonRashi=2&year=2026&month=3&format=html'), ctx)
    expect(res.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(res.headers.get('Content-Disposition')).toBe('inline; filename="gochar-2026-03.html"')
    expect(await res.text()).toMatch(/<html\b/i)
  })

  it('keeps the public slow-spans cache header even when signed in', async () => {
    signedIn()
    const res = await slowSpans(get('start=2026-03-01&years=1'), ctx)
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=86400, stale-while-revalidate=604800')
    expect(await res.json()).toHaveProperty('success', true)
  })

  it('serves a cached eclipse list with the default two-year horizon', async () => {
    const res = await eclipses(get('lat=10.123&lng=-70.123'), ctx)
    expect(deps.cache).toHaveBeenCalledWith(expect.stringMatching(/^eclipses:v1:\d{4}-\d\d-\d\d:10\.12:-70\.12:2$/))
    expect(await res.json()).toEqual({ success: true, data: { eclipses: [] } })
  })

  it('returns domain errors as 400s', async () => {
    signedIn()
    const badMap = await aspects(get('ascRashi=1&natal=Su-15'), ctx)
    expect(badMap.status).toBe(400)
    expect(await badMap.json()).toEqual({ success: false, error: 'Invalid natal map (expected Su-5,Mo-4,...)' })
    signedIn()
    const badDeg = await aspects(get('ascRashi=1&natal=Su-5&natalDeg=Su-999'), ctx)
    expect(badDeg.status).toBe(400)
    const noMoon = await moon(post({
      natal: { grahas: [{ id: 'Su', lonSidereal: 1, rashi: 1, nakshatraIndex: 0 }], lagnas: { ascDegree: 0, ascRashi: 1 } },
      moonLon: 3,
    }), ctx)
    expect(noMoon.status).toBe(400)
    expect(await noMoon.json()).toEqual({ success: false, error: 'Natal Moon required' })
  })
})
