// Feature pages render from the TanStack Query cache when signed in.
// (The proxy sends anonymous visitors to /login before these pages run,
// so this is where their signed-in rendering is checked.)

import { describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', plan: 'platinum' } }, status: 'authenticated', update: async () => null }),
  signOut: async () => {},
}))
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))
vi.mock('@/components/providers/LayoutProvider', () => ({ useAppLayout: () => ({ setActiveTab: () => {} }) }))
vi.mock('@/components/providers/ChartProvider', () => ({ useChart: () => ({ setChart: () => {} }) }))
vi.mock('@/components/providers/ChartStyleProvider', () => ({
  useChartStyle: () => ({ chartStyle: 'south', setChartStyle: () => {} }),
  useChartStyleOptional: () => null,
}))

import { SavedChartsPage } from '@/features/charts/SavedChartsPage'
import { chartKeys } from '@/features/charts/queries'
import { AccountPage } from '@/features/account/AccountPage'
import { accountKeys } from '@/features/account/queries'
import { ClientsPage } from '@/features/clients/ClientsPage'
import { clientKeys } from '@/features/clients/queries'

function messages() {
  const dir = path.resolve(__dirname, '../../messages/en')
  return Object.fromEntries(
    readdirSync(dir).filter(f => f.endsWith('.json')).map(f => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(path.join(dir, f), 'utf8'))]),
  )
}

function render(node: React.ReactNode, seed: (qc: QueryClient) => void) {
  const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
  seed(qc)
  return renderToString(
    <NextIntlClientProvider locale="en" messages={messages()} timeZone="Asia/Kolkata">
      <QueryClientProvider client={qc}>{node}</QueryClientProvider>
    </NextIntlClientProvider>,
  )
}

const chart = (id: string, name: string) => ({
  _id: id, name, birthDate: '1990-05-15', birthTime: '10:30:00', birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21,
  timezone: 'Asia/Kolkata', settings: {}, isPublic: id === 'c2', isPersonal: false, slug: id === 'c2' ? 'meera-x' : null,
  views: 3, lastViewedAt: null, tags: ['family'], createdAt: '2026-11-01T10:00:00Z',
})

describe('feature pages render from the query cache', () => {
  it('saved charts: list, count and default chart', () => {
    const html = render(<SavedChartsPage />, qc => {
      qc.setQueryData(chartKeys.list({ page: 1, q: '', gender: 'all', startDate: '', endDate: '', tag: '' }), {
        charts: [chart('c1', 'Aarav Test'), chart('c2', 'Meera Test')],
        pagination: { page: 1, limit: 24, total: 2, pages: 1 },
      })
      qc.setQueryData(chartKeys.defaultChart(), 'c1')
    })
    expect(html).toContain('Aarav Test')
    expect(html).toContain('Meera Test')
    expect(html).not.toContain('spin-loader')
  })

  it('account: profile form filled from the cached user', () => {
    const html = render(<AccountPage />, qc => {
      qc.setQueryData(accountKeys.me, {
        user: { name: 'Ravi Kumar', email: 'ravi@example.test', plan: 'gold', planExpiresAt: '2027-01-01T00:00:00Z' },
        personalChart: null,
        hasPassword: true,
      })
      qc.setQueryData(accountKeys.subscription, { plan: 'gold', planExpiresAt: '2027-01-01T00:00:00Z', subscription: null })
    })
    expect(html).toContain('value="Ravi Kumar"')
    expect(html).not.toContain('spin-loader')
  })

  it('clients: cards from the cached list', () => {
    const html = render(<ClientsPage />, qc => {
      qc.setQueryData(clientKeys.list(), [{
        _id: 'k1', name: 'Kabir Client', birthDate: '1978-01-22', birthTime: '23:10:00', birthPlace: 'Kolkata',
        latitude: 22.57, longitude: 88.36, timezone: 'Asia/Kolkata', tags: [], notes: [], remedies: [], status: 'active',
        totalSessions: 0, activeDasha: 'Ju-Sa', createdAt: '2026-11-01T10:00:00Z',
      }])
    })
    expect(html).toContain('Kabir Client')
  })
})
