// Finance desk renders every panel from a server reading: the Gold reading
// shows each panel's visual and data, the Free teaser shows the snapshot,
// yoga names and today's market headline and gates the rest. Both languages.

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

import { FinanceDesk } from '@/features/finance/FinanceDesk'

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

function render(reading: FinanceReading, plan: 'free' | 'gold', locale: 'en' | 'hi') {
  served.reading = reading
  return renderToString(
    <NextIntlClientProvider locale={locale} messages={loadMessages(locale)} timeZone="UTC">
      <FinanceDesk chart={chart} userPlan={plan} />
    </NextIntlClientProvider>,
  )
}

describe('finance desk', () => {
  for (const locale of ['en', 'hi'] as const) {
    it(`renders every Gold panel (${locale})`, () => {
      const html = render(gold, 'gold', locale)
      for (const id of ['snapshot', 'yogas', 'income', 'lagnas', 'av', 'timeline', 'windows', 'year', 'debt', 'kp', 'market']) {
        expect(html).toContain(`id="fin-${id}"`)
      }
      // Data tables and visuals are there, nothing is gated.
      expect(html).not.toContain('plan-gate__overlay')
      expect((html.match(/<table/g) ?? []).length).toBeGreaterThan(5)
      expect(html).toContain('<svg')
    })

    it(`gates the Gold panels for Free (${locale})`, () => {
      const html = render(free, 'free', locale)
      expect(html).toContain('id="fin-snapshot"')
      // Eight personal panels and the market calendar.
      expect((html.match(/plan-gate__overlay/g) ?? []).length).toBe(9)
      for (const y of free.yogas) expect(html).toContain(y.name)
      expect(html).toContain('id="fin-market"')
    })
  }
})
