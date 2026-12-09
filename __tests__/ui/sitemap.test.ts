import { existsSync, readdirSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { dailyLastModified, localized, staticPages } from '@/lib/seo/sitemapPages'

const BASE = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://vedaansh.com'
const paths = staticPages().map((p) => p.path)

describe('sitemap pages', () => {
  it('lists the public SEO pages', () => {
    for (const p of ['/today', '/horoscope', '/horoscope/aries', '/horoscope/pisces', '/finance', '/career', '/relationship', '/dosha', '/chakras']) {
      expect(paths).toContain(p)
    }
    expect(paths.filter((p) => p.startsWith('/horoscope/'))).toHaveLength(12)
  })

  it('leaves out login-gated and redirecting paths', () => {
    expect(paths).not.toContain('/muhurta')
    expect(paths).not.toContain('/roadmap')
  })

  it('has no duplicate paths', () => {
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('points every static path at an app route that exists', () => {
    for (const p of paths) {
      const first = p.split('/').filter(Boolean)
      const dir = path.join(process.cwd(), 'src/app', ...first)
      const parent = path.join(process.cwd(), 'src/app', ...first.slice(0, -1))
      const dynamic = existsSync(parent) && readdirSync(parent).some((d) => d.startsWith('['))
      expect(existsSync(path.join(dir, 'page.tsx')) || dynamic, p).toBe(true)
    }
  })

  it('lists English and Hindi with matching hreflang', () => {
    const [en, hi] = localized({ path: '/panchang', priority: 1, changeFrequency: 'daily' })
    expect(en.url).toBe(`${BASE}/panchang`)
    expect(hi.url).toBe(`${BASE}/hi/panchang`)
    const languages = { 'en-IN': `${BASE}/panchang`, 'hi-IN': `${BASE}/hi/panchang`, 'x-default': `${BASE}/panchang` }
    expect(en.alternates?.languages).toEqual(languages)
    expect(hi.alternates?.languages).toEqual(languages)
    expect(localized({ path: '/', priority: 1, changeFrequency: 'weekly' }).map((e) => e.url)).toEqual([BASE, `${BASE}/hi`])
  })

  it('omits lastmod when no real date is known', () => {
    const [home] = localized(staticPages().find((p) => p.path === '/')!)
    expect(home.lastModified).toBeUndefined()
  })

  it('dates daily pages from the IST day that starts at 06:00', () => {
    expect(dailyLastModified(new Date('2026-12-10T00:20:00Z'))).toBe('2026-12-09T06:00:00+05:30')
    expect(dailyLastModified(new Date('2026-12-10T00:40:00Z'))).toBe('2026-12-10T06:00:00+05:30')
    const today = staticPages(new Date('2026-12-10T12:00:00Z')).find((p) => p.path === '/horoscope/leo')
    expect(today?.lastModified).toBe('2026-12-10T06:00:00+05:30')
  })
})
