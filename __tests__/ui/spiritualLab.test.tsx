// Spiritual lab page: role gate (user → locked, power / admin → lab),
// the yantra, charts and dasha, and every tab rendered from real engine
// output in English and Hindi with no missing message keys.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildSpiritualLab, spiritualLabView, type SpiritualLabResponse } from '@/lib/engine/spiritualLab'

const state = vi.hoisted(() => ({ role: 'user' as string, chart: null as unknown, data: null as unknown }))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', role: state.role, plan: 'free' } }, status: 'authenticated' }),
}))
vi.mock('@/components/providers/ChartProvider', () => ({ useChart: () => ({ chart: state.chart, openBirthForm: () => {} }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/spiritual-lab',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))
// The shared chart and dasha widgets have their own tests; stub them and check what they receive.
vi.mock('@/features/chakra/ChakraSelector', () => ({
  ChakraSelector: ({ vargaName, ascRashi }: { vargaName: string; ascRashi: number }) => React.createElement('div', { 'data-chart': vargaName, 'data-asc': ascRashi }),
}))
vi.mock('@/features/dasha/DashaTree', () => ({
  DashaTree: ({ nodes }: { nodes: unknown[] }) => React.createElement('div', { 'data-dasha': nodes.length }),
}))
vi.mock('@/i18n/useLang', () => ({ useLang: () => ({ lang: 'en' }) }))
vi.mock('@/features/spiritualLab/queries', () => ({
  useSpiritualLab: () => ({ data: state.data, isError: false, isFetching: false, error: null }),
}))

import SpiritualLabPage, { Charts, Ladder, Moon, Nodes, Notes, Overview, Timing, YantraTab, Yogas } from '@/features/spiritualLab/SpiritualLabPage'

function loadMessages(locale: 'en' | 'hi') {
  const dir = path.resolve(__dirname, '../../messages', locale)
  const out: Record<string, unknown> = {}
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) out[file.replace(/\.json$/, '')] = JSON.parse(readFileSync(path.join(dir, file), 'utf8'))
  return out
}

function render(node: React.ReactElement, locale: 'en' | 'hi') {
  const missing: string[] = []
  const html = renderToString(
    <NextIntlClientProvider locale={locale} messages={loadMessages(locale)} timeZone="UTC" onError={(e: Error) => { missing.push(e.message) }}>
      {node}
    </NextIntlClientProvider>,
  )
  return { html, missing }
}

let chart: ChartOutput
let female: ChartOutput
const NOW = new Date('2026-12-12T06:00:00Z')
const build = (c: ChartOutput, lang: 'en' | 'hi'): SpiritualLabResponse => ({ ...buildSpiritualLab(c, { lang, now: NOW }), view: spiritualLabView(c, NOW) })

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  }, 'platinum')
  female = await calculateChart({
    name: 'Test F', birthDate: '1985-11-02', birthTime: '23:10', utcDate: '1985-11-02', utcTime: '17:40:00',
    birthPlace: 'Mumbai', latitude: 19.07, longitude: 72.88, timezone: 'Asia/Kolkata', gender: 'female',
  }, 'platinum')
})

describe('spiritual lab page: role gate', () => {
  it('locks the page for ordinary users', () => {
    state.role = 'user'
    state.chart = chart
    const { html } = render(React.createElement(SpiritualLabPage), 'en')
    expect(html).toContain('for power users and admins')
    expect(html).not.toContain('The soul&#x27;s question')
  })

  it.each(['power', 'admin'])('opens the lab for %s', (role) => {
    state.role = role
    state.chart = chart
    state.data = build(chart, 'en')
    const { html, missing } = render(React.createElement(SpiritualLabPage), 'en')
    expect(missing).toEqual([])
    expect(html).toContain('The soul&#x27;s question')
    expect(html).toContain('Yantra')
  })
})

describe('spiritual lab page: charts and yantra', () => {
  it('shows D1, D9, D20 and the dasha tree', () => {
    state.chart = chart
    const { html, missing } = render(<Charts lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    for (const id of ['D1', 'D9', 'D20']) expect(html).toContain(`data-chart="${id}"`)
    expect(html).toMatch(/data-dasha="[1-9]/)
  })

  it('draws four trikonas and twelve houses', () => {
    const { html, missing } = render(<YantraTab lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    expect(html.match(/<polygon/g)).toHaveLength(4)
    for (const n of [1, 6, 12]) expect(html).toContain(`>${n}</text>`)
  })
})

describe('spiritual lab page: reading path and grouped rules', () => {
  it('lists the seven steps of the reading in class order', () => {
    state.chart = chart
    const { html, missing } = render(<Overview lab={build(chart, 'en')} onOpen={() => {}} />, 'en')
    expect(missing).toEqual([])
    expect(html).toContain('How to read this chart')
    const order = ['Yantra — the four trikonas', 'Ladder — body to release', 'Moon — the soul', 'Ketu and Rahu', 'Class rules', 'Timing — dasha', 'Notes library']
    const list = html.slice(html.indexOf('<ol'))
    const at = order.map(x => list.indexOf(x))
    expect(at.every(i => i >= 0)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
  })

  it('groups the class rules by tone', () => {
    const lab = build(chart, 'en')
    const { html } = render(<Yogas lab={lab} />, 'en')
    if (lab.checks.some(c => c.tone === 'pass')) expect(html).toContain('What supports the path')
    if (lab.checks.some(c => c.tone === 'warn')) expect(html).toContain('Cautions')
  })
})

describe('spiritual lab page: every tab, en and hi', () => {
  it.each(['en', 'hi'] as const)('renders all sections in %s with no missing keys', (lang) => {
    for (const c of [chart, female]) {
      state.chart = c
      const lab = build(c, lang)
      for (const node of [
        <Overview key="o" lab={lab} />, <Charts key="c" lab={lab} />, <YantraTab key="y" lab={lab} />, <Ladder key="l" lab={lab} />,
        <Moon key="m" lab={lab} />, <Nodes key="n" lab={lab} />, <Yogas key="yo" lab={lab} />, <Timing key="t" lab={lab} />, <Notes key="no" lab={lab} />,
      ]) {
        const { html, missing } = render(node, lang)
        expect(missing).toEqual([])
        expect(html.length).toBeGreaterThan(200)
      }
    }
  })
})
