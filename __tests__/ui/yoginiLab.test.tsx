// Yogini Dasha lab page: role gate (user → locked, power / admin → lab), and
// every tab rendered from real engine output in English and Hindi with no
// missing message keys.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildYoginiLab, yoginiLabView, type YoginiLabResponse } from '@/lib/engine/yoginiLab'

const state = vi.hoisted(() => ({ role: 'user' as string, chart: null as unknown, data: null as unknown }))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', role: state.role, plan: 'free' } }, status: 'authenticated' }),
}))
vi.mock('@/components/providers/ChartProvider', () => ({ useChart: () => ({ chart: state.chart, openBirthForm: () => {} }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/yogini-lab',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))
// The shared chart and dasha widgets need the app shell; stub them and check what they receive.
vi.mock('@/features/chakra/ChakraSelector', () => ({
  ChakraSelector: ({ vargaName, ascRashi, grahas }: { vargaName: string; ascRashi: number; grahas: unknown[] }) =>
    React.createElement('div', { 'data-chart': vargaName, 'data-asc': ascRashi, 'data-n': grahas.length }),
}))
vi.mock('@/features/dasha/DashaTree', () => ({
  DashaTree: ({ nodes }: { nodes: unknown[] }) => React.createElement('div', { 'data-dasha': nodes.length }),
}))
vi.mock('@/i18n/useLang', () => ({ useLang: () => ({ lang: 'en' }) }))
vi.mock('@/features/yoginiLab/queries', () => ({
  useYoginiLab: () => ({ data: state.data, isError: false, isFetching: false, error: null }),
}))

import YoginiLabPage, { Charts, EventCheck, Method, Moment, Notes, Table, Timeline, Yoginis } from '@/features/yoginiLab/YoginiLabPage'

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
const NOW = new Date('2026-12-12T06:00:00Z')

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
})

describe('yogini lab page: role gate', () => {
  it('locks the page for ordinary users', () => {
    state.role = 'user'
    state.chart = chart
    const { html } = render(React.createElement(YoginiLabPage), 'en')
    expect(html).toContain('study tool for power users and admins')
    expect(html).not.toContain('Event date')
  })

  it.each(['power', 'admin'])('opens the lab for %s', (role) => {
    state.role = role
    state.chart = chart
    state.data = { ...buildYoginiLab(chart, { lang: 'en', now: NOW }), view: yoginiLabView(chart) }
    const { html, missing } = render(React.createElement(YoginiLabPage), 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Event date')
    expect(html).toContain('Navamsha')
    expect(html).toContain('Turned to the yogini lagna')
    expect(html).toContain('data-chart="D9"')
    expect(html).toMatch(/data-dasha="[1-9]/)
  })
})

describe('yogini lab page: turning the chart by dasha', () => {
  it('turns the yogini chart to the picked dasha segment', () => {
    state.chart = chart
    const lab: YoginiLabResponse = { ...buildYoginiLab(chart, { lang: 'en', now: NOW }), view: yoginiLabView(chart) }
    const bh = lab.timeline.find(r => r.yogini === 'Bhramari')!.segments[0]!
    const { html, missing } = render(<Charts lab={lab} pick={bh.id} onPick={() => {}} />, 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Turn the chart by dasha')
    expect(html).toContain('Turned to the yogini lagna (Aries)')
    expect(html).toContain('data-asc="1"')
    expect(html).toContain('Ashwini lies in Aries')
  })
})

describe('yogini lab page: every tab, en and hi', () => {
  it.each(['en', 'hi'] as const)('renders all sections in %s with no missing keys', (lang) => {
    state.chart = chart
    const lab: YoginiLabResponse = { ...buildYoginiLab(chart, { lang, now: NOW, event: { date: '2016-06-01', kind: 'marriage' } }), view: yoginiLabView(chart) }
    for (const node of [
      <Charts key="c" lab={lab} />, <EventCheck key="e" lab={lab} />, <Moment key="m" m={lab.now!} title="x" />, <Timeline key="t" lab={lab} onTurn={() => {}} />,
      <Yoginis key="y" lab={lab} />, <Table key="tb" lab={lab} />, <Method key="me" lab={lab} />, <Notes key="n" lab={lab} />,
    ]) {
      const { html, missing } = render(node, lang)
      expect(missing).toEqual([])
      expect(html.length).toBeGreaterThan(200)
    }
  })
})
