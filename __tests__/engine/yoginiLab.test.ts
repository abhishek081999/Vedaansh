// Yogini Dasha lab: phases, the yogini's nakshatra as lagna, event matching
// against Vimshottari, and Hindi with no English leaks.

import { beforeAll, describe, expect, it } from 'vitest'
import type { ChartOutput } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { EVENT_KINDS, buildYoginiLab, phaseForAge, phaseNakshatra, signAt } from '@/lib/engine/yoginiLab'
import { YOGINI_KB } from '@/lib/engine/yoginiLab/knowledge'

const NOW = new Date('2026-12-12T06:00:00Z')
let chart: ChartOutput

beforeAll(async () => {
  chart = await calculateChart({
    name: 'Test', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
    birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
  })
})

function collectStrings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach(v => collectStrings(v, out))
  else if (x && typeof x === 'object') Object.values(x).forEach(v => collectStrings(v, out))
  return out
}
const DEVANAGARI = /[ऀ-ॿ]/
const LATIN_WORD = /[A-Za-z]{4,}/
const ID_LIKE = /^[a-z_-]+$|^\d{4}-\d{2}-\d{2}(T|$)/

describe('yogini lab: the class method', () => {
  it('maps each yogini to nakshatras 8 apart, by phase', () => {
    const idx = (id: string) => YOGINI_KB.findIndex(y => y.id === id)
    // Ulka: Krittika → Purva Phalguni → Mula (1-based 3, 11, 19).
    expect([1, 2, 3].map(p => phaseNakshatra(idx('ulka'), p) + 1)).toEqual([3, 11, 19])
    // Dhanya phase 1 is Pushya; Pingala phase 2 is Swati; Sankata phase 1 is Mrigashira; Bhadrika phase 1 is Bharani.
    expect(phaseNakshatra(idx('dhanya'), 1) + 1).toBe(8)
    expect(phaseNakshatra(idx('pingala'), 2) + 1).toBe(15)
    expect(phaseNakshatra(idx('sankata'), 1) + 1).toBe(5)
    expect(phaseNakshatra(idx('bhadrika'), 1) + 1).toBe(2)
    expect([phaseForAge(0), phaseForAge(35.9), phaseForAge(36), phaseForAge(72.5)]).toEqual([1, 1, 2, 3])
  })

  it('moves through a two-sign nakshatra in proportion', () => {
    // Krittika: 3°20' in Aries (first quarter), 10° in Taurus.
    expect(signAt(2, 0.2)).toBe(1)
    expect(signAt(2, 0.3)).toBe(2)
    // Punarvasu: Gemini for the first three quarters, then Cancer.
    expect(signAt(6, 0.7)).toBe(3)
    expect(signAt(6, 0.8)).toBe(4)
  })

  it('builds the table, cards, timeline and the current moment', () => {
    const lab = buildYoginiLab(chart, { now: NOW })
    expect(lab.table).toHaveLength(27)
    expect(lab.table.filter(r => r.birth)).toHaveLength(1)
    expect(lab.table.find(r => r.no === 26)!.years).toBe(5)
    expect(lab.yoginis.map(y => y.years)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(lab.yoginis.find(y => y.id === 'siddha')!.rank).toBe(1)
    expect(lab.timeline.length).toBeGreaterThan(8)
    expect(lab.timeline.filter(r => r.current)).toHaveLength(1)
    for (const row of lab.timeline) expect(row.segments.length).toBeGreaterThan(0)
    expect(lab.now).not.toBeNull()
    expect(lab.now!.lagna.phase).toBe(2)
    expect(lab.now!.md.read.text).toMatch(/aspecting/)
    expect(lab.method.length).toBeGreaterThanOrEqual(9)
    expect(lab.rules.join(' ')).toMatch(/Svarbhanu/)
  })

  it('turns the chart per dasha: yogini → phase → its nakshatra → that sign as lagna', () => {
    const lab = buildYoginiLab(chart, { now: NOW })
    const segs = lab.timeline.flatMap(r => r.segments.map(sg => ({ y: r.yogini, ...sg })))
    // Bhramari under 36 → Ashwini (1) → Aries.
    const bh = segs.find(x => x.y === 'Bhramari' && x.phase === 1)!
    expect([bh.nakshatraNo, bh.rashi]).toEqual([1, 1])
    expect(bh.why).toMatch(/Bhramari \(Mars\), age under 36 → phase 1 → its nakshatra Ashwini \(no\. 1\) → Ashwini lies in Aries → Aries lagna/)
    // Ulka under 36 → Krittika, crossed from Aries into Taurus inside the dasha.
    const ulka = segs.filter(x => x.y === 'Ulka' && x.phase === 1)
    expect(ulka.map(x => x.rashi)).toEqual([1, 2])
    expect(ulka[1]!.why).toMatch(/spans Aries and Taurus/)
    // Ids are unique; exactly one stretch runs now; the phase changes at 36.
    expect(new Set(segs.map(x => x.id)).size).toBe(segs.length)
    expect(segs.filter(x => x.current)).toHaveLength(1)
    expect(segs.some(x => x.phase === 2)).toBe(true)
    for (const x of segs) expect(x.houses.length).toBeGreaterThan(0)
  })

  it('checks an event in both systems and gives a verdict', () => {
    for (const kind of EVENT_KINDS) {
      const lab = buildYoginiLab(chart, { now: NOW, event: { date: '2016-06-01', kind } })
      expect(lab.event).not.toBeNull()
      expect(['both', 'one', 'none']).toContain(lab.event!.verdict)
      expect(lab.event!.yogini.reasons.length).toBeGreaterThan(0)
      expect(lab.event!.vim).not.toBeNull()
    }
    const lab = buildYoginiLab(chart, { now: NOW, event: { date: '2016-06-01', kind: 'marriage' } })
    expect(lab.event!.age).toBeCloseTo(26, 0)
    expect(lab.event!.lagna.phase).toBe(1)
  })

  it('has no English leaks when lang=hi', () => {
    const hi = buildYoginiLab(chart, { lang: 'hi', now: NOW, event: { date: '2016-06-01', kind: 'foreign' } })
    const all = collectStrings(hi)
    const leaks = [
      ...all.filter(s => !ID_LIKE.test(s)).filter(s => LATIN_WORD.test(s) && !DEVANAGARI.test(s)),
      ...all.filter(s => DEVANAGARI.test(s) && LATIN_WORD.test(s)),
    ]
    expect([...new Set(leaks)], `English leaks:\n${[...new Set(leaks)].join('\n')}`).toEqual([])
  })
})
