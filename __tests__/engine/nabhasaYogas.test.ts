// __tests__/engine/nabhasaYogas.test.ts
// Ashraya, Dala and Akriti Nabhasa yogas, and the wealth yogas
// (Lakshmi, Vasumati, Mahabhagya, Daridra) in the main yoga list.

import { describe, it, expect } from 'vitest'
import { detectYogas } from '@/lib/engine/yogas'
import { yogaDescriptionHi, yogaEffectHi, yogaNameHi } from '@/lib/engine/locale/yogas.hi'
import type { Dignity, GrahaData, GrahaId, LagnaData, Rashi } from '@/types/astrology'

type Pos = { rashi: Rashi; dignity?: Dignity; deg?: number; combust?: boolean }

function chart(ascRashi: Rashi, pos: Record<'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa', Pos>, ascDeg = 10) {
  const all: [GrahaId, Pos][] = [...Object.entries(pos) as [GrahaId, Pos][], ['Ra', { rashi: 1 }], ['Ke', { rashi: 7 }]]
  const grahas = all.map(([id, p]) => {
    const lon = (p.rashi - 1) * 30 + (p.deg ?? 15)
    return {
      id, name: id, lonTropical: lon, lonSidereal: lon, latitude: 0, speed: 1, isRetro: false,
      isCombust: !!p.combust, rashi: p.rashi, rashiName: String(p.rashi), degree: p.deg ?? 15,
      totalDegree: lon, nakshatraIndex: 0, nakshatraName: '', pada: 1, dignity: p.dignity ?? 'neutral',
    } as unknown as GrahaData
  })
  const lagnas = { ascRashi, ascDegree: (ascRashi - 1) * 30 + ascDeg, ascDegreeInRashi: ascDeg, cusps: [] } as unknown as LagnaData
  return { grahas, lagnas }
}

const names = (c: ReturnType<typeof chart>, gender?: 'male' | 'female') =>
  detectYogas(c.grahas, c.lagnas, { gender }).map(y => y.name)

const latin = /[A-Za-z]{3,}/
function expectHindi(c: ReturnType<typeof chart>, gender?: 'male' | 'female') {
  for (const y of detectYogas(c.grahas, c.lagnas, { gender })) {
    expect(yogaNameHi(y.name), y.name).not.toMatch(latin)
    expect(yogaDescriptionHi(y.description), y.description).not.toMatch(latin)
    expect(yogaEffectHi(y.name, y.effect), y.name).not.toMatch(latin)
  }
}

describe('Nabhasa — Ashraya', () => {
  it('Rajju when all seven are in movable signs', () => {
    const c = chart(2, { Su: { rashi: 1 }, Mo: { rashi: 4 }, Ma: { rashi: 7 }, Me: { rashi: 10 }, Ju: { rashi: 1 }, Ve: { rashi: 4 }, Sa: { rashi: 7 } })
    expect(names(c)).toContain('Rajju Yoga')
    expect(names(c)).not.toContain('Kedara Yoga') // Sankhya yields to other Nabhasa yogas
    expectHindi(c)
  })
  it('Musala for fixed signs, Nala for dual signs', () => {
    expect(names(chart(1, { Su: { rashi: 2 }, Mo: { rashi: 5 }, Ma: { rashi: 8 }, Me: { rashi: 11 }, Ju: { rashi: 2 }, Ve: { rashi: 5 }, Sa: { rashi: 8 } }))).toContain('Musala Yoga')
    expect(names(chart(1, { Su: { rashi: 3 }, Mo: { rashi: 6 }, Ma: { rashi: 9 }, Me: { rashi: 12 }, Ju: { rashi: 3 }, Ve: { rashi: 6 }, Sa: { rashi: 9 } }))).toContain('Nala Yoga')
  })
})

describe('Nabhasa — Dala', () => {
  it('Mala when benefics alone hold three kendras', () => {
    const c = chart(1, { Mo: { rashi: 1 }, Ju: { rashi: 4 }, Ve: { rashi: 7 }, Me: { rashi: 8 }, Su: { rashi: 9 }, Ma: { rashi: 11 }, Sa: { rashi: 12 } })
    const mala = detectYogas(c.grahas, c.lagnas).find(y => y.name === 'Mala Yoga')
    expect(mala?.houses).toEqual([1, 4, 7])
    expectHindi(c)
  })
  it('Sarpa when malefics alone hold three kendras', () => {
    const c = chart(1, { Su: { rashi: 1 }, Ma: { rashi: 4 }, Sa: { rashi: 10 }, Mo: { rashi: 2 }, Ju: { rashi: 5 }, Ve: { rashi: 9 }, Me: { rashi: 12 } })
    expect(names(c)).toContain('Sarpa Yoga')
    expectHindi(c)
  })
  it('no Mala when a malefic shares one of the kendras', () => {
    const c = chart(1, { Mo: { rashi: 1 }, Ju: { rashi: 4 }, Ve: { rashi: 7 }, Sa: { rashi: 7 }, Me: { rashi: 8 }, Su: { rashi: 9 }, Ma: { rashi: 11 } })
    expect(names(c)).not.toContain('Mala Yoga')
  })
})

describe('Nabhasa — Akriti', () => {
  const H = (asc: Rashi, houses: number[]) => {
    const r = (h: number) => (((asc - 1 + h - 1) % 12) + 1) as Rashi
    const ids = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const
    return chart(asc, Object.fromEntries(ids.map((id, i) => [id, { rashi: r(houses[i % houses.length]) }])) as never)
  }
  const cases: [string, number[]][] = [
    ['Gada Yoga', [4, 7]],
    ['Shakata Nabhasa Yoga', [1, 7]],
    ['Vihaga Yoga', [4, 10]],
    ['Shringataka Yoga', [1, 5, 9]],
    ['Hala Yoga', [3, 7, 11]],
    ['Kamala Yoga', [1, 4, 7, 10]],
    ['Vapi Yoga', [2, 5, 8, 11]],
    ['Yupa Yoga', [1, 2, 3, 4]],
    ['Shara Yoga', [4, 5, 6, 7]],
    ['Shakti Yoga', [7, 8, 9, 10]],
    ['Danda Yoga', [10, 11, 12, 1]],
    ['Nauka Yoga', [1, 2, 3, 4, 5, 6, 7]],
    ['Kuta Yoga', [4, 5, 6, 7, 8, 9, 10]],
    ['Chhatra Yoga', [7, 8, 9, 10, 11, 12, 1]],
    ['Chapa Yoga', [10, 11, 12, 1, 2, 3, 4]],
    ['Ardha Chandra Yoga', [2, 3, 4, 5, 6, 7, 8]],
    ['Chakra Yoga', [1, 3, 5, 7, 9, 11]],
    ['Samudra Yoga', [2, 4, 6, 8, 10, 12]],
  ]
  for (const [name, houses] of cases) {
    it(`${name} for houses ${houses.join(', ')}`, () => {
      const c = H(5, houses)
      expect(names(c)).toContain(name)
      expectHindi(c)
    })
  }
  it('does not claim a 4-house shape when one house in it is empty', () => {
    expect(names(H(5, [1, 2, 4]))).not.toContain('Yupa Yoga')
  })
  it('Vajra: benefics in 1 and 7, malefics in 4 and 10', () => {
    const c = chart(1, { Mo: { rashi: 1 }, Me: { rashi: 1 }, Ju: { rashi: 7 }, Ve: { rashi: 7 }, Su: { rashi: 4 }, Ma: { rashi: 10 }, Sa: { rashi: 10 } })
    expect(names(c)).toContain('Vajra Yoga')
    expect(names(c)).not.toContain('Yava Yoga')
    expectHindi(c)
  })
  it('Yava: malefics in 1 and 7, benefics in 4 and 10', () => {
    const c = chart(1, { Su: { rashi: 1 }, Ma: { rashi: 7 }, Sa: { rashi: 7 }, Mo: { rashi: 4 }, Me: { rashi: 4 }, Ju: { rashi: 10 }, Ve: { rashi: 10 } })
    expect(names(c)).toContain('Yava Yoga')
    expectHindi(c)
  })
})

describe('Wealth yogas in the main list', () => {
  it('Lakshmi: 9th lord exalted in a kendra, Lagna lord unafflicted', () => {
    // Aries Lagna: 9th lord Jupiter exalted in Cancer (H4); Mars in Aries (H1).
    const c = chart(1, { Ju: { rashi: 4, dignity: 'exalted' }, Ma: { rashi: 1, dignity: 'own' }, Su: { rashi: 2 }, Mo: { rashi: 3 }, Me: { rashi: 2 }, Ve: { rashi: 12 }, Sa: { rashi: 11 } })
    expect(names(c)).toContain('Lakshmi Yoga')
    expectHindi(c)
  })
  it('no Lakshmi when the Lagna lord is debilitated', () => {
    const c = chart(1, { Ju: { rashi: 4, dignity: 'exalted' }, Ma: { rashi: 4, dignity: 'debilitated' }, Su: { rashi: 2 }, Mo: { rashi: 3 }, Me: { rashi: 2 }, Ve: { rashi: 12 }, Sa: { rashi: 11 } })
    expect(names(c)).not.toContain('Lakshmi Yoga')
  })
  it('Vasumati: Jupiter, Venus, Mercury in upachayas from the Lagna', () => {
    const c = chart(1, { Ju: { rashi: 3 }, Ve: { rashi: 10 }, Me: { rashi: 11 }, Su: { rashi: 11 }, Mo: { rashi: 1 }, Ma: { rashi: 5 }, Sa: { rashi: 8 } })
    const v = detectYogas(c.grahas, c.lagnas).find(y => y.name === 'Vasumati Yoga')
    expect(v?.description).toMatch(/from the Lagna/)
    expectHindi(c)
  })
  it('Mahabhagya: male day birth with Lagna, Sun, Moon in odd signs; needs gender', () => {
    // Aries Lagna; Sun in Aquarius (H11) is above the horizon, so a day birth. Lagna, Sun, Moon in Aries, Aquarius, Gemini.
    const c = chart(1, { Su: { rashi: 11 }, Mo: { rashi: 3 }, Ma: { rashi: 2 }, Me: { rashi: 12 }, Ju: { rashi: 6 }, Ve: { rashi: 10 }, Sa: { rashi: 4 } })
    expect(names(c, 'male')).toContain('Mahabhagya Yoga')
    expect(names(c)).not.toContain('Mahabhagya Yoga')
    expect(names(c, 'female')).not.toContain('Mahabhagya Yoga')
    expectHindi(c, 'male')
  })
  it('Daridra: 11th lord in a dusthana; cancelled when own or exalted there', () => {
    // Aries Lagna: 11th lord Saturn in Virgo (H6).
    const base = { Su: { rashi: 2 }, Mo: { rashi: 3 }, Ma: { rashi: 4 }, Me: { rashi: 5 }, Ju: { rashi: 1 }, Ve: { rashi: 7 } } as const
    const c = chart(1, { ...base, Sa: { rashi: 6 } })
    expect(names(c)).toContain('Daridra Yoga')
    expectHindi(c)
    // Taurus Lagna: 11th lord Jupiter in Sagittarius (H8) is in its own sign there → cancelled.
    const taurus = { Su: { rashi: 3 }, Mo: { rashi: 4 }, Ma: { rashi: 5 }, Me: { rashi: 3 }, Ve: { rashi: 2 }, Sa: { rashi: 11 } } as const
    expect(names(chart(2, { ...taurus, Ju: { rashi: 9 } }))).toContain('Daridra Yoga')
    expect(names(chart(2, { ...taurus, Ju: { rashi: 9, dignity: 'own' } }))).not.toContain('Daridra Yoga')
  })
})
