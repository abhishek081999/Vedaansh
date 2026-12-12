// Medical Astrology lab page: role gate (user → locked, power / admin → lab),
// and every tab rendered from real engine output in English and Hindi with
// no missing message keys.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildMedicalLab, medicalLabView, type MedicalLabResponse } from '@/lib/engine/medicalLab'

const state = vi.hoisted(() => ({ role: 'user' as string, chart: null as unknown, data: null as unknown }))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', role: state.role, plan: 'free' } }, status: 'authenticated' }),
}))
vi.mock('@/components/providers/ChartProvider', () => ({ useChart: () => ({ chart: state.chart, openBirthForm: () => {} }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/medical-lab',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))
// The shared chart and dasha widgets need the app shell; stub them and check what they receive.
vi.mock('@/features/chakra/ChakraSelector', () => ({
  ChakraSelector: ({ vargaName, ascRashi, highlightHouses }: { vargaName: string; ascRashi: number; highlightHouses?: number[] }) =>
    React.createElement('div', { 'data-chart': vargaName, 'data-asc': ascRashi, 'data-hl': (highlightHouses ?? []).join(',') }),
}))
vi.mock('@/features/dasha/DashaTree', () => ({
  DashaTree: ({ nodes }: { nodes: unknown[] }) => React.createElement('div', { 'data-dasha': nodes.length }),
}))
vi.mock('@/i18n/useLang', () => ({ useLang: () => ({ lang: 'en' }) }))
vi.mock('@/features/medicalLab/queries', () => ({
  useMedicalLab: () => ({ data: state.data, isError: false, isFetching: false, error: null }),
}))

import MedicalLabPage, { Ayurveda, Body, Charts, Karma, Notes, Overview, Planets, Special, Timing, Yogas } from '@/features/medicalLab/MedicalLabPage'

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
const build = (c: ChartOutput, lang: 'en' | 'hi'): MedicalLabResponse => ({ ...buildMedicalLab(c, { lang, now: NOW }), view: medicalLabView(c) })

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

describe('medical lab page: role gate', () => {
  it('locks the page for ordinary users', () => {
    state.role = 'user'
    state.chart = chart
    const { html } = render(React.createElement(MedicalLabPage), 'en')
    expect(html).toContain('For power users and admins')
    expect(html).not.toContain('Health anchors')
  })

  it.each(['power', 'admin'])('opens the lab for %s', (role) => {
    state.role = role
    state.chart = chart
    state.data = build(chart, 'en')
    const { html, missing } = render(React.createElement(MedicalLabPage), 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Not medical advice.')
    expect(html).toContain('Health anchors')
    expect(html).toContain('Karma nakshatras')
  })
})

describe('medical lab page: charts and body map', () => {
  it('shows the six health charts and the dasha tree', () => {
    state.chart = chart
    const { html, missing } = render(<Charts lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    for (const id of ['D1', 'D3', 'D6', 'D9', 'D27', 'D30']) expect(html).toContain(`data-chart="${id}"`)
    expect(html).toMatch(/data-dasha="[1-9]/)
  })

  it.each(['en', 'hi'] as const)('renders every notes section with tables and mind maps (%s)', (lang) => {
    const lab = build(female, lang)
    const { html, missing } = render(<Notes lab={lab} />, lang)
    expect(missing).toEqual([])
    for (const s of lab.library) expect(html).toContain(`id="notes-${s.id}"`)
    expect((html.match(/<table/g) ?? []).length).toBeGreaterThan(15)
    expect(html).toContain('mmRoot')
    expect(html).toContain('type="search"')
  })

  it('lights up the houses of the chosen organ system', () => {
    state.chart = chart
    const { html, missing } = render(<Body lab={build(chart, 'en')} system="eyes" onSystem={() => {}} />, 'en')
    expect(missing).toEqual([])
    expect(html).toContain('data-hl="2,12,9"')
    expect(html).toContain('Twelve houses for health')
  })
})

describe('medical lab page: every tab, en and hi', () => {
  it.each(['en', 'hi'] as const)('renders all sections in %s with no missing keys', (lang) => {
    for (const c of [chart, female]) {
      state.chart = c
      const lab = build(c, lang)
      for (const node of [
        <Overview key="o" lab={lab} />, <Charts key="c" lab={lab} />, <Planets key="p" lab={lab} />, <Body key="b" lab={lab} system={null} onSystem={() => {}} />,
        <Yogas key="y" lab={lab} />, <Karma key="k" lab={lab} />, <Special key="s" lab={lab} />, <Timing key="t" lab={lab} />,
        <Ayurveda key="a" lab={lab} />, <Notes key="n" lab={lab} />,
      ]) {
        const { html, missing } = render(node, lang)
        expect(missing).toEqual([])
        expect(html.length).toBeGreaterThan(200)
      }
    }
  })
})
