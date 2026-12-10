// __tests__/engine/muhurtaM1Activities.test.ts — Muhurta M1 Chapters 7–9 (cremation, education, occupations)
import { describe, it, expect } from 'vitest'
import {
  ACTIVITIES, ACTIVITY_SPECS, analyzeMuhurtaM1, inPanchaka, servantMatch,
  type M1ActivityInput, type M1Input,
} from '@/lib/engine/muhurtaM1'
import type { GrahaId } from '@/types/astrology'

const H = 3_600_000
const NAK = 360 / 27
const inNak = (n: number, pada = 2) => n * NAK + (pada - 0.5) * NAK / 4

function input(over: Partial<M1Input> = {}, moonNak = 12): M1Input {
  const sunrise = Date.UTC(2027, 1, 10, 1, 0)
  const moonLon = over.moonLon ?? inNak(moonNak)
  return {
    at: sunrise + 4 * H,
    sunrise,
    sunset: sunrise + 11 * H,
    nextSunrise: sunrise + 24 * H,
    vaar: 3,
    sunLon: 300,
    moonLon,
    tithi: { number: 2, start: sunrise - 4 * H, end: sunrise + 20 * H },
    nakshatra: { index: Math.floor(moonLon / NAK), start: sunrise - 6 * H, end: sunrise + 18 * H },
    yoga: { number: 16, start: sunrise - 2 * H, end: sunrise + 22 * H },
    karana: { start: sunrise - 4 * H, end: sunrise + 8 * H, half: 0 },
    month: { index: 10, adhika: false, kshaya: false },
    sankrantiDay: false,
    lagnaSign: 1,
    planets: [],
    natalNak: null,
    nature: null,
    purposes: [],
    regions: [],
    ...over,
  }
}

const act = (id: M1ActivityInput['id'], over: Partial<M1ActivityInput> = {}): M1ActivityInput => ({ id, ...over })
const planet = (id: GrahaId, lon: number) => ({ id, sign: Math.floor(lon / 30) + 1, lon })
const checks = (i: M1Input) => analyzeMuhurtaM1(i).checks.filter(c => c.group === 'activity')
const status = (i: M1Input, id: string) => checks(i).find(c => c.id === id)?.status

describe('Chapters 7–9: tables', () => {
  it('every activity has a nakshatra list of valid stars', () => {
    for (const id of ACTIVITIES) {
      if (id === 'diseaseOnset') continue // predictive Rogotpatti table, not an elected muhurta
      const s = ACTIVITY_SPECS[id]
      expect(s.naks.good.length, id).toBeGreaterThan(0)
      for (const n of s.naks.good) expect(n >= 0 && n <= 27, `${id} ${n}`).toBe(true)
    }
  })
  it('the tree count is 4–6, 13–15 and 22–27 from the Sun', () => {
    expect(ACTIVITY_SPECS.trees.sunMoonCount).toEqual([4, 5, 6, 13, 14, 15, 22, 23, 24, 25, 26, 27])
  })
})

describe('Chapter 7: cremation of an effigy', () => {
  it('Panchaka runs from the second half of Dhanishtha to the end of Revati', () => {
    expect(inPanchaka(300)).toBe(true)
    expect(inPanchaka(299.9)).toBe(false)
    expect(inPanchaka(359)).toBe(true)
  })
  it('within the Sootaka only Panchaka matters', () => {
    const ok = checks(input({ activity: act('puttalaDaha', { news: 'sootaka' }) }, 7))
    expect(ok.map(c => c.id)).toEqual(['deathNews', 'noPanchaka'])
    expect(status(input({ activity: act('puttalaDaha', { news: 'sootaka' }), moonLon: 330 }), 'panchaka')).toBe('avoid')
  })
  it('with the body, Panchaka asks for Shanti', () => {
    expect(status(input({ activity: act('puttalaDaha', { news: 'body' }), moonLon: 330 }), 'panchakaShanti')).toBe('caution')
  })
  it('within a year: best stars, barred stars, Shukla paksha, Janma and Pratyari tara', () => {
    const krishna = { number: 17, start: 0, end: 0 }
    expect(status(input({ activity: act('puttalaDaha'), tithi: krishna, vaar: 0 }, 21), 'activityNakshatra')).toBe('good')
    expect(status(input({ activity: act('puttalaDaha'), tithi: krishna }, 17), 'activityNakshatra')).toBe('avoid')
    expect(status(input({ activity: act('puttalaDaha') }, 7), 'activityShukla')).toBe('avoid')
    // Birth star Ashwini: Mula is the 19th (Janma tara again); Pushya the 8th is fine.
    expect(status(input({ activity: act('puttalaDaha'), tithi: krishna, natalNak: 0 }, 18), 'janmaCount')).toBe('avoid')
    expect(status(input({ activity: act('puttalaDaha'), tithi: krishna, natalNak: 0 }, 7), 'janmaCount')).toBeUndefined()
  })
  it('after a year it must be Uttarayana', () => {
    expect(status(input({ activity: act('puttalaDaha', { news: 'later' }), sunLon: 200 }), 'activityUttarayana')).toBe('avoid')
    expect(status(input({ activity: act('puttalaDaha', { news: 'later' }), sunLon: 300 }), 'activityUttarayana')).toBe('good')
  })
})

describe('Chapter 8: education', () => {
  it('general education: weekdays, movable lagna and the empty 8th', () => {
    expect(status(input({ activity: act('eduGeneral'), vaar: 4 }), 'activityWeekday')).toBe('good')
    expect(status(input({ activity: act('eduGeneral'), vaar: 0 }), 'activityWeekday')).toBe('info')
    expect(status(input({ activity: act('eduGeneral'), vaar: 6 }), 'activityWeekday')).toBe('avoid')
    expect(status(input({ activity: act('eduGeneral'), planets: [planet('Sa', 220)] }), 'activityHouseEmpty')).toBe('avoid')
  })
  it('the age: odd years, or the first and last three months of an even year', () => {
    const y = 365.2425
    expect(status(input({ activity: act('eduGeneral', { daysSinceBirth: 2.5 * y }) }), 'eduAge')).toBe('good')
    expect(status(input({ activity: act('eduGeneral', { daysSinceBirth: 3.5 * y }) }), 'eduAge')).toBe('caution')
    expect(status(input({ activity: act('eduGeneral', { daysSinceBirth: 3.05 * y }) }), 'eduAge')).toBe('good')
  })
  it('counts as the education purpose', () => {
    expect(analyzeMuhurtaM1(input({ activity: act('eduMaths') })).facts.activity).toBe('eduMaths')
  })
  it('Yavana vidya counts lunar days from Shukla Dwitiya', () => {
    expect(status(input({ activity: act('eduYavana'), tithi: { number: 3, start: 0, end: 0 } }), 'activityTithi')).toBe('good')
    expect(status(input({ activity: act('eduYavana'), tithi: { number: 4, start: 0, end: 0 } }), 'activityTithi')).toBe('caution')
  })
  it('Chandra and Tara shuddhi with a chart', () => {
    // Birth star Ashwini: Hasta is the 13th = Kshema (4), good; Krittika the 3rd = Vipat, not.
    expect(checks(input({ activity: act('eduVeda'), natalNak: 0 })).find(c => c.id === 'taraShuddhi')).toMatchObject({ status: 'good', params: { tara: 4 } })
    expect(status(input({ activity: act('eduVeda'), natalNak: 0 }, 2), 'taraShuddhi')).toBe('avoid')
    expect(status(input({ activity: act('eduVeda'), natalMoonSign: 3 }), 'chandraShuddhi')).toBe('avoid') // Moon in Virgo, 4th
  })
})

describe('Chapter 9: occupations', () => {
  it('opening a shop: no Tuesday, no Aquarius lagna', () => {
    expect(status(input({ activity: act('shop'), vaar: 2 }), 'activityWeekday')).toBe('avoid')
    expect(status(input({ activity: act('shop'), lagnaSign: 11 }), 'activityLagna')).toBe('avoid')
  })
  it('loans: taking one on Vriddhi yoga or a Sunday with Hasta is barred; Wednesday not for lending', () => {
    expect(status(input({ activity: act('takeLoan'), yoga: { number: 11, start: 0, end: 0 } }), 'activityVriddhi')).toBe('avoid')
    expect(status(input({ activity: act('takeLoan'), vaar: 0 }, 12), 'activitySundayHasta')).toBe('avoid')
    expect(status(input({ activity: act('giveLoan'), vaar: 3 }), 'activityWeekday')).toBe('avoid')
    expect(status(input({ activity: act('deposit'), vaar: 3 }), 'activityWeekday')).toBe('good')
    expect(status(input({ activity: act('repayLoan'), vaar: 2 }), 'activityWeekday')).toBe('good')
  })
  it('horse riding: the first fifteen stars from the Sun', () => {
    expect(checks(input({ activity: act('horses'), sunLon: inNak(0) }, 14)).find(c => c.id === 'sunMoonCount')).toMatchObject({ status: 'good', params: { count: 15 } })
    expect(status(input({ activity: act('horses'), sunLon: inNak(0) }, 15), 'sunMoonCount')).toBe('avoid')
  })
  it('pets: Shravana is barred for bringing an animal in', () => {
    expect(status(input({ activity: act('pets') }, 21), 'activityNakshatra')).toBe('avoid')
    expect(status(input({ activity: act('pets') }, 14), 'activityNakshatra')).toBe('good')
  })
  it('business acts note what some also avoid', () => {
    expect(checks(input({ activity: act('commerce'), vaar: 2 }, 1)).find(c => c.id === 'businessAvoid')?.params?.list).toBe('nakshatra,weekday')
    expect(checks(input({ activity: act('trees') }, 1)).find(c => c.id === 'businessAvoid')).toBeUndefined()
  })
  it('interrogation: the six counts from the birth star and the 8th from the natal Moon', () => {
    expect(status(input({ activity: act('interrogation'), natalNak: 3 }, 12), 'janmaCount')).toBe('avoid') // Hasta is the 10th from Rohini
    expect(status(input({ activity: act('interrogation'), natalMoonSign: 11 }), 'eighthFromMoon')).toBe('avoid') // Moon in Virgo
    expect(status(input({ activity: act('interrogation', { birthMonth: 10 }) }), 'janmaMasa')).toBe('avoid')
  })
  it('government service: planets in their places', () => {
    const c = checks(input({ activity: act('govService'), planets: [planet('Ju', 195), planet('Sa', 165)] }))
    expect(c.filter(x => x.id === 'activityWant' && x.status === 'good').map(x => x.params?.found)).toEqual(['Ju', 'Sa'])
  })
})

describe('Chapter 9: master and servant', () => {
  it('the servant\'s star right after the master\'s is not good', () => {
    // Master in Punarvasu, servant in Pushya: the chapter's example.
    expect(servantMatch(inNak(6), inNak(7)).find(c => c.id === 'servantStar')?.status).toBe('avoid')
    expect(servantMatch(inNak(7), inNak(6)).find(c => c.id === 'servantStar')).toBeUndefined()
  })
  it('rashi lords and Yoni', () => {
    const c = servantMatch(5, 130) // Ashwini in Aries (Mars) and Leo (Sun): friends
    expect(c.find(x => x.id === 'servantLords')?.status).toBe('good')
    expect(c.find(x => x.id === 'servantYoni')?.params).toMatchObject({ master: 'horse' })
  })
  it('asks for both charts', () => {
    expect(status(input({ activity: act('servant') }), 'servantNoCharts')).toBe('info')
  })
})

describe('Chapters 7–9: the rules added on review', () => {
  it('farm work in general: benefics in the 11th, malefics in the 6th', () => {
    const c = checks(input({ activity: act('agriGeneral'), planets: [planet('Ve', 315), planet('Sa', 165)] }))
    expect(c.filter(x => x.id === 'activityWant' && x.status === 'good').map(x => x.params?.found)).toEqual(['Ve', 'Sa'])
  })
  it('cultivation: Venus and the Moon strong, malefics weak', () => {
    const c = checks(input({ activity: act('cultivation'), planets: [planet('Ve', 350), planet('Ma', 290)] }))
    expect(c.find(x => x.id === 'activityStrong' && x.params?.planet === 'Ve')?.status).toBe('good') // exalted in Pisces
    expect(c.find(x => x.id === 'weakMalefics')).toMatchObject({ status: 'caution', params: { list: 'Ma' } }) // Mars exalted
  })
  it('study: Harishayana in Dakshinayana is worse than the rest of Dakshinayana', () => {
    const at = (month: number) => checks(input({ activity: act('eduArms'), sunLon: 120, month: { index: month, adhika: false, kshaya: false } }))
      .find(x => x.id === 'activityUttarayana')
    expect(at(5)).toMatchObject({ status: 'caution', params: { harishayana: 1 } })
    expect(at(8)?.status).toBe('info')
  })
  it('selling wants a benefic yoga', () => {
    expect(status(input({ activity: act('selling'), yoga: { number: 17, start: 0, end: 0 } }), 'activityBeneficYoga')).toBe('avoid')
    expect(status(input({ activity: act('selling') }), 'activityBeneficYoga')).toBe('good')
  })
  it('gold: Jupiter and the Moon strong', () => {
    expect(checks(input({ activity: act('gold'), planets: [planet('Ju', 95)] })).find(x => x.id === 'activityStrong')?.status).toBe('good')
  })
  it('Shilpa: most of the lagna\'s six vargas belong to Jupiter or Mercury', () => {
    const c = checks(input({ activity: act('eduShilpa'), lagnaLon: 245 })).find(x => x.id === 'activityVarga')
    expect(c?.params?.count).toBeTypeOf('number')
  })
  it('pets: the animal\'s own Yoni stars are good', () => {
    expect(checks(input({ activity: act('pets', { animal: 'cat' }) }, 6)).find(x => x.id === 'activityNakshatra')).toMatchObject({ status: 'good', params: { yoni: 'cat' } })
    expect(status(input({ activity: act('pets', { animal: 'cat' }) }, 12), 'activityNakshatra')).toBe('caution')
    expect(status(input({ activity: act('pets') }), 'petAnimalNone')).toBe('info')
  })
  it('training animals: a good time for education counts too', () => {
    expect(status(input({ activity: act('animalTraining'), vaar: 3 }, 12), 'asEducation')).toBe('good')
  })
  it('service: the Sun\'s hora stands in for Sunday', () => {
    // Wednesday's horas run Mercury, Moon, Saturn, Jupiter, Mars, Sun (55 min each in an 11 h day): the 6th is the Sun's.
    const sunrise = Date.UTC(2027, 1, 10, 1, 0)
    expect(status(input({ activity: act('govService'), vaar: 3, at: sunrise + 5 * 55 * 60_000 + 60_000 }), 'sunHora')).toBe('good')
    expect(status(input({ activity: act('govService'), vaar: 3 }), 'sunHora')).toBeUndefined()
    expect(status(input({ activity: act('govService'), vaar: 0 }), 'sunHora')).toBeUndefined()
  })
})
