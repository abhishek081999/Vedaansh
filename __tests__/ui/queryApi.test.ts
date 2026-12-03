// Browser data layer: apiFetch error handling, retry policy, and the CRM cache update.

import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch, retryServerErrors } from '@/lib/query/api'
import { replaceClient } from '@/features/clients/queries'
import type { Client } from '@/features/clients/types'

const respond = (status: number, body: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  )

afterEach(() => vi.restoreAllMocks())

describe('apiFetch', () => {
  it('returns the body on success and sends json with a content type', async () => {
    const spy = respond(200, { success: true, clients: [] })
    expect(await apiFetch('/api/clients', { method: 'POST', json: { a: 1 } })).toEqual({ success: true, clients: [] })
    const init = spy.mock.calls[0][1]!
    expect(init.body).toBe('{"a":1}')
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json')
  })

  it('passes a ready body through untouched', async () => {
    const spy = respond(200, { success: true })
    await apiFetch('/x', { method: 'POST', body: 'raw', headers: { 'X-A': '1' } })
    expect(spy.mock.calls[0][1]).toEqual({ method: 'POST', body: 'raw', headers: { 'X-A': '1' } })
  })

  it('throws ApiError with the server message and status', async () => {
    respond(403, { success: false, error: 'This feature requires Platinum plan', upgradeRequired: true })
    const err = await apiFetch('/api/clients').catch(e => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(403)
    expect(err.message).toBe('This feature requires Platinum plan')
    expect(err.body.upgradeRequired).toBe(true)
  })

  it('treats success:false with 200, and non-JSON errors, as failures', async () => {
    respond(200, { success: false, error: 'nope' })
    await expect(apiFetch('/x')).rejects.toThrow('nope')
    respond(502, '<html>Bad gateway</html>')
    await expect(apiFetch('/x')).rejects.toThrow('Request failed (502)')
  })
})

describe('retryServerErrors', () => {
  it('retries a 5xx or network failure once, never a 4xx', () => {
    expect(retryServerErrors(0, new ApiError(500, 'x'))).toBe(true)
    expect(retryServerErrors(1, new ApiError(500, 'x'))).toBe(false)
    expect(retryServerErrors(0, new TypeError('Failed to fetch'))).toBe(true)
    for (const status of [400, 401, 403, 404, 429]) expect(retryServerErrors(0, new ApiError(status, 'x'))).toBe(false)
  })
})

describe('replaceClient', () => {
  it('replaces the record but keeps the running dasha the edit answer lacks', () => {
    const base = { _id: 'a', name: 'Ravi', tags: [], activeDasha: 'Ju-Sa', activeDashaEnd: '2027-01-01' } as unknown as Client
    const other = { _id: 'b', name: 'Meera' } as unknown as Client
    const edited = { _id: 'a', name: 'Ravi', tags: ['vip'] } as unknown as Client
    const out = replaceClient([base, other], edited)!
    expect(out[0]).toMatchObject({ tags: ['vip'], activeDasha: 'Ju-Sa', activeDashaEnd: '2027-01-01' })
    expect(out[1]).toBe(other)
    expect(replaceClient(undefined, edited)).toBeUndefined()
  })
})

describe('saved chart library', async () => {
  const { chartListUrl, isFiltered, patchChart, removeChart } = await import('@/features/charts/queries')
  const base = { page: 1, q: '', gender: 'all', startDate: '', endDate: '', tag: '' }

  it('uses the plain list until a filter is on (search from 2 characters)', () => {
    expect(chartListUrl(base)).toBe('/api/chart/list?page=1&limit=24')
    expect(isFiltered({ ...base, q: 'a' })).toBe(false)
    expect(chartListUrl({ ...base, q: 'a' })).toBe('/api/chart/list?page=1&limit=24&q=a')
    expect(chartListUrl({ ...base, page: 2, q: ' ra ', tag: 'family' })).toBe('/api/chart/search?page=2&limit=24&q=ra&tag=family')
    expect(chartListUrl({ ...base, gender: 'female', startDate: '1990-01-01' })).toBe('/api/chart/search?page=1&limit=24&gender=female&startDate=1990-01-01')
  })

  it('patches and removes a chart on a cached page', () => {
    const a = { _id: 'a', tags: [] as string[], isPublic: false }
    const b = { _id: 'b', tags: [] as string[], isPublic: false }
    const page = { charts: [a, b], pagination: { page: 1, limit: 24, total: 2, pages: 1 } } as never
    const patched = patchChart(page, 'a', { isPublic: true, slug: 'x' }) as { charts: { isPublic: boolean; slug?: string }[] }
    expect(patched.charts[0]).toMatchObject({ isPublic: true, slug: 'x' })
    expect(patched.charts[1]).toBe(b)
    const removed = removeChart(page, 'b') as { charts: unknown[]; pagination: { total: number } }
    expect(removed.charts).toEqual([a])
    expect(removed.pagination.total).toBe(1)
    expect(removeChart(page, 'missing')).toBe(page) // other pages keep their count
  })
})
