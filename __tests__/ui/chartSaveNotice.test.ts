// Save failures from the birth form's "Save to Library" step must reach the
// chart notice, not only the console (plan save limit vs generic failure).

import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/monitoring/analytics', () => ({ track: vi.fn() }))

import { ApiError } from '@/lib/query/api'
import { chartKeyOf, saveErrorNotice } from '@/features/home/useChartActions'
import type { ChartOutput } from '@/types/astrology'

describe('saveErrorNotice', () => {
  it('reports the plan save limit with its number', () => {
    const e = new ApiError(403, 'limit', { limitReached: true, limit: 20 })
    expect(saveErrorNotice(e)).toEqual({ kind: 'saveLimit', limit: 20 })
  })

  it('falls back to a generic failure', () => {
    expect(saveErrorNotice(new ApiError(500, 'boom'))).toEqual({ kind: 'saveFailed' })
    expect(saveErrorNotice(new TypeError('network'))).toEqual({ kind: 'saveFailed' })
  })
})

describe('chartKeyOf', () => {
  it('identifies a chart by name, date and time', () => {
    const chart = { meta: { name: 'A', birthDate: '2000-01-01', birthTime: '10:00:00' } } as ChartOutput
    expect(chartKeyOf(chart)).toBe('A|2000-01-01|10:00:00')
    expect(chartKeyOf(null)).toBe('')
  })
})
