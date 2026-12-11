// __tests__/engine/classicalYogas.test.ts
// Raja yogas from Parashara / Uttarakalamrita / Saravali, Garuda, Lagnadhi,
// Amala from the Moon and Rajabhanga.

import { describe, it, expect } from 'vitest'
import { detectYogas } from '@/lib/engine/yogas'
import { yogaDescriptionHi, yogaEffectHi, yogaNameHi } from '@/lib/engine/locale/yogas.hi'
import type { Dignity, GrahaData, GrahaId, LagnaData, Rashi } from '@/types/astrology'

type Pos = { rashi: Rashi; dignity?: Dignity; deg?: number }
type Seven = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa'

function chart(ascRashi: Rashi, pos: Record<Seven, Pos>, nodes: { Ra?: Rashi; Ke?: Rashi } = {}, ascDeg = 10) {
  const ra = nodes.Ra ?? 1, ke = nodes.Ke ?? 7
  const all: [GrahaId, Pos][] = [...Object.entries(pos) as [GrahaId, Pos][], ['Ra', { rashi: ra as Rashi }], ['Ke', { rashi: ke as Rashi }]]
  const grahas = all.map(([id, p]) => {
    const deg = p.deg ?? 15
    const lon = (p.rashi - 1) * 30 + deg
    return {
      id, name: id, lonTropical: lon, lonSidereal: lon, latitude: 0, speed: 1, isRetro: false, isCombust: false,
      rashi: p.rashi, rashiName: String(p.rashi), degree: deg, totalDegree: lon, nakshatraIndex: 0,
      nakshatraName: '', pada: 1, dignity: p.dignity ?? 'neutral',
    } as unknown as GrahaData
  })
  const lagnas = {
    ascRashi, ascDegree: (ascRashi - 1) * 30 + ascDeg, ascDegreeInRashi: ascDeg, horaLagna: 0, ghatiLagna: 0, cusps: [],
  } as unknown as LagnaData
  return { grahas, lagnas }
}

const yogas = (c: ReturnType<typeof chart>) => detectYogas(c.grahas, c.lagnas)
const latin = /[A-Za-z]{3,}/
function expectHindi(c: ReturnType<typeof chart>) {
  for (const y of yogas(c)) {
    expect(yogaNameHi(y.name), y.name).not.toMatch(latin)
    expect(yogaDescriptionHi(y.description), y.description).not.toMatch(latin)
    expect(yogaEffectHi(y.name, y.effect), y.name).not.toMatch(latin)
  }
}

describe('Raja yogas', () => {
  // Taurus Lagna: Saturn rules the 9th and 10th, here in Aquarius (H10).
  const taurus = (sun: Pos = { rashi: 5 }) => chart(2, {
    Sa: { rashi: 11, dignity: 'moolatrikona' }, Su: sun, Mo: { rashi: 4 }, Ma: { rashi: 3 },
    Me: { rashi: 6, dignity: 'exalted' }, Ju: { rashi: 12, dignity: 'own' }, Ve: { rashi: 2, dignity: 'own' },
  })

  it('Yogakaraka: one planet rules a kendra and a trikona and sits in a kendra', () => {
    const yk = yogas(taurus()).find(y => y.name === 'Yogakaraka Raja Yoga')
    expect(yk?.planets).toEqual(['Sa'])
    expect(yk?.description).toBe('Sa rules H10 and H9, placed in house 10')
    expectHindi(taurus())
  })

  it('Dharma-Karmadhipati when one planet rules the 9th and 10th', () => {
    expect(yogas(taurus()).find(y => y.name === 'Dharma-Karmadhipati Yoga')?.description).toBe('Sa rules both H9 and H10')
  })

  it('Dharma-Karmadhipati by exchange of the 9th and 10th lords', () => {
    // Aries Lagna: Jupiter (9L) in Capricorn, Saturn (10L) in Sagittarius.
    const c = chart(1, { Ju: { rashi: 10, dignity: 'debilitated' }, Sa: { rashi: 9 }, Su: { rashi: 2 }, Mo: { rashi: 3 }, Ma: { rashi: 4 }, Me: { rashi: 2 }, Ve: { rashi: 12 } })
    const dk = yogas(c).find(y => y.name === 'Dharma-Karmadhipati Yoga')
    expect(dk?.description).toMatch(/exchange signs/)
    expect(dk?.strength).toBe('strong')
    expect(yogas(c).filter(y => y.name === 'Raja Yoga' && /H9.*H10|H10.*H9/.test(y.description))).toHaveLength(0)
    expectHindi(c)
  })

  it('Saravali pattern: Venus in Aquarius, Mars in Aries, Jupiter in Cancer', () => {
    const c = chart(3, { Ve: { rashi: 11 }, Ma: { rashi: 1, dignity: 'own' }, Ju: { rashi: 4, dignity: 'exalted' }, Su: { rashi: 2 }, Mo: { rashi: 6 }, Me: { rashi: 2 }, Sa: { rashi: 8 } })
    const sv = yogas(c).find(y => y.description.startsWith('Saravali pattern'))
    expect(sv?.description).toBe('Saravali pattern: Venus in Aquarius, Mars in Aries, Jupiter in Cancer')
    expect(yogaDescriptionHi(sv!.description)).toBe('सारावली योग: शुक्र कुंभ में, मंगल मेष में, गुरु कर्क में')
    expectHindi(c)
  })

  it('three or more exalted planets', () => {
    const c = chart(5, { Su: { rashi: 1, dignity: 'exalted' }, Mo: { rashi: 2, dignity: 'exalted' }, Ju: { rashi: 4, dignity: 'exalted' }, Ma: { rashi: 6 }, Me: { rashi: 1 }, Ve: { rashi: 3 }, Sa: { rashi: 8 } })
    expect(yogas(c).some(y => y.description === '3 planets exalted (Su, Mo, Ju)')).toBe(true)
    expectHindi(c)
  })

  it('Rajabhanga only appears alongside a Raja yoga', () => {
    const spoilt = taurus({ rashi: 7, dignity: 'debilitated' })
    const rb = yogas(spoilt).find(y => y.name === 'Raja Bhanga Yoga')
    expect(rb?.description).toContain('Sun debilitated')
    expectHindi(spoilt)
  })
})

describe('Garuda, Lagnadhi, Amala from the Moon', () => {
  it('Garuda: day birth, waxing Moon, Moon-navamsha lord exalted', () => {
    // Aries Lagna 10°; Sun in Aquarius (above the horizon); Moon at Aries 1° (Aries navamsha, lord Mars); Mars exalted.
    const c = chart(1, { Su: { rashi: 11 }, Mo: { rashi: 1, deg: 1 }, Ma: { rashi: 10, dignity: 'exalted' }, Me: { rashi: 11 }, Ju: { rashi: 3 }, Ve: { rashi: 12, dignity: 'exalted' }, Sa: { rashi: 5 } })
    expect(yogas(c).find(y => y.name === 'Garuda Yoga')?.planets).toEqual(['Mo', 'Ma'])
    expectHindi(c)
  })

  it('no Garuda when the Moon is waning', () => {
    const c = chart(1, { Su: { rashi: 11 }, Mo: { rashi: 7, deg: 1 }, Ma: { rashi: 10, dignity: 'exalted' }, Me: { rashi: 11 }, Ju: { rashi: 3 }, Ve: { rashi: 12 }, Sa: { rashi: 5 } })
    expect(yogas(c).some(y => y.name === 'Garuda Yoga')).toBe(false)
  })

  it('Lagnadhi: benefics in the 6th and 8th, free of malefics', () => {
    const c = chart(1, { Me: { rashi: 6, dignity: 'exalted' }, Ve: { rashi: 6, dignity: 'debilitated' }, Ju: { rashi: 8 }, Su: { rashi: 4 }, Ma: { rashi: 10, dignity: 'exalted' }, Sa: { rashi: 3 }, Mo: { rashi: 1 } })
    expect(yogas(c).find(y => y.name === 'Lagnadhi Yoga')?.planets.sort()).toEqual(['Ju', 'Me', 'Ve'])
    expectHindi(c)
  })

  it('no Lagnadhi when a malefic joins one of the benefics', () => {
    const c = chart(1, { Me: { rashi: 6 }, Ve: { rashi: 6 }, Ju: { rashi: 8 }, Sa: { rashi: 8 }, Su: { rashi: 4 }, Ma: { rashi: 10 }, Mo: { rashi: 1 } })
    expect(yogas(c).some(y => y.name === 'Lagnadhi Yoga')).toBe(false)
  })

  it('Amala from the Moon: only benefics in the 10th from the Moon', () => {
    const c = chart(1, { Mo: { rashi: 3 }, Ve: { rashi: 12, dignity: 'exalted' }, Su: { rashi: 2 }, Ma: { rashi: 5 }, Me: { rashi: 2 }, Ju: { rashi: 9 }, Sa: { rashi: 7 } })
    expect(yogas(c).find(y => y.name === 'Amala Yoga')?.description).toBe('Only helpful planets (Ve) in 10th from Moon')
    expectHindi(c)
  })
})
