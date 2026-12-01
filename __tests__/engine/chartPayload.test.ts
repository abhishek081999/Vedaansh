// Pure tests: no redis / mongoose / next-auth imports (see phase2.test.ts).
import { describe, expect, it } from 'vitest'
import { calcVimshottari } from '@/lib/engine/dasha/vimshottari'
import {
  CLIENT_REBUILT_DASHAS,
  FREE_VIMSHOTTARI_DEPTH,
  shapeChartForPlan,
  stripClientRebuiltDashas,
  trimDashaDepth,
} from '@/lib/engine/chartPayload'
import { isValidTimeZone, localToUTC } from '@/lib/validation/timezone'
import type { ChartOutput, DashaNode } from '@/types/astrology'

const BIRTH = new Date('1990-06-15T09:00:00Z')
const MOON_LON = 123.4

function maxLevel(nodes: DashaNode[]): number {
  let max = 0
  for (const n of nodes) max = Math.max(max, n.level, maxLevel(n.children ?? []))
  return max
}

function count(nodes: DashaNode[]): number {
  return nodes.reduce((sum, n) => sum + 1 + count(n.children ?? []), 0)
}

function fakeChart(): Pick<ChartOutput, 'dashas'> & { vargas: Record<string, unknown>; vargaLagnas: Record<string, unknown> } {
  const tree = calcVimshottari(MOON_LON, BIRTH, 6)
  const dashas = Object.fromEntries(
    ['vimshottari', 'yogini', 'ashtottari', ...CLIENT_REBUILT_DASHAS].map((k) => [k, k === 'vimshottari' ? tree : tree.slice(0, 2)]),
  ) as unknown as ChartOutput['dashas']
  return { dashas, vargas: { D1: 1, D9: 1, D81: 1 }, vargaLagnas: { D1: 1, D81: 1 } }
}

describe('timezone validation', () => {
  it('accepts canonical zones and aliases', () => {
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true)
    expect(isValidTimeZone('Asia/Calcutta')).toBe(true)
    expect(isValidTimeZone('UTC')).toBe(true)
  })

  it('rejects misspelt or empty zones', () => {
    expect(isValidTimeZone('Asia/Kolkatta')).toBe(false)
    expect(isValidTimeZone('')).toBe(false)
  })

  it('converts local birth time to UTC and refuses unknown zones', () => {
    expect(localToUTC('1990-06-15', '14:30', 'Asia/Kolkata')).toEqual({ utcDate: '1990-06-15', utcTime: '09:00:00' })
    // Used to fall back to reading 14:30 as UTC — a 5h30m shift.
    expect(localToUTC('1990-06-15', '14:30', 'Asia/Kolkatta')).toBeNull()
  })
})

describe('chart payload shaping', () => {
  it('trimming a full Vimshottari tree to depth 4 matches computing it at depth 4', () => {
    const full = calcVimshottari(MOON_LON, BIRTH, 6)
    const direct = calcVimshottari(MOON_LON, BIRTH, FREE_VIMSHOTTARI_DEPTH)
    const trimmed = trimDashaDepth(full, FREE_VIMSHOTTARI_DEPTH)
    expect(maxLevel(trimmed)).toBe(FREE_VIMSHOTTARI_DEPTH)
    expect(count(trimmed)).toBe(count(direct))
    expect(maxLevel(full)).toBeGreaterThan(FREE_VIMSHOTTARI_DEPTH)
  })

  it('Free gets trimmed Vimshottari, no Ashtottari, free vargas', () => {
    const shaped = shapeChartForPlan(fakeChart(), 'free')
    expect(maxLevel(shaped.dashas.vimshottari)).toBe(FREE_VIMSHOTTARI_DEPTH)
    expect(shaped.dashas.ashtottari).toEqual([])
    expect(shaped.vargas).not.toHaveProperty('D81')
    expect(shaped.vargas).toHaveProperty('D9')
  })

  it('Gold keeps the full Vimshottari and Ashtottari; Platinum keeps every varga', () => {
    const chart = fakeChart()
    const gold = shapeChartForPlan(chart, 'gold')
    expect(gold.dashas.vimshottari).toBe(chart.dashas.vimshottari)
    expect(gold.dashas.ashtottari.length).toBeGreaterThan(0)
    expect(shapeChartForPlan(chart, 'platinum').vargas).toHaveProperty('D81')
  })

  it('strips only the dasha trees the browser rebuilds', () => {
    const stripped = stripClientRebuiltDashas(fakeChart())
    for (const key of CLIENT_REBUILT_DASHAS) expect(stripped.dashas[key]).toEqual([])
    expect(stripped.dashas.vimshottari.length).toBeGreaterThan(0)
    expect(stripped.dashas.yogini.length).toBeGreaterThan(0)
  })
})
