// __tests__/engine/muhurtaM1HouseJourney.test.ts — Muhurta M1 Chapters 10–11
import { describe, it, expect } from 'vitest'
import {
  ACTIVITIES, ACTIVITY_GROUP_OF, ACTIVITY_SPECS, analyzeMuhurtaM1, assessPinda,
  doorByNatalMoon, earthSleeping, earthSleepingBySunMoon, journeyDayNightThird,
  kumbhaChakraGood, lawsuitClass, rahuMukhaDigCorner, VICTORY_YOGAS, vastuChakraGood,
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
    lagnaSign: 2,
    planets: [],
    natalNak: null,
    nature: null,
    purposes: [],
    regions: [],
    ...over,
  }
}

function activity(id: M1ActivityInput['id'], over: Partial<M1ActivityInput> = {}): M1ActivityInput {
  return { id, ...over }
}
const planet = (id: GrahaId, lon: number) => ({ id, sign: Math.floor(lon / 30) + 1, lon })
const checks = (i: M1Input) => analyzeMuhurtaM1(i).checks.filter(c => c.group === 'activity')
const status = (i: M1Input, id: string) => checks(i).find(c => c.id === id)?.status

describe('Chapters 10–11: tables', () => {
  it('house and journey activities are grouped and have nak lists', () => {
    const house = ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'house')
    const journey = ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'journey')
    expect(house.length).toBe(9)
    expect(journey.length).toBe(8)
    for (const id of [...house, ...journey]) {
      expect(ACTIVITY_SPECS[id].naks.good.length, id).toBeGreaterThan(0)
    }
  })
})

describe('Chapter 10: house helpers', () => {
  it('Pinda 1350 matches the book illustration', () => {
    const r = assessPinda(45, 30)
    expect(r.pinda).toBe(1350)
    expect(r.aaya).toBe('gardhapa')
    expect(r.aayaNumber).toBe(6)
    expect(r.aayaBenefic).toBe(false)
    expect(r.houseNak).toBe(26) // Revati
    expect(r.vyaya).toBe(3)
    expect(r.aayaOverVyaya).toBe(true)
    expect(r.dravya).toBe(12)
    expect(r.rina).toBe(4)
    expect(r.dravyaOverRina).toBe(true)
    expect(r.age).toBe(120)
  })

  it('Rahu Mukha dig corner follows the Sun sign', () => {
    expect(rahuMukhaDigCorner(5)).toBe('se')
    expect(rahuMukhaDigCorner(9)).toBe('ne')
    expect(rahuMukhaDigCorner(12)).toBe('nw')
    expect(rahuMukhaDigCorner(3)).toBe('sw')
  })

  it('earth sleeping by Sun–Moon nak count', () => {
    expect(earthSleepingBySunMoon(0, 4)).toBe(true) // 5th
    expect(earthSleepingBySunMoon(0, 1)).toBe(false)
  })

  it('Vastu and Kumbha chakras', () => {
    expect(vastuChakraGood(0, 7)).toBe(true) // 8th
    expect(vastuChakraGood(0, 0)).toBe(false) // 1st
    expect(kumbhaChakraGood(0, 5)).toBe(true) // 6th
    expect(kumbhaChakraGood(0, 0)).toBe(false)
  })

  it('digging: earth sleeping and Rahu Mukha info', () => {
    // Sun Capricorn ~300° = nak ~22; Moon 5th from it = nak 26
    const sleep = input({ activity: activity('khataDigging'), sunLon: inNak(0) }, 4)
    expect(status(sleep, 'earthSleeping')).toBe('avoid')
    expect(status(input({ activity: activity('khataDigging'), sunLon: inNak(0) }, 1), 'earthSleeping')).toBe('good')
    expect(checks(input({ activity: activity('khataDigging'), sunLon: 140 })).find(c => c.id === 'rahuMukha')?.params?.corner).toBe('se')
  })

  it('construction: Vastu Chakra 8–18 from Sun', () => {
    expect(status(input({ activity: activity('construction'), sunLon: inNak(0) }, 7), 'vastuChakra')).toBe('good')
    expect(status(input({ activity: activity('construction'), sunLon: inNak(0) }, 0), 'vastuChakra')).toBe('avoid')
  })

  it('roof avoids nakshatra Panchaka', () => {
    expect(status(input({ activity: activity('roof'), moonLon: 330 }), 'nakshatraPanchaka')).toBe('avoid')
    expect(status(input({ activity: activity('roof') }, 12), 'nakshatraPanchaka')).toBe('good')
  })

  it('Griha Pravesha: Uttarayana, Kumbha, door needed', () => {
    expect(status(input({ activity: activity('grihaPravesha'), sunLon: 300 }), 'activityUttarayana')).toBe('good')
    expect(status(input({ activity: activity('grihaPravesha'), sunLon: inNak(0) }, 5), 'kumbhaChakra')).toBe('good')
    expect(status(input({ activity: activity('grihaPravesha') }), 'doorNeeded')).toBe('info')
    expect(status(input({
      activity: activity('grihaPravesha', { door: 'west' }),
      planets: [planet('Ju', 130)], // Leo
    }), 'praveshaJupiter')).toBe('avoid')
  })

  it('old house entry skips Jupiter Leo bar', () => {
    expect(status(input({
      activity: activity('grihaPraveshaOld', { door: 'east' }),
      planets: [planet('Ju', 130)],
    }), 'praveshaJupiter')).toBeUndefined()
  })
})

describe('Chapter 11: journey', () => {
  it('Dik-shoola for East: Monday and Saturday, Jyeshtha', () => {
    expect(status(input({ activity: activity('journey', { direction: 'east' }), vaar: 1 }), 'vaarShoola')).toBe('avoid')
    expect(status(input({ activity: activity('journey', { direction: 'east' }), vaar: 4 }), 'vaarShoola')).toBe('good')
    expect(status(input({ activity: activity('journey', { direction: 'east' }) }, 17), 'nakShoola')).toBe('avoid')
  })

  it('bars the Nakshatra-shoola muhurta and the barred weekday lord\'s hora (Ch 2)', () => {
    const sunrise = Date.UTC(2027, 1, 10, 1, 0)
    const east = { activity: activity('journey', { direction: 'east' }) }
    // Day slot 10 (index 9) is ruled by Jyeshtha, East's shoola star: 11 h / 15 = 44 min a slot.
    expect(status(input({ ...east, at: sunrise + 6.7 * H }), 'nakShoolaMuhurta')).toBe('avoid')
    expect(status(input({ ...east, at: sunrise + 3 * H }), 'nakShoolaMuhurta')).toBeUndefined()
    // Wednesday's 2nd hora is the Moon's; Monday is barred for East.
    expect(status(input({ ...east, at: sunrise + 1 * H }), 'vaarShoolaHora')).toBe('avoid')
    expect(status(input({ ...east, at: sunrise + 0.5 * H }), 'vaarShoolaHora')).toBeUndefined()
  })

  it('Chandra-nivasa and Yogini', () => {
    // East: Moon in Aries (1) good
    expect(status(input({ activity: activity('journey', { direction: 'east' }), moonLon: 10 }), 'chandraNivasa')).toBe('good')
    // East: Moon in Gemini (3) bad
    expect(status(input({ activity: activity('journey', { direction: 'east' }), moonLon: 70 }), 'chandraNivasa')).toBe('avoid')
    // Tithi 1 → Yogini east; journey east → avoid
    expect(status(input({
      activity: activity('journey', { direction: 'east' }),
      tithi: { number: 1, start: 0, end: 0 },
    }), 'yoginiNivasa')).toBe('avoid')
  })

  it('urgency ghati cut for Magha', () => {
    const sunrise = Date.UTC(2027, 1, 10, 1, 0)
    const start = sunrise
    // Magha = 9; first 11 ghatis = 4.4 hours
    const early = input({
      activity: activity('journey', { direction: 'north' }),
      at: start + 1 * H,
      nakshatra: { index: 9, start, end: start + 20 * H },
      moonLon: inNak(9),
    }, 9)
    expect(status(early, 'journeyUrgency')).toBe('avoid')
    const late = input({
      activity: activity('journey', { direction: 'north' }),
      at: start + 5 * H,
      nakshatra: { index: 9, start, end: start + 20 * H },
      moonLon: inNak(9),
    }, 9)
    expect(status(late, 'journeyUrgency')).toBe('info')
  })

  it('lawsuit Akula vs Kula', () => {
    expect(lawsuitClass(14, 1, 0)).toBe('akula') // Swati, odd tithi, Sunday
    expect(lawsuitClass(10, 4, 2)).toBe('kula') // P.Phalguni, rikta, Tuesday
    expect(status(input({
      activity: activity('lawsuit', { direction: 'east' }),
      vaar: 0,
      tithi: { number: 1, start: 0, end: 0 },
    }, 14), 'lawsuitClass')).toBe('good')
  })

  it('asks for direction when missing', () => {
    expect(status(input({ activity: activity('journey') }), 'directionNeeded')).toBe('info')
  })

  it('has 24 victory yogas', () => {
    expect(VICTORY_YOGAS.length).toBe(24)
  })

  it('earth sleeping also uses solar-month day from Sankranti', () => {
    // Sun at 4° into a sign ≈ day 5
    expect(earthSleeping(4, 0, 1)).toBe(true)
    expect(earthSleeping(1, 0, 1)).toBe(false)
  })

  it('day/night third bans ferocious naks in the second third of day', () => {
    const sunrise = Date.UTC(2027, 1, 10, 1, 0)
    const sunset = sunrise + 12 * H
    // Mid-day = second third; Mula = 18
    const mid = sunrise + 6 * H
    expect(journeyDayNightThird(18, true, mid, sunrise, sunset, sunrise + 24 * H).avoid).toBe(true)
    expect(journeyDayNightThird(12, true, mid, sunrise, sunset, sunrise + 24 * H).avoid).toBe(false) // Hasta always ok
  })

  it('door by natal Moon and prasthana', () => {
    expect(doorByNatalMoon(4).primary).toBe('east') // Cancer
    expect(status(input({
      activity: activity('construction', { door: 'east' }),
      natalMoonSign: 4,
    }), 'doorByRashi')).toBe('good')
    expect(status(input({ activity: activity('prasthana', { direction: 'north' }) }), 'prasthanaNote')).toBe('info')
  })

  it('Pinda owner nak same as birth is malefic', () => {
    // 45×30 → house nak Revati (26)
    expect(status(input({
      activity: activity('construction', { pindaLength: 45, pindaWidth: 30 }),
      natalNak: 26,
    }), 'houseOwnerNak')).toBe('avoid')
  })
})
