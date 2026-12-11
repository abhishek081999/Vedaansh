// __tests__/engine/prashnaSicknessHiLeak.test.ts
// Roga praśna (sickness and recovery), checked against the book's
// Illustrations No. 2–6 (New Delhi, 1995–96). Pure data only.

import { describe, expect, it } from 'vitest'
import { bodyPart36, cureDays, dreshkanaNumber, dreshkanaZone, lookOf, onsetNakshatra, readSickness, sicknessSections, type SicknessChart } from '@/lib/engine/prashnaSickness'
import { NAKSHATRA_NAMES, type Dignity, type GrahaData, type GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const SPEED: Record<string, number> = { Su: 1, Mo: 13, Ma: 0.6, Me: 1.3, Ju: 0.1, Ve: 1.2, Sa: 0.05, Ra: -0.05, Ke: -0.05 }
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  const retro = extra.isRetro ?? (id === 'Ra' || id === 'Ke')
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: retro ? -Math.abs(SPEED[id]) / 2 : SPEED[id], isRetro: retro, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// No. 2: 11:45 AM, 24 July 1995. Virgo 18°25′; aortic aneurysm, emergency surgery, relapse later.
const two: SicknessChart = {
  ascRashi: 6, ascDegree: 150 + m(18, 25), isDay: true, paksha: 'krishna',
  grahas: [
    g('Su', 4, m(7, 6)), g('Mo', 2, m(29, 46), { dignity: 'exalted' }), g('Ma', 6, m(7, 54)),
    g('Me', 4, m(2, 39)), g('Ju', 8, m(11, 53), { isRetro: true }), g('Ve', 3, m(29, 28)),
    g('Sa', 12, m(0, 42), { isRetro: true }), g('Ra', 7, m(7, 33)), g('Ke', 1, m(7, 33)),
  ],
}
// No. 3: 8:05 AM, 3 March 1995. Pisces 15°53′; cataract surgery, sight restored.
const three: SicknessChart = {
  ascRashi: 12, ascDegree: 330 + m(15, 53), isDay: true, paksha: 'shukla',
  grahas: [
    g('Su', 11, m(18, 15)), g('Mo', 12, m(7, 51)), g('Ma', 4, m(22, 21), { isRetro: true, dignity: 'debilitated' }),
    g('Me', 10, m(21, 12)), g('Ju', 8, m(20, 17)), g('Ve', 10, m(6, 26)),
    g('Sa', 11, m(20, 52), { dignity: 'moolatrikona' }), g('Ra', 7, m(13, 4)), g('Ke', 1, m(13, 4)),
  ],
}
// No. 4: 2:25 PM, 18 May 1996. Virgo 4°09′; coma after a miscarriage; died 21 May.
const four: SicknessChart = {
  ascRashi: 6, ascDegree: 150 + m(4, 9), isDay: true, paksha: 'krishna',
  grahas: [
    g('Su', 2, m(3, 53)), g('Mo', 2, m(14, 1), { dignity: 'exalted' }), g('Ma', 1, m(17, 50), { dignity: 'moolatrikona' }),
    g('Me', 1, m(28, 46), { isRetro: true }), g('Ju', 9, m(23, 33), { isRetro: true, dignity: 'own' }), g('Ve', 3, m(4, 25)),
    g('Sa', 12, m(10, 37)), g('Ra', 6, m(22, 43)), g('Ke', 12, m(22, 43)),
  ],
}
// No. 5: 6:00 PM, 24 April 1996. Libra 0°39′; gall-bladder stone, pancreas damage; died 11 July.
const five: SicknessChart = {
  ascRashi: 7, ascDegree: 180 + m(0, 39), isDay: true, paksha: 'shukla',
  grahas: [
    g('Su', 1, m(10, 47), { dignity: 'exalted' }), g('Mo', 3, m(26, 19)), g('Ma', 1, m(0, 2), { dignity: 'moolatrikona' }),
    g('Me', 2, m(0, 47)), g('Ju', 9, m(23, 41), { dignity: 'own' }), g('Ve', 2, m(24, 1), { dignity: 'own' }),
    g('Sa', 12, m(8, 11)), g('Ra', 6, m(23, 10)), g('Ke', 12, m(23, 10)),
  ],
}
// No. 6: 6:00 PM, 30 July 1996. Aries 13°20′; myasthenia gravis, recovered.
const six: SicknessChart = {
  ascRashi: 1, ascDegree: m(13, 20), isDay: true, paksha: 'shukla',
  grahas: [
    g('Su', 4, m(13, 47)), g('Mo', 10, m(14, 56)), g('Ma', 3, m(9, 23)),
    g('Me', 5, m(2, 40)), g('Ju', 9, m(15, 52), { isRetro: true, dignity: 'own' }), g('Ve', 3, m(0, 4)),
    g('Sa', 12, m(13, 28), { isRetro: true }), g('Ra', 6, m(16, 10)), g('Ke', 12, m(16, 10)),
  ],
}

// No. 1: 12:33 PM, 1 September 1995. Scorpio 9°42′; cancer of the right jaw, later the left eye failed.
const one: SicknessChart = {
  ascRashi: 8, ascDegree: 210 + m(9, 42), isDay: true, paksha: 'shukla',
  grahas: [
    g('Su', 5, m(14, 36), { dignity: 'own' }), g('Mo', 8, m(0, 27), { dignity: 'debilitated' }), g('Ma', 7, m(2, 15)),
    g('Me', 6, m(10, 20), { dignity: 'exalted' }), g('Ju', 8, m(13, 2)), g('Ve', 5, m(17, 41)),
    g('Sa', 11, m(28, 33), { isRetro: true, dignity: 'own' }), g('Ra', 7, m(3, 47)), g('Ke', 1, m(3, 47)),
  ],
}

const ids = (r: ReturnType<typeof readSickness>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('helpers', () => {
  it('onset nakshatra: Ardra Lagna, Moon in Moola gives Mrigashira (the chapter\'s example)', () => {
    expect(onsetNakshatra(5, 18)).toBe(4)
  })
  it('Varaha Mihira cure days', () => {
    expect(cureDays(4)).toBe(30)
    expect(cureDays(9)).toBe(20)
    expect(cureDays(3)).toBe(7)
    expect(cureDays(26)).toBe('prolonged')
    expect(cureDays(5)).toBe('grave')
  })
  it('looks from the Sun in Aries: Pisces up, Taurus sideways, Aries down', () => {
    expect(lookOf(12, 1)).toBe('up')
    expect(lookOf(4, 1)).toBe('up')
    expect(lookOf(2, 1)).toBe('side')
    expect(lookOf(10, 1)).toBe('side')
    expect(lookOf(1, 1)).toBe('down')
    expect(lookOf(9, 1)).toBe('down')
    expect(lookOf(3, 1)).toBeNull()
  })
  it('dreshkana zones', () => {
    expect(dreshkanaZone(8)).toBe('head')
    expect(dreshkanaZone(15)).toBe('trunk')
    expect(dreshkanaZone(25)).toBe('lower')
  })
})

describe('Illustration No. 2 (aortic aneurysm)', () => {
  const r = readSickness(two), it_ = ids(r)
  it('dual Lagna with retrograde 6th lord Saturn in the 7th: disease other than suspected, relapse', () => {
    expect(r.diagnosis).toBe('other')
    expect(it_.has('retro-7')).toBe(true)
    expect(it_.has('l4-l7-retro')).toBe(true)
  })
  it('8th lord Mars in the Lagna: doctor errs; Lagna lord Mercury in ithsala with the 8th lord', () => {
    expect(it_.has('malefic-1')).toBe(true)
    expect(it_.has('ll-l8-ith')).toBe(true)
    expect(r.grave).toBeGreaterThan(0)
  })
  it('critical: recovery unlikely', () => {
    expect(r.recovery.verdict).toBe('unlikely')
  })
})

describe('Illustration No. 3 (cataract, sight restored)', () => {
  const r = readSickness(three), it_ = ids(r)
  it('benefics in kendras and trikonas, a competent doctor: recovery likely, no grave sign', () => {
    expect(r.recovery.verdict).toBe('likely')
    expect(it_.has('diagnosis-right')).toBe(true)
    expect(r.grave).toBe(0)
  })
  it('10th lord Jupiter in ithsala with 7th lord Mercury is flagged', () => {
    expect(it_.has('l10-l7')).toBe(true)
  })
})

describe('Illustration No. 4 (coma; died)', () => {
  const r = readSickness(four), it_ = ids(r)
  it('dual Lagna with the 7th lord retrograde; retrograde Jupiter in the 4th changes the treatment', () => {
    expect(r.diagnosis).toBe('other')
    expect(it_.has('retro-4')).toBe(true)
  })
  it('Lagna lord in the 8th with the 8th lord; Rahu in the Lagna', () => {
    expect(it_.has('ll-8')).toBe(true)
    expect(it_.has('rahu-1')).toBe(true)
    expect(r.grave).toBeGreaterThan(0)
    expect(r.recovery.verdict).toBe('unlikely')
  })
  it('Lagna at 4° of a dual sign leans fixed: status quo', () => {
    expect(r.lagnaState).toBe('dual-status-quo')
  })
})

describe('Illustration No. 5 (gall-bladder stone; died)', () => {
  const r = readSickness(five), it_ = ids(r)
  it('movable Lagna; Mars has just entered Aries and aspects the Lagna', () => {
    expect(r.lagnaState).toBe('change')
    expect(it_.has('entered-Ma')).toBe(true)
  })
  it('Lagna lord Venus in the 8th; malefics in the 6th', () => {
    expect(it_.has('ll-8')).toBe(true)
    expect(it_.has('s-mal-6')).toBe(true)
    expect(r.recovery.verdict).toBe('unlikely')
  })
  it('onset star by the Lagna–Moon count is Revati, as the book records', () => {
    expect(r.onsetNakshatra).toBe(26)
    expect(it_.get('onset-nak')?.text).toMatch(/Revati/)
  })
})

describe('Illustration No. 6 (myasthenia gravis; recovered)', () => {
  const r = readSickness(six), it_ = ids(r)
  it('Lagna lord Mars in ithsala with 10th lord Saturn: the treatment fits; recovery likely', () => {
    expect(it_.has('ll-l10')).toBe(true)
    expect(r.recovery.verdict).toBe('likely')
    expect(r.grave).toBe(0)
  })
  it('Aries: the Lagna lord is also the 8th lord, so the 8th-lord rules are skipped', () => {
    expect(it_.has('ll-trik')).toBe(true)
    expect(it_.has('ll-8')).toBe(false)
  })
})

describe('rules', () => {
  it('afflicted 6th lord in the Lagna: side by the risen degrees', () => {
    // Aries 8°: 6th lord Mercury in Aries under Saturn and Mars.
    const base: SicknessChart = {
      ascRashi: 1, ascDegree: 8,
      grahas: [g('Su', 5, 5), g('Mo', 4, 12), g('Ma', 1, 20), g('Me', 1, 4), g('Ju', 9, 3), g('Ve', 2, 3), g('Sa', 7, 3), g('Ra', 6, 1), g('Ke', 12, 1)],
    }
    expect(ids(readSickness(base)).get('side-l6')?.text).toMatch(/left side/)
    const right = { ...base, grahas: base.grahas.map(x => (x.id === 'Me' ? g('Me', 1, 15) : x)) }
    expect(ids(readSickness(right)).get('side-l6')?.text).toMatch(/right side/)
  })
  it('trisphuta in the last navamsha of Pisces is flagged', () => {
    // Lagna 0 + Moon 0 + Mandi 358 = Pisces 28°.
    const c: SicknessChart = { ...six, ascRashi: 1, ascDegree: 0, mandiLon: 358, grahas: six.grahas.map(x => (x.id === 'Mo' ? g('Mo', 1, 0) : x)) }
    expect(ids(readSickness(c)).get('trisphuta-water')?.text).toMatch(/within a day/)
  })
})

describe('Illustration No. 1 (36-dreshkana body chart)', () => {
  const r = readSickness(one), it_ = ids(r)
  it('Ketu in the 6th falls in dreshkana 16: right jaw; 6th lord Mars in dreshkana 34: left eye', () => {
    expect(r.bodyChart.find(b => b.id === 'Ke')).toMatchObject({ n: 16, part: 'right jaw' })
    expect(r.bodyChart.find(b => b.id === 'Ma')).toMatchObject({ n: 34, part: 'left eye' })
    expect(it_.get('d36-Ke')?.text).toMatch(/right jaw/)
    expect(it_.get('d36-Ma')?.text).toMatch(/left eye/)
  })
  it('numbering helpers', () => {
    expect(dreshkanaNumber(3.8, 219.7)).toBe(16)
    expect(bodyPart36(1)).toBe('head')
    expect(bodyPart36(20)).toBe('navel')
    expect(bodyPart36(26)).toBe('left heart')
  })
  it('22nd dreshkana, 64th navamsha and 85th dwadashamsha are named', () => {
    expect(it_.get('death-points')?.text).toMatch(/22nd dreshkana Gemini/)
  })
})

describe('subtle principles', () => {
  it('No. 2: the Lagna lord\'s closest contact is the 6th lord Saturn', () => {
    expect(ids(readSickness(two)).has('closest-l6')).toBe(true)
  })
  it('No. 4: the Moon in Rohini has the Moon as nakshatra lord, not tied to the 6th or 8th', () => {
    expect(ids(readSickness(four)).get('moon-nak-lord')?.tone).toBe('neutral')
  })
})

describe('birth star', () => {
  it('adds the nakshatra sutra', () => {
    expect(ids(readSickness(six)).has('sutra-nakshatra')).toBe(false)
    expect(ids(readSickness({ ...six, birthNakshatra: 3 })).has('sutra-nakshatra')).toBe(true)
  })
  it('trisphuta on the vipat tara from birth is flagged', () => {
    const c: SicknessChart = { ...six, mandiLon: 100 }
    const tri = ids(readSickness(c)).get('trisphuta')!.text
    const lon = (six.ascDegree + 270 + m(14, 56) + 100) % 360
    const n = Math.floor(lon / (360 / 27))
    expect(tri).toContain(NAKSHATRA_NAMES[n])
    expect(ids(readSickness({ ...c, birthNakshatra: (n + 25) % 27 })).get('trisphuta-birth')?.text).toMatch(/vipat/)
  })
  it('Varaha grave rule: grave onset star, vadha/vipat tara, Moon 8th from the birth sign', () => {
    // Libra Lagna in Vishakha, Moon in Purva Phalguni: onset Ardra. Birth Shravana (Capricorn): Ardra is vipat, Leo is 8th.
    const c: SicknessChart = {
      ascRashi: 7, ascDegree: 205,
      grahas: [g('Su', 4, 10), g('Mo', 5, 20), g('Ma', 3, 5), g('Me', 4, 20), g('Ju', 9, 3), g('Ve', 6, 3), g('Sa', 11, 3), g('Ra', 2, 1), g('Ke', 8, 1)],
    }
    expect(readSickness(c).onsetNakshatra).toBe(5)
    expect(ids(readSickness(c)).has('varaha-grave')).toBe(false)
    const r = ids(readSickness({ ...c, birthNakshatra: 21, birthPada: 1 }))
    expect(r.has('varaha-grave')).toBe(true)
    expect(r.has('onset-tara')).toBe(true)
  })
  it('natural malefic 6th lord in the Lagna on the natal Moon', () => {
    // Pisces Lagna: 6th lord Sun in Pisces aspects Virgo; birth Hasta (Virgo).
    const c: SicknessChart = {
      ascRashi: 12, ascDegree: 335,
      grahas: [g('Su', 12, 10), g('Mo', 3, 20), g('Ma', 3, 5), g('Me', 1, 20), g('Ju', 9, 3), g('Ve', 2, 3), g('Sa', 11, 3), g('Ra', 2, 1), g('Ke', 8, 1)],
    }
    expect(ids(readSickness({ ...c, birthNakshatra: 12 })).has('l6-natal-moon')).toBe(true)
  })
})

describe('extra inputs', () => {
  // Libra Lagna in Vishakha, Moon in Purva Phalguni: onset Ardra, a grave star.
  const libra: SicknessChart = {
    ascRashi: 7, ascDegree: 205,
    grahas: [g('Su', 4, 10), g('Mo', 5, 20), g('Ma', 3, 5), g('Me', 4, 20), g('Ju', 9, 3), g('Ve', 6, 3), g('Sa', 11, 3), g('Ra', 2, 1), g('Ke', 8, 1)],
  }
  it('Varaha: grave star on a Tuesday and a rikta tithi completes the rule', () => {
    const it_ = ids(readSickness({ ...libra, onsetWeekday: 2, onsetTithi: 24 }))
    expect(it_.has('varaha-day-tithi')).toBe(true)
  })
  it('Varaha: a Monday leaves it incomplete, and blocks the birth-star rule too', () => {
    const it_ = ids(readSickness({ ...libra, onsetWeekday: 1, onsetTithi: 9, birthNakshatra: 21 }))
    expect(it_.has('varaha-day-tithi')).toBe(false)
    expect(it_.has('varaha-not-met')).toBe(true)
    expect(it_.has('varaha-grave')).toBe(false)
  })
  it('the touched body part points to its house', () => {
    const r = readSickness({ ...six, touchedHouse: 5 })
    expect(r.seatHouses).toContain(5)
    expect(ids(r).get('house-5')?.text).toMatch(/touched/)
  })
  it('the querist\'s number gives the Arudha and the navamsha sutra', () => {
    const it_ = ids(readSickness({ ...six, arudhaNumber: 10 }))
    expect(it_.has('sutra-navamsha')).toBe(true)
    expect(it_.get('sutra-note')?.text).toMatch(/number 10\), Taurus/)
    expect(ids(readSickness(six)).has('sutra-navamsha')).toBe(false)
  })
  it('No. 28: Saturn in the 4th only in a wedding chart', () => {
    const c: SicknessChart = { ...six, grahas: six.grahas.map(x => (x.id === 'Sa' ? g('Sa', 4, 10) : x)) }
    expect(ids(readSickness(c)).has('s-sa-4-wedding')).toBe(false)
    expect(ids(readSickness({ ...c, weddingChart: true })).has('s-sa-4-wedding')).toBe(true)
  })
})

describe('Hindi', () => {
  it('readings carry no English words', () => {
    for (const c of [one, two, three, four, five, six, { ...six, mandiLon: 100 }, { ...six, mandiLon: 100, birthNakshatra: 21, birthPada: 2, onsetWeekday: 2, onsetTithi: 9, touchedHouse: 3, arudhaNumber: 50, weddingChart: true }]) {
      const r = readSickness(c, 'hi')
      for (const gr of r.groups) {
        expect(gr.title).not.toMatch(LATIN_WORD)
        for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
      }
    }
  })
  it('reference sections match in shape', () => {
    const en = sicknessSections('en'), hi = sicknessSections('hi')
    expect(hi.map(s => s.id)).toEqual(en.map(s => s.id))
    hi.forEach((s, i) => {
      expect(s.rows?.length).toBe(en[i].rows?.length)
      expect(s.points?.length).toBe(en[i].points?.length)
      for (const str of [s.title, ...(s.rows ?? []).flatMap(r => [r.term, r.text]), ...(s.points ?? [])]) expect(str).not.toMatch(LATIN_WORD)
    })
  })
})
