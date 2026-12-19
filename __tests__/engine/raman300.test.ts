// __tests__/engine/raman300.test.ts
// B. V. Raman, "Three Hundred Important Combinations": all 300 rules. Pure data only.

import { describe, expect, it } from 'vitest'
import { CATALOG, MEANING, RULES, readRaman300, type RGraha, type RamanChart } from '@/lib/engine/raman300'
import { buildCtx } from '@/lib/engine/raman300/context'

const LATIN_WORD = /[A-Za-z]{4,}/

/** Planet at sign (1–12) and degree. */
const at = (sign: number, deg = 15) => (sign - 1) * 30 + deg
type Place = Partial<Record<RGraha, number>>
const chart = (asc: number, place: Place, extra: Partial<RamanChart> = {}): RamanChart => {
  const base: Record<RGraha, number> = { Su: at(1), Mo: at(1), Ma: at(1), Me: at(1), Ju: at(1), Ve: at(1), Sa: at(1), Ra: at(3), Ke: at(9) }
  const all = { ...base, ...place }
  return {
    ascLon: at(asc, 10),
    grahas: (Object.keys(all) as RGraha[]).map(id => ({ id, lon: all[id] })),
    ...extra,
  }
}
const status = (c: RamanChart, no: number) => readRaman300(c).findings.find(f => f.no === no)!.status

describe('catalog', () => {
  it('has all 300, in order, with a rule each and unique ids', () => {
    expect(CATALOG.map(e => e.no)).toEqual(Array.from({ length: 300 }, (_, i) => i + 1))
    expect(new Set(CATALOG.map(e => e.id)).size).toBe(300)
    for (let no = 1; no <= 300; no++) expect(typeof RULES[no]).toBe('function')
  })

  it('has a meaning in English and Hindi for every combination', () => {
    for (let no = 1; no <= 300; no++) {
      const m = MEANING[no]
      expect(m, `${no}`).toBeDefined()
      expect(m[0].length, `${no} en`).toBeGreaterThan(40)
      expect(m[1].length, `${no} hi`).toBeGreaterThan(30)
    }
    expect(Object.keys(MEANING)).toHaveLength(300)
  })

  it('has Hindi text with no English words left in it', () => {
    for (const e of CATALOG) {
      for (const text of [e.nameHi, e.ruleHi, e.effectHi, MEANING[e.no]?.[1] ?? '']) expect(text, `${e.no}: ${text}`).not.toMatch(LATIN_WORD)
    }
  })
})

describe('rules never throw', () => {
  it('runs every rule on 300 random charts', () => {
    let seed = 11
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
    for (let i = 0; i < 300; i++) {
      const su = rnd() * 360, ra = rnd() * 360
      const c = chart(1, {}, {
        ascLon: rnd() * 360,
        gender: i % 2 ? 'male' : 'female',
        mandiLon: rnd() * 360,
        grahas: ([['Su', su], ['Mo', rnd() * 360], ['Ma', rnd() * 360], ['Me', su + (rnd() - 0.5) * 56], ['Ju', rnd() * 360],
          ['Ve', su + (rnd() - 0.5) * 92], ['Sa', rnd() * 360], ['Ra', ra], ['Ke', ra + 180]] as Array<[RGraha, number]>)
          .map(([id, lon]) => ({ id, lon: ((lon % 360) + 360) % 360, isRetro: rnd() < 0.2 })),
      })
      const ctx = buildCtx(c)
      for (let no = 1; no <= 300; no++) expect(() => RULES[no](ctx), `rule ${no}`).not.toThrow()
    }
  }, 30_000) // 300 charts × 300 rules: slow when the full suite runs in parallel
})

describe('Moon and Sun combinations', () => {
  it('Gajakesari: Jupiter in a kendra from the Moon', () => {
    expect(status(chart(1, { Mo: at(2), Ju: at(5) }), 1)).toBe('present')
    expect(status(chart(1, { Mo: at(2), Ju: at(6) }), 1)).toBe('absent')
  })

  it('Kemadruma only when nothing sits beside the Moon, and Dhurdhura when both sides hold planets', () => {
    const empty = chart(1, { Mo: at(6), Su: at(1), Ma: at(1), Me: at(1), Ju: at(1), Ve: at(1), Sa: at(1) })
    expect(status(empty, 5)).toBe('present')
    expect(status(empty, 4)).toBe('absent')
    const both = chart(1, { Mo: at(6), Ma: at(7), Sa: at(5) })
    expect(status(both, 4)).toBe('present')
    expect(status(both, 2)).toBe('present')
    expect(status(both, 3)).toBe('present')
    expect(status(both, 5)).toBe('absent')
  })

  it('the Sun beside the Moon does not make Sunapha', () => {
    expect(status(chart(1, { Mo: at(6), Su: at(7), Ma: at(1), Me: at(8), Ve: at(8) }), 2)).toBe('absent')
  })

  it('Mahabhagya needs the gender, else it is unknown', () => {
    // Aries Lagna 10°, Sun in Leo (5th, below the horizon: night) → odd signs, but night.
    const c = chart(1, { Su: at(11), Mo: at(3) })
    expect(status(c, 25)).toBe('unknown')
    expect(status({ ...c, gender: 'male' }, 25)).toBe('present')
    expect(status({ ...c, gender: 'female' }, 25)).toBe('absent')
  })
})

describe('Mahapurusha', () => {
  it('Hamsa: Jupiter exalted in a Cancer Lagna; not in the 3rd', () => {
    expect(status(chart(4, { Ju: at(4) }), 19)).toBe('present')
    expect(status(chart(2, { Ju: at(4) }), 19)).toBe('absent')
  })
})

describe('Malika and Nabhasa', () => {
  it('Lagna Malika: one planet in each of houses 1–7', () => {
    const c = chart(1, { Su: at(1), Me: at(2), Ve: at(3), Mo: at(4), Ma: at(5), Ju: at(6), Sa: at(7) })
    expect(status(c, 32)).toBe('present')
    expect(status(c, 33)).toBe('absent')
    expect(status(c, 75)).toBe('present') // Nav: all in seven houses from the 1st
  })

  it('Gola (all in one sign) is a sankhya yoga and yields to nothing else', () => {
    expect(status(chart(1, {}), 97)).toBe('present')
    expect(status(chart(1, {}), 96)).toBe('absent')
  })

  it('Kamala: all four kendras filled; sankhya yogas then drop out', () => {
    const c = chart(1, { Su: at(1), Me: at(1), Mo: at(4), Ma: at(7), Ju: at(10), Ve: at(10), Sa: at(4) })
    expect(status(c, 88)).toBe('present')
    expect(status(c, 94)).toBe('absent') // Kedara would count four signs
  })
})

describe('lords and named yogas', () => {
  it('Harsha / Sarala / Vimala by the lord of the 6th, 8th, 12th', () => {
    // Aries Lagna: 6th lord Mercury, 8th lord Mars, 12th lord Jupiter.
    const c = chart(1, { Me: at(12), Ma: at(5), Ju: at(10), Su: at(12), Ve: at(11) })
    expect(status(c, 105)).toBe('present')
    expect(status(c, 106)).toBe('absent')
    expect(status(c, 107)).toBe('absent')
  })

  it('Chapa: exalted Lagna lord and the 4th and 10th lords exchanged', () => {
    // Aries Lagna: Mars exalted in Capricorn; 4th lord Moon in Capricorn, 10th lord Saturn in Cancer.
    expect(status(chart(1, { Ma: at(10), Mo: at(10), Sa: at(4) }), 30)).toBe('present')
    expect(status(chart(1, { Ma: at(10), Mo: at(10), Sa: at(5) }), 30)).toBe('absent')
  })

  it('Siva: 5th lord in the 9th, 9th lord in the 10th, 10th lord in the 5th', () => {
    // Aries Lagna: 5th lord Sun in Sagittarius, 9th lord Jupiter in Capricorn, 10th lord Saturn in Leo.
    expect(status(chart(1, { Su: at(9), Ju: at(10), Sa: at(5), Me: at(9), Ve: at(9) }), 61)).toBe('present')
  })

  it('Thrilochana: Sun, Moon and Mars in mutual trines', () => {
    expect(status(chart(1, { Su: at(1), Mo: at(5), Ma: at(9) }), 69)).toBe('present')
    expect(status(chart(1, { Su: at(1), Mo: at(5), Ma: at(10) }), 69)).toBe('absent')
  })

  it('Raja Yoga Bhanga 299: the Sun at the 10th degree of Libra', () => {
    expect(status(chart(1, { Su: at(7, 9.4), Me: at(7), Ve: at(7) }), 299)).toBe('present')
    expect(status(chart(1, { Su: at(7, 11), Me: at(7), Ve: at(7) }), 299)).toBe('absent')
  })
})

describe('Mandi', () => {
  it('Sarpaganda needs Mandi; with it, Rahu and Mandi in the 2nd make it', () => {
    const c = chart(1, { Ra: at(2), Ke: at(8) })
    expect(status(c, 174)).toBe('unknown')
    expect(status({ ...c, mandiLon: at(2, 3) }, 174)).toBe('present')
    expect(status({ ...c, mandiLon: at(3, 3) }, 174)).toBe('absent')
  })
})

describe('reading', () => {
  it('counts what is present and gives Hindi names in Hindi', () => {
    const r = readRaman300(chart(4, { Ju: at(4) }), 'hi')
    expect(r.findings).toHaveLength(300)
    expect(r.present).toBe(r.findings.filter(f => f.status === 'present').length)
    expect(r.findings.find(f => f.no === 19)!.name).toBe('हंस योग')
  })
})
