// Smoke test: the Astro Vastu tabs extracted from AstroVastuPanel render for a real chart
// in both locales without throwing. These tabs are Gold-only in the UI.
import { describe, it, expect, beforeAll } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { analyzeVastuZones } from '@/lib/engine/astroVastu'
import { vastuTables } from '@/features/vastu/vastu/localize'
import type { VastuZoneRow } from '@/features/vastu/vastu/VastuPanelUi'
import { VastuBhavasTab } from '@/features/vastu/vastu/tabs/VastuBhavasTab'
import { VastuDoshasTab } from '@/features/vastu/vastu/tabs/VastuDoshasTab'
import { VastuMandalaTab } from '@/features/vastu/vastu/tabs/VastuMandalaTab'
import { VastuRemediesTab } from '@/features/vastu/vastu/tabs/VastuRemediesTab'
import { VastuRoomsTab } from '@/features/vastu/vastu/tabs/VastuRoomsTab'

function loadMessages(locale: 'en' | 'hi') {
  const dir = path.resolve(__dirname, '../../messages', locale)
  const out: Record<string, unknown> = {}
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    out[file.replace(/\.json$/, '')] = JSON.parse(readFileSync(path.join(dir, file), 'utf8'))
  }
  return out
}

let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Aarav',
    birthDate: '1990-05-15',
    birthTime: '10:30',
    utcDate: '1990-05-15',
    utcTime: '05:00:00',
    birthPlace: 'New Delhi',
    latitude: 28.61,
    longitude: 77.21,
    timezone: 'Asia/Kolkata',
    gender: 'male',
  })
})

describe.each(['en', 'hi'] as const)('Astro Vastu tabs (%s)', (locale) => {
  const render = (node: React.ReactNode) =>
    renderToString(
      // The remedies tab's tracker reads saved practices through TanStack Query.
      <QueryClientProvider client={new QueryClient()}>
        <NextIntlClientProvider locale={locale} messages={loadMessages(locale)} timeZone="Asia/Kolkata">
          {node}
        </NextIntlClientProvider>
      </QueryClientProvider>,
    )

  it('renders all five extracted tabs', () => {
    const tables = vastuTables(locale)
    const ascRashi = chart.lagnas?.ascRashi ?? 1
    const zoneScores8 = analyzeVastuZones(chart.grahas, ascRashi, tables.zones8, chart.shadbala)
    // Same shape AstroVastuPanel builds for its `analysis` memo (8-direction mode).
    const analysis: VastuZoneRow[] = tables.zones8.map((zone, i) => ({
      ...zone,
      occupants: chart.grahas.filter(g => zoneScores8[i].occupantIds.includes(g.id)),
      rulingPlanet: chart.grahas.find(g => g.id === zone.ruling),
      score: zoneScores8[i].score,
    }))
    const rooms = { kitchen: ['SE' as const] }

    const html = {
      bhavas: render(<VastuBhavasTab chart={chart} analysis={analysis} ascRashi={ascRashi} isMobile={false} isSmall={false} />),
      mandala: render(<VastuMandalaTab chart={chart} isMobile={false} />),
      doshas: render(<VastuDoshasTab chart={chart} analysis={analysis} zoneScores8={zoneScores8} rooms={rooms} facing="N" />),
      rooms: render(<VastuRoomsTab chart={chart} ascRashi={ascRashi} rooms={rooms} facing="N" />),
      remedies: render(<VastuRemediesTab chart={chart} analysis={analysis} zoneScores8={zoneScores8} />),
    }
    for (const [tab, out] of Object.entries(html)) {
      expect(out.length, tab).toBeGreaterThan(500)
      // A missing translation key renders as "vastu.something"; none should leak.
      expect(out, tab).not.toMatch(/\bvastu\.[a-z]+\.[a-zA-Z]/)
    }
    if (locale === 'hi') expect(html.bhavas).toMatch(/[ऀ-ॿ]/)
  })
})
