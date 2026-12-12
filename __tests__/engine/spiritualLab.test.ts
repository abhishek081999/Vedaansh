// Spiritual lab (Adhyatma Jyotish): the four-trikona yantra, the planetary
// ladder, Moon / Ketu / Rahu readings, the class rules as checks, dasha
// themes, Sade Sati, the second cycle, the notes library, and Hindi with no
// English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { buildSpiritualLab, spiritualLabView } from '@/lib/engine/spiritualLab'
import { CASES, KETU_SIGN, LADDER, MOON_QUESTION, NOTES, TRIKONA, TRIKONA_ORDER } from '@/lib/engine/spiritualLab/knowledge'
import { LIBRARY_NOTES } from '@/lib/engine/spiritualLab/notesLibrary'

const NOW = new Date('2026-12-12T06:00:00Z')
let male: ChartOutput
let female: ChartOutput

beforeAll(async () => {
  male = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  }, 'platinum')
  female = await calculateChart({
    name: 'Test F', birthDate: '1985-11-02', birthTime: '23:10', utcDate: '1985-11-02', utcTime: '17:40:00',
    birthPlace: 'Mumbai', latitude: 19.07, longitude: 72.88, timezone: 'Asia/Kolkata', gender: 'female',
  }, 'platinum')
})

function collectStrings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach(v => collectStrings(v, out))
  else if (x && typeof x === 'object') Object.values(x).forEach(v => collectStrings(v, out))
  return out
}
const LATIN_WORD = /[A-Za-z]{4,}/
const ID_LIKE = /^[a-z0-9_-]+$|^\d{4}-\d{2}-\d{2}(T|$)/

describe('spiritual lab: tables', () => {
  it('the four trikonas cover all twelve houses once', () => {
    const all = TRIKONA_ORDER.flatMap(id => TRIKONA[id].houses).sort((a, b) => a - b)
    expect(all).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
  it('the ladder runs lagna → Rahu in class order', () => {
    expect(LADDER.map(s => s.id)).toEqual(['La', 'Su', 'Mo', 'Ke', 'Sa', 'Me', 'Ju', 'Ve', 'Ma', 'Ra'])
  })
  it('every sign has a Moon question and a Ketu reading', () => {
    for (let s = 1; s <= 12; s++) { expect(MOON_QUESTION[s]).toBeTruthy(); expect(KETU_SIGN[s]).toBeTruthy() }
  })
  it('cases are anonymised', () => {
    for (const c of CASES) expect(`${c.title.en} ${c.text.en}`).not.toMatch(/Gandhi|Vivekananda|Prashant|Sanjay|Mahatma/i)
  })
})

describe('spiritual lab: reading', () => {
  for (const who of ['male', 'female'] as const) {
    it(`builds a full lab (${who})`, () => {
      const chart = who === 'male' ? male : female
      const lab = buildSpiritualLab(chart, { now: NOW })
      expect(lab.yantra.trikonas).toHaveLength(4)
      expect(lab.yantra.trikonas.flatMap(t => t.houses)).toHaveLength(12)
      const placed = lab.yantra.trikonas.reduce((n, t) => n + t.count, 0)
      expect(placed).toBe(9)
      expect(lab.ladder).toHaveLength(10)
      expect(lab.moon.question.length).toBeGreaterThan(5)
      expect(['clear', 'mixed', 'clouded']).toContain(lab.moon.sky)
      expect(lab.rahu.questions).toHaveLength(3)
      expect(lab.ishta.picks.map(p => p.from)).toEqual([5, 9])
      expect(lab.timeline.filter(r => r.current)).toHaveLength(1)
      expect(lab.moment.periods.length).toBeGreaterThanOrEqual(2)
      expect(lab.revisit.map(r => r.id)).toEqual(['Ra', 'Sa', 'Ke'])
      expect(lab.overview.headline.length).toBeGreaterThanOrEqual(5)
      // Saturn and Jupiter return to their birth signs near sixty.
      expect(lab.secondCycle.saturnAge).toBeGreaterThan(54)
      expect(lab.secondCycle.saturnAge).toBeLessThan(63)
      expect(lab.secondCycle.jupiterAge).toBeGreaterThan(57)
      expect(lab.secondCycle.jupiterAge).toBeLessThan(62)
    })
  }

  it('reads the Moon question for the natal Moon sign', () => {
    const lab = buildSpiritualLab(male, { now: NOW })
    const sign = male.grahas.find(g => g.id === 'Mo')!.rashi
    expect(lab.moon.question).toBe(MOON_QUESTION[sign]!.en)
  })

  it('finds Sade Sati windows roughly every thirty years', () => {
    const lab = buildSpiritualLab(male, { now: NOW })
    const w = lab.moment.sadeSati.windows
    expect(w.length).toBeGreaterThanOrEqual(2)
    // The first window can start at birth (cut short), so compare the last two.
    const gap = (new Date(w.at(-1)!.start).getTime() - new Date(w.at(-2)!.start).getTime()) / (365.25 * 86_400_000)
    expect(gap).toBeGreaterThan(25)
    expect(gap).toBeLessThan(33)
  })

  it('asOf moves the running period', () => {
    const a = buildSpiritualLab(male, { now: NOW, asOf: new Date('2000-01-01') })
    const b = buildSpiritualLab(male, { now: NOW })
    expect(a.asOf).toBe('2000-01-01')
    expect(a.timeline.find(r => r.current)?.start).not.toBe(b.timeline.find(r => r.current)?.start)
  })

  it('view carries D1, D9, D20 and a three-level dasha tree', () => {
    const v = spiritualLabView(male, NOW)
    expect(v.charts.map(c => c.id)).toEqual(['D1', 'D9', 'D20'])
    expect(v.vimshottari[0]?.children?.[0]?.children?.[0]?.children ?? []).toEqual([])
    expect(v.currentMd).toBeTruthy()
  })
})

describe('spiritual lab: class-rule checks', () => {
  it('flags a Rahu birth dasha exactly when the native was born in one', () => {
    for (const c of [male, female]) {
      const at = new Date((c.meta.julianDay - 2440587.5) * 86_400_000)
      const md = (c.dashas?.vimshottari ?? []).find(n => new Date(n.start) <= at && at < new Date(n.end))
      const ids = buildSpiritualLab(c, { now: NOW }).checks.map(x => x.id)
      expect(ids.includes('born-rahu')).toBe(md?.lord === 'Ra')
    }
  })
  it('never calls Mars alone when it joins another planet', () => {
    for (const c of [male, female]) {
      const lab = buildSpiritualLab(c, { now: NOW })
      const ids = lab.checks.map(x => x.id)
      if (ids.some(id => ['mars-venus', 'mars-ketu', 'mercury-mars'].includes(id))) expect(ids).not.toContain('mars-alone')
      expect(new Set(ids).size).toBe(ids.length)
    }
  })
})

describe('spiritual lab: notes library', () => {
  it('places every NOTES set exactly once', () => {
    const placed = Object.values(LIBRARY_NOTES).flat()
    expect([...placed].sort()).toEqual(NOTES.map(n => n.id).sort())
  })
  it('keeps the bhakti and stotra notes in the divine section', () => {
    const divine = buildSpiritualLab(male, { now: NOW }).library.find(s => s.id === 'divine')
    const titles = divine?.blocks.map(b => ('title' in b ? b.title : '')) ?? []
    expect(titles).toContain('Bhakti, stotra and Shiva')
  })
  it('has unique section ids and well-formed tables', () => {
    const lib = buildSpiritualLab(male, { now: NOW }).library
    expect(new Set(lib.map(s => s.id)).size).toBe(lib.length)
    for (const { blocks } of lib) {
      for (const b of blocks) if (b.kind === 'table') for (const r of b.rows) expect(r).toHaveLength(b.head.length)
    }
  })
})

describe('spiritual lab: Hindi', () => {
  for (const who of ['male', 'female'] as const) {
    it(`has no English words in Hindi output (${who})`, () => {
      const lab = buildSpiritualLab(who === 'male' ? male : female, { lang: 'hi', now: NOW })
      const leaks = collectStrings(lab).filter(s => LATIN_WORD.test(s) && !ID_LIKE.test(s))
      expect(leaks).toEqual([])
    })
  }
})
