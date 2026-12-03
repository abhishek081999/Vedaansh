// Nakshatra lab Profession / Medical tabs are built on the server
// (/api/readings/nakshatra). Free gets the same reading shape with only the
// profile preview filled in. This renders each Free view from the full
// reading and from the teaser and requires the same HTML, and checks the
// teaser carries none of the Gold library.

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { NextIntlClientProvider } from 'next-intl'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildNakshatraMedicalReading, buildNakshatraProfessionReading } from '@/lib/readings/nakshatra'

const served = vi.hoisted(() => ({ reading: null as unknown }))
vi.mock('@/hooks/useReading', () => ({
  useReading: () => ({ data: served.reading, error: null, loading: false }),
}))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => React.createElement('a', { href, ...rest }, children),
  usePathname: () => '/',
  useRouter: () => ({ push: () => {}, replace: () => {} }),
}))

import { NakshatraProfessionTab } from '@/features/nakshatra/NakshatraProfessionTab'
import { NakshatraMedicalTab } from '@/features/nakshatra/NakshatraMedicalTab'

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

const moonOf = (c: ChartOutput) => c.grahas.find(g => g.id === 'Mo')!

describe.each(['en', 'hi'] as const)('Nakshatra Profession / Medical tabs (%s)', (lang) => {
  const messages = loadMessages(lang)
  const render = (node: React.ReactNode, reading: unknown) => {
    served.reading = reading
    return renderToString(
      <NextIntlClientProvider locale={lang} messages={messages} timeZone="Asia/Kolkata">{node}</NextIntlClientProvider>,
    )
  }
  const profession = (c: ChartOutput) => <NakshatraProfessionTab chart={c} birthNakIdx={moonOf(c).nakshatraIndex} birthNakPada={moonOf(c).pada} />
  const medical = (c: ChartOutput) => <NakshatraMedicalTab chart={c} birthNakIdx={moonOf(c).nakshatraIndex} />

  it('Profession: the teaser renders exactly what the full reading does', () => {
    for (const c of charts) {
      const full = buildNakshatraProfessionReading(c, { plan: 'gold', lang })
      const teaser = buildNakshatraProfessionReading(c, { plan: 'free', lang })
      expect(render(profession(c), teaser)).toBe(render(profession(c), { ...full, full: false }))
      expect(teaser.profiles).toEqual([])
      expect(teaser.formula.summary).toBe('')
      expect(teaser.moonProfile.hiddenPower).toBe('')
      expect(JSON.stringify(teaser).length).toBeLessThan(JSON.stringify(full).length / 10)
    }
  })

  it('Medical: the teaser renders exactly what the full reading does', () => {
    for (const c of charts) {
      const full = buildNakshatraMedicalReading(c, { plan: 'gold', lang })
      const teaser = buildNakshatraMedicalReading(c, { plan: 'free', lang })
      expect(render(medical(c), teaser)).toBe(render(medical(c), { ...full, full: false }))
      expect(teaser.profiles).toEqual([])
      expect(teaser.afflictions).toEqual([])
      expect(teaser.moonProfile.primaryDiseases).toEqual([])
      expect(JSON.stringify(teaser).length).toBeLessThan(JSON.stringify(full).length / 10)
    }
  })

  it('Gold renders the full profile view of both tabs', () => {
    for (const c of charts) {
      const p = buildNakshatraProfessionReading(c, { plan: 'gold', lang })
      expect(p.full).toBe(true)
      expect(p.profiles).toHaveLength(27)
      // The tab looks these up by position: profiles[nakshatraIndex], padaStyles[rashi - 1].
      p.profiles.forEach((pr, i) => expect(pr.index).toBe(i))
      p.padaStyles.forEach((st, i) => expect(st.rashi).toBe(i + 1))
      expect(render(profession(c), p)).toContain('<select')
      const m = buildNakshatraMedicalReading(c, { plan: 'gold', lang })
      expect(m.profiles).toHaveLength(27)
      m.profiles.forEach((pr, i) => expect(pr.index).toBe(i))
      expect(render(medical(c), m)).toContain('<select')
    }
  })
})
