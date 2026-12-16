import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  auth: vi.fn(), plan: vi.fn(), countDocuments: vi.fn(), create: vi.fn(), findOne: vi.fn(), deleteOne: vi.fn(),
}))
vi.mock('@/auth', () => ({ auth: m.auth }))
vi.mock('@/lib/security/presets', async original => ({
  ...await original<typeof import('@/lib/security/presets')>(), guardRoute: async () => null,
}))
vi.mock('@/lib/db/mongodb', () => ({ default: vi.fn() }))
vi.mock('@/lib/db/models/User', () => ({ User: { findById: () => ({ select: () => ({ lean: m.plan }) }) } }))
vi.mock('@/lib/db/models/Client', () => ({ Client: {} }))
vi.mock('@/lib/db/models/NumerologyReading', () => ({ NumerologyReading: m }))
vi.mock('@/lib/engine/numerology/tithiAtSunrise', () => ({ tithiAtSunrise: () => 1 }))

import { GET as calendar } from '@/app/api/numerology/calendar/route'
import { POST as premium } from '@/app/api/numerology/premium/route'
import { POST as save } from '@/app/api/numerology/saved/route'
import { GET as open, DELETE as remove } from '@/app/api/numerology/saved/[id]/route'

const id = 'a'.repeat(24)
const ctx = { params: Promise.resolve({ id }) }
const get = (query = '') => new NextRequest(`http://localhost/test${query}`)
const post = (body: string) => new NextRequest(get().url, { method: 'POST', body })
const birth = { birthDate: '2000-01-01' }

beforeEach(() => {
  vi.resetAllMocks()
  m.auth.mockResolvedValue({ user: { id: 'owner' } })
  m.plan.mockResolvedValue({ plan: 'free' })
})

describe('numerology routes', () => {
  it('distinguishes malformed JSON and schema errors', async () => {
    const invalid = await premium(post('{'), ctx)
    expect(invalid.status).toBe(400)
    expect(await invalid.json()).toEqual({ success: false, error: 'Invalid JSON body' })
    expect(await (await calendar(get(), ctx)).json()).toMatchObject({ success: false, error: 'Invalid query', details: expect.any(Array) })
    expect(m.plan).not.toHaveBeenCalled()
  })

  it('sends Free only the teaser of the Gold layer, and Gold the full layer', async () => {
    const free = await (await premium(post(JSON.stringify(birth)), ctx)).json()
    expect(free.data.preview).toBe(true)
    expect(Object.keys(free.data).sort()).toEqual(['annual', 'preview', 'wearToday'])
    expect(free.data.annual.theme).toEqual(expect.any(String))
    expect(free.data).not.toHaveProperty('predictions')
    expect(free.data).not.toHaveProperty('remedies')
    m.plan.mockResolvedValue({ plan: 'gold' })
    const gold = await (await premium(post(JSON.stringify(birth)), ctx)).json()
    expect(gold.data).toHaveProperty('predictions')
    expect(gold.data).toHaveProperty('remedies')
    expect(gold.data).not.toHaveProperty('preview')
  })

  it('returns a downloadable, non-cacheable iCalendar on Gold', async () => {
    m.plan.mockResolvedValue({ plan: 'gold' })
    const res = await calendar(get('?year=2026&lat=0&lng=0&tz=UTC&birthDate=2000-01-01'), ctx)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('text/calendar; charset=utf-8')
    expect(res.headers.get('Content-Disposition')).toBe('attachment; filename="numerology-2026.ics"')
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(await res.text()).toContain('BEGIN:VCALENDAR')
  })

  it('applies the owner’s save cap and ignores supplied owner and core numbers', async () => {
    const req = () => post(JSON.stringify({ ...birth, userId: 'other', moolank: 99 }))
    m.countDocuments.mockResolvedValueOnce(20).mockResolvedValueOnce(19)
    const full = await save(req(), ctx)
    expect(full.status).toBe(403)
    expect(await full.json()).toMatchObject({ success: false, limitReached: true })
    expect(m.create).not.toHaveBeenCalled()
    m.create.mockResolvedValue({ _id: id })
    expect(await (await save(req(), ctx)).json()).toEqual({ success: true, readingId: id })
    expect(m.countDocuments).toHaveBeenCalledWith({ userId: 'owner' })
    expect(m.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'owner', moolank: 1 }))
  })

  it('rejects malformed ids and scopes both detail operations to the signed-in user', async () => {
    for (const route of [open, remove]) {
      expect((await route(get(), { params: Promise.resolve({ id: 'bad' }) })).status).toBe(400)
    }
    expect(m.findOne).not.toHaveBeenCalled()
    expect(m.deleteOne).not.toHaveBeenCalled()
    m.findOne.mockReturnValue({ select: () => ({ lean: async () => null }) })
    m.deleteOne.mockResolvedValue({ deletedCount: 0 })
    for (const route of [open, remove]) expect((await route(get(), ctx)).status).toBe(404)
    for (const query of [m.findOne, m.deleteOne]) expect(query).toHaveBeenCalledWith({ _id: id, userId: 'owner' })
  })
})
