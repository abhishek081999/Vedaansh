import { describe, expect, it } from 'vitest'
import type { DashaNode } from '@/types/astrology'
import type { SadeSatiReport } from '@/lib/engine/sadeSati'
import {
  dashaChainAt,
  mergeComingUp,
  nextDashaChanges,
  nextIngresses,
  sadeSatiEdges,
  type ComingEvent,
} from '@/features/dashboard/comingUp'
import {
  DEFAULT_CARD_LAYOUT,
  WORKSPACE_CARD_IDS,
  moveCard,
  normaliseCardLayout,
  toggleCard,
} from '@/features/home/workspaceCardLayout'

const d = (iso: string) => new Date(`${iso}T00:00:00Z`)

function node(lord: string, start: string, end: string, level: number, children: DashaNode[] = []): DashaNode {
  return { lord, start: d(start), end: d(end), durationMs: d(end).getTime() - d(start).getTime(), level, isCurrent: false, children }
}

// Two mahadashas, each with two antardashas; the first antardasha has two pratyantars.
const tree: DashaNode[] = [
  node('Ve', '2020-01-01', '2030-01-01', 1, [
    node('Ve', '2020-01-01', '2026-01-01', 2, [
      node('Ve', '2020-01-01', '2023-01-01', 3),
      node('Su', '2023-01-01', '2026-01-01', 3),
    ]),
    node('Su', '2026-01-01', '2030-01-01', 2, [
      node('Su', '2026-01-01', '2028-01-01', 3),
      node('Mo', '2028-01-01', '2030-01-01', 3),
    ]),
  ]),
  node('Su', '2030-01-01', '2036-01-01', 1, [
    node('Su', '2030-01-01', '2032-01-01', 2, [node('Su', '2030-01-01', '2032-01-01', 3)]),
  ]),
]

describe('Coming up: dasha changes', () => {
  it('finds the running chain', () => {
    expect(dashaChainAt(tree, d('2024-06-01').getTime()).map(n => n.lord)).toEqual(['Ve', 'Ve', 'Su'])
  })

  it('gives the next change at each level with the lord that follows', () => {
    const now = d('2024-06-01').getTime()
    const events = nextDashaChanges(tree, now)
    expect(events).toEqual([
      expect.objectContaining({ level: 1, from: 'Ve', to: 'Su', at: d('2030-01-01').getTime(), chain: ['Su'] }),
      expect.objectContaining({ level: 2, from: 'Ve', to: 'Su', at: d('2026-01-01').getTime(), chain: ['Ve', 'Su'] }),
      expect.objectContaining({ level: 3, from: 'Su', to: 'Su', at: d('2026-01-01').getTime(), chain: ['Ve', 'Su', 'Su'] }),
    ])
  })

  it('accepts ISO strings for dates (charts read back from JSON)', () => {
    const json = JSON.parse(JSON.stringify(tree)) as DashaNode[]
    expect(nextDashaChanges(json, d('2024-06-01').getTime())).toHaveLength(3)
  })

  it('skips a level with nothing after it', () => {
    expect(nextDashaChanges(tree, d('2035-01-01').getTime())).toEqual([])
  })
})

describe('Coming up: slow-planet sign changes', () => {
  const spans = [
    { id: 'Sa', rashi: 12 as const, start: '2026-12-18', end: '2027-06-03' },
    { id: 'Sa', rashi: 1 as const, start: '2027-06-03', end: '2029-08-08' },
    { id: 'Ju', rashi: 3 as const, start: '2026-12-18', end: '2027-06-02' },
    { id: 'Ju', rashi: 4 as const, start: '2027-06-02', end: '2028-06-26' },
    { id: 'Ra', rashi: 11 as const, start: '2026-12-18', end: '2026-12-05' },
    { id: 'Ra', rashi: 10 as const, start: '2027-12-05', end: '2029-06-20' },
    { id: 'Ke', rashi: 4 as const, start: '2027-12-05', end: '2029-06-20' },
  ]

  it('skips the span that is running today and counts houses from Lagna and Moon', () => {
    const events = nextIngresses(spans, '2026-12-18', 5, 1)
    const sa = events.find(e => e.kind === 'ingress' && e.planet === 'Sa')
    expect(sa).toMatchObject({ rashi: 1, houseLagna: 9, houseMoon: 1 })
    const ra = events.find(e => e.kind === 'ingress' && e.planet === 'Ra')
    expect(ra).toMatchObject({ rashi: 10, ketuRashi: 4 })
  })

  it('handles no Moon', () => {
    expect(nextIngresses(spans, '2026-12-18', 5, null)[0]).toMatchObject({ houseMoon: null })
  })
})

describe('Coming up: Saturn–Moon phases', () => {
  it('gives the current phase end and the next phase start', () => {
    const report = {
      currentPhase: { kind: 'kantaka', endIso: '2027-06-03' },
      upcoming: [{ kind: 'sade_sati_rising', startIso: '2032-04-01' }],
    } as unknown as SadeSatiReport
    expect(sadeSatiEdges(report)).toEqual([
      { kind: 'sade', phase: 'kantaka', edge: 'end', at: Date.parse('2027-06-03T12:00:00Z') },
      { kind: 'sade', phase: 'sade_sati_rising', edge: 'start', at: Date.parse('2032-04-01T12:00:00Z') },
    ])
  })

  it('lists a back-to-back change once, as the next phase beginning', () => {
    const report = {
      currentPhase: { kind: 'sade_sati_rising', endIso: '2027-06-03' },
      upcoming: [{ kind: 'sade_sati_peak', startIso: '2027-06-03' }],
    } as unknown as SadeSatiReport
    expect(sadeSatiEdges(report)).toEqual([
      { kind: 'sade', phase: 'sade_sati_peak', edge: 'start', at: Date.parse('2027-06-03T12:00:00Z') },
    ])
  })
})

describe('Coming up: merge', () => {
  it('keeps future events inside the horizon, soonest first, up to the limit', () => {
    const now = 1_000
    const ev = (at: number): ComingEvent => ({ kind: 'sade', at, phase: 'ashtama', edge: 'start' })
    const out = mergeComingUp([[ev(500), ev(5_000)], [ev(2_000), ev(99_999)]], now, 10_000, 8)
    expect(out.map(e => e.at)).toEqual([2_000, 5_000])
    expect(mergeComingUp([[ev(2_000), ev(3_000), ev(4_000)]], now, 10_000, 2)).toHaveLength(2)
  })
})

describe('Workspace card layout', () => {
  it('defaults to every card shown', () => {
    expect(normaliseCardLayout(null)).toEqual(DEFAULT_CARD_LAYOUT)
  })

  it('drops unknown and repeated ids and adds new cards near their default place', () => {
    const saved = { order: ['remedies', 'bogus', 'ashtakavarga', 'remedies'], hidden: ['yogas', 'nope'] }
    const out = normaliseCardLayout(saved)
    expect(out.order).toHaveLength(WORKSPACE_CARD_IDS.length)
    expect(new Set(out.order).size).toBe(WORKSPACE_CARD_IDS.length)
    expect(out.order.slice(0, 2)).toEqual(['comingUp', 'remedies'])
    expect(out.order.indexOf('shadbala')).toBe(out.order.indexOf('ashtakavarga') + 1)
    expect(out.hidden).toEqual(['yogas'])
  })

  it('moves among the cards on screen, and not past either end', () => {
    const base = DEFAULT_CARD_LAYOUT
    // With Ashtakavarga and Shadbala off screen, Coming up's next neighbour is Vimsopaka.
    const among = base.order.filter(id => id !== 'ashtakavarga' && id !== 'shadbala')
    const moved = moveCard(base, 'comingUp', 1, among)
    expect(moved.order.indexOf('vimsopaka')).toBe(0)
    expect(moveCard(base, 'comingUp', -1)).toBe(base)
    expect(moveCard(base, 'remedies', 1)).toBe(base)
  })

  it('toggles a card on and off', () => {
    const off = toggleCard(DEFAULT_CARD_LAYOUT, 'notes')
    expect(off.hidden).toEqual(['notes'])
    expect(toggleCard(off, 'notes').hidden).toEqual([])
  })
})
