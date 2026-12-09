import { readFileSync, readdirSync, statSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { isPricingHref, requestedPlan, routeKey } from '@/lib/monitoring/journey'

describe('routeKey', () => {
  it('drops the Hindi prefix, query and deep segments', () => {
    expect(routeKey('/hi/panchang?date=2026-12-09')).toBe('/panchang')
    expect(routeKey('/nakshatra/medical/extra')).toBe('/nakshatra/medical')
    expect(routeKey('/')).toBe('/')
    expect(routeKey('/hi')).toBe('/')
    expect(routeKey(null)).toBe('unknown')
  })

  it('masks public chart slugs and admin user ids', () => {
    expect(routeKey('/chart/ravi-sharma-1990')).toBe('/chart/:slug')
    expect(routeKey('/hi/chart/abc123')).toBe('/chart/:slug')
    expect(routeKey('/admin/users/665f1c2e9b1d')).toBe('/admin/users/:id')
    expect(routeKey('/admin/users')).toBe('/admin/users')
  })
})

describe('isPricingHref', () => {
  it('matches pricing links in both locales', () => {
    expect(isPricingHref('/pricing')).toBe(true)
    expect(isPricingHref('/pricing?highlight=gold')).toBe(true)
    expect(isPricingHref('/hi/pricing')).toBe(true)
    expect(isPricingHref('https://vedaansh.com/pricing', 'https://vedaansh.com')).toBe(true)
  })

  it('ignores other pages and other sites', () => {
    expect(isPricingHref('/pricing-guide')).toBe(false)
    expect(isPricingHref('/panchang')).toBe(false)
    expect(isPricingHref('https://example.com/pricing', 'https://vedaansh.com')).toBe(false)
    expect(isPricingHref(null)).toBe(false)
  })
})

describe('requestedPlan', () => {
  it('reads ?plan= and ?highlight=', () => {
    expect(requestedPlan('?plan=platinum')).toBe('platinum')
    expect(requestedPlan('highlight=gold')).toBe('gold')
    expect(requestedPlan('?plan=free')).toBeNull()
    expect(requestedPlan(undefined)).toBeNull()
  })
})

// Every declared event must be sent somewhere, so the funnel in PostHog has no silent step.
describe('analytics events', () => {
  const root = path.resolve(__dirname, '../..')
  const source = readFileSync(path.join(root, 'src/lib/monitoring/analytics.ts'), 'utf8')
  const union = source.slice(source.indexOf('export type AnalyticsEvent'), source.indexOf('type Props'))
  const events = [...union.matchAll(/'([a-z_]+)'/g)].map((m) => m[1])

  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name)
      if (statSync(full).isDirectory()) return files(full)
      return /\.tsx?$/.test(name) && !full.endsWith('monitoring/analytics.ts') ? [full] : []
    })
  }
  const code = files(path.join(root, 'src')).map((f) => readFileSync(f, 'utf8')).join('\n')

  it('declares the journey events', () => {
    expect(events).toEqual(expect.arrayContaining(['birth_form_started', 'teaser_viewed', 'pricing_viewed', 'checkout_completed']))
  })

  it.each(events)('%s is tracked', (event) => {
    expect(code).toContain(`track('${event}'`)
  })
})
