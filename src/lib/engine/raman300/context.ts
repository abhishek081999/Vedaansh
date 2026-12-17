// ─────────────────────────────────────────────────────────────
//  src/lib/engine/raman300/context.ts
//  B. V. Raman, "Three Hundred Important Combinations".
//  Chart context and the book's terms, built from longitudes only.
//
//  Reading choices (the book leaves these open):
//  · Houses are whole signs from the Lagna (the book: "Rasis are implied
//    and not Bhavas").
//  · "Planets" in occupation rules are the seven, Sun to Saturn. Rahu and
//    Ketu count only where a rule names them.
//  · Benefics: Jupiter, Venus, Mercury not joined by a malefic, waxing Moon.
//    Malefics: Sun, Mars, Saturn, Rahu, Ketu, waning Moon, afflicted Mercury.
//  · Aspects are Parashari whole-sign drishti (all 7th; Mars 4/8; Jupiter
//    5/9; Saturn 3/10; Rahu and Ketu 5/7/9).
//  · "Deep exaltation" is within 5° of the exact degree; "paramochha"
//    within 1°.
//  · Own vargas are counted over the sixteen Shodasha vargas (own sign or
//    exaltation). 2 = Parijatamsa … 4 = Gopuramsa … 13 = Vaiseshikamsa.
//  · "Strong" uses Shadbala (ratio to the BPHS minimum ≥ 1) when given,
//    else dignity: exalted, moolatrikona, own or friendly, not combust.
//  · "Cruel" amsa: navamsa owned by Sun, Mars or Saturn; shashtiamsa from
//    the Parashari list of cruel deities.
// ─────────────────────────────────────────────────────────────

import type { Dignity, Gender, GrahaId, Rashi } from '@/types/astrology'
import {
  DEBILITATION_SIGN,
  EXALTATION_DEGREE,
  EXALTATION_SIGN,
  MOOLATRIKONA_RANGE,
  MOOLATRIKONA_SIGN,
  NATURAL_FRIENDS,
  OWN_SIGNS,
  getDignity,
  isTemporalFriend,
} from '@/lib/engine/dignity'
import { SHODASHA_VARGAS, getVargaPosition } from '@/lib/engine/vargas'

export type RGraha = 'Su' | 'Mo' | 'Ma' | 'Me' | 'Ju' | 'Ve' | 'Sa' | 'Ra' | 'Ke'
export const SEVEN: readonly RGraha[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa']
export const NINE: readonly RGraha[] = [...SEVEN, 'Ra', 'Ke']

export interface RamanPos {
  id: RGraha
  /** Sidereal longitude 0–360. */
  lon: number
  isRetro?: boolean
  isCombust?: boolean
}

export interface RamanChart {
  /** Sidereal ascendant longitude 0–360. */
  ascLon: number
  grahas: readonly RamanPos[]
  gender?: Gender
  /** Sidereal longitude of Mandi (or Gulika; the book uses the two names as one). */
  mandiLon?: number
  /** Shadbala per planet, when the chart has it. */
  shadbala?: Partial<Record<RGraha, { ratio: number; kalaBala?: number }>>
}

export const SIGN_LORD: Record<number, RGraha> = {
  1: 'Ma', 2: 'Ve', 3: 'Me', 4: 'Mo', 5: 'Su', 6: 'Me', 7: 'Ve', 8: 'Ma', 9: 'Ju', 10: 'Sa', 11: 'Sa', 12: 'Ju',
}

const norm = (lon: number) => ((lon % 360) + 360) % 360
export const signOf = (lon: number): Rashi => (Math.floor(norm(lon) / 30) + 1) as Rashi
/** Count from sign a to sign b: 1 = same, 7 = opposite. */
export const count = (a: number, b: number) => ((b - a + 12) % 12) + 1
export const signAt = (from: number, n: number): Rashi => ((((from - 1 + n - 1) % 12) + 12) % 12 + 1) as Rashi

export const KENDRA = [1, 4, 7, 10]
export const TRIKONA = [1, 5, 9]
export const DUSTHANA = [6, 8, 12]
export const UPACHAYA = [3, 6, 10, 11]
export const MOVABLE: readonly number[] = [1, 4, 7, 10]
export const FIXED: readonly number[] = [2, 5, 8, 11]
export const DUAL: readonly number[] = [3, 6, 9, 12]
/** The book's dry signs and planets (Krisanga). */
export const DRY_SIGNS = [1, 2, 3, 5, 6, 9]
export const DRY_PLANETS: readonly RGraha[] = ['Su', 'Ma', 'Sa', 'Me']
/** The book's watery signs and planets (Dehasthoulya). */
export const WATERY_SIGNS = [4, 11, 10, 12, 8, 7]
export const WATERY_PLANETS: readonly RGraha[] = ['Mo', 'Ve']
export const BENEFIC_SIGN_LORDS: readonly RGraha[] = ['Ju', 'Ve', 'Me', 'Mo']
export const CRUEL_LORDS: readonly RGraha[] = ['Su', 'Ma', 'Sa']

/**
 * Parashari shashtiamsa deities in odd signs (1–60); even signs run backwards.
 * true = cruel. #12 is Purishaka (the book's "Preta Puriha"), #19 Mridu.
 */
const SHASHTIAMSA_CRUEL: readonly boolean[] = [
  true, true, false, false, false, false, true, true, true, true, // 1–10
  true, true, false, false, true, true, false, false, false, false, // 11–20
  false, false, false, false, false, false, false, false, false, true, // 21–30
  true, true, true, true, true, true, false, false, false, true, // 31–40
  true, true, true, true, false, false, false, true, false, false, // 41–50
  true, true, false, false, true, false, false, false, true, false, // 51–60
]

/** Shashtiamsa number 1–60 in the odd-sign order (even signs reversed). */
export function shashtiamsaNo(lon: number): number {
  const sign = signOf(lon)
  const part = Math.min(59, Math.floor((norm(lon) % 30) * 2))
  return sign % 2 === 1 ? part + 1 : 60 - part
}
export const cruelShashtiamsa = (lon: number) => SHASHTIAMSA_CRUEL[shashtiamsaNo(lon) - 1]

export interface Ctx {
  asc: Rashi
  pos: Record<RGraha, RamanPos & { sign: Rashi; deg: number; nav: Rashi; dignity: Dignity }>
  navAsc: Rashi
  gender?: Gender
  mandi?: Rashi
  mandiLon?: number
  isDay: boolean
  waxing: boolean
  /** Moon–Sun elongation 0–360. */
  elong: number
  shadbala?: RamanChart['shadbala']
  // helpers
  h: (id: RGraha) => number
  hSign: (sign: number) => number
  sign: (house: number) => Rashi
  lord: (house: number) => RGraha
  in: (house: number) => RGraha[]
  inSeven: (house: number) => RGraha[]
  navLord: (id: RGraha) => RGraha
  dispositor: (id: RGraha) => RGraha
  conj: (a: RGraha, b: RGraha) => boolean
  aspects: (a: RGraha, sign: number) => boolean
  aspectsP: (a: RGraha, b: RGraha) => boolean
  assoc: (a: RGraha, b: RGraha) => boolean
  benefic: (id: RGraha) => boolean
  malefic: (id: RGraha) => boolean
  benefics: () => RGraha[]
  malefics: () => RGraha[]
  exalted: (id: RGraha) => boolean
  debilitated: (id: RGraha) => boolean
  ownSign: (id: RGraha) => boolean
  ownOrEx: (id: RGraha) => boolean
  mt: (id: RGraha) => boolean
  friendlySign: (id: RGraha) => boolean
  greatFriendSign: (id: RGraha) => boolean
  enemySign: (id: RGraha) => boolean
  deepEx: (id: RGraha) => boolean
  paramochha: (id: RGraha) => boolean
  strong: (id: RGraha) => boolean
  weak: (id: RGraha) => boolean
  strongest: () => RGraha | undefined
  ownVargas: (id: RGraha) => number
  navDignity: (id: RGraha) => Dignity
  cruelNav: (id: RGraha) => boolean
  beneficNav: (id: RGraha) => boolean
  cruelD60: (id: RGraha) => boolean
  digbala: (id: RGraha) => boolean
  exchange: (a: RGraha, b: RGraha) => boolean
  friends: (a: RGraha, b: RGraha) => boolean
}

function exaltDist(id: RGraha, lon: number): number | undefined {
  const sign = EXALTATION_SIGN[id]
  const deg = EXALTATION_DEGREE[id as GrahaId]
  if (!sign || deg === undefined) return undefined
  const exact = (sign - 1) * 30 + deg
  const d = Math.abs(norm(lon) - exact)
  return d > 180 ? 360 - d : d
}

export function buildCtx(chart: RamanChart): Ctx {
  const asc = signOf(chart.ascLon)
  const d1: Partial<Record<GrahaId, Rashi>> = {}
  for (const g of chart.grahas) d1[g.id] = signOf(g.lon)

  const pos = {} as Ctx['pos']
  for (const g of chart.grahas) {
    const sign = signOf(g.lon)
    const deg = norm(g.lon) % 30
    pos[g.id] = {
      ...g,
      sign,
      deg,
      nav: getVargaPosition(g.lon, 'D9').rashi as Rashi,
      dignity: getDignity(g.id, sign, deg, d1),
    }
  }
  const su = pos.Su
  const mo = pos.Mo
  const elong = su && mo ? norm(mo.lon - su.lon) : 0
  const ownVargaCache = new Map<RGraha, number>()

  const h = (id: RGraha) => count(asc, pos[id].sign)
  const sign = (house: number) => signAt(asc, house)
  const lord = (house: number) => SIGN_LORD[sign(house)]
  const conj = (a: RGraha, b: RGraha) => a !== b && pos[a].sign === pos[b].sign
  const aspects = (a: RGraha, target: number) => {
    const d = count(pos[a].sign, target)
    if (d === 7) return true
    if (a === 'Ma') return d === 4 || d === 8
    if (a === 'Ju' || a === 'Ra' || a === 'Ke') return d === 5 || d === 9
    if (a === 'Sa') return d === 3 || d === 10
    return false
  }
  const aspectsP = (a: RGraha, b: RGraha) => a !== b && aspects(a, pos[b].sign)
  const waxing = elong < 180
  const isMaleficBase = (id: RGraha) => id === 'Su' || id === 'Ma' || id === 'Sa' || id === 'Ra' || id === 'Ke'
  const malefic = (id: RGraha): boolean => {
    if (isMaleficBase(id)) return true
    if (id === 'Mo') return !waxing
    if (id === 'Me') return NINE.some(o => o !== 'Me' && isMaleficBase(o) && o !== 'Su' && conj('Me', o))
    return false
  }
  const benefic = (id: RGraha) => !malefic(id)
  const dign = (id: RGraha) => pos[id].dignity

  const strongByDignity = (id: RGraha) => {
    const d = dign(id)
    const good = d === 'exalted' || d === 'moolatrikona' || d === 'own' || d === 'great_friend' || d === 'friend'
    return good && !pos[id].isCombust
  }
  const strong = (id: RGraha) => {
    if (id === 'Ra' || id === 'Ke') return strongByDignity(id)
    const sb = chart.shadbala?.[id]
    if (sb && Number.isFinite(sb.ratio)) return sb.ratio >= 1 && dign(id) !== 'debilitated'
    return strongByDignity(id)
  }
  const weak = (id: RGraha) => {
    const d = dign(id)
    if (d === 'debilitated' || pos[id].isCombust) return true
    const sb = chart.shadbala?.[id]
    if (sb && Number.isFinite(sb.ratio)) return sb.ratio < 1
    return d === 'enemy' || d === 'great_enemy'
  }

  const ownVargas = (id: RGraha) => {
    const hit = ownVargaCache.get(id)
    if (hit !== undefined) return hit
    let n = 0
    for (const v of SHODASHA_VARGAS) {
      const r = getVargaPosition(pos[id].lon, v).rashi
      if (OWN_SIGNS[id]?.includes(r as Rashi) || EXALTATION_SIGN[id] === r) n++
    }
    ownVargaCache.set(id, n)
    return n
  }

  const mandiLon = chart.mandiLon
  const ctx: Ctx = {
    asc,
    pos,
    navAsc: getVargaPosition(chart.ascLon, 'D9').rashi as Rashi,
    gender: chart.gender,
    mandi: mandiLon === undefined ? undefined : signOf(mandiLon),
    mandiLon,
    // Day: the Sun above the horizon, i.e. in the 180° behind the ascendant.
    isDay: su ? norm(su.lon - chart.ascLon) >= 180 : true,
    waxing,
    elong,
    shadbala: chart.shadbala,
    h,
    hSign: (s: number) => count(asc, s),
    sign,
    lord,
    in: (house: number) => NINE.filter(id => pos[id] && h(id) === house),
    inSeven: (house: number) => SEVEN.filter(id => h(id) === house),
    navLord: (id: RGraha) => SIGN_LORD[pos[id].nav],
    dispositor: (id: RGraha) => SIGN_LORD[pos[id].sign],
    conj,
    aspects,
    aspectsP,
    assoc: (a: RGraha, b: RGraha) => conj(a, b) || aspectsP(a, b) || aspectsP(b, a),
    benefic,
    malefic,
    benefics: () => NINE.filter(id => pos[id] && benefic(id)),
    malefics: () => NINE.filter(id => pos[id] && malefic(id)),
    exalted: (id: RGraha) => dign(id) === 'exalted',
    debilitated: (id: RGraha) => dign(id) === 'debilitated',
    ownSign: (id: RGraha) => !!OWN_SIGNS[id]?.includes(pos[id].sign),
    ownOrEx: (id: RGraha) => !!OWN_SIGNS[id]?.includes(pos[id].sign) || EXALTATION_SIGN[id] === pos[id].sign,
    mt: (id: RGraha) => {
      const r = MOOLATRIKONA_RANGE[id as GrahaId]
      return MOOLATRIKONA_SIGN[id] === pos[id].sign && !!r && pos[id].deg >= r[0] && pos[id].deg <= r[1]
    },
    friendlySign: (id: RGraha) => dign(id) === 'friend' || dign(id) === 'great_friend',
    greatFriendSign: (id: RGraha) => dign(id) === 'great_friend',
    enemySign: (id: RGraha) => dign(id) === 'enemy' || dign(id) === 'great_enemy',
    deepEx: (id: RGraha) => EXALTATION_SIGN[id] === pos[id].sign && (exaltDist(id, pos[id].lon) ?? 99) <= 5,
    paramochha: (id: RGraha) => EXALTATION_SIGN[id] === pos[id].sign && (exaltDist(id, pos[id].lon) ?? 99) <= 1,
    strong,
    weak,
    strongest: () => {
      const sb = chart.shadbala
      if (!sb) return undefined
      let best: RGraha | undefined
      for (const id of SEVEN) {
        const r = sb[id]?.ratio
        if (r === undefined) continue
        if (!best || r > (sb[best]?.ratio ?? -1)) best = id
      }
      return best
    },
    ownVargas,
    navDignity: (id: RGraha) => getDignity(id, pos[id].nav, 15, d1),
    cruelNav: (id: RGraha) => CRUEL_LORDS.includes(SIGN_LORD[pos[id].nav]),
    beneficNav: (id: RGraha) => BENEFIC_SIGN_LORDS.includes(SIGN_LORD[pos[id].nav]),
    cruelD60: (id: RGraha) => cruelShashtiamsa(pos[id].lon),
    digbala: (id: RGraha) => {
      const house = h(id)
      if (id === 'Ju' || id === 'Me') return house === 1
      if (id === 'Mo' || id === 'Ve') return house === 4
      if (id === 'Sa') return house === 7
      if (id === 'Su' || id === 'Ma') return house === 10
      return false
    },
    exchange: (a: RGraha, b: RGraha) =>
      a !== b && SIGN_LORD[pos[a].sign] === b && SIGN_LORD[pos[b].sign] === a,
    friends: (a: RGraha, b: RGraha) =>
      a === b ||
      !!NATURAL_FRIENDS[a]?.includes(b as GrahaId) ||
      isTemporalFriend(pos[a].sign, pos[b].sign),
  }
  return ctx
}

export const isDebilitatedIn = (id: RGraha, sign: number) => DEBILITATION_SIGN[id] === sign
export const exaltationSign = (id: RGraha): number | undefined => EXALTATION_SIGN[id]
export const debilitationSign = (id: RGraha): number | undefined => DEBILITATION_SIGN[id]
