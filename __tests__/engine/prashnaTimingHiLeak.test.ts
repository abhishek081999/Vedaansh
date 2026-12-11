// __tests__/engine/prashnaTimingHiLeak.test.ts
// Timing of events (prashna ch. 16), checked against the chapter's worked
// example, its reduced dasha table and Illustrations No. 1–3. Pure data only.

import { describe, expect, it } from 'vitest'
import { readTiming, reducedDasha, spanText, tableOne, tableTwo, timingSections, type TimingChart } from '@/lib/engine/prashnaTiming'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60
const AT = Date.UTC(1996, 9, 15, 14, 0)

// No. 1: 7:30 PM, 15 Oct 1996. Pisces 23°20′; a patient. Lagna lord Jupiter and 7th lord Mercury both at 16°41′.
const one: TimingChart = {
  ascRashi: 12, ascDegree: 330 + m(23, 20), karyaHouse: 7, atMs: AT,
  grahas: [
    g('Su', 6, m(28, 40)), g('Mo', 8, m(5, 1), { dignity: 'debilitated' }), g('Ma', 4, m(27, 49), { dignity: 'debilitated' }), g('Me', 6, m(16, 41), { dignity: 'exalted' }),
    g('Ju', 9, m(16, 41), { dignity: 'own' }), g('Ve', 5, m(19, 34)), g('Sa', 12, m(8, 44), { isRetro: true }), g('Ra', 6, m(14, 10)), g('Ke', 12, m(14, 10)),
  ],
}
// No. 2: 7:55 PM, 31 May 1996. Sagittarius 0°53′; heart ailment taken ill about 20 days earlier.
const two: TimingChart = {
  ascRashi: 9, ascDegree: 240 + m(0, 53),
  grahas: [
    g('Su', 2, m(16, 36)), g('Mo', 7, m(29, 24)), g('Ma', 1, m(27, 32), { dignity: 'own' }), g('Me', 1, m(26, 23)),
    g('Ju', 9, m(22, 43), { dignity: 'own' }), g('Ve', 3, m(1, 55)), g('Sa', 12, m(11, 40)), g('Ra', 6, m(22, 4)), g('Ke', 12, m(22, 4)),
  ],
}
// No. 3: 12:37 PM, 10 Oct 1996. Sagittarius 15°18′; is the missing son alive (karyesh: 8th lord Moon). He ran away ~11 years earlier.
const three: TimingChart = {
  ascRashi: 9, ascDegree: 240 + m(15, 18), karyaHouse: 8,
  grahas: [
    g('Su', 6, m(23, 27)), g('Mo', 5, m(26, 59)), g('Ma', 4, m(24, 44), { dignity: 'debilitated' }), g('Me', 6, m(7, 59)),
    g('Ju', 9, m(16, 4), { dignity: 'own' }), g('Ve', 5, m(13, 21)), g('Sa', 12, m(9, 5), { isRetro: true }), g('Ra', 6, m(14, 19)), g('Ke', 12, m(14, 19)),
  ],
}
// The chapter's two-planet example: Aries Lagna, Mars 17° in the 10th, Saturn 20° in the 8th; a profession query (10th).
const example: TimingChart = {
  ascRashi: 1, ascDegree: 10, karyaHouse: 10,
  grahas: [g('Ma', 10, 17, { dignity: 'exalted' }), g('Sa', 8, 20)],
}

describe('tables', () => {
  it('Table I', () => {
    expect(tableOne(10, 10)).toBe('D')
    expect(tableOne(8, 8)).toBe('M')
    expect(tableOne(9, 5)).toBe('Y')
    expect(tableOne(3, 3)).toBe('X')
  })
  it('Table II, with a fixed Lagna longer than a dual one', () => {
    expect(tableTwo('D', 'D', 'movable')).toBe('now')
    expect(tableTwo('M', 'D', 'movable')).toBe('W')
    expect(tableTwo('M', 'M', 'dual')).toBe('M')
    expect(tableTwo('Y', 'M', 'dual')).toBe('Y')
    expect(tableTwo('Y', 'M', 'fixed')).toBe('indefinite')
    expect(tableTwo('Y', 'Y', 'fixed')).toBe('status-quo')
    expect(tableTwo('W', 'Y', 'fixed')).toBe('inordinate')
  })
})

describe('reduced Vimshottari dasha', () => {
  const d = reducedDasha(140) // Leo 20°: half of Purva Phalguni (Venus)
  it('the book\'s example: 30 days of Venus first', () => {
    expect(d[0].maha).toBe('Ve')
    const ve = d.filter(p => p.maha === 'Ve' && p.startDay < 100).reduce((s, p) => s + p.endDay - p.startDay, 0)
    expect(ve).toBeCloseTo(30, 5)
  })
  it('covers 360 days, the elapsed part of Venus at the end', () => {
    expect(d.reduce((s, p) => s + p.endDay - p.startDay, 0)).toBeCloseTo(360, 5)
    expect(d[d.length - 1].maha).toBe('Ve')
    expect(d[d.length - 1].endDay).toBeCloseTo(360, 5)
  })
  it('sub-periods match the book\'s table', () => {
    const k = reducedDasha(0.0001)
    expect(k[0].endDay - k[0].startDay).toBeCloseTo(21 * 7 / 120, 2)
    const vj = d.find(p => p.maha === 'Ve' && p.antar === 'Ju')!
    expect(vj.endDay - vj.startDay).toBeCloseTo(8, 5) // Venus–Jupiter 8 d
    const vr = d.filter(p => p.maha === 'Ve' && p.antar === 'Ra') // straddles the query: split
    expect(vr.reduce((s, p) => s + p.endDay - p.startDay, 0)).toBeCloseTo(9, 5)
  })
})

describe('the chapter\'s two-planet example', () => {
  const r = readTiming(example)
  it('Mars (days) and Saturn (months), 3° apart, movable Lagna: about 3 weeks ahead', () => {
    const t = r.tajik.find(x => x.role === 'lagna-lord')!
    expect(t.b).toBe('Sa')
    expect([t.unitA, t.unitB].sort()).toEqual(['D', 'M'])
    expect(t.result).toBe('W')
    expect(t.when).toBe('future')
    expect(t.days).toBeCloseTo(21, 0)
  })
})

describe('Illustration 1: the patient', () => {
  const r = readTiming(one)
  it('Lagna lord Jupiter and 7th lord Mercury at the same degree: now', () => {
    const t = r.tajik.find(x => x.role === 'lagna-lord')!
    expect(t.b).toBe('Me')
    expect(t.kind).toBe('purna')
    expect(t.when).toBe('present')
    expect(t.result).toBe('M')
    expect(t.days).toBe(0)
  })
  it('the Moon crossed the 6th lord Sun about two days before the query', () => {
    const w = r.windows.find(x => x.id === 'mo-6l-past')!
    expect(w.days!).toBeLessThan(-1)
    expect(w.days!).toBeGreaterThan(-4)
  })
  it('gives dates when the query moment is known', () => {
    expect(r.windows.some(w => w.dateMs != null)).toBe(true)
    expect(r.dasha[0].startMs).toBe(AT)
  })
})

describe('Illustration 1: what the chapter reads besides the Tajik timing', () => {
  const r = readTiming(one)
  const ids = r.groups.find(x => x.id === 'patient')!.items.map(i => i.id)
  it('flags the grave indicators the chapter lists for this chart', () => {
    for (const id of ['d-ll-node', 'd-mo-12l', 'd-ll-4-7l', 'd-sa-retro', 'd-retro-kendra-mo']) expect(ids, id).toContain(id)
    expect(ids).toContain('counsel')
  })
  it('the reduced dasha of Saturn runs at the query', () => {
    expect(r.dasha.find(p => p.startDay <= 0 && p.endDay > 0)!.maha).toBe('Sa')
  })
})

describe('Tajik alternatives', () => {
  it('the book example also reads 3 days or 3 months from Table I alone', () => {
    const r = readTiming(example)
    const alt = r.groups.find(x => x.id === 'tajik')!.items.find(i => i.id === 'lagna-lord-alt-0')!
    expect(alt.text).toContain('3 days')
    expect(alt.text).toContain('3 months')
  })
  it('Illustration 3 flags no retrograde tripling (Moon and Jupiter are direct)', () => {
    expect(readTiming(three).tajik.find(x => x.role === 'karyesh')!.retro).toBe(false)
  })
})

describe('Illustration 2: heart ailment', () => {
  const r = readTiming(two)
  it('Jupiter separating from a node by 0°39′, months + months, dual Lagna: about 20 days ago', () => {
    const t = r.tajik.find(x => x.role === 'lagna-lord')!
    expect(['Ke', 'Ra']).toContain(t.b)
    expect(t.kind).toBe('ishraf')
    expect(t.result).toBe('M')
    expect(t.days!).toBeCloseTo(-19.5, 0)
  })
})

describe('Illustration 3: the missing boy', () => {
  const r = readTiming(three)
  it('karyesh is the 8th lord Moon', () => {
    expect(r.karyesh).toBe('Mo')
  })
  it('Moon (years) separating from Jupiter (months) by 10°55′, dual Lagna: about 10 years 11 months ago', () => {
    const t = r.tajik.find(x => x.role === 'karyesh')!
    expect(t.b).toBe('Ju')
    expect(t.kind).toBe('ishraf')
    expect(t.result).toBe('Y')
    expect(spanText(t.days!)).toBe('10 years 11 months')
  })
})

describe('reference: sub-period table matches the book', () => {
  const rows = timingSections().find(x => x.id === 'dasha-table')!.rows!
  it('Ketu, Venus, Jupiter and Saturn rows', () => {
    expect(rows[0].text).toContain('Ketu 1d 05h')
    expect(rows[0].text).toContain('Venus 3d 12h')
    expect(rows[1].text).toContain('Venus 10d 00h')
    expect(rows.find(r => r.term.startsWith('Jupiter'))!.text).toContain('Jupiter 6d 10h')
    expect(rows.find(r => r.term.startsWith('Saturn'))!.text).toContain('Saturn 9d 01h')
    expect(rows.find(r => r.term.startsWith('Rahu'))!.text).toContain('Rahu 8d 02h')
  })
})

describe('combinations', () => {
  it('Jupiter in the Lagna: immediate gain of money', () => {
    const r = readTiming(three)
    expect(r.groups.find(x => x.id === 'money')!.items.some(i => i.id === 'ju-1')).toBe(true)
  })
  it('dual Lagna: a lost article after a long time', () => {
    expect(readTiming(two).groups.find(x => x.id === 'lost')!.items.some(i => i.id === 'dual')).toBe(true)
  })
})

describe('Hindi', () => {
  const all = [one, two, three, example, { ...one, mandiLon: 200 }]
  it('has no Latin words in any reading or reference text', () => {
    for (const c of all) {
      const r = readTiming(c, 'hi')
      for (const gr of r.groups) {
        expect(gr.title).not.toMatch(LATIN_WORD)
        for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
      }
      for (const w of r.windows) expect(w.text, w.id).not.toMatch(LATIN_WORD)
    }
    for (const s of timingSections('hi')) {
      expect(s.title).not.toMatch(LATIN_WORD)
      for (const r of s.rows ?? []) { expect(r.term).not.toMatch(LATIN_WORD); expect(r.text).not.toMatch(LATIN_WORD) }
      for (const p of s.points ?? []) expect(p).not.toMatch(LATIN_WORD)
    }
  })
  it('en and hi readings have the same items', () => {
    for (const c of all) {
      expect(readTiming(c, 'hi').groups.map(g => g.items.map(i => i.id))).toEqual(readTiming(c).groups.map(g => g.items.map(i => i.id)))
      expect(readTiming(c, 'hi').windows.map(w => w.id)).toEqual(readTiming(c).windows.map(w => w.id))
    }
    expect(timingSections('hi').map(s => s.id)).toEqual(timingSections('en').map(s => s.id))
  })
})
