// __tests__/engine/muhurtaM1.test.ts — Muhurta M1 (Chapter 2) tables and checks
import { describe, it, expect } from 'vitest'
import { ACTIVITY_SPECS } from '@/lib/engine/muhurtaM1/activityTables'
import {
  ABHIJIT, DAY_MUHURTA_LORDS, NAKSHATRA_MUKHA, NAKSHATRA_NATURE, VISHA_GHATI_START,
  analyzeMuhurtaM1, horaLord, karanaOf, natureAllows, pakshaStrength, taraFor, tithiGroup,
  type M1Input,
} from '@/lib/engine/muhurtaM1'

const H = 3_600_000
const NAK_SPAN = 360 / 27

/** A plain Thursday in Magha: Shukla Ekadashi, Pushya, Siddhi yoga, Uttarayana, no dosha at noon. */
function baseInput(over: Partial<M1Input> = {}): M1Input {
  const sunrise = Date.UTC(2027, 0, 14, 1, 0)
  return {
    at: sunrise + 6 * H,
    sunrise,
    sunset: sunrise + 11 * H,
    nextSunrise: sunrise + 24 * H,
    vaar: 4,
    sunLon: 300,
    moonLon: 7 * NAK_SPAN + 5,
    tithi: { number: 11, start: sunrise - 4 * H, end: sunrise + 20 * H },
    nakshatra: { index: 7, start: sunrise - 6 * H, end: sunrise + 18 * H },
    yoga: { number: 16, start: sunrise - 2 * H, end: sunrise + 22 * H },
    karana: { start: sunrise - 4 * H, end: sunrise + 8 * H, half: 0 }, // Vanija
    month: { index: 10, adhika: false, kshaya: false },
    sankrantiDay: false,
    lagnaSign: 2,
    planets: [{ id: 'Ju', sign: 5 }, { id: 'Sa', sign: 4 }],
    natalNak: null,
    nature: null,
    purposes: [],
    ...over,
  }
}

const ids = (input: M1Input) => analyzeMuhurtaM1(input).checks.map(c => `${c.id}:${c.status}`)

describe('Chapter 2 tables', () => {
  it('groups tithis Nanda … Purna and their paksha strength', () => {
    expect([1, 2, 3, 4, 5, 6, 14, 15, 30].map(tithiGroup)).toEqual(
      ['nanda', 'bhadra', 'jaya', 'rikta', 'purna', 'nanda', 'rikta', 'purna', 'purna'],
    )
    expect([3, 8, 13, 18, 23, 28].map(pakshaStrength)).toEqual(['weak', 'medium', 'full', 'full', 'medium', 'weak'])
  })

  it('places every nakshatra in one of the seven natures and three mukhas', () => {
    for (let i = 0; i < 27; i++) {
      expect(NAKSHATRA_NATURE[i]).toBeDefined()
      expect(NAKSHATRA_MUKHA[i]).toBeDefined()
    }
    expect(NAKSHATRA_NATURE[ABHIJIT]).toBe('kshipra')
  })

  it('follows Table 2.9 for karanas, with Vishti on the Bhadra tithis', () => {
    expect(karanaOf(1, 0)).toBe('kimstughna')
    expect(karanaOf(1, 1)).toBe('bava')
    expect(karanaOf(13, 0)).toBe('kaulava')
    expect(karanaOf(29, 1)).toBe('shakuni')
    expect(karanaOf(30, 0)).toBe('chatushpada')
    expect(karanaOf(30, 1)).toBe('naga')
    const vishti = []
    for (let t = 1; t <= 30; t++) for (const h of [0, 1] as const) if (karanaOf(t, h) === 'vishti') vishti.push(`${t}${h ? 'b' : 'a'}`)
    expect(vishti).toEqual(['4b', '8a', '11b', '15a', '18b', '22a', '25b', '29a'])
  })

  it('follows Table 2.7 for hora lords', () => {
    expect([0, 1, 2, 3, 12, 23].map(i => horaLord(0, i))).toEqual(['Su', 'Ve', 'Me', 'Mo', 'Ju', 'Me'])
    expect([0, 1, 10, 23].map(i => horaLord(6, i))).toEqual(['Sa', 'Ju', 'Su', 'Ma'])
  })

  it('reproduces the Mrigashira tara table', () => {
    // Born in Mrigashira (4): Punarvasu Vipat, Ashlesha Pratyari, Purva Phalguni Vadha in the 1st triad
    expect(taraFor(4, 6)).toEqual({ tara: 'vipat', triad: 1, count: 3 })
    expect(taraFor(4, 8)).toEqual({ tara: 'pratyari', triad: 1, count: 5 })
    expect(taraFor(4, 10)).toEqual({ tara: 'vadha', triad: 1, count: 7 })
    expect(taraFor(4, 15).tara).toBe('vipat') // Vishakha, 2nd triad
    expect(taraFor(4, 3)).toEqual({ tara: 'atimaitra', triad: 3, count: 27 }) // Rohini
  })

  it('puts Visha ghati at the Moon longitudes of Table 2.6', () => {
    const lon = (nak: number) => nak * NAK_SPAN + (VISHA_GHATI_START[nak] / 60) * NAK_SPAN
    expect(lon(0)).toBeCloseTo(11 + 6 / 60 + 40 / 3600, 6) // Aries 11°6′40″
    expect(lon(3) - 30).toBeCloseTo(18 + 53 / 60 + 20 / 3600, 6) // Taurus 18°53′20″
    expect(lon(18) - 240).toBeCloseTo(12 + 26 / 60 + 40 / 3600, 6) // Sagittarius 12°26′40″
  })

  it('gives the 8th day muhurta to Abhijit and the 7th to Uttara Ashadha', () => {
    expect(DAY_MUHURTA_LORDS[7]).toBe(ABHIJIT)
    expect(DAY_MUHURTA_LORDS[6]).toBe(20)
  })

  it("applies Vashistha's extensions between natures", () => {
    expect(natureAllows('dhruva', 'mridu')).toBe(true)
    expect(natureAllows('kshipra', 'chara')).toBe(true)
    expect(natureAllows('mridu', 'chara')).toBe(false)
  })
})

describe('analyzeMuhurtaM1', () => {
  it('passes a clean moment', () => {
    // (The second half of Ekadashi would be Vishti — Bhadra on earth with the Moon in Cancer.)
    expect(analyzeMuhurtaM1(baseInput({ karana: { start: 0, end: 2e13, half: 1 } })).verdict).toBe('avoid')
    const r = analyzeMuhurtaM1(baseInput())
    expect(r.verdict).toBe('good')
    expect(r.facts.tithi.group).toBe('nanda')
    expect(r.facts.nakshatra.nature).toBe('kshipra')
    expect(r.facts.karana.name).toBe('vanija')
    expect(r.horas).toHaveLength(24)
    expect(r.muhurtas).toHaveLength(30)
    expect(r.horas.filter(h => h.current)).toHaveLength(1)
  })

  it('flags Rikta, Parva and fixed karanas', () => {
    expect(ids(baseInput({ tithi: { number: 9, start: 0, end: 2e13 } }))).toContain('tithiRikta:avoid')
    expect(ids(baseInput({ tithi: { number: 30, start: 0, end: 2e13 }, karana: { start: 0, end: 2e13, half: 1 } })))
      .toEqual(expect.arrayContaining(['parva:avoid', 'fixedKarana:avoid']))
  })

  it('detects tithi Kshaya and Vriddhi against the two sunrises', () => {
    const b = baseInput()
    expect(ids(baseInput({ tithi: { number: 11, start: b.sunrise + H, end: b.sunrise + 20 * H } }))).toContain('tithiKshaya:avoid')
    expect(ids(baseInput({ tithi: { number: 11, start: b.sunrise - H, end: b.nextSunrise + H } }))).toContain('tithiVriddhi:avoid')
  })

  it('avoids only the first ghatis of Paksha-Randhra and malefic yogas', () => {
    const b = baseInput()
    const tithi = { number: 9, start: b.at - H, end: b.at + 23 * H } // Navami: first 25 of 60 ghatis
    const inside = analyzeMuhurtaM1(baseInput({ tithi })).checks.find(c => c.id === 'pakshaRandhra')
    expect(inside?.status).toBe('avoid')
    const late = analyzeMuhurtaM1(baseInput({ tithi: { ...tithi, start: b.at - 12 * H, end: b.at + 12 * H } })).checks.find(c => c.id === 'pakshaRandhra')
    expect(late?.status).toBe('info')

    const yoga = (start: number) => analyzeMuhurtaM1(baseInput({ yoga: { number: 1, start, end: start + 24 * H } })).checks.find(c => c.id === 'maleficYoga')
    expect(yoga(b.at - H)?.status).toBe('avoid') // inside the first 3 ghatis (1 h 12 min)
    expect(yoga(b.at - 2 * H)?.status).toBe('caution')
  })

  it('makes Galgraha / Anadhyaya binding only for education', () => {
    const t = { tithi: { number: 8, start: 0, end: 2e13 } }
    expect(ids(baseInput(t))).toContain('galgraha:info')
    expect(ids(baseInput({ ...t, purposes: ['education'] }))).toEqual(expect.arrayContaining(['galgraha:avoid', 'anadhyaya:avoid']))
  })

  it('reads Bhadra by where the Moon is', () => {
    const b = baseInput()
    const onEarth = baseInput({ tithi: { number: 4, start: b.at - 18 * H, end: b.at + 6 * H }, karana: { start: b.at - 6 * H, end: b.at + 6 * H, half: 1 }, moonLon: 100 })
    expect(ids(onEarth)).toContain('bhadra:avoid')
    expect(ids({ ...onEarth, moonLon: 10 })).toContain('bhadra:info')
  })

  it('exempts religious work from Bhadra (Ch 2)', () => {
    const b = baseInput()
    const onEarth = baseInput({ tithi: { number: 4, start: b.at - 18 * H, end: b.at + 6 * H }, karana: { start: b.at - 6 * H, end: b.at + 6 * H, half: 1 }, moonLon: 100 })
    expect(ids({ ...onEarth, purposes: ['religious'] })).toContain('bhadra:info')
  })

  it('does not bar routine work or service in Adhika masa (Ch 2)', () => {
    const adhika = { month: { index: 10, adhika: true, kshaya: false } }
    expect(ids(baseInput(adhika))).toContain('adhikaMasa:info')
    expect(ids(baseInput({ ...adhika, purposes: ['service'] }))).toContain('adhikaMasa:info')
    expect(ids(baseInput({ ...adhika, purposes: ['house'] }))).toContain('adhikaMasa:avoid')
  })

  it('reads Janma tara by the work (Ch 2)', () => {
    const janma = (over: Partial<M1Input>) =>
      analyzeMuhurtaM1(baseInput({ natalNak: 7, ...over })).checks.find(c => c.id === 'tara')?.status
    expect(janma({})).toBe('caution')
    expect(janma({ samskara: { id: 'upanayana' } as M1Input['samskara'] })).toBe('good')
    expect(janma({ purposes: ['journey'] })).toBe('avoid')
    expect(janma({ marriage: { event: 'marriage', bride: null, groom: null, eldestBoth: true, daysFromWedding: null } })).toBe('avoid')
  })

  it('judges tara by triad, with only one third avoided in the second', () => {
    const tara = (natalNak: number, moonLon: number) =>
      analyzeMuhurtaM1(baseInput({ natalNak, moonLon, nakshatra: { index: Math.floor(moonLon / NAK_SPAN), start: 0, end: 2e13 } })).checks.find(c => c.id === 'tara')
    expect(tara(4, 6 * NAK_SPAN + 1)?.status).toBe('avoid') // Punarvasu, 1st-triad Vipat
    expect(tara(4, 15 * NAK_SPAN + 1)?.status).toBe('avoid') // Vishakha first third
    expect(tara(4, 15 * NAK_SPAN + 10)?.status).toBe('caution') // Vishakha last third
    expect(tara(4, 3 * NAK_SPAN + 1)?.status).toBe('good') // Rohini, Atimaitra
  })

  it('matches the work nature to nakshatra, weekday and lagna', () => {
    const r = analyzeMuhurtaM1(baseInput({ nature: 'dhruva' }))
    expect(r.checks.find(c => c.id === 'nakshatraNature')?.status).toBe('caution') // Pushya is kshipra
    expect(r.checks.find(c => c.id === 'lagnaNature')?.status).toBe('good') // Taurus is fixed
  })

  it('finds benefics in kendra / trikona and malefics in 3/6/11 from the lagna', () => {
    const r = analyzeMuhurtaM1(baseInput())
    expect(r.facts.lagna.houses).toEqual([{ id: 'Ju', house: 4 }, { id: 'Sa', house: 3 }])
    expect(r.checks.find(c => c.id === 'beneficsKendra')?.params?.list).toBe('Ju')
    expect(r.checks.find(c => c.id === 'maleficsUpachaya')?.params?.list).toBe('Sa')
  })
})

describe('verdict blocker', () => {
  it('names the main avoid check and when it lifts; none for a usable moment', () => {
    const bad = analyzeMuhurtaM1(baseInput({ karana: { start: 0, end: 2e13, half: 1 } }))
    expect(bad.verdict).toBe('avoid')
    expect(bad.blocker).not.toBeNull()
    const main = bad.checks[bad.blocker!.index]
    expect(main.status).toBe('avoid')
    // Vishti lifts when its karana ends.
    expect(main.id).toMatch(/bhadra/i)
    expect(bad.blocker!.until).toBe(2e13)
    expect(analyzeMuhurtaM1(baseInput()).blocker).toBeNull()
  })
})

describe('activity purposes', () => {
  it('keeps everyday Chapter 13 works off the service and rite lists (combustion, Jupiter in Leo)', () => {
    for (const id of ['wearClothes', 'takeMedicine', 'diseaseOnset', 'correspondence', 'treaty', 'divideProperty', 'rogaMuktaSnana'] as const) {
      expect(ACTIVITY_SPECS[id].purposes).toEqual([])
    }
    expect(ACTIVITY_SPECS.applyJob.purposes).toContain('service')
  })
})
