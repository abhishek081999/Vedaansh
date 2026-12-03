// Planet panels are built on the server (/api/readings/planet). For Free the
// server keeps only the fields each overview reads (FREE_FIELDS). This test
// renders every panel's Free view twice, from the full analysis (what the
// browser used to compute) and from the server teaser, and requires the
// same HTML, so a field missing from FREE_FIELDS fails here.

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { PLANET_TOPICS, buildPlanetReading, type PlanetTopic } from '@/lib/readings/planets'

const served = vi.hoisted(() => ({ reading: null as unknown }))
vi.mock('@/hooks/useReading', () => ({
  useReading: () => ({ data: served.reading, error: null, loading: false }),
}))

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))

import { SunAdityasPanel } from '@/features/planets/SunAdityasPanel'
import { SunHousesYutiPanel } from '@/features/planets/SunHousesYutiPanel'
import { MoonKalasManasPanel } from '@/features/planets/MoonKalasManasPanel'
import { MarsAnalysisPanel } from '@/features/planets/MarsAnalysisPanel'
import { MercuryAnalysisPanel } from '@/features/planets/MercuryAnalysisPanel'
import { JupiterAnalysisPanel } from '@/features/planets/JupiterAnalysisPanel'
import { VenusAnalysisPanel } from '@/features/planets/VenusAnalysisPanel'
import { SaturnAnalysisPanel } from '@/features/planets/SaturnAnalysisPanel'
import { RahuAnalysisPanel } from '@/features/planets/RahuAnalysisPanel'
import { KetuAnalysisPanel } from '@/features/planets/KetuAnalysisPanel'

const PANELS: Record<PlanetTopic, React.ComponentType<{ chart: ChartOutput }>> = {
  sun: SunAdityasPanel,
  'sun-houses': SunHousesYutiPanel,
  moon: MoonKalasManasPanel,
  mars: MarsAnalysisPanel,
  mercury: MercuryAnalysisPanel,
  jupiter: JupiterAnalysisPanel,
  venus: VenusAnalysisPanel,
  saturn: SaturnAnalysisPanel,
  rahu: RahuAnalysisPanel,
  ketu: KetuAnalysisPanel,
}

function loadMessages(locale: 'en' | 'hi') {
  const dir = path.resolve(__dirname, '../../messages', locale)
  const out: Record<string, unknown> = {}
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    out[file.replace(/\.json$/, '')] = JSON.parse(readFileSync(path.join(dir, file), 'utf8'))
  }
  return out
}

const BIRTHS = [
  { name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00', birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, gender: 'male' as const },
  { name: 'Meera', birthDate: '1992-11-03', birthTime: '06:45', utcDate: '1992-11-03', utcTime: '01:15:00', birthPlace: 'Mumbai', latitude: 19.08, longitude: 72.88, gender: 'female' as const },
  { name: 'Kabir', birthDate: '1978-01-22', birthTime: '23:10', utcDate: '1978-01-22', utcTime: '17:40:00', birthPlace: 'Kolkata', latitude: 22.57, longitude: 88.36, gender: 'male' as const },
  { name: 'Anya', birthDate: '2001-08-09', birthTime: '14:05', utcDate: '2001-08-09', utcTime: '08:35:00', birthPlace: 'Chennai', latitude: 13.08, longitude: 80.27, gender: 'female' as const },
]

let charts: ChartOutput[] = []

beforeAll(async () => {
  charts = await Promise.all(BIRTHS.map(b => calculateChart({ ...b, timezone: 'Asia/Kolkata' }, 'platinum')))
})

describe.each(['en', 'hi'] as const)('planet panels, Free view (%s)', (locale) => {
  const messages = loadMessages(locale)
  const render = (topic: PlanetTopic, chart: ChartOutput, reading: unknown) => {
    served.reading = reading
    const Panel = PANELS[topic]
    return renderToString(
      <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Kolkata">
        <Panel chart={chart} />
      </NextIntlClientProvider>,
    )
  }

  it.each(PLANET_TOPICS)('%s: the teaser renders exactly what the full result does', (topic) => {
    for (const chart of charts) {
      const full = buildPlanetReading(topic, chart, { plan: 'gold', lang: locale })
      const teaser = buildPlanetReading(topic, chart, { plan: 'free', lang: locale })
      expect(teaser.full).toBe(false)
      const before = render(topic, chart, { full: false, data: full.data })
      const after = render(topic, chart, teaser)
      if (process.env.DIFF_DEBUG && after !== before) {
        let i = 0
        while (before[i] === after[i]) i++
        console.log(`DIFF ${topic} ${chart.meta.name}:\n  full:   ${before.slice(i - 120, i + 160)}\n  teaser: ${after.slice(i - 120, i + 160)}`)
      }
      expect(after).toBe(before)
      // and the teaser really is smaller
      if (full.data) expect(JSON.stringify(teaser.data).length).toBeLessThan(JSON.stringify(full.data).length * 0.6)
    }
  })

  it.each(PLANET_TOPICS)('%s: Gold renders the full result', (topic) => {
    for (const chart of charts) {
      const full = buildPlanetReading(topic, chart, { plan: 'gold', lang: locale })
      expect(full.full).toBe(true)
      expect(render(topic, chart, full).length).toBeGreaterThan(500)
    }
  })
})
