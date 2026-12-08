import { describe, expect, it } from 'vitest'
import { BSP_RULES, buildBspReport, bspRunningYear, type BspPlacement } from '@/lib/engine/nadi/bsp'

// Example chart from "All BSP Techniques on One Chart" (Saptarishis):
// 9 Feb 1948, Virgo lagna. Sun & Moon Cp, Mars (R) Le, Mercury Aq, Jupiter Sc,
// Venus Pi, Saturn (R) Cn, Rahu Ar, Ketu Li.
const GRAHAS: BspPlacement[] = [
  { id: 'Su', rashi: 10, charaKaraka: 'AmK' },
  { id: 'Mo', rashi: 10, charaKaraka: 'MK' },
  { id: 'Ma', rashi: 5, isRetro: true, charaKaraka: 'GK' },
  { id: 'Me', rashi: 11, charaKaraka: 'PK' },
  { id: 'Ju', rashi: 8, charaKaraka: 'AK' },
  { id: 'Ve', rashi: 12, dignity: 'exalted', charaKaraka: 'DK' },
  { id: 'Sa', rashi: 4, isRetro: true, charaKaraka: 'BK' },
  { id: 'Ra', rashi: 1 },
  { id: 'Ke', rashi: 7 },
]

const report = (lang: 'en' | 'hi' = 'en') =>
  buildBspReport({
    ascRashi: 6,
    grahas: GRAHAS,
    arudhas: { A6: 3, A3: 11, A2: 10, A9: 5 },
    birthDate: '1948-02-09',
    now: new Date(Date.UTC(2013, 5, 1)),
    lang,
  })

function full(year: number, planet: string): number[] {
  const y = report().years.find((x) => x.year === year)!
  return y.activations.filter((a) => a.planet === planet && a.weight === 'full').map((a) => a.house)
}

describe('Bhrigu Saral Paddhati', () => {
  it('holds every row of the article table', () => {
    expect(BSP_RULES).toHaveLength(27)
    expect(new Set(BSP_RULES.map((r) => r.id)).size).toBe(BSP_RULES.length)
  })

  it('reproduces every house the article reads on its example chart', () => {
    expect(full(10, 'Su')).toEqual([10])
    expect(full(18, 'Mo')).toEqual([5])
    expect(full(20, 'Sa')).toEqual([1])
    expect(full(22, 'Ju')).toEqual([11])
    expect(full(22, 'Ra')).toEqual([12])
    expect(full(24, 'Ke')).toEqual([1])
    expect(full(24, 'Sa')).toEqual([2])
    expect(full(24, 'Me')).toEqual([3])
    expect(full(25, 'Su')).toEqual([5])
    expect(full(27, 'Ma')).toEqual([9])
    expect(full(28, 'Sa')).toEqual([4])
    expect(full(28, 'Me')).toEqual([10])
    expect(full(30, 'Ra')).toEqual([8])
    expect(full(32, 'Ju')).toEqual([7])
    expect(full(32, 'Ma')).toEqual([3])
    expect(full(36, 'Ma')).toEqual([7])
    expect(full(37, 'Ra')).toEqual([8, 4])
    expect(full(38, 'Ra')).toEqual([1])
    expect(full(40, 'Ju')).toEqual([11, 3])
    expect(full(40, 'Me')).toEqual([12])
    expect(full(48, 'Sa')).toEqual([2])
    expect(full(66, 'Sa')).toEqual([11])
  })

  it('marks partial and optional shares', () => {
    const y35 = report().years.find((y) => y.year === 35)!
    expect(y35.activations.find((a) => a.weight === 'quarter')?.house).toBe(7)
    const y32 = report().years.find((y) => y.year === 32)!
    expect(y32.activations.filter((a) => a.planet === 'Ju' && a.weight === 'sometimes').map((a) => a.house)).toEqual([3, 9])
  })

  it('dates year N from birthday N-1 to birthday N', () => {
    const y10 = report().years.find((y) => y.year === 10)!
    expect(y10.start).toBe('1957-02-09')
    expect(y10.end).toBe('1958-02-09')
    expect(bspRunningYear('1948-02-09', new Date(Date.UTC(2013, 1, 8)))).toBe(65)
    expect(bspRunningYear('1948-02-09', new Date(Date.UTC(2013, 1, 9)))).toBe(66)
  })

  it('finds the running year, key years and house reads', () => {
    const r = report()
    expect(r.currentYear).toBe(66)
    expect(r.current?.year).toBe(66)
    expect(r.next?.year).toBe(69)
    expect(r.keyYears).toEqual([22, 24, 28, 32, 37, 40])
    const a6 = r.years.find((y) => y.year === 10)!.activations[0]!
    expect(a6.lordOf).toEqual([12])
    expect(a6.karaka).toBe('Amatyakaraka')
    const sat51 = r.years.find((y) => y.year === 51)!.activations[0]!
    expect(sat51.retro).toBe(true)
    expect(sat51.lines.some((l) => l.includes('retrograde'))).toBe(true)
    expect(r.houses).toHaveLength(12)
    expect(r.houses[0]!.hits.length).toBeGreaterThan(0)
  })

  it('writes Hindi without English leaks', () => {
    const r = report('hi')
    for (const y of r.years) {
      expect(y.summary).not.toMatch(/[A-Za-z]{4,}/)
      for (const a of y.activations) {
        expect(a.headline).not.toMatch(/\b(implements|house|lord)\b/)
        for (const line of a.lines) expect(line).not.toMatch(/\b(retrograde|aspected|sits|natal)\b/)
      }
    }
  })
})

describe('BSP aspect list', () => {
  it('never lists the implementing planet as aspecting its own target', () => {
    const r = buildBspReport({ ascRashi: 6, grahas: GRAHAS, birthDate: '1948-02-09', now: new Date(Date.UTC(2013, 5, 1)) })
    for (const y of r.years) for (const a of y.activations) expect(a.aspectedBy).not.toContain(a.planet)
  })
})

import { buildBspPrediction, bspSunSign, flattenBspDashas } from '@/lib/engine/nadi/bspPredict'

const predict = (extra: Partial<Parameters<typeof buildBspPrediction>[0]> = {}) =>
  buildBspPrediction({
    ascRashi: 6,
    grahas: GRAHAS,
    arudhas: { A6: 3, A3: 11, A2: 10, A9: 5, A7: 9 },
    birthDate: '1948-02-09',
    now: new Date(Date.UTC(2013, 5, 1)),
    ...extra,
  })

describe('BSP confidence', () => {
  it('marks dasha, transit and ashtakavarga unknown when not supplied', () => {
    const y = predict().years.find((x) => x.year === 32)!
    const status = Object.fromEntries(y.confidence.factors.map((f) => [f.id, f.status]))
    expect(status).toMatchObject({ dasha: 'unknown', transit: 'unknown', ashtakavarga: 'unknown', cluster: 'yes' })
    expect(y.confidence.checked).toBe(2)
  })

  it('agrees on BCP when the Bhrigu Chakra house matches (year 28 opens the 4th)', () => {
    const y = predict().years.find((x) => x.year === 28)!
    expect(y.confidence.factors.find((f) => f.id === 'bcp')?.status).toBe('yes')
  })

  it('reads a dasha lord tied to the activated house', () => {
    // Year 32 (Feb 1979 – Feb 1980): Jupiter activates the 7th; a Venus period (in the 7th) agrees.
    const dashas = flattenBspDashas([
      { lord: 'Ve', level: 1, start: '1970-01-01', end: '1990-01-01', children: [{ lord: 'Ve', level: 2, start: '1978-06-01', end: '1981-01-01' }] },
    ])
    const y = predict({ dashas }).years.find((x) => x.year === 32)!
    expect(y.confidence.factors.find((f) => f.id === 'dasha')?.status).toBe('yes')
    const y20 = predict({ dashas }).years.find((x) => x.year === 20)!
    expect(y20.confidence.factors.find((f) => f.id === 'dasha')?.status).toBe('no')
  })

  it('reads Jupiter or Saturn transit over or aspecting the activated sign', () => {
    // Year 32 activates Pisces (7th). Jupiter in Cancer aspects Pisces by its 9th.
    const transits = [{ id: 'Ju', rashi: 4 as const, start: '1979-01-01', end: '1979-09-01' }]
    const y = predict({ transits }).years.find((x) => x.year === 32)!
    const f = y.confidence.factors.find((x) => x.id === 'transit')!
    expect(f.status).toBe('yes')
    expect(f.note).toContain('aspects Pisces')
  })

  it('uses Sarvashtakavarga bindus of the activated sign', () => {
    const sav = Array.from({ length: 12 }, (_, i) => (i === 11 ? 32 : 22))
    const y = predict({ sav }).years.find((x) => x.year === 32)!
    expect(y.confidence.factors.find((f) => f.id === 'ashtakavarga')?.status).toBe('yes')
    const y20 = predict({ sav }).years.find((x) => x.year === 20)!
    expect(y20.confidence.factors.find((f) => f.id === 'ashtakavarga')?.status).toBe('no')
  })

  it('reaches high confidence when the checks line up', () => {
    const transits = [{ id: 'Ju', rashi: 4 as const, start: '1979-01-01', end: '1979-09-01' }]
    const sav = Array.from({ length: 12 }, (_, i) => (i === 11 ? 32 : 22))
    const dashas = [{ lord: 'Ve', level: 2, start: '1978-06-01', end: '1981-01-01' }]
    const y = predict({ transits, sav, dashas }).years.find((x) => x.year === 32)!
    expect(y.confidence.level).toBe('high')
  })
})

describe('BSP events', () => {
  const top = (year: number, n = 2) => predict().years.find((y) => y.year === year)!.events.slice(0, n).map((e) => e.id)

  it('matches what the article says happened', () => {
    expect(top(18, 1)).toEqual(['education'])
    expect(top(32)).toContain('marriage')
    expect(top(28)).toContain('jobChange')
    expect(top(37)).toContain('residence')
    expect(top(48, 1)).toEqual(['wealth'])
    expect(top(51, 1)).toEqual(['career'])
  })

  it('applies age: no childbirth or marriage reading at 10', () => {
    const ids = predict().years.find((y) => y.year === 10)!.events.map((e) => e.id)
    expect(ids).not.toContain('child')
    expect(ids).not.toContain('marriage')
  })

  it('keeps likelihoods in range with reasons', () => {
    for (const y of predict().years) {
      for (const e of y.events) {
        expect(e.pct).toBeGreaterThanOrEqual(15)
        expect(e.pct).toBeLessThanOrEqual(95)
        expect(e.reasons.length).toBeGreaterThan(0)
      }
    }
  })

  it('writes Hindi predictions without English leaks', () => {
    const transits = [{ id: 'Sa', rashi: 12 as const, start: '1979-01-01', end: '1981-09-01' }]
    const r = predict({ lang: 'hi', transits, sav: Array(12).fill(29) })
    for (const y of r.years) {
      for (const f of y.confidence.factors) expect(f.note).not.toMatch(/\b(transit|aspects|dasha|bindus|Jupiter|Saturn)\b/)
      for (const e of y.events) {
        expect(e.label).not.toMatch(/[A-Za-z]{3,}/)
        for (const reason of e.reasons) expect(reason).not.toMatch(/\b(activates|already|signifies|lord)\b/)
      }
    }
  })
})

describe('BSP life situation', () => {
  // Running year 28 (1975): year 32 is still ahead.
  const early = (profile?: Parameters<typeof buildBspPrediction>[0]['profile']) =>
    predict({ now: new Date(Date.UTC(1975, 5, 1)), profile })
  const ev = (r: ReturnType<typeof predict>, year: number, id: string) =>
    r.years.find((y) => y.year === year)!.events.find((e) => e.id === id)

  it('reads the 7th as the spouse once married', () => {
    const base = ev(early(), 32, 'marriage')!
    const wed = ev(early({ marital: 'married' }), 32, 'marriage')
    expect(wed?.label ?? 'gone').not.toBe(base.label)
    expect(wed ? wed.pct : 0).toBeLessThan(base.pct)
  })

  it('lowers childbirth for a single person and relabels job change for business', () => {
    expect(ev(early({ marital: 'single' }), 32, 'child')?.pct ?? 0).toBeLessThan(ev(early(), 32, 'child')!.pct)
    const r = early({ work: 'business' })
    const jc = r.years.filter((y) => y.status !== 'past').flatMap((y) => y.events).find((e) => e.id === 'jobChange')
    expect(jc?.label).toBe('Business change or expansion')
  })

  it('leaves lived years alone', () => {
    const plain = ev(early(), 24, 'education')!
    const student = ev(early({ work: 'retired' }), 24, 'education')!
    expect(student.pct).toBe(plain.pct)
    expect(student.adjusted).toEqual([])
  })
})

describe('BSP divisional check', () => {
  it('raises marriage when the planets are strong in D9 and lowers it when weak', () => {
    const base = predict().years.find((y) => y.year === 32)!.events.find((e) => e.id === 'marriage')!
    const strong = predict({ vargas: { D9: [{ id: 'Ju', rashi: 4 }, { id: 'Ve', rashi: 12 }, { id: 'Ma', rashi: 1 }] }, vargaLagnas: { D9: 1 } })
      .years.find((y) => y.year === 32)!.events.find((e) => e.id === 'marriage')!
    const weak = predict({ vargas: { D9: [{ id: 'Ju', rashi: 10 }, { id: 'Ve', rashi: 6 }, { id: 'Ma', rashi: 4 }] }, vargaLagnas: { D9: 5 } })
      .years.find((y) => y.year === 32)!.events.find((e) => e.id === 'marriage')!
    expect(strong.varga?.verdict).toBe('strong')
    expect(strong.pct).toBeGreaterThan(base.pct)
    expect(weak.varga?.verdict).toBe('weak')
    expect(weak.pct).toBeLessThan(base.pct)
    expect(strong.varga?.note).toContain('D9')
  })
})

describe('BSP family view', () => {
  it('reads the article’s year 27 for the sibling and the father', () => {
    // Mars (3rd lord, karaka of siblings) implements the 9th: the article reads help to the brother and gain to the father.
    const fam = predict().years.find((y) => y.year === 27)!.family.map((f) => f.relative)
    expect(fam.slice(0, 2)).toEqual(['youngerSibling', 'father'])
  })

  it('skips spouse and children readings in childhood', () => {
    const fam = predict().years.find((y) => y.year === 10)!.family.map((f) => f.relative)
    expect(fam).not.toContain('spouse')
    expect(fam).not.toContain('child1')
  })

  it('writes Hindi family lines', () => {
    const r = predict({ lang: 'hi' })
    for (const y of r.years) for (const f of y.family) {
      expect(f.label).not.toMatch(/[A-Za-z]/)
      for (const l of f.lines) expect(l).not.toMatch(/\b(activates|karaka of|rules|Counted)\b/)
    }
  })
})

describe('BSP months', () => {
  it('places the Sun by solar ingress', () => {
    expect(bspSunSign('2020-04-20')).toBe(1)
    expect(bspSunSign('2020-01-20')).toBe(10)
  })

  it('finds a three-month window inside the year when the dasha turns', () => {
    const dashas = [{ lord: 'Ve', level: 2, start: '1979-05-01', end: '1981-01-01' }]
    const y = predict({ dashas }).years.find((x) => x.year === 32)!
    expect(y.timing.months).toHaveLength(12)
    expect(y.timing.window).not.toBeNull()
    expect(y.timing.window!.from >= y.start && y.timing.window!.to <= y.end).toBe(true)
  })
})

describe('BSP learning', () => {
  const hits = [
    { year: 18, outcome: 'yes' as const, event: 'education' as const },
    { year: 32, outcome: 'yes' as const, event: 'marriage' as const },
    { year: 28, outcome: 'yes' as const, event: 'jobChange' as const },
    { year: 37, outcome: 'yes' as const, event: 'residence' as const },
  ]

  it('scores marked years and checks the neighbouring lagnas', () => {
    const r = predict({ feedback: hits })
    expect(r.calibration?.marked).toBe(4)
    expect(r.calibration!.hitRate).toBeGreaterThanOrEqual(75)
    expect(r.lagnaFit?.map((f) => f.ascRashi)).toEqual([5, 6, 7])
    expect(r.lagnaHint).toBeNull()
  })

  it('needs three named events before checking the lagna', () => {
    expect(predict({ feedback: hits.slice(0, 2) }).lagnaFit).toBeNull()
  })

  it('lowers the coming years of planets that did not deliver', () => {
    const misses = predict().years.filter((y) => y.status === 'past' && y.year >= 20).map((y) => ({ year: y.year, outcome: 'no' as const }))
    const base = predict().years.filter((y) => y.status !== 'past')
    const learned = predict({ feedback: misses })
    expect(learned.calibration!.hitRate).toBe(0)
    const sum = (ys: typeof base) => ys.flatMap((y) => y.events).reduce((n, e) => n + e.pct, 0)
    const after = learned.years.filter((y) => y.status !== 'past')
    expect(sum(after)).toBeLessThan(sum(base))
    expect(after.some((y) => y.events.some((e) => e.adjusted.some((a) => a.startsWith('Learned from your lived years'))))).toBe(true)
    // Lived years keep their own reading.
    expect(learned.years.find((y) => y.year === 32)!.events).toEqual(predict().years.find((y) => y.year === 32)!.events)
  })
})

describe('BSP remedies', () => {
  it('suggests remedies for hard years only, in Hindi too', () => {
    for (const lang of ['en', 'hi'] as const) {
      const r = predict({ lang })
      const withRemedies = r.years.filter((y) => y.remedies.length)
      expect(withRemedies.length).toBeGreaterThan(0)
      for (const y of withRemedies) {
        expect(y.remedies.length).toBeLessThanOrEqual(2)
        for (const rem of y.remedies) expect(rem.lines.length).toBeGreaterThan(0)
        if (lang === 'hi') for (const rem of y.remedies) expect(rem.lines.join(' ')).not.toMatch(/\b(the|and|your)\b/)
      }
    }
  })
})
