// ─────────────────────────────────────────────────────────────
//  __tests__/engine/nadiGocharTriggers.test.ts
//  Bhrigu Nadi gochar triggers: relations, windows, promise, Hindi.
// ─────────────────────────────────────────────────────────────

import { describe, expect, it } from 'vitest'
import { analyzeNadiGocharTriggers, nadiRelation, type NadiGocharInput } from '@/lib/engine/nadiGocharTriggers'
import type { Rashi } from '@/types/astrology'

const r = (n: number) => n as Rashi

// Libra lagna sample used while building the engine.
const input: NadiGocharInput = {
  ascRashi: r(7),
  natal: {
    Su: { rashi: r(6), d9: r(2), d6: r(10) },
    Mo: { rashi: r(11), d9: r(5), d6: r(3) },
    Ma: { rashi: r(10), d9: r(8), d6: r(6) },
    Me: { rashi: r(6), d9: r(3), d6: r(1) },
    Ju: { rashi: r(3), d9: r(11), d6: r(9) },
    Ve: { rashi: r(5), d9: r(9), d6: r(4) },
    Sa: { rashi: r(2), d9: r(6), d6: r(10) },
    Ra: { rashi: r(12), d9: r(4), d6: r(8) },
    Ke: { rashi: r(6), d9: r(10), d6: r(2) },
  },
  asOf: new Date('2026-06-15T12:00:00Z'),
}

describe('nadiRelation', () => {
  it('counts trines and the 7th from the transiting planet', () => {
    expect(nadiRelation(r(1), 'Ju', r(1))).toBe('conjunction')
    expect(nadiRelation(r(1), 'Ju', r(5))).toBe('trine')
    expect(nadiRelation(r(1), 'Ju', r(9))).toBe('trine')
    expect(nadiRelation(r(1), 'Ju', r(7))).toBe('opposition')
    expect(nadiRelation(r(1), 'Ju', r(3))).toBeNull()
  })

  it('adds Saturn 3rd/10th and Rahu 2nd (12th counted forward)', () => {
    expect(nadiRelation(r(1), 'Sa', r(3))).toBe('third')
    expect(nadiRelation(r(1), 'Sa', r(10))).toBe('tenth')
    expect(nadiRelation(r(1), 'Ra', r(12))).toBe('second')
    expect(nadiRelation(r(1), 'Ma', r(10))).toBeNull()
  })
})

describe('analyzeNadiGocharTriggers', () => {
  const report = analyzeNadiGocharTriggers(input)

  it('returns all five rules and ordered, in-range windows', () => {
    expect(report.rules.map(x => x.id)).toEqual(['sa-su', 'ra-sa', 'ke-sa', 'sa-ma', 'node-return'])
    expect(report.windows.length).toBeGreaterThan(10)
    for (const w of report.windows) {
      expect(w.startIso <= w.endIso).toBe(true)
      expect(w.intensity).toBeGreaterThanOrEqual(1)
      expect(w.intensity).toBeLessThanOrEqual(5)
      expect(w.endIso >= report.windowStartIso).toBe(true)
      expect(w.startIso <= report.windowEndIso).toBe(true)
    }
  })

  it('marks status relative to asOf', () => {
    const asOf = report.asOfIso
    for (const w of report.windows) {
      if (w.status === 'past') expect(w.endIso < asOf).toBe(true)
      if (w.status === 'upcoming') expect(w.startIso > asOf).toBe(true)
      if (w.status === 'current') expect(w.startIso <= asOf && w.endIso >= asOf).toBe(true)
    }
  })

  it('finds Saturn opposing natal Sun from Pisces with a retrograde re-entry', () => {
    const saSu = report.windows.filter(w => w.ruleId === 'sa-su' && w.relation === 'opposition')
    expect(saSu.length).toBeGreaterThan(0)
    expect(saSu.every(w => w.transitSign === 12)).toBe(true)
    expect(saSu.some(w => w.retroReturn)).toBe(true)
  })

  it('reaches Saturn conjoining natal Sun (Virgo, 2009–12) with an 18-year lookback', () => {
    const deep = analyzeNadiGocharTriggers({ ...input, backYears: 18 })
    const conj = deep.windows.filter(w => w.ruleId === 'sa-su' && w.relation === 'conjunction')
    expect(conj.length).toBeGreaterThan(0)
    expect(conj.every(w => w.transitSign === 6 && w.status === 'past')).toBe(true)
  })

  it('derives Ketu windows opposite Rahu', () => {
    const ke = report.windows.filter(w => w.transit === 'Ke')
    expect(ke.length).toBeGreaterThan(0)
    for (const w of ke) {
      const rahu = report.windows.find(x => x.transit === 'Ra' && x.startIso === w.startIso)
      if (rahu) expect(((rahu.transitSign + 5) % 12) + 1).toBe(w.transitSign)
    }
  })

  it('grades the natal promise from D1/D9/D6', () => {
    for (const rule of report.rules) {
      expect(['strong', 'present', 'weak']).toContain(rule.promise)
      if (rule.promise === 'strong') expect(rule.promiseVargas.length).toBeGreaterThanOrEqual(2)
      if (rule.promise === 'weak') expect(rule.promiseVargas.length).toBe(0)
    }
    expect(report.rules.find(x => x.id === 'node-return')!.promise).toBe('present')
  })

  it('respects backYears / aheadYears bounds', () => {
    const narrow = analyzeNadiGocharTriggers({ ...input, backYears: 0, aheadYears: 1 })
    expect(narrow.windowStartIso).toBe(narrow.asOfIso)
    expect(narrow.windows.every(w => w.status !== 'past')).toBe(true)
  })
})

describe('Nadi gochar triggers in Hindi', () => {
  it('has no English sentences in user-facing text', () => {
    const hi = analyzeNadiGocharTriggers({ ...input, lang: 'hi' })
    const texts = [
      hi.summary,
      ...hi.rules.flatMap(x => [x.title, x.method, x.promiseLabel, ...x.themes]),
      ...hi.windows.flatMap(w => [w.title, w.detail, w.relationLabel, w.transitSignName]),
    ]
    const leaks = texts.filter(t => (t.match(/[A-Za-z]{3,}/g) ?? []).filter(w => !/^D\d+$/.test(w)).length >= 2)
    expect(leaks).toEqual([])
    expect(hi.windows.map(w => w.id)).toEqual(analyzeNadiGocharTriggers(input).windows.map(w => w.id))
  })
})

describe('Nadi window predictions', () => {
  const report = analyzeNadiGocharTriggers({ ...input, backYears: 18 })

  it('gives every window a headline, reading lines and advice', () => {
    for (const w of report.windows) {
      expect(w.prediction.headline.length).toBeGreaterThan(10)
      expect(w.prediction.lines.length).toBeGreaterThanOrEqual(2)
      expect(w.prediction.advice.length).toBeGreaterThan(10)
      expect(['likely', 'possible', 'unlikely']).toContain(w.prediction.likelihood)
      expect(w.prediction.lines.join(' ')).not.toMatch(/\{\w+\}|undefined/)
    }
  })

  it('names the natal target house in the headline for planet rules', () => {
    // Natal Sun in Virgo from Libra lagna = 12th house.
    const saSu = report.windows.find(w => w.ruleId === 'sa-su')!
    expect(saSu.prediction.headline).toContain('expenses, foreign places, hospitals and rest')
  })

  it('points a first pass at its later retrograde return, and marks the return itself', () => {
    const retro = report.windows.find(w => w.ruleId === 'sa-su' && w.retroReturn)!
    expect(retro.prediction.lines.some(l => l.startsWith('This is the retrograde return'))).toBe(true)
    const first = report.windows.find(
      w => w.ruleId === 'sa-su' && !w.retroReturn && w.transitSign === retro.transitSign && w.startIso < retro.startIso,
    )
    if (first) expect(first.prediction.lines.some(l => l.includes(retro.startIso))).toBe(true)
  })

  it('keeps the Hindi readings in Devanagari', () => {
    const hi = analyzeNadiGocharTriggers({ ...input, backYears: 18, lang: 'hi' })
    const texts = hi.windows.flatMap(w => [w.prediction.headline, w.prediction.likelihoodLabel, w.prediction.advice, ...w.prediction.lines])
    const leaks = texts.filter(t => (t.match(/[A-Za-z]{3,}/g) ?? []).filter(x => !/^D\d+$/.test(x)).length >= 2)
    expect(leaks).toEqual([])
    expect(hi.windows.map(w => w.prediction.likelihood)).toEqual(report.windows.map(w => w.prediction.likelihood))
  })
})
