// Child lab page: role gate (user → locked, power / admin → lab), charts
// and dasha, the D7 child cards, the yoga filter, the spouse tab, and every
// tab rendered from real engine output in English and Hindi with no
// missing message keys.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildChildLab, childLabView, type ChildLabResponse } from '@/lib/engine/childLab'

const state = vi.hoisted(() => ({ role: 'user' as string, chart: null as unknown, data: null as unknown }))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', role: state.role, plan: 'free' } }, status: 'authenticated' }),
}))
vi.mock('@/components/providers/ChartProvider', () => ({ useChart: () => ({ chart: state.chart, openBirthForm: () => {} }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/child-lab',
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
vi.mock('@/features/childLab/queries', () => ({
  useChildLab: () => ({ data: state.data, isError: false, isFetching: false, error: null }),
}))

import ChildLabPage, { Adoption, Charts, Children, Fertility, Notes, Overview, PromiseTab, Soul, Spouse, Timing, Yogas } from '@/features/childLab/ChildLabPage'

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
const build = (c: ChartOutput, lang: 'en' | 'hi', partner: ChartOutput | null = null): ChildLabResponse =>
  ({ ...buildChildLab(c, { lang, now: NOW, partner }), view: childLabView(c, partner, NOW) })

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

describe('child lab page: role gate', () => {
  it('locks the page for ordinary users', () => {
    state.role = 'user'
    state.chart = chart
    const { html } = render(React.createElement(ChildLabPage), 'en')
    expect(html).toContain('for power users')
    expect(html).not.toContain('Reading path')
  })

  it.each(['power', 'admin'])('opens the lab for %s', (role) => {
    state.role = role
    state.chart = chart
    state.data = build(chart, 'en')
    const { html, missing } = render(React.createElement(ChildLabPage), 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Reading path')
    expect(html).toContain('D7 children')
  })
})

describe('child lab page: tabs', () => {
  it('shows D1, D9, D7 and the dasha tree, with the spouse charts when given', () => {
    state.chart = chart
    const { html, missing } = render(<Charts lab={build(chart, 'en', female)} />, 'en')
    expect(missing).toEqual([])
    expect(html.match(/data-chart="D7"/g)).toHaveLength(2)
    expect(html).toContain('Spouse: Test F')
    expect(html).toMatch(/data-dasha="[1-9]/)
  })

  it('draws six D7 child cards', () => {
    const { html, missing } = render(<Children lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    for (const n of [1, 2, 3, 4, 5, 6]) expect(html).toContain(`Child ${n} · D7`)
  })

  it('asks for a spouse chart until one is given', () => {
    expect(render(<Spouse lab={build(chart, 'en')} onPick={() => {}} />, 'en').html).toContain('Read the couple together')
    const { html, missing } = render(<Spouse lab={build(chart, 'en', female)} />, 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Kshetra sphuta')
  })
})

describe('child lab page: every tab, en and hi', () => {
  it.each(['en', 'hi'] as const)('renders all sections in %s with no missing keys', (lang) => {
    for (const [c, p] of [[chart, female], [female, null]] as const) {
      state.chart = c
      const lab = build(c, lang, p)
      for (const node of [
        <Overview key="o" lab={lab} />, <Charts key="c" lab={lab} />, <PromiseTab key="p" lab={lab} />, <Soul key="s" lab={lab} />,
        <Children key="ch" lab={lab} />, <Fertility key="f" lab={lab} />, <Yogas key="y" lab={lab} />, <Adoption key="a" lab={lab} />,
        <Timing key="t" lab={lab} />, <Spouse key="sp" lab={lab} />, <Notes key="n" lab={lab} />,
      ]) {
        const { html, missing } = render(node, lang)
        expect(missing).toEqual([])
        expect(html.length).toBeGreaterThan(200)
      }
    }
  })
})
