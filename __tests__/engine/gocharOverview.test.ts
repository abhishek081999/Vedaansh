// Transit workspace Overview: gochar + Vedha + bindus + Tara + contacts in one pass.

import { describe, expect, it } from 'vitest'
import {
  buildComparison,
  buildGocharOverview,
  buildUpagrahaRows,
  jupiterTone,
  overviewVerdict,
  referenceRashi,
  saturnPhase,
  toVarga,
} from '@/lib/engine/gocharOverview'
import type { ChartOutput, DashaNode, GrahaData, GrahaId, Rashi, UpagrahaData } from '@/types/astrology'

function g(id: GrahaId, lon: number, extra: Partial<GrahaData> = {}): GrahaData {
  return {
    id,
    rashi: (Math.floor(lon / 30) + 1) as Rashi,
    totalDegree: lon,
    lonSidereal: lon,
    degree: lon % 30,
    nakshatraIndex: Math.floor(lon / (360 / 27)),
    isRetro: false,
    isCombust: false,
    ...extra,
  } as GrahaData
}

function node(lord: string, start: string, end: string, children: DashaNode[] = []): DashaNode {
  return { lord, start: new Date(start), end: new Date(end), durationMs: 0, level: 1, isCurrent: false, children }
}

// Natal Moon at 5° Aries (Ashwini, index 0); Lagna Cancer 10°.
const natal = {
  grahas: [g('Su', 100), g('Mo', 5), g('Ma', 200), g('Me', 110), g('Ju', 250), g('Ve', 130), g('Sa', 300), g('Ra', 50), g('Ke', 230)],
  lagnas: { ascRashi: 4, ascDegree: 100, bhriguBindu: 27.5 } as ChartOutput['lagnas'],
  ashtakavarga: {
    bav: { Sa: { planet: 'Sa', bindus: [5, 2, 3, 4, 3, 2, 4, 3, 2, 5, 6, 0], total: 39 } },
    sav: [30, 22, 25, 28, 26, 24, 27, 29, 23, 31, 33, 19],
    savTotal: 337,
  },
  dashas: {
    vimshottari: [
      node('Ju', '2020-01-01', '2036-01-01', [node('Sa', '2026-06-01', '2029-01-01')]),
    ],
  } as unknown as ChartOutput['dashas'],
} satisfies Pick<ChartOutput, 'grahas' | 'lagnas' | 'ashtakavarga' | 'dashas'>

describe('saturnPhase / jupiterTone', () => {
  it('names Sade Sati, Ashtama and Kantaka from the Moon', () => {
    expect(saturnPhase(12)).toBe('sadeSatiRising')
    expect(saturnPhase(1)).toBe('sadeSatiPeak')
    expect(saturnPhase(2)).toBe('sadeSatiSetting')
    expect(saturnPhase(8)).toBe('ashtama')
    expect(saturnPhase(4)).toBe('kantaka')
    expect(saturnPhase(10)).toBe('kantakaMinor')
    expect(saturnPhase(3)).toBeNull()
  })
  it('marks Jupiter helpful in 2/5/7/9/11 and weak in 8/12', () => {
    expect(jupiterTone(9)).toBe('helpful')
    expect(jupiterTone(8)).toBe('weak')
    expect(jupiterTone(1)).toBe('neutral')
  })
})

describe('overviewVerdict', () => {
  it('lets bindus soften or weaken the house verdict', () => {
    expect(overviewVerdict('favourable', 5, false)).toBe('good')
    expect(overviewVerdict('favourable', 2, false)).toBe('mixed')
    expect(overviewVerdict('vedha', 6, false)).toBe('mixed')
    expect(overviewVerdict('unfavourable', 4, false)).toBe('mixed')
    expect(overviewVerdict('unfavourable', 3, true)).toBe('mixed')
    expect(overviewVerdict('unfavourable', 1, false)).toBe('hard')
    expect(overviewVerdict('favourable', undefined, false)).toBe('good')
  })
})

describe('buildGocharOverview', () => {
  // Saturn transiting 2° Aries: over the natal Moon (Sade Sati peak), 4th from Lagna.
  const transit = [
    g('Su', 200), g('Mo', 40), g('Ma', 66), g('Me', 210), g('Ju', 95),
    g('Ve', 220), g('Sa', 2), g('Ra', 330), g('Ke', 150),
  ]
  const ov = buildGocharOverview(natal, transit, new Date('2026-12-10T00:00:00Z'))!

  it('counts every planet from the Moon and the Lagna', () => {
    const sa = ov.rows.find(r => r.id === 'Sa')!
    expect(sa.houseFromMoon).toBe(1)
    expect(sa.houseFromLagna).toBe(10)
    expect(ov.saturn.phase).toBe('sadeSatiPeak')
    expect(ov.jupiter.houseFromMoon).toBe(4)
    expect(ov.rows).toHaveLength(9)
  })

  it('reads BAV, SAV and kakshya for the transited sign', () => {
    const sa = ov.rows.find(r => r.id === 'Sa')!
    expect(sa.bav).toBe(5)
    expect(sa.sav).toBe(30)
    expect(sa.kakshyaLord).toBe('Sa') // 0°–3°45'
    expect(sa.verdict).toBe('mixed') // unfavourable house, 5 bindus
  })

  it('counts Tara and special stars from the birth star', () => {
    const sa = ov.rows.find(r => r.id === 'Sa')!
    expect(sa.starCount).toBe(1)
    expect(sa.specialStar).toBe('janma')
    expect(ov.starWarnings).toContainEqual({ planet: 'Sa', star: 'janma' })
  })

  it('finds slow-planet contacts with natal points within 3°', () => {
    expect(ov.contacts).toContainEqual({ transit: 'Sa', point: 'Mo', orb: 3 })
    // Jupiter 5° from the Lagna degree is outside the orb.
    expect(ov.contacts.some(c => c.transit === 'Ju' && c.point === 'Lagna')).toBe(false)
    // Bhrigu Bindu at 27.5° Aries: Saturn at 2° Taurus would hit it; at 2° Aries it does not.
    expect(ov.contacts.some(c => c.point === 'BhriguBindu')).toBe(false)
  })

  it('reports the running Mahadasha and Antardasha', () => {
    expect(ov.dasha).toMatchObject({ md: 'Ju', ad: 'Sa', mdHouse: 6 })
  })

  it('tallies verdicts', () => {
    expect(ov.counts.good + ov.counts.mixed + ov.counts.hard).toBe(9)
  })

  it('returns null without a natal Moon', () => {
    expect(buildGocharOverview({ ...natal, grahas: [] }, transit)).toBeNull()
  })
})

describe('buildComparison (natal vs transit from Lagna or Moon)', () => {
  const transit = [
    g('Su', 200), g('Mo', 40), g('Ma', 66), g('Me', 210), g('Ju', 95),
    g('Ve', 220), g('Sa', 2), g('Ra', 330), g('Ke', 150),
  ]

  it('uses the Lagna or the Moon sign as house 1', () => {
    expect(referenceRashi(natal.grahas, 4, 'lagna')).toBe(4)
    expect(referenceRashi(natal.grahas, 4, 'moon')).toBe(1)
  })

  it('counts natal and transit houses from the chosen reference', () => {
    const fromLagna = buildComparison(natal.grahas, 4, transit, 'lagna')
    const sa = fromLagna.rows.find(r => r.id === 'Sa')!
    expect(sa.transit.house).toBe(10) // Aries from Cancer
    expect(sa.natal?.house).toBe(8) // natal Saturn at 300° = Aquarius, 8th from Cancer
    const fromMoon = buildComparison(natal.grahas, 4, transit, 'moon')
    expect(fromMoon.rows.find(r => r.id === 'Sa')!.transit.house).toBe(1)
  })

  it('applies the gochar table from the reference', () => {
    // Jupiter in Cancer: 4th from the Moon (unfavourable), 1st from the Lagna (unfavourable too).
    const fromMoon = buildComparison(natal.grahas, 4, transit, 'moon')
    expect(fromMoon.rows.find(r => r.id === 'Ju')!.status).toBe('unfavourable')
    // Mars at 66° = Gemini: 3rd from the Moon in Aries, but Rahu in Pisces (12th) is its Vedha point.
    expect(fromMoon.rows.find(r => r.id === 'Ma')).toMatchObject({ status: 'vedha', vedhaBy: 'Ra' })
    // Counted from the Lagna (Cancer), Mars is 12th: unfavourable.
    const fromLagna = buildComparison(natal.grahas, 4, transit, 'lagna')
    expect(fromLagna.rows.find(r => r.id === 'Ma')!.status).toBe('unfavourable')
  })

  it('flags transits over natal signs', () => {
    const t = buildComparison(natal.grahas, 4, transit, 'moon')
    // Transit Saturn in Aries sits on the natal Moon's sign.
    expect(t.rows.find(r => r.id === 'Sa')!.overNatal).toContain('Mo')
  })

  it('re-places positions in D9', () => {
    // 2° Aries is the first navamsha of a fire sign: Aries.
    expect(toVarga([g('Sa', 2)], 'D9')[0].rashi).toBe(1)
    // 5° Aries is the second navamsha: Taurus.
    expect(toVarga([g('Mo', 5)], 'D9')[0].rashi).toBe(2)
  })
})

describe('buildUpagrahaRows', () => {
  const up = (lon: number): UpagrahaData => ({
    id: 'Gu', name: 'Gulika', lonSidereal: lon, rashi: (Math.floor(lon / 30) + 1) as Rashi,
    rashiName: '', degree: lon % 30, nakshatraName: '', pada: 1,
  })

  it('places natal and transit upagrahas from the reference sign', () => {
    const rows = buildUpagrahaRows({ Gu: up(95) }, { Gu: up(185) }, 4)
    expect(rows).toHaveLength(1)
    expect(rows[0].natal?.house).toBe(1)
    expect(rows[0].transit?.house).toBe(4)
  })

  it('handles a side that is missing', () => {
    const rows = buildUpagrahaRows({ Gu: up(95) }, undefined, 1)
    expect(rows[0].transit).toBeNull()
  })
})
