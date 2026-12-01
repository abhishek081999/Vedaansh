import { describe, expect, it } from 'vitest'
import { consoleTag, scrubAnalyticsProperties, scrubEvent, scrubText, stripQuery } from '@/lib/monitoring/scrub'

describe('monitoring scrub', () => {
  it('strips query strings and hashes', () => {
    expect(stripQuery('https://vedaansh.com/?date=1990-01-01&place=Pune#x')).toBe('https://vedaansh.com/')
    expect(stripQuery('/chart/abc')).toBe('/chart/abc')
  })

  it('masks emails and query strings in free text', () => {
    const out = scrubText('E11000 duplicate key { email: "ravi@example.com" } at /api/x?name=Ravi')
    expect(out).not.toContain('ravi@example.com')
    expect(out).not.toContain('name=Ravi')
    expect(out).toContain('[email]')
  })

  it('keeps only the route tag for console-captured events', () => {
    const event = scrubEvent({
      logger: 'console',
      message: 'Dasha calc failed for client Ravi Sharma:',
      extra: { arguments: ['[api/clients] GET Ravi Sharma', new Error('x')] },
    })
    expect(event.message).toBe('console.error')
    expect(event.extra).toEqual({ logTag: 'console.error [api/clients]' })
    expect(consoleTag('[milan/get] something private')).toBe('console.error [milan/get]')
  })

  it('removes request query, cookies and body', () => {
    const event = scrubEvent({
      request: {
        url: 'https://vedaansh.com/api/chart/calculate?dob=1990-01-01',
        query_string: 'dob=1990-01-01',
        cookies: { session: 'x' },
        data: { name: 'Ravi' },
        headers: { cookie: 'a=b', referer: 'https://vedaansh.com/?dob=1', 'user-agent': 'ua' },
      },
      breadcrumbs: [{ data: { url: '/api/x?lat=18.5', arguments: ['Ravi'] } }],
      exception: { values: [{ value: 'bad email a@b.co' }] },
    })
    expect(event.request).toEqual({ url: 'https://vedaansh.com/api/chart/calculate', headers: { 'user-agent': 'ua' } })
    expect(event.breadcrumbs?.[0].data).toEqual({ url: '/api/x' })
    expect(event.exception?.values?.[0].value).toBe('bad email [email]')
  })

  it('strips query strings from analytics URL properties', () => {
    const props = scrubAnalyticsProperties({ $current_url: 'https://vedaansh.com/?dob=1990', plan: 'gold' })
    expect(props).toEqual({ $current_url: 'https://vedaansh.com/', plan: 'gold' })
  })
})
