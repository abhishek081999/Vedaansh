// The renewal banner (src/components/ui/PlanExpiryBanner.tsx) in English and
// Hindi: right message per stage, renew link to checkout, hidden on /pricing.

import { beforeEach, describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import enCommon from '../../messages/en/common.json'
import hiCommon from '../../messages/hi/common.json'

const state = vi.hoisted(() => ({ status: null as unknown, pathname: '/' }))

vi.mock('next-auth/react', () => ({ useSession: () => ({ status: 'authenticated', data: {} }) }))
vi.mock('@/lib/query/user', () => ({ usePlanStatusQuery: () => ({ data: state.status }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => state.pathname,
}))

import { PlanExpiryBanner } from '@/components/ui/PlanExpiryBanner'

function render(locale: 'en' | 'hi') {
  return renderToString(
    <NextIntlClientProvider locale={locale} messages={{ common: locale === 'en' ? enCommon : hiCommon }} timeZone="Asia/Kolkata">
      <PlanExpiryBanner />
    </NextIntlClientProvider>,
  ).replace(/<!-- -->/g, '')
}

const base = { plan: 'gold', expiresAt: '2026-12-21T10:00:00.000Z', renewPath: '/pricing?plan=gold&interval=monthly&renew=1', renewalOff: false }

beforeEach(() => {
  state.pathname = '/'
  state.status = null
})

describe('PlanExpiryBanner', () => {
  it('renders nothing outside the reminder window', () => {
    state.status = { stage: null }
    expect(render('en')).toBe('')
  })

  it('counts down the days with a renew link to checkout', () => {
    state.status = { ...base, stage: '7d', daysLeft: 5 }
    const html = render('en')
    expect(html).toContain('Your Gold plan ends in 5 days')
    expect(html).toContain('href="/pricing?plan=gold&amp;interval=monthly&amp;renew=1"')
    expect(html).toContain('Renew Gold')
    expect(html).toContain("Plans don&#x27;t renew automatically.")
  })

  it('says so on the last day and after the plan ended', () => {
    state.status = { ...base, stage: '1d', daysLeft: 1 }
    expect(render('en')).toContain('ends within 24 hours')
    state.status = { ...base, stage: '0d', daysLeft: 0 }
    expect(render('en')).toContain('Your Gold plan ended on')
  })

  it('renders in Hindi', () => {
    state.status = { ...base, stage: '7d', daysLeft: 5 }
    const html = render('hi')
    expect(html).toContain('आपका गोल्ड प्लान 5 दिन में')
    expect(html).toContain('गोल्ड का नवीनीकरण करें')
  })

  it('stays off the pricing page, which has its own renew button', () => {
    state.status = { ...base, stage: '7d', daysLeft: 5 }
    state.pathname = '/pricing'
    expect(render('en')).toBe('')
  })
})
