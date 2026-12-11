// __tests__/engine/muhurtaM1Advanced.test.ts — Muhurta M1 Chapters 14–15
import { describe, it, expect } from 'vitest'
import {
  ABHIJIT, DAY_MUHURTA_LORDS, analyzeMuhurtaM1, karyeshaHouses, openingDashaLords, savBand,
  wantsEleventhOverTenth,
  type M1Input,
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
    nakshatra: { index: Math.floor(moonLon / NAK) % 27, start: sunrise - 6 * H, end: sunrise + 18 * H },
    yoga: { number: 16, start: sunrise - 2 * H, end: sunrise + 22 * H },
    karana: { start: sunrise - 4 * H, end: sunrise + 8 * H, half: 0 },
    month: { index: 10, adhika: false, kshaya: false },
    sankrantiDay: false,
    lagnaSign: 3,
    planets: [
      { id: 'Su', sign: 10, lon: 280 },
      { id: 'Mo', sign: Math.floor(moonLon / 30) + 1, lon: moonLon },
      { id: 'Ma', sign: 1, lon: 15 },
      { id: 'Me', sign: 11, lon: 310 },
      { id: 'Ju', sign: 5, lon: 125 },
      { id: 'Ve', sign: 9, lon: 250 },
      { id: 'Sa', sign: 7, lon: 195 },
    ],
    natalNak: 0,
    nature: null,
    purposes: [],
    regions: [],
    ...over,
  }
}

const planet = (id: GrahaId, lon: number, retro = false) => ({
  id, sign: Math.floor(((lon % 360) + 360) % 360 / 30) + 1, lon, retro,
})
const adv = (i: M1Input) => analyzeMuhurtaM1(i).checks.filter(c => c.group === 'advanced')
const status = (i: M1Input, id: string) => adv(i).find(c => c.id === id)?.status

describe('Chapters 14–15: tables', () => {
  it('maps karyesha houses by activity and purpose', () => {
    expect(karyeshaHouses({ activity: 'coronation' })).toEqual([10])
    expect(karyeshaHouses({ activity: 'commerce' })).toEqual([2, 10, 11])
    expect(karyeshaHouses({ activity: 'grihaPravesha' })).toEqual([4])
    expect(karyeshaHouses({ purposes: ['marriage'] })).toEqual([7])
    expect(karyeshaHouses({})).toEqual([10])
    expect(wantsEleventhOverTenth('shop')).toBe(true)
    expect(wantsEleventhOverTenth('coronation')).toBe(false)
  })

  it('bands SAV points and opens Vimshottari from Moon', () => {
    expect(savBand(30)).toBe('strong')
    expect(savBand(25)).toBe('medium')
    expect(savBand(24)).toBe('weak')
    const open = openingDashaLords(inNak(0))
    expect(open.maha).toBeTruthy()
    expect(open.antara).toBeTruthy()
  })

  it('matches Table 15.1 day muhurta lords (Abhijit 8th; Uttara Phalguni 14th)', () => {
    // Ardra, Ashlesha, Anuradha, Magha, Dhanishta, Purva Ashadha, Uttara Ashadha,
    // Abhijit, Rohini, Jyeshtha, Vishakha, Mula, Shatabhisha, Uttara Phalguni, Purva Phalguni
    expect([...DAY_MUHURTA_LORDS]).toEqual([5, 8, 16, 9, 22, 19, 20, ABHIJIT, 3, 17, 15, 18, 23, 11, 10])
  })
})

describe('Chapters 14–15: advanced checks', () => {
  it('emits SAV lagna and BAV when all seven classical grahas are present', () => {
    const ids = adv(input()).map(c => c.id)
    expect(ids).toContain('muhurtaSavLagna')
    expect(ids).toContain('muhurtaBav')
    expect(ids).toContain('openingDasha')
    expect(ids.filter(id => id === 'openingDasha')).toHaveLength(2)
  })

  it('never pulls the verdict down: weak points come as info with weak = 1', () => {
    const checks = adv(input({ activity: { id: 'commerce' } }))
    expect(checks.every(c => c.status === 'good' || c.status === 'info')).toBe(true)
    for (const c of checks.filter(c => c.params?.weak)) expect(c.status).toBe('info')
  })

  it('skips SAV / BAV when the planet list is incomplete', () => {
    const ids = adv(input({ planets: [{ id: 'Ju', sign: 5 }, { id: 'Sa', sign: 4 }] })).map(c => c.id)
    expect(ids).not.toContain('muhurtaSavLagna')
    expect(ids).not.toContain('muhurtaBav')
    expect(ids).toContain('openingDasha')
  })

  it('flags commerce 11-over-10 overlay', () => {
    expect(adv(input({ activity: { id: 'commerce' } })).some(c => c.id === 'muhurtaSav11over10')).toBe(true)
    expect(adv(input({ activity: { id: 'coronation' } })).some(c => c.id === 'muhurtaSav11over10')).toBe(false)
  })

  it('marks Abhijit when inside the 8th daytime muhurta', () => {
    const sunrise = Date.UTC(2027, 1, 10, 1, 0)
    const sunset = sunrise + 11 * H
    const slot = (sunset - sunrise) / 15
    const i = DAY_MUHURTA_LORDS.indexOf(ABHIJIT)
    expect(i).toBeGreaterThanOrEqual(0)
    const mid = sunrise + i * slot + slot / 2
    expect(status(input({ at: mid, sunrise, sunset }), 'abhijitMuhurta')).toBe('good')
    expect(status(input({ at: sunrise + 1 * H, sunrise, sunset }), 'abhijitMuhurta')).toBe('info')
  })

  it('emits Tajik row when lagna and karyesha lords differ and have longitudes', () => {
    // Gemini lagna → Mercury; karyesha default 10th from Gemini = Pisces → Jupiter
    const i = input({
      lagnaSign: 3,
      planets: [
        planet('Me', 70),
        planet('Ju', 125),
        planet('Su', 280),
        planet('Mo', inNak(12)),
        planet('Ma', 15),
        planet('Ve', 250),
        planet('Sa', 195),
      ],
    })
    expect(adv(i).some(c => c.id === 'tajikIthashala')).toBe(true)
  })

  it('uses natal BAV strongest-sign overlay when provided', () => {
    const bav = {
      Su: Array(12).fill(3) as number[],
      Mo: Array(12).fill(3) as number[],
      Ma: Array(12).fill(3) as number[],
      Me: Array(12).fill(3) as number[],
      Ju: Array(12).fill(3) as number[],
      Ve: Array(12).fill(3) as number[],
      Sa: Array(12).fill(3) as number[],
    }
    bav.Ju[2] = 8 // Gemini (sign 3) strongest — matches lagnaSign 3
    expect(status(input({ bav }), 'natalStrongSavLagna')).toBe('good')
  })
})
