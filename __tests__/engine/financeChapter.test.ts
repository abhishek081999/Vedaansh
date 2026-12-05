// Wealth chapter of the chart dossier (src/lib/pdf/financeChapter.ts).

import { beforeAll, describe, expect, it } from 'vitest'
import { calculateChart } from '@/lib/engine/calculator'
import { buildFinanceChapterHtml } from '@/lib/pdf/financeChapter'
import { generateChartHTML } from '@/lib/pdf/chartHtml'
import type { ChartOutput } from '@/types/astrology'

const NOW = new Date('2026-12-05T06:00:00Z')
let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
})

describe('wealth chapter', () => {
  it('prints the snapshot, yogas, periods, windows and remedies in English', () => {
    const html = buildFinanceChapterHtml(chart, 'en', NOW)
    for (const s of ['Dhana Vichar', 'Money snapshot', 'Earning power', 'Wealth yogas', 'Coming money periods', 'Money windows', 'Planets to strengthen', 'not financial or investment advice']) {
      expect(html).toContain(s)
    }
    expect(html).not.toMatch(/undefined|NaN|\[object/)
    expect((html.match(/class="page"/g) ?? []).length).toBe(2)
  })

  it('prints in Hindi', () => {
    const html = buildFinanceChapterHtml(chart, 'hi', NOW)
    for (const s of ['धन विचार', 'धन सार', 'कमाने की शक्ति', 'आगामी धन अवधियाँ']) expect(html).toContain(s)
    expect(html).not.toMatch(/undefined|NaN/)
  })

  it('goes into the dossier when given', () => {
    const chapter = buildFinanceChapterHtml(chart, 'en', NOW)
    expect(generateChartHTML(chart, null, { financeChapterHtml: chapter }, 'en')).toContain('<!-- WEALTH -->')
    expect(generateChartHTML(chart, null, {}, 'en')).not.toContain('<!-- WEALTH -->')
  })
})
