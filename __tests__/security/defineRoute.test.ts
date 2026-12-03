// defineRoute: the order of checks and the response shapes every route relies on.

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { z } from 'zod'

const state = vi.hoisted(() => ({
  userId: undefined as string | undefined,
  plan: 'free' as string | null,
  blocked: null as Response | null,
  calls: [] as string[],
  guardContext: undefined as unknown,
}))

vi.mock('@/auth', () => ({
  auth: async () => {
    state.calls.push('auth')
    return state.userId ? { user: { id: state.userId } } : null
  },
}))
vi.mock('@/lib/security/presets', () => ({
  guardRoute: async (_req: Request, _preset: unknown, context: unknown) => {
    state.calls.push('guard')
    state.guardContext = context
    return state.blocked
  },
}))
vi.mock('@/lib/security/planAccess', () => ({
  getEffectivePlanForUserId: async () => {
    state.calls.push('plan')
    return state.plan
  },
  planMeetsGate: (plan: string, gate: string) => (gate === 'gold' ? plan !== 'free' : plan === 'platinum'),
  planGateJsonResponse: (gate: string) => Response.json({ success: false, upgradeRequired: true, gate }, { status: 403 }),
}))

import { defineRoute, RouteError } from '@/lib/api/defineRoute'

const security = { requireSameOrigin: true }
const post = (body: unknown, url = 'http://localhost/api/x') =>
  new NextRequest(url, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })
const get = (url = 'http://localhost/api/x') => new NextRequest(url)
const ctx = (params: Record<string, string> = {}) => ({ params: Promise.resolve(params) })

beforeEach(() => {
  state.userId = 'u1'
  state.plan = 'platinum'
  state.blocked = null
  state.calls = []
  state.guardContext = undefined
})

describe('defineRoute', () => {
  it('runs the guard with the user id, then the handler, and wraps data in { success: true }', async () => {
    const route = defineRoute({ tag: 't', security }, ({ userId }) => {
      state.calls.push('handler')
      return { who: userId }
    })
    const res = await route(get(), ctx())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true, who: 'u1' })
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(state.calls).toEqual(['auth', 'guard', 'handler'])
    expect(state.guardContext).toEqual({ userId: 'u1' })
  })

  it('returns the guard response and runs nothing else', async () => {
    state.blocked = Response.json({ success: false, error: 'Forbidden origin' }, { status: 403 })
    const handler = vi.fn()
    const res = await defineRoute({ tag: 't', security, plan: 'gold', body: z.object({}) }, handler)(post({}), ctx())
    expect(res.status).toBe(403)
    expect(handler).not.toHaveBeenCalled()
    expect(state.calls).toEqual(['auth', 'guard'])
  })

  it('401 without a session; auth: false lets anonymous callers through', async () => {
    state.userId = undefined
    expect((await defineRoute({ tag: 't', security }, () => ({}))(get(), ctx())).status).toBe(401)
    const open = await defineRoute({ tag: 't', security, auth: false }, ({ userId }) => ({ anon: userId === undefined }))(get(), ctx())
    expect(await open.json()).toEqual({ success: true, anon: true })
    expect(open.headers.get('Cache-Control')).toBeNull()
  })

  it('validates params before the plan lookup and answers with paramsError', async () => {
    const route = defineRoute(
      { tag: 't', security, plan: 'platinum', params: z.object({ id: z.string().length(3) }), paramsError: { status: 404, error: 'Client not found' } },
      ({ params }) => ({ id: params.id }),
    )
    const bad = await route(get(), ctx({ id: 'toolong' }))
    expect(bad.status).toBe(404)
    expect(await bad.json()).toEqual({ success: false, error: 'Client not found' })
    expect(state.calls).not.toContain('plan')
    expect(await (await route(get(), ctx({ id: 'abc' }))).json()).toEqual({ success: true, id: 'abc' })
  })

  it('400 with issues for a bad body, a missing body or broken JSON', async () => {
    const route = defineRoute({ tag: 't', security, body: z.object({ n: z.number() }) }, ({ body }) => ({ n: body.n }))
    for (const req of [post({ n: 'x' }), post('{not json'), new NextRequest('http://localhost/api/x', { method: 'POST' })]) {
      const res = await route(req, ctx())
      expect(res.status).toBe(400)
      const json = await res.json()
      expect(json.success).toBe(false)
      expect(json.error).toBe('Invalid input')
      expect(Array.isArray(json.details)).toBe(true)
    }
    expect(await (await route(post({ n: 2 }), ctx())).json()).toEqual({ success: true, n: 2 })
  })

  it('parses the query string', async () => {
    const route = defineRoute({ tag: 't', security, query: z.object({ page: z.coerce.number().int().min(1) }) }, ({ query }) => ({ page: query.page }))
    expect(await (await route(get('http://localhost/api/x?page=3'), ctx())).json()).toEqual({ success: true, page: 3 })
    expect((await route(get('http://localhost/api/x?page=0'), ctx())).status).toBe(400)
  })

  it('plan gate reads the plan and answers 403 below it', async () => {
    const route = defineRoute({ tag: 't', security, plan: 'platinum' }, ({ plan }) => ({ plan }))
    state.plan = 'gold'
    const res = await route(get(), ctx())
    expect(res.status).toBe(403)
    expect((await res.json()).upgradeRequired).toBe(true)
    state.plan = null // user record gone
    expect((await route(get(), ctx())).status).toBe(403)
    state.plan = 'platinum'
    expect(await (await route(get(), ctx())).json()).toEqual({ success: true, plan: 'platinum' })
  })

  it('passes a Response through, maps RouteError, and hides other errors behind a 500', async () => {
    const raw = await defineRoute({ tag: 't', security }, () => new Response('csv', { status: 201 }))(get(), ctx())
    expect(raw.status).toBe(201)
    expect(await raw.text()).toBe('csv')

    const missing = await defineRoute({ tag: 't', security }, () => {
      throw new RouteError(404, 'Client not found', { code: 'gone' })
    })(get(), ctx())
    expect(missing.status).toBe(404)
    expect(await missing.json()).toEqual({ success: false, error: 'Client not found', code: 'gone' })

    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const crash = await defineRoute({ tag: 'clients/[id]', security }, () => {
      throw new Error('mongo down: secret detail')
    })(post({}), ctx())
    expect(crash.status).toBe(500)
    expect(await crash.json()).toEqual({ success: false, error: 'Internal Server Error' })
    expect(spy.mock.calls[0][0]).toBe('[api/clients/[id]] POST')
    spy.mockRestore()
  })

  it('a handler that returns nothing answers { success: true }', async () => {
    expect(await (await defineRoute({ tag: 't', security }, () => {})(get(), ctx())).json()).toEqual({ success: true })
  })

  it('security may be a function of the signed-in user id', async () => {
    const pick = vi.fn((userId: string | undefined) => ({ bucket: userId ? 'auth' : 'anon', ...security }))
    state.userId = undefined
    await defineRoute({ tag: 't', security: pick, auth: false }, () => ({}))(get(), ctx())
    expect(pick).toHaveBeenCalledWith(undefined)
    state.userId = 'u1'
    await defineRoute({ tag: 't', security: pick }, () => ({}))(get(), ctx())
    expect(pick).toHaveBeenCalledWith('u1')
  })

  it('RouteError may set response headers', async () => {
    const res = await defineRoute({ tag: 't', security }, () => {
      throw new RouteError(503, 'Busy', {}, { 'Retry-After': '5' })
    })(get(), ctx())
    expect(res.status).toBe(503)
    expect(res.headers.get('Retry-After')).toBe('5')
    expect(await res.json()).toEqual({ success: false, error: 'Busy' })
  })

  it('serverError customises the plain 500 body', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await defineRoute({ tag: 't', security, serverError: 'Payment failed' }, () => {
      throw new Error('secret')
    })(get(), ctx())
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ success: false, error: 'Payment failed' })
    spy.mockRestore()
  })
})
