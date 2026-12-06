import { describe, it, expect, beforeAll } from 'vitest'
import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { calculateChart } from '@/lib/engine/calculator'
import { analyzeVargaBond, compareVargaBond, type VargaBondReading } from '@/lib/engine/vargaBond'

type Place = Partial<Record<GrahaId, Rashi>>

function grahas(place: Place): GrahaData[] {
  return Object.entries(place).map(([id, rashi]) => ({ id, rashi, dignity: 'neutral', isCombust: false, isRetro: false, name: id }) as unknown as GrahaData)
}

const NOW = Date.UTC(2026, 11, 6)
const DAY = 86_400_000

function node(lord: string, level: number, start: number, end: number, children: DashaNode[] = []): DashaNode {
  return { lord, level, start: new Date(start), end: new Date(end), durationMs: end - start, isCurrent: start <= NOW && NOW < end, children }
}

function chart(opts: {
  asc: Rashi
  d1?: Place
  d3?: { asc: Rashi; place: Place }
  d7?: { asc: Rashi; place: Place }
  d9?: { asc: Rashi; place: Place }
  d4?: Rashi
  d4Place?: Place
  weakest?: string
  maha?: string
  antar?: string
  next?: string
}): ChartOutput {
  const vimshottari = opts.maha
    ? [
        node(opts.maha, 1, NOW - 400 * DAY, NOW + 400 * DAY, opts.antar ? [node(opts.antar, 2, NOW - 30 * DAY, NOW + 30 * DAY)] : []),
        node(opts.next ?? 'Su', 1, NOW + 400 * DAY, NOW + 2400 * DAY),
      ]
    : []
  return {
    meta: { name: 'Test' },
    lagnas: { ascRashi: opts.asc },
    grahas: grahas(opts.d1 ?? {}),
    vargas: {
      ...(opts.d3 ? { D3: grahas(opts.d3.place) } : {}),
      ...(opts.d7 ? { D7: grahas(opts.d7.place) } : {}),
      ...(opts.d9 ? { D9: grahas(opts.d9.place) } : {}),
      ...(opts.d4Place ? { D4: grahas(opts.d4Place) } : {}),
    },
    vargaLagnas: {
      ...(opts.d3 ? { D3: opts.d3.asc } : {}),
      ...(opts.d7 ? { D7: opts.d7.asc } : {}),
      ...(opts.d9 ? { D9: opts.d9.asc } : {}),
      ...(opts.d4 ? { D4: opts.d4 } : {}),
    },
    shadbala: opts.weakest
      ? { weakest: opts.weakest, strongest: 'Su', planets: { [opts.weakest]: { total: 3.1, required: 5 } } }
      : { weakest: '', strongest: '', planets: {} },
    dashas: { vimshottari },
  } as unknown as ChartOutput
}

const ids = (notes: { id: string }[]) => notes.map(n => n.id)

describe('vargaBond — D3', () => {
  it('reads the lagna need, fight style, triggers and heat', () => {
    // D3 Taurus lagna: Mars + Saturn in the 1st, Ketu in the 9th (5th aspect on the lagna and Mars),
    // Moon with Rahu in Cancer, Mercury in the 7th under Saturn, Jupiter with the Sun in the 5th under Ketu.
    const r = analyzeVargaBond(chart({
      asc: 1,
      d3: { asc: 2, place: { Ma: 2, Sa: 2, Ke: 10, Ra: 4, Mo: 4, Me: 8, Ju: 6, Su: 6, Ve: 12 } },
    }), 'en', NOW)!
    expect(ids(r.talk)).toEqual(expect.arrayContaining(['vb-d3-lagna', 'vb-d3-lagna-sa', 'vb-d3-lagna-ma']))
    expect(r.talk[0].detail).toMatch(/property/)
    expect(ids(r.fight)).toEqual(expect.arrayContaining(['vb-d3-moon-water', 'vb-d3-moon-ra', 'vb-d3-heat', 'vb-d3-ma-sa', 'vb-d3-trigger-ju']))
    expect(r.heat).toBe(3)
    expect(r.fight.find(n => n.id === 'vb-d3-heat')!.tone).toBe('caution')
    expect(r.headline).toMatch(/argues hard/)
    expect(r.fight.find(n => n.id === 'vb-d3-heat')!.detail).toMatch(/not a fate/)
  })

  it('splits the home for Moon with Ketu in Cancer, and curdles Moon with Mercury', () => {
    const r = analyzeVargaBond(chart({ asc: 1, d3: { asc: 1, place: { Mo: 4, Ke: 4, Me: 4, Ra: 10 } } }), 'en', NOW)!
    expect(ids(r.fight)).toContain('vb-d3-moon-ke-cancer')
    expect(ids(r.talk)).toContain('vb-d3-curdle')
    expect(r.heat).toBe(0)
  })

  it('marks an introvert when three or more planets sit in the D3 8th', () => {
    const r = analyzeVargaBond(chart({ asc: 1, d3: { asc: 1, place: { Su: 8, Me: 8, Ve: 8, Mo: 2 } } }), 'en', NOW)!
    expect(ids(r.talk)).toContain('vb-d3-introvert')
  })
})

describe('vargaBond — D7, D9 and periods', () => {
  const c = chart({
    asc: 1,
    // D1: Venus in the 1st, Saturn and Jupiter in the 7th, Mars and Rahu in the 4th.
    d1: { Ve: 1, Sa: 7, Ju: 7, Ma: 4, Ra: 4 },
    d7: { asc: 3, place: { Me: 5, Ve: 7, Ju: 7 } },
    d9: { asc: 9, place: { Ra: 9, Ke: 3, Mo: 3, Sa: 3, Ve: 4 } },
    weakest: 'Sa',
    maha: 'Ve',
    antar: 'Sa',
    next: 'Su',
  })
  const r = analyzeVargaBond(c, 'en', NOW)!

  it('reads the D7 body type, the 5th and the weakest graha', () => {
    expect(ids(r.attraction)).toEqual(['vb-d7-lagna', 'vb-d7-fifth', 'vb-weakest'])
    expect(r.attraction[0].detail).toMatch(/youthful, lean/)
    expect(r.attraction[2].detail).toMatch(/3\.10 rupas against a minimum of 5\.00/)
  })

  it('reads the D9 axis, Rahu, the 8th, the Sagittarius guard and the D1 4th / 7th', () => {
    expect(ids(r.bond)).toEqual(expect.arrayContaining([
      'vb-d9-sop', 'vb-d9-rahu-seventh', 'vb-d9-eighth', 'vb-d9-sag', 'vb-d1-ju-7', 'vb-d1-fourth', 'vb-d1-seventh-value',
    ]))
    expect(r.bond.find(n => n.id === 'vb-d9-eighth')!.tone).toBe('caution')
    expect(r.bond.find(n => n.id === 'vb-d1-seventh-value')!.detail).toMatch(/charm and balance/)
  })

  it('reads a third-party period, an approach, one-sided love and the next dasha', () => {
    expect(ids(r.periods)).toEqual(['vb-period-third', 'vb-period-approach', 'vb-period-one-sided', 'vb-period-shift'])
    expect(r.periods[0].detail).toMatch(/friends and wishes/)
  })
})

describe('vargaBond — pair', () => {
  it('overlays D3 house to house and links lagnas', () => {
    const a = analyzeVargaBond(chart({
      asc: 1, d4: 12,
      d3: { asc: 1, place: { Mo: 3, Su: 5 } },
      d7: { asc: 5, place: { Ra: 5 } },
    }), 'en', NOW)!
    // Different D3 lagna: B's planets are counted from B's own lagna (house to house, not sign to sign).
    const b = analyzeVargaBond(chart({
      asc: 12,
      d3: { asc: 7, place: { Ma: 9, Sa: 11 } },
      d7: { asc: 2, place: { Ke: 2 } },
    }), 'en', NOW)!
    const notes = compareVargaBond(a, b, 'Asha', 'Bharat')
    expect(ids(notes)).toEqual(expect.arrayContaining([
      'vb-pair-MoMa-ab', 'vb-pair-SuSa-ab', 'vb-pair-needs', 'vb-pair-lagna-12-keys', 'vb-pair-d4-ab', 'vb-pair-d7-nodes',
    ]))
    expect(notes.find(n => n.id === 'vb-pair-SuSa-ab')!.detail).toMatch(/Bharat/)
    expect(notes.find(n => n.id === 'vb-pair-d7-nodes')!.detail).toMatch(/Asha has Rahu and Bharat has Ketu/)
    // Bharat's Pisces lagna is 12th from Asha's Aries: Bharat, the earlier sign, holds the keys.
    expect(notes.find(n => n.id === 'vb-pair-lagna-12-keys')!.title).toMatch(/Bharat holds the keys/)
  })

  it('pairs trine lagnas, the D4 overlay and the running dashas', () => {
    // Aries and Leo lagnas (trine). Asha's Mars and Bharat's Rahu both in the D1 4th.
    // D4: Asha's Moon and Bharat's Mars both in the 7th. Asha runs Mars (her lagna lord),
    // Bharat (Leo) runs Jupiter (his 8th lord).
    const a = analyzeVargaBond(chart({ asc: 1, d1: { Ma: 4 }, d4: 1, d4Place: { Mo: 7 }, maha: 'Ma', antar: 'Ju' }), 'en', NOW)!
    const b = analyzeVargaBond(chart({ asc: 5, d1: { Ra: 8 }, d4: 3, d4Place: { Ma: 9 }, maha: 'Ju', antar: 'Ve' }), 'en', NOW)!
    const notes = compareVargaBond(a, b, 'Asha', 'Bharat')
    expect(ids(notes)).toEqual(expect.arrayContaining(['vb-pair-lagna-trine', 'vb-pair-d4-lagnas', 'vb-pair-d4-MoMa-ab', 'vb-pair-dasha-drain-ab']))
    const trine = notes.find(n => n.id === 'vb-pair-lagna-trine')!
    expect(trine.tone).toBe('caution')
    expect(trine.detail).toMatch(/Asha’s Mars falls on Bharat’s Rahu/)
  })

  it('reads 6/8 and kendra lagnas, and Rahu–Ketu dashas', () => {
    const a = analyzeVargaBond(chart({ asc: 1, maha: 'Ra', antar: 'Ju' }), 'en', NOW)!
    const six = compareVargaBond(a, analyzeVargaBond(chart({ asc: 8, maha: 'Ke', antar: 'Ve' }), 'en', NOW)!, 'Asha', 'Bharat')
    expect(ids(six)).toEqual(expect.arrayContaining(['vb-pair-lagna-68', 'vb-pair-dasha-ra-ke']))
    const kendra = compareVargaBond(a, analyzeVargaBond(chart({ asc: 10 }), 'en', NOW)!, 'Asha', 'Bharat')
    expect(ids(kendra)).toContain('vb-pair-lagna-kendra')
  })
})

describe('vargaBond — D4 home', () => {
  it('reads the heart chart: lagna, rulers, clutter, heat and a third person', () => {
    // D4 Leo lagna: Sun, Mars and Ketu in the 4th (Scorpio), Saturn in the 1st,
    // Venus with Mercury in the 7th, Rahu in the 10th, Jupiter in the 3rd.
    const r = analyzeVargaBond(chart({
      asc: 1,
      d4: 5,
      d4Place: { Su: 8, Ma: 8, Ke: 8, Ra: 2, Sa: 5, Ve: 11, Me: 11, Mo: 4, Ju: 7 },
    }), 'en', NOW)!
    const got = ids(r.home)
    expect(got).toEqual(expect.arrayContaining(['vb-d4-lagna', 'vb-d4-malefic', 'vb-d4-su-hot', 'vb-d4-sa-lagna', 'vb-d4-ma', 'vb-d4-heat']))
    expect(r.home.find(n => n.id === 'vb-d4-lagna')!.detail).toMatch(/own space/)
    expect(r.home.find(n => n.id === 'vb-d4-heat')!.detail).toMatch(/safety first/)
  })

  it('names who the third person would be, and flags water-sign significators', () => {
    const r = analyzeVargaBond(chart({
      asc: 1,
      d1: { Ve: 4, Ma: 12 },
      d4: 1,
      d4Place: { Ve: 7, Ra: 7, Sa: 7, Su: 1 },
    }), 'en', NOW)!
    const third = r.home.find(n => n.id === 'vb-d4-third')!
    expect(third.detail).toMatch(/a maid, a worker or an older person/)
    expect(third.detail).toMatch(/gets exposed/)
    const water = r.home.find(n => n.id === 'vb-d1-water')!
    // Aries lagna: the 7th lord is Venus, so it is not listed twice.
    expect(water.title).toBe('Venus, Mars in a water sign — does not make the first move')
  })

  it('moves the home when the D4 maha and antar lords sit 8th apart', () => {
    const r = analyzeVargaBond(chart({ asc: 1, d4: 1, d4Place: { Ke: 1, Mo: 8 }, maha: 'Ke', antar: 'Mo' }), 'en', NOW)!
    const move = r.periods.find(n => n.id === 'vb-period-home-move')!
    expect(move.detail).toMatch(/a home is left/)
    expect(move.detail).toMatch(/no going back/)
  })
})

describe('vargaBond — real chart, both languages', () => {
  let a: ChartOutput
  let b: ChartOutput
  beforeAll(async () => {
    a = await calculateChart({
      name: 'Aarav', birthDate: '1990-05-15', birthTime: '10:30', utcDate: '1990-05-15', utcTime: '05:00:00',
      birthPlace: 'New Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata', gender: 'male',
    })
    b = await calculateChart({
      name: 'Meera', birthDate: '1992-08-20', birthTime: '14:15', utcDate: '1992-08-20', utcTime: '08:45:00',
      birthPlace: 'Mumbai', latitude: 19.08, longitude: 72.88, timezone: 'Asia/Kolkata', gender: 'female',
    })
  })

  const all = (r: VargaBondReading) => [...r.talk, ...r.fight, ...r.home, ...r.attraction, ...r.bond, ...r.periods]

  it('gives the same notes in Hindi, without English prose or unfilled placeholders', () => {
    const en = analyzeVargaBond(a, 'en', NOW)!
    const hi = analyzeVargaBond(a, 'hi', NOW)!
    expect(ids(all(hi))).toEqual(ids(all(en)))
    expect(all(en).length).toBeGreaterThan(3)

    const pairHi = compareVargaBond(hi, analyzeVargaBond(b, 'hi', NOW)!, 'आरव', 'मीरा', 'hi')
    const text = [hi.headline, hi.summary, hi.principles, ...[...all(hi), ...pairHi].flatMap(n => [n.title, n.detail])]
    for (const s of text) {
      expect(s).not.toMatch(/\{[a-zA-Z]+\}/)
      expect(s).not.toMatch(/\b(The|This|with the|in the|partner)\b/)
    }
  })
})
