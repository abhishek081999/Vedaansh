// __tests__/engine/muhurtaM1RoyalMisc.test.ts — Muhurta M1 Chapters 12–13
import { describe, it, expect } from 'vitest'
import {
  ACTIVITIES, ACTIVITY_GROUP_OF, ACTIVITY_SPECS, agniVasa, analyzeMuhurtaM1,
  baladiAvastha, diseaseRecovery, diseaseSerious, MARRIED_WOMAN_AVOID_NAKS,
  mintingAvasthaBad,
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
    vaar: 4,
    sunLon: 300,
    moonLon,
    tithi: { number: 5, start: sunrise - 4 * H, end: sunrise + 20 * H },
    nakshatra: { index: Math.floor(moonLon / NAK), start: sunrise - 6 * H, end: sunrise + 18 * H },
    yoga: { number: 16, start: sunrise - 2 * H, end: sunrise + 22 * H },
    karana: { start: sunrise - 4 * H, end: sunrise + 8 * H, half: 0 },
    month: { index: 10, adhika: false, kshaya: false },
    sankrantiDay: false,
    lagnaSign: 3,
    planets: [],
    natalNak: 0,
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

describe('Chapters 12–13: tables', () => {
  it('royal and misc activities are grouped and have specs', () => {
    const royal = ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'royal')
    const misc = ACTIVITIES.filter(id => ACTIVITY_GROUP_OF(id) === 'misc')
    expect(royal.length).toBe(8)
    expect(misc.length).toBe(13)
    for (const id of royal) {
      expect(ACTIVITY_SPECS[id].naks.good.length, id).toBeGreaterThan(0)
    }
    for (const id of misc) {
      if (id === 'diseaseOnset') continue
      expect(ACTIVITY_SPECS[id].naks.good.length, id).toBeGreaterThan(0)
    }
  })
})

describe('Chapter 13: disease recovery', () => {
  it('maps onset naks to recovery estimates', () => {
    expect(diseaseRecovery(14)).toEqual({ kind: 'death' })
    expect(diseaseRecovery(26)).toEqual({ kind: 'delayed' })
    expect(diseaseRecovery(12)).toEqual({ kind: 'days', days: 15 })
    expect(diseaseRecovery(7)).toEqual({ kind: 'days', days: 7 })
  })

  it('flags serious onset with malefic day and tithi', () => {
    expect(diseaseSerious(5, 4, 0)).toBe(true)
    expect(diseaseSerious(5, 5, 0)).toBe(false)
    expect(diseaseSerious(12, 4, 0)).toBe(false)
  })
})

describe('Chapter 12–13: activity checks', () => {
  it('coronation bars night and Sun in Pisces', () => {
    const sunrise = Date.UTC(2027, 1, 10, 1, 0)
    expect(status(input({
      activity: activity('coronation'),
      at: sunrise + 14 * H,
      sunset: sunrise + 11 * H,
    }), 'activityNight')).toBe('avoid')
    expect(status(input({
      activity: activity('coronation'),
      sunLon: 350, // Pisces
    }), 'coronationSunPisces')).toBe('avoid')
    expect(status(input({
      activity: activity('coronation'),
      sunLon: 300,
      planets: [planet('Ju', 65)],
    }), 'coronationRising')).toBe('good')
  })

  it('medicine avoids Janma nakshatra', () => {
    expect(status(input({ activity: activity('takeMedicine'), natalNak: 12 }, 12), 'medicineJanmaNak')).toBe('avoid')
    expect(status(input({ activity: activity('takeMedicine'), natalNak: 0 }, 12), 'medicineJanmaNak')).toBe('good')
  })

  it('married woman clothes caution on Sunday / barred naks', () => {
    expect(status(input({ activity: activity('wearClothes'), vaar: 0 }, 12), 'marriedWomanClothes')).toBe('caution')
    expect(status(input({ activity: activity('wearClothes'), vaar: 4 }, 11), 'marriedWomanClothes')).toBe('caution')
    expect(status(input({ activity: activity('wearClothes'), vaar: 4 }, 12), 'marriedWomanClothes')).toBe('info')
    expect(MARRIED_WOMAN_AVOID_NAKS).toContain(7)
  })

  it('disease onset returns recovery and note', () => {
    expect(status(input({ activity: activity('diseaseOnset') }, 14), 'diseaseRecovery')).toBe('avoid')
    expect(status(input({ activity: activity('diseaseOnset') }, 12), 'diseaseRecovery')).toBe('info')
    expect(status(input({ activity: activity('diseaseOnset') }, 12), 'diseaseOnsetNote')).toBe('info')
  })

  it('dig well and agnihotra extras fire', () => {
    expect(status(input({
      activity: activity('digWell'),
      planets: [planet('Ju', 65), planet('Ve', 275), planet('Mo', 100)],
      moonLon: 100,
      lagnaSign: 3,
    }), 'digWellLagna')).toBe('good')
    expect(status(input({
      activity: activity('agnihotra'),
      lagnaSign: 9,
      planets: [planet('Ju', 245)],
    }), 'agnihotraYoga')).toBe('good')
  })

  it('minting bars Bala/Vriddha Ju or Ve', () => {
    expect(baladiAvastha(1, 2)).toBe('Bala')
    expect(mintingAvasthaBad('Bala')).toBe(true)
    expect(mintingAvasthaBad('Yuva')).toBe(false)
    // Ju in Aries at 2° = Bala
    expect(status(input({
      activity: activity('minting'),
      planets: [planet('Ju', 2), planet('Ve', 75)],
    }), 'mintingAvastha')).toBe('avoid')
  })

  it('coronation judges natal and muhurta lagna lords; Tuesday avoid', () => {
    expect(status(input({
      activity: activity('coronation'),
      vaar: 2,
    }), 'activityWeekday')).toBe('avoid')
    expect(status(input({
      activity: activity('coronation'),
      natalLagnaSign: 1,
      planets: [planet('Ma', 10)], // Aries lord Mars exalted-ish in Aries own
      lagnaSign: 3,
    }), 'coronationNatalLagnaLord')).toBeTruthy()
    expect(status(input({
      activity: activity('coronation'),
      dashaLord: 'Ju',
      planets: [planet('Ju', 95)], // Cancer = exalted Ju
    }), 'coronationDashaLord')).toBe('good')
  })

  it('treaty Venus aspect, medicine ayu, vargottama, shanti note', () => {
    expect(status(input({
      activity: activity('treaty'),
      lagnaSign: 2,
      planets: [planet('Ve', 40)], // Taurus = occupies lagna 2
    }), 'treatyVenusAspect')).toBe('good')
    expect(status(input({
      activity: activity('takeMedicine'),
      lagnaSign: 3,
      planets: [planet('Ju', 65)], // Ju in Gemini lagna = kendra
    }), 'medicineAyu')).toBe('good')
    expect(status(input({
      activity: activity('meetAuthority'),
      lagnaSign: 1,
      lagnaLon: 1, // Aries 1° → first navamsha = Aries (vargottama)
    }), 'meetVargottama')).toBe('good')
    expect(status(input({ activity: activity('shantiKarma') }), 'shantiWhen')).toBe('info')
  })
})

describe('Agni vasa (havan and homa)', () => {
  const agni = (i: M1Input) => analyzeMuhurtaM1(i).checks.find(c => c.id === 'agniVasa')

  it('counts tithi 1–30 + 1 + weekday from Sunday = 1, divided by 4', () => {
    // Krishna Pratipada (16) on a Saturday (vaar 6 → 7): 24 → 0 → earth.
    expect(agniVasa(16, 6)).toEqual({ loka: 'earth', sum: 24, remainder: 0 })
    // Shukla Dwitiya (2) on a Monday (vaar 1 → 2): 5 → 1 → sky.
    expect(agniVasa(2, 1).loka).toBe('sky')
    // Shukla Panchami (5) on a Sunday (1): 7 → 3 → earth.
    expect(agniVasa(5, 0).loka).toBe('earth')
    // Purnima (15) on a Thursday (5): 21 → 1 → sky; Amavasya (30) on a Friday (6): 37 → 1 → sky.
    expect(agniVasa(15, 4).loka).toBe('sky')
    expect(agniVasa(30, 5).loka).toBe('sky')
    // Shukla Pratipada (1) on a Wednesday (4): 6 → 2 → patala.
    expect(agniVasa(1, 3).loka).toBe('patala')
  })

  it('decides a homa and is only a note for other religious work', () => {
    const tithi = (n: number) => ({ number: n, start: Date.UTC(2027, 1, 10, 0), end: Date.UTC(2027, 1, 11, 0) })
    // vaar 4 (Thursday = 5): tithi 5 → 11 → 3 earth; tithi 6 → 12 → 0 earth; tithi 7 → 13 → 1 sky; tithi 8 → 14 → 2 patala.
    expect(agni(input({ activity: activity('agnihotra') }))?.status).toBe('good')
    expect(agni(input({ activity: activity('agnihotra'), tithi: tithi(7) }))).toMatchObject({ status: 'avoid', params: { loka: 'sky', tithi: 7, vaar: 5 } })
    expect(agni(input({ activity: activity('shantiKarma'), tithi: tithi(8) }))).toMatchObject({ status: 'avoid', params: { loka: 'patala' } })
    expect(agni(input({ purposes: ['religious'], tithi: tithi(7) }))?.status).toBe('info')
    expect(agni(input({ purposes: ['marriage'] }))).toBeUndefined()
    expect(agni(input({ activity: activity('treaty') }))).toBeUndefined()
  })
})
