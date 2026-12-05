// Finance desk renders its panels by tab from a server reading: each tab
// shows only its panels; Gold sees every visual and data table, Free sees
// the snapshot, yoga names and today's market headline and a gate on the
// rest. Both languages.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { sampleMonthlySky } from '@/lib/engine/finance/sky'
import { sampleMarketSky } from '@/lib/engine/finance/marketSky'
import { buildFinanceReading, type FinanceReading } from '@/lib/readings/finance'

const served = vi.hoisted(() => ({ reading: null as unknown }))
vi.mock('@/hooks/useReading', () => ({
  useReading: () => ({ data: served.reading, error: null, loading: false }),
}))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))
vi.mock('@/components/providers/LayoutProvider', () => ({ useAppLayout: () => ({ isSidenavOpen: false }) }))
vi.mock('@/components/providers/ChartStyleProvider', () => ({ useChartStyleOptional: () => null }))

import { FinanceDesk, type FinanceTab } from '@/features/finance/FinanceDesk'

function loadMessages(locale: 'en' | 'hi') {
  const dir = path.resolve(__dirname, '../../messages', locale)
  const out: Record<string, unknown> = {}
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    out[file.replace(/\.json$/, '')] = JSON.parse(readFileSync(path.join(dir, file), 'utf8'))
  }
  return out
}

const NOW = new Date('2026-12-05T06:00:00Z')
let chart: ChartOutput
let gold: FinanceReading
let free: FinanceReading

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30',
    utcDate: '1990-05-15', utcTime: '05:00:00', birthPlace: 'New Delhi',
    latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
  const market = sampleMarketSky(NOW, 30)
  gold = buildFinanceReading(chart, { plan: 'gold', now: NOW, sky: sampleMonthlySky(NOW, 24), eclipses: [], market })
  free = buildFinanceReading(chart, { plan: 'free', now: NOW, market })
})

const TAB_PANELS: Record<FinanceTab, string[]> = {
  overview: ['snapshot', 'yogas'],
  income: ['income', 'lagnas'],
  timing: ['timeline', 'windows', 'year'],
  strength: ['av', 'kp'],
  debt: ['debt'],
  market: ['market'],
  remedies: ['remedies'],
}
const TABS = Object.keys(TAB_PANELS) as FinanceTab[]

function render(reading: FinanceReading, plan: 'free' | 'gold', locale: 'en' | 'hi', tab: FinanceTab = 'overview') {
  served.reading = reading
  return renderToString(
    <NextIntlClientProvider locale={locale} messages={loadMessages(locale)} timeZone="UTC">
      <FinanceDesk chart={chart} userPlan={plan} initialTab={tab} />
    </NextIntlClientProvider>,
  )
}

describe('finance desk', () => {
  for (const locale of ['en', 'hi'] as const) {
    it(`shows each tab's panels and only those (${locale})`, () => {
      for (const tab of TABS) {
        const html = render(gold, 'gold', locale, tab)
        expect(html).toContain('role="tablist"')
        expect(html).toContain(`id="fin-tab-${tab}" aria-selected="true"`)
        for (const other of TABS) {
          for (const id of TAB_PANELS[other]) {
            if (other === tab) expect(html).toContain(`id="fin-${id}"`)
            else expect(html).not.toContain(`id="fin-${id}"`)
          }
        }
        // Nothing is gated for Gold.
        expect(html).not.toContain('plan-gate__overlay')
      }
    })

    it(`renders the Gold visuals and data tables (${locale})`, () => {
      const tables = TABS.reduce((n, tab) => n + (render(gold, 'gold', locale, tab).match(/<table/g) ?? []).length, 0)
      expect(tables).toBeGreaterThan(5)
      expect(render(gold, 'gold', locale, 'overview')).toContain('<svg')
    })

    it(`gates the Gold panels for Free (${locale})`, () => {
      const html = render(free, 'free', locale, 'overview')
      expect(html).toContain('id="fin-snapshot"')
      expect(html).not.toContain('plan-gate__overlay')
      for (const y of free.yogas) expect(html).toContain(y.name)
      // Eight personal panels, the market calendar and the remedies, across the tabs.
      const gates = TABS.reduce((n, tab) => n + (render(free, 'free', locale, tab).match(/plan-gate__overlay/g) ?? []).length, 0)
      expect(gates).toBe(10)
      expect(render(free, 'free', locale, 'market')).toContain('id="fin-market"')
    })
  }
})
