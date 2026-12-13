// Marriage lab page: role gate (user → locked, power / admin → lab), the
// energy radar, the self / other poles, the SAV bars, the timing ribbon,
// the Mars flames, the eight-house wheel,
// the partner tab, and every tab rendered from real engine output in
// English and Hindi with no missing message keys.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildMarriageLab, marriageLabView, type MarriageLabResponse } from '@/lib/engine/marriageLab'

const state = vi.hoisted(() => ({ role: 'user' as string, chart: null as unknown, data: null as unknown }))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', role: state.role, plan: 'free' } }, status: 'authenticated' }),
}))
vi.mock('@/components/providers/ChartProvider', () => ({ useChart: () => ({ chart: state.chart, openBirthForm: () => {} }) }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/marriage-lab',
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
vi.mock('@/features/marriageLab/queries', () => ({
  useMarriageLab: () => ({ data: state.data, isError: false, isFetching: false, error: null }),
}))

import MarriageLabPage, { BondTab, Charts, Energies, EnergyRadar, EnergyTriad, HouseWheel, MarsFlames, MarsTab, MoonTab, Notes, Overview, Partner, Poles, PromiseTab, Ribbon, Rules, SaturnArc, SavBars, Soul, Timing } from '@/features/marriageLab/MarriageLabPage'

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
const NOW = new Date('2026-12-13T06:00:00Z')
const build = (c: ChartOutput, lang: 'en' | 'hi', partner: ChartOutput | null = null, marriedOn: Date | null = null): MarriageLabResponse =>
  ({ ...buildMarriageLab(c, { lang, now: NOW, partner, marriedOn }), view: marriageLabView(c, partner) })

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

describe('marriage lab page: role gate', () => {
  it('locks the page for ordinary users', () => {
    state.role = 'user'
    state.chart = chart
    const { html } = render(React.createElement(MarriageLabPage), 'en')
    expect(html).toContain('For power users and admins')
    expect(html).not.toContain('Read it in order')
  })

  it.each(['power', 'admin'])('opens the lab for %s', (role) => {
    state.role = role
    state.chart = chart
    state.data = build(chart, 'en')
    const { html, missing } = render(React.createElement(MarriageLabPage), 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Read it in order')
    expect(html).toContain('Marriage Lab')
  })
})

describe('marriage lab page: visuals', () => {
  it('draws the five-energy radar with three rings and the shape', () => {
    const { html } = render(<EnergyRadar lab={build(chart, 'en')} />, 'en')
    expect(html.match(/<polygon/g)).toHaveLength(4)
    expect(html.match(/<circle/g)).toHaveLength(5)
  })
  it('draws self and other as two poles', () => {
    const { html, missing } = render(<Poles lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    expect(html.match(/<circle/g)).toHaveLength(2)
    expect(html).toContain('Self')
    expect(html).toContain('Other')
  })
  it('draws Mars in D1 and D9 as two flames', () => {
    const { html, missing } = render(<MarsFlames lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    expect(html.match(/<path/g)!.length).toBeGreaterThanOrEqual(2)
    expect(html).toContain('D1')
    expect(html).toContain('D9')
  })
  it('draws the three energies as a triangle and Saturn\'s cycle as an arc', () => {
    const { html, missing } = render(<EnergyTriad lab={build(chart, 'en')} />, 'en')
    expect(missing).toEqual([])
    expect(html.match(/<circle/g)).toHaveLength(3)
    expect(html.match(/<line/g)).toHaveLength(3)
    const married = build(chart, 'hi', null, new Date('2019-01-01T00:00:00Z'))
    const arc = render(<SaturnArc lab={married} />, 'hi')
    expect(arc.missing).toEqual([])
    expect(arc.html.match(/<rect/g)).toHaveLength(5)
    const tab = render(<BondTab lab={married} />, 'hi')
    expect(tab.missing).toEqual([])
  })
  it('draws a twelve-house wheel with the nine marriage houses lit', () => {
    const lab = build(chart, 'en')
    const { html } = render(<HouseWheel lab={lab} />, 'en')
    expect(html.match(/<path/g)).toHaveLength(12)
    expect(lab.houses).toHaveLength(9)
  })
  it('draws twelve SAV bars', () => {
    const { html } = render(<SavBars lab={build(chart, 'en')} />, 'en')
    expect(html.match(/<rect/g)).toHaveLength(12)
  })
  it('draws the ribbon with a year cell per age and a wedding line', () => {
    const lab = build(chart, 'en', null, new Date('2016-02-14T06:00:00Z'))
    const { html, missing } = render(<Ribbon lab={lab} />, 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Wedding')
    expect((html.match(/<rect/g) ?? []).length).toBeGreaterThanOrEqual(42)
  })
  it('shows D1 and D9 and the dasha tree', () => {
    state.chart = chart
    const { html } = render(<Charts lab={build(chart, 'en')} />, 'en')
    for (const id of ['D1', 'D9']) expect(html).toContain(`data-chart="${id}"`)
    expect(html).toMatch(/data-dasha="[1-9]/)
  })
})

describe('marriage lab page: partner', () => {
  it('asks for a partner chart when none is given', () => {
    const { html } = render(<Partner lab={build(chart, 'en')} onPick={() => {}} />, 'en')
    expect(html).toContain('Add the partner')
  })
  it('shows the partner, the bond and both of the partner charts', () => {
    const { html, missing } = render(<Partner lab={build(chart, 'en', female)} />, 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Test F')
    expect(html.match(/data-chart=/g)).toHaveLength(2)
  })
})

describe('marriage lab page: every tab, en and hi', () => {
  it.each(['en', 'hi'] as const)('renders all sections in %s with no missing keys', (lang) => {
    for (const [c, p] of [[chart, female], [female, null]] as const) {
      state.chart = c
      const lab = build(c, lang, p, new Date('2016-02-14T06:00:00Z'))
      for (const node of [
        <Overview key="o" lab={lab} />, <Charts key="c" lab={lab} />, <PromiseTab key="p" lab={lab} />, <Soul key="s" lab={lab} />,
        <Energies key="e" lab={lab} />, <MarsTab key="ma" lab={lab} />, <BondTab key="b" lab={lab} />, <MoonTab key="m" lab={lab} />, <Rules key="r" lab={lab} />, <Timing key="t" lab={lab} />,
        <Partner key="pa" lab={lab} />, <Notes key="n" lab={lab} />,
      ]) {
        const { html, missing } = render(node, lang)
        expect(missing).toEqual([])
        expect(html.length).toBeGreaterThan(200)
      }
    }
  })
})
