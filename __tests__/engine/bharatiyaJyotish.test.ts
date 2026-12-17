// __tests__/engine/bharatiyaJyotish.test.ts
// Chapter 3 of Bharatiya Jyotish (phalit) applied to a chart. Pure data only.

import { describe, expect, it } from 'vitest'
import {
  ASPECT_RESULT,
  HOUSE_RESULT,
  SIGN_RESULT,
  YUTI,
  bharatiyaFindings,
  bjDignity,
  bjTithi,
  isBrightMoon,
  readBharatiyaJyotish,
  type BjChart,
  type BjGraha,
  type BjGrahaPos,
} from '@/lib/engine/bharatiyaJyotish'
import * as BJ from '@/lib/engine/bharatiyaJyotish'
import type { Rashi } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/

const g = (id: BjGraha, rashi: number, degree: number, extra: Partial<BjGrahaPos> = {}): BjGrahaPos => ({
  id, rashi: rashi as Rashi, degree, lonSidereal: (rashi - 1) * 30 + degree, isRetro: false, isCombust: false, ...extra,
})

// Aries lagna. Sun 15° Leo (5th, moolatrikona), Moon 20° Sagittarius (9th, tithi 11: bright), Jupiter alone in
// the 7th, Saturn retrograde in the 8th, Mars, Mercury and Venus with Ketu in the 10th, Rahu in the 4th.
const base = (): BjGrahaPos[] => [
  g('Su', 5, 15), g('Mo', 9, 20), g('Ma', 10, 5), g('Me', 10, 12), g('Ju', 7, 10), g('Ve', 10, 20),
  g('Sa', 8, 3, { isRetro: true }), g('Ra', 4, 8), g('Ke', 10, 8),
]
const chart = (grahas = base(), extra: Partial<BjChart> = {}): BjChart => ({ ascRashi: 1, grahas, isDay: true, ...extra })
const item = (c: BjChart, id: string, lang: 'en' | 'hi' = 'en') => readBharatiyaJyotish(c, lang).items.find((i) => i.id === id)!

describe('book dignity', () => {
  it('uses the book spans for moolatrikona and partial exaltation', () => {
    expect(bjDignity('Su', 5, 15)).toBe('moolatrikona')
    expect(bjDignity('Su', 5, 22)).toBe('own')
    expect(bjDignity('Mo', 2, 2)).toBe('exalted')
    expect(bjDignity('Mo', 2, 10)).toBe('moolatrikona')
    expect(bjDignity('Me', 6, 10)).toBe('exalted')
    expect(bjDignity('Me', 6, 17)).toBe('moolatrikona')
    expect(bjDignity('Me', 6, 25)).toBe('own')
    expect(bjDignity('Ma', 1, 17)).toBe('moolatrikona')
    expect(bjDignity('Ma', 1, 19)).toBe('own')
    expect(bjDignity('Sa', 1, 5)).toBe('debilitated')
    expect(bjDignity('Ra', 2, 5)).toBe('exalted')
    expect(bjDignity('Ju', 5, 5)).toBe('friend')
    expect(bjDignity('Ve', 5, 5)).toBe('enemy')
  })
})

describe('Moon brightness', () => {
  it('Shukla 10 to Krishna 5 is bright', () => {
    expect(isBrightMoon(10)).toBe(true)
    expect(isBrightMoon(20)).toBe(true)
    expect(isBrightMoon(21)).toBe(false)
    expect(isBrightMoon(9)).toBe(false)
  })
  it('reads the tithi from the Sun–Moon distance', () => {
    // Sun 135°, Moon 260°: 125° ahead → tithi 11.
    expect(bjTithi(chart())).toBe(11)
  })
})

describe('reading', () => {
  it('has the reference, planet, house, chart and body items', () => {
    const ids = readBharatiyaJyotish(chart()).items.map((i) => i.id)
    for (const id of ['bj-karma', 'bj-Su', 'bj-Ke', 'bj-chart', 'bj-body', 'bj-house-1', 'bj-house-12', 'bj-method']) expect(ids).toContain(id)
  })

  it('gives the sign, house and dignity results', () => {
    const su = item(chart(), 'bj-Su')
    expect(su.points.some((p) => p.text === SIGN_RESULT.Su[4]!.en)).toBe(true)
    expect(su.summary).toBe(HOUSE_RESULT.Su[4]!.en)
    expect(su.subtitle).toMatch(/moolatrikona/)
  })

  it('reads the full aspect on the house seven away', () => {
    // Sun in the 5th aspects the 11th.
    const su = item(chart(), 'bj-Su')
    expect(su.points.some((p) => p.text.includes(ASPECT_RESULT.Su[10]!.en))).toBe(true)
  })

  it('flags Jupiter alone in the 7th', () => {
    const ju = item(chart(), 'bj-Ju')
    expect(ju.points.some((p) => /Jupiter alone/.test(p.text))).toBe(true)
  })

  it('Saturn in the 8th gives long life and no karaka-alone warning', () => {
    const sa = item(chart(), 'bj-Sa')
    expect(sa.points.some((p) => /long life/.test(p.text))).toBe(true)
    expect(sa.points.some((p) => /karaka of this house/.test(p.text))).toBe(false)
    expect(sa.points.some((p) => /retrograde/.test(p.text))).toBe(true)
  })

  it('names the three-planet conjunction and the Mars–Mercury rule', () => {
    const y = item(chart(), 'bj-yuti-10')
    expect(y.summary).toBe(YUTI['Ma-Me-Ve'].en)
    expect(y.points.some((p) => /Mars and Mercury together/.test(p.text))).toBe(true)
    expect(y.points.some((p) => /Ketu also sits here/.test(p.text))).toBe(true)
  })

  it('marks four-planet conjunctions from the missing pages', () => {
    const grahas = base().map((x) => (x.id === 'Ju' ? g('Ju', 10, 2) : x))
    expect(item(chart(grahas), 'bj-yuti-10').summary).toMatch(/missing from the scan/)
  })

  it('Rahu with the Moon in the 10th makes a Raja Yoga', () => {
    const grahas = base().map((x) => (x.id === 'Ra' ? g('Ra', 10, 25) : x.id === 'Mo' ? g('Mo', 10, 28) : x.id === 'Ke' ? g('Ke', 4, 25) : x))
    expect(item(chart(grahas), 'bj-chart').points.some((p) => /Raja Yoga/.test(p.text))).toBe(true)
  })

  it('uses the sign variant for Saturn in the lagna', () => {
    const grahas = base().map((x) => (x.id === 'Sa' ? g('Sa', 1, 10) : x))
    expect(item(chart(grahas, { ascRashi: 1 }), 'bj-Sa').summary).toMatch(/^Poor/)
    expect(item(chart(grahas, { ascRashi: 1 }), 'bj-Sa').subtitle).toMatch(/debilitated/)
    const libra = grahas.map((x) => (x.id === 'Sa' ? g('Sa', 7, 10) : x))
    expect(item(chart(libra, { ascRashi: 7 }), 'bj-Sa').summary).toMatch(/very wealthy/)
  })

  it('counts planets in own and friendly signs', () => {
    const c = item(chart(), 'bj-chart')
    // Only the Sun (moolatrikona in Leo) is in its own sign.
    expect(c.points.some((p) => /own sign: the best in his community/.test(p.text))).toBe(true)
  })
})

describe('findings for the Planets, Houses and Rashis cards', () => {
  const f = bharatiyaFindings(chart())
  const texts = (pts: { text: string }[] | undefined) => (pts ?? []).map((p) => p.text)

  it('gives each planet its sign, house and dignity results but not the general notes', () => {
    const su = texts(f.planets.Su)
    expect(su).toContain(SIGN_RESULT.Su[4]!.en)
    expect(su).toContain(HOUSE_RESULT.Su[4]!.en)
    expect(su.some((t) => t.startsWith('Sun is in moolatrikona'))).toBe(true)
    expect(su).not.toContain(BJ.PLANET_PROFILE.Su.nature.en)
    expect(f.planets.Su!.every((p) => p.source === BJ.BOOK_SOURCE.en)).toBe(true)
  })

  it('gives each house its rules and the conjunction there', () => {
    expect(Object.keys(f.houses)).toHaveLength(12)
    expect(texts(f.houses[7])).toContain(BJ.RULE.jupiterAlone.en)
    expect(texts(f.houses[10])).toContain(YUTI['Ma-Me-Ve']!.en)
    expect(texts(f.houses[10])).not.toContain(BJ.HOUSES[10].names.en)
  })

  it('gives each occupied sign its planets\' results, and the lagna sign its body type', () => {
    expect(texts(f.rashis[5])).toContain(SIGN_RESULT.Su[4]!.en)
    expect(f.rashis[1]!.some((p) => p.label === 'Body')).toBe(true)
    expect(f.rashis[2]).toBeUndefined()
  })
})

describe('Hindi', () => {
  it('every Hindi string in the tables is free of Latin words', () => {
    const bad: string[] = []
    const walk = (v: unknown) => {
      if (Array.isArray(v)) return v.forEach(walk)
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>
        if (typeof o.hi === 'string' && typeof o.en === 'string') {
          if (LATIN_WORD.test(o.hi.replace(/\{\w+\}/g, ""))) bad.push(o.hi)
          return
        }
        Object.values(o).forEach(walk)
      }
    }
    walk(Object.values(BJ))
    expect(bad).toEqual([])
  })

  it('the whole reading is Hindi for every lagna', () => {
    for (let asc = 1; asc <= 12; asc++) {
      const grahas = base().map((x, i) => g(x.id, ((x.rashi + asc + i) % 12) + 1, x.degree))
      for (const it_ of readBharatiyaJyotish(chart(grahas, { ascRashi: asc as Rashi, isDay: asc % 2 === 0 }), 'hi').items) {
        for (const s of [it_.title, it_.subtitle ?? '', it_.summary, ...it_.points.flatMap((p) => [p.label ?? '', p.text, p.source ?? ''])]) {
          expect(s, s).not.toMatch(LATIN_WORD)
        }
      }
    }
  })

  it('the findings are Hindi for every lagna', () => {
    for (let asc = 1; asc <= 12; asc++) {
      const grahas = base().map((x, i) => g(x.id, ((x.rashi + asc + i) % 12) + 1, x.degree))
      const f = bharatiyaFindings(chart(grahas, { ascRashi: asc as Rashi }), 'hi')
      const pts = [...Object.values(f.planets), ...Object.values(f.houses), ...Object.values(f.rashis)].flat()
      for (const p of pts) for (const s of [p!.label ?? '', p!.text, p!.source ?? '']) expect(s, s).not.toMatch(LATIN_WORD)
    }
  })

  it('every table has English and Hindi for each sign and house', () => {
    for (const id of ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as BjGraha[]) {
      expect(SIGN_RESULT[id]).toHaveLength(12)
      expect(HOUSE_RESULT[id]).toHaveLength(12)
      expect(ASPECT_RESULT[id]).toHaveLength(12)
      expect(HOUSE_RESULT[id].every(Boolean)).toBe(true)
    }
  })
})
