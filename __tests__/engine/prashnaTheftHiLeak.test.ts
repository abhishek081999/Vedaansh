// __tests__/engine/prashnaTheftHiLeak.test.ts
// Chora praśna (theft and recovery), checked against the book's
// Illustrations No. 1 and 2 (New Delhi, 1996). Pure data only.

import { describe, expect, it } from 'vitest'
import { navamshaSign, readTheft, theftSections, type TheftChart } from '@/lib/engine/prashnaTheft'
import type { Dignity, GrahaData, GrahaId } from '@/types/astrology'

const LATIN_WORD = /[A-Za-z]{4,}/
const g = (id: GrahaId, rashi: number, degree: number, extra: Partial<GrahaData> = {}) => {
  const lon = (rashi - 1) * 30 + degree
  return { id, rashi, degree, lonSidereal: lon, nakshatraIndex: Math.floor(lon / (360 / 27)), speed: 1, isRetro: false, isCombust: false, dignity: 'neutral' as Dignity, ...extra } as GrahaData
}
const m = (d: number, min: number) => d + min / 60

// Illustration No. 1: 4:05 PM, 30 March 1996. Leo 26°05′; Rs 2.1 lakh cash and jewellery, not recovered.
const one: TheftChart = {
  ascRashi: 5, ascDegree: 120 + m(26, 5), isDay: true, latitude: 28.6,
  grahas: [
    g('Su', 12, m(16, 12), { speed: 0.99 }),
    g('Mo', 4, m(23, 10), { speed: 13, dignity: 'own' }),
    g('Ma', 12, m(10, 43), { speed: 0.75, dignity: 'friend' }),
    g('Me', 12, m(18, 25), { speed: 1.2, dignity: 'debilitated' }),
    g('Ju', 9, m(21, 59), { speed: 0.1, dignity: 'own' }),
    g('Ve', 2, m(2, 5), { speed: 1.2, dignity: 'own' }),
    g('Sa', 12, m(5, 14), { speed: 0.12 }),
    g('Ra', 6, m(23, 22), { speed: -0.05, isRetro: true }),
    g('Ke', 12, m(23, 22), { speed: -0.05, isRetro: true }),
  ],
}

// Illustration No. 2: 4:27 PM, 7 September 1996. Capricorn 11°39′; gold jewellery, lost for ever.
const two: TheftChart = {
  ascRashi: 10, ascDegree: 270 + m(11, 39), isDay: true, latitude: 28.6,
  grahas: [
    g('Su', 5, m(21, 16), { speed: 0.97, dignity: 'great_enemy' }),
    g('Mo', 3, m(20, 52), { speed: 13.5 }),
    g('Ma', 4, m(4, 41), { speed: 0.6, dignity: 'debilitated' }),
    g('Me', 6, m(9, 8), { speed: -0.5, isRetro: true, dignity: 'exalted' }),
    g('Ju', 9, m(14, 2), { speed: 0.02, dignity: 'own' }),
    g('Ve', 4, m(6, 27), { speed: 1.1, dignity: 'enemy' }),
    g('Sa', 12, m(11, 39), { speed: -0.03, isRetro: true }),
    g('Ra', 6, m(14, 26), { speed: -0.05, isRetro: true }),
    g('Ke', 12, m(14, 26), { speed: -0.05, isRetro: true }),
  ],
}

// Illustration No. 4: 5:00 PM, 20 November 1992. Aries 28°26′; a missing calf, found three days later in a temple.
const four: TheftChart = {
  ascRashi: 1, ascDegree: m(28, 26), isDay: true, latitude: 28.6,
  grahas: [
    g('Su', 8, m(4, 39), { speed: 1 }),
    g('Mo', 6, m(14, 13), { speed: 13 }),
    g('Ma', 4, m(3, 23), { speed: 0.3, dignity: 'debilitated' }),
    g('Me', 8, m(8, 3), { speed: -0.4, isRetro: true }),
    g('Ju', 6, m(14, 14), { speed: 0.15 }),
    g('Ve', 9, m(14, 35), { speed: 1.2 }),
    g('Sa', 10, m(19, 6), { speed: 0.1, dignity: 'own' }),
    g('Ra', 8, m(27, 55), { speed: -0.05, isRetro: true }),
    g('Ke', 2, m(27, 55), { speed: -0.05, isRetro: true }),
  ],
}

const ids = (r: ReturnType<typeof readTheft>) => new Map(r.groups.flatMap(x => x.items).map(i => [i.id, i]))

describe('Illustration No. 1', () => {
  const r = readTheft(one)
  const it_ = ids(r)

  it('navamsha Lagna is Scorpio, an even sign', () => {
    expect(r.navLagna).toBe(8)
    expect(navamshaSign(one.ascDegree)).toBe(8)
  })
  it('chorgrahas Saturn (7th lord) and Venus in a kendra; Venus points south-east', () => {
    expect(r.chorgrahas).toEqual(expect.arrayContaining(['Sa', 'Ve']))
    expect(r.chorgraha).toBe('Ve')
    expect(it_.get('direction')?.text).toMatch(/south-east/)
  })
  it('7th lord in Pisces: more than one thief; Leo: by day', () => {
    expect(r.thieves).toBe('many')
    expect(it_.get('time')?.text).toMatch(/by day/)
  })
  it('notorious (Saturn on Jupiter) with a past record (Saturn–Mars ishraf); Sun as Lagna lord: kshatriya', () => {
    expect(it_.has('notorious')).toBe(true)
    expect(it_.has('l7-ma-ishraf')).toBe(true)
    expect(it_.get('varna')?.text).toMatch(/kshatriya/)
  })
  it('fixed Lagna: not recovered', () => {
    expect(it_.has('fixed')).toBe(true)
    expect(r.recovery.verdict).toBe('unlikely')
  })
})

describe('Illustration No. 2', () => {
  const r = readTheft(two)
  const it_ = ids(r)

  it('Lagna lord Saturn in the 3rd: a theft query', () => {
    expect(it_.has('ll-dusthana')).toBe(true)
    expect(r.theftSigns).toBeGreaterThan(0)
  })
  it('navamsha Lagna Aries; its lord Mars debilitated in the 7th: lost for ever', () => {
    expect(r.navLagna).toBe(1)
    expect(r.recovery.lostForever).toBe(true)
    expect(r.recovery.verdict).toBe('unlikely')
  })
  it('purna ithsala of the 7th lord Moon with the 8th lord Sun: permanent loss', () => {
    expect(it_.has('l7-l8')).toBe(true)
  })
  it('7th lord in the 6th: an outsider, out of enmity; movable Lagna agrees', () => {
    expect(it_.get('l7-house')?.text).toMatch(/outsider/)
    expect(it_.get('who-sign')?.text).toMatch(/outsider/)
  })
  it('Jupiter on the 7th lord: public, main entrance; Moon aspected by Jupiter: a higher place', () => {
    expect(it_.get('mode-Ju')?.text).toMatch(/public/)
    expect(it_.get('entry')?.text).toMatch(/main entrance/)
    expect(it_.get('moon-Ju')?.text).toMatch(/raised or high/)
  })
  it('Capricorn at Delhi: medium size; Sun in the 8th: about 36', () => {
    expect(it_.get('size')?.text).toMatch(/medium/)
    expect(it_.get('age-sun')?.text).toMatch(/about 36 years/)
  })
})

describe('class method (docs/research/prashna-theft-class.md)', () => {
  it('chart 1: Venus (3rd lord) beats Saturn (6th lord), so an insider; Lagna and 2nd lords in the 8th, goods gone', () => {
    const r = readTheft(one), it_ = ids(r)
    expect(r.party).toBe('insider')
    expect(it_.has('ll-l2-8')).toBe(true)
    expect(it_.has('many-items')).toBe(true)
    expect(it_.has('hidden-record')).toBe(true)
    expect(it_.has('police-stalled')).toBe(true)
    expect(it_.get('time-sun')?.text).toMatch(/afternoon/)
  })
  it('chart 2: Moon in the 6th under Jupiter, open robbery; exalted 6th lord, an outsider; 10th lord with the thief', () => {
    const r = readTheft(two), it_ = ids(r)
    expect(it_.has('enmity')).toBe(true)
    expect(it_.has('dacoity')).toBe(true)
    expect(r.party).toBe('outsider')
    expect(it_.has('police-futile')).toBe(true)
  })
  it('Arudha: an explicit sign overrides the Arudha Lagna', () => {
    expect(ids(readTheft({ ...two, arudhaRashi: 3 })).get('arudha')?.text).toMatch(/dual: not far/)
    expect(ids(readTheft({ ...two, arudhaRashi: 1 })).get('arudha')?.text).toMatch(/movable: it has gone far/)
  })
})

describe('Krishneeyam (pp. 233–235)', () => {
  it('chart 1: Jupiter aspects Leo from Sagittarius (the book overlooks it): gold set with stones', () => {
    const k = ids(readTheft(one)).get('krishneeyam')?.text
    expect(k).toMatch(/Leo Lagna/)
    expect(k).toMatch(/gold ornament set with stones/)
  })
  it('chart 4: Mars, Moon and Saturn reach Aries through its lord: buffaloes and goats', () => {
    const k = ids(readTheft(four)).get('krishneeyam')?.text
    expect(k).toMatch(/buffaloes/)
    expect(k).toMatch(/goats/)
  })
  it('a planet in the Lagna is read from the in-Lagna rows', () => {
    const k = ids(readTheft({ ...two, ascRashi: 5, ascDegree: 125, grahas: two.grahas.map(x => (x.id === 'Ju' ? g('Ju', 5, 10) : x)) })).get('krishneeyam')?.text
    expect(k).toMatch(/silver/)
  })
})

describe('class additions', () => {
  it('Moon in the 12th: came about a loss, not counted as a theft sign', () => {
    const r = readTheft(one), it_ = ids(r)
    expect(it_.has('moon-12')).toBe(true)
    expect(r.groups.find(x => x.id === 'query')!.items.length).toBeGreaterThan(r.theftSigns)
  })
  it('fixed Lagna with a fixed navamsha keeps it close, in the family', () => {
    expect(ids(readTheft(one)).get('vargottama')?.text).toMatch(/fixed navamsha/)
    expect(ids(readTheft(two)).has('vargottama')).toBe(false)
  })
})

describe('rules', () => {
  it('Moon in the Lagna with Mars in the 7th is misplaced, unless the Sun is in 4, 8 or 12', () => {
    const base: TheftChart = {
      ascRashi: 1, ascDegree: 10,
      grahas: [g('Su', 2, 5), g('Mo', 1, 12), g('Ma', 7, 3), g('Me', 2, 9), g('Ju', 9, 3), g('Ve', 3, 3), g('Sa', 11, 3), g('Ra', 6, 1), g('Ke', 12, 1)],
    }
    expect(ids(readTheft(base)).has('mo1-ma7')).toBe(true)
    const broken = { ...base, grahas: base.grahas.map(x => (x.id === 'Su' ? g('Su', 4, 5) : x)) }
    expect(ids(readTheft(broken)).has('mo1-ma7-broken')).toBe(true)
  })
  it('distance: navamsha beyond 5 adds 13 km each', () => {
    const r = readTheft({ ...two, ascDegree: 270 + 25 })
    expect(ids(r).get('distance')?.text).toMatch(/about 39 km/)
  })
})

describe('Hindi', () => {
  it('readings carry no English words', () => {
    for (const c of [one, two, four]) {
      const r = readTheft(c, 'hi')
      for (const gr of r.groups) {
        expect(gr.title).not.toMatch(LATIN_WORD)
        for (const i of gr.items) expect(i.text, i.id).not.toMatch(LATIN_WORD)
      }
    }
  })
  it('reference sections match in shape', () => {
    const en = theftSections('en'), hi = theftSections('hi')
    expect(hi.map(s => s.id)).toEqual(en.map(s => s.id))
    hi.forEach((s, i) => {
      expect(s.rows?.length).toBe(en[i].rows?.length)
      expect(s.points?.length).toBe(en[i].points?.length)
      for (const str of [s.title, ...(s.rows ?? []).flatMap(r => [r.term, r.text]), ...(s.points ?? [])]) expect(str).not.toMatch(LATIN_WORD)
    })
  })
})
