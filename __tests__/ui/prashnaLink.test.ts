// __tests__/ui/prashnaLink.test.ts
// The prashna link (Share prashna, My Charts → Prashna, M1 on load): round trip and bad input.

import { describe, expect, it } from 'vitest'
import { prashnaLinkParams, readPrashnaParams } from '@/features/prashna/prashnaLink'

const loc = { name: 'New Delhi, India', lat: 28.6139, lng: 77.209, tz: 'Asia/Kolkata' }

describe('prashna link', () => {
  it('round-trips date, time to the second, place and question', () => {
    const p = prashnaLinkParams({ date: '2026-12-11', time: '19:09:04', loc, question: 'Will I get the job?' })
    const r = readPrashnaParams(`?${p.toString()}`)!
    expect(r.date).toBe('2026-12-11')
    expect(r.time).toBe('19:09:04')
    expect(r.loc).toEqual({ name: 'New Delhi, India', lat: 28.6139, lng: 77.209, tz: 'Asia/Kolkata' })
    expect(r.question).toBe('Will I get the job?')
    expect(r.chartId).toBeNull()
  })
  it('leaves the question out when there is none', () => {
    expect(prashnaLinkParams({ date: '2026-12-11', time: '19:09', loc }).has('q')).toBe(false)
  })
  it('reads My Charts links: chartId kept, the saved name prefix stripped', () => {
    const r = readPrashnaParams('?name=Prashna%3A+Lost+ring&birthDate=2026-01-02&birthTime=08:30:00&lat=19.07&lng=72.87&tz=Asia%2FKolkata&birthPlace=Mumbai&chartId=abc123')!
    expect(r.question).toBe('Lost ring')
    expect(r.chartId).toBe('abc123')
    expect(readPrashnaParams('?name=%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%B6%E0%A5%8D%E0%A4%A8%3A+x&birthDate=2026-01-02&birthTime=08:30&lat=1&lng=2&tz=UTC&birthPlace=A')!.question).toBe('x')
  })
  it('fills a missing place name from the coordinates', () => {
    expect(readPrashnaParams('?birthDate=2026-01-02&birthTime=08:30&lat=19.07&lng=72.87&tz=UTC&birthPlace=')!.loc.name).toBe('19.0700, 72.8700')
  })
  it('rejects bad links so the page just opens at now', () => {
    const ok = 'birthDate=2026-01-02&birthTime=08:30&lat=19&lng=72&tz=Asia%2FKolkata&birthPlace=X'
    expect(readPrashnaParams(`?${ok}`)).not.toBeNull()
    expect(readPrashnaParams('')).toBeNull()
    expect(readPrashnaParams(`?${ok.replace('2026-01-02', '2-1-2026')}`)).toBeNull()
    expect(readPrashnaParams(`?${ok.replace('08:30', '8pm')}`)).toBeNull()
    expect(readPrashnaParams(`?${ok.replace('lat=19', 'lat=95')}`)).toBeNull()
    expect(readPrashnaParams(`?${ok.replace('lng=72', 'lng=abc')}`)).toBeNull()
    expect(readPrashnaParams(`?${ok.replace('lat=19&', '')}`)).toBeNull()
    expect(readPrashnaParams(`?${ok.replace('Asia%2FKolkata', 'Mars%2FOlympus')}`)).toBeNull()
    expect(readPrashnaParams(`?${ok.replace('&tz=Asia%2FKolkata', '')}`)).toBeNull()
  })
})
