// Market sky (Brihat Samhita 41–42): the sign rule, the lunation rule,
// the storage rule and the real sky for December 2026.

import { describe, expect, it } from 'vitest'
import { analyzeMarketSky, signSupply } from '@/lib/engine/finance/market'
import { sampleMarketSky, type MSky, type MarketGraha, type MarketSkyInput } from '@/lib/engine/finance/marketSky'
import { SAY_EN } from '@/lib/engine/finance/say'
import { COMMODITY_GROUPS, SIGN_DRAVYA, STORAGE_RULES } from '@/lib/engine/finance/dravya'
import { buildFinanceReading } from '@/lib/readings/finance'

/** A sky with each planet at 15° of the given sign. */
function skyOf(signs: Partial<Record<MarketGraha, number>>): MSky {
  const base: Record<MarketGraha, number> = { Su: 1, Mo: 1, Ma: 1, Me: 1, Ju: 1, Ve: 1, Sa: 1, Ra: 1, Ke: 7, ...signs }
  return Object.fromEntries(Object.entries(base).map(([id, s]) => [id, { lon: (s - 1) * 30 + 15, speed: 1 }])) as MSky
}

const weightOf = (sign: number, sky: MSky, id: string) => signSupply(sign, sky, SAY_EN).factors.find(f => f.id === id)?.weight

describe('sign rule (41.9–41.13)', () => {
  it('counts houses from the sign that owns the articles', () => {
    // From Aries: Jupiter 2nd (decline), Mercury 4th (flourish), Venus 7th in its own Libra (strong decline), Saturn 3rd (upachaya), Mars 9th (dear).
    const sky = skyOf({ Ju: 2, Me: 4, Ve: 7, Sa: 3, Ma: 9, Su: 6 })
    expect(weightOf(1, sky, 'Ju-decline')).toBe(-1)
    expect(weightOf(1, sky, 'Me-flourish')).toBe(1)
    expect(weightOf(1, sky, 'Ve-decline')).toBe(-1.5)
    expect(weightOf(1, sky, 'Sa-flourish')).toBe(1)
    expect(weightOf(1, sky, 'Ma-dear')).toBe(-1)
    expect(weightOf(1, sky, 'Su-flourish')).toBe(1)
  })

  it('weighs strong and debilitated planets (41.11–41.12)', () => {
    // Jupiter exalted in Cancer is the 4th from Aries: a strong decline.
    expect(weightOf(1, skyOf({ Ju: 4 }), 'Ju-decline')).toBe(-1.5)
    // Saturn debilitated in Aries is the 1st from Aries: a weak "dear".
    expect(weightOf(1, skyOf({ Sa: 1 }), 'Sa-dear')).toBe(-0.5)
  })

  it('reads aspects on the sign (41.13)', () => {
    // Jupiter in Leo aspects Aries (its 9th): shields. Saturn in Cancer aspects Aries (its 10th): harms.
    const s = signSupply(1, skyOf({ Ju: 5, Sa: 4, Me: 1, Ve: 1, Su: 1, Ma: 1 }), SAY_EN)
    expect(s.factors.find(f => f.id === 'Ju-shields')?.weight).toBe(0.5)
    expect(s.factors.find(f => f.id === 'Sa-harms')?.weight).toBe(-0.5)
  })

  it('lists every sign\'s articles with its verse', () => {
    for (let sign = 1; sign <= 12; sign++) {
      expect(SIGN_DRAVYA[sign].items.length).toBeGreaterThan(0)
      expect(SIGN_DRAVYA[sign].verse).toMatch(/^41\.[2-8]$/)
      expect(STORAGE_RULES[sign].verse).toMatch(/^42\.(\d+)$/)
    }
    // Every group has at least one sign.
    for (const g of COMMODITY_GROUPS) expect(Object.values(SIGN_DRAVYA).some(d => d.items.some(i => i.group === g))).toBe(true)
  })
})

describe('lunation rule (42.1, 42.14) and storage (42.2–42.12)', () => {
  const day = { date: '2027-01-01', pos: skyOf({}) }
  function oneLunation(signs: Partial<Record<MarketGraha, number>>, eclipse = false): MarketSkyInput {
    return {
      days: [day],
      lunations: [{ kind: 'full', at: '2027-01-01T12:00:00.000Z', pos: skyOf(signs) }],
      events: [],
      eclipses: eclipse ? [{ max: '2027-01-01T12:30:00.000Z', kind: 'lunar', sign: 7 }] : [],
    }
  }

  it('benefics with the Moon raise prices, malefics on the Sun lower them', () => {
    // Full moon: Sun in Aries, Moon in Libra. Venus with the Moon; Mars and Saturn far from the Sun's sign aspects.
    const rise = analyzeMarketSky(oneLunation({ Su: 1, Mo: 7, Ve: 7, Ju: 2, Me: 2, Ma: 3, Sa: 3 }))!.lunations[0]
    expect(rise.factors.map(f => f.id)).toContain('Ve-with-moon')
    expect(rise.lean).toBe('rise')
    // Saturn with the Sun, no benefic on the Moon.
    const fall = analyzeMarketSky(oneLunation({ Su: 1, Mo: 7, Sa: 1, Ju: 2, Me: 2, Ve: 2, Ma: 2 }))!.lunations[0]
    expect(fall.factors.map(f => f.id)).toEqual(['Sa-with-sun'])
    expect(fall.lean).toBe('fall')
  })

  it('an eclipse on the lunation raises prices and wakes the storage rule', () => {
    const quiet = analyzeMarketSky(oneLunation({ Su: 5, Mo: 11, Ju: 6, Me: 6, Ve: 6, Ma: 6, Sa: 6 }))!.lunations[0]
    expect(quiet.lean).toBe('quiet')
    expect(quiet.storage.active).toBe(false)
    const ecl = analyzeMarketSky(oneLunation({ Su: 5, Mo: 11, Ju: 6, Me: 6, Ve: 6, Ma: 6, Sa: 6 }, true))!.lunations[0]
    expect(ecl.lean).toBe('rise')
    expect(ecl.storage).toMatchObject({ sun: 5, verse: '42.6', sellAfterMonths: 5, active: true })
    expect(ecl.storage.items.map(i => i.id)).toContain('gold')
  })
})

describe('real sky, December 2026', () => {
  const sky = sampleMarketSky(new Date('2026-12-06T06:00:00Z'), 30)
  const near = (iso: string | undefined, expected: string, minutes: number) =>
    expect(Math.abs(Date.parse(iso ?? '') - Date.parse(expected)) / 60000).toBeLessThan(minutes)

  it('finds the new and full moons to the minute', () => {
    near(sky.lunations.find(l => l.kind === 'new')?.at, '2026-12-09T00:52:00Z', 5)
    near(sky.lunations.find(l => l.kind === 'full')?.at, '2026-12-24T01:28:00Z', 5)
  })

  it('finds the Sankranti, stations and combustion', () => {
    const sun = sky.events.find(e => e.kind === 'ingress' && e.planet === 'Su')
    expect(sun?.sign).toBe(9)
    near(sun?.at, '2026-12-16T05:03:00Z', 30)
    expect(sky.events.find(e => e.planet === 'Sa' && e.kind === 'station-direct')?.at.slice(0, 10)).toBe('2026-12-10')
    expect(sky.events.find(e => e.planet === 'Ju' && e.kind === 'station-retro')?.at.slice(0, 10)).toBe('2026-12-13')
  })

  it('builds 30 calendar days with every group, and marks station days volatile', () => {
    const m = analyzeMarketSky(sky)!
    expect(m.days).toHaveLength(30)
    for (const d of m.days) expect(Object.keys(d.groups).sort()).toEqual([...COMMODITY_GROUPS].sort())
    expect(m.days.find(d => d.date === '2026-12-13')?.volatile).toBe(true)
    expect(m.today.signs).toHaveLength(12)
    expect(m.headline.length).toBeGreaterThan(20)
  })
})

describe('reading', () => {
  it('Free gets the headline and group bands only', async () => {
    const { calculateChart } = await import('@/lib/engine/calculator')
    const chart = await calculateChart({
      name: 'T', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
      birthPlace: 'X', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
    })
    const now = new Date('2026-12-06T06:00:00Z')
    const market = sampleMarketSky(now, 30)
    const free = buildFinanceReading(chart, { plan: 'free', now, market }).market!
    const gold = buildFinanceReading(chart, { plan: 'gold', now, market }).market!
    expect(free.full).toBe(false)
    expect(free.headline).toBe(gold.headline)
    expect(free.today.groups.map(g => g.supply)).toEqual(gold.today.groups.map(g => g.supply))
    expect(free.today.signs).toEqual([])
    expect(free.days).toEqual([])
    expect(free.lunations).toEqual([])
    expect(free.events).toEqual([])
    expect(gold.full).toBe(true)
  })
})
