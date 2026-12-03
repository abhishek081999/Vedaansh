// Platinum branding is user-entered and the dossier is emailed to clients:
// it must never reach the HTML unescaped.

import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { generateChartHTML, safeHttpUrl } from '@/lib/pdf/chartHtml'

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

describe('safeHttpUrl', () => {
  it('accepts http(s) links', () => {
    expect(safeHttpUrl(' https://example.com/logo.png ')).toBe('https://example.com/logo.png')
    expect(safeHttpUrl('http://example.com/a.png')).toBe('http://example.com/a.png')
  })

  it('rejects other schemes, HTML and empty values', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(safeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(safeHttpUrl('<img src=x onerror=alert(1)>')).toBeNull()
    expect(safeHttpUrl('')).toBeNull()
    expect(safeHttpUrl(null)).toBeNull()
    expect(safeHttpUrl(undefined)).toBeNull()
  })
})

describe('chart dossier branding', () => {
  it('escapes the brand name', () => {
    const html = generateChartHTML(chart, { brandName: '<script>alert(1)</script>' })
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })

  it('drops a logo given as raw HTML', () => {
    const html = generateChartHTML(chart, { brandLogo: '<img src=x onerror=alert(1)>' })
    expect(html).not.toContain('onerror=alert(1)')
  })

  it('cannot break out of the logo src attribute', () => {
    const html = generateChartHTML(chart, { brandLogo: 'https://example.com/a.png"onerror="alert(1)' })
    expect(html).not.toContain('"onerror="alert(1)')
  })

  it('renders an https logo', () => {
    const html = generateChartHTML(chart, { brandLogo: 'https://example.com/logo.png' })
    expect(html).toContain('<img src="https://example.com/logo.png"')
  })
})
