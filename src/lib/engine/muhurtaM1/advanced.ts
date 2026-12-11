// ─────────────────────────────────────────────────────────────
//  src/lib/engine/muhurtaM1/advanced.ts
//  Muhurta M1 — Chapters 14–15: muhurta Ashtakavarga, opening
//  Vimshottari, Tajik ithashala (lagnesha–karyesha), Abhijit
//  muhurta. Research-oriented; pure.
// ─────────────────────────────────────────────────────────────

import type { GrahaData, GrahaId, Rashi } from '@/types/astrology'
import { GRAHA_NAMES } from '@/types/astrology'
import { ashtakavargaFromSigns, toHousesFromLagna } from '@/lib/engine/ashtakavarga'
import { tajikaLink } from '@/lib/engine/tajika'
import type { M1Check, M1Input, M1Status } from './analyze'
import {
  karyeshaHouses, openingDashaLords, OPENING_DASHA_BAD_HOUSES, OPENING_DASHA_GOOD_HOUSES,
  savBand, TAJIK_MEAN_SPEED, wantsEleventhOverTenth,
} from './advancedTables'
import { ABHIJIT, DAY_MUHURTA_LORDS } from './tables'

const SIGN_LORD: readonly GrahaId[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju']

function stubGraha(id: GrahaId, sign: number, lon: number, retro?: boolean): GrahaData {
  const degree = ((lon % 30) + 30) % 30
  const speed = (TAJIK_MEAN_SPEED[id] ?? 0.5) * (retro ? -1 : 1)
  return {
    id, name: GRAHA_NAMES[id], lonTropical: lon, lonSidereal: lon, latitude: 0, speed,
    isRetro: !!retro, isCombust: false, rashi: sign as Rashi, rashiName: '', degree,
    totalDegree: lon, nakshatraIndex: 0, nakshatraName: '', pada: 1,
  } as unknown as GrahaData
}

const CLASSICAL = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'] as const

export function advancedChecks(input: M1Input): M1Check[] {
  const out: M1Check[] = []
  // Research notes: they can mark a strength ('good') but never pull the verdict
  // down, so a weak point is reported as 'info' with params.weak = 1.
  const add = (id: string, status: M1Status, params?: M1Check['params']) => {
    const weak = status === 'caution' || status === 'avoid'
    out.push({
      id, group: 'advanced', status: weak ? 'info' : status,
      ...(params || weak ? { params: { ...params, ...(weak ? { weak: 1 } : {}) } } : {}),
    })
  }

  const lagna = input.lagnaSign
  const signs: Partial<Record<(typeof CLASSICAL)[number], number>> = {}
  for (const p of input.planets) {
    if ((CLASSICAL as readonly string[]).includes(p.id)) {
      signs[p.id as (typeof CLASSICAL)[number]] = p.sign
    }
  }
  // SAV / BAV need every classical graha; partial lists (Chapter 2 fixtures) must not
  // invent a weak chart and pull the whole muhurta verdict to caution.
  const hasFullSav = CLASSICAL.every(id => signs[id] != null)
  const karyesha = karyeshaHouses({
    activity: input.activity?.id ?? null,
    purposes: input.purposes,
  })
  const lagnaLord = SIGN_LORD[lagna - 1]
  const karyeshaLords = [...new Set(karyesha.map(h => SIGN_LORD[(lagna - 1 + h - 1) % 12]))]

  if (hasFullSav) {
    const av = ashtakavargaFromSigns(signs, lagna)
    const savH = toHousesFromLagna(av.sav, lagna)

    const lagnaPts = savH[0] ?? 0
    const lagnaBand = savBand(lagnaPts)
    add('muhurtaSavLagna', lagnaBand === 'strong' ? 'good' : lagnaBand === 'medium' ? 'info' : 'caution', {
      points: lagnaPts, band: lagnaBand,
    })
    for (const h of karyesha) {
      const pts = savH[h - 1] ?? 0
      const band = savBand(pts)
      add('muhurtaSavHouse', band === 'strong' ? 'good' : band === 'medium' ? 'info' : 'caution', {
        house: h, points: pts, band,
      })
    }
    if (wantsEleventhOverTenth(input.activity?.id ?? null)) {
      const h10 = savH[9] ?? 0
      const h11 = savH[10] ?? 0
      add('muhurtaSav11over10', h11 > h10 ? 'good' : 'caution', { tenth: h10, eleventh: h11 })
    }
    const maxPts = Math.max(...savH)
    const strongest = savH.map((p, i) => (p === maxPts ? i + 1 : 0)).filter(Boolean)
    if (strongest.length === 1 && strongest[0] === 8) add('muhurtaSavEighthStrongest', 'caution')

    const checkBav = (id: GrahaId, role: string) => {
      const pts = av.bavInSign[id as 'Su'] ?? 0
      add('muhurtaBav', pts >= 4 ? 'good' : pts >= 3 ? 'info' : 'caution', { planet: id, points: pts, role })
    }
    checkBav(lagnaLord, 'lagnaLord')
    for (const lord of karyeshaLords) checkBav(lord, 'karyeshaLord')
    checkBav('Mo', 'moon')

    for (const kLord of karyeshaLords) {
      if (kLord === lagnaLord) continue
      const kSign = signs[kLord as 'Su']
      const lSign = signs[lagnaLord as 'Su']
      const kGives = kSign != null && (av.bav[lagnaLord as 'Su']?.[kSign - 1] ?? 0) > 0
      const lGives = lSign != null && (av.bav[kLord as 'Su']?.[lSign - 1] ?? 0) > 0
      add('muhurtaMutualBindu', kGives || lGives ? 'good' : 'info', {
        lagnaLord, karyeshaLord: kLord,
        list: [kGives ? 'karyeshaInLagnaBav' : '', lGives ? 'lagnaInKaryeshaBav' : ''].filter(Boolean).join(','),
      })
    }

    if (input.bav) {
      const natalSav = Array(12).fill(0) as number[]
      for (const id of CLASSICAL) {
        const row = input.bav[id]
        if (!row) continue
        for (let i = 0; i < 12; i++) natalSav[i] += row[i] ?? 0
      }
      const best = natalSav.indexOf(Math.max(...natalSav)) + 1
      const inKarya = karyesha.some(h => ((lagna - 1 + h - 1) % 12) + 1 === best)
      add('natalStrongSavLagna', best === lagna || inKarya ? 'good' : 'info', { sign: best, lagna })
    }
  }

  const open = openingDashaLords(input.moonLon)
  const houseOf = (id: GrahaId) => {
    const p = input.planets.find(x => x.id === id)
    return p ? ((p.sign - lagna + 12) % 12) + 1 : null
  }
  for (const [role, lord] of [['maha', open.maha], ['antara', open.antara]] as const) {
    const h = houseOf(lord)
    const st: M1Status = h == null ? 'info'
      : OPENING_DASHA_BAD_HOUSES.includes(h) ? 'caution'
        : OPENING_DASHA_GOOD_HOUSES.includes(h) ? 'good' : 'info'
    add('openingDasha', st, { role, planet: lord, house: h ?? 0 })
  }

  const kHouse = karyesha[0] ?? 10
  const karyeshaLord = SIGN_LORD[(lagna - 1 + kHouse - 1) % 12]
  const a = input.planets.find(p => p.id === lagnaLord)
  const b = input.planets.find(p => p.id === karyeshaLord)
  if (a?.lon != null && b?.lon != null && lagnaLord !== karyeshaLord) {
    const ga = stubGraha(lagnaLord, a.sign, a.lon, a.retro)
    const gb = stubGraha(karyeshaLord, b.sign, b.lon, b.retro)
    const link = tajikaLink(ga, gb)
    if (link.type === 'ithasala' && link.aspect === 'friendly') {
      add('tajikIthashala', 'good', { a: lagnaLord, b: karyeshaLord, yoga: 'ithasala' })
    } else if (link.type === 'ishrafa') {
      add('tajikIthashala', 'caution', { a: lagnaLord, b: karyeshaLord, yoga: 'ishrafa' })
    } else if (link.type === 'ithasala') {
      add('tajikIthashala', 'info', { a: lagnaLord, b: karyeshaLord, yoga: 'ithasalaHostile' })
    } else {
      add('tajikIthashala', 'info', { a: lagnaLord, b: karyeshaLord, yoga: 'none' })
    }
  } else if (lagnaLord === karyeshaLord) {
    add('tajikIthashala', 'info', { a: lagnaLord, b: karyeshaLord, yoga: 'sameLord' })
  }

  const day = input.at >= input.sunrise && input.at < input.sunset
  if (day) {
    const slot = (input.sunset - input.sunrise) / 15
    const i = DAY_MUHURTA_LORDS.indexOf(ABHIJIT)
    const start = input.sunrise + (i >= 0 ? i : 7) * slot
    const end = start + slot
    if (input.at >= start && input.at < end) add('abhijitMuhurta', 'good')
    else add('abhijitMuhurta', 'info')
  }

  return out
}
