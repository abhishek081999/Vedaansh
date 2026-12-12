// Remedy Workbench page: role gate (user → locked, power / admin → workbench),
// and every tab section rendered from real engine output in English and Hindi
// with no missing message keys.

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildRemedyWorkbench, mantraDayLimbs, type RemedyWorkbench } from '@/lib/engine/remedyWorkbench'

const state = vi.hoisted(() => ({
  role: 'user' as string,
  chart: null as unknown,
  data: null as unknown,
}))

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: { user: { id: 'u1', role: state.role, plan: 'free' } }, status: 'authenticated' }),
}))
vi.mock('@/components/providers/ChartProvider', () => ({
  useChart: () => ({ chart: state.chart, openBirthForm: () => {} }),
}))
vi.mock('@/i18n/useLang', () => ({ useLang: () => ({ lang: 'en' }) }))
vi.mock('@/features/remedies/queries', () => ({
  useRemedyWorkbench: () => ({ data: state.data, isError: false, isFetching: false, error: null }),
}))

import RemedyWorkbenchPage, { Aries, Deities, Diagnosis, Gems, Mantra, Notes, Problems, Reference, Targets } from '@/features/remedies/RemedyWorkbenchPage'

function loadMessages(locale: 'en' | 'hi') {
  const dir = path.resolve(__dirname, '../../messages', locale)
  const out: Record<string, unknown> = {}
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    out[file.replace(/\.json$/, '')] = JSON.parse(readFileSync(path.join(dir, file), 'utf8'))
  }
  return out
}

function render(node: React.ReactElement, locale: 'en' | 'hi') {
  const missing: string[] = []
  const html = renderToString(
    <NextIntlClientProvider
      locale={locale}
      messages={loadMessages(locale)}
      timeZone="UTC"
      onError={(e: Error) => { missing.push(e.message) }}
    >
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

describe('remedy workbench page: role gate', () => {
  it('locks the page for ordinary users', () => {
    state.role = 'user'
    state.chart = chart
    const { html } = render(React.createElement(RemedyWorkbenchPage), 'en')
    expect(html).toContain('Remedy Workbench is a study tool')
    expect(html).not.toContain('Problem area')
  })

  it.each(['power', 'admin'])('opens the workbench for %s', (role) => {
    state.role = role
    state.chart = chart
    state.data = buildRemedyWorkbench(chart, { focus: 'general', lang: 'en', now: NOW })
    const { html, missing } = render(React.createElement(RemedyWorkbenchPage), 'en')
    expect(missing).toEqual([])
    expect(html).toContain('Problem area')
    expect(html).toContain('Verdict')
  })
})

describe('remedy workbench page: sections', () => {
  it.each(['en', 'hi'] as const)('renders every tab in %s without missing keys', (lang) => {
    // A prashna equal to the birth chart fills the karma section; Sun moved to Aries fills the Aries lens.
    const ariesChart: ChartOutput = { ...chart, grahas: chart.grahas.map(g => (g.id === 'Su' ? { ...g, rashi: 1 } : g)) }
    const mantraDays = ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-17'].map(d => mantraDayLimbs(d, 28.61, 77.21, 'Asia/Kolkata', chart.meta.settings.ayanamsha))
    // Jupiter and Saturn both on the 9th sign, so the double-transit cell renders.
    const ninth = ((chart.lagnas.ascRashi + 7) % 12) + 1
    const data: RemedyWorkbench = buildRemedyWorkbench(ariesChart, { focus: 'health', lang, now: NOW, prashna: chart, mantraDays, transitAt: () => ({ Ju: ninth, Sa: ninth }) })
    for (const Section of [Diagnosis, Deities, Targets, Mantra, Gems, Problems, Aries, Reference, Notes]) {
      const { html, missing } = render(React.createElement(Section, { data }), lang)
      expect(missing, Section.name).toEqual([])
      expect(html.length).toBeGreaterThan(200)
    }
    const targets = render(React.createElement(Targets, { data }), lang).html
    for (const t of data.targets) expect(targets).toContain(t.name)
    const mantra = render(React.createElement(Mantra, { data }), lang).html
    expect(mantra).toContain(data.mantra.patra.title)
    expect(mantra).toContain('2026-12-12')
    expect(mantra).toContain('ॐ विष्णवे नमः')
    const gems = render(React.createElement(Gems, { data }), lang).html
    for (const r of data.gems.rows) expect(gems).toContain(r.planet)
    expect(gems).toContain(data.upay.rows[0]!.root)
    expect(gems).toContain('ॐ आदित्याय नमः')
  })
})
