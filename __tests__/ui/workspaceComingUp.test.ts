import { describe, expect, it } from 'vitest'
import type { DashaNode } from '@/types/astrology'
import type { SadeSatiReport } from '@/lib/engine/sadeSati'
import type { HubItem, HubSection, HubTone } from '@/lib/engine/interpretationHub'
import { highlightsView } from '@/features/dashboard/interpretationHighlights'
import { jaiminiSnapshot } from '@/features/dashboard/jaiminiSnapshot'
import { guessReturnYear, munthaTone, returnMoment, varshaphalSnapshot } from '@/features/dashboard/varshaphalSnapshot'
import type { ChartOutput } from '@/types/astrology'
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
    // Cards that default to before Ashtakavarga were not saved, so they lead, ahead of the saved Remedies.
    const leading = WORKSPACE_CARD_IDS.slice(0, WORKSPACE_CARD_IDS.indexOf('ashtakavarga'))
    expect(out.order.slice(0, leading.length + 1)).toEqual([...leading, 'remedies'])
    expect(out.order.indexOf('shadbala')).toBe(out.order.indexOf('ashtakavarga') + 1)
    expect(out.hidden).toEqual(['yogas'])
  })

  it('moves among the cards on screen, and not past either end', () => {
    const base = DEFAULT_CARD_LAYOUT
    // With the cards right after Coming up off screen, it swaps with the next one on screen.
    const offScreen = base.order.slice(1, base.order.indexOf('vimsopaka'))
    const among = base.order.filter(id => !offScreen.includes(id))
    const moved = moveCard(base, 'comingUp', 1, among)
    expect(moved.order[0]).toBe('vimsopaka')
    expect(moved.order.indexOf('comingUp')).toBe(base.order.indexOf('vimsopaka'))
    expect(moveCard(base, 'comingUp', -1)).toBe(base)
    expect(moveCard(base, 'remedies', 1)).toBe(base)
  })

  it('toggles a card on and off', () => {
    const off = toggleCard(DEFAULT_CARD_LAYOUT, 'notes')
    expect(off.hidden).toEqual(['notes'])
    expect(toggleCard(off, 'notes').hidden).toEqual([])
  })
})

describe('Chart highlights', () => {
  const item = (id: string, tone: HubTone, summary = 'text', title = id): HubItem => ({ id, title, tone, summary, points: [] })
  const sections = (overview: HubItem[], extra: HubSection[] = []): HubSection[] => [
    { id: 'overview', label: 'Overview', intro: '', items: overview },
    ...extra,
  ]

  it('Free: shows the full overview items, the locked titles, and tone counts', () => {
    const view = highlightsView({
      full: false,
      sections: sections(
        [item('a', 'supportive'), item('b', 'caution'), item('c', 'mixed'), item('d', 'supportive', '', 'Locked one'), item('e', 'mixed', '', '')],
        [{ id: 'yogas300', label: '300 Yogas', intro: '', items: [item('y1', 'supportive', ''), item('y2', 'caution', ''), item('y3', 'supportive', '')] }],
      ),
    })
    expect(view.top.map(i => i.id)).toEqual(['a', 'b', 'c'])
    expect(view.locked).toEqual(['Locked one'])
    expect(view.tallies).toEqual([
      { id: 'yogas300', label: '300 Yogas', total: 3, tones: { supportive: 2, mixed: 0, caution: 1, neutral: 0 } },
    ])
  })

  it('Gold: adds the running dasha and skips empty sections', () => {
    const view = highlightsView({
      full: true,
      sections: sections(
        [item('a', 'supportive'), item('b', 'caution'), item('c', 'mixed'), item('d', 'mixed')],
        [
          { id: 'dasha', label: 'Dasha', intro: '', items: [item('dasha-upcoming', 'neutral'), item('dasha-now', 'mixed')] },
          { id: 'bharatiya', label: 'B', intro: '', items: [] },
        ],
      ),
    })
    expect(view.top.map(i => i.id)).toEqual(['a', 'b', 'c', 'dasha-now'])
    expect(view.locked).toEqual([])
    expect(view.tallies.map(s => s.id)).toEqual(['dasha'])
  })

  it('handles no reading yet', () => {
    expect(highlightsView(null)).toEqual({ top: [], locked: [], tallies: [] })
  })

  it('has a place in the card layout, right after Coming up', () => {
    expect(WORKSPACE_CARD_IDS.indexOf('highlights')).toBe(WORKSPACE_CARD_IDS.indexOf('comingUp') + 1)
    expect(WORKSPACE_CARD_IDS.indexOf('quickActions')).toBe(WORKSPACE_CARD_IDS.indexOf('highlights') + 1)
    // A layout saved before the card existed gets it in the same place.
    const saved = normaliseCardLayout({ order: WORKSPACE_CARD_IDS.filter(id => id !== 'highlights'), hidden: [] })
    expect(saved.order).toEqual([...WORKSPACE_CARD_IDS])
  })
})

describe('Jaimini snapshot', () => {
  const chart = {
    lagnas: { ascRashi: 5 },
    grahas: [{ id: 'Me', rashi: 9 }, { id: 'Ve', rashi: 8 }, { id: 'Sa', rashi: 10 }],
    karakas: { AK: 'Me', AmK: 'Ve', DK: 'Sa' },
    vargas: { D9: [{ id: 'Me', rashi: 3 }, { id: 'Ju', rashi: 3 }, { id: 'Ve', rashi: 1 }] },
    arudhas: { AL: 11, A12: 2 },
  } as unknown as ChartOutput

  it('lists karakas, Karakamsha, AL and UL with houses from the Lagna', () => {
    expect(jaiminiSnapshot(chart)).toEqual([
      { id: 'AK', graha: 'Me', rashi: 9, house: 5 },
      { id: 'AmK', graha: 'Ve', rashi: 8, house: 4 },
      { id: 'DK', graha: 'Sa', rashi: 10, house: 6 },
      { id: 'karakamsha', rashi: 3, house: 11, d9Planets: ['Me', 'Ju'] },
      { id: 'AL', rashi: 11, house: 7 },
      { id: 'UL', rashi: 2, house: 10 },
    ])
  })

  it('skips what the chart lacks', () => {
    expect(jaiminiSnapshot({ ...chart, vargas: {}, arudhas: undefined } as unknown as ChartOutput).map(r => r.id)).toEqual(['AK', 'AmK', 'DK'])
    expect(jaiminiSnapshot({ ...chart, lagnas: {} } as unknown as ChartOutput)).toEqual([])
  })
})

describe('Varshaphal snapshot', () => {
  it('guesses this year once the birthday has passed, else last year', () => {
    expect(guessReturnYear('1990-05-15', new Date('2026-12-19T00:00:00Z'))).toBe(2026)
    expect(guessReturnYear('1990-12-25', new Date('2026-12-19T00:00:00Z'))).toBe(2025)
    expect(guessReturnYear('1990-12-19', new Date('2026-12-19T00:00:00Z'))).toBe(2026)
  })

  it('reads the return moment as UTC', () => {
    const sr = { meta: { birthDate: '2026-05-15', birthTime: '04:12:30' } } as unknown as ChartOutput
    expect(returnMoment(sr)).toBe(Date.parse('2026-05-15T04:12:30Z'))
  })

  it('rates the Muntha house', () => {
    expect([1, 2, 3, 9, 10, 11].map(munthaTone)).toEqual(Array(6).fill('good'))
    expect(munthaTone(5)).toBe('mixed')
    expect([4, 6, 7, 8, 12].map(munthaTone)).toEqual(Array(5).fill('weak'))
  })

  it('summarises the year chart', () => {
    const sr = {
      meta: { birthDate: '2026-05-15', birthTime: '04:12:30' },
      lagnas: { ascRashi: 7 },
      grahas: [{ id: 'Ma', rashi: 10 }],
      varshaphal: {
        returnYear: 2026,
        completedAge: 36,
        munthaRashi: 1,
        tajikaYogas: [
          { name: 'Ikkabala', type: 'auspicious' },
          { name: 'Ithasala', type: 'auspicious' },
          { name: 'Ithasala', type: 'inauspicious' },
          { name: 'Ishrafa', type: 'inauspicious' },
        ],
      },
    } as unknown as ChartOutput
    expect(varshaphalSnapshot(sr, 5)).toEqual({
      returnYear: 2026,
      age: 36,
      startedAt: Date.parse('2026-05-15T04:12:30Z'),
      varshaLagna: 7,
      varshaLagnaFromNatal: 3,
      muntha: 1,
      munthaHouse: 7,
      munthaTone: 'weak',
      munthaLord: 'Ma',
      munthaLordHouse: 4,
      yearYoga: 'Ikkabala',
      supportive: 1,
      adverse: 2,
    })
  })

  it('needs the year data', () => {
    expect(varshaphalSnapshot({ lagnas: { ascRashi: 1 }, grahas: [] } as unknown as ChartOutput, 1)).toBeNull()
  })
})
