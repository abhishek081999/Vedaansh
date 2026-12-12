// Profession lab page: role gate (user → locked, power / admin → lab),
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
import { buildProfessionLab, professionLabView, type ProfessionLabResponse } from '@/lib/engine/professionLab'

const state = vi.hoisted(() => ({ role: 'user' as string, chart: null as unknown, data: null as unknown }))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', role: state.role, plan: 'free' } }, status: 'authenticated' }),
}))
vi.mock('@/components/providers/ChartProvider', () => ({ useChart: () => ({ chart: state.chart, openBirthForm: () => {} }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/profession-lab',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))
// The shared chart, dasha, strength and ashtakavarga widgets have their own tests; stub them and check what they receive.
vi.mock('@/features/chakra/ChakraSelector', () => ({
  ChakraSelector: ({ vargaName, ascRashi }: { vargaName: string; ascRashi: number }) => React.createElement('div', { 'data-chart': vargaName, 'data-asc': ascRashi }),
}))
vi.mock('@/features/dasha/DashaTree', () => ({
  DashaTree: ({ nodes }: { nodes: unknown[] }) => React.createElement('div', { 'data-dasha': nodes.length }),
}))
vi.mock('@/features/strength/ShadbalaTable', () => ({
  ShadbalaTable: ({ shadbala }: { shadbala: { planets: Record<string, unknown> } }) => React.createElement('div', { 'data-shadbala': Object.keys(shadbala.planets).length }),
}))
vi.mock('@/features/strength/BhavaBalaTable', () => ({ BhavaBalaTable: () => React.createElement('div', { 'data-bhava': 'y' }) }))
vi.mock('@/features/strength/VimsopakaBalaPanel', () => ({ VimsopakaBalaPanel: ({ userPlan }: { userPlan: string }) => React.createElement('div', { 'data-vimsopaka': userPlan }) }))
vi.mock('@/features/ashtakavarga/AshtakavargaGrid', () => ({
  AshtakavargaGrid: ({ ashtakavarga, userPlan }: { ashtakavarga: { savTotal: number }; userPlan: string }) => React.createElement('div', { 'data-av': ashtakavarga.savTotal, 'data-plan': userPlan }),
}))
vi.mock('@/i18n/useLang', () => ({ useLang: () => ({ lang: 'en' }) }))
vi.mock('@/features/professionLab/queries', () => ({
  useProfessionLab: () => ({ data: state.data, isError: false, isFetching: false, error: null }),
}))

import ProfessionLabPage, { Ashtakavarga, Charts, Karma, Medical, Nakshatras, Notes, Overview, Professions, Paths, Planets, Strength, Structure, Timing } from '@/features/professionLab/ProfessionLabPage'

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
const build = (c: ChartOutput, lang: 'en' | 'hi'): ProfessionLabResponse => ({ ...buildProfessionLab(c, { lang, now: NOW }), view: professionLabView(c, NOW) })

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

describe('profession lab page: role gate', () => {
  it('locks the page for ordinary users', () => {
    state.role = 'user'
    state.chart = chart
    const { html } = render(React.createElement(ProfessionLabPage), 'en')
    expect(html).toContain('for power users and admins')
    expect(html).not.toContain('Dominant roles')
  })

  it.each(['power', 'admin'])('opens the lab for %s', (role) => {
    state.role = role
    state.chart = chart
    state.data = build(chart, 'en')
    const { html, missing } = render(React.createElement(ProfessionLabPage), 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Dominant roles')
    expect(html).toContain('Job (6th)')
  })
})

describe('profession lab page: base data', () => {
  it('shows D1, D9, D10 and the dasha tree', () => {
    state.chart = chart
    const { html, missing } = render(<Charts lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    for (const id of ['D1', 'D9', 'D10']) expect(html).toContain(`data-chart="${id}"`)
    expect(html).toMatch(/data-dasha="[1-9]/)
  })

  it('shows shadbala in rupas, bhava bala and vimsopaka', () => {
    const { html, missing } = render(<Strength lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    expect(html).toMatch(/data-shadbala="[1-9]/)
    expect(html).toContain('data-bhava')
    expect(html).toContain('data-vimsopaka="platinum"')
    expect(html).toMatch(/of [\d.]+ rupas/)
  })

  it('shows the full ashtakavarga grid and career house bindus', () => {
    const { html, missing } = render(<Ashtakavarga lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    expect(html).toContain('data-av="337"')
    expect(html).toContain('data-plan="platinum"')
  })
})

describe('profession lab page: every tab, en and hi', () => {
  it.each(['en', 'hi'] as const)('renders all sections in %s with no missing keys', (lang) => {
    for (const c of [chart, female]) {
      state.chart = c
      const lab = build(c, lang)
      for (const node of [
        <Overview key="o" lab={lab} />, <Professions key="pr" lab={lab} />, <Charts key="c" lab={lab} />, <Strength key="s" lab={lab} />, <Ashtakavarga key="a" lab={lab} />,
        <Structure key="st" lab={lab} />, <Paths key="pa" lab={lab} />, <Planets key="p" lab={lab} />, <Nakshatras key="nk" lab={lab} />, <Karma key="k" lab={lab} />,
        <Medical key="m" lab={lab} />, <Timing key="t" lab={lab} />, <Notes key="n" lab={lab} />,
      ]) {
        const { html, missing } = render(node, lang)
        expect(missing).toEqual([])
        expect(html.length).toBeGreaterThan(200)
      }
    }
  })
})
